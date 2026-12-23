/**
 * Where the notes come from.
 *
 * This file makes no sound. It answers one question - "which notes fall
 * between second 40 and second 50 of this piece?" - and answers it the same
 * way every time. Everything that touches the speaker is in engine.ts.
 *
 * WHY IT WAS REWRITTEN
 *
 * The first version was reported, accurately, as "all the same, just a very
 * awkward noise". Both halves of that were true and both had the same cause.
 *
 * It worked like this: every few seconds, maybe play a note; pick its pitch
 * by wandering one step up or down from the last one; hold it for seven
 * seconds. Printed out, a hundred seconds of it reads
 *
 *     0 0 -1 -1 -1 -2 -3 -3 -1 -1 -1 0 0 0 1 0 -1 0 1
 *
 * which is not a melody. It has no phrase, no rest, no shape and nowhere it
 * is going. And because a seven-second note was started every two and a
 * half seconds, two of those notes were always sounding at once - two
 * *neighbouring* ones, because the line only ever moved by a step. Two
 * neighbouring degrees held together is a second, the harshest interval
 * there is. The piece was manufacturing them continuously.
 *
 * That also explains why all ten sounded identical. The mode they were
 * built on was real, and completely inaudible underneath a wash of seconds
 * that never resolved. Changing the ladder changes nothing if nobody can
 * hear a tune.
 *
 * WHAT IT DOES NOW
 *
 * Long notes - longer than before, four to seven seconds each - but only
 * one of them at a time. That is the whole correction. The notes were never
 * the problem; two of them wandering across each other was. A single
 * sustained line over a held drone is how every tradition these modes come
 * from actually works, and it is why a ney or a kamancheh playing one note
 * at a time over a drone sounds enormous rather than thin.
 *
 * Each note runs until the next one begins, so the line is seamless. No gap
 * to make it sound chopped, no overlap to make it sound muddy.
 *
 * The line is built in phrases. A phrase leaves a resting degree, arches up
 * and comes back down to rest, and is followed by a breath before the next
 * one. The drone carries through that breath, so the music never stops -
 * what stops is the voice on top of it, which is what makes the next phrase
 * sound like someone drawing breath rather than a machine emitting.
 *
 * And it goes somewhere. Every minute or so the piece moves to a new
 * section: the line lifts an octave, or drops one, or opens out into longer
 * phrases. Over ten minutes it does not repeat. The first version had no
 * structure above the single note, which is the other reason every piece
 * sounded like every other one.
 *
 * The drone is the tonic, and optionally the fifth above it. Those two
 * intervals are consonant against every degree of every mode here, so the
 * one thing that is always sounding can never be the thing that grates.
 *
 * WHY IT IS STATELESS
 *
 * Each note is worked out from its own beat number, not from the note
 * before it. So the engine can ask for any stretch of time, in any order,
 * as often as it likes, and get the same music: there is no position to
 * keep, nothing to drift, and nothing that goes wrong if the browser
 * suspends the tab for four minutes and then wakes it up.
 */

import { degreeHz, scale, type Scale, type ScaleId } from './scales';

export type VoiceName = 'pad' | 'bell' | 'pluck' | 'drone' | 'wood' | 'reed';

/** What is held underneath the tune, if anything. */
export type DroneKind = 'none' | 'tonic' | 'fifth';

