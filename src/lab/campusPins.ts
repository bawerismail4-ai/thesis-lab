// The campus buildings, where the renderer projected them into
// public/campus/aerial-*.webp, as a fraction of the picture
// (0,0 top left; 1,1 bottom right).
//
// WRITTEN BY render/campusall.py --pins-ts. Do not edit by hand:
// re-render the campus and it is rewritten. The keys are the atom
// ids in render/molecule.json, which are also the keys of
// core/campusRooms.ts, so a pin and a room are the same building.

export interface CampusPin {
  key: string;
  /** Across the picture, 0 to 1. */
  x: number;
  /** Down the picture, 0 to 1. */
  y: number;
}

export const CAMPUS_PINS: CampusPin[] = [
  { key: 'B1', x: 0.59598, y: 0.44949 },
  { key: 'B2', x: 0.63940, y: 0.48788 },
  { key: 'C2', x: 0.64268, y: 0.36722 },
  { key: 'C3', x: 0.60041, y: 0.39234 },
  { key: 'C3a', x: 0.56341, y: 0.35387 },
  { key: 'C4', x: 0.51468, y: 0.35683 },
  { key: 'C5', x: 0.48824, y: 0.31329 },
  { key: 'C6', x: 0.50944, y: 0.26942 },
  { key: 'C7', x: 0.55552, y: 0.26678 },
  { key: 'C7a', x: 0.58297, y: 0.30771 },
  { key: 'K1', x: 0.31537, y: 0.58864 },
  { key: 'K2', x: 0.34092, y: 0.64930 },
  { key: 'K3', x: 0.39894, y: 0.64517 },
  { key: 'K4', x: 0.42817, y: 0.70971 },
  { key: 'M1', x: 0.68325, y: 0.59532 },
  { key: 'M2', x: 0.58613, y: 0.57672 },
  { key: 'M3', x: 0.34040, y: 0.41551 },
  { key: 'N1', x: 0.63047, y: 0.31546 },
  { key: 'NB', x: 0.63616, y: 0.55206 },
  { key: 'NS', x: 0.36740, y: 0.36576 },
  { key: 'O1', x: 0.45551, y: 0.38496 },
  { key: 'O2', x: 0.37890, y: 0.34118 },
  { key: 'P1', x: 0.25892, y: 0.59253 },
  { key: 'P2', x: 0.34594, y: 0.52812 },
  { key: 'P3', x: 0.48785, y: 0.70530 },
  { key: 'P4', x: 0.39746, y: 0.78357 },
  { key: 'S1', x: 0.44062, y: 0.31610 },
  { key: 'SS', x: 0.41668, y: 0.36277 },
];
