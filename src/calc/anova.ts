// The analysis-of-variance table for a response-surface model: the part a
// thesis examiner looks at first.
//
// It answers four questions, in the words a paper uses:
//   • Is the model significant?            (model F and p)
//   • Which terms matter?                  (per-term F, p and confidence limits)
//   • Does the model fit?                  (lack of fit against pure error)
//   • Can it predict?                      (predicted R² and adequate precision)
//
// Everything is worked out on the device, from the same least-squares fit the
// app already uses.

import { fTail, tCritical, tTwoSided } from './distributions';
import type { Term } from './rsm';

export interface AnovaRow {
  label: string;
  /** Sum of squares. */
  ss: number;
  df: number;
  /** Mean square. */
  ms: number;
  f?: number;
  p?: number;
}

export interface TermRow {
  label: string;
  coefficient: number;
  /** Standard error of the coefficient. */
  se: number;
  /** 95 % confidence limits of the coefficient. */
  low: number;
  high: number;
  t: number;
  p: number;
  /** Sum of squares this term explains on its own (type III). */
  ss: number;
  f: number;
  significant: boolean;
  /** Variance inflation: how much this term overlaps the others. */
  vif: number;
}

export interface LackOfFit {
  /** True when the design has repeated runs, so the test can be done at all. */
  possible: boolean;
  lofSS: number;
  lofDf: number;
  pureSS: number;
  pureDf: number;
  f?: number;
  p?: number;
  /** In a good model the lack of fit is NOT significant. */
  good?: boolean;
  note: string;
}

export interface Anova {
  rows: AnovaRow[];
  terms: TermRow[];
  model: { f: number; p: number; df: number; ss: number; ms: number };
  residual: { ss: number; df: number; ms: number };
  total: { ss: number; df: number };
  r2: number;
  adjR2: number;
  /** How well it predicts a run it has not seen (from PRESS). */
  predR2: number;
  press: number;
  /** Signal-to-noise; above 4 means the model can be used to navigate. */
  adequatePrecision: number;
  /** Standard deviation of the residuals, and the same as a % of the mean. */
  sd: number;
  meanResponse: number;
  cv: number;
  lackOfFit: LackOfFit;
  significant: boolean;
  /** Plain-language verdict shown under the table. */
  verdict: string;
}

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);

/** Runs with identical factor settings, which give the pure error. */
export function replicateGroups(rows: number[][]): number[][] {
  const groups = new Map<string, number[]>();
  rows.forEach((coded, i) => {
    const key = coded.map((v) => v.toFixed(6)).join(',');
    const g = groups.get(key);
    if (g) g.push(i);
    else groups.set(key, [i]);
  });
  return [...groups.values()];
}

/**
 * The lack-of-fit test: the part of the error that comes from the model being
 * the wrong shape, against the part that is just experimental scatter.
 */
export function lackOfFit(y: number[], predicted: number[], coded: number[][], residualDf: number): LackOfFit {
  const groups = replicateGroups(coded).filter((g) => g.length > 1);
  const pureDf = groups.reduce((s, g) => s + g.length - 1, 0);
  if (!groups.length || pureDf < 1) {
    return {
      possible: false,
      lofSS: NaN,
      lofDf: NaN,
      pureSS: NaN,
      pureDf: 0,
      note: 'No repeated runs, so lack of fit cannot be tested. Add centre points (or repeat a run) to make this test possible.',
    };
  }
  let pureSS = 0;
  for (const g of groups) {
    const m = sum(g.map((i) => y[i])) / g.length;
    pureSS += sum(g.map((i) => (y[i] - m) ** 2));
  }
  const ssRes = sum(y.map((v, i) => (v - predicted[i]) ** 2));
  const lofSS = Math.max(0, ssRes - pureSS);
  const lofDf = residualDf - pureDf;
  if (lofDf <= 0) {
    return {
      possible: false,
      lofSS,
      lofDf,
      pureSS,
      pureDf,
      note: 'The model uses every degree of freedom, so lack of fit cannot be tested. Add more runs or use a simpler model.',
    };
  }
  const f = (lofSS / lofDf) / (pureSS / pureDf);
  const p = fTail(f, lofDf, pureDf);
  const good = !(p < 0.05);
  return {
    possible: true,
    lofSS,
    lofDf,
    pureSS,
    pureDf,
    f,
    p,
    good,
    note: good
      ? 'Lack of fit is not significant: the model describes the data well (this is what you want).'
      : 'Lack of fit IS significant: the model does not describe the data well. Try a different model, add terms, or check the odd runs in the diagnostics.',
  };
}

/** Type III sum of squares for one term: how much R² it loses when removed. */
function termSS(X: number[][], index: number, ssRes: number, refit: (cols: number[]) => number | null): number {
  const keep = X[0].map((_, j) => j).filter((j) => j !== index);
  const without = refit(keep);
  return without === null ? NaN : Math.max(0, without - ssRes);
}

