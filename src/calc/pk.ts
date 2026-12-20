// Pharmacokinetics: reading a plasma (or brain) concentration-time curve the
// way a thesis reports it — area under the curve, half life, clearance — and
// fitting the usual compartment models to it.
//
// Everything is worked out on the device from numbers you type in. A fitted
// model is a description of your own data, never a substitute for it.

import { fitFromSeveralStarts } from './optimise';
import { linearFit } from './regression';

export interface PkPoint {
  time: number;
  concentration: number;
}

export interface Nca {
  cmax: number;
  tmax: number;
  clast: number;
  tlast: number;
  /** Terminal rate constant and the points it was taken from. */
  lambdaZ: number;
  lambdaZPoints: number;
  lambdaZr2: number;
  /** The first time point the terminal line was fitted through. */
  lambdaZStart: number;
  halfLife: number;
  aucLast: number;
  aucInf: number;
  aucExtrapolatedPercent: number;
  aumcLast: number;
  aumcInf: number;
  mrt: number;
  /** Only when a dose was given. */
  clearance: number | null;
  volumeZ: number | null;
  volumeSs: number | null;
  dose: number | null;
  route: 'iv' | 'extravascular';
  note: string;
}

const sortPoints = (points: PkPoint[]) =>
  points
    .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.concentration) && p.time >= 0)
    .sort((a, b) => a.time - b.time);

/**
 * The terminal slope, chosen the way the guidance asks: try every window that
 * ends at the last point and keep the one with the best adjusted R², never
 * starting before Cmax.
 */
export function terminalSlope(points: PkPoint[]): { lambdaZ: number; n: number; r2: number; from: number } | null {
  const pts = sortPoints(points).filter((p) => p.concentration > 0);
  if (pts.length < 3) return null;
  const tmaxIndex = pts.reduce((best, p, i) => (p.concentration > pts[best].concentration ? i : best), 0);
  let best: { lambdaZ: number; n: number; r2: number; from: number } | null = null;
  for (let start = tmaxIndex + 1; start <= pts.length - 3; start++) {
    const window = pts.slice(start);
    const fit = linearFit(
      window.map((p) => p.time),
      window.map((p) => Math.log(p.concentration)),
    );
    if (!fit || fit.slope >= 0) continue;
    const n = window.length;
    const adjusted = 1 - ((1 - fit.r2) * (n - 1)) / (n - 2);
    // the guidance prefers more points when the adjusted R² is no worse
    if (!best || adjusted > best.r2 + 1e-4) {
      best = { lambdaZ: -fit.slope, n, r2: adjusted, from: window[0].time };
    }
  }
  return best;
}

/** Area under the curve, linear up to Cmax and logarithmic on the way down. */
export function auc(points: PkPoint[]): { auc: number; aumc: number } {
  const pts = sortPoints(points);
  let area = 0;
  let moment = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dt = b.time - a.time;
    if (dt <= 0) continue;
    const falling = b.concentration < a.concentration && b.concentration > 0 && a.concentration > 0;
    if (falling) {
      const k = Math.log(a.concentration / b.concentration) / dt;
      area += (a.concentration - b.concentration) / k;
      moment += (a.time * a.concentration - b.time * b.concentration) / k + (a.concentration - b.concentration) / (k * k);
    } else {
      area += ((a.concentration + b.concentration) / 2) * dt;
      moment += ((a.time * a.concentration + b.time * b.concentration) / 2) * dt;
    }
  }
  return { auc: area, aumc: moment };
}

