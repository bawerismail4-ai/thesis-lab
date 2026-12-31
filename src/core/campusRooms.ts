// What stands in each building, and where touching it takes you.
//
// The campus is the molecule: every atom of sumatriptan succinate is a
// building. This file is the only place that says what each one is FOR, so
// the plan and the app cannot drift apart without one file changing.
//
// The programme is the one written for this thesis, wing by wing:
//
//   the main building, sumatriptan      the bench
//   the amine wing, east                where a formulation becomes a dose
//   the sulfonamide wing, west          the safety arm
//   the succinate pavilion, across      writing, reading, supervision
//
// The water between the pavilion and the bench has no bridge, because there
// is no bond: a number crosses it only once it has been checked.

export interface Room {
  /** The atom in molecule.js that this building stands on. */
  key: string;
  /** Which arm of the molecule, for the grouping on screen. */
  wing: 'bench' | 'amine' | 'sulfonamide' | 'pavilion' | 'grounds';
  name: string;
  /** What is done here, in one line. */
  about: string;
  /** Where touching it goes. Empty for a building with no screen behind it. */
  to?: string;
  /**
   * The room of this building you can stand in, if one has been built.
   *
   * Only some buildings have been photographed from the inside - each one
   * is six Cycles renders and about two hours - so this is set as the wings
   * are finished rather than guessed in advance. The id is a room in
   * src/lab/rooms.ts.
   */
  stand?: string;
}

/** The name to write across a wing on the picture, where there is room for
 *  four or five words and no more. WINGS below is the long form, for a
 *  heading; this is the one that goes on the map. */
export const WING_SHORT: Record<Room['wing'], string> = {
  bench: 'The main building',
  amine: 'The amine wing',
  sulfonamide: 'The sulfonamide wing',
  pavilion: 'The succinate pavilion',
  grounds: 'The grounds',
};

export const WINGS: Record<Room['wing'], string> = {
  bench: 'The main building \u2014 sumatriptan',
  amine: 'The amine wing, east',
  sulfonamide: 'The sulfonamide wing, west',
  pavilion: 'Across the water \u2014 the succinate pavilion',
  grounds: 'The grounds',
};

