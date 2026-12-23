/**
 * The modes the built-in pieces are built on.
 *
 * WHY THESE AND NOT A CHORD CHART
 *
 * The app is used by somebody who listens to music in Kurdish, Arabic,
 * Persian, Turkish and English, and a wash of major-key synthesiser would
 * have nothing to do with any of that. What these traditions share, and what
 * can honestly be carried into a few hundred lines of code, is the mode: the
 * particular ladder of intervals a piece sits on, which is most of what makes
 * one tradition sound like itself.
 *
 * WHY THE INTERVALS ARE IN CENTS
 *
 * Because several of these modes cannot be written on a piano. Maqam Rast and
 * maqam Bayati both use a step that falls between the black note and the white
 * one - the half-flat - and a piece that rounds it to the nearest semitone is
 * simply in a different mode. A cent is a hundredth of a semitone, the app
 * works out every frequency itself, so the half-flats can be where they
 * belong.
 *
 * WHAT THIS IS NOT
 *
 * It is not a claim to be authentic. Real practice tunes these intervals by
 * ear and by region: a Syrian Rast and a Turkish Rast are not the same, the
 * half-flat is not exactly half, and a maqam is a way of moving through a
 * mode rather than the mode alone. What is here is the ladder, at the
 * commonly quoted intervals, which is enough to sound like itself and not
 * enough to pass for the real thing. It is background music for working, not
 * a recording of anybody's tradition.
 */

export type ScaleId =
  | 'aeolian'
  | 'dorian'
  | 'lydian'
  | 'rast'
  | 'bayati'
  | 'hijaz'
  | 'kurd'
  | 'nahawand'
  | 'shur'
  | 'huseyni'
  | 'saba'
  | 'ajam'
  | 'hijazkar'
  | 'pentatonic'
  | 'mixolydian';

export interface Scale {
  id: ScaleId;
  name: string;
  /** Where it is used, in words. */
  tradition: string;
  /** Degrees above the tonic, in cents. Always starts at 0. */
  cents: number[];
  /** What it is, in one line. */
  note: string;
}

/**
 * A half-flat is written here as 150 where a minor second would be 100 and a
 * major second 200 - that is, halfway. In practice it is usually a little
 * wider or narrower than that, and that is one of the things a listener
 * recognises, but halfway is the figure everybody quotes and it is honest
 * about being an approximation.
 */
