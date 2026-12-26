// The building in 3D: five floors you stand in, walk through and take the lift
// between.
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
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CustomBlending,
  DoubleSide,
  Group,
  LinearFilter,
  Color,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  DirectionalLight,
  PMREMGenerator,
  SRGBColorSpace,
  Scene,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  Texture,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { makeShelf, type BookRef, type Shelf } from './books';
import type { Person, Who } from './people';
import { FLOORS, lookAt, TOP, type Floor, type FloorId, type Point, type SpotId, type StationId } from './floors';
import { lastPlace, rememberPlace } from './place';
import { clamp, ease, faceOf, lerp, nearestTurn, smooth, type Face } from './turn';

export interface WorldLabel {
  id: StationId;
  name: string;
  badge?: string;
}

export interface WorldEvents {
  /** An object, or its label, was tapped. `tile` is set for the lobby screen. */
  onPick: (id: StationId, tile?: number | null) => void;
  /** A book on the library shelves was tapped. */
  onBook?: (id: string) => void;
  /** You arrived at another place. */
  onSpot: (spot: SpotId) => void;
  /** You arrived on another floor. */
  onFloor: (floor: FloorId) => void;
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
const GRID = 176;
const DEG = Math.PI / 180;
const DARK = 0x0b0e13;
/** Where the glass roof of the lobby is, so the sky above it does not slide as you walk. */
const ROOF: Partial<Record<FloorId, number>> = { '0': 19.05 };

/** 1 while the room is being used as the light around the people. */
const linear = { value: 0 };

const asset = (name: string) => `${import.meta.env.BASE_URL}lab/${name}`;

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
const at = (p: Point | readonly [number, number, number]) => new Vector3(p[0], p[2], -p[1]);

/** Which way to face to look from one point at another. */
function facing(from: Point, to: Point): { yaw: number; pitch: number } {
  const d = at(to).sub(at(from));
  return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
}

export class World {
  floor: Floor;
  spot: SpotId;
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
  /** The people, and the light they stand in. */
  private readonly live = new Scene();
  private readonly people = new Map<Who, Person>();
  private readonly light = {
    sky: { value: new Color(1.0, 0.9, 0.8) },
    sun: { value: new Color(1.9, 1.7, 1.45) },
    sunDir: { value: new Vector3(0.35, 0.75, 0.7).normalize() },
  };
  private lastTick = 0;
  private lit = false;
  /** The books on the library wall: made by the app, not by the pictures. */
  private readonly props = new Scene();
  private shelf: Shelf | null = null;
  private clock: { group: Group; hands: Mesh[]; canvas: HTMLCanvasElement; texture: CanvasTexture; told: string } | null = null;
  /** Rooms by floor and place, e.g. '2c'. */
  private readonly rooms = new Map<string, Promise<Room>>();
  private readonly watcher = new ResizeObserver(() => this.resize());

  private view: View = { yaw: 0, pitch: 0, fov: 70 };
  private room: Room | null = null;
  private width = 0;
  private height = 0;
  private drift = { yaw: 0, pitch: 0, turn: 0 };
  /** Set only while walking: where you are, and where the next room is seen from. */
  private walking: { eye: Vector3; nextEye: Vector3 | null; mix: number } | null = null;
  private hurry = 0;
  private frame = 0;
  private loop = 0;
  private paused = false;
  private gone = false;
  private shade = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly events: WorldEvents,
    start?: { floor?: FloorId; spot?: SpotId },
  ) {
    const was = lastPlace();
    this.floor = FLOORS[start?.floor ?? was?.floor ?? '0'] ?? FLOORS['0'];
    this.spot = start?.spot ?? (was && this.floor.spots[was.spot] ? was.spot : this.floor.order[0]);
    const c = this.canvas;
    c.className = 'lab-canvas';
    c.tabIndex = 0;
    c.setAttribute('role', 'application');
    c.setAttribute(
      'aria-label',
      'Bawar’s Lab. Drag or use the arrow keys to look around, tap an object to open its section. The Map button lists every section as text.',
    );
    this.renderer = new WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' });
    // The pictures of the rooms are drawn exactly as they were rendered, by a
    // shader of this file's own which does no conversion. The people are lit
    // here and now, so they need the usual tone mapping and colour handling.
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.autoClear = false;
    this.tagBox.className = 'lab-tags';
    this.stepBox.className = 'lab-steps';
    host.append(c, this.tagBox, this.stepBox);
    this.fader.add(new Mesh(new PlaneGeometry(2, 2), this.fade));
    this.lights.add(moteCloud(this.motes));
    this.makeSteps();
    this.listen();
  }

