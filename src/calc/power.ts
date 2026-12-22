// How many samples, and how much can this study actually see?
//
// The in vivo procedure in this app asks for "a justified number from a power
// calculation", and an ethics committee asks for the same thing before any
// animal is dosed. This module is that calculation.
//
// It answers both directions, and the second one matters more than students
// expect. Forwards: how many per group do I need to see a difference of this
// size? Backwards: I am allowed twelve animals - what difference could I
// actually detect with twelve? The second question is the one that stops a
// study being run that was never capable of answering its own hypothesis, and
// a thesis that reports it is far stronger than one that quietly finds "no
// significant difference" with six animals and leaves the reader to wonder.
//
// THE ARITHMETIC IS EXACT, NOT APPROXIMATE. The power of a t test is the
// probability that a NONCENTRAL t exceeds the critical value, and the usual
// shortcut - replacing the noncentral t with a shifted normal - is optimistic
// at the small sample sizes a thesis actually uses, which is exactly where
// being wrong costs the most. Lenth's series (Algorithm AS 243) is used here
// instead, built on the incomplete beta function the app already has.

import { fCdf, incompleteBeta, logGamma, normalCdf, normalQuantile, tCdf, tCritical } from './distributions';

/**
 * P(T <= t) for a t distribution with `df` degrees of freedom and
 * non-centrality `delta`, by Lenth's series:
 *
 *   P = Phi(-delta) + (1/2) sum_j [ p_j I_x(j + 1/2, df/2) + q_j I_x(j + 1, df/2) ]
 *
 * with x = t^2 / (t^2 + df), p_j the Poisson weights in delta^2/2 and q_j the
 * same weights carrying the extra half power of delta. For negative t the
 * symmetry P(T <= t; delta) = 1 - P(T <= -t; -delta) is used.
 */
export function noncentralTCdf(t: number, df: number, delta: number): number {
  if (!Number.isFinite(t) || !(df > 0)) return NaN;
  // With no non-centrality this is the ordinary t, which the app already
  // computes and tests. Re-deriving it here only creates a second place to
  // get the incomplete beta's arguments the wrong way round, which is exactly
  // what happened the first time this was written.
  if (delta === 0) return tCdf(t, df);
  if (t < 0) return 1 - noncentralTCdf(-t, df, -delta);

  const x = (t * t) / (t * t + df);
  const lambda = (delta * delta) / 2;
  const expLambda = Math.exp(-lambda);
  let p = expLambda; // p_0
  // q_0 = exp(-lambda) * delta / (sqrt(2) * Gamma(3/2))
  let q = (expLambda * delta) / Math.SQRT2 / Math.exp(logGamma(1.5));
  let sum = 0;
  // The series converges quickly; 1000 terms is far past what any realistic
  // non-centrality needs, and the loop stops as soon as the terms stop telling
  // us anything.
  for (let j = 0; j < 1000; j++) {
    const ia = incompleteBeta(x, j + 0.5, df / 2);
    const ib = incompleteBeta(x, j + 1, df / 2);
    const term = p * ia + q * ib;
    sum += term;
    if (j > 3 && Math.abs(term) < 1e-14) break;
    // Advance the Poisson weights.
    p *= lambda / (j + 1);
    q *= lambda / (j + 1.5);
  }
  const out = normalCdf(-delta) + 0.5 * sum;
  return Math.min(1, Math.max(0, out));
}

export type Tail = 'two' | 'one';

export interface PowerInput {
  /** The difference worth detecting, in the units you measure. */
  difference: number;
  /** The scatter of a single measurement, in the same units. */
  sd: number;
  /** Per group for two independent groups; pairs for a paired design. */
  n: number;
  alpha?: number;
  tail?: Tail;
}

/**
 * Power of a two-sample t test, from the noncentral t.
 *
 * The non-centrality is the difference divided by the standard error of the
 * difference: delta = d / (s * sqrt(2/n)).
 */