export interface Piece {
  id: string;
  name: string;
  /** One line about what it is and where the mode comes from. */
  blurb: string;
  scale: ScaleId;
  /** The tonic, in hertz. */
  root: number;
  /**
   * Seconds a note is held. Long: these run from about three seconds to
   * seven. This, more than anything, is what tells pieces apart.
   */
  pace: number;
  /** Beats in a phrase, silence included. */
  bar: number;
  /** How many of those beats at the end of the phrase are silence. */
  rest: number;
  /** How far above the resting degree the arch of a phrase may climb. */
  span: number;
  /**
   * Seconds before the piece moves to a new section - a different register,
   * or more room between phrases. Without this a piece is the same forever,
   * which is the other half of "they are all the same".
   */
  section: number;
  /** The timbre. */
  voice: VoiceName;
  /** What is held underneath. */
  drone: DroneKind;
  /**
   * Marked as one of the quiet ones, so the calmest are easy to find
   * without playing all of them. A piece earns this by being slow and
   * leaving room: see the test that checks the label against those numbers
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
 * See the long note in engine.ts: an earlier version set every one of these
 * numbers low "to be safe", and the product of all of them was music nobody
 * could hear.
 */
export const MAX_NOTE_GAIN = 0.8;

/**
 * What an ordinary note is worth before its loudness breathes.
 *
 * Lower than it was, and that is not a step back towards the inaudible
 * version. A note now reaches its full level, because the envelope is
 * scaled to the note instead of being cut off part way through, and there
 * is a drone under it the whole time. Measured, the old number put the
 * loudest pieces at 0.93 of full scale with the slider at two thirds -
 * which is fine until somebody turns it up.
 */
const NOTE_GAIN = 0.3;

/**
 * How much of its beat a note occupies.
 *
 * Just under the whole of it, so one note runs into the next with no silence
 * between them and no overlap either. Seamless, and monophonic - which is
 * what stops two wandering notes meeting on a second, the fault that made
 * the first version unlistenable. The reverb tail carries across the joins,
 * so the line sounds continuous rather than articulated.
 */
const LEGATO = 0.985;

/**
 * A hash, so that beat 412 of a piece always decides the same thing without
 * anything having to remember beat 411. Integer arithmetic throughout, and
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
 * The degree of this mode that lands nearest a given interval.
 *
 * Needed because the modes are not all the same length. Degree 4 is the
 * fifth of a seven-note mode and the flat seventh of a five-note one, so
 * asking for "the fifth" by number would put the five-note pieces in the
 * wrong place entirely. Asking in cents gets the right note in both.
 */
function nearest(s: Scale, cents: number): number {
  let best = 0;
  let bestGap = Infinity;
  for (let i = 0; i < s.cents.length; i++) {
    const gap = Math.abs(s.cents[i] - cents);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return best;
}

/**
 * The degree a phrase comes to rest on.
 *
 * Weighted heavily towards the tonic, then the fifth, then the third, then
 * the fifth below. These are the notes a modal line can stop on without
 * sounding as though it was interrupted - which is exactly what the old
 * version sounded like, because it stopped wherever it happened to be.
 */
function restingDegree(s: Scale, seed: number, phrase: number): number {
  const r = hash(seed + 101, phrase);
  const fifth = nearest(s, 700);
  const third = nearest(s, 350);
  if (r < 0.46) return 0;
  if (r < 0.72) return fifth;
  if (r < 0.88) return third;
  return fifth - s.cents.length; // the same note, an octave down
}

/** Whether a note starting on this beat would be held across the next one. */
function wouldHold(seed: number, phrase: number, i: number, sounding: number): boolean {
  return i < sounding - 1 && hash(seed + 31, phrase * 61 + i) < 0.3;
}

/**
 * Does a note start on this beat, and if so how many beats does it hold?
 *
 * This has to be walked from the start of the phrase rather than decided
 * beat by beat, and the reason is a bug that was audible before it was
 * understood. The rule was "skip this beat if the beat before it was a long
 * note" - but that asked whether beat i-1 WOULD have been long, not whether
 * anything actually began there. Three beats in a row that all rolled long
 * skipped each other: the first held across the second, the second was
 * skipped but still skipped the third, and the line simply stopped for ten
 * seconds in the middle of a phrase. Phrases came out two notes long.
 *
 * Walking it means a beat is only ever covered by a note that really
 * sounded. The loop runs at most a dozen times, which is nothing.
 */
function beatAt(
  seed: number,
  phrase: number,
  i: number,
  sounding: number,
): { sounds: boolean; held: number } {
  let covered = false;
  let held = 1;
  let sounds = false;
  for (let j = 0; j <= i; j++) {
    if (covered) {
      covered = false;
      sounds = false;
    } else {
      sounds = true;
      held = wouldHold(seed, phrase, j, sounding) ? 2 : 1;
      covered = held === 2;
    }
  }
  return { sounds, held };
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
  const bar = Math.max(2, Math.round(piece.bar));
  const rest = Math.min(bar - 1, Math.max(0, Math.round(piece.rest)));
  const sounding = bar - rest;

  const firstBeat = Math.max(0, Math.ceil(from / piece.pace));
  const lastBeat = Math.floor((to - 1e-9) / piece.pace);
  // A window longer than the piece's pace by some enormous factor would make
  // this loop for a long time. Nothing in the app asks for more than a few
  // seconds at a time, so a ceiling here is a guard against a mistake
  // elsewhere rather than a real limit.
  const beats = Math.min(lastBeat - firstBeat + 1, 2000);

  for (let k = firstBeat; k < firstBeat + beats; k++) {
    const at = k * piece.pace;
    if (at < from || at >= to) continue;

    const phrase = Math.floor(k / bar);
    const i = k - phrase * bar;

    // WHERE THE PIECE HAS GOT TO. Worked out from the phrase rather than
    // from this beat, so a section never changes underneath a phrase that
    // has already started - which would put an octave jump in the middle of
    // a line.
    const sec = Math.floor((phrase * bar * piece.pace) / Math.max(20, piece.section));
    const mood = hash(seed + 71, sec);
    // Most sections sit where the piece sits. Some lift an octave, which
    // sounds like opening out; fewer drop one, which sounds like settling.
    const lift = mood < 0.58 ? 0 : mood < 0.84 ? s.cents.length : -s.cents.length;
    // And some give more room between phrases than others.
    const roomier = hash(seed + 73, sec) < 0.28 ? 1 : 0;

    // The drone, restruck once per phrase so it is seamless rather than
    // pulsing. Tonic, and optionally the fifth above - the two intervals
    // that are consonant against every degree of every mode here.
    if (piece.drone !== 'none' && i === 0) {
      const span = bar * piece.pace;
      out.push({
        at,
        freq: degreeHz(piece.root / 2, s, 0),
        dur: span * 1.12,
        gain: 0.16,
        voice: 'drone',
      });
      if (piece.drone === 'fifth') {
        out.push({
          at,
          // The mode's own fifth, not a pure 3:2. They are two cents apart,
          // which is nothing to argue about on its own - but a drone that
          // sits two cents off the degree the tune lands on beats slowly
          // against it, and the rule that every note in this app is a
          // degree of its mode is worth more than those two cents.
          freq: degreeHz(piece.root / 2, s, nearest(s, 700)),
          dur: span * 1.12,
          gain: 0.095,
          voice: 'drone',
        });
      }
    }

    // The breath at the end of the phrase. Not an absence of music - the
    // drone carries straight through it - but the voice on top stopping,
    // which is what makes the next phrase sound played rather than emitted.
    const soundingNow = Math.max(1, sounding - roomier);
    if (i >= soundingNow) continue;

    // A note that really sounded on an earlier beat may still be running.
    const beat = beatAt(seed, phrase, i, soundingNow);
    if (!beat.sounds) continue;

    // THE SHAPE OF A PHRASE. It starts where the last one came to rest,
    // arches up, and lands on a resting degree of its own. At i = 0 the
    // arch is zero, so the first note is exactly where the previous phrase
    // finished; at the last beat it is zero again, so the phrase lands
    // where it meant to.
    const start = restingDegree(s, seed, phrase - 1);
    const land = restingDegree(s, seed, phrase);
    const t = soundingNow === 1 ? 1 : i / (soundingNow - 1);
    const height = 2 + Math.round(hash(seed + 47, phrase) * Math.max(1, piece.span - 2));
    const lean = 0.35 + 0.3 * hash(seed + 53, phrase); // where the arch peaks
    const arch = Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(lean)));
    // A slower undulation inside the arch. Without it, a phrase whose start
    // and landing degrees happen to be the same rounds flat and sits on one
    // note for five or six beats, which reads as the thing having got stuck.
    // Three half-waves, so it is zero at both ends of the phrase and the
    // line still leaves and lands exactly where the arch says it should.
    const ripple = Math.sin(Math.PI * t * 3) * (0.7 + 0.7 * hash(seed + 59, phrase));
    const degree = Math.round(start + (land - start) * t + arch * height + ripple) + lift;

    // Loudness breathes across the phrase: a little stronger as it sets off
    // and where it lands, softer in the middle of the arch. A line held at
    // exactly one level is what makes background music feel mechanical.
    const shape = 0.82 + 0.18 * Math.cos(Math.PI * t * 2);
    const breath = 0.88 + 0.12 * hash(seed + 29, phrase);
    const gain = Math.min(MAX_NOTE_GAIN, NOTE_GAIN * shape * breath);

    out.push({
      at,
      freq: degreeHz(piece.root, s, degree),
      dur: beat.held * piece.pace * LEGATO,
      gain,
      voice: piece.voice,
    });
  }
  return out;
}

/**
 * How many voices could be sounding at once, at worst.
 *
 * The tune is monophonic now and its notes are shorter than the gap to the
 * next one, so the answer is one of those plus whatever is held underneath.
 * It used to be twelve, which is what the sound was measured at - a case
 * the music never reached.
 */
export function worstCaseVoices(piece: Piece): number {
  return 1 + (piece.drone === 'none' ? 0 : piece.drone === 'fifth' ? 2 : 1);
}

/** How many are likely to be sounding at once, which is what you hear. */
export function typicalVoices(piece: Piece): number {
  const bar = Math.max(2, Math.round(piece.bar));
  const sounding = bar - Math.min(bar - 1, Math.max(0, Math.round(piece.rest)));
  return sounding / bar + (piece.drone === 'none' ? 0 : piece.drone === 'fifth' ? 2 : 1);
}
