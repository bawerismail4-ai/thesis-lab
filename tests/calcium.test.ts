import { describe, expect, it } from 'vitest';
import {
  BRIDGING_RATIO,
  CARBOXYLATES_PER_REPEAT,
  DEFAULT_REPEAT_MW,
  budget,
  readBudget,
  usable,
  workings,
} from '../src/calc/calcium';

const base = { gellanPc: 0.5, fluidCalcium: 2.2, solParts: 1, fluidParts: 4 };

describe('the arithmetic', () => {
  it('dilutes the gellan by the sol fraction of the mixture', () => {
    // 1 part sol in 5 parts total = one fifth.
    const b = budget(base);
    expect(b.solFraction).toBeCloseTo(0.2, 6);
    expect(b.gellanAfter).toBeCloseTo(0.1, 6);
  });

  it('turns % w/v into carboxylate molarity through the repeat unit', () => {
    // 0.1 % w/v = 1 g/L; 1 / 648 mol/L = 1.543 mM.
    const b = budget(base);
    expect(b.carboxylate).toBeCloseTo((1 / DEFAULT_REPEAT_MW) * 1000, 4);
  });

  it('asks for half a calcium per carboxylate, because one ion bridges two', () => {
    const b = budget(base);
    expect(b.demand).toBeCloseTo(b.carboxylate * BRIDGING_RATIO, 8);
    expect(BRIDGING_RATIO).toBe(0.5);
    expect(CARBOXYLATES_PER_REPEAT).toBe(1);
  });

  it('supplies calcium in proportion to how much of the mixture is fluid', () => {
    // 4 parts of 5 = 0.8 of 2.2 mM.
    expect(budget(base).supply).toBeCloseTo(2.2 * 0.8, 6);
  });

  it('scales exactly with the ratio of supply to demand', () => {
    const b = budget(base);
    expect(b.ratio).toBeCloseTo(b.supply / b.demand, 8);
  });

  it('gives a nose-like 1:1 mixture far less calcium than a beaker-like 1:9', () => {
    // The whole reason the budget exists: a result obtained at a generous
    // dilution does not carry over to the ratio a nose actually gives.
    const beaker = budget({ ...base, solParts: 1, fluidParts: 9 });
    const nose = budget({ ...base, solParts: 1, fluidParts: 1 });
    expect(nose.supply).toBeLessThan(beaker.supply);
    expect(nose.ratio).toBeLessThan(beaker.ratio);
  });

  it('takes a different repeat mass and says which one it used', () => {
    const b = budget({ ...base, repeatMw: 604 });
    expect(b.repeatMw).toBe(604);
    expect(b.carboxylate).toBeGreaterThan(budget(base).carboxylate);
  });

  it('falls back to the default repeat mass rather than dividing by nothing', () => {
    expect(budget({ ...base, repeatMw: 0 }).repeatMw).toBe(DEFAULT_REPEAT_MW);
    expect(budget({ ...base, repeatMw: -5 }).repeatMw).toBe(DEFAULT_REPEAT_MW);
  });

  it('compares against a measured critical concentration only when there is one', () => {
    expect(budget(base).measuredRatio).toBeNull();
    expect(budget({ ...base, measuredCic: null }).measuredRatio).toBeNull();
    const b = budget({ ...base, measuredCic: 1.0 });
    expect(b.measuredRatio).toBeCloseTo(b.supply / 1.0, 6);
  });
});

describe('refusing to calculate on nothing', () => {
  it('needs all four of the real inputs', () => {
    expect(usable(base)).toBe(true);
    expect(usable({ ...base, gellanPc: 0 })).toBe(false);
    expect(usable({ ...base, fluidCalcium: 0 })).toBe(false);
    expect(usable({ ...base, solParts: 0 })).toBe(false);
    expect(usable({ ...base, fluidParts: 0 })).toBe(false);
    expect(usable({})).toBe(false);
  });

  it('rejects values that are not finite numbers', () => {
    expect(usable({ ...base, gellanPc: Number.NaN })).toBe(false);
    expect(usable({ ...base, gellanPc: Number.POSITIVE_INFINITY })).toBe(false);
  });
});

describe('what it says, and what it refuses to say', () => {
  it('calls a wide shortfall short', () => {
    const v = readBudget(budget({ ...base, gellanPc: 5, fluidCalcium: 0.5 }));
    expect(v.reading).toBe('short');
  });

  it('calls a near-miss marginal rather than deciding it', () => {
    // Tune the gellan so supply/demand lands just above 1.
    const b = budget({ ...base, gellanPc: 1.13 });
    expect(b.ratio).toBeGreaterThan(0.7);
    expect(b.ratio).toBeLessThan(1.3);
    expect(readBudget(b).reading).toBe('marginal');
  });

  it('calls a comfortable margin covered', () => {
    expect(readBudget(budget({ ...base, gellanPc: 0.2 })).reading).toBe('covered');
  });

  it('never claims a gel will form, even when the arithmetic is comfortable', () => {
    const v = readBudget(budget({ ...base, gellanPc: 0.1 }));
    expect(v.reading).toBe('covered');
    expect(v.then).toMatch(/does not prove/i);
    expect((v.says + v.then).toLowerCase()).not.toMatch(/will gel|it gels\b/);
  });

  it('reports a disagreement between theory and measurement instead of picking one', () => {
    // Stoichiometry satisfied, but the measured threshold is above supply.
    const b = budget({ ...base, gellanPc: 0.2, measuredCic: 99 });
    expect(b.ratio).toBeGreaterThan(1);
    expect(b.measuredRatio!).toBeLessThan(1);
    const v = readBudget(b);
    expect(v.reading).toBe('disagrees');
    expect(v.then).toMatch(/trust the measurement/i);
  });

  it('and the other way round, still trusting the bench', () => {
    const b = budget({ ...base, gellanPc: 5, fluidCalcium: 2.2, measuredCic: 0.01 });
    expect(b.ratio).toBeLessThan(1);
    expect(b.measuredRatio!).toBeGreaterThan(1);
    const v = readBudget(b);
    expect(v.reading).toBe('disagrees');
    expect(v.then).toMatch(/trust the measurement/i);
  });

  it('tells you what to do, not only what is wrong', () => {
    for (const g of [0.1, 1.13, 5]) {
      const v = readBudget(budget({ ...base, gellanPc: g }));
      expect(v.then.length).toBeGreaterThan(40);
    }
  });
});

describe('the workings', () => {
  it('writes out every step, with the assumptions named', () => {
    const lines = workings(base, budget(base));
    expect(lines.join(' ')).toContain('648');
    expect(lines.join(' ')).toContain('1:4');
    expect(lines.some((l) => l.includes('Supply'))).toBe(true);
    expect(lines).toHaveLength(7);
  });
});
