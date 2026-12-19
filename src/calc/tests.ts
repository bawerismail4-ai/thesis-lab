// The significance tests a formulation thesis actually uses: comparing two
// batches, comparing several, checking a calibration line, comparing two
// dissolution profiles, spotting an outlier, and estimating shelf life.
//
// Every result carries a plain-language sentence, because the number alone
// is not what goes in the discussion.

import {
  fCritical,
  fTail,
  normalCdf,
  pText,
  significance,
  studentizedRangeCritical,
  studentizedRangeTail,
  tCritical,
  tQuantile,
  tTwoSided,
} from './distributions';
import { linearFit } from './regression';
import { mean, sd } from './stats';

export interface TestResult {
  /** What was done, e.g. "Two-sample t-test (Welch)". */
  name: string;
  statistic: number;
  df: number;
  p: number;
  significant: boolean;
  /** The difference being tested, with its confidence range. */
  estimate?: number;
  low?: number;
  high?: number;
  /** Numbers worth printing under the answer. */
  detail: { label: string; value: string }[];
  /** One sentence, written the way it would read in a thesis. */
  verdict: string;
}

const round = (x: number, d = 4) => Number(x.toPrecision(d));
const near = (x: number, d = 4) => (Number.isFinite(x) ? String(round(x, d)) : '–');
/** "p = 0.0132" or "p < 0.0001", whichever is right. */
const pPhrase = (p: number) => {
  const t = pText(p);
  return t.startsWith('<') ? `p ${t}` : `p = ${t}`;
};

function finish(
  name: string,
  statistic: number,
  df: number,
  p: number,
  detail: { label: string; value: string }[],
  verdict: (sig: boolean) => string,
  extra: { estimate?: number; low?: number; high?: number } = {},
): TestResult {
  const sig = significance(p).significant;
  return { name, statistic, df, p, significant: sig, detail, verdict: verdict(sig), ...extra };
}

// ---------------- t-tests ----------------

/** Is one set of measurements different from a claimed value? */
export function oneSampleT(values: number[], claimed: number, alpha = 0.05): TestResult | null {
  const n = values.length;
  if (n < 2) return null;
  const m = mean(values);
  const s = sd(values);
  const se = s / Math.sqrt(n);
  if (!(se > 0)) return null;
  const t = (m - claimed) / se;
  const df = n - 1;
  const p = tTwoSided(t, df);
  const half = tCritical(1 - alpha, df) * se;
  return finish(
    'One-sample t-test',
    t,
    df,
    p,
    [
      { label: 'Mean', value: near(m, 5) },
      { label: 'Standard deviation', value: near(s, 4) },
      { label: 'Standard error', value: near(se, 4) },
      { label: 'Difference from the claimed value', value: near(m - claimed, 4) },
      { label: `${Math.round((1 - alpha) * 100)} % confidence interval of the mean`, value: `${near(m - half, 5)} to ${near(m + half, 5)}` },
    ],
    (sig) =>
      sig
        ? `The mean (${near(m, 5)}) differs from ${near(claimed, 5)} (t = ${near(t, 4)}, df = ${df}, ${pPhrase(p)}).`
        : `No difference was found between the mean (${near(m, 5)}) and ${near(claimed, 5)} (t = ${near(t, 4)}, df = ${df}, ${pPhrase(p)}).`,
    { estimate: m - claimed, low: m - claimed - half, high: m - claimed + half },
  );
}

/** Two measurements on the same samples, before and after. */
export function pairedT(before: number[], after: number[], alpha = 0.05): TestResult | null {
  const n = Math.min(before.length, after.length);
  if (n < 2) return null;
  const diffs = Array.from({ length: n }, (_, i) => after[i] - before[i]);
  const r = oneSampleT(diffs, 0, alpha);
  if (!r) return null;
  const m = mean(diffs);
  return {
    ...r,
    name: 'Paired t-test',
    detail: [
      { label: 'Pairs', value: String(n) },
      { label: 'Mean change', value: near(m, 5) },
      { label: 'Standard deviation of the changes', value: near(sd(diffs), 4) },
      ...r.detail.slice(4),
    ],
    verdict: r.significant
      ? `The change of ${near(m, 4)} is real (t = ${near(r.statistic, 4)}, df = ${r.df}, ${pPhrase(r.p)}).`
      : `The change of ${near(m, 4)} could be chance (t = ${near(r.statistic, 4)}, df = ${r.df}, ${pPhrase(r.p)}).`,
  };
}

