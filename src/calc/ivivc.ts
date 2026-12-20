// In vitro – in vivo correlation: linking the release you measure in a beaker
// to the drug that actually gets into the blood.
//
// Three jobs. Work out how much was absorbed at each time (deconvolution).
// Compare that with how much had been released (the Level A correlation).
// Then go the other way and predict a plasma curve from a release profile
// (convolution), and see how close the prediction lands.

import { auc, terminalSlope, type ModelFit, type PkPoint } from './pk';
import { linearFit } from './regression';

/** A sum of exponentials: the response to one unit of drug given instantly. */
export interface UnitResponse {
  terms: { coefficient: number; rate: number }[];
  /** What the fit was based on, for the record. */
  source: string;
}

/** Turns an intravenous model fit into a unit impulse response. */
export function unitResponseFrom(fit: ModelFit, dose: number): UnitResponse | null {
  if (!(dose > 0)) return null;
  const get = (n: string) => fit.parameters.find((p) => p.name === n)?.value;
  if (fit.model === 'iv1') {
    const k = get('k');
    const v = get('V');
    if (!k || !v) return null;
    return { terms: [{ coefficient: 1 / v, rate: k }], source: `${fit.name} (V = ${v.toPrecision(4)})` };
  }
  if (fit.model === 'iv2') {
    const a = get('A');
    const alpha = get('α');
    const b = get('B');
    const beta = get('β');
    if (a === undefined || b === undefined || !alpha || !beta) return null;
    return {
      terms: [
        { coefficient: a / dose, rate: alpha },
        { coefficient: b / dose, rate: beta },
      ],
      source: `${fit.name} (dose ${dose})`,
    };
  }
  return null;
}

/** Build the response by hand, when the constants come from the literature. */
export function unitResponseOf(terms: { coefficient: number; rate: number }[], source = 'entered by hand'): UnitResponse {
  return { terms: terms.filter((t) => t.rate > 0), source };
}

/**
 * What the unit response gives at `at` after one unit of drug has been fed in
 * at a steady rate over the window [from, to].
 */
function responseToStep(uir: UnitResponse, from: number, to: number, at: number): number {
  if (at <= from) return 0;
  const end = Math.min(at, to);
  let total = 0;
  for (const { coefficient, rate } of uir.terms) {
    total += (coefficient / rate) * (Math.exp(-rate * (at - end)) - Math.exp(-rate * (at - from)));
  }
  return total;
}

/**
 * Predicts a concentration-time curve from an input rate, by convolution.
 * The rate is taken as constant between the times given, which is exactly
 * what a measured release profile tells you.
 */
export function convolve(
  uir: UnitResponse,
  input: { time: number; rate: number }[],
  times: number[],
): PkPoint[] {
  const steps = [...input].sort((a, b) => a.time - b.time);
  return times.map((t) => {
    let c = 0;
    for (let i = 1; i < steps.length; i++) {
      c += steps[i - 1].rate * responseToStep(uir, steps[i - 1].time, steps[i].time, t);
    }
    return { time: t, concentration: c };
  });
}

export interface DeconvolvedPoint {
  time: number;
  /** Rate of drug entering the blood over the interval ending here. */
  rate: number;
  /** How much has entered by this time. */
  cumulative: number;
  /** The same as a percentage of everything that eventually entered. */
  percent: number;
}

/**
 * Numerical (point-area) deconvolution: works out the input rate that would
 * have produced the measured curve, given the unit response. Solved one
 * interval at a time, which needs no fitting and no assumption about the
 * shape of the input.
 */
export function deconvolve(uir: UnitResponse, observed: PkPoint[]): DeconvolvedPoint[] | null {
  const pts = [...observed].sort((a, b) => a.time - b.time);
  if (pts.length < 2 || !uir.terms.length) return null;
  const rates: number[] = [];
  for (let n = 1; n < pts.length; n++) {
    let predicted = 0;
    for (let i = 1; i < n; i++) {
      predicted += rates[i - 1] * responseToStep(uir, pts[i - 1].time, pts[i].time, pts[n].time);
    }
    const own = responseToStep(uir, pts[n - 1].time, pts[n].time, pts[n].time);
    const rate = own > 0 ? (pts[n].concentration - predicted) / own : 0;
    rates.push(Math.max(0, rate)); // drug cannot be absorbed backwards
  }
  let cumulative = 0;
  const rows: DeconvolvedPoint[] = [{ time: pts[0].time, rate: 0, cumulative: 0, percent: 0 }];
  for (let n = 1; n < pts.length; n++) {
    cumulative += rates[n - 1] * (pts[n].time - pts[n - 1].time);
    rows.push({ time: pts[n].time, rate: rates[n - 1], cumulative, percent: 0 });
  }
  const total = cumulative || 1;
  for (const r of rows) r.percent = (r.cumulative / total) * 100;
  return rows;
}

