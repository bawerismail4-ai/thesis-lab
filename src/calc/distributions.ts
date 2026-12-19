// The statistical distributions every p-value in the app is worked out from.
//
// All of this is plain arithmetic running on your device: no statistics
// package, no internet. The formulas are the standard ones (Lanczos for the
// gamma function, a continued fraction for the incomplete beta function), and
// the tests check them against published table values.

/** log of the gamma function (Lanczos approximation). */
export function logGamma(x: number): number {
  const g = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const z = x - 1;
  let a = 0.99999999999980993;
  const t = z + 7.5;
  for (let i = 0; i < g.length; i++) a += g[i] / (z + i + 1);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

export function logBeta(a: number, b: number): number {
  return logGamma(a) + logGamma(b) - logGamma(a + b);
}

/** Continued fraction used by the incomplete beta function. */
function betaCF(a: number, b: number, x: number): number {
  const TINY = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-16) break;
  }
  return h;
}

/** The regularised incomplete beta function I_x(a, b). */
export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - logBeta(a, b));
  return x < (a + 1) / (a + b + 2) ? (front * betaCF(a, b, x)) / a : 1 - (front * betaCF(b, a, 1 - x)) / b;
}

// ---------------- normal ----------------

/** The error function, from the incomplete gamma function (accurate to ~15 digits). */
export function erf(x: number): number {
  const v = lowerGamma(0.5, x * x);
  return x >= 0 ? v : -v;
}

export function normalCdf(z: number): number {
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** The z with this area to its left (Acklam's approximation, refined). */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let x: number;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // One Newton step against the exact distribution, for full accuracy.
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

// ---------------- Student's t ----------------

/** Area to the left of t. */
export function tCdf(t: number, df: number): number {
  if (!Number.isFinite(t) || df <= 0) return NaN;
  const x = df / (df + t * t);
  const p = 0.5 * incompleteBeta(x, df / 2, 0.5);
  return t > 0 ? 1 - p : p;
}

/** The two-sided p-value for a t statistic. */
export function tTwoSided(t: number, df: number): number {
  if (!Number.isFinite(t) || df <= 0) return NaN;
  return incompleteBeta(df / (df + t * t), df / 2, 0.5);
}

/** The t value with `area` to its left (used for confidence intervals). */
export function tQuantile(area: number, df: number): number {
  if (df <= 0 || area <= 0 || area >= 1) return NaN;
  let lo = -200;
  let hi = 200;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < area) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The t multiplier for a two-sided confidence interval, e.g. 0.95. */
export function tCritical(confidence: number, df: number): number {
  return tQuantile(1 - (1 - confidence) / 2, df);
}

// ---------------- F ----------------

/** The chance of an F at least this large: the p-value of an F test. */
export function fTail(F: number, df1: number, df2: number): number {
  if (!Number.isFinite(F) || F <= 0 || df1 <= 0 || df2 <= 0) return NaN;
  return incompleteBeta(df2 / (df2 + df1 * F), df2 / 2, df1 / 2);
}

export function fCdf(F: number, df1: number, df2: number): number {
  return 1 - fTail(F, df1, df2);
}

/** The F value a result must beat to be significant at this level. */
export function fCritical(alpha: number, df1: number, df2: number): number {
  let lo = 0;
  let hi = 1e6;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    if (fTail(mid, df1, df2) > alpha) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ---------------- chi-squared (for normality checks) ----------------

/** The regularised lower incomplete gamma function P(a, x). */
export function lowerGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 500; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-16) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
  }
  // continued fraction for the upper part
  let b = x + 1 - a;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

export function chiSquareTail(x: number, df: number): number {
  if (x <= 0 || df <= 0) return NaN;
  return 1 - lowerGamma(df / 2, x / 2);
}

/** How a p-value is written in a thesis. */
export function pText(p: number): string {
  if (!Number.isFinite(p)) return '–';
  if (p < 0.0001) return '< 0.0001';
  if (p < 0.001) return p.toFixed(5).replace(/0+$/, '');
  return p.toFixed(4);
}

/** The usual stars, with the wording spelled out. */
export function significance(p: number): { stars: string; text: string; significant: boolean } {
  if (!Number.isFinite(p)) return { stars: '', text: 'not tested', significant: false };
  if (p < 0.001) return { stars: '***', text: 'highly significant (p < 0.001)', significant: true };
  if (p < 0.01) return { stars: '**', text: 'very significant (p < 0.01)', significant: true };
  if (p < 0.05) return { stars: '*', text: 'significant (p < 0.05)', significant: true };
  if (p < 0.1) return { stars: '·', text: 'borderline (p < 0.10)', significant: false };
  return { stars: '', text: 'not significant', significant: false };
}

// ---------------- the studentized range (Tukey's q) ----------------
//
// Needed for an honest Tukey HSD: the chance that the spread between the
// largest and smallest of k group means, divided by the pooled error, is
// below q. There is no closed form, so it is integrated numerically — once
// over the error estimate and once over the position of the lowest mean.

function simpson(f: (x: number) => number, a: number, b: number, n: number): number {
  const steps = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / steps;
  let total = f(a) + f(b);
  for (let i = 1; i < steps; i++) total += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (total * h) / 3;
}

/** P(range of k standard normals < w), the inner integral. */
function rangeCdf(w: number, k: number): number {
  if (w <= 0) return 0;
  const f = (z: number) => {
    const d = normalCdf(z) - normalCdf(z - w);
    if (d <= 0) return 0;
    return Math.exp(-0.5 * z * z) * d ** (k - 1);
  };
  return (k / Math.sqrt(2 * Math.PI)) * simpson(f, -8, 8, 160);
}

/** P(Q < q) for k means and df degrees of freedom. */
export function studentizedRangeCdf(q: number, k: number, df: number): number {
  if (!(q > 0) || k < 2 || df < 1) return NaN;
  if (df > 25_000) return rangeCdf(q, k);
  const logC = (df / 2) * Math.log(df) - (df / 2 - 1) * Math.LN2 - logGamma(df / 2);
  const sMax = Math.max(3, 1 + 12 / Math.sqrt(df));
  const g = (s: number) => {
    if (s <= 0) return 0;
    const logDens = logC + (df - 1) * Math.log(s) - (df * s * s) / 2;
    if (logDens < -700) return 0;
    return Math.exp(logDens) * rangeCdf(q * s, k);
  };
  return Math.min(1, Math.max(0, simpson(g, 0, sMax, 80)));
}

/** The chance of seeing a spread this wide or wider — Tukey's p-value. */
export function studentizedRangeTail(q: number, k: number, df: number): number {
  const c = studentizedRangeCdf(q, k, df);
  return Number.isFinite(c) ? Math.min(1, Math.max(0, 1 - c)) : NaN;
}

const qCache = new Map<string, number>();

/** The q value a difference must beat — the cut-off of Tukey's HSD. */
export function studentizedRangeCritical(alpha: number, k: number, df: number): number {
  const key = `${alpha}|${k}|${df}`;
  const hit = qCache.get(key);
  if (hit !== undefined) return hit;
  let lo = 0.01;
  let hi = 30;
  for (let i = 0; i < 60 && hi - lo > 1e-6; i++) {
    const mid = (lo + hi) / 2;
    if (studentizedRangeCdf(mid, k, df) < 1 - alpha) lo = mid;
    else hi = mid;
  }
  const out = (lo + hi) / 2;
  qCache.set(key, out);
  return out;
}