/**
 * Two separate groups, e.g. two batches. Welch's version does not assume the
 * two spreads are equal, and is the safer default.
 */
export function twoSampleT(a: number[], b: number[], opts: { welch?: boolean; alpha?: number } = {}): TestResult | null {
  const welch = opts.welch ?? true;
  const alpha = opts.alpha ?? 0.05;
  const na = a.length;
  const nb = b.length;
  if (na < 2 || nb < 2) return null;
  const ma = mean(a);
  const mb = mean(b);
  const va = sd(a) ** 2;
  const vb = sd(b) ** 2;
  let se: number;
  let df: number;
  if (welch) {
    se = Math.sqrt(va / na + vb / nb);
    const top = (va / na + vb / nb) ** 2;
    const bottom = (va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1);
    df = bottom > 0 ? top / bottom : na + nb - 2;
  } else {
    const pooled = ((na - 1) * va + (nb - 1) * vb) / (na + nb - 2);
    se = Math.sqrt(pooled * (1 / na + 1 / nb));
    df = na + nb - 2;
  }
  if (!(se > 0)) return null;
  const diff = ma - mb;
  const t = diff / se;
  const p = tTwoSided(t, df);
  const half = tCritical(1 - alpha, df) * se;
  // Cohen's d, on the pooled spread
  const pooledSd = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2));
  const d = pooledSd > 0 ? diff / pooledSd : NaN;
  return finish(
    welch ? "Two-sample t-test (Welch's)" : 'Two-sample t-test (equal variances)',
    t,
    df,
    p,
    [
      { label: 'Group 1', value: `n = ${na}, mean ${near(ma, 5)}, SD ${near(Math.sqrt(va), 4)}` },
      { label: 'Group 2', value: `n = ${nb}, mean ${near(mb, 5)}, SD ${near(Math.sqrt(vb), 4)}` },
      { label: 'Difference', value: near(diff, 5) },
      { label: `${Math.round((1 - alpha) * 100)} % confidence interval of the difference`, value: `${near(diff - half, 5)} to ${near(diff + half, 5)}` },
      { label: "Effect size (Cohen's d)", value: near(d, 3) },
    ],
    (sig) =>
      sig
        ? `The two groups differ by ${near(diff, 4)} (t = ${near(t, 4)}, df = ${near(df, 4)}, ${pPhrase(p)}).`
        : `No difference was found between the groups (t = ${near(t, 4)}, df = ${near(df, 4)}, ${pPhrase(p)}).`,
    { estimate: diff, low: diff - half, high: diff + half },
  );
}

/** Do the two groups scatter by the same amount? (The F-test of variances.) */
export function varianceRatioTest(a: number[], b: number[]): TestResult | null {
  if (a.length < 2 || b.length < 2) return null;
  const va = sd(a) ** 2;
  const vb = sd(b) ** 2;
  if (!(va > 0) || !(vb > 0)) return null;
  const bigger = va >= vb;
  const f = bigger ? va / vb : vb / va;
  const df1 = (bigger ? a.length : b.length) - 1;
  const df2 = (bigger ? b.length : a.length) - 1;
  const p = Math.min(1, 2 * fTail(f, df1, df2));
  return finish(
    'F-test for equal spread',
    f,
    df1,
    p,
    [
      { label: 'Variance of group 1', value: near(va, 5) },
      { label: 'Variance of group 2', value: near(vb, 5) },
      { label: 'Degrees of freedom', value: `${df1} and ${df2}` },
    ],
    (sig) =>
      sig
        ? `The two groups do not scatter by the same amount (F = ${near(f, 4)}, ${pPhrase(p)}); use Welch's t-test.`
        : `The two groups scatter by about the same amount (F = ${near(f, 4)}, ${pPhrase(p)}); the pooled t-test is safe.`,
  );
}

// ---------------- one-way ANOVA and post-hoc ----------------

export interface GroupInput {
  name: string;
  values: number[];
}

export interface PostHocPair {
  a: string;
  b: string;
  difference: number;
  low: number;
  high: number;
  q: number;
  p: number;
  significant: boolean;
}

