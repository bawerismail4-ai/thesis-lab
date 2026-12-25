// Where everything stands in the hall, in metres, measured from the 3D model:
// x across, y into the hall, z up. Written by packhall.py, the script that
// packs the rendered pictures, so the numbers always match the pictures.

/** The fifteen objects in the hall that open something. */
export type StationId =
  | 'today'
  | 'library'
  | 'materials'
  | 'preformulation'
  | 'qbd'
  | 'doe'
  | 'batches'
  | 'evaluation'
  | 'uv'
  | 'analysis'
  | 'notebook'
  | 'writing'
  | 'supervision'
  | 'export'
  | 'backup';

export type SpotId = 'a' | 'b' | 'c' | 'd' | 'e';
export type Point = readonly [number, number, number];

/** In the order the pictures number them: object n is painted n+1 in the deep-*.png files. */
export const IDS: readonly StationId[] = ['today', 'library', 'materials', 'preformulation', 'qbd', 'doe', 'batches', 'evaluation', 'uv', 'analysis', 'notebook', 'writing', 'supervision', 'export', 'backup'];

export interface Spot {
  name: string;
  /** Where your eyes are. */
  p: Point;
  /** Where the arrow on the floor is drawn. */
  mark: Point;
  /** What you face on arriving. */
  look: Point;
  /** The places you can walk to from here. */
  to: readonly SpotId[];
}

export const SPOTS: Record<SpotId, Spot> = {
  a: {name: 'Entrance', p: [0, -12.6, 1.65], mark: [0, -12.6, 0], look: [0.1, 0, 2.5], to: ['b']},
  b: {name: 'Hologram table', p: [0, -3.4, 1.65], mark: [0, -3.4, 0], look: [0, 3, 1.6], to: ['a', 'c', 'd', 'e']},
  c: {name: 'Robot arms', p: [3.9, 3.4, 1.65], mark: [3.9, 3.4, 0], look: [8.1, 2.9, 1.4], to: ['b', 'd', 'e']},
  d: {name: 'Test benches', p: [-4.3, 6.6, 1.65], mark: [-4.3, 6.6, 0], look: [-8.6, 3.6, 1.5], to: ['b', 'c', 'e']},
  e: {name: 'Gallery upstairs', p: [-7.4, 1.6, 5.85], mark: [-6.6, 1.6, 4.7], look: [2, 5, 1.5], to: ['b', 'c', 'd']},
};

/** The box around each object: its near-left-bottom and far-right-top corners. */
export const BOUNDS: Record<StationId, readonly [Point, Point]> = {
  library: [[-9.9, -15.51, 0], [-6.73, -6.09, 6.9]],
  writing: [[-8.58, -13.18, 0], [-3.42, -8.02, 2.31]],
  analysis: [[3.64, 10.78, 0], [8.8, 14.66, 2.34]],
  notebook: [[-5.46, -6.82, 0], [-2.94, -4.38, 1.42]],
  supervision: [[-7.79, 10.06, 0], [-3.81, 14.34, 7.4]],
  uv: [[7.57, -5.27, 0], [8.63, -1.2, 1.6]],
  today: [[2.34, -9.94, 0], [4.26, -8.66, 2.3]],
  backup: [[9.31, -13.9, 0], [10.45, -9.3, 4.6]],
  export: [[7.6, -8.18, 0], [9.34, -6.42, 2.23]],
  preformulation: [[7.52, 0.4, 0], [8.68, 4, 2.1]],
  evaluation: [[-9.25, -1.4, 0], [-8.15, 2.6, 2.12]],
  batches: [[-9.87, 4, 0], [-8.22, 7.6, 1.84]],
  materials: [[6.47, 5.67, 0], [9.53, 8.73, 6.08]],
  qbd: [[-1.84, 8.59, 0], [1.84, 10.61, 4.29]],
  doe: [[-1.91, -0.31, 0], [1.91, 3.51, 2.05]],
};

/** How high a label sits, where the top of the box would be too high. */
export const TOP: Partial<Record<StationId, number>> = {
  doe: 2,
  supervision: 1.2,
  library: 4.2,
  writing: 1.2,
  batches: 1.5,
  preformulation: 2.1,
  notebook: 1.35,
};

/** Where each object is drawn on the floor map. */
export const MAP: Record<StationId, readonly [number, number]> = {
  today: [3.3, -9.3],
  library: [-9.6, -11.4],
  writing: [-6, -8.6],
  notebook: [-4.2, -5.6],
  doe: [0, 1.6],
  evaluation: [-9.6, 0.6],
  batches: [-9.6, 5.8],
  supervision: [-6.6, 12.2],
  qbd: [0, 9.6],
  analysis: [8, 12.7],
  materials: [9, 7.6],
  preformulation: [9.6, 2.2],
  uv: [9.6, -3.2],
  export: [9.6, -7.3],
  backup: [10, -12.2],
};

/** How much of each object can be seen from each place. */
export const SEEN: Record<SpotId, Partial<Record<StationId, number>>> = {
  a: {today: 21028, materials: 2941, preformulation: 752, qbd: 364, doe: 938, batches: 599, evaluation: 1988, analysis: 816, notebook: 1722, supervision: 234, library: 71673, writing: 8935, export: 2800, backup: 13142},
  b: {materials: 12967, qbd: 1239, doe: 11816, batches: 3779, analysis: 2233, supervision: 747, library: 47370, evaluation: 5831, notebook: 7542, writing: 5209, preformulation: 5767, uv: 4910, export: 2373, backup: 13350, today: 4457},
  c: {materials: 87853, qbd: 9440, analysis: 6618, supervision: 2275, library: 16105, doe: 25553, batches: 1804, evaluation: 2389, preformulation: 22198, uv: 8977, today: 1163, notebook: 1228, writing: 826, export: 849, backup: 2208},
  d: {qbd: 22651, supervision: 8278, batches: 17823, evaluation: 12711, materials: 7783, preformulation: 2226, doe: 11761, uv: 2170, analysis: 3602, today: 553, library: 4225, notebook: 529, writing: 334, export: 1222, backup: 2768},
  e: {qbd: 6171, analysis: 3382, supervision: 531, today: 1153, materials: 4717, preformulation: 1507, doe: 8362, uv: 1691, export: 1049, backup: 4425, library: 7464, notebook: 1837, writing: 58},
};