/** The whole non-compartmental analysis. */
export function nca(points: PkPoint[], opts: { dose?: number; route?: 'iv' | 'extravascular' } = {}): Nca | null {
  const pts = sortPoints(points);
  if (pts.length < 3) return null;
  const route = opts.route ?? 'extravascular';
  const peak = pts.reduce((best, p) => (p.concentration > best.concentration ? p : best), pts[0]);
  const positive = pts.filter((p) => p.concentration > 0);
  const last = positive[positive.length - 1] ?? pts[pts.length - 1];
  const { auc: aucLast, aumc: aumcLast } = auc(pts);
  const slope = terminalSlope(pts);
  const lambdaZ = slope?.lambdaZ ?? NaN;
  const aucInf = slope ? aucLast + last.concentration / lambdaZ : NaN;
  const aumcInf = slope
    ? aumcLast + (last.time * last.concentration) / lambdaZ + last.concentration / (lambdaZ * lambdaZ)
    : NaN;
  const mrt = Number.isFinite(aucInf) ? aumcInf / aucInf : NaN;
  const dose = opts.dose && opts.dose > 0 ? opts.dose : null;
  const clearance = dose && Number.isFinite(aucInf) ? dose / aucInf : null;
  const extrapolated = Number.isFinite(aucInf) ? ((aucInf - aucLast) / aucInf) * 100 : NaN;
  const warnings: string[] = [];
  if (!slope) warnings.push('The terminal slope could not be measured: at least three points are needed after Cmax.');
  if (extrapolated > 20) warnings.push(`${extrapolated.toFixed(1)} % of the area is extrapolated beyond the last point (over 20 %), so AUC∞, clearance and volume are uncertain — sample for longer.`);
  if (slope && slope.r2 < 0.8) warnings.push(`The terminal line fits poorly (adjusted R² = ${slope.r2.toFixed(3)}).`);
  if (peak.time === pts[pts.length - 1].time) warnings.push('The highest concentration is the last point: the curve has not come down yet.');
  return {
    cmax: peak.concentration,
    tmax: peak.time,
    clast: last.concentration,
    tlast: last.time,
    lambdaZ,
    lambdaZPoints: slope?.n ?? 0,
    lambdaZr2: slope?.r2 ?? NaN,
    lambdaZStart: slope?.from ?? NaN,
    halfLife: slope ? Math.LN2 / lambdaZ : NaN,
    aucLast,
    aucInf,
    aucExtrapolatedPercent: extrapolated,
    aumcLast,
    aumcInf,
    mrt,
    clearance,
    volumeZ: clearance && Number.isFinite(lambdaZ) ? clearance / lambdaZ : null,
    volumeSs: clearance && route === 'iv' && Number.isFinite(mrt) ? clearance * mrt : null,
    dose,
    route,
    note:
      warnings.length === 0
        ? `Cmax ${peak.concentration.toPrecision(4)} at ${peak.time}, half life ${(Math.LN2 / lambdaZ).toPrecision(3)}, AUC∞ ${aucInf.toPrecision(4)} with ${extrapolated.toFixed(1)} % extrapolated — a well-behaved profile.`
        : warnings.join(' '),
  };
}

/** Absolute or relative bioavailability from two profiles. */
export function bioavailability(args: {
  testAuc: number;
  testDose: number;
  referenceAuc: number;
  referenceDose: number;
}): { f: number; percent: number; note: string } | null {
  const { testAuc, testDose, referenceAuc, referenceDose } = args;
  if (!(testDose > 0) || !(referenceDose > 0) || !(referenceAuc > 0)) return null;
  const f = (testAuc / testDose) / (referenceAuc / referenceDose);
  return {
    f,
    percent: f * 100,
    note: `F = ${(f * 100).toPrecision(4)} % of the reference, dose-corrected (${testDose} against ${referenceDose}).`,
  };
}

export interface BrainTargeting {
  dte: number;
  dtp: number;
  brainRatioNasal: number;
  brainRatioIv: number;
  note: string;
}

/**
 * The two numbers an intranasal nose-to-brain study reports.
 *
 * DTE % = (AUC brain / AUC blood after nasal) ÷ (AUC brain / AUC blood after
 * intravenous) × 100 — above 100 % means more drug reaches the brain per unit
 * of blood exposure than the bloodstream alone would give.
 *
 * DTP % = the share of the brain exposure that did not come through the
 * blood: (B_nasal − B_x) / B_nasal × 100, where B_x is the brain exposure the
 * blood level after the nasal dose would have produced on its own.
 */
export function brainTargeting(args: {
  brainAucNasal: number;
  plasmaAucNasal: number;
  brainAucIv: number;
  plasmaAucIv: number;
}): BrainTargeting | null {
  const { brainAucNasal, plasmaAucNasal, brainAucIv, plasmaAucIv } = args;
  if (!(plasmaAucNasal > 0) || !(plasmaAucIv > 0) || !(brainAucIv > 0) || !(brainAucNasal > 0)) return null;
  const ratioNasal = brainAucNasal / plasmaAucNasal;
  const ratioIv = brainAucIv / plasmaAucIv;
  const dte = (ratioNasal / ratioIv) * 100;
  const bx = (brainAucIv / plasmaAucIv) * plasmaAucNasal;
  const dtp = ((brainAucNasal - bx) / brainAucNasal) * 100;
  return {
    dte,
    dtp,
    brainRatioNasal: ratioNasal,
    brainRatioIv: ratioIv,
    note:
      dte > 100
        ? `Drug targeting efficiency ${dte.toFixed(1)} % and direct transport ${dtp.toFixed(1)} %: the nasal route delivered more to the brain than the same blood exposure given intravenously, and about ${Math.max(0, dtp).toFixed(0)} % of the brain exposure bypassed the bloodstream.`
        : `Drug targeting efficiency ${dte.toFixed(1)} % (not above 100 %) and direct transport ${dtp.toFixed(1)} %: this data does not show a direct nose-to-brain advantage.`,
  };
}