export const SCALES: Scale[] = [
  {
    id: 'aeolian',
    name: 'Natural minor',
    tradition: 'European and most of what is called Western',
    cents: [0, 200, 300, 500, 700, 800, 1000],
    note: 'The plain minor. Settled rather than sad when it is played slowly.',
  },
  {
    id: 'dorian',
    name: 'Dorian',
    tradition: 'European folk, and a great deal of jazz',
    cents: [0, 200, 300, 500, 700, 900, 1000],
    note: 'A minor with a raised sixth, which takes the weight out of it.',
  },
  {
    id: 'lydian',
    name: 'Lydian',
    tradition: 'European',
    cents: [0, 200, 400, 600, 700, 900, 1100],
    note: 'A major with a raised fourth. Open, and hard to make sound heavy.',
  },
  {
    id: 'rast',
    name: 'Maqam Rast',
    tradition: 'Arabic, and the Turkish makam of the same name',
    cents: [0, 200, 350, 500, 700, 900, 1050],
    note: 'The central maqam. The third and seventh are half-flat - the step that is not on a piano.',
  },
  {
    id: 'bayati',
    name: 'Maqam Bayati',
    tradition: 'Arabic',
    cents: [0, 150, 300, 500, 700, 800, 1000],
    note: 'A half-flat second. Probably the most heard maqam of all.',
  },
  {
    id: 'hijaz',
    name: 'Maqam Hijaz',
    tradition: 'Arabic, Turkish and Persian',
    cents: [0, 100, 400, 500, 700, 800, 1000],
    note: 'The wide step between the second and third degree is what you recognise it by.',
  },
  {
    id: 'kurd',
    name: 'Maqam Kurd',
    tradition: 'Kurdish, and across the Arabic maqam system',
    cents: [0, 100, 300, 500, 700, 800, 1000],
    note: 'A flat second over a minor. Even and unhurried.',
  },
  {
    id: 'nahawand',
    name: 'Maqam Nahawand',
    tradition: 'Arabic and Turkish, where it is called Nihavend',
    cents: [0, 200, 300, 500, 700, 800, 1000],
    note: 'The closest of the maqamat to a European minor.',
  },
  {
    id: 'shur',
    name: 'Dastgah-e Shur',
    tradition: 'Persian',
    cents: [0, 150, 300, 500, 700, 800, 1000],
    note: 'The largest of the Persian dastgah-ha. The second degree is a koron, lowered by about a quarter tone.',
  },
  {
    id: 'saba',
    name: 'Maqam Saba',
    tradition: 'Arabic',
    // Saba on D is D, E half-flat, F, G flat, A, B flat, C. The fourth
    // degree sits only 400 cents above the tonic, which leaves an unusually
    // wide step up to the fifth - that gap is what makes Saba recognisable
    // in two notes, and why it cannot be written as any Western mode.
    cents: [0, 150, 300, 400, 700, 800, 1000],
    note: 'The sorrowful one. Its fourth degree is lowered, which leaves a wide step in the middle.',
  },
  {
    id: 'ajam',
    name: 'Maqam Ajam',
    tradition: 'Arabic, and the Turkish \u00c7argah',
    cents: [0, 200, 400, 500, 700, 900, 1100],
    note: 'The one that matches a Western major scale. Open and untroubled, which is rare among the maqamat.',
  },
  {
    id: 'hijazkar',
    name: 'Maqam Hijazkar',
    tradition: 'Arabic and Turkish',
    cents: [0, 100, 400, 500, 700, 800, 1100],
    note: 'Hijaz at both ends, so the wide step appears twice. Ceremonial, and slow it is restful.',
  },
  {
    id: 'pentatonic',
    name: 'Five notes',
    tradition: 'Nearly everywhere, including Kurdish and Turkish folk music',
    cents: [0, 300, 500, 700, 1000],
    note: 'Five notes with no half steps anywhere, so no two of them can clash. The calmest thing here.',
  },
  {
    id: 'mixolydian',
    name: 'Mixolydian',
    tradition: 'European folk, and a great deal else',
    cents: [0, 200, 400, 500, 700, 900, 1000],
    note: 'A major with a lowered seventh, which takes away its wish to arrive anywhere.',
  },
  {
    id: 'huseyni',
    name: 'Makam H\u00fcseyni',
    tradition: 'Turkish',
    cents: [0, 150, 300, 500, 700, 900, 1000],
    note: 'Turkish theory divides the tone into nine commas, so its half-flat sits a little higher than the Arabic one.',
  },
];

export function scale(id: ScaleId): Scale {
  const found = SCALES.find((s) => s.id === id);
  // A piece naming a mode that does not exist is a mistake in this app's own
  // table, not something a person can cause - but silence would be a strange
  // way to report it, so fall back to something that will play.
  return found ?? SCALES[0];
}

/**
 * The frequency of a degree of a mode, counted from the tonic. Degrees past
 * the end of the ladder carry on into the next octave, and negative degrees
 * go down, so a melody can wander where it likes without the caller doing
 * octave arithmetic.
 */
export function degreeHz(root: number, s: Scale, degree: number): number {
  const n = s.cents.length;
  // Math.floor, not a truncating divide: for degree -1 this has to give
  // octave -1 and step n-1, and a truncating divide gives octave 0.
  const octave = Math.floor(degree / n);
  const step = degree - octave * n;
  const cents = s.cents[step] + octave * 1200;
  return root * Math.pow(2, cents / 1200);
}
