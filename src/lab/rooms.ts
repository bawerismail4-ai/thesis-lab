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
      { id: 'rheo', at: on(PRE_R, 4.3, 0.77, 1.22), label: 'Rheology', to: '#/rheology' },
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
      { id: 'rheo', at: on(PRE_B_R, 4.85, 1.45, 1.1), label: 'Rheology', to: '#/rheology' },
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