export interface AnovaInput {
  /** The design matrix, including the constant column. */
  X: number[][];
  y: number[];
  terms: Pick<Term, 'label'>[];
  coefficients: number[];
  predicted: number[];
  residuals: number[];
  leverage: number[];
  xtxInv: number[][];
  /** Factor settings of each run, for the lack-of-fit test. */
  coded: number[][];
  /**
   * False for a Scheffé mixture model, which has no constant: the components
   * always add up to the whole, so the linear terms carry the mean between
   * them. When it is false the linear terms are reported as one grouped row,
   * "Linear mixture", with q − 1 degrees of freedom, which is what mixture
   * software prints and what the maths actually supports.
   */
  hasConstant?: boolean;
  /** How many of the leading terms are the linear (blending) ones. */
  linearTerms?: number;
}

/** Builds the whole ANOVA table from a fitted model. */
export function anovaOf(input: AnovaInput, refitSS: (cols: number[]) => number | null): Anova | null {
  const { X, y, terms, coefficients, predicted, residuals, leverage, xtxInv, coded } = input;
  const hasConstant = input.hasConstant !== false;
  const linearTerms = input.linearTerms ?? 0;
  const n = y.length;
  const p = terms.length;
  const dfResidual = n - p;
  if (n < 3 || p < 2 || dfResidual < 1) return null;
  const meanY = sum(y) / n;
  const ssTotal = sum(y.map((v) => (v - meanY) ** 2));
  const ssRes = sum(residuals.map((r) => r * r));
  const ssModel = Math.max(0, ssTotal - ssRes);
  const dfModel = p - 1;
  const msModel = ssModel / dfModel;
  const msRes = ssRes / dfResidual;
  const f = msRes === 0 ? Infinity : msModel / msRes;
  const pValue = fTail(f, dfModel, dfResidual);
  const se = xtxInv.map((row, i) => Math.sqrt(Math.max(0, row[i] * msRes)));
  const tCrit = tCritical(0.95, dfResidual);

  // Variance inflation, from the correlation between the model's columns.
  const vifs = terms.map((_, j) => {
    if (j === 0 && hasConstant) return NaN;
    const col = X.map((r) => r[j]);
    const others = X.map((r) => r.filter((_, k) => k !== j));
    const fit = refitColumn(others, col);
    return fit === null || fit >= 1 ? NaN : 1 / (1 - fit);
  });

  const termRows: TermRow[] = terms.map((t, i) => {
    const seI = se[i];
    const tStat = seI === 0 ? Infinity : coefficients[i] / seI;
    const pi = tTwoSided(tStat, dfResidual);
    // The first column of a model with a constant has no sum of squares of its
    // own, and neither does any single linear term of a mixture model: they
    // are only meaningful together.
    const ss = (i === 0 && hasConstant) || (!hasConstant && i < linearTerms) ? NaN : termSS(X, i, ssRes, refitSS);
    return {
      label: t.label,
      coefficient: coefficients[i],
      se: seI,
      low: coefficients[i] - tCrit * seI,
      high: coefficients[i] + tCrit * seI,
      t: tStat,
      p: pi,
      ss,
      f: Number.isFinite(ss) ? ss / msRes : NaN,
      significant: pi < 0.05,
      vif: vifs[i],
    };
  });

  // PRESS: each run predicted by a model fitted without it.
  const press = sum(residuals.map((r, i) => (leverage[i] >= 1 ? 0 : (r / (1 - leverage[i])) ** 2)));
  const predR2 = ssTotal === 0 ? NaN : 1 - press / ssTotal;
  const adjR2 = 1 - (ssRes / dfResidual) / (ssTotal / (n - 1));
  const r2 = ssTotal === 0 ? 1 : 1 - ssRes / ssTotal;

  // Adequate precision: the range of what the model predicts against its noise.
  const maxP = Math.max(...predicted);
  const minP = Math.min(...predicted);
  const meanVar = (p * msRes) / n;
  const adequatePrecision = meanVar > 0 ? (maxP - minP) / Math.sqrt(meanVar) : NaN;

  const lof = lackOfFit(y, predicted, coded, dfResidual);
  const sd = Math.sqrt(msRes);
  const cv = meanY === 0 ? NaN : (sd / Math.abs(meanY)) * 100;

  const detail = hasConstant
    ? termRows.slice(1).map((t) => ({ label: `  ${t.label}`, ss: t.ss, df: 1, ms: t.ss, f: t.f, p: t.p }))
    : termRows.slice(linearTerms).map((t) => ({ label: `  ${t.label}`, ss: t.ss, df: 1, ms: t.ss, f: t.f, p: t.p }));
  const rows: AnovaRow[] = [{ label: 'Model', ss: ssModel, df: dfModel, ms: msModel, f, p: pValue }];
  if (!hasConstant && linearTerms > 1) {
    // What the blending terms do not explain is what the linear part explains.
    const restSS = detail.reduce((a, b) => a + (Number.isFinite(b.ss) ? b.ss : 0), 0);
    const linSS = Math.max(0, ssModel - restSS);
    const linDf = linearTerms - 1;
    rows.push({
      label: '  Linear mixture',
      ss: linSS,
      df: linDf,
      ms: linSS / linDf,
      f: msRes === 0 ? Infinity : linSS / linDf / msRes,
      p: fTail(msRes === 0 ? Infinity : linSS / linDf / msRes, linDf, dfResidual),
    });
  }
  rows.push(...detail, { label: 'Residual', ss: ssRes, df: dfResidual, ms: msRes });
  if (lof.possible) {
    rows.push({ label: '  Lack of fit', ss: lof.lofSS, df: lof.lofDf, ms: lof.lofSS / lof.lofDf, f: lof.f, p: lof.p });
    rows.push({ label: '  Pure error', ss: lof.pureSS, df: lof.pureDf, ms: lof.pureSS / lof.pureDf });
  }
  rows.push({ label: 'Total', ss: ssTotal, df: n - 1, ms: NaN });

  const significant = pValue < 0.05;
  const names = termRows.slice(hasConstant ? 1 : linearTerms).filter((t) => t.significant).map((t) => t.label);
  const verdict =
    (significant
      ? `The model is significant (F = ${f.toFixed(2)}, p ${pValue < 0.0001 ? '< 0.0001' : '= ' + pValue.toFixed(4)}).`
      : `The model is not significant (p = ${pValue.toFixed(4)}): these factors do not explain the results. More runs, or different factors, are needed.`) +
    (names.length ? ` The terms that matter: ${names.join(', ')}.` : ' No single term reaches p < 0.05.') +
    (lof.possible ? ` ${lof.note}` : '') +
    (Number.isFinite(adequatePrecision)
      ? ` Adequate precision ${adequatePrecision.toFixed(1)} (above 4 means it can be used to find the optimum).`
      : '');

  return {
    rows,
    terms: termRows,
    model: { f, p: pValue, df: dfModel, ss: ssModel, ms: msModel },
    residual: { ss: ssRes, df: dfResidual, ms: msRes },
    total: { ss: ssTotal, df: n - 1 },
    r2,
    adjR2,
    predR2,
    press,
    adequatePrecision,
    sd,
    meanResponse: meanY,
    cv,
    lackOfFit: lof,
    significant,
    verdict,
  };
}

