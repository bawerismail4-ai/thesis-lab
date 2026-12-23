/**
 * Is this shelf life allowed to mean what it looks like it means?
 *
 * A shelf life is the most consequential number a formulation thesis
 * produces. It is also the easiest one to produce wrongly: the arithmetic
 * will run on one batch sampled five times and hand back "24 months" with a
 * confidence band drawn around it, looking exactly like a real answer.
 *
 * ICH Q1E is unusually specific about what has to be true first, so unlike
 * the f2 conditions - where the guidance is silent on batch count and the app
 * has to raise it - here the app is simply reading the guidance back.
 *
 * WHAT Q1E ACTUALLY REQUIRES
 *
 *   Three batches.  Stability data on at least three primary batches
 *                   (ICH Q1A(R2) 2.1.3; Q1E 2.1). One batch characterises
 *                   that batch, not the product.
 *
 *   Poolability.    Before data from several batches are combined, test
 *                   whether the batches behave alike - equality of slopes
 *                   first, then of intercepts - by analysis of covariance at
 *                   a significance level of 0.25 (Q1E 2.2.2, Appendix 2.2).
 *                   The level is deliberately high, not a typo: with three
 *                   batches the test has little power, so 0.05 would pass
 *                   almost anything.
 *
 *   The shortest.   Where the batches cannot be combined, the shelf life is
 *                   the SHORTEST of the individual estimates, not the
 *                   average and not the pooled line (Q1E 2.2).
 *
 *   Extrapolation.  A proposed shelf life may be up to twice, but not more
 *                   than twelve months beyond, the period covered by
 *                   long-term data (Q1E 2.5, Appendix A).
 *
 * The app reports each of these and never refuses to compute. A student whose
 * work genuinely has one batch needs to see the number and the sentence that
 * says what it is worth - not an error message.
 */

import { fTail, pText, tQuantile } from './distributions';
import { linearFit } from './regression';
import { mean } from './stats';

const Q1A = 'ICH Q1A(R2), Stability Testing of New Drug Substances and Products, 2.1.3';
const Q1E_POOL = 'ICH Q1E, Evaluation for Stability Data, 2.2.2 and Appendix 2.2';
const Q1E_SHORTEST = 'ICH Q1E, Evaluation for Stability Data, 2.2';
const Q1E_EXTRAP = 'ICH Q1E, Evaluation for Stability Data, 2.5 and Appendix A';

/** The significance level Q1E sets for the poolability tests. Not 0.05. */
export const POOL_ALPHA = 0.25;

export type ConditionState = 'met' | 'failed' | 'unknown' | 'caution';

export interface StabilityCondition {
  name: string;
  state: ConditionState;
  detail: string;
  source?: string;
  /** An English clause for the generated sentence. */
  say?: string;
}

/** One batch's readings through time. */
export interface BatchSeries {
  label: string;
  times: number[];
  values: number[];
}

export interface PoolTest {
  /** F, its degrees of freedom and the p-value, for slopes then intercepts. */
  slopes: { F: number; df1: number; df2: number; p: number } | null;
  intercepts: { F: number; df1: number; df2: number; p: number } | null;
  /** What Q1E says to do with the result. */
  verdict: 'poolAll' | 'poolSlopesOnly' | 'doNotPool' | 'tooFew';
  message: string;
}

/**
 * The analysis of covariance Q1E Appendix 2.2 describes.
 *
 * Three nested models, each a little more constrained than the last:
 *
 *   1  every batch its own slope and intercept
 *   2  one slope shared, intercepts free
 *   3  one line for everything
 *
 * The step from 1 to 2 tests whether the slopes really differ; the step from
 * 2 to 3 tests the intercepts. Each is an F test on the extra residual sum of
 * squares the constraint costs.
 */
