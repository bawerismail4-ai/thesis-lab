// The building: five floors, and what stands on each of them.
//
// The pictures, the distances, the boxes around each object and how much of
// each object can be seen from each standing place all come from
// src/lab/floors.json, which is written by the script that packs the renders
// (packall.py) straight out of the 3D model, so the numbers can never drift
// from the pictures.
//
// What is written by hand here is only what the model cannot know: what each
// floor and each standing place is CALLED, and which places you can walk to
// from which. Nothing here reads the notebook; core/building.ts does that.

import data from './floors.json';

export type FloorId = '0' | '1' | '2' | '3' | '4';
export type SpotId = string;
export type StationId = string;
export type Point = readonly [number, number, number];

interface Packed {
  ids: StationId[];
  spots: Record<string, [number, number, number]>;
  seen: Record<string, Record<string, number>>;
  bounds: Record<string, [[number, number, number], [number, number, number]]>;
}

const packed = data as unknown as Record<string, Packed>;

export interface Spot {
  id: SpotId;
  name: string;
  /** Where your eyes are. */
  p: Point;
  /** What you face on arriving: an object's name, or a point. */
  look: StationId | Point;
  /** The places you can walk to from here, in the order they are offered. */
  to: readonly SpotId[];
}

export interface Floor {
  id: FloorId;
  /** 'Ground floor', 'First floor', … */
  level: string;
  name: string;
  /** One line, for the lift and the floor guide. */
  about: string;
  ids: readonly StationId[];
  spots: Record<SpotId, Spot>;
  order: readonly SpotId[];
  seen: Record<SpotId, Record<StationId, number>>;
  bounds: Record<StationId, readonly [Point, Point]>;
}

/** How high a label sits where the top of the box is too high to read. */
export const TOP: Record<string, number> = {
  refs: 4.2,
  lift: 2.3,
  screen: 4.6,
  clock: 6,
  reception: 2.4,
  catalogue: 2.2,
  meet: 1.9,
  desk: 1.4,
  thesis: 1.6,
  bigchamber: 2.6,
  'eval-stability': 2.6,
  'eval-invivo': 2.2,
  characterisation: 2.2,
  surfaces: 1.8,
};

/** The names, place by place. The rest of each floor is read from the model. */
const PLAN: Record<FloorId, { level: string; name: string; about: string; spots: [SpotId, string, StationId | Point, SpotId[]][] }> = {
  '0': {
    level: 'Ground floor',
    name: 'Reception',
    about: 'The lobby: the clock, the coffee bar, the seats, and the screen that opens everything in the app.',
    spots: [
      ['a', 'The doors', 'screen', ['b', 'd', 'c']],
      ['b', 'In front of the screen', 'screen', ['a', 'c', 'd', 'e']],
      ['c', 'The coffee bar', 'coffee', ['b', 'd', 'e']],
      ['d', 'Reception desk', 'reception', ['b', 'c', 'e']],
      ['e', 'The lifts', 'clock', ['b', 'c', 'd']],
    ],
  },
  '1': {
    level: 'First floor',
    name: 'Library, meeting room and writing room',
    about: 'Your references on the shelves, the room you and Dr. Huner share, and the desk where the thesis is written.',
    spots: [
      ['a', 'By the lifts', 'refs', ['b', 'c', 'd']],
      ['b', 'The reference wall', 'refs', ['a', 'c', 'd']],
      ['c', 'The meeting room', 'meet', ['a', 'b', 'd']],
      ['d', 'The writing room', 'desk', ['a', 'b', 'c']],
    ],
  },
  '2': {
    level: 'Second floor',
    name: 'Preformulation laboratory',
    about: 'One bench for every preformulation step, each with its procedure and its data entry.',
    spots: [
      ['a', 'Materials and solutions', 'pre-materials', ['b', 'c', 'd']],
      ['b', 'Gelation and components', 'pre-snf', ['a', 'c', 'd']],
      ['c', 'Compatibility and safety', 'pre-compatibility', ['a', 'b', 'd']],
      ['d', 'Spray, stress and the gate', 'pre-gate', ['a', 'b', 'c']],
    ],
  },
  '3': {
    level: 'Third floor',
    name: 'Design of experiments laboratory',
    about: 'The design, the batches that passed the gate, every evaluation, and the stability chambers.',
    spots: [
      ['a', 'The design and the batches', 'doe', ['b', 'c', 'd', 'e']],
      ['b', 'pH, viscosity and content', 'eval-ph', ['a', 'c', 'd', 'e']],
      ['c', 'Rheology, release and permeation', 'eval-release', ['a', 'b', 'd', 'e']],
      ['d', 'Spray, cast and the device', 'characterisation', ['a', 'b', 'c', 'e']],
      ['e', 'In vivo and the stability chambers', 'eval-stability', ['a', 'b', 'c', 'd']],
    ],
  },
  '4': {
    level: 'Fourth floor',
    name: 'Analysis',
    about: 'Where the data from the floors below is brought together, modelled, and turned into figures.',
    spots: [
      ['a', 'The analysis floor', 'statistics', ['b']],
      ['b', 'The hologram table', 'surfaces', ['a']],
    ],
  },
};

