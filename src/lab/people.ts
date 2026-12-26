// The two people who walk in the building.
//
// WHAT THESE ARE: characters built in a 3D program, from measurements and
// from the photographs you sent, so that they resemble you. They are not your
// photographs, and no photograph of you or of Dr. Huner is in the app.
//
// Each person is one file holding the body, the clothes and three recorded
// movements (standing, walking, welcoming). The coat and the trousers were
// worked out by a cloth simulation beforehand, frame by frame, and are stored
// as how far each point of the cloth has moved from where the clothes hang at
// rest; they are added back here, before the body bends the clothes, so the
// coat swings as the person walks instead of being stuck to the legs. The
// hair is thousands of thin ribbons, fixed to the head.

import {
  AdditiveBlending,
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  SkinnedMesh,
  TextureLoader,
  Vector2,
  Vector3,
  type AnimationAction,
  type Bone,
  type IUniform,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clamp, lerp } from './turn';

export type Who = 'bawar' | 'huner';

export interface Light {
  sky: IUniform<Color>;
  sun: IUniform<Color>;
  sunDir: IUniform<Vector3>;
}

interface ClothInfo {
  verts: number;
  keys: number;
  scale: number;
}

interface PersonInfo {
  cloth: { coat: ClothInfo; pants: ClothInfo } | null;
  strands: { name: string; n: number; seg: number }[] | null;
  speed: number;
  period: number;
  floor: number;
  head: [number, number, number];
  height: number;
}

export interface Person {
  root: Group;
  info: PersonInfo;
  /** Where they stand, in the model's directions (x across, y into the room). */
  pos: Vector2;
  /** Which way they face: 0 is towards the street. */
  dir: number;
  /** How much of the walk is showing, 0 to 1. */
  stride: number;
  step(dt: number, moved: number, walking: number): void;
  welcome(): void;
  dispose(): void;
}

const file = (name: string) => `${import.meta.env.BASE_URL}lab/people/${name}`;
const loader = new GLTFLoader();
const pictures = new TextureLoader();

/** The coat is painted in one picture: the shirt in the opening, the lapels, the buttons and the pocket. */
async function picture(name: string, colour: boolean) {
  const t = await pictures.loadAsync(file(name));
  t.flipY = false;
  t.anisotropy = 8;
  if (colour) t.colorSpace = SRGBColorSpace;
  return t;
}

/** How many strands a device of this kind can draw without stuttering. */
const fine = () => (matchMedia('(pointer: coarse)').matches ? 3 : 1);

/**
 * The cloth for one garment: the rest shape, and how it moves, key by key.
 * The offsets are stored in the order the cloth had in the 3D program, which
 * the mesh carries in its second set of picture coordinates.
 */
class Cloth {
  private readonly rest: Float32Array;
  private readonly restNormal: Float32Array;
  private readonly from: Uint32Array;
  private readonly keys: Float32Array;
  private readonly normals: Float32Array;
  private readonly count: number;
  private readonly stride: number;

  constructor(
    private readonly mesh: SkinnedMesh,
    info: ClothInfo,
    bytes: ArrayBuffer,
  ) {
    const g = mesh.geometry;
    const n = g.attributes.position.count;
    this.count = n;
    this.stride = info.verts * 3;
    this.rest = Float32Array.from(g.attributes.position.array);
    this.restNormal = Float32Array.from(g.attributes.normal.array);
    const uv = g.attributes.uv1 ?? g.attributes.uv;
    this.from = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const col = Math.round(u * 256 - 0.5);
      const row = Math.round((1 - v) * 256 - 0.5);
      this.from[i] = Math.min(info.verts - 1, Math.max(0, row * 256 + col));
    }
    const all = (info.keys + 1) * info.verts * 3;
    const raw = new Int16Array(bytes, 0, all);
    this.keys = new Float32Array(all);
    for (let i = 0; i < all; i++) this.keys[i] = (raw[i] / 32767) * info.scale;
    const norm = new Int8Array(bytes, all * 2, all);
    this.normals = new Float32Array(all);
    for (let i = 0; i < all; i++) this.normals[i] = norm[i] / 127;
  }

  /**
   * Blend between two walk keys and the standing one, and put it on the mesh.
   * `push` lifts the whole garment a few millimetres off the body: the body
   * underneath is a separate mesh, and where the cloth lies exactly on it the
   * shoulders of the coat showed skin through.
   */
  put(a: number, b: number, mix: number, stand: number, standKey: number, push = 0) {
    const g = this.mesh.geometry;
    const pos = g.attributes.position.array as Float32Array;
    const nor = g.attributes.normal.array as Float32Array;
    const A = a * this.stride;
    const B = b * this.stride;
    const S = standKey * this.stride;
    for (let i = 0; i < this.count; i++) {
      const o = this.from[i] * 3;
      for (let k = 0; k < 3; k++) {
        const walk = lerp(this.keys[A + o + k], this.keys[B + o + k], mix);
        pos[i * 3 + k] = this.rest[i * 3 + k] + lerp(this.keys[S + o + k], walk, stand) + this.restNormal[i * 3 + k] * push;
        const wn = lerp(this.normals[A + o + k], this.normals[B + o + k], mix);
        nor[i * 3 + k] = lerp(lerp(this.normals[S + o + k], wn, stand), this.restNormal[i * 3 + k], 0.15);
      }
    }
    (g.attributes.position as BufferAttribute).needsUpdate = true;
    (g.attributes.normal as BufferAttribute).needsUpdate = true;
  }
}