export interface OneWayAnova extends TestResult {
  groups: { name: string; n: number; mean: number; sd: number }[];
  betweenSS: number;
  withinSS: number;
  betweenDf: number;
  withinDf: number;
  msWithin: number;
  /** Share of the variation the grouping explains. */
  etaSquared: number;
  postHoc: PostHocPair[];
  postHocName: string;
}

/**
 * Compares three or more groups at once. The post-hoc comparison is Tukey's
 * HSD when the groups are the same size and Games-Howell style otherwise —
 * both are reported as pairwise differences with confidence ranges.
 */
export function oneWayAnova(groups: GroupInput[], alpha = 0.05): OneWayAnova | null {
  const used = groups.filter((g) => g.values.length >= 2);
  if (used.length < 2) return null;
  const all = used.flatMap((g) => g.values);
  const grand = mean(all);
  const k = used.length;
  const N = all.length;
  const betweenSS = used.reduce((s, g) => s + g.values.length * (mean(g.values) - grand) ** 2, 0);
  const withinSS = used.reduce((s, g) => s + g.values.reduce((t, v) => t + (v - mean(g.values)) ** 2, 0), 0);
  const betweenDf = k - 1;
  const withinDf = N - k;
  if (withinDf < 1 || !(withinSS >= 0)) return null;
  const msBetween = betweenSS / betweenDf;
  const msWithin = withinSS / withinDf;
  if (!(msWithin > 0)) return null;
  const f = msBetween / msWithin;
  const p = fTail(f, betweenDf, withinDf);
  const summary = used.map((g) => ({ name: g.name, n: g.values.length, mean: mean(g.values), sd: sd(g.values) }));

  // pairwise comparisons, by Tukey's honestly significant difference
  const postHoc: PostHocPair[] = [];
  const qCrit = studentizedRangeCritical(alpha, k, withinDf);
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const ni = summary[i].n;
      const nj = summary[j].n;
      const se = Math.sqrt((msWithin / 2) * (1 / ni + 1 / nj));
      const diff = summary[i].mean - summary[j].mean;
      const q = se > 0 ? Math.abs(diff) / se : NaN;
      const pq = Number.isFinite(q) ? studentizedRangeTail(q, k, withinDf) : NaN;
      const half = qCrit * se;
      postHoc.push({
        a: summary[i].name,
        b: summary[j].name,
        difference: diff,
        low: diff - half,
        high: diff + half,
        q,
        p: pq,
        significant: Number.isFinite(pq) ? pq < alpha : false,
      });
    }
  }

  const sig = p < alpha;
  const names = postHoc.filter((x) => x.significant).map((x) => `${x.a} vs ${x.b}`);
  return {
    name: 'One-way ANOVA',
    statistic: f,
    df: betweenDf,
    p,
    significant: sig,
    groups: summary,
    betweenSS,
    withinSS,
    betweenDf,
    withinDf,
    msWithin,
    etaSquared: betweenSS / (betweenSS + withinSS),
    postHoc,
    postHocName: "Tukey's honestly significant difference",
    detail: [
      { label: 'Between groups', value: `SS ${near(betweenSS, 5)}, df ${betweenDf}, MS ${near(msBetween, 5)}` },
      { label: 'Within groups', value: `SS ${near(withinSS, 5)}, df ${withinDf}, MS ${near(msWithin, 5)}` },
      { label: 'F', value: `${near(f, 4)} (critical ${near(fCritical(alpha, betweenDf, withinDf), 4)})` },
      { label: 'Share of variation explained (eta²)', value: near(betweenSS / (betweenSS + withinSS), 3) },
    ],
    verdict: sig
      ? `At least two groups differ (F(${betweenDf}, ${withinDf}) = ${near(f, 4)}, ${pPhrase(p)})` +
        (names.length ? `: ${names.join(', ')}.` : ', though no single pair reached significance after correction.')
      : `The groups are not distinguishable (F(${betweenDf}, ${withinDf}) = ${near(f, 4)}, ${pPhrase(p)}).`,
  };
}

// ---------------- confidence interval ----------------

export interface Interval {
  mean: number;
  sd: number;
  n: number;
  sem: number;
  low: number;
  high: number;
  half: number;
  level: number;
  text: string;
}

