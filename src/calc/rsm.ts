import { multipleFit, type MultiFit } from './regression';
import { anovaOf, type Anova } from './anova';
import { actualValue, orderedRuns, type DesignValue, type Factor } from './doe';

// Response-surface work: fit a model to the runs of a design, then search the
// factor space for the best combination. All plain arithmetic, no AI.

export type ModelType = 'linear' | '2fi' | 'quadratic';

export interface Term {
  label: string;
  /** Power of each factor in this term (0, 1 or 2). */
  powers: number[];
}

/** The terms of a model: constant, main effects, interactions, squares. */
export function modelTerms(k: number, type: ModelType, names?: string[]): Term[] {
  const nm = (i: number) => names?.[i] ?? `X${i + 1}`;
  const terms: Term[] = [{ label: 'Constant', powers: Array(k).fill(0) }];
  for (let i = 0; i < k; i++) {
    const p = Array(k).fill(0);
    p[i] = 1;
    terms.push({ label: nm(i), powers: p });
  }
  if (type === '2fi' || type === 'quadratic') {
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const p = Array(k).fill(0);
        p[i] = 1;
        p[j] = 1;
        terms.push({ label: `${nm(i)} × ${nm(j)}`, powers: p });
      }
    }
  }
  if (type === 'quadratic') {
    for (let i = 0; i < k; i++) {
      const p = Array(k).fill(0);
      p[i] = 2;
      terms.push({ label: `${nm(i)}²`, powers: p });
    }
  }
  return terms;
}

export function termValue(term: Term, coded: number[]): number {
  let v = 1;
  for (let i = 0; i < term.powers.length; i++) {
    if (term.powers[i]) v *= coded[i] ** term.powers[i];
  }
  return v;
}

export function predict(terms: Term[], coefficients: number[], coded: number[]): number {
  return terms.reduce((s, t, i) => s + coefficients[i] * termValue(t, coded), 0);
}

export interface ResponseFit extends MultiFit {
  responseIndex: number;
  responseName: string;
  modelType: ModelType;
  terms: Term[];
  /** The runs that had a value for this response. */
  used: number[];
  equation: string;
  /** The analysis of variance: F, p, lack of fit, predicted R². */
  anova: Anova | null;
  /** Set when terms were dropped to leave only the ones that matter. */
  reducedFrom?: string[];
}

function roundTo(x: number, digits = 4): string {
  const v = Number(x.toPrecision(digits));
  return (v >= 0 ? '+ ' : '− ') + Math.abs(v);
}

/** Fits the chosen model to one response and works out its ANOVA table. */
export function fitResponse(
  design: DesignValue,
  responseIndex: number,
  modelType: ModelType,
  pickTerms?: Term[],
): ResponseFit | null {
  const k = design.factors.length;
  if (!k) return null;
  const names = design.factors.map((f) => f.name);
  const terms = pickTerms ?? modelTerms(k, modelType, names);
  const X: number[][] = [];
  const y: number[] = [];
  const used: number[] = [];
  const coded: number[][] = [];
  for (const r of design.runs) {
    const v = r.values[responseIndex];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    X.push(terms.map((t) => termValue(t, r.coded)));
    y.push(v);
    used.push(r.std);
    coded.push(r.coded);
  }
  const fit = multipleFit(X, y);
  if (!fit) return null;
  const name = design.responses[responseIndex]?.name ?? `Y${responseIndex + 1}`;
  const equation =
    `${name} = ${Number(fit.coefficients[0].toPrecision(4))} ` +
    terms
      .slice(1)
      .map((t, i) => `${roundTo(fit.coefficients[i + 1])}·${t.label.replace(/ × /g, '·')}`)
      .join(' ');
  // The residual sum of squares of the same data with some columns left out,
  // which is how each term's own contribution is measured.
  const refitSS = (cols: number[]): number | null => {
    const sub = X.map((row) => cols.map((c) => row[c]));
    const f2 = multipleFit(sub, y);
    return f2 ? f2.residuals.reduce((s, r) => s + r * r, 0) : null;
  };
  const anova = anovaOf(
    { X, y, terms, coefficients: fit.coefficients, predicted: fit.predicted, residuals: fit.residuals, leverage: fit.leverage, xtxInv: fit.xtxInv, coded },
    refitSS,
  );
  return { ...fit, responseIndex, responseName: name, modelType, terms, used, equation, anova };
}

/**
 * Drops the terms that do not matter (p ≥ limit), one at a time, always the
 * weakest first — the "reduced model" a paper reports. Main effects are kept
 * when a square or interaction of theirs stays, as model hierarchy requires.
 */
export function reduceModel(
  design: DesignValue,
  responseIndex: number,
  modelType: ModelType,
  limit = 0.05,
): ResponseFit | null {
  let fit = fitResponse(design, responseIndex, modelType);
  if (!fit?.anova) return fit;
  const dropped: string[] = [];
  for (let guard = 0; guard < 30; guard++) {
    const rows = fit.anova?.terms ?? [];
    const candidates = rows
      .map((t, i) => ({ t, i }))
      .slice(1)
      .filter(({ t, i }) => Number.isFinite(t.p) && t.p >= limit && !needsToStay(fit!.terms, i))
      .sort((a, b) => b.t.p - a.t.p);
    if (!candidates.length) break;
    const worst = candidates[0];
    const keep = fit.terms.filter((_, i) => i !== worst.i);
    if (keep.length < 2) break;
    const next = fitResponse(design, responseIndex, modelType, keep);
    if (!next?.anova) break;
    dropped.push(worst.t.label);
    fit = next;
  }
  return dropped.length ? { ...fit, reducedFrom: dropped } : fit;
}