  /** Open where you last stood. `fromDoor` begins a little closer, ready for enter(). */
  async start(fromDoor: boolean): Promise<void> {
    this.room = await this.open(this.spot);
    if (this.gone) return;
    this.here.add(this.room.group);
    const was = lastPlace();
    const look = was?.floor === this.floor.id ? was : facing(this.here0(), lookAt(this.floor, this.floor.spots[this.spot]));
    this.view = { yaw: look.yaw, pitch: look.pitch, fov: this.widest() };
    this.makeClock();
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
    if (this.room) rememberPlace({ floor: this.floor.id, spot: this.spot, yaw: this.view.yaw, pitch: this.view.pitch });
    this.gone = true;
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.loop);
    this.watcher.disconnect();
    document.removeEventListener('visibilitychange', this.onVisible);
    for (const k of [...this.rooms.keys()]) this.drop(k);
    this.dropClock();
    for (const p of this.people.values()) p.dispose();
    this.people.clear();
    this.shelf?.dispose();
    this.target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.host.replaceChildren();
  }

  setLabels(labels: WorldLabel[]) {
    const want = new Set(labels.map((l) => l.id));
    for (const [id, tag] of this.tags) {
      if (want.has(id)) continue;
      tag.el.remove();
      this.tags.delete(id);
    }
    for (const { id, name, badge } of labels) {
      let tag = this.tags.get(id);
      if (!tag) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'lab-tag off';
        el.tabIndex = -1;
        const mark = document.createElement('i');
        el.append(document.createElement('span'), mark);
        el.onclick = () => this.events.onPick(id, null);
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

  /** Your references, standing on the library shelves. */
  setBooks(books: BookRef[]) {
    if (this.shelf) {
      this.props.remove(this.shelf.group);
      this.shelf.dispose();
      this.shelf = null;
    }
    if (this.floor.id === '1' && books.length) {
      this.shelf = makeShelf(books);
      if (this.shelf) this.props.add(this.shelf.group);
    }
    this.draw();
  }

  /** Stop the moving lights while a panel covers the view. */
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
    if (!this.floor.bounds[id]) return;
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
    if (this.busy || !this.room || !this.floor.spots[to] || to === this.spot) return;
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
    const a = at(this.floor.spots[this.spot].p);
    const b = at(this.floor.spots[to].p);
    const way = b.clone().sub(a);
    const end = goal ?? { ...facing(this.floor.spots[to].p, lookAt(this.floor, this.floor.spots[to])), fov: this.widest() };
    const from = { ...this.view };
    const along = from.yaw + nearestTurn(Math.atan2(-way.x, -way.z) - from.yaw);
    const final = along + nearestTurn(end.yaw - along);
    const slope = clamp(Math.atan2(way.y, Math.hypot(way.x, way.z)) * 0.6, -0.4, 0.4);
    this.next.clear();
    this.next.add(room.group);
    solidOnly(this.room, true);
    const walking = (this.walking = { eye: a.clone(), nextEye: null as Vector3 | null, mix: 0 });
    const paths = [...this.people].map(([k, p]) => ({
      p,
      from: { x: p.pos.x, y: p.pos.y, dir: p.dir },
      to: this.spotFor(k, to),
    }));
    const ms = 1500 + way.length() * 130;
    let was = 0;
    let lastAt = performance.now();
    await this.run(ms, (t) => {
      const m = ease(clamp(t * 1.08 - 0.04, 0, 1));
      walking.eye.lerpVectors(a, b, m);
      if (paths.length) {
        const now = performance.now();
        const dt = clamp((now - lastAt) / 1000, 0.001, 0.05);
        lastAt = now;
        // They set off, walk, and slow to a stop; their feet are told how far
        // they went this frame, so a step never slides.
        const onFoot = smooth(0, 0.18, t) * (1 - smooth(0.86, 1, t));
        for (const q of paths) {
          const dx = q.to.x - q.from.x;
          const dy = q.to.y - q.from.y;
          q.p.pos.set(q.from.x + dx * m, q.from.y + dy * m);
          const heading = Math.atan2(dx, -dy);
          q.p.dir = lerp(q.from.dir + nearestTurn(heading - q.from.dir), q.to.dir, smooth(0.62, 1, t));
          this.putPerson(q.p);
          q.p.step(dt, Math.abs(m - was) * Math.hypot(dx, dy), onFoot);
        }
        was = m;
      }
      const begin = smooth(0, 0.4, t);
      const finish = smooth(0.5, 1, t);
      this.view = {
        yaw: lerp(lerp(from.yaw, along, begin), final, finish),
        pitch: lerp(lerp(from.pitch, slope, begin), end.pitch, finish),
        fov: lerp(lerp(from.fov, this.widest(), begin), end.fov, finish),
      };
      walking.mix = smooth(0.2, 0.6, t);
      this.paint();
    });
    if (this.gone) return;
    solidOnly(this.room, false);
    this.here.clear();
    this.here.add(room.group);
    this.room = room;
    this.spot = to;
    this.walking = null;
    this.standPeople();
    this.events.onSpot(to);
    this.setBusy(false);
  }

  /** Take the lift to another floor: the doors close, and open on the new floor. */
  async goToFloor(id: FloorId, spot?: SpotId): Promise<void> {
    if (this.busy || this.gone || !FLOORS[id]) return;
    if (id === this.floor.id) {
      const k = spot ?? this.floor.order[0];
      if (k !== this.spot) await this.walk(k);
      return;
    }
    this.setBusy(true);
    const next = FLOORS[id];
    const land = spot && next.spots[spot] ? spot : next.order[0];
    await this.run(this.calm ? 1 : 700, (t) => {
      this.shade = ease(t);
      this.paint();
    });
    let room: Room;
    try {
      room = await this.open(land, next);
    } catch {
      this.shade = 0;
      this.setBusy(false);
      return;
    }
    if (this.gone) return;
    const old = this.floor;
    this.floor = next;
    this.spot = land;
    this.room = room;
    this.here.clear();
    this.here.add(room.group);
    for (const k of [...this.rooms.keys()]) if (k.startsWith(old.id) && k !== `${old.id}${old.order[0]}`) this.drop(k);
    const look = facing(next.spots[land].p, lookAt(next, next.spots[land]));
    this.view = { yaw: look.yaw, pitch: look.pitch, fov: this.widest() };
    this.standPeople(land);
    this.dropClock();
    this.makeClock();
    this.setBooks([]);
    this.events.onFloor(id);
    this.events.onSpot(land);
    await this.run(this.calm ? 1 : 900, (t) => {
      this.shade = 1 - ease(t);
      this.paint();
    });
    this.shade = 0;
    this.setBusy(false);
  }



  // ---- the clock on the lift wall ---------------------------------------

  /**
   * The great clock above the lifts. Its ring and its numbers are part of the
   * picture; the hands and the date under them are drawn here, so the clock
   * is this moment's, not the moment the picture was made.
   */
  private makeClock() {
    if (this.clock || this.floor.id !== '0') return;
    const group = new Group();
    group.position.set(0, 7.75, -18.42);
    const gold = new MeshBasicMaterial({ color: 0xf3cf92, toneMapped: false });
    const white = new MeshBasicMaterial({ color: 0xfff4df, toneMapped: false });
    const red = new MeshBasicMaterial({ color: 0xff9a4d, toneMapped: false });
    const hand = (w: number, long: number, back: number, material: MeshBasicMaterial, z: number) => {
      const shape = new Shape();
      shape.moveTo(-w / 2, -back);
      shape.lineTo(w / 2, -back);
      shape.lineTo(w * 0.3, long);
      shape.lineTo(-w * 0.3, long);
      shape.closePath();
      const mesh = new Mesh(new ShapeGeometry(shape), material);
      mesh.position.z = z;
      group.add(mesh);
      return mesh;
    };
    const hands = [hand(0.13, 0.92, 0.2, white, 0), hand(0.09, 1.38, 0.25, white, 0.02), hand(0.028, 1.5, 0.35, red, 0.04)];
    const hub = new Mesh(new CircleGeometry(0.1, 32), gold);
    hub.position.z = 0.06;
    group.add(hub);
    const canvas = document.createElement('canvas');
    canvas.width = 1392;
    canvas.height = 298;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const panel = new Mesh(new PlaneGeometry(2.84, 0.58), new MeshBasicMaterial({ map: texture, toneMapped: false }));
    panel.position.set(0, -2.29, -0.02);
    group.add(panel);
    this.props.add(group);
    this.clock = { group, hands, canvas, texture, told: '' };
    this.tellTime();
  }

  private tellTime() {
    const c = this.clock;
    if (!c) return;
    const now = new Date();
    const s = now.getSeconds();
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    c.hands[0].rotation.z = (-h / 12) * 2 * Math.PI;
    c.hands[1].rotation.z = (-m / 60) * 2 * Math.PI;
    c.hands[2].rotation.z = (-s / 60) * 2 * Math.PI;
    const minute = `${now.getHours()}:${now.getMinutes()}`;
    if (minute === c.told) return;
    c.told = minute;
    const x = c.canvas.getContext('2d');
    if (!x) return;
    x.fillStyle = '#080a0d';
    x.fillRect(0, 0, 1392, 298);
    x.textBaseline = 'middle';
    x.textAlign = 'left';
    x.fillStyle = '#ffd9a0';
    x.font = '700 190px Jost, system-ui, sans-serif';
    x.fillText(now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }), 60, 158);
    x.fillStyle = '#fff6e6';
    x.font = '700 96px Jost, system-ui, sans-serif';
    x.fillText(now.toLocaleDateString(undefined, { weekday: 'long' }), 640, 102);
    x.fillStyle = '#d6c4a6';
    x.font = '500 78px Jost, system-ui, sans-serif';
    x.fillText(now.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), 640, 206, 720);
    c.texture.needsUpdate = true;
  }

  private dropClock() {
    if (!this.clock) return;
    this.props.remove(this.clock.group);
    this.clock.texture.dispose();
    this.clock.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as MeshBasicMaterial).dispose();
      }
    });
    this.clock = null;
  }

  // ---- the people -------------------------------------------------------

  /**
   * Bring Bawar, and Dr. Huner beside him, into the building. The files are
   * fetched only when they are wanted, so a device that cannot manage them,
   * or a person who has turned the walk off, never pays for them.
   */
  async showPeople(who: Who[]): Promise<void> {
    if (this.calm) return;
    for (const [k, p] of this.people) {
      if (who.includes(k)) continue;
      this.live.remove(p.root);
      p.dispose();
      this.people.delete(k);
    }
    if (!who.length) return;
    const { makePerson } = await import('./people');
    for (const k of who) {
      if (this.people.has(k) || this.gone) continue;
      try {
        const person = await makePerson(k, this.light);
        if (this.gone) return void person.dispose();
        this.people.set(k, person);
        this.live.add(person.root);
      } catch {
        // No people on this device; the building itself still works.
      }
    }
    this.litRoom();
    this.standPeople();
    this.draw();
  }

  /** Who is here, so the page can greet with them. */
  person(who: Who): Person | undefined {
    return this.people.get(who);
  }

  /** The light around the people is the room they are standing in. */
  private litRoom() {
    if (this.lit || !this.room || !this.people.size) return;
    this.lit = true;
    const key = new DirectionalLight('#ffe9d0', 2.1);
    key.position.copy(this.light.sunDir.value);
    this.live.add(key);
    try {
      const env = new Scene();
      const eye = at(this.here0());
      this.room.group.position.copy(eye).negate();
      env.add(this.room.group);
      linear.value = 1;
      const maker = new PMREMGenerator(this.renderer);
      this.live.environment = maker.fromScene(env, 0.01, 0.1, 400).texture;
      maker.dispose();
      linear.value = 0;
      this.room.group.position.set(0, 0, 0);
      this.here.add(this.room.group);
    } catch {
      linear.value = 0;
    }
  }

  /** Where each person stands at a place: a little ahead of you, to one side. */
  private spotFor(who: Who, spot: SpotId, floor = this.floor): { x: number; y: number; dir: number } {
    const s = floor.spots[spot];
    const look = lookAt(floor, s);
    const dx = look[0] - s.p[0];
    const dy = look[1] - s.p[1];
    const far = Math.hypot(dx, dy) || 1;
    const ahead = Math.min(3.6, far * 0.55);
    // Beside the way you are looking, never in front of it: nobody wants a
    // colleague standing between them and the screen they are reading.
    const side = (who === 'bawar' ? 1 : -1) * (this.people.size > 1 ? 1.05 : 1.1);
    const x = s.p[0] + (dx / far) * ahead - (dy / far) * side;
    const y = s.p[1] + (dy / far) * ahead + (dx / far) * side;
    // Turned back towards you, a little, the way someone walking with you does.
    return { x, y, dir: Math.atan2(s.p[0] - x, -(s.p[1] - y)) + (who === 'bawar' ? -0.25 : 0.25) };
  }

  private standPeople(spot: SpotId = this.spot) {
    for (const [k, p] of this.people) {
      const q = this.spotFor(k, spot);
      p.pos.set(q.x, q.y);
      p.dir = q.dir;
      p.stride = 0;
      this.putPerson(p);
    }
  }

  private putPerson(p: Person) {
    p.root.position.set(p.pos.x, 0, -p.pos.y);
    p.root.rotation.y = p.dir;
  }

  /** The small movements of standing, breathing and greeting. */
  private tick() {
    if (!this.people.size) return;
    const now = performance.now();
    const dt = clamp((now - (this.lastTick || now)) / 1000, 0, 0.05);
    this.lastTick = now;
    if (!this.walking) for (const p of this.people.values()) p.step(dt, 0, 0);
  }

  // ---- pictures ----------------------------------------------------------

  private here0(): Point {
    return this.floor.spots[this.spot].p;
  }

  private open(k: SpotId, floor: Floor = this.floor): Promise<Room> {
    const key = `${floor.id}${k}`;
    let room = this.rooms.get(key);
    if (room) this.rooms.delete(key);
    else {
      room = this.build(k, floor);
      room.catch(() => this.rooms.delete(key));
    }
    // Kept in the order they were last used, so the oldest is given up first.
    this.rooms.set(key, room);
    for (const old of [...this.rooms.keys()]) {
      if (this.rooms.size <= this.keep) break;
      if (old !== key && old !== `${this.floor.id}${this.spot}`) this.drop(old);
    }
    return room;
  }

  private drop(key: string) {
    const room = this.rooms.get(key);
    this.rooms.delete(key);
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

  private async build(k: SpotId, floor: Floor): Promise<Room> {
    const eye = at(floor.spots[k].p);
    const ids = floor.ids;
    const roof = ROOF[floor.id];
    const room: Room = { group: new Group(), find: {} as Room['find'], parts: [] };
    await Promise.all(
      ALL_FACES.map(async (f) => {
        const [picture, deep] = await Promise.all([
          loadPicture(asset(`${floor.id}${k}-${f}.webp`)),
          loadPicture(asset(`${floor.id}${k}-${f}.png`)),
        ]);
        const { size, data } = pixels(deep);
        const pixel = (u: number, v: number) =>
          (clamp(Math.floor(v * size), 0, size - 1) * size + clamp(Math.floor(u * size), 0, size - 1)) * 4;
        // Red holds the object number times eight; green and blue together
        // hold 0.3 divided by the distance in metres, so near things are finest.
        room.find[f] = (u, v) => ids[Math.round(data[pixel(u, v)] / 8) - 1] ?? null;
        const surface = surfaceOf(f, eye, roof, (u, v) => {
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
        if (e.pointerType === 'mouse') canvas.style.cursor = this.bookAt(now) || this.objectAt(now) ? 'pointer' : 'grab';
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
        const book = this.bookAt(was);
        if (book) {
          this.events.onBook?.(book);
          return;
        }
        const id = this.objectAt(was);
        if (id) this.events.onPick(id, this.tileAt(was, id));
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

  private ray(p: { x: number; y: number }) {
    return new Vector3((p.x / this.width) * 2 - 1, 1 - (p.y / this.height) * 2, 0.5)
      .unproject(this.camera)
      .sub(this.camera.position);
  }

  /** A book is nearer than the wall behind it, so it is looked at first. */
  private bookAt(p: { x: number; y: number }): string | null {
    if (!this.shelf || !this.room) return null;
    const way = this.ray(p).normalize();
    const hit = this.shelf.hit(this.camera.position, way);
    if (!hit) return null;
    // Only when the shelf itself is what is being looked at, so a book cannot
    // be tapped through a wall from the other end of the floor.
    const { face, u, v } = faceOf(way.x, way.y, way.z);
    return this.room.find[face](u, v) === 'refs' ? hit.id : null;
  }

  private objectAt(p: { x: number; y: number }): StationId | null {
    if (!this.room) return null;
    const d = this.ray(p);
    const { face, u, v } = faceOf(d.x, d.y, d.z);
    return this.room.find[face](u, v);
  }

  /**
   * Which of the six choices on the lobby's curved glass was touched. The
   * glass is a cylinder of radius 3.1 m centred 3.2 m behind the screen, and
   * the six tiles are laid out on it in two rows of three.
   */
  private tileAt(p: { x: number; y: number }, id: StationId): number | null {
    if (id !== 'screen' || this.floor.id !== '0') return null;
    const o = this.camera.position;
    const v = this.ray(p).normalize();
    const cx = o.x;
    const cy = -o.z + 3.2;
    const A = v.x * v.x + v.z * v.z;
    const B = cx * v.x + cy * -v.z;
    const under = B * B - A * (cx * cx + cy * cy - 9.57);
    if (under <= 0 || A <= 0) return null;
    const t = (-B + Math.sqrt(under)) / A;
    const a = (Math.atan2(cy + -v.z * t, cx + v.x * t) * 180) / Math.PI;
    const X = ((121.5 - a) / 63) * 2900;
    const Y = (1 - (o.y + v.y * t - 0.88) / 1.74) * 1140;
    const i = Math.floor((X - 60) / 927);
    const j = Math.floor((Y - 215) / 440);
    return i >= 0 && i < 3 && j >= 0 && j < 2 ? j * 3 + i : null;
  }

  private bestSpot(id: StationId): SpotId {
    const seen = (k: SpotId) => this.floor.seen[k]?.[id] ?? 0;
    const best = this.floor.order.reduce((a, b) => (seen(b) > seen(a) ? b : a));
    return seen(this.spot) > 0.3 * seen(best) ? this.spot : best;
  }

  private closeView(id: StationId, spot: SpotId): View {
    const [a, b] = this.floor.bounds[id];
    const eye = this.floor.spots[spot].p;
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

  /** Straight to the end of the walk, for anyone in a hurry. */
  skip() {
    if (this.busy) this.hurry++;
  }

  private run(ms: number, step: (t: number) => void): Promise<void> {
    return new Promise((done) => {
      if (this.calm) {
        step(1);
        done();
        return;
      }
      const t0 = performance.now();
      const skipped = this.hurry;
      const tick = (now: number) => {
        if (this.gone) return done();
        const t = this.hurry !== skipped ? 1 : clamp((now - t0) / ms, 0, 1);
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
    const eye = walking?.eye ?? at(this.here0());
    const stand = (p: Vector3) => {
      camera.position.copy(p);
      camera.updateMatrixWorld();
    };
    camera.fov = this.view.fov;
    camera.rotation.set(this.view.pitch, this.view.yaw, 0, 'YXZ');
    camera.updateProjectionMatrix();
    const seconds = this.calm ? 3 : performance.now() / 1000;
    this.motes.uniforms.time.value = seconds;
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
    if (this.clock) this.tellTime();
    if (this.shelf) this.shelf.group.visible = (this.floor.seen[this.spot]?.refs ?? 0) > 0;
    if (this.shelf || this.clock) renderer.render(this.props, camera);
    if (this.people.size) {
      this.tick();
      renderer.render(this.live, camera);
    }
    if (this.shade > 0) {
      // In the lift, between floors.
      this.fade.color.setScalar(0);
      this.fade.opacity = this.shade;
      renderer.render(this.fader, this.flat);
    }
    if (!lightsOnly && !this.busy) this.placeLabels();
    else if (this.busy) this.hideLabels();
  }

  private stepsFor = '';

  private makeSteps() {
    this.stepsFor = this.floor.id;
    for (const [k, b] of this.steps) {
      b.remove();
      this.steps.delete(k);
    }
    for (const k of this.floor.order) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lab-step';
      b.hidden = true;
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg><span></span>';
      b.lastElementChild!.textContent = this.floor.spots[k].name;
      b.setAttribute('aria-label', `Walk to: ${this.floor.spots[k].name}`);
      b.onclick = () => {
        this.events.onTouch();
        void this.walk(k);
      };
      this.stepBox.append(b);
      this.steps.set(k, b);
    }
  }

  private hideLabels() {
    for (const b of this.steps.values()) b.hidden = true;
    for (const t of this.tags.values()) {
      t.el.classList.add('off');
      t.el.tabIndex = -1;
    }
  }

  /** Labels and arrows, nearest first; one that would overlap another is left out. */
  private placeLabels() {
    const { camera, width: W, height: H, floor } = this;
    // The places are named by floor, so the arrows are rebuilt on each one.
    if (this.stepsFor !== floor.id) this.makeSteps();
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
    const me = floor.spots[this.spot];
    for (const [k, b] of this.steps) {
      const s = floor.spots[k];
      if (!s) {
        b.hidden = true;
        continue;
      }
      // The arrow is drawn on the floor a few metres along the way, not at the
      // place itself, which on a long floor would be a speck on the horizon.
      const d = Math.hypot(s.p[0] - me.p[0], s.p[1] - me.p[1]) || 1;
      const n = Math.min(d, 6.2);
      const q = project(at([me.p[0] + ((s.p[0] - me.p[0]) / d) * n, me.p[1] + ((s.p[1] - me.p[1]) / d) * n, 0.02]));
      const y = Math.min(q.y, H - 60);
      const can = me.to.includes(k) && q.front && q.x > 50 && q.x < W - 50 && y > 130;
      b.hidden = !(can && free([q.x - 60, y - 24, q.x + 60, y + 50]));
      b.style.transform = `translate(${q.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
    const found = [...this.tags].flatMap(([id, tag]) => {
      const box = floor.bounds[id];
      if (!box) {
        tag.el.classList.add('off');
        tag.el.tabIndex = -1;
        return [];
      }
      const [a, b] = box;
      const p = at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.min(b[2], TOP[id] ?? 99) + 0.06]);
      return [{ id, tag, far: p.distanceTo(camera.position), ...project(p) }];
    });
    found.sort((a, b) => a.far - b.far);
    for (const { id, tag, front, x: at0, y: y0 } of found) {
      const half = (tag.width ||= tag.el.offsetWidth) / 2 + 3;
      const y = y0 - 10;
      const x = clamp(at0, half + 4, W - half - 4);
      const seen = front && (floor.seen[this.spot]?.[id] ?? 0) > 700 && at0 > -10 && at0 < W + 10 && y > 154 && y < H - 10;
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
function surfaceOf(f: Face, eye: Vector3, roof: number | undefined, distance: (u: number, v: number) => number) {
  const row = GRID + 1;
  const position = new Float32Array(row * row * 3);
  const closeness = new Float32Array(row * row);
  for (let j = 0, n = 0; j <= GRID; j++) {
    for (let i = 0; i <= GRID; i++, n++) {
      const u = i / GRID;
      const v = j / GRID;
      const ray = FACES[f](u * 2 - 1, 1 - v * 2);
      const long = Math.hypot(...ray);
      // The sky is drawn on the glass roof itself, or it would slide as you walk.
      const out = roof !== undefined && ray[1] > 0 ? ((roof - eye.y) / ray[1]) * long : 1e9;
      const d = Math.min(distance(u, v), out);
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
      linear,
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
      uniform float linear;
      varying vec3 p;
      void main() {
        vec2 q = vec2(dot(p, across), dot(p, up)) / dot(p, ahead);
        vec3 c = texture2D(picture, clamp(q * .5 + .5, .0004, .9996)).rgb;
        // For the light around the people the picture is read back as light,
        // with the bright places counting for much more than their colour says.
        if (linear > .5) c = pow(c, vec3(2.2)) * (1. + 5. * smoothstep(.82, 1., max(c.r, c.g)));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}

/** Dust in the light, so a still picture is never quite still. */
function moteMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 600 } },
    vertexShader: `
      attribute vec4 seed; attribute vec3 tint;
      uniform float time, scale;
      varying vec4 glow;
      void main() {
        vec3 p = vec3(
          mix(-9., 9., seed.x) + sin(time * .13 + seed.w * 9.) * .6,
          mix(.5, 5.2, seed.y) + sin(time * .1 + seed.z * 9.) * .35,
          mix(-13., 13., seed.z) + cos(time * .11 + seed.x * 7.) * .6);
        vec4 q = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * q;
        gl_PointSize = clamp(.013 * scale / max(.4, -q.z) * 2.6, 1.5, 22.);
        glow = vec4(tint, .3);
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
  const n = 180;
  const seed = Float32Array.from({ length: n * 4 }, () => Math.random());
  const tint = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) tint.set(i % 3 ? [1, 0.86, 0.62] : [0.6, 0.86, 1], i * 3);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new BufferAttribute(seed, 4));
  g.setAttribute('tint', new BufferAttribute(tint, 3));
  const points = new Points(g, material);
  points.frustumCulled = false;
  return points;
}