export const ROOMS: Room[] = [
  /* ------------------------------------------------ the bench */
  {
    key: 'C4',
    wing: 'bench',
    name: 'Reception, goods-in and the weighing room',
    about: 'The way in. The clock, the big screen, the materials store with its lots and certificates, and the balance.',
    to: '#/s/materials',
    stand: 'materials-store',
  },
  {
    key: 'C3a',
    wing: 'bench',
    name: 'The analytical tower',
    about: 'UV and the stability-indicating HPLC, and the validation suite that holds them to ICH Q2(R2).',
    to: '#/uv',
    stand: 'uv-bench',
  },
  {
    key: 'C7a',
    wing: 'bench',
    name: 'The data tower',
    about: 'Statistics, response surfaces and modelling. The top floor is the check room: the last door before the jetty.',
    to: '#/analysis',
    stand: 'analysis-desk',
  },
  {
    key: 'C5',
    wing: 'bench',
    name: 'Preformulation',
    about: 'Solubility at 5, 25 and 34 \u00b0C, osmolality, FTIR and DSC \u2014 the drug alone, before anything is mixed with it.',
    to: '#/preformulation',
    stand: 'preform-bench',
  },
  {
    key: 'C6',
    wing: 'bench',
    name: 'The fluid room',
    about: 'The simulated nasal fluid series and the calcium ladder, with the calcium budget on the wall.',
    to: '#/calculators?group=nasal',
  },
  {
    key: 'C7',
    wing: 'bench',
    name: 'Sol preparation',
    about: 'Hydration, drug loading and the controls: where a batch is actually made.',
    to: '#/s/batches',
    stand: 'doe-batching',
  },
  {
    key: 'N1',
    wing: 'bench',
    name: 'The atrium \u2014 design of experiments',
    about: 'The design table at the centre, the batches that passed around the gallery, and the three decision gates on the stair.',
    to: '#/doe',
    stand: 'qbd-table',
  },
  {
    key: 'C2',
    wing: 'bench',
    name: 'The gelation laboratory',
    about: 'The inversion test, the critical ionic concentration, the rheometer and gel strength.',
    to: '#/doe?tab=evaluation',
    stand: 'doe-evaluation',
  },
  {
    key: 'C3',
    wing: 'bench',
    name: 'Release and permeation',
    about: 'Franz cells, ex vivo permeation and mucoadhesion.',
    to: '#/doe?tab=evaluation',
    stand: 'analysis-hplc',
  },

  /* ------------------------------------------------ the amine wing */
  {
    key: 'NB',
    wing: 'amine',
    name: 'The device laboratory',
    about: 'Shot weight, delivered dose, spray pattern, plume, droplet size and priming. The arm that takes the proton is where a formulation becomes a dose.',
    to: '#/s/eval-spray',
  },
  {
    key: 'M1',
    wing: 'amine',
    name: 'The clogging bay',
    about: 'Hold stations: what the device does after it has been left standing.',
    to: '#/s/eval-spray',
  },
  {
    key: 'M2',
    wing: 'amine',
    name: 'The enhancer bench',
    about: 'The dodecyl maltoside arm, worked out on the combination matrix.',
    to: '#/s/pre-matrix',
  },

  /* ------------------------------------------------ the sulfonamide wing */
  {
    key: 'SS',
    wing: 'sulfonamide',
    name: 'Containment',
    about: 'Ciliotoxicity with its positive control, and tissue preparation.',
    to: '#/s/pre-irritation',
  },
  {
    key: 'O1',
    wing: 'sulfonamide',
    name: 'Imaging',
    about: 'The microscope, the photographs of the orifice, and the figures they become.',
    to: '#/figures',
  },
  {
    key: 'O2',
    wing: 'sulfonamide',
    name: 'The retained-samples store',
    about: 'Where a sample is kept after the test that used it, so a result can be gone back to.',
  },
  {
    key: 'NS',
    wing: 'sulfonamide',
    name: 'The stability chambers',
    about: 'Under ICH conditions, with the pulls booked in.',
    to: '#/s/eval-stability',
    stand: 'stability-chambers',
  },
  {
    key: 'M3',
    wing: 'sulfonamide',
    name: 'Retained samples',
    about: 'The overflow of the store, held back from the chambers.',
  },

  /* ------------------------------------------------ the pavilion */
  {
    key: 'K1',
    wing: 'pavilion',
    name: 'The library',
    about: 'Your references, A to Z, with the review bays from migraine and the triptans through to device guidance.',
    to: '#/library',
    stand: 'pavilion-library',
  },
  {
    key: 'P1',
    wing: 'pavilion',
    name: 'The reading room',
    about: 'Where a paper is read before it is written about.',
    to: '#/s/lit-prior',
  },
  {
    key: 'P2',
    wing: 'pavilion',
    name: 'The evidence room',
    about: 'The prior-art table on the long table, and the gaps wall \u2014 each numbered gap joined to the objective that answers it.',
    to: '#/gaps',
  },
  {
    key: 'K2',
    wing: 'pavilion',
    name: 'Writing room one',
    about: 'The Introduction with its objectives, and Chapter Two, which is written before the work is done.',
    to: '#/thesis',
  },
  {
    key: 'K3',
    wing: 'pavilion',
    name: 'Writing room two',
    about:
      'The writing desk: finished work turns into thesis paragraphs on its own, numbered and cited to the university guideline, with a question waiting wherever the records do not say enough.',
    to: '#/write',
  },
  {
    key: 'K4',
    wing: 'pavilion',
    // The supervisor's own name is not written into the building. It lives in
    // the supervision records, inside the notebook, where it is encrypted.
    name: "The supervisor's office",
    about: 'The meeting room with the shared tasks, forms and messages, and the sign-off desk.',
    to: '#/supervisor',
    stand: 'pavilion-supervision',
  },
  {
    key: 'P3',
    wing: 'pavilion',
    name: 'The discussion room',
    about: 'Laid out 4.1 to 4.10, in the order the discussion is argued.',
    to: '#/readiness',
  },
  {
    key: 'P4',
    wing: 'pavilion',
    name: 'Conclusions, and the submissions desk',
    about: 'The preliminary pages, the format rules and the page budget, with the appendices store below.',
    to: '#/submission',
  },

  /* ------------------------------------------------ the grounds */
  { key: 'B1', wing: 'grounds', name: 'Link bridge', about: 'The walk out to the amine wing.' },
  { key: 'B2', wing: 'grounds', name: 'Link bridge', about: 'The walk out to the amine wing.' },
  { key: 'S1', wing: 'grounds', name: 'Link bridge', about: 'The walk out to the sulfonamide wing.' },
];

const BY_KEY = new Map(ROOMS.map((r) => [r.key, r]));

/** The building on a given atom, if that atom has one. */
export const roomFor = (key: string): Room | undefined => BY_KEY.get(key);

/** The buildings of one wing, in the order they are written above. */
export const wingRooms = (wing: Room['wing']): Room[] => ROOMS.filter((r) => r.wing === wing);
