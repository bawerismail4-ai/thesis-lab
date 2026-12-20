// Each check here is a round trip against a model whose answer is known in
// closed form: build data from a model, run the method, and see whether the
// model comes back.

import { describe, expect, it } from 'vitest';
import { fitModel, nca, type PkPoint } from '../src/calc/pk';
import {
  convolve,
  deconvolve,
  levelA,
  looRiegelman,
  predictionError,
  releaseToInputRate,
  unitResponseFrom,
  unitResponseOf,
  wagnerNelson,
} from '../src/calc/ivivc';

const D = 100;
const V = 10;
const k = 0.2;
const ka = 0.8;

/** The Bateman curve this dose, volume and pair of rates must give. */
const bateman = (t: number) => ((D / V) * ka) / (ka - k) * (Math.exp(-k * t) - Math.exp(-ka * t));
const times = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24];
const oral: PkPoint[] = times.map((t) => ({ time: t, concentration: bateman(t) }));
const uir = unitResponseOf([{ coefficient: 1 / V, rate: k }], 'one compartment, V = 10');

describe('convolution', () => {
  it('rebuilds the Bateman curve from a first-order input', () => {
    // feeding the drug in at D·ka·e^(−ka·t) must give the oral curve back
    // the rate over each interval is the amount that enters in it, divided by
    // its length — the same way a measured release profile is read
    const fine = Array.from({ length: 2401 }, (_, i) => i * 0.01);
    const input = fine.map((t, i) => {
      const next = fine[i + 1];
      if (next === undefined) return { time: t, rate: 0 };
      return { time: t, rate: (D * (Math.exp(-ka * t) - Math.exp(-ka * next))) / (next - t) };
    });
    const predicted = convolve(uir, input, times);
    for (let i = 1; i < times.length; i++) {
      // within a thousandth of a percent of the curve worked out on paper
      const relative = Math.abs(predicted[i].concentration - oral[i].concentration) / oral[i].concentration;
      expect(relative).toBeLessThan(1e-5);
    }
  });

  it('gives a flat level while a constant infusion runs', () => {
    // a steady rate R into a one-compartment body approaches R / (k·V)
    const input = [
      { time: 0, rate: 10 },
      { time: 100, rate: 0 },
    ];
    const out = convolve(uir, input, [50]);
    // after 50 h it is within e^(−k·50) of the plateau, not quite at it
    expect(out[0].concentration).toBeCloseTo((10 / (k * V)) * (1 - Math.exp(-k * 50)), 10);
    expect(out[0].concentration).toBeCloseTo(5, 3);
  });
});

describe('deconvolution', () => {
  it('recovers the input rate that made the curve', () => {
    const rows = deconvolve(uir, oral)!;
    // the true fraction absorbed by time t is 1 − e^(−ka·t)
    for (const row of rows.filter((r) => r.time >= 1 && r.time <= 12)) {
      expect(row.percent).toBeCloseTo((1 - Math.exp(-ka * row.time)) * 100, 0);
    }
    expect(rows[rows.length - 1].percent).toBeCloseTo(100, 6);
  });

  it('builds the unit response from an intravenous fit', () => {
    const ivPoints = times.slice(1).map((t) => ({ time: t, concentration: (D / V) * Math.exp(-k * t) }));
    const fit = fitModel(ivPoints, 'iv1', { dose: D })!;
    const response = unitResponseFrom(fit, D)!;
    expect(response.terms).toHaveLength(1);
    expect(response.terms[0].rate).toBeCloseTo(k, 5);
    expect(response.terms[0].coefficient).toBeCloseTo(1 / V, 5);
  });

  it('refuses a curve with one point', () => {
    expect(deconvolve(uir, [{ time: 0, concentration: 0 }])).toBeNull();
  });
});

describe('Wagner-Nelson', () => {
  it('returns the true fraction absorbed for a one-compartment drug', () => {
    const rows = wagnerNelson(oral, k)!;
    for (const row of rows.filter((r) => r.time > 0 && r.time <= 12)) {
      expect(row.percent).toBeCloseTo((1 - Math.exp(-ka * row.time)) * 100, 0);
    }
  });

  it('works out the rate constant itself when none is given', () => {
    const rows = wagnerNelson(oral)!;
    expect(rows[rows.length - 1].percent).toBeGreaterThan(95);
  });
});

