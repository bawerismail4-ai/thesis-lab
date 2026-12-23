/**
 * The pieces the app plays when you have not added any music of your own.
 *
 * These are written here, in numbers, and performed by the browser. There is
 * no audio file anywhere in this app and nothing is ever fetched: the whole
 * music library, before you add to it, is this page of settings. That is why
 * it works on a plane, why it adds nothing to the download, and why it cannot
 * be anybody else's recording.
 *
 * They are meant to be worked to, not listened to. Slow, quiet, no rhythm to
 * fall into step with, nothing that resolves - because the moment background
 * music arrives somewhere, you notice it, and noticing it is the one thing it
 * must not do while you are counting out a dilution.
 */

import type { Piece } from './compose';

export const PIECES: Piece[] = [
  {
    id: 'junction',
    name: 'Junction zones',
    blurb: 'Slow, settled, no particular direction. The one to leave on all day.',
    scale: 'aeolian',
    root: 146.83, // D3
    pace: 2.4,
    density: 0.55,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 7,
  },
  {
    id: 'cleanroom',
    name: 'Clean room',
    blurb: 'Sparse. Single notes a long way apart over a quiet bed, for when you need to count.',
    scale: 'lydian',
    root: 174.61, // F3
    // Measured at 82 % silence and a quarter of the loudness of everything
    // else when it had no drone and a density of 0.3 - which is a defensible
    // piece of music and a terrible thing to put near the top of the list
    // for somebody who has just been told the music does not work. The bells
    // are still a long way apart; there is now something underneath them.
    pace: 3.4,
    density: 0.42,
    span: 5,
    voice: 'bell',
    drone: true,
    hold: 5.5,
    calm: true,
  },
  {
    id: 'rast',
    name: 'Rast at first light',
    blurb: 'Maqam Rast, the central Arabic mode \u2014 with the half-flat third you cannot play on a piano.',
    scale: 'rast',
    root: 130.81, // C3
    pace: 2.8,
    density: 0.5,
    span: 5,
    voice: 'bell',
    drone: true,
    hold: 6,
  },
  {
    id: 'bayati',
    name: 'Bayati, evening',
    blurb: 'Maqam Bayati. Probably the most heard mode in Arabic music, and the gentlest of these.',
    scale: 'bayati',
    root: 146.83,
    pace: 2.6,
    density: 0.5,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 7,
  },
  {
    id: 'kurd',
    name: 'Kurd\u00ee',
    blurb: 'Maqam Kurd \u2014 a flat second over a minor. Even, unhurried, and in no hurry to arrive.',
    scale: 'kurd',
    root: 130.81,
    pace: 2.6,
    density: 0.52,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 7.5,
  },
  {
    id: 'shur',
    name: 'Shur',
    blurb: 'Dastgah-e Shur, the largest of the Persian modes. Its second degree is lowered by a koron.',
    scale: 'shur',
    root: 155.56, // E flat 3
    pace: 3.0,
    density: 0.45,
    span: 5,
    voice: 'bell',
    drone: true,
    hold: 6.5,
  },
  {
    id: 'huseyni',
    name: 'H\u00fcseyni',
    blurb: 'A Turkish makam. Plucked rather than held, so it is the most awake of these.',
    scale: 'huseyni',
    root: 164.81, // E3
    pace: 1.9,
    density: 0.42,
    span: 6,
    voice: 'pluck',
    drone: false,
    hold: 3.2,
  },
  {
    id: 'hijaz',
    name: 'Hijaz, late',
    blurb: 'Maqam Hijaz. The wide step in the middle is the one everybody recognises.',
    scale: 'hijaz',
    root: 123.47, // B2
    pace: 3.2,
    density: 0.4,
    span: 4,
    voice: 'pluck',
    drone: true,
    hold: 4.5,
  },
  {
    id: 'nahawand',
    name: 'Nahawand',
    blurb: 'The maqam closest to a European minor, which makes it the easiest to ignore.',
    scale: 'nahawand',
    root: 138.59, // D flat 3
    pace: 2.5,
    density: 0.5,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 7,
  },
  {
    id: 'dorian',
    name: 'Long afternoon',
    blurb: 'Dorian. A minor with the weight taken out of it \u2014 for the fourth hour at the bench.',
    scale: 'dorian',
    root: 164.81,
    pace: 2.2,
    density: 0.48,
    span: 5,
    voice: 'pad',
    drone: false,
    hold: 6,
  },
  // ---- added after the first version was reported as too quiet to hear,
  // along with a request for more like these. All of them are slower,
  // sparser and lower than the ones above.
  {
    id: 'stillwater',
    name: 'Still water',
    blurb:
      'Five notes with no half steps in them, so nothing in it can clash. The quietest thing here.',
    scale: 'pentatonic',
    root: 130.81, // C3
    pace: 4.2,
    density: 0.34,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 9,
    calm: true,
  },
  {
    id: 'breath',
    name: 'Breathing room',
    blurb: 'A single note every few seconds and a long silence after it. For reading.',
    scale: 'pentatonic',
    root: 196, // G3
    pace: 5.5,
    density: 0.26,
    span: 5,
    voice: 'bell',
    drone: false,
    hold: 6,
    calm: true,
  },
  {
    id: 'saba',
    name: 'Saba',
    blurb:
      'Maqam Saba, the sorrowful one \u2014 its lowered fourth leaves a wide step you hear at once.',
    scale: 'saba',
    root: 146.83, // D3
    pace: 3.4,
    density: 0.4,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 8,
    calm: true,
  },
  {
    id: 'ajam',
    name: 'Ajam, morning',
    blurb: 'Maqam Ajam, which matches a Western major. Open and untroubled, and slow enough to ignore.',
    scale: 'ajam',
    root: 155.56,
    pace: 3.2,
    density: 0.4,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 8,
    calm: true,
  },
  {
    id: 'hijazkar',
    name: 'Hijazkar, slow',
    blurb: 'Hijaz at both ends of the mode. Ceremonial at speed; taken slowly it simply settles.',
    scale: 'hijazkar',
    root: 123.47, // B2
    pace: 3.8,
    density: 0.36,
    span: 4,
    voice: 'pad',
    drone: true,
    hold: 8.5,
    calm: true,
  },
  {
    id: 'nightbench',
    name: 'Night bench',
    blurb: 'The lowest and slowest of them. Almost all drone, for working very late.',
    scale: 'aeolian',
    root: 110, // A2
    pace: 5,
    density: 0.3,
    span: 3,
    voice: 'pad',
    drone: true,
    hold: 10,
    calm: true,
  },
  {
    id: 'longroad',
    name: 'Long road',
    blurb: 'Mixolydian \u2014 a major that never wants to arrive. Even, and it goes on and on.',
    scale: 'mixolydian',
    root: 164.81,
    pace: 3.6,
    density: 0.38,
    span: 5,
    voice: 'bell',
    drone: true,
    hold: 7,
    calm: true,
  },
];

/** The quiet ones, for the top of the list. */
export const CALM = PIECES.filter((p) => p.calm);

export function piece(id: string): Piece | undefined {
  return PIECES.find((p) => p.id === id);
}