/** R² of one column against the others, for variance inflation. */
function refitColumn(X: number[][], target: number[]): number | null {
  const p = X[0]?.length ?? 0;
  const n = target.length;
  if (!p || n <= p) return null;
  const XtX: number[][] = Array.from({ length: p }, () => Array(p).fill(0));
  const Xty: number[] = Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      Xty[a] += X[i][a] * target[i];
      for (let b = 0; b < p; b++) XtX[a][b] += X[i][a] * X[i][b];
    }
  }
  const beta = solve(XtX, Xty);
  if (!beta) return null;
  const pred = X.map((row) => row.reduce((s, v, j) => s + v * beta[j], 0));
  const m = sum(target) / n;
  const ssTot = sum(target.map((v) => (v - m) ** 2));
  const ssRes = sum(target.map((v, i) => (v - pred[i]) ** 2));
  return ssTot === 0 ? null : 1 - ssRes / ssTot;
}

function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const fct = m[r][col] / m[col][col];
      for (let c = col; c <= n; c++) m[r][c] -= fct * m[col][c];
    }
  }
  return m.map((row, i) => row[n] / m[i][i]);
}

/** Externally studentized residuals, used to spot a run that does not belong. */
export function studentized(residuals: number[], leverage: number[], msRes: number, dfRes: number): number[] {
  return residuals.map((r, i) => {
    const h = Math.min(0.9999, leverage[i]);
    if (dfRes <= 1) return NaN;
    // leave-one-out variance
    const s2 = (dfRes * msRes - (r * r) / (1 - h)) / (dfRes - 1);
    return s2 > 0 ? r / Math.sqrt(s2 * (1 - h)) : NaN;
  });
}

/** How far each run pulls the model (Cook's distance). */
export function cooksDistance(residuals: number[], leverage: number[], msRes: number, p: number): number[] {
  return residuals.map((r, i) => {
    const h = Math.min(0.9999, leverage[i]);
    return (r * r * h) / (p * msRes * (1 - h) ** 2);
  });
}

/** Points for a normal probability plot of the residuals. */
export function normalPlotPoints(values: number[]): { x: number; y: number }[] {
  const sorted = [...values].filter(Number.isFinite).sort((a, b) => a - b);
  const n = sorted.length;
  if (n < 3) return [];
  const m = sum(sorted) / n;
  const s = Math.sqrt(sum(sorted.map((v) => (v - m) ** 2)) / (n - 1)) || 1;
  return sorted.map((v, i) => ({
    // Blom's plotting position, the usual choice
    x: (v - m) / s,
    y: (i + 1 - 0.375) / (n + 0.25),
  }));
}