// ---------------- compartment models ----------------

export type PkModel = 'iv1' | 'iv2' | 'oral1' | 'oral2';

export interface ModelFit {
  model: PkModel;
  name: string;
  /** Named parameters, in the order the model expects them. */
  parameters: { name: string; value: number; unit: string }[];
  /** Derived values people quote. */
  derived: { name: string; value: number; unit: string }[];
  predicted: number[];
  residuals: number[];
  r2: number;
  wss: number;
  aic: number;
  points: number;
  equation: string;
  note: string;
  /**
   * For first-order absorption: the equally good solution with absorption
   * and elimination swapped. Plasma data alone cannot tell the two apart.
   */
  alternative?: { ka: number; k: number; volume: number; description: string };
}

const MODEL_NAMES: Record<PkModel, string> = {
  iv1: 'One compartment, intravenous',
  iv2: 'Two compartments, intravenous',
  oral1: 'One compartment, first-order absorption',
  oral2: 'Two compartments, first-order absorption',
};

/** The concentration a model predicts at one time. */
export function modelConcentration(model: PkModel, p: number[], t: number, dose: number): number {
  if (model === 'iv1') {
    const [k, v] = p;
    return (dose / v) * Math.exp(-k * t);
  }
  if (model === 'iv2') {
    const [a, alpha, b, beta] = p;
    return a * Math.exp(-alpha * t) + b * Math.exp(-beta * t);
  }
  if (model === 'oral1') {
    const [ka, k, vF, lag] = p;
    const time = t - (lag ?? 0);
    if (time <= 0) return 0;
    if (Math.abs(ka - k) < 1e-9) {
      // when absorption and elimination run at the same speed the usual
      // formula divides by zero; this is its limit
      return (dose / vF) * k * time * Math.exp(-k * time);
    }
    return ((dose / vF) * ka) / (ka - k) * (Math.exp(-k * time) - Math.exp(-ka * time));
  }
  const [ka, a, alpha, b, beta, lag] = p;
  const time = t - (lag ?? 0);
  if (time <= 0) return 0;
  return (
    a * Math.exp(-alpha * time) +
    b * Math.exp(-beta * time) -
    (a + b) * Math.exp(-ka * time)
  );
}

function startingGuesses(model: PkModel, points: PkPoint[], dose: number): number[][] {
  const pts = sortPoints(points).filter((p) => p.concentration > 0);
  const peak = pts.reduce((best, p) => (p.concentration > best.concentration ? p : best), pts[0]);
  const slope = terminalSlope(pts);
  const k = slope?.lambdaZ ?? Math.LN2 / Math.max(1e-6, peak.time * 2);
  const area = auc(pts).auc || 1;
  const v = dose / Math.max(1e-9, area * k);
  const ka = peak.time > 0 ? Math.max(k * 2, 2.5 / peak.time) : k * 4;
  switch (model) {
    case 'iv1':
      return [
        [k, v],
        [k * 1.5, v * 0.6],
        [k * 0.6, v * 1.6],
      ];
    case 'iv2':
      return [
        [peak.concentration * 0.7, k * 6, peak.concentration * 0.3, k],
        [peak.concentration, k * 12, peak.concentration * 0.2, k * 0.7],
        [peak.concentration * 0.5, k * 3, peak.concentration * 0.5, k * 1.2],
      ];
    case 'oral1':
      return [
        [ka, k, v, 0],
        [ka * 2, k, v, 0],
        [ka * 0.5, k * 0.8, v * 1.5, 0],
      ];
    default:
      return [
        [ka, peak.concentration * 0.8, k * 6, peak.concentration * 0.4, k, 0],
        [ka * 2, peak.concentration, k * 10, peak.concentration * 0.3, k * 0.8, 0],
      ];
  }
}

