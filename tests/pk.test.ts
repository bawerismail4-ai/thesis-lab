// The expected values here are either exact results worked out by hand from
// the model that made the data, or figures computed independently in Python.

import { describe, expect, it } from 'vitest';
import { auc, bioavailability, brainTargeting, fitAllModels, fitModel, nca, terminalSlope, type PkPoint } from '../src/calc/pk';

/** One compartment, intravenous: D = 100, V = 10, k = 0.2 per hour. */
const ivPoints: PkPoint[] = Array.from({ length: 13 }, (_, i) => ({
  time: i,
  concentration: 10 * Math.exp(-0.2 * i),
}));

/** One compartment, first-order absorption: D = 100, V/F = 10, ka = 1.5, k = 0.2. */
const oralTimes = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 10, 12, 16, 24];
const oralPoints: PkPoint[] = oralTimes.map((t) => ({
  time: t,
  concentration: ((100 / 10) * 1.5) / (1.5 - 0.2) * (Math.exp(-0.2 * t) - Math.exp(-1.5 * t)),
}));

describe('the terminal slope', () => {
  it('recovers the elimination rate exactly from clean data', () => {
    const s = terminalSlope(ivPoints)!;
    expect(s.lambdaZ).toBeCloseTo(0.2, 10);
    expect(s.r2).toBeCloseTo(1, 10);
    expect(s.n).toBeGreaterThanOrEqual(3);
  });

  it('never starts before the peak', () => {
    const s = terminalSlope(oralPoints)!;
    expect(s.from).toBeGreaterThan(1.5); // Tmax is 1.55 h
    // a shade under the true 0.2, because a trace of absorption is still
    // present in the points the window uses — exactly what happens in practice
    expect(s.lambdaZ).toBeCloseTo(0.2, 2);
    expect(s.lambdaZ).toBeLessThan(0.2);
  });

  it('refuses a curve with too few points', () => {
    expect(terminalSlope([{ time: 0, concentration: 5 }, { time: 1, concentration: 3 }])).toBeNull();
  });
});

describe('area under the curve', () => {
  it('is exact for a single exponential (log trapezoid)', () => {
    const { auc: a, aumc: m } = auc(ivPoints);
    expect(a).toBeCloseTo(45.46410233552937, 10);
    expect(m).toBeCloseTo(172.88973970399934, 9);
  });

  it('uses the linear rule while the curve is still rising', () => {
    // a straight rise from 0 to 10 over 2 h is an area of 10
    const { auc: a } = auc([
      { time: 0, concentration: 0 },
      { time: 2, concentration: 10 },
    ]);
    expect(a).toBeCloseTo(10, 12);
  });
});

describe('non-compartmental analysis', () => {
  it('matches the exact values of the model that made the data', () => {
    const r = nca(ivPoints, { dose: 100, route: 'iv' })!;
    expect(r.cmax).toBeCloseTo(10, 12);
    expect(r.tmax).toBe(0);
    expect(r.halfLife).toBeCloseTo(Math.LN2 / 0.2, 9); // 3.4657 h
    expect(r.aucLast).toBeCloseTo(45.46410233552937, 9);
    expect(r.aucInf).toBeCloseTo(50, 9); // dose / (k · V)
    expect(r.aumcInf).toBeCloseTo(250, 8);
    expect(r.mrt).toBeCloseTo(5, 9); // 1 / k
    expect(r.clearance).toBeCloseTo(2, 9); // k · V
    expect(r.volumeZ).toBeCloseTo(10, 8);
    expect(r.volumeSs).toBeCloseTo(10, 8);
    expect(r.aucExtrapolatedPercent).toBeCloseTo(9.0718, 3);
  });

  it('handles an absorption profile', () => {
    const r = nca(oralPoints, { dose: 100 })!;
    expect(r.tmax).toBe(1.5); // the sample nearest the true 1.55 h
    expect(r.cmax).toBeCloseTo(7.33176, 4);
    expect(r.aucLast).toBeCloseTo(49.342528322306315, 8);
    expect(r.aucInf).toBeCloseTo(49.8186, 3); // the model's true value is 50
    expect(r.halfLife).toBeCloseTo(3.4657, 1);
    expect(r.volumeSs).toBeNull(); // only meaningful after an intravenous dose
  });

  it('warns when too much of the area is extrapolated', () => {
    const short = ivPoints.slice(0, 4); // stopped at 3 h, half life 3.5 h
    const r = nca(short, { dose: 100, route: 'iv' })!;
    expect(r.aucExtrapolatedPercent).toBeGreaterThan(20);
    expect(r.note).toContain('extrapolated beyond the last point');
  });

  it('says when the curve has not come down yet', () => {
    const rising = [0, 1, 2, 3, 4].map((t) => ({ time: t, concentration: t + 1 }));
    const r = nca(rising, { dose: 10 })!;
    expect(r.note).toContain('has not come down yet');
  });
});

describe('bioavailability', () => {
  it('corrects for the dose', () => {
    const r = bioavailability({ testAuc: 25, testDose: 10, referenceAuc: 50, referenceDose: 10 })!;
    expect(r.percent).toBeCloseTo(50, 12);
    const half = bioavailability({ testAuc: 25, testDose: 5, referenceAuc: 50, referenceDose: 10 })!;
    expect(half.percent).toBeCloseTo(100, 12);
  });
});

