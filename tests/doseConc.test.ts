import { describe, expect, it } from 'vitest';
import {
  HOLD_LIMITS,
  MW_BASE,
  MW_SALT,
  SALT_FACTOR,
  USP_BANDS,
  asBase,
  asSalt,
  bandRange,
  doseNeed,
  feasibility,
  flaskSolid,
  judgeHold,
  uspBand,
} from '../src/calc/doseConc';

describe('the salt and the base', () => {
  it('matches the factor the FDA label states outright', () => {
    // "8.4 mg of sumatriptan succinate equivalent to 6 mg of sumatriptan"
    expect(SALT_FACTOR).toBeCloseTo(8.4 / 6, 3);
    // and "5.6 mg ... equivalent to 4 mg"
    expect(SALT_FACTOR).toBeCloseTo(5.6 / 4, 3);
    expect(SALT_FACTOR).toBeCloseTo(1.4, 3);
    expect(MW_SALT / MW_BASE).toBeCloseTo(SALT_FACTOR, 10);
  });

  it('turns a 20 mg dose of base into 28 mg of salt to weigh', () => {
    expect(asSalt(20, 'base')).toBeCloseTo(28.0, 1);
    expect(asBase(28, 'salt')).toBeCloseTo(20.0, 1);
  });

  it('leaves a quantity alone when it is already in the basis asked for', () => {
    expect(asSalt(28, 'salt')).toBe(28);
    expect(asBase(20, 'base')).toBe(20);
  });

  it('round-trips, so the two conversions cannot drift apart', () => {
    for (const mg of [1, 6, 20, 28, 100]) {
      expect(asBase(asSalt(mg, 'base'), 'salt')).toBeCloseTo(mg, 10);
    }
  });

  it('names the 29 % error that weighing the wrong one causes', () => {
    // Weighing 20 mg of salt when 20 mg of base was meant.
    const intended = 20;
    const actual = asBase(20, 'salt');
    expect(actual).toBeCloseTo(14.29, 2);
    expect((1 - actual / intended) * 100).toBeCloseTo(28.6, 1);
  });
});

describe('the USP descriptive scale', () => {
  it('runs from very soluble to practically insoluble without a gap', () => {
    expect(USP_BANDS[0].term).toBe('Very soluble');
    expect(USP_BANDS[USP_BANDS.length - 1].term).toBe('Practically insoluble');
    for (let i = 1; i < USP_BANDS.length; i++) {
      expect(USP_BANDS[i].fromParts, `band ${i} starts where the last ended`).toBe(USP_BANDS[i - 1].toParts);
    }
  });

  it('places the salt and the base in the bands their labels describe', () => {
    // About 101 mg/mL is roughly 10 parts of water: freely soluble / soluble boundary.
    expect(uspBand(200)!.term).toBe('Freely soluble');
    expect(uspBand(101)!.term).toBe('Freely soluble');
    // The free base, said to be very slightly soluble: 0.1 to 1 mg/mL.
    expect(uspBand(0.5)!.term).toBe('Very slightly soluble');
    expect(uspBand(0.05)!.term).toBe('Practically insoluble');
  });

  it('turns a band back into mg/mL, so a word can be compared with a number', () => {
    const freely = bandRange(USP_BANDS[1]);
    expect(freely.low).toBeCloseTo(100, 6);
    expect(freely.high).toBeCloseTo(1000, 6);
    const vss = bandRange(USP_BANDS[5]);
    expect(vss.low).toBeCloseTo(0.1, 6);
    expect(vss.high).toBeCloseTo(1, 6);
  });

  it('leaves the two ends of the scale open in the right directions', () => {
    // Fewer parts of solvent means MORE soluble, so "very soluble" is an
    // upper band with no ceiling, and "practically insoluble" a lower band
    // with no floor. Getting these the wrong way round puts "under 1000
    // mg/mL" beside the most soluble term on the scale.
    const very = bandRange(USP_BANDS[0]);
    expect(very.low).toBeCloseTo(1000, 6);
    expect(very.high).toBe(Infinity);
    const insol = bandRange(USP_BANDS[USP_BANDS.length - 1]);
    expect(insol.low).toBe(0);
    expect(insol.high).toBeCloseTo(0.1, 6);
    // And every band is ordered high-to-low as the scale descends.
    const lows = USP_BANDS.map((b) => bandRange(b).low);
    expect([...lows].sort((a, b) => b - a)).toEqual(lows);
  });

  it('refuses nonsense rather than inventing a band', () => {
    expect(uspBand(0)).toBeNull();
    expect(uspBand(-5)).toBeNull();
    expect(uspBand(Number.NaN)).toBeNull();
  });
});

describe('what the dose needs', () => {
  it('reproduces the marketed spray in both bases', () => {
    const n = doseNeed(20, 'base', 0.1, 1)!;
    expect(n.volume).toBeCloseTo(0.1, 10);
    expect(n.needBase).toBeCloseTo(200, 6);
    // The finding the whole chapter turns on: as the succinate, 280 mg/mL.
    expect(n.needSalt).toBeCloseTo(280, 0);
    expect(n.doseSalt).toBeCloseTo(28, 1);
  });

  it('halves the concentration when the dose is split over two actuations', () => {
    const one = doseNeed(20, 'base', 0.1, 1)!;
    const two = doseNeed(20, 'base', 0.1, 2)!;
    expect(two.needSalt).toBeCloseTo(one.needSalt / 2, 6);
    expect(two.doseSalt).toBeCloseTo(one.doseSalt, 6);
  });

  it('refuses a dose or a volume that cannot be real', () => {
    expect(doseNeed(0, 'base', 0.1)).toBeNull();
    expect(doseNeed(20, 'base', 0)).toBeNull();
    expect(doseNeed(20, 'base', 0.1, 0)).toBeNull();
  });
});