describe('Loo-Riegelman', () => {
  it('returns the true fraction absorbed for a two-compartment drug', () => {
    // micro constants k10 = 0.3, k12 = 0.5, k21 = 0.25, V1 = 5, ka = 0.7
    const k10 = 0.3;
    const k12 = 0.5;
    const k21 = 0.25;
    const V1 = 5;
    const kaTwo = 0.7;
    const alpha = 0.5 * (k10 + k12 + k21 + Math.sqrt((k10 + k12 + k21) ** 2 - 4 * k21 * k10));
    const beta = (k21 * k10) / alpha;
    // the usual three-exponential solution for first-order input
    const c = (t: number) => {
      const A = ((D / V1) * kaTwo * (k21 - alpha)) / ((ka0(alpha)) * (beta - alpha));
      const B = ((D / V1) * kaTwo * (k21 - beta)) / ((ka0(beta)) * (alpha - beta));
      const C = ((D / V1) * kaTwo * (k21 - kaTwo)) / ((alpha - kaTwo) * (beta - kaTwo));
      return A * Math.exp(-alpha * t) + B * Math.exp(-beta * t) + C * Math.exp(-kaTwo * t);
    };
    function ka0(root: number) {
      return kaTwo - root;
    }
    const pts = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 30].map((t) => ({
      time: t,
      concentration: c(t),
    }));
    const rows = looRiegelman(pts, { k10, k12, k21 })!;
    for (const row of rows.filter((r) => r.time >= 1 && r.time <= 12)) {
      expect(row.percent).toBeCloseTo((1 - Math.exp(-kaTwo * row.time)) * 100, -0.4);
    }
  });

  it('refuses rates that make no sense', () => {
    expect(looRiegelman(oral, { k10: 0, k12: 0.5, k21: 0.25 })).toBeNull();
  });
});

describe('the Level A correlation', () => {
  // the beaker sampled at the same times as the blood, so no interpolation
  // error creeps into the comparison
  const released = times.map((t) => ({ time: t, percent: (1 - Math.exp(-0.8 * t)) * 100 }));

  it('finds a slope of one when the beaker mirrors the body', () => {
    const absorbed = wagnerNelson(oral, k)!.map((r) => ({ time: r.time, percent: r.percent }));
    const r = levelA(released, absorbed)!;
    expect(r.slope).toBeCloseTo(1, 1);
    expect(Math.abs(r.intercept)).toBeLessThan(2);
    expect(r.r2).toBeGreaterThan(0.99);
    expect(r.note).toContain('Level A correlation');
  });

  it('applies a time scaling when one is given', () => {
    // the beaker runs twice as fast as the body
    const fast = released.map((p) => ({ time: p.time / 2, percent: p.percent }));
    const absorbed = wagnerNelson(oral, k)!.map((r) => ({ time: r.time, percent: r.percent }));
    const plain = levelA(fast, absorbed)!;
    const scaled = levelA(fast, absorbed, { timeScale: { a: 2, b: 0 } })!;
    expect(scaled.r2).toBeGreaterThan(plain.r2);
    expect(scaled.slope).toBeCloseTo(1, 1);
  });

  it('says so when the release test does not mirror the body', () => {
    const wrong = [0, 1, 2, 3, 4, 6, 8, 12].map((t) => ({ time: t, percent: Math.min(100, t * t) }));
    const absorbed = wagnerNelson(oral, k)!.map((r) => ({ time: r.time, percent: r.percent }));
    const r = levelA(wrong, absorbed)!;
    expect(r.note).toContain('does not yet mirror');
  });
});

describe('predicting a plasma curve from release data', () => {
  it('lands within the validation limits when the correlation is real', () => {
    const release = [0, 0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 20, 24].map((t) => ({
      time: t,
      percent: (1 - Math.exp(-ka * t)) * 100,
    }));
    const input = releaseToInputRate(release, D, 1);
    const predicted = convolve(uir, input, times);
    const observed = nca(oral, { dose: D })!;
    const guess = nca(predicted, { dose: D })!;
    const pe = predictionError({ cmax: observed.cmax, auc: observed.aucInf }, { cmax: guess.cmax, auc: guess.aucInf });
    expect(pe.averageAbsolute).toBeLessThan(10);
    expect(pe.passes).toBe(true);
    expect(pe.note).toContain('predicts this formulation');
  });

  it('fails the limits when the release profile is wrong', () => {
    const slow = [0, 2, 4, 8, 12, 16, 20, 24].map((t) => ({ time: t, percent: (1 - Math.exp(-0.1 * t)) * 100 }));
    const predicted = convolve(uir, releaseToInputRate(slow, D, 1), times);
    const observed = nca(oral, { dose: D })!;
    const guess = nca(predicted, { dose: D })!;
    const pe = predictionError({ cmax: observed.cmax, auc: observed.aucInf }, { cmax: guess.cmax, auc: guess.aucInf });
    expect(pe.passes).toBe(false);
    expect(pe.note).toContain('does not yet predict reliably');
  });
});
