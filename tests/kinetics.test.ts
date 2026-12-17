import { describe, expect, it } from 'vitest';
import { bestFit, fitKinetics, peppasMeaning, profileToPoints, type KineticPoint } from '../src/calc/kinetics';
import { linearFit, multipleFit, solveLinearSystem } from '../src/calc/regression';

const times = [0.5, 1, 2, 3, 4, 6, 8];

describe('straight-line fitting', () => {
  it('finds the slope, intercept and R² of a perfect line', () => {
    const f = linearFit([1, 2, 3, 4], [3, 5, 7, 9])!;
    expect(f.slope).toBeCloseTo(2, 10);
    expect(f.intercept).toBeCloseTo(1, 10);
    expect(f.r2).toBeCloseTo(1, 10);
    expect(f.n).toBe(4);
  });

  it('matches a worked example with scatter', () => {
    // x 1..5, y 2,4,5,4,5 → slope 0.6, intercept 2.2, r² = 0.6
    const f = linearFit([1, 2, 3, 4, 5], [2, 4, 5, 4, 5])!;
    expect(f.slope).toBeCloseTo(0.6, 10);
    expect(f.intercept).toBeCloseTo(2.2, 10);
    expect(f.r2).toBeCloseTo(0.6, 10);
  });

  it('ignores unusable points and refuses too little data', () => {
    expect(linearFit([1, NaN, 3], [2, 5, 6])!.n).toBe(2);
    expect(linearFit([1], [2])).toBeNull();
    expect(linearFit([2, 2, 2], [1, 2, 3])).toBeNull(); // a vertical line has no slope
  });
});

describe('release kinetics', () => {
  it('recognises zero-order release', () => {
    const pts: KineticPoint[] = times.map((t) => ({ t, q: 10 * t }));
    const best = bestFit(fitKinetics(pts))!;
    expect(best.id).toBe('zero');
    expect(best.r2).toBeCloseTo(1, 9);
    expect(best.k).toBeCloseTo(10, 6); // K0 = 10 % per hour
  });

  it('recognises Higuchi (square-root of time) release', () => {
    const pts: KineticPoint[] = times.map((t) => ({ t, q: 30 * Math.sqrt(t) }));
    const fits = fitKinetics(pts);
    const best = bestFit(fits)!;
    expect(best.id).toBe('higuchi');
    expect(best.k).toBeCloseTo(30, 6); // KH = 30
    expect(fits.find((f) => f.id === 'zero')!.r2).toBeLessThan(best.r2);
  });

  it('recovers the first-order rate constant', () => {
    // Q = 100(1 − e^(−k t)) with k = 0.25 per hour
    const k = 0.25;
    const pts: KineticPoint[] = times.map((t) => ({ t, q: 100 * (1 - Math.exp(-k * t)) }));
    const first = fitKinetics(pts).find((f) => f.id === 'first')!;
    expect(first.r2).toBeCloseTo(1, 9);
    expect(first.k).toBeCloseTo(0.25, 6);
  });

  it('recovers the Korsmeyer-Peppas exponent and constant', () => {
    // Q = 20·t^0.5 → n = 0.5, K = 20
    const pts: KineticPoint[] = [0.5, 1, 2, 3, 4].map((t) => ({ t, q: 20 * t ** 0.5 }));
    const kp = fitKinetics(pts).find((f) => f.id === 'peppas')!;
    expect(kp.exponent).toBeCloseTo(0.5, 6);
    expect(kp.k).toBeCloseTo(20, 4);
    expect(kp.note).toContain('Anomalous');
  });

  it('fits Korsmeyer-Peppas only to the early part of the curve', () => {
    const pts: KineticPoint[] = times.map((t, i) => ({ t, q: [10, 25, 45, 58, 70, 85, 95][i] }));
    const kp = fitKinetics(pts).find((f) => f.id === 'peppas')!;
    expect(kp.n).toBe(4); // only the points up to 60 %
    const wider = fitKinetics(pts, { peppasLimit: 100 }).find((f) => f.id === 'peppas')!;
    expect(wider.n).toBe(7);
  });

  it('reads the release exponent the usual way', () => {
    expect(peppasMeaning(0.4)).toContain('Fickian diffusion');
    expect(peppasMeaning(0.6)).toContain('Anomalous');
    expect(peppasMeaning(0.89)).toContain('Case II');
    expect(peppasMeaning(1.2)).toContain('Super case II');
  });

  it('sorts the models with the best fit first and keeps every model', () => {
    const pts: KineticPoint[] = times.map((t) => ({ t, q: 28 * Math.sqrt(t) }));
    const fits = fitKinetics(pts);
    expect(fits.map((f) => f.id)).toContain('hixson');
    expect(fits.length).toBe(5);
    for (let i = 1; i < fits.length; i++) expect(fits[i - 1].r2).toBeGreaterThanOrEqual(fits[i].r2);
  });

  it('reads a measurement table (profile) straight from the app', () => {
    const pts = profileToPoints([
      { t: 1, v: [20, 22] },
      { t: 2, v: [30, 32] },
      { t: null, v: [99] },
    ]);
    expect(pts).toEqual([
      { t: 1, q: 21 },
      { t: 2, q: 31 },
    ]);
  });
});

describe('several factors at once (for response surfaces)', () => {
  it('solves a set of equations', () => {
    expect(solveLinearSystem([[2, 1], [1, 3]], [5, 10])!.map((x) => Math.round(x * 1e6) / 1e6)).toEqual([1, 3]);
    expect(solveLinearSystem([[1, 1], [2, 2]], [1, 2])).toBeNull();
  });

  it('recovers coefficients it was given', () => {
    // y = 5 + 2·x1 − 3·x2 + 4·x1x2
    const rows = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, 0],
      [1, 0],
      [0, -1],
    ];
    const X = rows.map(([a, b]) => [1, a, b, a * b]);
    const y = rows.map(([a, b]) => 5 + 2 * a - 3 * b + 4 * a * b);
    const fit = multipleFit(X, y)!;
    expect(fit.coefficients.map((c) => Math.round(c * 1e6) / 1e6)).toEqual([5, 2, -3, 4]);
    expect(fit.r2).toBeCloseTo(1, 9);
    expect(fit.rmse).toBeCloseTo(0, 9);
  });

  it('reports how well it fits when the data are noisy', () => {
    const X = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]];
    const y = [1, 3, 2, 5, 4];
    const fit = multipleFit(X, y)!;
    expect(fit.r2).toBeCloseTo(0.64, 6); // Sxy² / (Sxx·Syy) = 64 / 100
    expect(fit.adjR2).toBeLessThan(fit.r2);
    expect(fit.residuals.reduce((s, r) => s + r, 0)).toBeCloseTo(0, 9);
  });

  it('refuses when there are fewer runs than terms', () => {
    expect(multipleFit([[1, 1], [1, 2]], [1, 2])).toBeNull();
  });
});
