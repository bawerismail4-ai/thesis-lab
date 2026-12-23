import { describe, expect, it } from 'vitest';
import { degreeHz, SCALES, scale } from '../src/audio/scales';
import {
  MAX_NOTE_GAIN,
  notesBetween,
  typicalVoices,
  worstCaseVoices,
  type Piece,
} from '../src/audio/compose';
import { CALM, PIECES, piece } from '../src/audio/pieces';

const P = (over: Partial<Piece> = {}): Piece => ({
  id: 't',
  name: 'Test',
  blurb: '',
  scale: 'aeolian',
  root: 110,
  pace: 1,
  density: 1,
  span: 3,
  voice: 'pad',
  drone: false,
  hold: 2,
  ...over,
});

describe('the modes', () => {
  it('every mode starts on its own tonic', () => {
    for (const s of SCALES) expect(s.cents[0]).toBe(0);
  });

  it('every mode climbs, and never reaches the octave', () => {
    for (const s of SCALES) {
      for (let i = 1; i < s.cents.length; i++) {
        expect(s.cents[i], s.name).toBeGreaterThan(s.cents[i - 1]);
      }
      expect(s.cents[s.cents.length - 1], s.name).toBeLessThan(1200);
    }
  });

  it('the half-flats are really between the notes of a piano', () => {
    // This is the whole reason the intervals are kept in cents. If some
    // refactor rounded them to semitones these modes would quietly become
    // different modes, and nothing else in the app would notice.
    const rast = scale('rast');
    expect(rast.cents[2] % 100).not.toBe(0);
    const bayati = scale('bayati');
    expect(bayati.cents[1] % 100).not.toBe(0);
    const shur = scale('shur');
    expect(shur.cents[1] % 100).not.toBe(0);
  });

  it('an unknown mode still plays something rather than nothing', () => {
    expect(scale('nope' as never).cents.length).toBeGreaterThan(0);
  });
});

describe('turning a degree into a frequency', () => {
  it('the tonic is the root', () => {
    expect(degreeHz(220, scale('aeolian'), 0)).toBeCloseTo(220, 6);
  });

  it('seven degrees up is an octave, in a seven-note mode', () => {
    expect(degreeHz(220, scale('aeolian'), 7)).toBeCloseTo(440, 6);
    expect(degreeHz(220, scale('aeolian'), 14)).toBeCloseTo(880, 6);
  });

  it('going below the tonic goes down, not up', () => {
    // Floor, not a truncating divide. Degree -1 is the seventh of the octave
    // below; a truncating divide gives the seventh of this one, which is
    // above the tonic and sounds like a mistake nobody can place.
    const below = degreeHz(220, scale('aeolian'), -1);
    expect(below).toBeLessThan(220);
    expect(below).toBeCloseTo(degreeHz(110, scale('aeolian'), 6), 6);
  });

  it('a half-flat third is between the minor and the major third', () => {
    const minor = 220 * Math.pow(2, 300 / 1200);
    const major = 220 * Math.pow(2, 400 / 1200);
    const half = degreeHz(220, scale('rast'), 2);
    expect(half).toBeGreaterThan(minor);
    expect(half).toBeLessThan(major);
  });
});