describe('whether it can dissolve at all', () => {
  it('calls the marketed dose unreachable with the succinate at its published solubility', () => {
    // 280 mg/mL needed; about 101 mg/mL reported at 20 degrees.
    const n = doseNeed(20, 'base', 0.1)!;
    const f = feasibility(n, 101)!;
    expect(f.headroom).toBe('over');
    expect(f.ratio).toBeLessThan(1);
    expect(f.verdict).toMatch(/will not go into this volume/i);
    // And it says what the volume CAN carry, which is the useful part.
    expect(f.maxDoseBase).toBeCloseTo(7.2, 1);
  });

  it('warns when it dissolves but sits near saturation', () => {
    const n = doseNeed(5, 'base', 0.1)!; // 70 mg/mL as salt
    const f = feasibility(n, 90)!;
    expect(f.headroom).toBe('tight');
    expect(f.verdict).toMatch(/crystals if it gets cold/i);
  });

  it('passes a dose with real room below saturation', () => {
    const n = doseNeed(2, 'base', 0.1)!; // 28 mg/mL as salt
    const f = feasibility(n, 101)!;
    expect(f.headroom).toBe('comfortable');
    expect(f.ratio).toBeGreaterThan(1.5);
  });

  it('treats the cold figure as the one that decides it', () => {
    // 54 mg/mL at 4 degrees against 101 at 20: a dose can pass warm and fail cold.
    const n = doseNeed(4, 'base', 0.1)!; // 56 mg/mL as salt
    expect(feasibility(n, 101)!.headroom).not.toBe('over');
    expect(feasibility(n, 54)!.headroom).toBe('over');
  });

  it('refuses a solubility that is not a measurement', () => {
    const n = doseNeed(20, 'base', 0.1)!;
    expect(feasibility(n, 0)).toBeNull();
    expect(feasibility(n, -1)).toBeNull();
  });
});

describe('charging a saturation flask', () => {
  it('asks for more solid than will dissolve', () => {
    const w = flaskSolid(100, 20, 20)!;
    expect(w).toBeCloseTo(2400, 6);
    expect(w).toBeGreaterThan(100 * 20);
  });
  it('refuses a flask with no volume or no expectation', () => {
    expect(flaskSolid(0, 20)).toBeNull();
    expect(flaskSolid(100, 0)).toBeNull();
  });
});

describe('judging the three-day hold', () => {
  const clean = [
    { hours: 0, clear: true, ph: 5.5, assayPct: 100, colour: 'colourless' },
    { hours: 24, clear: true, ph: 5.6, assayPct: 99.2, colour: 'colourless' },
    { hours: 72, clear: true, ph: 5.7, assayPct: 98.4, colour: 'colourless' },
  ];

  it('passes a solution that stayed clear, in pH and in assay', () => {
    const v = judgeHold(clean)!;
    expect(v.pass).toBe(true);
    expect(v.fails).toEqual([]);
    expect(v.phDrift).toBeCloseTo(0.2, 6);
    expect(v.lowestAssay).toBeCloseTo(98.4, 6);
  });

  it('fails any visible precipitate outright, with no tolerance', () => {
    const v = judgeHold([...clean.slice(0, 2), { ...clean[2], clear: false }])!;
    expect(v.pass).toBe(false);
    expect(v.fails).toContain('precipitate');
    expect(v.notes.join(' ')).toMatch(/block its own actuator/i);
  });

  it('fails a pH move past half a unit, and says half a unit rather than 10 %', () => {
    const v = judgeHold([clean[0], { hours: 72, clear: true, ph: 6.2 }])!;
    expect(v.fails).toContain('ph');
    expect(v.phDrift).toBeCloseTo(0.7, 6);
    expect(HOLD_LIMITS.phDrift).toBe(0.5);
    // 10 % of pH 5.5 is 0.55 units, which is why a percentage here misleads.
    expect(5.5 * 0.1).toBeCloseTo(0.55, 2);
  });

  it('lets a pH move of exactly half a unit through', () => {
    const v = judgeHold([clean[0], { hours: 72, clear: true, ph: 6.0 }])!;
    expect(v.fails).not.toContain('ph');
  });

  it('fails assay below 95 % of time zero', () => {
    const v = judgeHold([clean[0], { hours: 72, clear: true, assayPct: 93 }])!;
    expect(v.fails).toContain('assay');
    expect(v.notes.join(' ')).toMatch(/should not cost 5 %/i);
  });

  it('treats a new colour as something to investigate, not a pass', () => {
    const v = judgeHold([clean[0], { hours: 72, clear: true, colour: 'pale yellow' }])!;
    expect(v.fails).toContain('colour');
    expect(v.notes.join(' ')).toMatch(/not coloured by accident/i);
  });

  it('does not call a fresh reading alone a result', () => {
    const v = judgeHold([clean[0]])!;
    expect(v.notes.join(' ')).toMatch(/nothing has been shown/i);
  });

  it('reads the time points in order however they were entered', () => {
    const shuffled = [clean[2], clean[0], clean[1]];
    const v = judgeHold(shuffled)!;
    // Drift is measured from time zero, not from whichever row came first.
    expect(v.phDrift).toBeCloseTo(0.2, 6);
    expect(v.pass).toBe(true);
  });

  it('returns nothing when there is nothing to judge', () => {
    expect(judgeHold([])).toBeNull();
  });
});
