import { linearFit, type LineFit } from './regression';
import { seriesStats, type SeriesValue } from './series';

// Release kinetics: the four models normally reported in a thesis, plus
// Hixson-Crowell. Each model is a straight-line fit of transformed data, and
// the model with the highest R² is taken as the best description.

export type KineticModelId = 'zero' | 'first' | 'higuchi' | 'peppas' | 'hixson';

export interface KineticFit {
  id: KineticModelId;
  name: string;
  /** What is plotted to make the line straight. */
  axes: string;
  equation: string;
  slope: number;
  intercept: number;
  r2: number;
  n: number;
  /** The rate constant, in the units of the model. */
  k: number;
  kLabel: string;
  /** Korsmeyer-Peppas only: the release exponent. */
  exponent?: number;
  note?: string;
  /** The transformed points, for drawing the straight-line plot. */
  points: { x: number; y: number }[];
}

export interface KineticPoint {
  t: number;
  /** Cumulative percentage released. */
  q: number;
}

/** Take the mean of each time point of a release profile. */
export function profileToPoints(series: SeriesValue | undefined): KineticPoint[] {
  return seriesStats(series).map((p) => ({ t: p.t, q: p.mean }));
}

function fitOf(
  id: KineticModelId,
  name: string,
  axes: string,
  equation: string,
  kLabel: string,
  xs: number[],
  ys: number[],
  kFrom: (f: LineFit) => number,
  note?: string,
): KineticFit | null {
  const f = linearFit(xs, ys);
  if (!f) return null;
  return {
    id,
    name,
    axes,
    equation,
    slope: f.slope,
    intercept: f.intercept,
    r2: f.r2,
    n: f.n,
    k: kFrom(f),
    kLabel,
    note,
    points: f.points,
  };
}

/** How the release exponent n is usually read (cylindrical / slab systems). */
export function peppasMeaning(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (n <= 0.45) return 'Fickian diffusion (n ≤ 0.45)';
  if (n < 0.89) return 'Anomalous (non-Fickian) transport: diffusion and relaxation together (0.45 < n < 0.89)';
  if (Math.abs(n - 0.89) < 0.02) return 'Case II transport (n ≈ 0.89)';
  return 'Super case II transport (n > 0.89)';
}

export interface KineticsOptions {
  /** Korsmeyer-Peppas is fitted to the early part only (first 60 % released). */
  peppasLimit?: number;
}

/** Fit every model to a release profile and sort them, best R² first. */
export function fitKinetics(points: KineticPoint[], opts: KineticsOptions = {}): KineticFit[] {
  const limit = opts.peppasLimit ?? 60;
  const pts = points.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.q));
  const fits: (KineticFit | null)[] = [];

  fits.push(
    fitOf('zero', 'Zero order', 'Cumulative % released against time', 'Qt = Q0 + K0·t', 'K0', pts.map((p) => p.t), pts.map((p) => p.q), (f) => f.slope, 'Release at a constant rate, independent of concentration.'),
  );

  // First order: log(100 − Q) against t; slope = −K1 / 2.303
  const fo = pts.filter((p) => p.q < 100);
  fits.push(
    fitOf(
      'first',
      'First order',
      'log(% remaining) against time',
      'log(100 − Qt) = log 100 − K1·t / 2.303',
      'K1',
      fo.map((p) => p.t),
      fo.map((p) => Math.log10(100 - p.q)),
      (f) => -f.slope * Math.LN10, // 2.302585…, written as 2.303 in the equation
      'Release proportional to the amount of drug still inside.',
    ),
  );

  fits.push(
    fitOf('higuchi', 'Higuchi', 'Cumulative % released against √time', 'Qt = KH·√t', 'KH', pts.map((p) => Math.sqrt(p.t)), pts.map((p) => p.q), (f) => f.slope, 'Diffusion-controlled release from a matrix.'),
  );

  // Korsmeyer-Peppas: log Q against log t, early points only
  const kp = pts.filter((p) => p.t > 0 && p.q > 0 && p.q <= limit);
  const peppas = fitOf(
    'peppas',
    'Korsmeyer-Peppas',
    `log(% released) against log(time), up to ${limit} % released`,
    'Mt/M∞ = K·tⁿ',
    'K',
    kp.map((p) => Math.log10(p.t)),
    kp.map((p) => Math.log10(p.q)),
    (f) => 10 ** f.intercept,
  );
  if (peppas) {
    peppas.exponent = peppas.slope;
    peppas.note = peppasMeaning(peppas.slope);
    if (peppas.n < 3) peppas.note += ' · only ' + peppas.n + ' point(s) below the limit, so treat n with care';
  }
  fits.push(peppas);

  // Hixson-Crowell: cube root of % remaining against t
  const hc = pts.filter((p) => p.q <= 100);
  fits.push(
    fitOf(
      'hixson',
      'Hixson-Crowell',
      'Cube root of % remaining against time',
      '(100 − Qt)^⅓ = 100^⅓ − KHC·t',
      'KHC',
      hc.map((p) => p.t),
      hc.map((p) => Math.cbrt(100 - p.q)),
      (f) => -f.slope,
      'Release limited by a change in surface area / dissolution of the matrix.',
    ),
  );

  // Best R² first. When two models fit equally well (to 9 decimal places),
  // keep the usual reporting order rather than letting rounding decide.
  const order: KineticModelId[] = ['zero', 'first', 'higuchi', 'peppas', 'hixson'];
  return fits
    .filter((f): f is KineticFit => f !== null && f.n >= 3 && Number.isFinite(f.r2))
    .sort((a, b) => (Math.abs(a.r2 - b.r2) < 1e-9 ? order.indexOf(a.id) - order.indexOf(b.id) : b.r2 - a.r2));
}

export function bestFit(fits: KineticFit[]): KineticFit | undefined {
  return fits[0];
}