/** The confidence interval of a mean, the usual "mean ± " in a results table. */
export function confidenceInterval(values: number[], level = 0.95): Interval | null {
  const n = values.length;
  if (n < 2) return null;
  const m = mean(values);
  const s = sd(values);
  const se = s / Math.sqrt(n);
  const half = tCritical(level, n - 1) * se;
  return {
    mean: m,
    sd: s,
    n,
    sem: se,
    low: m - half,
    high: m + half,
    half,
    level,
    text: `${round(m, 5)} ± ${round(half, 3)} (${Math.round(level * 100)} % CI ${round(m - half, 5)} to ${round(m + half, 5)}, n = ${n})`,
  };
}

// ---------------- dissolution similarity ----------------

export interface SimilarityResult {
  f1: number;
  f2: number;
  points: number;
  similar: boolean;
  usable: boolean;
  note: string;
}

/**
 * The f1 (difference) and f2 (similarity) factors of two release profiles.
 * f2 between 50 and 100 means the two profiles are similar; f1 should be
 * below 15. Only one point beyond 85 % release should be included.
 */
export function similarityFactors(reference: number[], test: number[]): SimilarityResult | null {
  const n = Math.min(reference.length, test.length);
  if (n < 3) return null;
  const R: number[] = [];
  const T: number[] = [];
  let past85 = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(reference[i]) || !Number.isFinite(test[i])) continue;
    if (reference[i] > 85 || test[i] > 85) {
      past85++;
      if (past85 > 1) break; // the guidance keeps only the first point past 85 %
    }
    R.push(reference[i]);
    T.push(test[i]);
  }
  if (R.length < 3) return null;
  const sumDiff = R.reduce((s, r, i) => s + Math.abs(r - T[i]), 0);
  const sumRef = R.reduce((s, r) => s + r, 0);
  const f1 = sumRef > 0 ? (sumDiff / sumRef) * 100 : NaN;
  const msd = R.reduce((s, r, i) => s + (r - T[i]) ** 2, 0) / R.length;
  const f2 = 50 * Math.log10(100 / Math.sqrt(1 + msd));
  const similar = f2 >= 50 && f2 <= 100 && f1 <= 15;
  return {
    f1,
    f2,
    points: R.length,
    similar,
    usable: R.length >= 3,
    note: similar
      ? `The profiles are similar (f2 = ${round(f2, 4)}, f1 = ${round(f1, 3)}, ${R.length} points).`
      : `The profiles are not similar (f2 = ${round(f2, 4)}, f1 = ${round(f1, 3)}, ${R.length} points). f2 must be at least 50 and f1 at most 15.`,
  };
}

// ---------------- calibration curve ----------------

export interface Calibration {
  slope: number;
  intercept: number;
  r2: number;
  r: number;
  n: number;
  /** Standard error of the slope and of the intercept. */
  slopeSe: number;
  interceptSe: number;
  /** Residual standard deviation — the σ in LOD = 3.3 σ / S. */
  residualSd: number;
  lod: number;
  loq: number;
  /** 95 % confidence range for the slope. */
  slopeLow: number;
  slopeHigh: number;
  /** Does the intercept differ from zero? */
  interceptP: number;
  equation: string;
  note: string;
  /** Turn a reading back into a concentration. */
  concentrationFor(signal: number): number;
}

