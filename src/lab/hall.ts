// The hall in 3D: a large laboratory you stand in and walk through.
//
// Each standing place is six pictures, one for each face of a cube around your
// eyes, and six more that say how far away every point in them is. The
// pictures are laid over a surface pushed out to those distances, so walking
// from one place to the next moves through real depth rather than fading
// between two photographs. Tapping reads the object number painted into the
// same distance pictures, so what you touch is exactly what you see.
//
// Everything comes from inside the app. Nothing here reads the notebook: it is
// told the names to write over the objects, and says which one was tapped.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearSRGBColorSpace,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Texture,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { BOUNDS, IDS, SEEN, SPOTS, TOP, type Point, type SpotId, type StationId } from './places';
import { lastPlace, rememberPlace } from './place';
import { clamp, ease, faceOf, lerp, nearestTurn, smooth, type Face } from './turn';

export interface HallLabel {
  id: StationId;
  name: string;
  badge?: string;
}

export interface HallEvents {
  /** An object, or its label, was tapped. */
  onPick: (id: StationId) => void;
  /** You arrived at another place. */
  onSpot: (spot: SpotId) => void;
  /** You began to look around or walk: any hint or tour should step aside. */
  onTouch: () => void;
  onBusy: (busy: boolean) => void;
}

interface Room {
  group: Group;
  find: Record<Face, (u: number, v: number) => StationId | null>;
  /** Each face: its surface, how much of it is solid, and all of it. */
  parts: { geometry: BufferGeometry; solid: number; all: number }[];
}

interface View {
  yaw: number;
  pitch: number;
  fov: number;
}

const FACES: Record<Face, (u: number, w: number) => Point> = {
  f: (u, w) => [u, w, -1],
  r: (u, w) => [1, w, u],
  b: (u, w) => [-u, w, 1],
  l: (u, w) => [-1, w, -u],
  u: (u, w) => [u, 1, w],
  d: (u, w) => [u, -1, -w],
};
const ALL_FACES = Object.keys(FACES) as Face[];
const ALL_SPOTS = Object.keys(SPOTS) as SpotId[];
const GRID = 192;
const DEG = Math.PI / 180;
const DARK = 0x0b0e13;

const asset = (name: string) => `${import.meta.env.BASE_URL}lab/${name}`;
export const closeUp = (id: StationId) => asset(`close-${id}.jpg`);

export function loadPicture(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      img.decode().then(
        () => ok(img),
        () => ok(img),
      );
    };
    img.onerror = () => no(new Error(`Missing picture: ${src}`));
    img.src = src;
  });
}

/** From the model's directions (z up) to the screen's (y up). */
const at = (p: Point) => new Vector3(p[0], p[2], -p[1]);

/** Which way to face to look from one point at another. */
function facing(from: Point, to: Point): { yaw: number; pitch: number } {
  const d = at(to).sub(at(from));
  return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
}

export class Hall {
  spot: SpotId = lastPlace()?.spot ?? 'a';
  busy = false;

  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** A room is about 40 MB once unpacked, and a phone closes a page that holds too much. */
  private readonly keep = matchMedia('(pointer: coarse)').matches ? 2 : 3;
  private readonly canvas = document.createElement('canvas');
  private readonly tagBox = document.createElement('div');
  private readonly stepBox = document.createElement('div');
  private readonly tags = new Map<StationId, { el: HTMLButtonElement; badge: HTMLElement; width: number }>();
  private readonly steps = new Map<SpotId, HTMLButtonElement>();
  private readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(70, 1, 0.05, 3000);
  private readonly here = new Scene();
  private readonly next = new Scene();
  private readonly lights = new Scene();
  private readonly fader = new Scene();
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly target = new WebGLRenderTarget(8, 8);
  private readonly fade = new MeshBasicMaterial({
    map: this.target.texture,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    depthTest: false,
    depthWrite: false,
  });
  private readonly motes = moteMaterial();
  private readonly dial = dialLines();
  private readonly rooms = new Map<SpotId, Promise<Room>>();
  private readonly watcher = new ResizeObserver(() => this.resize());