export function poolability(batches: BatchSeries[], alpha = POOL_ALPHA): PoolTest {
  const usable = batches.filter((b) => pairs(b).length >= 3);
  const k = usable.length;
  if (k < 2) {
    return {
      slopes: null,
      intercepts: null,
      verdict: 'tooFew',
      message:
        k === 1
          ? 'Only one batch has three or more time points, so there is nothing to pool.'
          : 'No batch has three or more time points.',
    };
  }

  const N = usable.reduce((s, b) => s + pairs(b).length, 0);

  // Model 1: each batch on its own.
  let sse1 = 0;
  for (const b of usable) {
    const p = pairs(b);
    const fit = linearFit(p.map((q) => q.x), p.map((q) => q.y));
    if (!fit) return failed('A batch\u2019s time points are all the same, so no line can be fitted to it.');
    sse1 += p.reduce((s, q) => s + (q.y - fit.intercept - fit.slope * q.x) ** 2, 0);
  }
  const df1 = N - 2 * k;

  // A perfect fit has no residual to test against, and F becomes 0/0. Real
  // assay data never does this - it arrives when someone pastes idealised
  // numbers, or the same column twice - so say so rather than return NaN
  // dressed up as a p-value.
  const spread = (() => {
    const ys = usable.flatMap((b) => pairs(b).map((q) => q.y));
    const my = mean(ys);
    return ys.reduce((s, y) => s + (y - my) ** 2, 0);
  })();
  if (!(sse1 > spread * 1e-10)) {
    return failed(
      'These readings sit exactly on their lines, with nothing left over. Real assay data always scatters a little, so there is nothing here for the test to measure against — check whether the numbers are measured or worked out.',
    );
  }

  // Model 2: one slope, separate intercepts. The common slope is the
  // within-batch pooled slope: sum of each batch's Sxy over sum of Sxx.
  let sxy = 0;
  let sxx = 0;
  for (const b of usable) {
    const p = pairs(b);
    const mx = mean(p.map((q) => q.x));
    const my = mean(p.map((q) => q.y));
    sxy += p.reduce((s, q) => s + (q.x - mx) * (q.y - my), 0);
    sxx += p.reduce((s, q) => s + (q.x - mx) ** 2, 0);
  }
  if (!(sxx > 0)) return failed('Every reading is at the same time point, so no slope can be fitted.');
  const common = sxy / sxx;
  let sse2 = 0;
  for (const b of usable) {
    const p = pairs(b);
    const mx = mean(p.map((q) => q.x));
    const my = mean(p.map((q) => q.y));
    const intercept = my - common * mx; // each batch keeps its own level
    sse2 += p.reduce((s, q) => s + (q.y - intercept - common * q.x) ** 2, 0);
  }
  const df2 = N - k - 1;

  // Model 3: one line for the lot.
  const all = usable.flatMap(pairs);
  const fitAll = linearFit(all.map((q) => q.x), all.map((q) => q.y));
  if (!fitAll) return failed('No single line can be fitted to the batches together.');
  const sse3 = all.reduce((s, q) => s + (q.y - fitAll.intercept - fitAll.slope * q.x) ** 2, 0);
  const df3 = N - 2;

  const slopeTest = fTest(sse2 - sse1, df2 - df1, sse1, df1);
  if (!slopeTest) {
    return failed(
      'There are not enough time points left over to test whether the batches behave alike. Q1E\u2019s test needs more than two readings per batch.',
    );
  }

  if (slopeTest.p < alpha) {
    return {
      slopes: slopeTest,
      intercepts: null,
      verdict: 'doNotPool',
      message:
        `The batches lose content at different rates (F = ${round(slopeTest.F)}, ${pText(slopeTest.p)}, ` +
        `below the ${alpha} that Q1E sets for this test), so their data may not be combined. ` +
        'The shelf life is the shortest of the individual batch estimates.',
    };
  }

  const interceptTest = fTest(sse3 - sse2, df2 === df3 ? 1 : df3 - df2, sse2, df2);
  if (interceptTest && interceptTest.p < alpha) {
    return {
      slopes: slopeTest,
      intercepts: interceptTest,
      verdict: 'poolSlopesOnly',
      message:
        `The batches lose content at the same rate (${pText(slopeTest.p)}) but start from different levels ` +
        `(${pText(interceptTest.p)}). Q1E allows the slopes to be combined while each batch keeps its own ` +
        'intercept; the shelf life is then taken from the worst-placed batch.',
    };
  }

  return {
    slopes: slopeTest,
    intercepts: interceptTest,
    verdict: 'poolAll',
    message:
      `The batches behave alike \u2014 same rate (${pText(slopeTest.p)})` +
      (interceptTest ? ` and same starting level (${pText(interceptTest.p)})` : '') +
      `, both above the ${alpha} Q1E sets \u2014 so the data may be combined into one line.`,
  };
}

function pairs(b: BatchSeries): { x: number; y: number }[] {
  const n = Math.min(b.times.length, b.values.length);
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (Number.isFinite(b.times[i]) && Number.isFinite(b.values[i])) {
      out.push({ x: b.times[i], y: b.values[i] });
    }
  }
  return out;
}

function fTest(extraSS: number, extraDf: number, sse: number, df: number) {
  if (extraDf <= 0 || df <= 0 || !(sse > 0)) return null;
  const F = (extraSS / extraDf) / (sse / df);
  if (!Number.isFinite(F) || F < 0) return null;
  return { F, df1: extraDf, df2: df, p: fTail(F, extraDf, df) };
}