/** Hair, beard and brows: ribbons that always turn their face to the eye. */
function ribbons(bytes: ArrayBuffer, groups: { name: string; n: number; seg: number }[], dark: Color, light: Light) {
  const every = fine();
  const width: Record<string, number> = { hair: 0.0011, beard: 0.00095, brows: 0.0012 };
  /** The hair curves stand up more than real hair does, so they are shortened. */
  const keepLength: Record<string, number> = { hair: 0.72, beard: 0.9, brows: 1 };
  let at = 0;
  const out: Mesh[] = [];
  for (const g of groups) {
    const raw = new Int16Array(bytes, at, g.n * g.seg * 3);
    at += raw.byteLength;
    const strands = Math.ceil(g.n / every);
    const verts = strands * g.seg * 2;
    const position = new Float32Array(verts * 3);
    const along = new Float32Array(verts * 3);
    const side = new Float32Array(verts);
    const down = new Float32Array(verts);
    const index: number[] = [];
    let v = 0;
    const shorten = keepLength[g.name] ?? 1;
    for (let s = 0; s < g.n; s += every) {
      const base = s * g.seg * 3;
      const root = [raw[base] / 32767, raw[base + 1] / 32767, raw[base + 2] / 32767];
      for (let p = 0; p < g.seg; p++) {
        const o = base + p * 3;
        const next = base + Math.min(p + 1, g.seg - 1) * 3;
        const back = base + Math.max(p - 1, 0) * 3;
        const dir = [0, 1, 2].map((k) => ((raw[next + k] - raw[back + k]) / 32767) * 0.25);
        const at3 = [0, 1, 2].map((k) => (root[k] + ((raw[o + k] / 32767 - root[k]) * shorten)) * 0.25);
        for (const s2 of [-1, 1]) {
          position.set(at3, v * 3);
          along.set(dir, v * 3);
          side[v] = s2 * (width[g.name] ?? 0.001);
          down[v] = p / (g.seg - 1);
          v++;
        }
        if (p < g.seg - 1) {
          const q = v - 2;
          index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('along', new BufferAttribute(along, 3));
    geometry.setAttribute('side', new BufferAttribute(side, 1));
    geometry.setAttribute('down', new BufferAttribute(down, 1));
    geometry.setIndex(index);
    const material = new ShaderMaterial({
      side: DoubleSide,
      uniforms: { tint: { value: dark }, sky: light.sky, sun: light.sun, sunDir: light.sunDir },
      vertexShader: `
        attribute vec3 along; attribute float side; attribute float down;
        varying float vDown; varying vec3 vDir, vEye;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.);
          vec3 dir = normalize(mat3(modelMatrix) * (length(along) > 1e-7 ? along : vec3(0., 1., 0.)));
          vec3 eye = cameraPosition - world.xyz;
          vec3 across = normalize(cross(dir, normalize(eye)));
          // Thinner towards the tip, so a strand ends in a point.
          world.xyz += across * side * (1. - down * .75);
          vDown = down; vDir = dir; vEye = eye;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform vec3 tint, sky, sun, sunDir;
        varying float vDown; varying vec3 vDir, vEye;
        void main() {
          vec3 V = normalize(vEye), D = normalize(vDir), H = normalize(V + sunDir);
          float th = dot(D, H);
          float gloss = pow(sqrt(max(0., 1. - th * th)), 60.);
          float wrap = .45 + .55 * sqrt(max(0., 1. - pow(dot(D, sunDir), 2.)));
          vec3 c = tint * (.45 + .75 * vDown) * (sky * .5 + sun * wrap) + gloss * sun * .05;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    out.push(mesh);
  }
  return out;
}

export async function makePerson(who: Who, light: Light): Promise<Person> {
  const info: PersonInfo = await fetch(file(`${who}.json`)).then((r) => r.json());
  const [gltf, coatBytes, pantsBytes, hairBytes, worn, folds, eye] = await Promise.all([
    loader.loadAsync(file(`${who}.glb`)),
    info.cloth ? fetch(file(`${who}-coat.bin`)).then((r) => r.arrayBuffer()) : Promise.resolve(null),
    info.cloth ? fetch(file(`${who}-pants.bin`)).then((r) => r.arrayBuffer()) : Promise.resolve(null),
    info.strands ? fetch(file(`${who}-hair.bin`)).then((r) => r.arrayBuffer()) : Promise.resolve(null),
    picture(`${who}-coat.jpg`, true),
    picture(`${who}-folds.jpg`, false),
    picture('eye.jpg', true),
  ]);
  const lab = who === 'bawar';
  const root = new Group();
  const body = gltf.scene;
  root.add(body);
  body.position.y = -info.floor;

  const skin = () =>
    new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.56,
      sheen: 0.25,
      sheenRoughness: 0.5,
      sheenColor: new Color(0.6, 0.25, 0.18),
      specularIntensity: 0.5,
    });
  const made: Record<string, () => MeshStandardMaterial | MeshPhysicalMaterial> = {
    skin,
    coat: () =>
      new MeshPhysicalMaterial({
        vertexColors: true,
        map: worn,
        normalMap: folds,
        normalScale: new Vector2(0.9, 0.9),
        roughness: lab ? 0.78 : 0.7,
        sheen: lab ? 0.1 : 0.35,
        sheenRoughness: 0.6,
        sheenColor: new Color(lab ? '#ffffff' : '#3a466a'),
      }),
    trousers: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    shoes: () => new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    cloth: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide }),
    eyes: () => new MeshPhysicalMaterial({ map: eye, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }),
    gloss: () => new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6 }),
  };
  /**
   * The shadow where parts meet is baked into the colours of each point. It
   * was baked for a photographic render with much softer light than a page
   * can afford, and left as it is the shoulders of the coat look dirty, so
   * it is lifted back towards the cloth's own colour.
   */
  const lighten = (mesh: Mesh, by: number) => {
    const c = mesh.geometry.attributes.color;
    if (!c) return;
    const a = c.array as Float32Array;
    for (let i = 0; i < a.length; i++) a[i] = 1 - (1 - a[i]) * by;
    (c as BufferAttribute).needsUpdate = true;
  };
  /**
   * The body and the coat are two meshes. The coat was draped on the body in
   * the simulation, so at the shoulders the two lie in exactly the same place
   * and the bare shoulder showed through the cloth. The part of the body that
   * the coat covers is drawn in a few millimetres towards the middle, which
   * nobody can see and which keeps the cloth clear of it. The neck, the head
   * and the hands are left alone.
   */
  const slim = (mesh: Mesh) => {
    const p = mesh.geometry.attributes.position;
    const a = p.array as Float32Array;
    const col = mesh.geometry.attributes.color;
    const c = col?.array as Float32Array | undefined;
    const wide = col?.itemSize ?? 3;
    // Under the collar the body itself shows in the opening of the shirt, so
    // the skin the clothes cover is given the colour of his shirt: cream under
    // the lab coat, pale blue under the suit.
    const shirt = new Color(lab ? '#ddd3b6' : '#b4cae2').convertSRGBToLinear();
    for (let v = 0; v * 3 < a.length; v++) {
      const i = v * 3;
      const y = a[i + 1];
      if (y > 0.78 || Math.abs(a[i]) > 0.3) continue;
      const deep = Math.min(1, (0.78 - y) / 0.12);
      const by = 1 - 0.11 * deep;
      a[i] *= by;
      a[i + 2] *= by;
      a[i + 1] = y - 0.016 * deep;
      if (c) {
        const k = v * wide;
        const to = Math.min(1, Math.max(0, (0.755 - y) / 0.035));
        if (to <= 0) continue;
        const was = (c[k] + c[k + 1] + c[k + 2]) / 3;
        const light = Math.min(1.25, 0.55 + was);
        c[k] += (shirt.r * light - c[k]) * to;
        c[k + 1] += (shirt.g * light - c[k + 1]) * to;
        c[k + 2] += (shirt.b * light - c[k + 2]) * to;
      }
    }
    (p as BufferAttribute).needsUpdate = true;
    if (col) (col as BufferAttribute).needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  };
  const garments: Record<string, SkinnedMesh> = {};
  body.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.material = (made[o.name] ?? made[o.parent?.name ?? ''] ?? made.cloth)();
    // The light around them is the room itself, read back from its pictures.
    (o.material as MeshStandardMaterial).envMapIntensity = 1.75;
    o.frustumCulled = false;
    if (o.name === 'skin') slim(o);
    if (o.name === 'coat' || o.name === 'cloth') lighten(o, 0.7);
    else if (o.name === 'trousers' || o.name === 'shoes') lighten(o, 0.8);
    if (o instanceof SkinnedMesh && (o.name === 'coat' || o.name === 'trousers')) garments[o.name] = o;
  });
  body.updateMatrixWorld(true);

  const cloths: Cloth[] = [];
  const push: number[] = [];
  if (info.cloth && coatBytes && garments.coat) {
    cloths.push(new Cloth(garments.coat, info.cloth.coat, coatBytes));
    push.push(lab ? 0.009 : 0.013);
  }
  if (info.cloth && pantsBytes && garments.trousers) {
    cloths.push(new Cloth(garments.trousers, info.cloth.pants, pantsBytes));
    push.push(0.004);
  }

  // The hair is fixed to the head joint, in the directions the model itself uses.
  const hairs: Mesh[] = [];
  if (info.strands && hairBytes) {
    let head: Bone | undefined;
    body.traverse((o) => {
      if ((o as Bone).isBone && o.name === 'head') head = o as Bone;
    });
    let skinned: SkinnedMesh | undefined;
    body.traverse((o) => {
      if (o instanceof SkinnedMesh && !skinned) skinned = o;
    });
    if (head && skinned) {
      const bind = skinned.skeleton.boneInverses[skinned.skeleton.bones.indexOf(head)];
      const hold = new Group();
      hold.matrixAutoUpdate = false;
      hold.matrix.copy(bind).multiply(new Matrix4().makeTranslation(info.head[0], info.head[2], -info.head[1]));
      head.add(hold);
      for (const m of ribbons(hairBytes, info.strands, new Color(lab ? '#1a1311' : '#121113'), light)) {
        hold.add(m);
        hairs.push(m);
      }
    }
  }

  const mixer = new AnimationMixer(body);
  const act: Record<string, AnimationAction> = Object.fromEntries(
    gltf.animations.map((a) => [a.name, mixer.clipAction(a)]),
  );
  act.walk?.play();
  act.stand?.play();
  act.walk?.setEffectiveWeight(0);
  act.welcome?.play();
  act.welcome?.setEffectiveWeight(0);
  if (act.welcome) act.welcome.timeScale = 0;
  if (act.stand) act.stand.time = lab ? 0 : 3.1;

  const keys = info.cloth?.coat.keys ?? 0;
  let greet = -1;
  const person: Person = {
    root,
    info,
    pos: new Vector2(),
    dir: 0,
    stride: 0,
    step(dt, moved, walking) {
      this.stride += (walking - this.stride) * (1 - Math.exp(-dt * 6));
      const w = this.stride;
      let g = 0;
      if (greet >= 0 && act.welcome) {
        greet += dt;
        const length = act.welcome.getClip().duration;
        g = Math.min(1, greet / 0.3, Math.max(0, (length - greet) / 0.35)) * (1 - w);
        act.welcome.time = Math.min(greet, length - 0.01);
        if (greet >= length || w > 0.6) greet = -1;
      }
      act.walk?.setEffectiveWeight(w);
      act.welcome?.setEffectiveWeight(g);
      act.stand?.setEffectiveWeight(1 - w - g);
      if (act.walk) act.walk.timeScale = w > 0.02 ? Math.max(0.25, moved / Math.max(dt, 0.001) / info.speed) : 1;
      mixer.update(dt);
      if (keys && act.walk) {
        // The cloth follows the walk itself, so a slower walk swings slower.
        const t = (act.walk.time / info.period) * keys;
        const a = Math.floor(t) % keys;
        const b = (a + 1) % keys;
        cloths.forEach((c, i) => c.put(a, b, t - Math.floor(t), clamp(w * 1.15, 0, 1), keys, push[i]));
      }
    },
    welcome() {
      greet = 0;
    },
    dispose() {
      mixer.stopAllAction();
      for (const m of hairs) {
        m.geometry.dispose();
        (m.material as ShaderMaterial).dispose();
      }
      body.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        (o.material as MeshStandardMaterial).dispose();
      });
    },
  };
  // Standing still, with the cloth as it hangs when still.
  person.step(0.016, 0, 0);
  return person;
}

export const BLENDING = AdditiveBlending;
