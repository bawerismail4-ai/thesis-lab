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
    blurb: 'Very sparse. Single notes a long way apart, for when you need to count.',
    scale: 'lydian',
    root: 174.61, // F3
    pace: 3.6,
    density: 0.3,
    span: 5,
    voice: 'bell',
    drone: false,
    hold: 5,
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
];

export function piece(id: string): Piece | undefined {
  return PIECES.find((p) => p.id === id);
}
