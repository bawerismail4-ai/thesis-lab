/**
 * Where the notes come from.
 *
 * This file makes no sound. It answers one question - "which notes fall
 * between second 40 and second 50 of this piece?" - and answers it the same
 * way every time. Everything that touches the speaker is in engine.ts.
 *
 * WHY IT IS SPLIT THIS WAY
 *
 * Because a bug in music is hard to hear and easy to ship. A wrong note in a
 * slow ambient piece sounds like a choice. A gain that creeps up by one per
 * cent per note sounds like nothing at all until, twenty minutes later, it is
 * distorting. Keeping the decisions in a plain function means they can be
 * tested by machine - every frequency checked against the mode, every gain
 * checked against its limit, every pair of notes checked for the overlap that
 * would make the sound muddy - which is not something you can do by listening.
 *
 * WHY IT IS STATELESS
 *
 * Each note is worked out from its own step number, not from the note before
 * it. So the engine can ask for any stretch of time, in any order, as often
 * as it likes, and get the same music: there is no position to keep, nothing
 * to drift, and nothing that goes wrong if the browser suspends the tab for
 * four minutes and then wakes it up.
 */

import { degreeHz, scale, type ScaleId } from './scales';

export type VoiceName = 'pad' | 'bell' | 'pluck' | 'drone';

export interface Piece {
  id: string;
  name: string;
  /** One line about what it is and where the mode comes from. */
  blurb: string;
  scale: ScaleId;
  /** The tonic, in hertz. */
  root: number;
  /** Seconds between one chance of a note and the next. */
  pace: number;
  /** How often that chance is taken, 0 to 1. */
  density: number;
  /** How many degrees of the mode the melody may wander over. */
  span: number;
  /** The timbre. */
  voice: VoiceName;
  /** Hold a quiet tonic underneath. */
  drone: boolean;
  /** Seconds a note is held. */
  hold: number;
  /**
   * Marked as one of the quiet ones, so the calmest are easy to find
   * without playing all of them. A piece earns this by being slow, sparse
   * and low: see the test that checks the label against those numbers
   * rather than trusting whoever wrote the list.
   */
  calm?: boolean;
}

export interface Note {
  /** Seconds from the start of the piece. */
  at: number;
  freq: number;
  /** Seconds, including the tail. */
  dur: number;
  /** 0 to 1, before the player's own volume is applied. */
  gain: number;
  voice: VoiceName;
}

/**
 * The loudest any single note may be asked for.
 *
 * Raised along with the master level. See the long note in engine.ts: the
 * first version set every one of these numbers low "to be safe", and the
 * product of all of them was music nobody could hear.
 */
export const MAX_NOTE_GAIN = 0.7;

/** What an ordinary note is worth before its loudness breathes. */
const NOTE_GAIN = 0.46;

/**
 * A hash, so that step 412 of a piece always decides the same thing without
 * anything having to remember step 411. Integer arithmetic throughout, and
 * the result is between 0 and 1.
 */
function hash(seed: number, x: number): number {
  let h = (seed ^ (x * 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h / 4294967296;
}

/**
 * Smooth wandering rather than jumping about: a value at each whole step,
 * eased between. A melody made of independent random numbers sounds like a
 * fault; this sounds like somebody deciding where to go next.
 */
function drift(seed: number, x: number): number {
  const i = Math.floor(x);
  const t = x - i;
  const a = hash(seed, i);
  const b = hash(seed, i + 1);
  const eased = t * t * (3 - 2 * t);
  return a + (b - a) * eased;
}

/**
 * Every note that begins at or after `from` and before `to`.
 *
 * Both are seconds from the start of the piece. `from` is inclusive and `to`
 * is not, so asking for [0,10) and then [10,20) gives each note exactly once
 * - which is what the engine does, every tenth of a second, for hours.
 */
export function notesBetween(piece: Piece, from: number, to: number, seed = 1): Note[] {
  const out: Note[] = [];
  if (!(to > from) || !isFinite(from) || !isFinite(to)) return out;
  const s = scale(piece.scale);
  const first = Math.max(0, Math.ceil(from / piece.pace));
  const last = Math.floor((to - 1e-9) / piece.pace);
  // A window longer than the piece's pace by some enormous factor would make
  // this loop for a long time. Nothing in the app asks for more than a few
  // seconds at a time, so a ceiling here is a guard against a mistake
  // elsewhere rather than a real limit.
  const steps = Math.min(last - first + 1, 2000);

  for (let k = first; k < first + steps; k++) {
    const at = k * piece.pace;
    if (at < from || at >= to) continue;

    // The drone: a long quiet tonic, well below the melody, restruck only
    // when the one before it has nearly finished.
    if (piece.drone) {
      const every = Math.max(1, Math.round(piece.hold * 1.6 / piece.pace));
      if (k % every === 0) {
        out.push({
          at,
          freq: degreeHz(piece.root / 2, s, 0),
          dur: piece.hold * 2,
          gain: 0.3,
          voice: 'drone',
        });
      }
    }

    // The first step always sounds. Without this the density roll could
    // skip it, and with a slow piece the first note could be eight or ten
    // seconds after the button was pressed - which does not read as quiet
    // music, it reads as a button that did nothing.
    if (k > 0 && hash(seed + 7, k) > piece.density) continue;

    // Where in the mode this note sits. The drift gives a smooth line; the
    // rounding puts it on a degree, because a mode is the point.
    const wander = drift(seed + 13, k / 6);
    const degree = Math.round((wander - 0.5) * 2 * piece.span);

    // Loudness breathes slowly, so a long stretch does not sit at exactly
    // one level - which is what makes background music feel mechanical.
    const breath = 0.6 + 0.4 * drift(seed + 29, k / 11);
    const gain = Math.min(MAX_NOTE_GAIN, NOTE_GAIN * breath);

    out.push({
      at,
      freq: degreeHz(piece.root, s, degree),
      dur: piece.hold,
      gain,
      voice: piece.voice,
    });
  }
  return out;
}

/**
 * How many voices could be sounding at once, at worst - that is, if every
 * step of the piece happened to fire. The tests use it to check that no
 * piece is written in a way that would stack into mud, and the engine uses
 * it to size its own ceiling.
 *
 * Density does not come into it. A sparse piece fires less often on average,
 * but the worst case is the question being asked, and in the worst case it
 * fires every time.
 */
export function worstCaseVoices(piece: Piece): number {
  return Math.ceil(piece.hold / piece.pace) + (piece.drone ? 2 : 0);
}

/** How many are likely to be sounding at once, which is what you hear. */
export function typicalVoices(piece: Piece): number {
  return (piece.hold / piece.pace) * piece.density + (piece.drone ? 1 : 0);
}