describe('working out which notes fall in a stretch of time', () => {
  it('gives the same music every time it is asked', () => {
    const a = notesBetween(P(), 0, 20, 5);
    const b = notesBetween(P(), 0, 20, 5);
    expect(b).toEqual(a);
  });

  it('a different seed is different music', () => {
    const a = notesBetween(P({ density: 0.5 }), 0, 60, 1);
    const b = notesBetween(P({ density: 0.5 }), 0, 60, 2);
    expect(b).not.toEqual(a);
  });

  it('asking in pieces gives each note exactly once', () => {
    // The engine asks every quarter of a second, for hours. A note counted
    // twice is a note played twice, which is audible; a note dropped at a
    // boundary is a gap. The boundaries are worked out from an index rather
    // than added up, because adding 1.2 a hundred times does not give 120
    // and the first version of this test failed on its own arithmetic.
    const whole = notesBetween(P({ density: 0.6 }), 0, 120, 3);
    const parts = [];
    for (let i = 0; i < 100; i++) {
      parts.push(...notesBetween(P({ density: 0.6 }), i * 1.2, (i + 1) * 1.2, 3));
    }
    expect(parts).toEqual(whole);
  });

  it('and still exactly once when the boundaries are ugly numbers', () => {
    // Which is what they really are: the engine takes them from the audio
    // clock, so no boundary is ever a round figure.
    const p = P({ density: 0.7, pace: 1.3 });
    const whole = notesBetween(p, 0, 200, 8);
    const parts = [];
    let t = 0;
    while (t < 200) {
      // Deliberately irregular steps, as a tab that is sometimes busy and
      // sometimes frozen would produce.
      const next = Math.min(200, t + 0.17 + ((t * 7919) % 13) / 11);
      parts.push(...notesBetween(p, t, next, 8));
      t = next;
    }
    expect(parts).toEqual(whole);
  });

  it('never gives a note outside the stretch asked for', () => {
    const notes = notesBetween(P({ density: 0.8 }), 10, 14, 1);
    for (const n of notes) {
      expect(n.at).toBeGreaterThanOrEqual(10);
      expect(n.at).toBeLessThan(14);
    }
  });

  it('never gives a note before the piece starts', () => {
    const notes = notesBetween(P(), -50, 2, 1);
    for (const n of notes) expect(n.at).toBeGreaterThanOrEqual(0);
  });

  it('a backwards or impossible stretch gives nothing, rather than throwing', () => {
    expect(notesBetween(P(), 10, 5, 1)).toEqual([]);
    expect(notesBetween(P(), 5, 5, 1)).toEqual([]);
    expect(notesBetween(P(), NaN, 5, 1)).toEqual([]);
    expect(notesBetween(P(), 0, Infinity, 1)).toEqual([]);
  });

  it('every note is on a degree of the mode it belongs to', () => {
    // A frequency that is not in the mode is the one musical bug that would
    // be obvious to the student and invisible to me.
    for (const p of PIECES) {
      const s = scale(p.scale);
      const allowed = new Set<string>();
      for (let d = -14; d <= 14; d++) allowed.add(degreeHz(p.root, s, d).toFixed(4));
      for (let d = -14; d <= 14; d++) allowed.add(degreeHz(p.root / 2, s, d).toFixed(4));
      for (const n of notesBetween(p, 0, 300, 9)) {
        expect(allowed.has(n.freq.toFixed(4)), `${p.name} played ${n.freq}`).toBe(true);
      }
    }
  });

  it('no note is ever louder than the ceiling', () => {
    for (const p of PIECES) {
      for (const n of notesBetween(p, 0, 600, 4)) {
        expect(n.gain).toBeGreaterThan(0);
        expect(n.gain).toBeLessThanOrEqual(MAX_NOTE_GAIN);
      }
    }
  });

  it('nor so quiet that nobody can hear it', () => {
    // The fault that made the whole feature useless on the first try. Every
    // number in the chain was set low "to be safe", each defensibly, and the
    // product of them came out at about a fifteenth of a normal level -
    // which on a phone speaker is silence. This is the lower guard the first
    // version did not have.
    for (const p of PIECES) {
      const notes = notesBetween(p, 0, 400, 4).filter((n) => n.voice !== 'drone');
      const loudest = Math.max(...notes.map((n) => n.gain));
      expect(loudest, `${p.name} never gets above ${loudest}`).toBeGreaterThan(0.3);
    }
  });

  it('and something sounds the moment the piece starts', () => {
    // Press play, hear nothing for eight seconds, conclude it is broken.
    // Every piece must put a note at zero.
    for (const p of PIECES) {
      const opening = notesBetween(p, 0, 0.001, 4);
      expect(opening.length, `${p.name} begins with silence`).toBeGreaterThan(0);
      expect(Math.max(...opening.map((n) => n.at))).toBe(0);
    }
  });

  it('the melody steps rather than leaps about', () => {
    // Independent random numbers sound like a fault. The drift is there to
    // make a line somebody could have decided on.
    const notes = notesBetween(P({ density: 1, span: 6 }), 0, 400, 11).filter((n) => n.voice !== 'drone');
    let big = 0;
    for (let i = 1; i < notes.length; i++) {
      const ratio = notes[i].freq / notes[i - 1].freq;
      if (ratio > 1.6 || ratio < 1 / 1.6) big++;
    }
    expect(big / notes.length).toBeLessThan(0.1);
  });

  it('the loudness breathes instead of sitting at one level', () => {
    const gains = new Set(notesBetween(P({ density: 1 }), 0, 300, 2).map((n) => n.gain.toFixed(4)));
    expect(gains.size).toBeGreaterThan(10);
  });
});

