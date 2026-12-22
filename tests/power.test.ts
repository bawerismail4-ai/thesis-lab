import { describe, expect, it } from 'vitest';
import {
  anovaPower,
  anovaSize,
  detectableDifference,
  noncentralTCdf,
  pairedPower,
  pairedSize,
  proportionSize,
  twoSamplePower,
  twoSampleSize,
} from '../src/calc/power';
import { tCdf, tCritical } from '../src/calc/distributions';

describe('the noncentral t', () => {
  it('reduces to the ordinary t when the non-centrality is zero', () => {
    for (const [t, df] of [
      [0, 10],
      [1.5, 10],
      [-1.5, 10],
      [2.228, 10],
      [3, 25],
      [-0.7, 4],
    ] as [number, number][]) {
      expect(noncentralTCdf(t, df, 0)).toBeCloseTo(tCdf(t, df), 8);
    }
  });

  it('puts half its mass each side of the non-centrality, near enough', () => {
    // A noncentral t with large df behaves like a normal centred on delta.
    expect(noncentralTCdf(3, 2000, 3)).toBeCloseTo(0.5, 2);
    expect(noncentralTCdf(0, 2000, 3)).toBeCloseTo(0.00135, 3);
  });

  it('obeys the reflection identity', () => {
    for (const [t, df, d] of [
      [1.2, 9, 2.5],
      [0.4, 15, 1.1],
      [2.0, 30, 3.3],
    ] as [number, number, number][]) {
      expect(noncentralTCdf(-t, df, -d)).toBeCloseTo(1 - noncentralTCdf(t, df, d), 10);
    }
  });

  it('rises with t and falls as the non-centrality grows', () => {
    expect(noncentralTCdf(2, 20, 1)).toBeGreaterThan(noncentralTCdf(1, 20, 1));
    expect(noncentralTCdf(2, 20, 3)).toBeLessThan(noncentralTCdf(2, 20, 1));
  });
});

describe('two independent groups', () => {
  it('gives the textbook answer for a one-standard-deviation difference', () => {
    // d = 1.0, alpha 0.05 two-sided, power 0.80: the standard answer is 17 per
    // group. (The normal approximation alone gives 16, which is the error this
    // module exists to avoid.)
    const r = twoSampleSize({ difference: 1, sd: 1 })!;
    expect(r.n).toBe(17);
    expect(r.achieved).toBeGreaterThanOrEqual(0.8);
    expect(twoSamplePower({ difference: 1, sd: 1, n: 16 })).toBeLessThan(0.8);
  });

  it('gives the textbook answer for a half-standard-deviation difference', () => {
    // d = 0.5: 64 per group is the standard answer.
    const r = twoSampleSize({ difference: 0.5, sd: 1 })!;
    expect(r.n).toBe(64);
  });

  it('gives the textbook answer for a large effect', () => {
    // d = 0.8: 26 per group.
    expect(twoSampleSize({ difference: 0.8, sd: 1 })!.n).toBe(26);
  });

  it('matches a power computed straight from the noncentral t', () => {
    const n = 20;
    const d = 0.9;
    const delta = d / Math.sqrt(2 / n);
    const crit = tCritical(0.95, 2 * n - 2);
    const byHand = 1 - noncentralTCdf(crit, 2 * n - 2, delta) + noncentralTCdf(-crit, 2 * n - 2, delta);
    expect(twoSamplePower({ difference: d, sd: 1, n })).toBeCloseTo(byHand, 12);
  });

  it('needs fewer when the test is one-sided, and more when the power is higher', () => {
    const two = twoSampleSize({ difference: 1, sd: 1 })!.n;
    const one = twoSampleSize({ difference: 1, sd: 1, tail: 'one' })!.n;
    const ninety = twoSampleSize({ difference: 1, sd: 1, power: 0.9 })!.n;
    expect(one).toBeLessThan(two);
    expect(ninety).toBeGreaterThan(two);
  });

  it('scales with the square of the scatter', () => {
    const a = twoSampleSize({ difference: 1, sd: 1 })!.n;
    const b = twoSampleSize({ difference: 2, sd: 2 })!.n;
    expect(b).toBe(a); // the same ratio is the same study
  });

  it('warns when the difference wanted is tiny beside the scatter', () => {
    const r = twoSampleSize({ difference: 0.1, sd: 1 })!;
    expect(r.notes.join(' ')).toMatch(/times the scatter/);
    expect(r.n).toBeGreaterThan(1000);
  });

  it('always reminds you that losses are not included', () => {
    expect(twoSampleSize({ difference: 1, sd: 1 })!.notes.join(' ')).toMatch(/before any allowance for losses/);
  });

  it('refuses nonsense rather than returning a number', () => {
    expect(twoSampleSize({ difference: 0, sd: 1 })).toBeNull();
    expect(twoSampleSize({ difference: 1, sd: 0 })).toBeNull();
    expect(twoSampleSize({ difference: 1, sd: 1, power: 1 })).toBeNull();
  });
});