  private view: View = { yaw: 0, pitch: 0, fov: 70 };
  private room: Room | null = null;
  private width = 0;
  private height = 0;
  private drift = { yaw: 0, pitch: 0, turn: 0 };
  /** Set only while walking: where you are, and where the next room is seen from. */
  private walking: { eye: Vector3; nextEye: Vector3 | null; mix: number } | null = null;
  private frame = 0;
  private loop = 0;
  private paused = false;
  private gone = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly events: HallEvents,
  ) {
    const c = this.canvas;
    c.className = 'lab-canvas';
    c.tabIndex = 0;
    c.setAttribute('role', 'application');
    c.setAttribute(
      'aria-label',
      'The laboratory hall. Drag or use the arrow keys to look around, tap an object to open its section. The Map button lists every section as text.',
    );
    this.renderer = new WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.autoClear = false;
    this.tagBox.className = 'lab-tags';
    this.stepBox.className = 'lab-steps';
    host.append(c, this.tagBox, this.stepBox);
    this.fader.add(new Mesh(new PlaneGeometry(2, 2), this.fade));
    this.lights.add(moteCloud(this.motes), this.dial);
    this.makeSteps();
    this.listen();
  }

  /** Open the hall where you last stood, or at the entrance. `fromDoor` begins a little closer, ready for enter(). */
  async start(fromDoor: boolean): Promise<void> {
    this.room = await this.open(this.spot);
    if (this.gone) return;
    this.here.add(this.room.group);
    const look = lastPlace() ?? facing(SPOTS[this.spot].p, SPOTS[this.spot].look);
    this.view = { yaw: look.yaw, pitch: look.pitch, fov: this.widest() };
    this.resize();
    this.view.fov = this.widest() * (fromDoor ? 0.72 : 1);
    this.draw();
    this.watcher.observe(this.host);
    document.addEventListener('visibilitychange', this.onVisible);
    this.canvas.addEventListener('webglcontextrestored', this.onVisible);
    this.animate();
  }

  /** Give everything back: a phone has little memory and the notebook needs it. */
  dispose() {
    if (this.room) rememberPlace({ spot: this.spot, yaw: this.view.yaw, pitch: this.view.pitch });
    this.gone = true;
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.loop);
    this.watcher.disconnect();
    document.removeEventListener('visibilitychange', this.onVisible);
    for (const k of [...this.rooms.keys()]) this.drop(k);
    this.target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.host.replaceChildren();
  }

  setLabels(labels: HallLabel[]) {
    for (const { id, name, badge } of labels) {
      let tag = this.tags.get(id);
      if (!tag) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'lab-tag off';
        el.tabIndex = -1;
        const mark = document.createElement('i');
        el.append(document.createElement('span'), mark);
        el.onclick = () => this.events.onPick(id);
        this.tagBox.append(el);
        tag = { el, badge: mark, width: 0 };
        this.tags.set(id, tag);
      }
      tag.el.firstElementChild!.textContent = name;
      tag.badge.textContent = badge ?? '';
      tag.badge.hidden = !badge;
      tag.width = 0;
    }
    if (this.room) this.draw();
  }

  /** Stop the moving lights while a panel covers the hall. */
  pause(on: boolean) {
    this.paused = on;
    if (!on) this.animate();
  }

  focus() {
    this.canvas.focus({ preventScroll: true });
  }

  /** Coming in through the door. */
  async enter(): Promise<void> {
    const from = this.widest() * 0.72;
    this.setBusy(true);
    await this.run(1500, (t) => {
      this.view.fov = lerp(from, this.widest(), ease(t));
      this.paint();
    });
    this.setBusy(false);
  }

  /** Turn to an object, walk if it is better seen from another place, then come closer. */
  async goTo(id: StationId): Promise<void> {
    if (this.busy) return;
    const spot = this.bestSpot(id);
    const goal = this.closeView(id, spot);
    if (spot !== this.spot) return this.walk(spot, goal);
    this.setBusy(true);
    const from = { ...this.view };
    const turn = nearestTurn(goal.yaw - from.yaw);
    await this.run(900 + Math.abs(turn) * 250, (raw) => {
      const t = ease(raw);
      this.view = {
        yaw: from.yaw + turn * t,
        pitch: lerp(from.pitch, goal.pitch, t),
        fov: lerp(from.fov, goal.fov, t),
      };
      this.paint();
    });
    this.setBusy(false);
  }

  /** Step back from an object to the whole room. */
  async stepBack(): Promise<void> {
    if (this.busy || this.gone) return;
    this.setBusy(true);
    const from = { ...this.view };
    await this.run(600, (raw) => {
      const t = ease(raw);
      this.view.fov = lerp(from.fov, this.widest(), t);
      this.view.pitch = lerp(from.pitch, clamp(from.pitch, -0.25, 0.2), t);
      this.paint();
    });
    this.setBusy(false);
  }

  async walk(to: SpotId, goal?: View): Promise<void> {
    if (this.busy || !this.room) return;
    this.setBusy(true);
    this.drift = { yaw: 0, pitch: 0, turn: this.drift.turn + 1 };
    let room: Room;
    try {
      room = await this.open(to);
    } catch {
      this.setBusy(false);
      return;
    }
    if (this.gone) return;
    const a = at(SPOTS[this.spot].p);
    const b = at(SPOTS[to].p);
    const way = b.clone().sub(a);
    const end = goal ?? { ...facing(SPOTS[to].p, SPOTS[to].look), fov: this.widest() };
    const from = { ...this.view };
    const along = from.yaw + nearestTurn(Math.atan2(-way.x, -way.z) - from.yaw);
    const final = along + nearestTurn(end.yaw - along);
    const slope = clamp(Math.atan2(way.y, Math.hypot(way.x, way.z)) * 0.6, -0.4, 0.4);
    // Up or down a floor: a short step in each place with a soft change
    // between them, because the straight line runs through the gallery floor.
    const stairs = (this.spot === 'e') !== (to === 'e');
    this.next.clear();
    this.next.add(room.group);
    if (!stairs) solidOnly(this.room, true);
    const walking = (this.walking = { eye: a.clone(), nextEye: null as Vector3 | null, mix: 0 });
    await this.run(1500 + way.length() * 130, (t) => {
      const m = ease(clamp(t * 1.08 - 0.04, 0, 1));
      if (stairs) {
        walking.eye.lerpVectors(a, b, m * 0.22);
        walking.nextEye = b.clone().lerp(a, 0.1 * (1 - m));
      } else {
        walking.eye.lerpVectors(a, b, m);
      }
      const start = smooth(0, 0.4, t);
      const finish = smooth(0.5, 1, t);
      this.view = {
        yaw: lerp(lerp(from.yaw, along, start), final, finish),
        pitch: lerp(lerp(from.pitch, slope, start), end.pitch, finish),
        fov: lerp(lerp(from.fov, this.widest(), start), end.fov, finish),
      };
      walking.mix = stairs ? smooth(0.38, 0.66, t) : smooth(0.2, 0.6, t);
      this.paint();
    });
    if (this.gone) return;
    solidOnly(this.room, false);
    this.here.clear();
    this.here.add(room.group);
    this.room = room;
    this.spot = to;
    this.walking = null;
    this.events.onSpot(to);
    this.setBusy(false);
  }

  // ---- pictures ----------------------------------------------------------

  private open(k: SpotId): Promise<Room> {
    let room = this.rooms.get(k);
    if (room) this.rooms.delete(k);
    else {
      room = this.build(k);
      room.catch(() => this.rooms.delete(k));
    }
    // Kept in the order they were last used, so the oldest is given up first.
    this.rooms.set(k, room);
    for (const old of [...this.rooms.keys()]) {
      if (this.rooms.size <= this.keep) break;
      if (old !== k && old !== this.spot) this.drop(old);
    }
    return room;
  }

  private drop(k: SpotId) {
    const room = this.rooms.get(k);
    this.rooms.delete(k);
    void room?.then(
      (r) =>
        r.group.traverse((o) => {
          if (!(o instanceof Mesh)) return;
          const material = o.material as ShaderMaterial;
          (material.uniforms.picture.value as Texture).dispose();
          material.dispose();
          (o.geometry as BufferGeometry).dispose();
        }),
      () => undefined,
    );
  }

  private async build(k: SpotId): Promise<Room> {
    const eye = at(SPOTS[k].p);
    const room: Room = { group: new Group(), find: {} as Room['find'], parts: [] };
    await Promise.all(
      ALL_FACES.map(async (f) => {
        const [picture, deep] = await Promise.all([
          loadPicture(asset(`hall-${k}-${f}.jpg`)),
          loadPicture(asset(`deep-${k}-${f}.png`)),
        ]);
        const { size, data } = pixels(deep);
        const pixel = (u: number, v: number) =>
          (clamp(Math.floor(v * size), 0, size - 1) * size + clamp(Math.floor(u * size), 0, size - 1)) * 4;
        // Red holds the object number times sixteen; green and blue together
        // hold 0.3 divided by the distance in metres, so near things are finest.
        room.find[f] = (u, v) => IDS[Math.round(data[pixel(u, v)] / 16) - 1] ?? null;
        const surface = surfaceOf(f, eye, (u, v) => {
          const o = pixel(u, v);
          const q = data[o + 1] * 256 + data[o + 2];
          return q ? (0.3 * 65535) / q : 1500;
        });
        const texture = new Texture(picture);
        texture.generateMipmaps = false;
        texture.minFilter = LinearFilter;
        texture.needsUpdate = true;
        const mesh = new Mesh(surface.geometry, skin(texture, f));
        mesh.position.copy(eye);
        mesh.frustumCulled = false;
        room.group.add(mesh);
        room.parts.push(surface);
      }),
    );
    return room;
  }

  // ---- looking around ----------------------------------------------------

  private listen() {
    const { canvas } = this;
    const fingers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    let last = 0;
    const where = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const span = () => {
      const [a, b] = [...fingers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    // A finger that starts on a label must still be able to drag or pinch, so
    // the labels are listened to as well, and only then taken over.
    const hold = (e: PointerEvent) => {
      try {
        if (!canvas.hasPointerCapture(e.pointerId)) canvas.setPointerCapture(e.pointerId);
      } catch {
        // the finger has already gone
      }
    };
    const down = (e: PointerEvent) => {
      if (e.target === canvas) hold(e);
      fingers.set(e.pointerId, where(e));
      moved = fingers.size > 1 ? 99 : 0;
      pinch = fingers.size === 2 ? span() : 0;
      this.drift = { yaw: 0, pitch: 0, turn: this.drift.turn + 1 };
      if (!this.busy) this.events.onTouch();
    };
    const move = (e: PointerEvent) => {
      if (this.busy) return;
      const now = where(e);
      const was = fingers.get(e.pointerId);
      if (!was) {
        if (e.pointerType === 'mouse') canvas.style.cursor = this.objectAt(now) ? 'pointer' : 'grab';
        return;
      }
      fingers.set(e.pointerId, now);
      if (fingers.size === 2) {
        hold(e);
        const wide = span();
        if (pinch && wide) this.zoom(pinch / wide);
        pinch = wide;
        return;
      }
      moved += Math.hypot(now.x - was.x, now.y - was.y);
      if (moved < 6) return;
      hold(e);
      const perPixel = ((this.view.fov * DEG) / this.height) * 1.1;
      const dx = (now.x - was.x) * perPixel;
      const dy = (now.y - was.y) * perPixel;
      const ms = Math.max(6, e.timeStamp - last);
      last = e.timeStamp;
      this.turn(dx, dy);
      this.drift.yaw = lerp(this.drift.yaw, dx / ms, 0.5);
      this.drift.pitch = lerp(this.drift.pitch, dy / ms, 0.5);
    };
    const up = (e: PointerEvent) => {
      const was = fingers.get(e.pointerId);
      fingers.delete(e.pointerId);
      pinch = 0;
      if (!was || fingers.size || this.busy) return;
      if (moved > 6) {
        if (!this.calm) this.coast();
      } else if (e.type === 'pointerup' && e.target === canvas) {
        const id = this.objectAt(was);
        if (id) this.events.onPick(id);
      }
    };
    for (const zone of [canvas, this.tagBox, this.stepBox] as HTMLElement[]) {
      zone.addEventListener('pointerdown', down);
      zone.addEventListener('pointermove', move);
      zone.addEventListener('pointerup', up);
      zone.addEventListener('pointercancel', up);
      zone.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          if (!this.busy) this.zoom(Math.exp(e.deltaY * 0.0012));
        },
        { passive: false },
      );
    }
    canvas.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (!by || this.busy) return;
      e.preventDefault();
      this.events.onTouch();
      this.turn(by[0], by[1]);
    });
  }

  private turn(yaw: number, pitch: number) {
    this.view.yaw += yaw;
    this.view.pitch = clamp(this.view.pitch + pitch, -1.3, 1.2);
    this.draw();
  }

  private zoom(by: number) {
    this.view.fov = clamp(this.view.fov * by, 26, this.widest());
    this.draw();
  }

  /** Carry on turning for a moment after the finger lets go. */
  private coast() {
    const me = this.drift.turn;
    let last = performance.now();
    const step = (now: number) => {
      const d = this.drift;
      if (this.gone || this.busy || me !== d.turn || Math.abs(d.yaw) + Math.abs(d.pitch) < 0.00004) return;
      // By the clock rather than by the frame, or a slow phone would spin on.
      const keep = Math.exp(-clamp(now - last, 0, 300) / 260);
      last = now;
      this.turn(d.yaw * 260 * (1 - keep), d.pitch * 260 * (1 - keep));
      d.yaw *= keep;
      d.pitch *= keep;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private objectAt(p: { x: number; y: number }): StationId | null {
    if (!this.room) return null;
    const d = new Vector3((p.x / this.width) * 2 - 1, 1 - (p.y / this.height) * 2, 0.5)
      .unproject(this.camera)
      .sub(this.camera.position);
    const { face, u, v } = faceOf(d.x, d.y, d.z);
    return this.room.find[face](u, v);
  }

  private bestSpot(id: StationId): SpotId {
    const seen = (k: SpotId) => SEEN[k][id] ?? 0;
    const best = ALL_SPOTS.reduce((a, b) => (seen(b) > seen(a) ? b : a));
    return seen(this.spot) > 0.3 * seen(best) ? this.spot : best;
  }

  private closeView(id: StationId, spot: SpotId): View {
    const [a, b] = BOUNDS[id];
    const eye = SPOTS[spot].p;
    const top = Math.min(b[2], (TOP[id] ?? 99) + 0.3);
    const middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + top) / 2];
    const far = at(middle).distanceTo(at(eye));
    const size = Math.max((b[0] - a[0] + b[1] - a[1]) * 0.6, top - a[2]);
    const fov = ((2 * Math.atan((size * 0.75) / far)) / DEG) * (this.width < this.height ? 1.25 : 1);
    return { ...facing(eye, middle), fov: clamp(fov, 30, this.widest()) };
  }

  // ---- drawing -----------------------------------------------------------

  private setBusy(on: boolean) {
    this.busy = on;
    this.events.onBusy(on);
    if (!on) {
      this.paint();
      this.animate();
    }
  }

  private widest() {
    return this.width < this.height ? 84 : 68;
  }

  private onVisible = () => {
    this.animate();
    if (this.room && !document.hidden) this.draw();
  };

  private resize() {
    const b = this.host.getBoundingClientRect();
    if (!b.width || !b.height || this.gone) return;
    const share = this.width ? this.view.fov / this.widest() : 1;
    this.width = b.width;
    this.height = b.height;
    const density = Math.min(devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(b.width, b.height, false);
    this.target.setSize(b.width * density, b.height * density);
    this.camera.aspect = b.width / b.height;
    this.motes.uniforms.scale.value = b.height * density;
    this.view.fov = clamp(this.widest() * share, 22, this.widest());
    for (const t of this.tags.values()) t.width = 0;
    this.paint();
  }

  /** The slow movement of the lights, about thirty times a second. */
  private animate() {
    if (this.calm || this.loop || this.gone) return;
    let last = 0;
    const step = (now: number) => {
      this.loop = 0;
      if (this.paused || document.hidden || this.gone) return;
      this.loop = requestAnimationFrame(step);
      if (now - last < 30 || this.busy) return;
      last = now;
      this.paint(true);
    };
    this.loop = requestAnimationFrame(step);
  }

  private run(ms: number, step: (t: number) => void): Promise<void> {
    return new Promise((done) => {
      if (this.calm) {
        step(1);
        done();
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        if (this.gone) return done();
        const t = clamp((now - t0) / ms, 0, 1);
        step(t);
        if (t < 1) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
  }

  private draw() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  private paint(lightsOnly = false) {
    if (this.gone || !this.width) return;
    const { camera, renderer, walking } = this;
    const eye = walking?.eye ?? at(SPOTS[this.spot].p);
    const stand = (p: Vector3) => {
      camera.position.copy(p);
      camera.updateMatrixWorld();
    };
    camera.fov = this.view.fov;
    camera.rotation.set(this.view.pitch, this.view.yaw, 0, 'YXZ');
    camera.updateProjectionMatrix();
    const seconds = this.calm ? 3 : performance.now() / 1000;
    this.motes.uniforms.time.value = seconds;
    this.dial.rotation.y = seconds * 0.12;
    renderer.setRenderTarget(null);
    renderer.setClearColor(DARK, 1);
    renderer.clear();
    if (!walking) {
      stand(eye);
      renderer.render(this.here, camera);
      renderer.render(this.lights, camera);
    } else {
      // The next room is drawn first and fills every gap in the one being left.
      stand(walking.nextEye ?? eye);
      renderer.render(this.next, camera);
      if (walking.mix < 1) {
        stand(eye);
        renderer.setRenderTarget(this.target);
        renderer.setClearColor(0, 0);
        renderer.clear();
        renderer.render(this.here, camera);
        renderer.setRenderTarget(null);
        this.fade.color.setScalar(1 - walking.mix);
        this.fade.opacity = 1 - walking.mix;
        renderer.render(this.fader, this.flat);
      }
    }
    if (!lightsOnly && !this.busy) this.placeLabels();
  }

  private makeSteps() {
    for (const k of ALL_SPOTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lab-step';
      b.hidden = true;
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg><span></span>';
      b.lastElementChild!.textContent = SPOTS[k].name;
      b.setAttribute('aria-label', `Walk to: ${SPOTS[k].name}`);
      b.onclick = () => {
        this.events.onTouch();
        void this.walk(k);
      };
      this.stepBox.append(b);
      this.steps.set(k, b);
    }
  }

  /** Labels and arrows, nearest first; one that would overlap another is left out. */
  private placeLabels() {
    const { camera, width: W, height: H } = this;
    const v = new Vector3();
    const project = (p: Vector3) => {
      const front = v.copy(p).applyMatrix4(camera.matrixWorldInverse).z < 0;
      v.applyMatrix4(camera.projectionMatrix);
      return { front, x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
    };
    const used: [number, number, number, number][] = [];
    const free = (r: [number, number, number, number]) => {
      if (used.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) return false;
      used.push(r);
      return true;
    };
    for (const [k, b] of this.steps) {
      const q = project(at(SPOTS[k].mark));
      const y = Math.min(q.y, H - 60);
      const can = SPOTS[this.spot].to.includes(k) && q.front && q.x > 50 && q.x < W - 50 && y > 130;
      b.hidden = !(can && free([q.x - 60, y - 24, q.x + 60, y + 50]));
      b.style.transform = `translate(${q.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
    const found = [...this.tags].map(([id, tag]) => {
      const [a, b] = BOUNDS[id];
      const p = at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.min(b[2], TOP[id] ?? 99) + 0.06]);
      return { id, tag, far: p.distanceTo(camera.position), ...project(p) };
    });
    found.sort((a, b) => a.far - b.far);
    for (const { id, tag, front, x: at0, y: y0 } of found) {
      const half = (tag.width ||= tag.el.offsetWidth) / 2 + 3;
      const y = y0 - 10;
      const x = clamp(at0, half + 4, W - half - 4);
      const seen = front && (SEEN[this.spot][id] ?? 0) > 60 && at0 > -10 && at0 < W + 10 && y > 154 && y < H - 10;
      const show = seen && free([x - half, y - 34, x + half, y + 8]);
      tag.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      tag.el.classList.toggle('off', !show);
      tag.el.tabIndex = show ? 0 : -1;
    }
  }
}

function pixels(img: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const size = (canvas.width = canvas.height = img.naturalWidth);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { size, data: ctx.getImageData(0, 0, size, size).data };
}

/** One face of the cube, pushed out to the distance of what is painted on it. */
function surfaceOf(f: Face, eye: Vector3, distance: (u: number, v: number) => number) {
  const row = GRID + 1;
  const position = new Float32Array(row * row * 3);
  const closeness = new Float32Array(row * row);
  for (let j = 0, n = 0; j <= GRID; j++) {
    for (let i = 0; i <= GRID; i++, n++) {
      const u = i / GRID;
      const v = j / GRID;
      const ray = FACES[f](u * 2 - 1, 1 - v * 2);
      const long = Math.hypot(...ray);
      // The city is drawn on the window itself, or it would slide as you walk.
      const window = ray[2] < 0 ? ((16.05 + eye.z) / -ray[2]) * long : 60;
      const d = Math.min(distance(u, v), window);
      closeness[n] = 1 / d;
      position.set([(ray[0] * d) / long, (ray[1] * d) / long, (ray[2] * d) / long], n * 3);
    }
  }
  // Triangles that bridge a near and a far object go last, so that walking can
  // leave them out.
  const whole: number[] = [];
  const bridges: number[] = [];
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const s = j * row + i;
      for (const t of [
        [s, s + row, s + 1],
        [s + 1, s + row, s + row + 1],
      ]) {
        const c = t.map((x) => closeness[x]);
        (Math.max(...c) - Math.min(...c) > 0.02 ? bridges : whole).push(...t);
      }
    }
  }
  const solid = whole.length;
  for (const x of bridges) whole.push(x);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(whole);
  return { geometry, solid, all: whole.length };
}

function solidOnly(room: Room, on: boolean) {
  for (const p of room.parts) p.geometry.setDrawRange(0, on ? p.solid : p.all);
}

/** The picture is laid on by direction from the eye, so it stays exact where near and far things meet. */
function skin(picture: Texture, f: Face) {
  const v = (p: Point) => new Vector3(...p);
  const middle = v(FACES[f](0, 0));
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      picture: { value: picture },
      ahead: { value: middle },
      across: { value: v(FACES[f](1, 0)).sub(middle) },
      up: { value: v(FACES[f](0, 1)).sub(middle) },
    },
    vertexShader: `
      varying vec3 p;
      void main() {
        p = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D picture;
      uniform vec3 ahead, across, up;
      varying vec3 p;
      void main() {
        vec2 q = vec2(dot(p, across), dot(p, up)) / dot(p, ahead);
        gl_FragColor = vec4(texture2D(picture, clamp(q * .5 + .5, .0004, .9996)).rgb, 1.);
      }`,
  });
}

/** Moving light: motes over the hologram, sparks on the target rings, pulses along the floor. */
function moteMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 600 } },
    vertexShader: `
      attribute vec4 seed; attribute float kind; attribute vec3 tint;
      uniform float time, scale;
      varying vec4 glow;
      void main() {
        vec3 p; float o = 1., size = .02; const float TURN = 6.2832;
        if (kind < .5) {
          float h = fract(seed.x + time * (.03 + .05 * seed.y)), r = 1.55 * sqrt(seed.z), w = seed.w * TURN + time * .12;
          p = vec3(cos(w) * r, 1.05 + h * 1.5, -1.6 + sin(w) * r); o = sin(h * 3.14) * .9; size = .012 + .014 * seed.y;
        } else if (kind < 1.5) {
          float R = seed.y < .25 ? 1.75 : seed.y < .5 ? 1.32 : seed.y < .75 ? .9 : .5;
          float w = seed.x * TURN + time * (.25 + .5 * seed.z) * (seed.y < .5 ? 1. : -1.);
          p = vec3(cos(w) * R, 2.45 + sin(w) * R, -9.6); size = .035;
        } else if (kind < 2.5) {
          float h = fract(seed.x + time * .07);
          p = vec3(seed.y < .5 ? -1.5 : 1.5, .03, seed.z < .6 ? mix(15., 2.8, h) : mix(-6., -15.5, h)); o = sin(h * 3.14); size = .05;
        } else {
          p = vec3(mix(-6., 8., seed.x) + sin(time * .13 + seed.w * 9.) * .5, mix(.6, 5.5, seed.y) + sin(time * .1 + seed.z * 9.) * .3, mix(-13., 13., seed.z));
          o = .32; size = .012;
        }
        vec4 q = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * q;
        gl_PointSize = clamp(size * scale / max(.4, -q.z) * 2.6, 1.5, 26.);
        glow = vec4(tint, o);
      }`,
    fragmentShader: `
      varying vec4 glow;
      void main() {
        float f = smoothstep(1., 0., length(gl_PointCoord - .5) * 2.);
        gl_FragColor = vec4(glow.rgb, f * f * glow.a);
      }`,
  });
}

function moteCloud(material: ShaderMaterial) {
  const n = 330;
  const seed = Float32Array.from({ length: n * 4 }, () => Math.random());
  const kind = Float32Array.from({ length: n }, (_, i) => (i < 150 ? 0 : i < 190 ? 1 : i < 240 ? 2 : 3));
  const tint = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const colour = kind[i] === 0 ? [0.5, 0.88, 1] : kind[i] === 1 && i % 2 === 0 ? [0.55, 0.9, 1] : [1, 0.83, 0.56];
    tint.set(colour, i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new BufferAttribute(seed, 4));
  g.setAttribute('kind', new BufferAttribute(kind, 1));
  g.setAttribute('tint', new BufferAttribute(tint, 3));
  const points = new Points(g, material);
  points.frustumCulled = false;
  return points;
}

/** The dial of light turning around the hologram table. */
function dialLines() {
  const lines: number[] = [];
  for (let i = 0; i < 120; i++) {
    const w = (i / 120) * 2 * Math.PI;
    const outer = i % 10 ? 1.74 : 1.82;
    lines.push(Math.cos(w) * 1.7, 0, Math.sin(w) * 1.7, Math.cos(w) * outer, 0, Math.sin(w) * outer);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(lines, 3));
  const dial = new LineSegments(
    g,
    new LineBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false }),
  );
  dial.position.set(0, 1.02, -1.6);
  return dial;
}