describe('the drone', () => {
  it('is below the melody, and quieter than it', () => {
    // Stated against the melody rather than against a fixed number. The
    // first version said "under 0.2", which was true of the numbers at the
    // time and said nothing about the rule, so raising the level failed it
    // with nothing actually wrong.
    //
    // The rule is that the drone is a bed and the melody sits on top of it:
    // quieter than an ordinary note, and never the loudest thing playing.
    // Not quieter than every note - the melody breathes, and a drone that
    // had to duck under its quietest moment would be inaudible.
    const notes = notesBetween(P({ drone: true, root: 220 }), 0, 200, 1);
    const drones = notes.filter((n) => n.voice === 'drone');
    const melody = notes.filter((n) => n.voice !== 'drone');
    expect(drones.length).toBeGreaterThan(0);
    const ordinary = melody.reduce((a, n) => a + n.gain, 0) / melody.length;
    const loudest = Math.max(...melody.map((n) => n.gain));
    for (const d of drones) {
      expect(d.freq).toBeLessThanOrEqual(220);
      expect(d.gain).toBeLessThan(ordinary);
      expect(d.gain).toBeLessThan(loudest);
    }
  });

  it('is restruck before the one before it has died, so there is no gap', () => {
    const p = P({ drone: true, hold: 8, pace: 2 });
    const drones = notesBetween(p, 0, 400, 1).filter((n) => n.voice === 'drone');
    for (let i = 1; i < drones.length; i++) {
      const gapStartsAt = drones[i - 1].at + drones[i - 1].dur;
      expect(drones[i].at).toBeLessThanOrEqual(gapStartsAt);
    }
  });

  it('there is none when the piece does not ask for one', () => {
    const notes = notesBetween(P({ drone: false }), 0, 200, 1);
    expect(notes.some((n) => n.voice === 'drone')).toBe(false);
  });
});

describe('the pieces that ship with the app', () => {
  it('each has its own id', () => {
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
  });

  it('each names a mode that exists', () => {
    const ids = new Set(SCALES.map((s) => s.id));
    for (const p of PIECES) expect(ids.has(p.scale), p.name).toBe(true);
  });

  it('none of them would stack up into mud', () => {
    // More than a few voices at once stops being music and starts being a
    // chord that never ends.
    for (const p of PIECES) {
      expect(worstCaseVoices(p), p.name).toBeLessThanOrEqual(12);
      expect(typicalVoices(p), p.name).toBeLessThanOrEqual(5);
    }
  });

  it('a piece called one of the quietest really is one', () => {
    // The label is checked against the numbers rather than trusted. It would
    // be very easy to mark a piece calm because it felt calm while writing
    // it, and the person looking for something to leave on all afternoon has
    // no way to argue with the list.
    for (const p of CALM) {
      expect(p.pace, `${p.name} pace`).toBeGreaterThanOrEqual(3);
      expect(p.density, `${p.name} density`).toBeLessThanOrEqual(0.42);
      expect(p.hold / p.pace, `${p.name} overlap`).toBeLessThanOrEqual(2.6);
    }
    expect(CALM.length).toBeGreaterThanOrEqual(6);
  });

  it('and every mode the app knows is actually used by something', () => {
    const used = new Set(PIECES.map((p) => p.scale));
    for (const s of SCALES) expect(used.has(s.id), `${s.name} is listed but never played`).toBe(true);
  });

  it('none of them is fast enough to work to a beat', () => {
    // Anything you can tap your foot to stops being background.
    for (const p of PIECES) expect(p.pace, p.name).toBeGreaterThanOrEqual(1.5);
  });

  it('all of them stay in a register that is restful', () => {
    for (const p of PIECES) {
      for (const n of notesBetween(p, 0, 400, 6)) {
        expect(n.freq, p.name).toBeGreaterThan(40);
        expect(n.freq, p.name).toBeLessThan(2000);
      }
    }
  });

  it('every piece actually plays something', () => {
    for (const p of PIECES) {
      expect(notesBetween(p, 0, 120, 1).length, p.name).toBeGreaterThan(5);
    }
  });

  it('the languages the student listens to are all represented', () => {
    const traditions = PIECES.map((p) => scale(p.scale).tradition.toLowerCase()).join(' ');
    for (const where of ['arabic', 'persian', 'turkish', 'kurdish']) {
      expect(traditions, where).toContain(where);
    }
  });

  it('can be looked up by id, and an unknown one is not invented', () => {
    expect(piece('rast')?.name).toBe('Rast at first light');
    expect(piece('nothing-like-this')).toBeUndefined();
  });
});