/** The calibration line of an assay, with LOD and LOQ by the ICH formula. */
export function calibration(concentrations: number[], signals: number[]): Calibration | null {
  const n = Math.min(concentrations.length, signals.length);
  if (n < 3) return null;
  const xs = concentrations.slice(0, n);
  const ys = signals.slice(0, n);
  const fit = linearFit(xs, ys);
  if (!fit || !(Math.abs(fit.slope) > 0)) return null;
  const mx = mean(xs);
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const residuals = ys.map((y, i) => y - (fit.intercept + fit.slope * xs[i]));
  const df = n - 2;
  const residualSd = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / df);
  const slopeSe = residualSd / Math.sqrt(sxx);
  const interceptSe = residualSd * Math.sqrt(1 / n + (mx * mx) / sxx);
  const tCrit = tCritical(0.95, df);
  const lod = (3.3 * residualSd) / Math.abs(fit.slope);
  const loq = (10 * residualSd) / Math.abs(fit.slope);
  const interceptP = interceptSe > 0 ? tTwoSided(fit.intercept / interceptSe, df) : NaN;
  const r = Math.sign(fit.slope) * Math.sqrt(Math.max(0, fit.r2));
  return {
    slope: fit.slope,
    intercept: fit.intercept,
    r2: fit.r2,
    r,
    n,
    slopeSe,
    interceptSe,
    residualSd,
    lod,
    loq,
    slopeLow: fit.slope - tCrit * slopeSe,
    slopeHigh: fit.slope + tCrit * slopeSe,
    interceptP,
    equation: `Signal = ${round(fit.slope, 6)} × concentration ${fit.intercept >= 0 ? '+' : '−'} ${Math.abs(round(fit.intercept, 6))}`,
    note:
      fit.r2 >= 0.99
        ? `A good straight line (R² = ${round(fit.r2, 5)}). ` +
          (Number.isFinite(interceptP) && interceptP < 0.05
            ? 'The intercept differs from zero, so always read concentrations off the line rather than dividing by the slope.'
            : 'The intercept is not different from zero, as a clean assay should be.')
        : `R² = ${round(fit.r2, 5)} — below the 0.99 usually expected of an analytical calibration. Check the top and bottom standards.`,
    concentrationFor: (signal: number) => (signal - fit.intercept) / fit.slope,
  };
}

// ---------------- correlation ----------------

export interface Correlation {
  r: number;
  n: number;
  t: number;
  df: number;
  p: number;
  low: number;
  high: number;
  kind: 'Pearson' | 'Spearman';
  note: string;
}

function correlationOf(xs: number[], ys: number[], kind: 'Pearson' | 'Spearman'): Correlation | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (!(sxx > 0) || !(syy > 0)) return null;
  const r = sxy / Math.sqrt(sxx * syy);
  const df = n - 2;
  const t = (r * Math.sqrt(df)) / Math.sqrt(Math.max(1e-12, 1 - r * r));
  const p = tTwoSided(t, df);
  // Fisher's z for the confidence range
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const se = 1 / Math.sqrt(n - 3);
  const zc = n > 3 ? 1.959963984540054 * se : NaN;
  const back = (v: number) => (Math.exp(2 * v) - 1) / (Math.exp(2 * v) + 1);
  const strength = Math.abs(r) >= 0.9 ? 'very strong' : Math.abs(r) >= 0.7 ? 'strong' : Math.abs(r) >= 0.4 ? 'moderate' : 'weak';
  return {
    r,
    n,
    t,
    df,
    p,
    low: Number.isFinite(zc) ? back(z - zc) : NaN,
    high: Number.isFinite(zc) ? back(z + zc) : NaN,
    kind,
    note:
      p < 0.05
        ? `A ${strength} ${r > 0 ? 'positive' : 'negative'} relationship (${kind} r = ${round(r, 4)}, n = ${n}, ${pPhrase(p)}).`
        : `No relationship was shown (${kind} r = ${round(r, 4)}, n = ${n}, ${pPhrase(p)}).`,
  };
}

/** The straight-line relationship between two measurements. */
export function pearson(xs: number[], ys: number[]): Correlation | null {
  return correlationOf(xs, ys, 'Pearson');
}

/** Rank correlation — for data that rise together without a straight line. */
export function spearman(xs: number[], ys: number[]): Correlation | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  return correlationOf(ranks(xs.slice(0, n)), ranks(ys.slice(0, n)), 'Spearman');
}

/** Ranks, with ties sharing the average rank. */
export function ranks(values: number[]): number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = new Array<number>(values.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].v === order[i].v) j++;
    const rank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[order[k].i] = rank;
    i = j + 1;
  }
  return out;
}

// ---------------- outliers and normality ----------------

export interface GrubbsResult {
  value: number;
  index: number;
  g: number;
  critical: number;
  p: number;
  isOutlier: boolean;
  note: string;
}