function parameterNames(model: PkModel): { name: string; unit: string }[] {
  switch (model) {
    case 'iv1':
      return [
        { name: 'k', unit: '1/time' },
        { name: 'V', unit: 'dose / concentration' },
      ];
    case 'iv2':
      return [
        { name: 'A', unit: 'concentration' },
        { name: 'α', unit: '1/time' },
        { name: 'B', unit: 'concentration' },
        { name: 'β', unit: '1/time' },
      ];
    case 'oral1':
      return [
        { name: 'ka', unit: '1/time' },
        { name: 'k', unit: '1/time' },
        { name: 'V/F', unit: 'dose / concentration' },
        { name: 'lag', unit: 'time' },
      ];
    default:
      return [
        { name: 'ka', unit: '1/time' },
        { name: 'A', unit: 'concentration' },
        { name: 'α', unit: '1/time' },
        { name: 'B', unit: 'concentration' },
        { name: 'β', unit: '1/time' },
        { name: 'lag', unit: 'time' },
      ];
  }
}

/**
 * Fits one compartment model. Weighting by 1/y² is the usual choice for
 * concentration data, where the scatter grows with the level.
 */
export function fitModel(
  points: PkPoint[],
  model: PkModel,
  opts: { dose?: number; weighting?: 'none' | '1/y' | '1/y2'; fitLag?: boolean } = {},
): ModelFit | null {
  const pts = sortPoints(points);
  if (pts.length < 3) return null;
  const dose = opts.dose && opts.dose > 0 ? opts.dose : 1;
  const weighting = opts.weighting ?? '1/y2';
  const names = parameterNames(model);
  const needed = names.length;
  if (pts.length < needed) return null;
  const weightOf = (y: number) =>
    weighting === 'none' ? 1 : weighting === '1/y' ? 1 / Math.max(1e-12, Math.abs(y)) : 1 / Math.max(1e-12, y * y);

  const hasLag = model === 'oral1' || model === 'oral2';
  const lagIndex = needed - 1;
  const cost = (p: number[]) => {
    const q = [...p];
    if (hasLag && !opts.fitLag) q[lagIndex] = 0;
    let total = 0;
    for (const pt of pts) {
      const yhat = modelConcentration(model, q, pt.time, dose);
      if (!Number.isFinite(yhat)) return 1e300;
      total += weightOf(pt.concentration) * (pt.concentration - yhat) ** 2;
    }
    return total;
  };

  const lower = names.map((n) => (n.name === 'lag' ? 0 : 1e-12));
  const upper = names.map((n) => (n.name === 'lag' ? Math.max(...pts.map((p) => p.time)) / 2 : Infinity));
  const out = fitFromSeveralStarts(cost, startingGuesses(model, pts, dose), { lower, upper, maxIterations: 6000 });
  const p = [...out.parameters];
  if (hasLag && !opts.fitLag) p[lagIndex] = 0;

  const predicted = pts.map((pt) => modelConcentration(model, p, pt.time, dose));
  const residuals = pts.map((pt, i) => pt.concentration - predicted[i]);
  const meanY = pts.reduce((s, pt) => s + pt.concentration, 0) / pts.length;
  const ssTot = pts.reduce((s, pt) => s + (pt.concentration - meanY) ** 2, 0);
  const ssRes = residuals.reduce((s, r) => s + r * r, 0);
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : NaN;
  const freeParameters = hasLag && !opts.fitLag ? needed - 1 : needed;
  // Akaike's criterion in the form used for weighted pharmacokinetic fits
  const aic = pts.length * Math.log(out.value) + 2 * freeParameters;

  const derived: { name: string; value: number; unit: string }[] = [];
  let equation = '';
  if (model === 'iv1') {
    const [k, v] = p;
    derived.push({ name: 'Half life', value: Math.LN2 / k, unit: 'time' });
    derived.push({ name: 'Clearance', value: k * v, unit: 'volume / time' });
    derived.push({ name: 'AUC∞', value: dose / (k * v), unit: 'concentration · time' });
    equation = `C = ${(dose / v).toPrecision(4)} · e^(−${k.toPrecision(4)}·t)`;
  } else if (model === 'iv2') {
    const [a, alpha, b, beta] = p;
    const areaInf = a / alpha + b / beta;
    const k21 = (a * beta + b * alpha) / (a + b);
    const k10 = (alpha * beta) / k21;
    const v1 = dose / (a + b);
    derived.push({ name: 'Distribution half life', value: Math.LN2 / alpha, unit: 'time' });
    derived.push({ name: 'Terminal half life', value: Math.LN2 / beta, unit: 'time' });
    derived.push({ name: 'k21', value: k21, unit: '1/time' });
    derived.push({ name: 'k10', value: k10, unit: '1/time' });
    derived.push({ name: 'k12', value: alpha + beta - k21 - k10, unit: '1/time' });
    derived.push({ name: 'V1 (central)', value: v1, unit: 'volume' });
    derived.push({ name: 'Clearance', value: dose / areaInf, unit: 'volume / time' });
    derived.push({ name: 'AUC∞', value: areaInf, unit: 'concentration · time' });
    equation = `C = ${a.toPrecision(4)}·e^(−${alpha.toPrecision(4)}·t) + ${b.toPrecision(4)}·e^(−${beta.toPrecision(4)}·t)`;
  } else if (model === 'oral1') {
    const [ka, k, vF, lag] = p;
    derived.push({ name: 'Absorption half life', value: Math.LN2 / ka, unit: 'time' });
    derived.push({ name: 'Elimination half life', value: Math.LN2 / k, unit: 'time' });
    derived.push({ name: 'CL/F', value: k * vF, unit: 'volume / time' });
    derived.push({ name: 'AUC∞', value: dose / (k * vF), unit: 'concentration · time' });
    if (ka !== k) {
      const tmax = Math.log(ka / k) / (ka - k) + (lag ?? 0);
      derived.push({ name: 'Predicted Tmax', value: tmax, unit: 'time' });
      derived.push({ name: 'Predicted Cmax', value: modelConcentration(model, p, tmax, dose), unit: 'concentration' });
    }
    equation = `C = (D·ka)/(V/F·(ka−k)) · (e^(−k·t) − e^(−ka·t)), ka = ${ka.toPrecision(4)}, k = ${k.toPrecision(4)}`;
  } else {
    const [ka, a, alpha, b, beta] = p;
    derived.push({ name: 'Absorption half life', value: Math.LN2 / ka, unit: 'time' });
    derived.push({ name: 'Distribution half life', value: Math.LN2 / alpha, unit: 'time' });
    derived.push({ name: 'Terminal half life', value: Math.LN2 / beta, unit: 'time' });
    derived.push({ name: 'AUC∞', value: a / alpha + b / beta - (a + b) / ka, unit: 'concentration · time' });
    equation = `C = A·e^(−α·t) + B·e^(−β·t) − (A+B)·e^(−ka·t)`;
  }

  // The Bateman curve is unchanged when absorption and elimination are
  // swapped and the volume is rescaled, so one plasma profile always has two
  // equally good readings. Report both rather than pretend otherwise.
  let alternative: ModelFit['alternative'];
  if (model === 'oral1') {
    const [ka, k, vF] = p;
    if (Math.abs(ka - k) > 1e-9) {
      alternative = {
        ka: k,
        k: ka,
        volume: (vF * k) / ka,
        description:
          ka > k
            ? `Absorption ${k.toPrecision(4)} slower than elimination ${ka.toPrecision(4)} with V/F ${((vF * k) / ka).toPrecision(4)} — the flip-flop reading`
            : `Absorption ${k.toPrecision(4)} faster than elimination ${ka.toPrecision(4)} with V/F ${((vF * k) / ka).toPrecision(4)} — the ordinary reading`,
      };
    }
  }
  return {
    alternative,
    model,
    name: MODEL_NAMES[model],
    parameters: names.map((n, i) => ({ ...n, value: p[i] })),
    derived,
    predicted,
    residuals,
    r2,
    wss: out.value,
    aic,
    points: pts.length,
    equation,
    note:
      `${MODEL_NAMES[model]}: R² = ${r2.toPrecision(5)}, AIC = ${aic.toFixed(2)} (smaller is better when comparing models on the same data).` +
      (alternative
        ? ` One plasma profile cannot say which rate is absorption and which is elimination: ${alternative.description} fits exactly as well.` +
          ' A sustained-release gel often shows the flip-flop case, where the terminal slope is the absorption rate. Only an intravenous reference settles it, so say which reading you took and why.'
        : '') +
      (out.converged ? '' : ' The fit stopped before settling; check the starting data.'),
  };
}

/** Fits every model that suits the route and ranks them by AIC. */
export function fitAllModels(
  points: PkPoint[],
  opts: { dose?: number; route?: 'iv' | 'extravascular'; weighting?: 'none' | '1/y' | '1/y2'; fitLag?: boolean } = {},
): ModelFit[] {
  const models: PkModel[] = opts.route === 'iv' ? ['iv1', 'iv2'] : ['oral1', 'oral2'];
  return models
    .map((m) => fitModel(points, m, opts))
    .filter((f): f is ModelFit => !!f && Number.isFinite(f.aic))
    .sort((a, b) => a.aic - b.aic);
}
