// The rooms of the campus you can stand in, and what you can touch in them.
//
// Each wing of the laboratory is a drum, built and lit in Blender and shot
// as six square pictures from one standing point - the same cube map the
// entrance hall uses, so the viewer is the same code. render/wings/*.py
// holds the geometry; this file holds the one thing the pictures cannot
// carry, which is what each object in them is FOR.
//
// A hotspot is written here as a position in the room's own metres, not as
// an angle on screen, because that is the form a person can check against
// the Blender module beside it: the balance is at 2.97, 5.18, 1.25 in both
// files or it is in neither. The angle the viewer needs is worked out from
// the standing point below, which is also the one the camera was at.
//
// Blender's axes: +Y is the face called f, +X is r, +Z is u. Yaw in the
// viewer is degrees right of f, so yaw = atan2(dx, dy) and that is all the
// conversion there is.

export interface RoomSpot {
  id: string;
  /** Where the thing is, in the room's metres. */
  at: [number, number, number];
  label: string;
  /** Where touching it goes in the app. */
  to: string;
}

export interface LabRoom {
  id: string;
  /** The wing it belongs to, for the bar along the bottom. */
  wing: string;
  name: string;
  /** One line: what is done standing here. */
  about: string;
  /** Where the six pictures live: public/wings/<stem>-{f,r,b,l,u,d}.webp */
  stem: string;
  /** Where you stand, in the room's metres. The camera was here. */
  eye: [number, number, number];
  /** Which way to look when you arrive, degrees right of f. */
  yaw0: number;
  /**
   * Whether its six pictures have actually been rendered yet.
   *
   * A room is about two hours of this machine, so a wing arrives one room
   * at a time. This flag is what stops the app offering a door into a room
   * that is still in the renderer: the campus does not show "Walk in", the
   * next-room button is not there, and the test that checks the pictures
   * are on disk checks exactly the rooms that claim to be finished.
   */
  built: boolean;
  spots: RoomSpot[];
}

const DEG = 180 / Math.PI;

/** The angles the viewer wants, from a position in the room. */
export function aimAt(eye: [number, number, number], at: [number, number, number]) {
  const dx = at[0] - eye[0];
  const dy = at[1] - eye[1];
  const dz = at[2] - eye[2];
  return {
    yaw: Math.atan2(dx, dy) * DEG,
    pitch: Math.atan2(dz, Math.hypot(dx, dy)) * DEG,
  };
}

/** A point on the drum wall, the way the Blender modules write them. */
const on = (r: number, a: number, inset: number, z: number): [number, number, number] => [
  (r - inset) * Math.cos(a),
  (r - inset) * Math.sin(a),
  z,
];

const PRE_R = 6.8;
const MAT_R = 6.6;
const QBD_R = 6.0;
const UV_R = 5.9;
const STA_R = 6.5;
const DOE_R = 6.7;
const ANA_R = 6.6;
const PRE_B_R = 6.4;
const PAV_R = 6.3;