export const FLOOR_IDS: readonly FloorId[] = ['0', '1', '2', '3', '4'];

function build(id: FloorId): Floor {
  const p = packed[id];
  const plan = PLAN[id];
  if (!p) throw new Error(`No pictures for floor ${id}`);
  const spots: Record<SpotId, Spot> = {};
  for (const [k, name, look, to] of plan.spots) {
    if (!p.spots[k]) continue;
    spots[k] = { id: k, name, p: p.spots[k] as Point, look, to: to.filter((x) => p.spots[x]) };
  }
  return {
    id,
    level: plan.level,
    name: plan.name,
    about: plan.about,
    ids: p.ids,
    spots,
    order: plan.spots.map((s) => s[0]).filter((k) => spots[k]),
    seen: p.seen as Floor['seen'],
    bounds: p.bounds as unknown as Floor['bounds'],
  };
}

export const FLOORS: Record<FloorId, Floor> = Object.fromEntries(
  FLOOR_IDS.filter((id) => packed[id]).map((id) => [id, build(id)]),
) as Record<FloorId, Floor>;

/** The floors the pictures are there for, lowest first. */
export const BUILT: readonly FloorId[] = FLOOR_IDS.filter((id) => FLOORS[id]);

export const floorOf = (id: FloorId): Floor => FLOORS[id];

/** Which floor an object stands on. Object names are unique across the building. */
export function floorWith(station: StationId): FloorId | undefined {
  return BUILT.find((id) => FLOORS[id].ids.includes(station));
}

/** The middle of an object, for the floor map and for walking towards it. */
export function centre(floor: Floor, station: StationId): readonly [number, number] {
  const b = floor.bounds[station];
  if (!b) return [0, 0];
  return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2];
}

/** How far the floor map has to reach, in metres. */
export function extent(floor: Floor): { x: number; y: number } {
  let x = 4;
  let y = 4;
  for (const id of floor.ids) {
    const [cx, cy] = centre(floor, id);
    x = Math.max(x, Math.abs(cx) + 1);
    y = Math.max(y, Math.abs(cy) + 1);
  }
  for (const k of floor.order) {
    x = Math.max(x, Math.abs(floor.spots[k].p[0]) + 1);
    y = Math.max(y, Math.abs(floor.spots[k].p[1]) + 1);
  }
  return { x, y };
}

/** What a standing place faces on arrival, as a point. */
export function lookAt(floor: Floor, spot: Spot): Point {
  if (typeof spot.look !== 'string') return spot.look;
  const b = floor.bounds[spot.look];
  if (!b) return [spot.p[0], spot.p[1] + 4, spot.p[2]];
  return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, Math.min((b[0][2] + b[1][2]) / 2, 2.2)];
}