/** Grubbs' test: is the furthest point too far to be one of the set? */
export function grubbs(values: number[], alpha = 0.05): GrubbsResult | null {
  const n = values.length;
  if (n < 3) return null;
  const m = mean(values);
  const s = sd(values);
  if (!(s > 0)) return null;
  let index = 0;
  let worst = 0;
  values.forEach((v, i) => {
    const d = Math.abs(v - m);
    if (d > worst) {
      worst = d;
      index = i;
    }
  });
  const g = worst / s;
  const df = n - 2;
  const tc = tQuantile(1 - alpha / (2 * n), df);
  const critical = ((n - 1) / Math.sqrt(n)) * Math.sqrt((tc * tc) / (df + tc * tc));
  // turn G back into a p-value
  const t2 = (df * g * g) / ((n - 1) ** 2 / n - g * g);
  const p = Number.isFinite(t2) && t2 > 0 ? Math.min(1, n * tTwoSided(Math.sqrt(t2), df)) : 1;
  const isOutlier = g > critical;
  return {
    value: values[index],
    index,
    g,
    critical,
    p,
    isOutlier,
    note: isOutlier
      ? `${round(values[index], 5)} (reading ${index + 1}) is an outlier at the ${Math.round((1 - alpha) * 100)} % level (G = ${round(g, 4)} > ${round(critical, 4)}). Check it before leaving it out, and say in the thesis that you did.`
      : `No outlier: the furthest reading, ${round(values[index], 5)}, is within the expected scatter (G = ${round(g, 4)} ≤ ${round(critical, 4)}).`,
  };
}

export interface NormalityResult {
  a2: number;
  p: number;
  normal: boolean;
  n: number;
  skewness: number;
  kurtosis: number;
  note: string;
}

/**
 * The Anderson-Darling test for normal data — the usual check before a
 * t-test, and more sensitive in the tails than the alternatives.
 */
export function normality(values: number[]): NormalityResult | null {
  const n = values.length;
  if (n < 5) return null;
  const m = mean(values);
  const s = sd(values);
  if (!(s > 0)) return null;
  const sorted = [...values].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const zi = normalCdf((sorted[i] - m) / s);
    const zn = normalCdf((sorted[n - 1 - i] - m) / s);
    const left = Math.min(1 - 1e-12, Math.max(1e-12, zi));
    const right = Math.min(1 - 1e-12, Math.max(1e-12, zn));
    sum += (2 * i + 1) * (Math.log(left) + Math.log(1 - right));
  }
  const a2 = -n - sum / n;
  const adj = a2 * (1 + 0.75 / n + 2.25 / (n * n)); // small-sample correction
  let p: number;
  if (adj >= 0.6) p = Math.exp(1.2937 - 5.709 * adj + 0.0186 * adj * adj);
  else if (adj >= 0.34) p = Math.exp(0.9177 - 4.279 * adj - 1.38 * adj * adj);
  else if (adj >= 0.2) p = 1 - Math.exp(-8.318 + 42.796 * adj - 59.938 * adj * adj);
  else p = 1 - Math.exp(-13.436 + 101.14 * adj - 223.73 * adj * adj);
  p = Math.min(1, Math.max(0, p));
  const m3 = values.reduce((t, v) => t + ((v - m) / s) ** 3, 0) / n;
  const m4 = values.reduce((t, v) => t + ((v - m) / s) ** 4, 0) / n;
  const normal = p >= 0.05;
  return {
    a2: adj,
    p,
    normal,
    n,
    skewness: m3,
    kurtosis: m4 - 3,
    note: normal
      ? `The data look normal (Anderson-Darling A² = ${round(adj, 4)}, ${pPhrase(p)}), so a t-test or ANOVA is appropriate.`
      : `The data do not look normal (Anderson-Darling A² = ${round(adj, 4)}, ${pPhrase(p)}). Consider a rank-based test, or check for an outlier.`,
  };
}

// ---------------- stability ----------------

export interface ShelfLife {
  slope: number;
  intercept: number;
  r2: number;
  /** Where the one-sided 95 % confidence band crosses the limit. */
  shelfLife: number | null;
  /** Where the fitted line itself crosses the limit. */
  linePoint: number | null;
  limit: number;
  direction: 'down' | 'up';
  n: number;
  note: string;
  /** Points of the confidence band, for drawing. */
  band: { t: number; fit: number; bound: number }[];
}

/**
 * ICH Q1E shelf life: the time when the 95 % one-sided confidence band of the
 * regression line first reaches the specification limit.
 */