/** A main effect stays while any square or interaction built on it stays. */
function needsToStay(terms: Term[], index: number): boolean {
  const t = terms[index];
  const order = t.powers.reduce((s, p) => s + p, 0);
  if (order !== 1) return false;
  const factor = t.powers.findIndex((p) => p === 1);
  return terms.some((o, j) => j !== index && o.powers.reduce((s, p) => s + p, 0) > 1 && o.powers[factor] > 0);
}

/** How much each term changes the response across the design space. */
export function effectSizes(fit: ResponseFit): { label: string; coefficient: number; share: number }[] {
  const items = fit.terms.slice(1).map((t, i) => ({ label: t.label, coefficient: fit.coefficients[i + 1] }));
  const total = items.reduce((s, it) => s + Math.abs(it.coefficient), 0) || 1;
  return items
    .map((it) => ({ ...it, share: (Math.abs(it.coefficient) / total) * 100 }))
    .sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient));
}

export type Goal = 'max' | 'min' | 'target' | 'none';

export interface ResponseGoal {
  responseIndex: number;
  goal: Goal;
  target?: number;
  /** Values outside these limits are unacceptable (optional). */
  low?: number;
  high?: number;
}

export interface OptimumPoint {
  coded: number[];
  actual: (number | null)[];
  predicted: { responseIndex: number; name: string; value: number; desirability: number }[];
  desirability: number;
}

/** Most grid points to try, so the search stays quick even on a phone. */
export const MAX_GRID_POINTS = 200_000;

export function gridSteps(k: number): number {
  const wanted = k <= 2 ? 21 : k === 3 ? 13 : k === 4 ? 9 : 7;
  let steps = wanted;
  while (steps > 3 && steps ** k > MAX_GRID_POINTS) steps -= 2;
  return steps;
}

function desirabilityOf(value: number, g: ResponseGoal, min: number, max: number): number {
  const lo = g.low ?? min;
  const hi = g.high ?? max;
  if (hi - lo < 1e-12) return 1;
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  if (g.goal === 'max') return clamp((value - lo) / (hi - lo));
  if (g.goal === 'min') return clamp((hi - value) / (hi - lo));
  if (g.goal === 'target') {
    const t = g.target ?? (lo + hi) / 2;
    if (value === t) return 1;
    if (value < t) return clamp((value - lo) / (t - lo || 1));
    return clamp((hi - value) / (hi - t || 1));
  }
  return 1;
}

/**
 * Search the factor space for the combination that best meets the goals,
 * using the overall desirability (the geometric mean of each response's score).
 */
export function optimize(
  design: DesignValue,
  fits: ResponseFit[],
  goals: ResponseGoal[],
  opts: { range?: number; steps?: number } = {},
): OptimumPoint | null {
  const k = design.factors.length;
  const active = goals.filter((g) => g.goal !== 'none' && fits.some((f) => f.responseIndex === g.responseIndex));
  if (!k || !active.length) return null;
  const range = opts.range ?? 1;
  // A finer grid can be asked for, but never more points than the budget.
  let steps = Math.max(3, Math.round(opts.steps ?? gridSteps(k)));
  while (steps > 3 && steps ** k > MAX_GRID_POINTS) steps -= 2;
  const axis = Array.from({ length: steps }, (_, i) => -range + (2 * range * i) / (steps - 1));

  const points: number[][] = [];
  const walk = (depth: number, current: number[]) => {
    if (depth === k) {
      points.push([...current]);
      return;
    }
    for (const v of axis) walk(depth + 1, [...current, v]);
  };
  walk(0, []);

  // First pass: predicted values everywhere, to know each response's range.
  const preds = new Map<number, number[]>();
  for (const g of active) {
    const fit = fits.find((f) => f.responseIndex === g.responseIndex)!;
    preds.set(
      g.responseIndex,
      points.map((p) => predict(fit.terms, fit.coefficients, p)),
    );
  }
  const ranges = new Map<number, { min: number; max: number }>();
  for (const [idx, values] of preds) ranges.set(idx, { min: Math.min(...values), max: Math.max(...values) });

  let best: OptimumPoint | null = null;
  for (let i = 0; i < points.length; i++) {
    let product = 1;
    const predicted: OptimumPoint['predicted'] = [];
    for (const g of active) {
      const value = preds.get(g.responseIndex)![i];
      const r = ranges.get(g.responseIndex)!;
      const d = desirabilityOf(value, g, r.min, r.max);
      predicted.push({
        responseIndex: g.responseIndex,
        name: design.responses[g.responseIndex]?.name ?? `Y${g.responseIndex + 1}`,
        value,
        desirability: d,
      });
      product *= d;
    }
    const desirability = product ** (1 / active.length);
    if (!best || desirability > best.desirability) {
      best = {
        coded: points[i],
        actual: design.factors.map((f: Factor, j) => actualValue(f, points[i][j])),
        predicted,
        desirability,
      };
    }
  }
  return best;
}

/** Measured against predicted, for the "how good is the model" table. */
export function observedVsPredicted(design: DesignValue, fit: ResponseFit): { std: number; observed: number; predicted: number; residual: number }[] {
  const out: { std: number; observed: number; predicted: number; residual: number }[] = [];
  for (const r of orderedRuns(design)) {
    const v = r.values[fit.responseIndex];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const p = predict(fit.terms, fit.coefficients, r.coded);
    out.push({ std: r.std, observed: v, predicted: p, residual: v - p });
  }
  return out;
}