export const LAB_ROOMS: LabRoom[] = [
  {
    id: 'preform-bench',
    wing: 'Preformulation',
    name: 'The wet bench',
    about: 'Where a batch is made: weighed, hydrated, gelled and sprayed.',
    stem: 'preform-bench',
    built: true,
    eye: [-1.3, -3.95, 1.56],
    // The way the camera was pointed when the room was composed: there is
    // no reason to arrive looking somewhere the room was not arranged for.
    yaw0: 19,
    spots: [
      { id: 'balance', at: on(PRE_R, 1.05, 0.83, 1.25), label: 'Gellan gum solutions', to: '#/s/pre-gellan' },
      { id: 'ph', at: on(PRE_R, 1.4, 0.85, 1.25), label: 'pH and osmolality', to: '#/s/pre-ph' },
      { id: 'bath', at: on(PRE_R, 3.26, 0.79, 1.22), label: 'Simulated nasal fluid', to: '#/s/pre-snf' },
      { id: 'rheo', at: on(PRE_R, 4.3, 0.77, 1.22), label: 'Rheology', to: '#/s/eval-rheology' },
      { id: 'spray', at: on(PRE_R, 6.0, 2.1, 1.3), label: 'Spray performance', to: '#/s/pre-spray-perf' },
      { id: 'ladder', at: [0, 0, 1.05], label: 'The gellan ladder', to: '#/preformulation' },
      { id: 'out', at: on(PRE_R, 0.131, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'preform-instruments',
    wing: 'Preformulation',
    name: 'The instrument room',
    about: 'Where a sample is measured, not made.',
    stem: 'preform-instruments',
    built: true,
    eye: [-1.05, -3.7, 1.58],
    yaw0: 18,
    spots: [
      { id: 'dsc', at: on(PRE_B_R, 2.62, 0.79, 1.25), label: 'Drug and excipient compatibility', to: '#/s/pre-compatibility' },
      { id: 'uv', at: on(PRE_B_R, 3.52, 0.79, 1.25), label: 'UV and calibration', to: '#/uv' },
      { id: 'rheo', at: on(PRE_B_R, 4.85, 1.45, 1.1), label: 'Rheology', to: '#/s/eval-rheology' },
      { id: 'scope', at: on(PRE_B_R, 5.35, 0.81, 1.25), label: 'Photographs and figures', to: '#/figures' },
      { id: 'cold', at: on(PRE_B_R, 6.05, 0.4, 1.2), label: 'Materials and inventory', to: '#/s/materials' },
      { id: 'chambers', at: on(PRE_B_R, 0.0, 0.4, 1.4), label: 'Stability', to: '#/s/eval-stability' },
      { id: 'desk', at: [2.55, 0.35, 1.0], label: 'Analysis', to: '#/analysis' },
      { id: 'out', at: on(PRE_B_R, 4.52, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'pavilion-library',
    wing: 'Succinate pavilion',
    name: 'The library',
    about: 'What has been read, and what it was used for.',
    stem: 'pavilion-library',
    built: true,
    eye: [-3.78, 0.94, 1.62],
    // Facing the molecule on its dais, which is what the room is arranged
    // around and the thing worth arriving in front of.
    yaw0: 104,
    spots: [
      { id: 'shelves', at: on(PAV_R, 3.0, 0.4, 1.35), label: 'The reference library', to: '#/library' },
      { id: 'panel', at: on(PAV_R, 1.95, 0.3, 1.45), label: 'Analysis', to: '#/analysis' },
      { id: 'console', at: on(PAV_R, 1.16, 0.3, 1.3), label: 'The thesis', to: '#/thesis' },
      { id: 'molecule', at: [0, 0, 1.38], label: 'The campus', to: '#/outside' },
      { id: 'table', at: on(PAV_R, 4.92, 2.05, 0.95), label: 'Supervision', to: '#/supervisor' },
      { id: 'out', at: on(PAV_R, 4.35, 0.1, 1.25), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'pavilion-supervision',
    wing: 'Succinate pavilion',
    name: 'The supervision table',
    about: 'Where the work is shown to somebody else.',
    stem: 'pavilion-supervision',
    built: true,
    eye: [0.46, -2.2, 1.62],
    // Looking ACROSS the pavilion, not at the table. The table stands
    // against the drum wall, so facing it means facing four metres of
    // bronze fluting with the table edge-on across the bottom of the
    // screen - which is what arriving here looked like at first. From the
    // same spot, turned the other way, you get the molecule on its dais
    // with the library behind it, and the table is at your back where you
    // would expect it when you sit down.
    yaw0: 12,
    spots: [
      { id: 'table', at: on(PAV_R, 4.92, 2.05, 0.95), label: 'Supervision', to: '#/supervisor' },
      { id: 'notice', at: on(PAV_R, 3.83, 0.3, 1.5), label: 'Chapter readiness', to: '#/readiness' },
      { id: 'shelves', at: on(PAV_R, 3.0, 0.4, 1.35), label: 'The reference library', to: '#/library' },
      { id: 'alcove', at: on(PAV_R, 0.22, 1.0, 0.95), label: 'The thesis', to: '#/thesis' },
      { id: 'molecule', at: [0, 0, 1.38], label: 'The campus', to: '#/outside' },
      { id: 'out', at: on(PAV_R, 4.35, 0.1, 1.25), label: 'Back outside', to: '#/outside' },
    ],
  },
  // ---------------------------------------------------------------------
  // The eight rooms still to be rendered.
  //
  // Every one of them is written out in full BEFORE its pictures exist, on
  // purpose. The eye point, the way you face when you arrive and every
  // thing you can touch are decisions about the room, not about the
  // rendering, and writing them here first means the six wings can be
  // rendered in any order, by anyone, without having to agree with each
  // other about anything afterwards. `built: false` is the only thing that
  // changes when a wing's pictures land: the app offers nothing until then.
  //
  // Each eye is also an entry in its module's EYES in render/wings, and
  // tests/rooms.test.ts reads the Python and fails if the two disagree -
  // because if they do, every hotspot in the room is wrong by the same
  // amount and the pictures still look perfectly fine.
  // ---------------------------------------------------------------------
  {
    id: 'materials-store',
    wing: 'Materials',
    name: 'The store',
    about: 'What arrived, what it is, and the paperwork that says so.',
    stem: 'materials-store',
    built: true,
    eye: [-0.45, 2.97, 1.62],
    // Turned to face the island and the reagent wall, not the goods-in
    // bench. Facing the bench you arrive looking at four metres of empty
    // worktop with a cupboard filling one corner; turned round, the same
    // spot gives you the island with the bottles on it, the lit shelving
    // sweeping the whole way round behind it, and the pendant overhead.
    // Everything on the bench is one drag away, and the room says so.
    // Measured: this angle leaves no hole at all (0.0%), -9 left 1.5%,
    // and -41 collapses to 43.9% - half the screen is the page behind.
    yaw0: 178,
    spots: [
      { id: 'arrived', at: on(MAT_R, 1.22, 0.25, 1.25), label: 'What arrived', to: '#/s/pre-materials' },
      { id: 'gellan', at: on(MAT_R, 1.52, 0.25, 1.25), label: 'The gellan gum', to: '#/s/pre-gellan' },
      { id: 'drug', at: on(MAT_R, 1.86, 0.25, 1.25), label: 'Sumatriptan succinate', to: '#/s/pre-drug' },
      { id: 'coa', at: on(MAT_R, 2.14, 0.25, 1.25), label: 'Certificates and labels', to: '#/library' },
      { id: 'cold', at: on(MAT_R, 3.3, 0.3, 1.3), label: 'Cold store', to: '#/s/pre-container' },
      { id: 'weigh', at: [0.15, 0.25, 1.05], label: 'Weighing out', to: '#/calculators' },
      { id: 'out', at: on(MAT_R, 4.058, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'qbd-table',
    wing: 'Quality by Design',
    name: 'The design table',
    about: 'What matters, what drives it, and where the safe region is.',
    stem: 'qbd-table',
    built: false,
    eye: [0.64, -3.03, 1.62],
    yaw0: -12,
    spots: [
      { id: 'qtpp', at: on(QBD_R, 1.08, 0.3, 1.3), label: 'What matters', to: '#/qbd' },
      { id: 'risk', at: on(QBD_R, 1.78, 0.3, 1.3), label: 'Risk and the Pareto', to: '#/qbd' },
      { id: 'space', at: on(QBD_R, 2.48, 0.3, 1.3), label: 'The design space', to: '#/qbd' },
      { id: 'refs', at: on(QBD_R, 3.9, 0.3, 1.2), label: 'The references behind it', to: '#/library' },
      { id: 'gate', at: on(QBD_R, 0.654, 0.3, 1.25), label: 'The decision gate', to: '#/s/pre-gate' },
      { id: 'table', at: [0, 0, 0.8], label: 'Into the design', to: '#/doe' },
      { id: 'out', at: on(QBD_R, 6.152, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'uv-bench',
    wing: 'UV and calibration',
    name: 'The calibration bench',
    about: 'The standard curve, and the method that stands behind it.',
    stem: 'uv-bench',
    built: false,
    eye: [-0.11, 3.7, 1.62],
    yaw0: -2,
    spots: [
      { id: 'curve', at: on(UV_R, 1.3, 0.25, 1.25), label: 'The standard curve', to: '#/uv' },
      { id: 'method', at: on(UV_R, 1.92, 0.25, 1.25), label: 'The method', to: '#/s/uv' },
      { id: 'weigh', at: on(UV_R, 2.32, 0.25, 1.25), label: 'Weighing the standard', to: '#/calculators' },
      { id: 'content', at: on(UV_R, 3.98, 0.25, 1.25), label: 'Drug content', to: '#/s/eval-content' },
      { id: 'refs', at: on(UV_R, 5.89, 0.3, 1.25), label: 'The references', to: '#/library' },
      { id: 'out', at: on(UV_R, 4.581, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'stability-chambers',
    wing: 'Stability',
    name: 'The chamber room',
    about: 'The same batches, at four conditions, over a year.',
    stem: 'stability-chambers',
    built: false,
    eye: [-3.7, 1.53, 1.62],
    yaw0: -68,
    spots: [
      { id: 'long', at: on(STA_R, 1.35, 0.3, 1.3), label: 'Long term, 25 \u00b0C', to: '#/s/eval-stability' },
      { id: 'accel', at: on(STA_R, 2.75, 0.3, 1.3), label: 'Accelerated, 40 \u00b0C', to: '#/s/eval-stability' },
      { id: 'stress', at: on(STA_R, 4.05, 0.3, 1.3), label: 'Stress testing', to: '#/s/pre-stress' },
      { id: 'fridge', at: on(STA_R, 5.18, 0.3, 1.3), label: 'Refrigerated', to: '#/s/eval-stability' },
      { id: 'pulls', at: on(STA_R, 4.058, 0.3, 1.2), label: 'What to pull today', to: '#/today' },
      { id: 'bench', at: [0.1, 0.15, 1.05], label: 'Assay, pH and viscosity', to: '#/characterisation' },
      { id: 'out', at: on(STA_R, 0.654, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'doe-batching',
    wing: 'DoE',
    name: 'The batching floor',
    about: 'Sixteen runs, each made the same way as the last.',
    stem: 'doe-batching',
    built: false,
    eye: [0, -3.35, 1.62],
    yaw0: 0,
    spots: [
      { id: 'island', at: [0, 0, 0.95], label: 'The batches', to: '#/s/batches' },
      { id: 'design', at: on(DOE_R, 5.95, 0.3, 1.25), label: 'The design', to: '#/doe' },
      { id: 'gate', at: on(DOE_R, 0.529, 0.3, 1.25), label: 'What passed the gate', to: '#/s/pre-gate' },
      { id: 'weigh', at: on(DOE_R, 1.42, 0.25, 1.25), label: 'Weighing and the formula', to: '#/calculators' },
      { id: 'how', at: on(DOE_R, 3.24, 0.25, 1.25), label: 'How a batch is made', to: '#/procedures' },
      { id: 'fill', at: on(DOE_R, 4.55, 0.25, 1.2), label: 'Filling and fill weight', to: '#/s/eval-content' },
      { id: 'out', at: on(DOE_R, 0.131, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'doe-evaluation',
    wing: 'DoE',
    name: 'The evaluation bench',
    about: 'Every run measured on every parameter the design asks for.',
    stem: 'doe-evaluation',
    built: false,
    eye: [-4.32, 0.84, 1.62],
    yaw0: -79,
    spots: [
      { id: 'params', at: on(DOE_R, 5.95, 0.3, 1.25), label: 'Evaluation parameters', to: '#/characterisation' },
      { id: 'solgel', at: on(DOE_R, 2.55, 0.25, 1.25), label: 'Gelation in nasal fluid', to: '#/s/eval-sol-gel' },
      { id: 'ph', at: on(DOE_R, 2.92, 0.25, 1.25), label: 'pH and osmolality', to: '#/s/eval-ph' },
      { id: 'rheo', at: on(DOE_R, 3.24, 0.25, 1.25), label: 'Viscosity and rheology', to: '#/s/eval-rheology' },
      { id: 'spray', at: on(DOE_R, 5.55, 0.3, 1.3), label: 'Spray performance', to: '#/s/eval-spray' },
      { id: 'content', at: on(DOE_R, 1.42, 0.25, 1.25), label: 'Drug content', to: '#/s/eval-content' },
      { id: 'out', at: on(DOE_R, 0.131, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'analysis-hplc',
    wing: 'Analysis',
    name: 'The chromatography bench',
    about: 'Where a sample stops being a sample and becomes a number.',
    stem: 'analysis-hplc',
    built: true,
    eye: [0.3, 4.29, 1.62],
    yaw0: -90,
    spots: [
      { id: 'hplc', at: on(ANA_R, 1.15, 0.25, 1.25), label: 'The HPLC assay', to: '#/procedures' },
      { id: 'content', at: on(ANA_R, 1.8, 0.25, 1.25), label: 'Drug content', to: '#/s/eval-content' },
      { id: 'release', at: on(ANA_R, 2.22, 0.25, 1.25), label: 'Release and permeation', to: '#/s/eval-release' },
      { id: 'perm', at: on(ANA_R, 3.26, 0.25, 1.25), label: 'Across the mucosa', to: '#/s/eval-permeation' },
      { id: 'today', at: on(ANA_R, 0.3, 0.3, 1.25), label: "Today's samples", to: '#/today' },
      { id: 'out', at: on(ANA_R, 0.654, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
  {
    id: 'analysis-desk',
    wing: 'Analysis',
    name: 'The writing desks',
    about: 'Statistics, figures and the chapter they end up in.',
    stem: 'analysis-desk',
    built: false,
    eye: [2.77, -3.02, 1.62],
    yaw0: 137,
    spots: [
      { id: 'stats', at: on(ANA_R, 5.15, 0.9, 1.15), label: 'The statistics', to: '#/analysis' },
      { id: 'model', at: on(ANA_R, 5.75, 0.9, 1.15), label: 'Modelling', to: '#/modelling' },
      { id: 'figs', at: on(ANA_R, 4.9, 0.3, 1.25), label: 'Figures', to: '#/figures' },
      { id: 'charts', at: on(ANA_R, 5.45, 0.9, 1.1), label: 'Charts', to: '#/charts' },
      { id: 'thesis', at: on(ANA_R, 6.027, 0.3, 1.25), label: 'The thesis', to: '#/thesis' },
      { id: 'out', at: on(ANA_R, 0.654, 0.1, 1.2), label: 'Back outside', to: '#/outside' },
    ],
  },
];

export function labRoom(id: string): LabRoom | undefined {
  return LAB_ROOMS.find((r) => r.id === id);
}

/** The rooms of one wing that are finished, in the order you walk them. */
export function wingOf(id: string): LabRoom[] {
  const room = labRoom(id);
  return room ? LAB_ROOMS.filter((r) => r.wing === room.wing && r.built) : [];
}

/** Whether there is a room behind this id that you could actually stand in. */
export function canStand(id: string | undefined): boolean {
  return !!id && !!labRoom(id)?.built;
}