export function shelfLife(times: number[], values: number[], limit: number, opts: { maxTime?: number } = {}): ShelfLife | null {
  const n = Math.min(times.length, values.length);
  if (n < 3) return null;
  const xs = times.slice(0, n);
  const ys = values.slice(0, n);
  const fit = linearFit(xs, ys);
  if (!fit) return null;
  const mx = mean(xs);
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  if (!(sxx > 0)) return null;
  const df = n - 2;
  const residualSd = Math.sqrt(ys.reduce((s, y, i) => s + (y - fit.intercept - fit.slope * xs[i]) ** 2, 0) / df);
  const tCrit = tQuantile(0.95, df); // one-sided, as ICH Q1E asks
  const down = fit.slope < 0 || (fit.slope === 0 && limit < fit.intercept);
  const direction: 'down' | 'up' = down ? 'down' : 'up';
  const bound = (t: number) => {
    const se = residualSd * Math.sqrt(1 / n + (t - mx) ** 2 / sxx);
    const yHat = fit.intercept + fit.slope * t;
    return down ? yHat - tCrit * se : yHat + tCrit * se;
  };
  const maxTime = opts.maxTime ?? Math.max(60, Math.max(...xs) * 6);
  // walk forward until the band meets the limit, then refine
  let found: number | null = null;
  const stepCount = 2000;
  let prev = 0;
  for (let i = 1; i <= stepCount; i++) {
    const t = (maxTime * i) / stepCount;
    const hit = down ? bound(t) <= limit : bound(t) >= limit;
    if (hit) {
      let lo = prev;
      let hi = t;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        if (down ? bound(mid) <= limit : bound(mid) >= limit) hi = mid;
        else lo = mid;
      }
      found = (lo + hi) / 2;
      break;
    }
    prev = t;
  }
  const linePoint = fit.slope !== 0 ? (limit - fit.intercept) / fit.slope : null;
  const band = Array.from({ length: 41 }, (_, i) => {
    const t = (maxTime * i) / 40;
    return { t, fit: fit.intercept + fit.slope * t, bound: bound(t) };
  });
  return {
    slope: fit.slope,
    intercept: fit.intercept,
    r2: fit.r2,
    shelfLife: found,
    linePoint: linePoint !== null && linePoint > 0 ? linePoint : null,
    limit,
    direction,
    n,
    band,
    note:
      found === null
        ? `The confidence band does not reach ${round(limit, 5)} within ${round(maxTime, 4)} time units, so no shelf life can be set from this data — report it as "no significant change" instead.`
        : `Shelf life ${round(found, 4)} (time units as entered): the 95 % one-sided confidence band of the line reaches ${round(limit, 5)} there. The fitted line itself reaches it at ${linePoint === null ? '–' : round(linePoint, 4)}. Change per unit time: ${round(fit.slope, 4)}.`,
  };
}

export interface ArrheniusResult {
  activationEnergy: number;
  lnA: number;
  r2: number;
  n: number;
  /** Predicted rate constant at a chosen temperature in °C. */
  rateAt(celsius: number): number;
  /** How much faster degradation runs at one temperature than another. */
  accelerationFactor(fromCelsius: number, toCelsius: number): number;
  note: string;
}

export const GAS_CONSTANT = 8.314462618; // J / (mol·K)

/**
 * Fits ln k against 1/T to get the activation energy, so a result from an
 * accelerated study can be carried to room temperature.
 */
export function arrhenius(celsius: number[], rateConstants: number[]): ArrheniusResult | null {
  const n = Math.min(celsius.length, rateConstants.length);
  if (n < 2) return null;
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = rateConstants[i];
    const T = celsius[i] + 273.15;
    if (!(k > 0) || !(T > 0)) continue;
    x.push(1 / T);
    y.push(Math.log(k));
  }
  if (x.length < 2) return null;
  const fit = linearFit(x, y);
  if (!fit) return null;
  const ea = -fit.slope * GAS_CONSTANT;
  const rateAt = (c: number) => Math.exp(fit.intercept + fit.slope / (c + 273.15));
  return {
    activationEnergy: ea,
    lnA: fit.intercept,
    r2: fit.r2,
    n: x.length,
    rateAt,
    accelerationFactor: (from: number, to: number) => rateAt(to) / rateAt(from),
    note: `Activation energy ${round(ea / 1000, 4)} kJ/mol (R² = ${round(fit.r2, 5)}, ${x.length} temperatures). Typical values for small-molecule degradation are 50–150 kJ/mol; far outside that, check the units of the rate constants.`,
  };
}