export function twoSamplePower(input: PowerInput): number {
  const { difference, sd, n } = input;
  const alpha = input.alpha ?? 0.05;
  const tail: Tail = input.tail ?? 'two';
  if (!(sd > 0) || !(n >= 2) || !Number.isFinite(difference)) return NaN;
  const df = 2 * n - 2;
  const delta = Math.abs(difference) / (sd * Math.sqrt(2 / n));
  const crit = tCritical(tail === 'two' ? 1 - alpha : 1 - 2 * alpha, df);
  // Power is the chance of landing beyond the critical value. For a two-sided
  // test the far tail contributes a little as well, and is included rather
  // than dropped: leaving it out is conservative, but wrong.
  const upper = 1 - noncentralTCdf(crit, df, delta);
  const lower = tail === 'two' ? noncentralTCdf(-crit, df, delta) : 0;
  return Math.min(1, Math.max(0, upper + lower));
}

/** Power of a paired t test: the scatter is that of the DIFFERENCES. */
export function pairedPower(input: PowerInput): number {
  const { difference, sd, n } = input;
  const alpha = input.alpha ?? 0.05;
  const tail: Tail = input.tail ?? 'two';
  if (!(sd > 0) || !(n >= 2) || !Number.isFinite(difference)) return NaN;
  const df = n - 1;
  const delta = (Math.abs(difference) / sd) * Math.sqrt(n);
  const crit = tCritical(tail === 'two' ? 1 - alpha : 1 - 2 * alpha, df);
  const upper = 1 - noncentralTCdf(crit, df, delta);
  const lower = tail === 'two' ? noncentralTCdf(-crit, df, delta) : 0;
  return Math.min(1, Math.max(0, upper + lower));
}

export interface SizeResult {
  /** What to use: per group for two groups, pairs for a paired design. */
  n: number;
  /** The power that n actually delivers, which is at or just above the target. */
  achieved: number;
  /** Everything needed to write the sentence in the thesis. */
  line: string;
  notes: string[];
}

const pct = (x: number) => `${(x * 100).toFixed(1)} %`;

/**
 * Smallest n reaching the wanted power, found by stepping up from the normal
 * approximation. Capped, because an effect too small for the scatter needs a
 * study nobody is going to run, and saying so is more useful than returning a
 * number in the thousands as if it were advice.
 */
function search(powerAt: (n: number) => number, want: number, max = 10_000): { n: number; achieved: number } | null {
  let n = 2;
  // A quick jump to roughly the right place, then a walk up.
  for (let guess = 2; guess <= max; guess = Math.ceil(guess * 1.6)) {
    if (powerAt(guess) >= want) {
      n = guess;
      break;
    }
    n = guess;
    if (guess >= max) return null;
  }
  while (n > 2 && powerAt(n - 1) >= want) n--;
  while (n < max && powerAt(n) < want) n++;
  const achieved = powerAt(n);
  return achieved >= want ? { n, achieved } : null;
}

export interface SizeInput {
  difference: number;
  sd: number;
  power?: number;
  alpha?: number;
  tail?: Tail;
}

export function twoSampleSize(input: SizeInput): SizeResult | null {
  const want = input.power ?? 0.8;
  const alpha = input.alpha ?? 0.05;
  const tail: Tail = input.tail ?? 'two';
  const { difference, sd } = input;
  if (!(sd > 0) || !Number.isFinite(difference) || difference === 0 || !(want > 0 && want < 1)) return null;
  const found = search((n) => twoSamplePower({ difference, sd, n, alpha, tail }), want);
  if (!found) return null;
  const notes: string[] = [];
  const ratio = Math.abs(difference) / sd;
  if (ratio < 0.3) {
    notes.push(
      `The difference you want to see is ${ratio.toFixed(2)} times the scatter of a single measurement. Differences that small need large studies; check that the difference really is the one that matters, and that the scatter is not something you could reduce by improving the method instead.`,
    );
  }
  if (found.n <= 3) {
    notes.push(
      'A group this small leaves almost no degrees of freedom, and the estimate of the scatter it produces is very unreliable. Treat this as a floor set by the arithmetic, not as a recommendation.',
    );
  }
  notes.push(
    'This is the number needed per group before any allowance for losses. Add animals or samples for the ones you expect to lose, and say in the protocol how many and why.',
  );
  return {
    n: found.n,
    achieved: found.achieved,
    line:
      `${found.n} per group (${found.n * 2} in total) gives ${pct(found.achieved)} power to detect a difference of ${difference} ` +
      `when the standard deviation of a single measurement is ${sd}, with a ${tail === 'two' ? 'two' : 'one'}-sided test at alpha = ${alpha}.`,
    notes,
  };
}