/**
 * Wagner-Nelson: the fraction absorbed when the body behaves as one
 * compartment. Needs only the elimination rate constant.
 */
export function wagnerNelson(points: PkPoint[], k?: number): DeconvolvedPoint[] | null {
  const pts = [...points].sort((a, b) => a.time - b.time);
  if (pts.length < 3) return null;
  const rate = k ?? terminalSlope(pts)?.lambdaZ;
  if (!rate || rate <= 0) return null;
  const last = pts[pts.length - 1];
  const aucInf = auc(pts).auc + last.concentration / rate;
  const denominator = rate * aucInf;
  if (!(denominator > 0)) return null;
  const rows: DeconvolvedPoint[] = [];
  let previousAmount = 0;
  for (let i = 0; i < pts.length; i++) {
    const partial = auc(pts.slice(0, i + 1)).auc;
    const amount = pts[i].concentration + rate * partial;
    const dt = i === 0 ? 0 : pts[i].time - pts[i - 1].time;
    rows.push({
      time: pts[i].time,
      rate: dt > 0 ? Math.max(0, (amount - previousAmount) / dt) : 0,
      cumulative: amount,
      percent: (amount / denominator) * 100,
    });
    previousAmount = amount;
  }
  return rows;
}

/**
 * Loo-Riegelman: the fraction absorbed when the body behaves as two
 * compartments, which needs the drug sitting in the peripheral tissues to be
 * tracked as well. Exact when the concentration is taken as a straight line
 * between samples.
 */
export function looRiegelman(
  points: PkPoint[],
  rates: { k10: number; k12: number; k21: number },
): DeconvolvedPoint[] | null {
  const pts = [...points].sort((a, b) => a.time - b.time);
  const { k10, k12, k21 } = rates;
  if (pts.length < 3 || !(k10 > 0) || !(k12 >= 0) || !(k21 > 0)) return null;
  const peripheral: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i].time - pts[i - 1].time;
    const slope = dt > 0 ? (pts[i].concentration - pts[i - 1].concentration) / dt : 0;
    const decay = Math.exp(-k21 * dt);
    peripheral.push(
      peripheral[i - 1] * decay +
        (k12 / k21) * (pts[i - 1].concentration * (1 - decay) + slope * (dt - (1 - decay) / k21)),
    );
  }
  // everything that eventually gets in is k10 × the area from zero to
  // infinity; the terminal slope of a two-compartment curve is beta, not k10
  const last = pts[pts.length - 1];
  const beta = terminalSlope(pts)?.lambdaZ;
  if (!beta) return null;
  const totalAuc = auc(pts).auc + last.concentration / beta;
  const denominator = k10 * totalAuc;
  if (!(denominator > 0)) return null;
  const rows: DeconvolvedPoint[] = [];
  let previousAmount = 0;
  for (let i = 0; i < pts.length; i++) {
    const partial = auc(pts.slice(0, i + 1)).auc;
    const amount = pts[i].concentration + peripheral[i] + k10 * partial;
    const dt = i === 0 ? 0 : pts[i].time - pts[i - 1].time;
    rows.push({
      time: pts[i].time,
      rate: dt > 0 ? Math.max(0, (amount - previousAmount) / dt) : 0,
      cumulative: amount,
      percent: (amount / denominator) * 100,
    });
    previousAmount = amount;
  }
  return rows;
}

// ---------------- the correlation itself ----------------

export interface LevelA {
  pairs: { time: number; released: number; absorbed: number }[];
  slope: number;
  intercept: number;
  r2: number;
  /** Time scaling, when it was asked for: t(in vivo) = a × t(in vitro) + b. */
  timeScale?: { a: number; b: number };
  note: string;
}

const interpolate = (series: { time: number; percent: number }[], t: number): number | null => {
  const pts = [...series].sort((a, b) => a.time - b.time);
  if (!pts.length) return null;
  if (t <= pts[0].time) return pts[0].percent;
  if (t >= pts[pts.length - 1].time) return pts[pts.length - 1].percent;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].time) {
      const span = pts[i].time - pts[i - 1].time;
      const f = span > 0 ? (t - pts[i - 1].time) / span : 0;
      return pts[i - 1].percent + f * (pts[i].percent - pts[i - 1].percent);
    }
  }
  return null;
};

