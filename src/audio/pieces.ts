/**
 * The pieces.
 *
 * Each one is a handful of numbers: a mode, a tonic, how long a note is
 * held, how many notes to a phrase and how much breath after it, and how
 * often the piece moves somewhere new. compose.ts turns that into notes and
 * engine.ts into sound. There is no audio file anywhere in this app.
 *
 * WHAT MAKES THEM DIFFERENT FROM EACH OTHER
 *
 * The first version of this list varied the mode and almost nothing else,
 * and the report that came back was "they are all the same". It was right.
 * A mode is inaudible if the texture, the tempo, the register and the
 * timbre are identical - and they were.
 *
 * So these differ in all of it. Notes run from three and a half seconds to
 * seven. Phrases run from five notes to eight. Tonics run from 110 Hz to
 * 196 Hz, better than an octave apart. Five timbres: a reed, a pad, a
 * plucked string, a struck wooden bar, a bell. Some hold a bare tonic
 * underneath, some a tonic and a fifth. And each moves to a new section on
 * its own clock, between a minute and nearly two.
 */

import type { Piece } from './compose';

export const PIECES: Piece[] = [
  {
    id: 'stillwater',
    name: 'Still water',
    blurb:
      'The longest and slowest. Five notes with no half steps in them, so nothing in it can clash.',
    scale: 'pentatonic',
    root: 130.81,
    pace: 6.5,
    bar: 10,
    rest: 2,
    span: 4,
    section: 96,
    voice: 'pad',
    drone: 'fifth',
    calm: true,
  },
  {
    id: 'nightbench',
    name: 'Night bench',
    blurb:
      'The lowest of them, almost all drone, each note held the better part of seven seconds. For working very late.',
    scale: 'aeolian',
    root: 110,
    pace: 7.0,
    bar: 9,
    rest: 2,
    span: 3,
    section: 110,
    voice: 'pad',
    drone: 'tonic',
    calm: true,
  },
  {
    id: 'breath',
    name: 'Breathing room',
    blurb:
      'A reed over a drone. Long phrases with a long breath between them.',
    scale: 'pentatonic',
    root: 196,
    pace: 5.5,
    bar: 9,
    rest: 2,
    span: 4,
    section: 84,
    voice: 'reed',
    drone: 'fifth',
    calm: true,
  },
  {
    id: 'saba',
    name: 'Saba',
    blurb:
      'Maqam Saba, the sorrowful one — its lowered fourth leaves a wide step you hear at once.',
    scale: 'saba',
    root: 146.83,
    pace: 5.0,
    bar: 10,
    rest: 2,
    span: 4,
    section: 90,
    voice: 'reed',
    drone: 'tonic',
    calm: true,
  },
  {
    id: 'ajam',
    name: 'Ajam, morning',
    blurb:
      'Maqam Ajam, which matches a Western major. Open and untroubled.',
    scale: 'ajam',
    root: 155.56,
    pace: 4.5,
    bar: 11,
    rest: 2,
    span: 5,
    section: 78,
    voice: 'pad',
    drone: 'fifth',
    calm: true,
  },
  {
    id: 'hijazkar',
    name: 'Hijazkar, slow',
    blurb:
      'Hijaz at both ends of the mode, so the wide step comes twice. Ceremonial, taken slowly.',
    scale: 'hijazkar',
    root: 123.47,
    pace: 5.5,
    bar: 10,
    rest: 2,
    span: 4,
    section: 96,
    voice: 'pad',
    drone: 'tonic',
    calm: true,
  },
  {
    id: 'cleanroom',
    name: 'Clean room',
    blurb:
      'Single bells a long way apart over a held fifth, for when you need to count.',
    scale: 'lydian',
    root: 174.61,
    pace: 5.0,
    bar: 10,
    rest: 2,
    span: 4,
    section: 84,
    voice: 'bell',
    drone: 'fifth',
    calm: true,
  },
  {
    id: 'longroad',
    name: 'Long road',
    blurb:
      'A major that never wants to arrive. It goes on and on, which is the point.',
    scale: 'mixolydian',
    root: 164.81,
    pace: 4.5,
    bar: 12,
    rest: 1,
    span: 5,
    section: 72,
    voice: 'wood',
    drone: 'tonic',
    calm: true,
  },
  {
    id: 'rast',
    name: 'Rast at first light',
    blurb:
      'Maqam Rast, the one most Arabic music starts from. Its third sits between major and minor.',
    scale: 'rast',
    root: 146.83,
    pace: 4.0,
    bar: 12,
    rest: 2,
    span: 5,
    section: 72,
    voice: 'reed',
    drone: 'fifth',
  },
  {
    id: 'bayati',
    name: 'Bayati, evening',
    blurb:
      'Maqam Bayati. A half-flat second, which is why it cannot be played on a piano.',
    scale: 'bayati',
    root: 164.81,
    pace: 4.5,
    bar: 11,
    rest: 2,
    span: 4,
    section: 78,
    voice: 'reed',
    drone: 'tonic',
  },
  {
    id: 'kurd',
    name: 'Kurdî',
    blurb:
      'Maqam Kurd — the same ladder as a Phrygian mode, and the sound of a great deal of Kurdish music.',
    scale: 'kurd',
    root: 138.59,
    pace: 4.0,
    bar: 12,
    rest: 2,
    span: 5,
    section: 72,
    voice: 'pluck',
    drone: 'tonic',
  },
  {
    id: 'shur',
    name: 'Shur',
    blurb:
      'Dastgah-e Shur, the one Persian music returns to most. Its second is lowered by a quarter tone.',
    scale: 'shur',
    root: 155.56,
    pace: 4.5,
    bar: 11,
    rest: 2,
    span: 5,
    section: 84,
    voice: 'reed',
    drone: 'fifth',
  },
  {
    id: 'huseyni',
    name: 'Hüseyni',
    blurb:
      'Makam Hüseyni from Turkish music. The most awake of these.',
    scale: 'huseyni',
    root: 174.61,
    pace: 3.5,
    bar: 12,
    rest: 1,
    span: 5,
    section: 66,
    voice: 'pluck',
    drone: 'tonic',
  },
  {
    id: 'hijaz',
    name: 'Hijaz, late',
    blurb:
      'The wide step between the second and third degree — the sound most people mean by "eastern".',
    scale: 'hijaz',
    root: 130.81,
    pace: 4.5,
    bar: 10,
    rest: 2,
    span: 4,
    section: 84,
    voice: 'pad',
    drone: 'tonic',
  },
  {
    id: 'nahawand',
    name: 'Nahawand',
    blurb:
      'Maqam Nahawand, close to a Western minor, and the gentlest place to start.',
    scale: 'nahawand',
    root: 146.83,
    pace: 4.0,
    bar: 12,
    rest: 2,
    span: 5,
    section: 72,
    voice: 'wood',
    drone: 'fifth',
  },
  {
    id: 'junction',
    name: 'Junction zones',
    blurb:
      'A plain minor, slow and wide. Named for the part of the work this was written during.',
    scale: 'aeolian',
    root: 123.47,
    pace: 4.0,
    bar: 11,
    rest: 2,
    span: 5,
    section: 72,
    voice: 'pad',
    drone: 'tonic',
  },
  {
    id: 'afternoon',
    name: 'Long afternoon',
    blurb:
      'Dorian — a minor with a raised sixth, which keeps it from turning sad.',
    scale: 'dorian',
    root: 155.56,
    pace: 4.0,
    bar: 12,
    rest: 1,
    span: 5,
    section: 78,
    voice: 'wood',
    drone: 'fifth',
  },
];

/** The quiet ones, for the top of the list. */
export const CALM = PIECES.filter((p) => p.calm);

export function piece(id: string): Piece | undefined {
  return PIECES.find((p) => p.id === id);
}
