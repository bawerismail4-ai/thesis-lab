// Basic descriptive statistics. SD is the sample standard deviation
// (divides by n − 1), which is what lab reports normally use.

export function clean(values: readonly (number | null | undefined)[]): number[] {
  return values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
}

export function mean(values: readonly number[]): number {
  const v = clean(values);
  if (!v.length) return NaN;
  return v.reduce((s, x) => s + x, 0) / v.length;
}

export function sd(values: readonly number[]): number {
  const v = clean(values);
  if (v.length < 2) return NaN;
  const m = mean(v);
  return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1));
}

/** Relative standard deviation (coefficient of variation) in %. */
export function rsd(values: readonly number[]): number {
  return (sd(values) / mean(values)) * 100;
}

export function sem(values: readonly number[]): number {
  const v = clean(values);
  return sd(v) / Math.sqrt(v.length);
}

export interface Summary {
  n: number;
  mean: number;
  sd: number;
  rsd: number;
  min: number;
  max: number;
}

export function summarize(values: readonly number[]): Summary {
  const v = clean(values);
  return {
    n: v.length,
    mean: mean(v),
    sd: sd(v),
    rsd: rsd(v),
    min: v.length ? Math.min(...v) : NaN,
    max: v.length ? Math.max(...v) : NaN,
  };
}

/** Round to a sensible number of significant figures for display. */
export function fmt(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '–';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-4) return x.toExponential(digits - 1);
  return String(Number(x.toPrecision(digits)));
}

/** "mean ± SD (n = 3)" */
export function meanSdText(values: readonly number[], unit = ''): string {
  const s = summarize(values);
  if (!s.n) return '–';
  const u = unit ? ` ${unit}` : '';
  if (s.n === 1) return `${fmt(s.mean)}${u} (n = 1)`;
  return `${fmt(s.mean)} ± ${fmt(s.sd, 3)}${u} (n = ${s.n})`;
}