describe('nose-to-brain targeting', () => {
  it('computes DTE and DTP the way the papers define them', () => {
    const r = brainTargeting({ brainAucNasal: 1200, plasmaAucNasal: 800, brainAucIv: 400, plasmaAucIv: 1600 })!;
    expect(r.dte).toBeCloseTo(600, 10);
    expect(r.dtp).toBeCloseTo(83.33333333333334, 10);
    expect(r.note).toContain('bypassed the bloodstream');
  });

  it('does not claim an advantage when there is none', () => {
    const r = brainTargeting({ brainAucNasal: 300, plasmaAucNasal: 1000, brainAucIv: 400, plasmaAucIv: 1000 })!;
    expect(r.dte).toBeLessThan(100);
    expect(r.dtp).toBeLessThan(0);
    expect(r.note).toContain('does not show a direct nose-to-brain advantage');
  });
});

describe('fitting compartment models', () => {
  it('recovers the parameters of a one-compartment intravenous curve', () => {
    const f = fitModel(ivPoints, 'iv1', { dose: 100 })!;
    const k = f.parameters.find((p) => p.name === 'k')!.value;
    const v = f.parameters.find((p) => p.name === 'V')!.value;
    expect(k).toBeCloseTo(0.2, 5);
    expect(v).toBeCloseTo(10, 4);
    expect(f.r2).toBeCloseTo(1, 8);
    expect(f.derived.find((d) => d.name === 'Clearance')!.value).toBeCloseTo(2, 4);
  });

  it('recovers absorption and elimination from an oral curve', () => {
    const f = fitModel(oralPoints, 'oral1', { dose: 100 })!;
    const get = (n: string) => f.parameters.find((p) => p.name === n)!.value;
    expect(get('ka')).toBeCloseTo(1.5, 3);
    expect(get('k')).toBeCloseTo(0.2, 4);
    expect(get('V/F')).toBeCloseTo(10, 3);
    expect(f.r2).toBeGreaterThan(0.9999);
    expect(f.derived.find((d) => d.name === 'Predicted Tmax')!.value).toBeCloseTo(1.5499254, 4);
    expect(f.derived.find((d) => d.name === 'Predicted Cmax')!.value).toBeCloseTo(7.334579, 4);
  });

  it('offers both readings of an absorption curve, because the data cannot choose', () => {
    // made with absorption slower than elimination: ka = 0.1, k = 0.9, V/F = 10
    const slow = [0.5, 1, 2, 3, 4, 6, 8, 12, 18, 24, 36, 48].map((t) => ({
      time: t,
      concentration: ((100 / 10) * 0.1) / (0.1 - 0.9) * (Math.exp(-0.9 * t) - Math.exp(-0.1 * t)),
    }));
    const f = fitModel(slow, 'oral1', { dose: 100 })!;
    const get = (n: string) => f.parameters.find((p) => p.name === n)!.value;
    // the fit lands on one of the two equivalent solutions
    const rates = [get('ka'), get('k')].sort((a, b) => a - b);
    expect(rates[0]).toBeCloseTo(0.1, 3);
    expect(rates[1]).toBeCloseTo(0.9, 3);
    expect(f.note).toContain('cannot say which rate is absorption');
    expect(f.note).toContain('flip-flop');
    // the alternative is the mirror of the fitted one, and fits identically
    const alt = f.alternative!;
    expect(alt.ka).toBeCloseTo(get('k'), 10);
    expect(alt.k).toBeCloseTo(get('ka'), 10);
    expect(alt.volume).toBeCloseTo((get('V/F') * get('k')) / get('ka'), 10);
    const check = (ka: number, k: number, v: number, t: number) =>
      ((100 / v) * ka) / (ka - k) * (Math.exp(-k * t) - Math.exp(-ka * t));
    for (const t of [1, 4, 12, 24]) {
      expect(check(alt.ka, alt.k, alt.volume, t)).toBeCloseTo(check(get('ka'), get('k'), get('V/F'), t), 8);
    }
  });

  it('prefers two compartments when the data really has two', () => {
    const two = [0.1, 0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 18, 24].map((t) => ({
      time: t,
      concentration: 8 * Math.exp(-1.2 * t) + 2 * Math.exp(-0.1 * t),
    }));
    const ranked = fitAllModels(two, { dose: 100, route: 'iv' });
    expect(ranked[0].model).toBe('iv2');
    const get = (n: string) => ranked[0].parameters.find((p) => p.name === n)!.value;
    expect(get('A')).toBeCloseTo(8, 2);
    expect(get('α')).toBeCloseTo(1.2, 2);
    expect(get('B')).toBeCloseTo(2, 2);
    expect(get('β')).toBeCloseTo(0.1, 3);
    expect(ranked[0].aic).toBeLessThan(ranked[1].aic);
  });

  it('does not reach for two compartments when one will do', () => {
    // real data has scatter; with perfectly clean numbers the richer model
    // always wins on arithmetic alone, which tells you nothing
    let seed = 7;
    const noise = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return (seed / 2147483648 - 0.5) * 0.08; // ±4 % of the reading
    };
    const measured = ivPoints.slice(1).map((p) => ({ time: p.time, concentration: p.concentration * (1 + noise()) }));
    const ranked = fitAllModels(measured, { dose: 100, route: 'iv' });
    expect(ranked[0].model).toBe('iv1');
    expect(ranked[0].aic).toBeLessThan(ranked[1].aic);
  });

  it('fits a lag time when asked', () => {
    const lagged = [0, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24].map((t) => {
      const x = Math.max(0, t - 0.75);
      return { time: t, concentration: x === 0 ? 0 : ((100 / 10) * 1.5) / 1.3 * (Math.exp(-0.2 * x) - Math.exp(-1.5 * x)) };
    });
    const f = fitModel(lagged, 'oral1', { dose: 100, fitLag: true })!;
    expect(f.parameters.find((p) => p.name === 'lag')!.value).toBeCloseTo(0.75, 2);
  });
});