export function pairedSize(input: SizeInput): SizeResult | null {
  const want = input.power ?? 0.8;
  const alpha = input.alpha ?? 0.05;
  const tail: Tail = input.tail ?? 'two';
  const { difference, sd } = input;
  if (!(sd > 0) || !Number.isFinite(difference) || difference === 0 || !(want > 0 && want < 1)) return null;
  const found = search((n) => pairedPower({ difference, sd, n, alpha, tail }), want);
  if (!found) return null;
  return {
    n: found.n,
    achieved: found.achieved,
    line:
      `${found.n} pairs give ${pct(found.achieved)} power to detect a difference of ${difference} when the standard deviation ` +
      `OF THE DIFFERENCES is ${sd}, with a ${tail === 'two' ? 'two' : 'one'}-sided test at alpha = ${alpha}.`,
    notes: [
      'The scatter in a paired design is the scatter of the differences, not of the measurements. It is usually much smaller, which is why pairing needs fewer subjects - but using the wrong one here is the commonest mistake in a paired sample-size calculation, and it understates the number you need by a wide margin.',
      'This is the number of pairs before any allowance for losses.',
    ],
  };
}

// ---------------------------------------------------------------------------
// The question that matters more: what could this study have seen?

export interface DetectableResult {
  /** The smallest difference this n can detect at the wanted power. */
  difference: number;
  /** As a multiple of the standard deviation. */
  asSd: number;
  line: string;
}

/**
 * The smallest difference an already-fixed n could detect.
 *
 * This is the answer to "the committee allows twelve animals". It is also what
 * a non-significant result should be reported against: "no difference was
 * found" means little on its own, while "no difference was found, and this
 * study could have detected a difference of 18 % or more" is a finding.
 */
export function detectableDifference(
  n: number,
  sd: number,
  opts: { power?: number; alpha?: number; tail?: Tail; paired?: boolean } = {},
): DetectableResult | null {
  const want = opts.power ?? 0.8;
  const alpha = opts.alpha ?? 0.05;
  const tail: Tail = opts.tail ?? 'two';
  if (!(n >= 2) || !(sd > 0)) return null;
  const powerAt = (d: number) =>
    opts.paired
      ? pairedPower({ difference: d, sd, n, alpha, tail })
      : twoSamplePower({ difference: d, sd, n, alpha, tail });
  // Bisect on the difference: power rises with it.
  let lo = 0;
  let hi = sd * 20;
  if (powerAt(hi) < want) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (powerAt(mid) >= want) hi = mid;
    else lo = mid;
  }
  const d = hi;
  return {
    difference: d,
    asSd: d / sd,
    line:
      `With ${n} ${opts.paired ? 'pairs' : 'per group'} and a standard deviation of ${sd}, the smallest difference detectable ` +
      `with ${pct(want)} power is ${Number(d.toFixed(4))} - that is ${Number((d / sd).toFixed(2))} times the scatter of a single measurement. ` +
      'A difference smaller than that would probably be missed, and a result of "no significant difference" from this study should be reported alongside this number.',
  };
}

// ---------------------------------------------------------------------------
// More than two groups.

/**
 * Power of a one-way analysis of variance, from the noncentral F.
 *
 * The non-centrality is lambda = n * sum((mu_i - mubar)^2) / sigma^2, with n
 * per group. The noncentral F tail is summed from its Poisson mixture of
 * central F distributions, which needs nothing the app does not already have.
 */