function failed(message: string): PoolTest {
  return { slopes: null, intercepts: null, verdict: 'tooFew', message };
}

function round(x: number, places = 2): number {
  return Number(x.toFixed(places));
}

/** The shelf life of one batch, by the same one-sided band Q1E uses. */
export function batchShelfLife(b: BatchSeries, limit: number): number | null {
  const p = pairs(b);
  if (p.length < 3) return null;
  const xs = p.map((q) => q.x);
  const ys = p.map((q) => q.y);
  const fit = linearFit(xs, ys);
  if (!fit) return null;
  const n = p.length;
  const mx = mean(xs);
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  if (!(sxx > 0)) return null;
  const df = n - 2;
  if (df <= 0) return null;
  const sd = Math.sqrt(ys.reduce((s, y, i) => s + (y - fit.intercept - fit.slope * xs[i]) ** 2, 0) / df);
  const t = tQuantile(0.95, df);
  const down = fit.slope < 0 || (fit.slope === 0 && limit < fit.intercept);
  const bound = (x: number) => {
    const se = sd * Math.sqrt(1 / n + (x - mx) ** 2 / sxx);
    const y = fit.intercept + fit.slope * x;
    return down ? y - t * se : y + t * se;
  };
  if (down ? bound(0) <= limit : bound(0) >= limit) return 0;
  const max = Math.max(60, Math.max(...xs) * 6);
  let lo = 0;
  let hi = max;
  if (!(down ? bound(max) <= limit : bound(max) >= limit)) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (down ? bound(mid) <= limit : bound(mid) >= limit) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface StabilityInput {
  /** How many independent batches the data came from. 0 means unstated. */
  batches: number;
  /** The longest time actually measured, in months. */
  lastObserved: number;
  /** What the arithmetic produced, in months. */
  shelfLife: number | null;
  /** When several batches were entered separately. */
  pooled?: PoolTest;
  /** Each batch's own shelf life, when they were entered separately. */
  individual?: { label: string; months: number | null }[];
}

export interface StabilityVerdict {
  conditions: StabilityCondition[];
  /** False when the number should not be reported as a shelf life. */
  usable: boolean;
  headline: string;
  /** What to write beside the shelf life. */
  sentence: string;
  /** The longest shelf life Q1E's extrapolation rule allows from this data. */
  allowed: number | null;
}

export function judgeStability(input: StabilityInput): StabilityVerdict {
  const c: StabilityCondition[] = [];
  const { batches, lastObserved } = input;
  const pool = input.pooled;

  // Where the batches could not be combined, the number anyone may report is
  // the shortest individual shelf life, not the pooled line - so that is also
  // the number the extrapolation rule has to be applied to. Judging the
  // pooled figure here would wave through an answer nobody is allowed to use.
  const cannotPool = !!pool && (pool.verdict === 'doNotPool' || pool.verdict === 'poolSlopesOnly');
  const shortest = cannotPool
    ? (input.individual ?? [])
        .filter((b): b is { label: string; months: number } => b.months !== null)
        .sort((a, z) => a.months - z.months)[0]
    : undefined;
  const shelfLife = shortest ? shortest.months : input.shelfLife;

  // 1. Three batches.
  if (batches === 0) {
    c.push({
      name: 'At least three batches',
      state: 'unknown',
      detail: 'Say how many independent batches these readings came from.',
      source: Q1A,
    });
  } else if (batches >= 3) {
    c.push({
      name: 'At least three batches',
      state: 'met',
      detail: `${batches} independent batches.`,
      source: Q1A,
    });
  } else {
    c.push({
      name: 'At least three batches',
      state: 'failed',
      detail:
        `${batches} ${batches === 1 ? 'batch' : 'batches'}. A shelf life from ` +
        `${batches === 1 ? 'one batch describes that batch' : 'two batches describes those batches'}, not the product: ` +
        'nothing here measures how much the next batch will differ.',
      source: Q1A,
      say:
        batches === 1
          ? 'this shelf life rests on a single batch, so it describes that batch rather than the formulation'
          : `this shelf life rests on ${batches} batches, fewer than the three ICH asks for`,
    });
  }

  // 2. Poolability, when there is more than one batch of data.
  if (pool && pool.verdict !== 'tooFew') {
    const ok = pool.verdict === 'poolAll';
    c.push({
      name: 'The batches may be combined',
      state: ok ? 'met' : 'failed',
      detail: pool.message,
      source: Q1E_POOL,
      // No `say` here when the shortest-batch row follows: that row carries
      // the same point with the number attached, and two clauses saying one
      // thing read as a stutter.
      say:
        ok || input.individual?.some((b) => b.months !== null)
          ? undefined
          : 'the batches could not be combined, so the shelf life is the shortest of their individual estimates',
    });
  } else if (batches >= 2) {
    c.push({
      name: 'The batches may be combined',
      state: 'unknown',
      detail:
        'Enter each batch separately to test this. Q1E asks for an analysis of covariance at a significance ' +
        `level of ${POOL_ALPHA} \u2014 high on purpose, because with three batches a test at 0.05 would pass almost anything.`,
      source: Q1E_POOL,
    });
  }

  // 3. The shortest, where pooling failed.
  if (cannotPool) {
    c.push({
      name: 'The shortest batch decides it',
      state: shortest ? 'caution' : 'unknown',
      detail: shortest
        ? `Shortest is ${shortest.label} at ${round(shortest.months, 1)} months` +
          (input.shelfLife !== null && input.shelfLife > shortest.months
            ? `, against ${round(input.shelfLife, 1)} months from the pooled line above. Report the shortest.`
            : '. Report the shortest.')
        : 'No individual batch has enough time points to give its own shelf life.',
      source: Q1E_SHORTEST,
      say: shortest
        ? `the batches could not be combined, so the shelf life is the shortest of them \u2014 ${round(shortest.months, 1)} months, from ${shortest.label}`
        : undefined,
    });
  }

  // 4. Extrapolation.
  const allowed =
    lastObserved > 0 ? Math.min(lastObserved * 2, lastObserved + 12) : null;
  if (shelfLife === null || lastObserved <= 0) {
    c.push({
      name: 'Within what the data can support',
      state: 'unknown',
      detail: 'No shelf life has been worked out yet.',
      source: Q1E_EXTRAP,
    });
  } else if (allowed !== null && shelfLife > allowed) {
    c.push({
      name: 'Within what the data can support',
      state: 'failed',
      detail:
        `The band reaches the limit at ${round(shelfLife, 1)} months, but the study only ran to ` +
        `${round(lastObserved, 1)}. Q1E allows a proposed shelf life of up to twice the observed period and no ` +
        `more than twelve months beyond it \u2014 here, ${round(allowed, 1)} months. The rest is extrapolation the ` +
        'data does not reach.',
      source: Q1E_EXTRAP,
      say: `propose no more than ${round(allowed, 1)} months, which is the limit of what ${round(lastObserved, 1)} months of data supports`,
    });
  } else {
    c.push({
      name: 'Within what the data can support',
      state: 'met',
      detail:
        `${round(shelfLife, 1)} months${shortest ? ` (${shortest.label}, the shortest)` : ''}, against ` +
        `${round(lastObserved, 1)} months of data \u2014 within the ${round(allowed ?? 0, 1)} months Q1E allows.`,
      source: Q1E_EXTRAP,
    });
  }

  const failures = c.filter((x) => x.state === 'failed');
  const unknowns = c.filter((x) => x.state === 'unknown');

  // A question nobody has answered is not a condition that has been met.
  // Counting only the failures made the card say "every condition is met"
  // on a bench the student had not filled in yet, which is the single most
  // misleading thing it could say: the first thing they would see, before
  // entering anything, is a green tick on a shelf life.
  const usable = failures.length === 0 && unknowns.length === 0;
  const headline = failures.length
    ? failures.length === 1
      ? `One condition is not met: ${failures[0].name.toLowerCase()}.`
      : `${failures.length} of the conditions are not met.`
    : unknowns.length === 0
      ? 'Every condition ICH Q1E puts on a shelf life is met.'
      : unknowns.length === 1
        ? `Nothing is wrong so far, but one thing is still unanswered: ${unknowns[0].name.toLowerCase()}.`
        : `Nothing is wrong so far, but ${unknowns.length} things are still unanswered.`;

  return { conditions: c, usable, headline, sentence: sentenceFor(c), allowed };
}

/** The qualification to write beside the shelf life, as English. */
export function sentenceFor(conditions: StabilityCondition[]): string {
  const says = conditions.map((c) => c.say).filter((s): s is string => !!s);
  if (!says.length) return '';
  const joined =
    says.length === 1
      ? says[0]
      : `${says.slice(0, -1).join('; ')}${says.length > 2 ? ';' : ''} and ${says[says.length - 1]}`;
  return `State where this is reported: ${joined}.`;
}