/**
 * The Level A correlation: percentage absorbed against percentage released,
 * point by point. A slope near 1 through the origin is the ideal.
 */
export function levelA(
  released: { time: number; percent: number }[],
  absorbed: { time: number; percent: number }[],
  opts: { timeScale?: { a: number; b: number } } = {},
): LevelA | null {
  if (released.length < 3 || absorbed.length < 3) return null;
  const a = opts.timeScale?.a ?? 1;
  const b = opts.timeScale?.b ?? 0;
  const pairs: { time: number; released: number; absorbed: number }[] = [];
  for (const point of absorbed) {
    if (point.time <= 0) continue;
    const vitroTime = a === 0 ? point.time : (point.time - b) / a;
    const r = interpolate(released, vitroTime);
    if (r === null) continue;
    pairs.push({ time: point.time, released: r, absorbed: point.percent });
  }
  if (pairs.length < 3) return null;
  const fit = linearFit(
    pairs.map((p) => p.released),
    pairs.map((p) => p.absorbed),
  );
  if (!fit) return null;
  const good = fit.r2 >= 0.95;
  return {
    pairs,
    slope: fit.slope,
    intercept: fit.intercept,
    r2: fit.r2,
    timeScale: opts.timeScale,
    note:
      `% absorbed = ${fit.slope.toPrecision(4)} × % released ${fit.intercept >= 0 ? '+' : '−'} ${Math.abs(fit.intercept).toPrecision(4)}, R² = ${fit.r2.toPrecision(4)} over ${pairs.length} points.` +
      (good
        ? ' A straight line this good is the Level A correlation a regulator looks for; a slope near 1 and a small intercept mean the beaker is standing in for the body.'
        : ' R² below 0.95: the release test does not yet mirror what happens in the body. Try a different medium, stirring rate, or a time scaling.'),
  };
}

export interface PredictionError {
  rows: { name: string; observed: number; predicted: number; percentError: number }[];
  averageAbsolute: number;
  passes: boolean;
  note: string;
}

/**
 * Internal validation: how far the predicted Cmax and AUC fall from the
 * measured ones. The usual limits are 10 % on average and 15 % for any one.
 */
export function predictionError(
  observed: { cmax: number; auc: number },
  predicted: { cmax: number; auc: number },
): PredictionError {
  const pe = (o: number, p: number) => (o === 0 ? NaN : ((o - p) / o) * 100);
  const rows = [
    { name: 'Cmax', observed: observed.cmax, predicted: predicted.cmax, percentError: pe(observed.cmax, predicted.cmax) },
    { name: 'AUC', observed: observed.auc, predicted: predicted.auc, percentError: pe(observed.auc, predicted.auc) },
  ];
  const abs = rows.map((r) => Math.abs(r.percentError)).filter(Number.isFinite);
  const averageAbsolute = abs.length ? abs.reduce((s, v) => s + v, 0) / abs.length : NaN;
  const passes = abs.every((v) => v <= 15) && averageAbsolute <= 10;
  return {
    rows,
    averageAbsolute,
    passes,
    note: passes
      ? `Average absolute prediction error ${averageAbsolute.toFixed(2)} %, and neither Cmax nor AUC is out by more than 15 % — the correlation predicts this formulation.`
      : `Average absolute prediction error ${averageAbsolute.toFixed(2)} %. The usual internal-validation limits are 10 % on average and 15 % for any single one, so this correlation does not yet predict reliably.`,
  };
}

/** Rebuilds an input rate from a cumulative release profile. */
export function releaseToInputRate(
  release: { time: number; percent: number }[],
  dose: number,
  bioavailableFraction = 1,
): { time: number; rate: number }[] {
  const pts = [...release].sort((a, b) => a.time - b.time);
  const out: { time: number; rate: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) {
      out.push({ time: pts[0].time, rate: 0 });
      continue;
    }
    const dt = pts[i].time - pts[i - 1].time;
    const amount = ((pts[i].percent - pts[i - 1].percent) / 100) * dose * bioavailableFraction;
    out[out.length - 1] = { time: pts[i - 1].time, rate: dt > 0 ? Math.max(0, amount / dt) : 0 };
    out.push({ time: pts[i].time, rate: 0 });
  }
  return out;
}