export function anovaPower(groupMeans: number[], sd: number, n: number, alpha = 0.05): number {
  const k = groupMeans.length;
  if (k < 2 || !(sd > 0) || !(n >= 2)) return NaN;
  const grand = groupMeans.reduce((s, m) => s + m, 0) / k;
  const ss = groupMeans.reduce((s, m) => s + (m - grand) ** 2, 0);
  const lambda = (n * ss) / (sd * sd);
  const df1 = k - 1;
  const df2 = k * (n - 1);
  if (df2 < 1) return NaN;
  // The critical value of the central F.
  let lo = 0;
  let hi = 1000;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (fCdf(mid, df1, df2) >= 1 - alpha) hi = mid;
    else lo = mid;
  }
  const crit = hi;
  // P(F' > crit) = 1 - sum_j Poisson(j; lambda/2) * F_cdf(crit * df1/(df1+2j), df1+2j, df2)
  const half = lambda / 2;
  let w = Math.exp(-half);
  let cdf = 0;
  for (let j = 0; j < 500; j++) {
    const d1 = df1 + 2 * j;
    const term = w * fCdf((crit * df1) / d1, d1, df2);
    cdf += term;
    if (j > 3 && term < 1e-14) break;
    w *= half / (j + 1);
  }
  return Math.min(1, Math.max(0, 1 - cdf));
}

export function anovaSize(groupMeans: number[], sd: number, opts: { power?: number; alpha?: number } = {}): SizeResult | null {
  const want = opts.power ?? 0.8;
  const alpha = opts.alpha ?? 0.05;
  if (groupMeans.length < 2 || !(sd > 0)) return null;
  const found = search((n) => anovaPower(groupMeans, sd, n, alpha), want);
  if (!found) return null;
  return {
    n: found.n,
    achieved: found.achieved,
    line:
      `${found.n} per group (${found.n * groupMeans.length} in total across ${groupMeans.length} groups) gives ${pct(found.achieved)} power ` +
      `to detect the pattern of means you entered, when the standard deviation within a group is ${sd}, at alpha = ${alpha}.`,
    notes: [
      'This is the power to find SOME difference among the groups, which is what the analysis of variance tests. The power to tell two particular groups apart afterwards is lower, and if a specific comparison is the point of the study, size it on that comparison instead.',
      'The answer depends on the whole pattern of means, not just on the largest gap: two groups far apart among several identical ones is a harder thing to detect than a steady trend across the same range.',
    ],
  };
}

// ---------------------------------------------------------------------------
// Proportions, for a count outcome.

export function proportionSize(p1: number, p2: number, opts: { power?: number; alpha?: number; tail?: Tail } = {}): SizeResult | null {
  const want = opts.power ?? 0.8;
  const alpha = opts.alpha ?? 0.05;
  const tail: Tail = opts.tail ?? 'two';
  if (!(p1 >= 0 && p1 <= 1) || !(p2 >= 0 && p2 <= 1) || p1 === p2) return null;
  const za = normalQuantile(tail === 'two' ? 1 - alpha / 2 : 1 - alpha);
  const zb = normalQuantile(want);
  const pbar = (p1 + p2) / 2;
  const n =
    (za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p1 - p2) ** 2;
  const rounded = Math.ceil(n);
  const notes = [
    'Proportions are sized on the normal approximation, which is the usual method and is reliable when the expected count in every cell is about five or more. With rarer events than that, use an exact method and say which.',
  ];
  if (rounded * Math.min(p1, p2, 1 - p1, 1 - p2) < 5) {
    notes.push(
      `The smallest expected count here is about ${(rounded * Math.min(p1, p2, 1 - p1, 1 - p2)).toFixed(1)}, below the five the approximation needs. Treat this number as indicative only.`,
    );
  }
  return {
    n: rounded,
    achieved: want,
    line:
      `${rounded} per group (${rounded * 2} in total) to detect a change from ${(p1 * 100).toFixed(1)} % to ${(p2 * 100).toFixed(1)} % ` +
      `with ${pct(want)} power, ${tail === 'two' ? 'two' : 'one'}-sided at alpha = ${alpha}.`,
    notes,
  };
}