describe('a paired design', () => {
  it('needs fewer pairs than a two-group study of the same difference', () => {
    // Pairing removes the between-subject variation, so for the same SD the
    // paired study is smaller.
    const paired = pairedSize({ difference: 1, sd: 1 })!.n;
    const unpaired = twoSampleSize({ difference: 1, sd: 1 })!.n;
    expect(paired).toBeLessThan(unpaired);
    // The textbook answer for d = 1.0 paired is 10 pairs.
    expect(paired).toBe(10);
  });

  it('says loudly that the scatter is that of the differences', () => {
    const r = pairedSize({ difference: 1, sd: 1 })!;
    expect(r.line).toContain('OF THE DIFFERENCES');
    expect(r.notes.join(' ')).toMatch(/commonest mistake/);
  });

  it('matches a power computed straight from the noncentral t', () => {
    const n = 12;
    const delta = 0.8 * Math.sqrt(n);
    const crit = tCritical(0.95, n - 1);
    const byHand = 1 - noncentralTCdf(crit, n - 1, delta) + noncentralTCdf(-crit, n - 1, delta);
    expect(pairedPower({ difference: 0.8, sd: 1, n })).toBeCloseTo(byHand, 12);
  });
});

describe('what a fixed study could have seen', () => {
  it('answers the committee-allows-twelve question', () => {
    const d = detectableDifference(12, 1)!;
    // Round-trip: that difference with n = 12 should sit right at 80 % power.
    expect(twoSamplePower({ difference: d.difference, sd: 1, n: 12 })).toBeCloseTo(0.8, 3);
    expect(d.asSd).toBeGreaterThan(1);
    expect(d.asSd).toBeLessThan(1.5);
  });

  it('tells you to report it beside a non-significant result', () => {
    expect(detectableDifference(12, 1)!.line).toMatch(/no significant difference/);
  });

  it('shrinks as the study grows', () => {
    expect(detectableDifference(50, 1)!.difference).toBeLessThan(detectableDifference(10, 1)!.difference);
  });

  it('works for a paired study too, and gives a smaller number', () => {
    const paired = detectableDifference(12, 1, { paired: true })!;
    const not = detectableDifference(12, 1)!;
    expect(paired.difference).toBeLessThan(not.difference);
    expect(pairedPower({ difference: paired.difference, sd: 1, n: 12 })).toBeCloseTo(0.8, 3);
  });
});

describe('more than two groups', () => {
  it('rises with the spread of the means and with n', () => {
    expect(anovaPower([0, 1, 2], 1, 10)).toBeGreaterThan(anovaPower([0, 0.5, 1], 1, 10));
    expect(anovaPower([0, 1, 2], 1, 20)).toBeGreaterThan(anovaPower([0, 1, 2], 1, 10));
  });

  it('reduces to roughly the two-sample answer when there are two groups', () => {
    // A two-sided t test and a one-way ANOVA on two groups are the same test.
    const anova = anovaSize([0, 1], 1)!.n;
    const t = twoSampleSize({ difference: 1, sd: 1 })!.n;
    expect(Math.abs(anova - t)).toBeLessThanOrEqual(1);
  });

  it('finds a size for a realistic three-arm study', () => {
    const r = anovaSize([100, 108, 115], 8)!;
    expect(r.n).toBeGreaterThan(3);
    expect(r.achieved).toBeGreaterThanOrEqual(0.8);
    expect(anovaPower([100, 108, 115], 8, r.n - 1)).toBeLessThan(0.8);
  });

  it('says that finding some difference is not the same as telling two apart', () => {
    expect(anovaSize([0, 1, 2], 1)!.notes.join(' ')).toMatch(/power to tell two particular groups apart afterwards is lower/);
  });
});

describe('proportions', () => {
  it('sizes a change in a rate', () => {
    // 50 % to 80 %, 80 % power, two-sided: about 39 per group.
    const r = proportionSize(0.5, 0.8)!;
    expect(r.n).toBeGreaterThanOrEqual(36);
    expect(r.n).toBeLessThanOrEqual(42);
  });

  it('needs more for a smaller change', () => {
    expect(proportionSize(0.5, 0.6)!.n).toBeGreaterThan(proportionSize(0.5, 0.8)!.n);
  });

  it('warns when the normal approximation is being pushed', () => {
    const r = proportionSize(0.01, 0.02)!;
    expect(r.notes.join(' ')).toMatch(/normal approximation|indicative only/);
  });

  it('refuses when there is no difference to find', () => {
    expect(proportionSize(0.5, 0.5)).toBeNull();
  });
});
