// Experimental designs: Box-Behnken, central composite, full factorial,
// fractional factorial, Plackett-Burman and the two mixture designs.
// Everything is worked out on the device; no statistics package is used.

import { fractionalPoints, generatorsFor, pbSizeFor, plackettBurmanPoints, resolutionOf, ROMAN } from './screening';
import {
  axialBlends,
  dedupeBlends,
  fromPseudo,
  overallCentroid,
  simplexCentroid,
  simplexLattice,
} from './mixture';

export interface Factor {
  id: string;
  name: string;
  unit?: string;
  low: number | null; // the −1 level
  high: number | null; // the +1 level
  center?: number | null; // the 0 level (midpoint unless you set it)
}

export interface ResponseDef {
  id: string;
  name: string;
  unit?: string;
}

export type RunKind = 'factorial' | 'axial' | 'center' | 'design' | 'blend' | 'centroid' | 'check';

export interface Run {
  /** Standard order, starting at 1. */
  std: number;
  kind: RunKind;
  /** Coded levels (−1, 0, +1, ±alpha). */
  coded: number[];
}

export type DesignType = 'bb' | 'ccd' | 'factorial' | 'fractional' | 'pb' | 'lattice' | 'centroid';

/** Mixture designs work in proportions that must add up to the whole. */
export function isMixtureDesign(type: DesignType): boolean {
  return type === 'lattice' || type === 'centroid';
}

/** Screening designs answer "which factors matter", not "what is the optimum". */
export function isScreeningDesign(type: DesignType): boolean {
  return type === 'fractional' || type === 'pb';
}

export interface DesignOptions {
  centerPoints?: number;
  /** Central composite only: how far the star points sit from the centre. */
  alpha?: number | 'rotatable' | 'face';
  /** Fractional factorial: how many generators, so the design is 2^(k−p). */
  fraction?: number;
  /** Plackett-Burman: how many runs. */
  pbRuns?: number;
  /** Simplex lattice: the degree m of {q, m}. */
  degree?: number;
  /** Mixture: add the overall centroid. */
  centroid?: boolean;
  /** Mixture: add the axial check blends inside the simplex. */
  axial?: boolean;
  /** Mixture: the lowest proportion of each component, as a fraction of the whole. */
  lowBounds?: number[];
}

/** 2^k factorial points in standard (Yates) order. */
export function factorialPoints(k: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < 2 ** k; i++) {
    const row: number[] = [];
    for (let j = 0; j < k; j++) row.push((i >> j) & 1 ? 1 : -1);
    out.push(row);
  }
  return out;
}

/** The distance of the star points that makes a central composite design rotatable. */
export function rotatableAlpha(k: number): number {
  return Number((2 ** k) ** 0.25);
}

export function resolveAlpha(k: number, alpha: DesignOptions['alpha']): number {
  if (alpha === 'face') return 1;
  if (typeof alpha === 'number' && Number.isFinite(alpha) && alpha > 0) return alpha;
  return rotatableAlpha(k);
}

/**
 * Box-Behnken: every pair of factors is run at its four ±1 combinations while
 * the other factors stay at the centre, plus centre runs. Needs 3 to 5 factors.
 */
export function boxBehnken(k: number, opts: DesignOptions = {}): Run[] {
  if (k < 3 || k > 5) throw new Error('A Box-Behnken design needs 3 to 5 factors.');
  const centers = opts.centerPoints ?? 3;
  const runs: Run[] = [];
  let std = 0;
  for (let a = 0; a < k; a++) {
    for (let b = a + 1; b < k; b++) {
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const coded = Array(k).fill(0);
        coded[a] = x;
        coded[b] = y;
        runs.push({ std: ++std, kind: 'design', coded });
      }
    }
  }
  for (let i = 0; i < centers; i++) runs.push({ std: ++std, kind: 'center', coded: Array(k).fill(0) });
  return runs;
}

/**
 * Central composite: a 2^k factorial, star (axial) points at ±alpha and
 * centre runs. Needs 2 to 5 factors.
 */
export function centralComposite(k: number, opts: DesignOptions = {}): Run[] {
  if (k < 2 || k > 5) throw new Error('A central composite design needs 2 to 5 factors.');
  const centers = opts.centerPoints ?? 3;
  const a = resolveAlpha(k, opts.alpha);
  const runs: Run[] = [];
  let std = 0;
  for (const coded of factorialPoints(k)) runs.push({ std: ++std, kind: 'factorial', coded });
  for (let i = 0; i < k; i++) {
    for (const sign of [-1, 1]) {
      const coded = Array(k).fill(0);
      coded[i] = sign * a;
      runs.push({ std: ++std, kind: 'axial', coded });
    }
  }
  for (let i = 0; i < centers; i++) runs.push({ std: ++std, kind: 'center', coded: Array(k).fill(0) });
  return runs;
}

/** Full two-level factorial with optional centre runs. */
export function fullFactorial(k: number, opts: DesignOptions = {}): Run[] {
  if (k < 2 || k > 6) throw new Error('A full factorial design needs 2 to 6 factors.');
  const centers = opts.centerPoints ?? 0;
  const runs: Run[] = factorialPoints(k).map((coded, i) => ({ std: i + 1, kind: 'factorial' as RunKind, coded }));
  for (let i = 0; i < centers; i++) runs.push({ std: runs.length + 1, kind: 'center', coded: Array(k).fill(0) });
  return runs;
}

/** Fractional factorial 2^(k−p), with optional centre runs. */
export function fractionalFactorial(k: number, opts: DesignOptions = {}): Run[] {
  const p = opts.fraction ?? 1;
  if (k < 3 || k > 8) throw new Error('A fractional factorial design needs 3 to 8 factors.');
  const points = fractionalPoints(k, p);
  const runs: Run[] = points.map((coded, i) => ({ std: i + 1, kind: 'factorial' as RunKind, coded }));
  for (let i = 0; i < (opts.centerPoints ?? 0); i++) runs.push({ std: runs.length + 1, kind: 'center', coded: Array(k).fill(0) });
  return runs;
}

/** Plackett-Burman, with optional centre runs. */
export function plackettBurman(k: number, opts: DesignOptions = {}): Run[] {
  const n = opts.pbRuns ?? pbSizeFor(k);
  if (!n) throw new Error('No Plackett-Burman design is large enough for that many factors.');
  const points = plackettBurmanPoints(k, n);
  const runs: Run[] = points.map((coded, i) => ({ std: i + 1, kind: 'factorial' as RunKind, coded }));
  for (let i = 0; i < (opts.centerPoints ?? 0); i++) runs.push({ std: runs.length + 1, kind: 'center', coded: Array(k).fill(0) });
  return runs;
}

/**
 * A mixture design. The coded values of a mixture run are the component
 * proportions themselves, in pseudo-component space when lower bounds are set,
 * and they always add up to one.
 */
export function mixtureDesign(type: DesignType, q: number, opts: DesignOptions = {}): Run[] {
  const degree = Math.min(4, Math.max(1, opts.degree ?? 2));
  const base = type === 'lattice' ? simplexLattice(q, degree) : simplexCentroid(q);
  const rows: { coded: number[]; kind: RunKind }[] = base.map((coded) => ({
    coded,
    kind: coded.filter((x) => x > 1e-9).length === q ? ('centroid' as RunKind) : ('blend' as RunKind),
  }));
  if (opts.centroid !== false && type === 'lattice') rows.push({ coded: overallCentroid(q), kind: 'centroid' });
  if (opts.axial) for (const coded of axialBlends(q)) rows.push({ coded, kind: 'check' });
  const unique = dedupeBlends(rows.map((r) => r.coded));
  const kindOf = new Map(rows.map((r) => [r.coded.map((x) => x.toFixed(6)).join(','), r.kind]));
  const runs: Run[] = unique.map((coded, i) => ({
    std: i + 1,
    kind: kindOf.get(coded.map((x) => x.toFixed(6)).join(',')) ?? 'blend',
    coded,
  }));
  for (let i = 0; i < (opts.centerPoints ?? 0); i++) runs.push({ std: runs.length + 1, kind: 'centroid', coded: overallCentroid(q) });
  return runs;
}

export function buildDesign(type: DesignType, k: number, opts: DesignOptions = {}): Run[] {
  if (type === 'bb') return boxBehnken(k, opts);
  if (type === 'ccd') return centralComposite(k, opts);
  if (type === 'fractional') return fractionalFactorial(k, opts);
  if (type === 'pb') return plackettBurman(k, opts);
  if (isMixtureDesign(type)) return mixtureDesign(type, k, opts);
  return fullFactorial(k, opts);
}

export function centerOf(f: Factor): number | null {
  if (typeof f.center === 'number' && Number.isFinite(f.center)) return f.center;
  if (typeof f.low === 'number' && typeof f.high === 'number') return (f.low + f.high) / 2;
  return null;
}

/** Half the distance between the −1 and +1 levels. */
export function stepOf(f: Factor): number | null {
  if (typeof f.low !== 'number' || typeof f.high !== 'number') return null;
  return (f.high - f.low) / 2;
}

/** Turn a coded level (−1, 0, +1, ±alpha) into the real amount to weigh out. */
export function actualValue(f: Factor, coded: number): number | null {
  const c = centerOf(f);
  const s = stepOf(f);
  if (c === null || s === null) return null;
  return c + coded * s;
}

/**
 * The real proportion of each component of a mixture blend, in the unit of the
 * mixture total. The design is built in pseudo-components, so the lower bounds
 * are added back here:  x = L + pseudo × (total − ΣL).
 */
export function mixtureAmounts(factors: Factor[], coded: readonly number[], total = 100): number[] {
  const low = factors.map((f) => (typeof f.low === 'number' && Number.isFinite(f.low) ? f.low : 0));
  const asFraction = low.map((x) => x / (total || 1));
  return fromPseudo(coded, asFraction).map((x) => x * (total || 100));
}

/** One component of a mixture blend, in the unit of the mixture total. */
export function mixtureValue(factors: Factor[], coded: readonly number[], index: number, total = 100): number | null {
  const row = mixtureAmounts(factors, coded, total);
  return Number.isFinite(row[index]) ? row[index] : null;
}

export function actualRow(factors: Factor[], run: Run): (number | null)[] {
  return run.coded.map((c, i) => (factors[i] ? actualValue(factors[i], c) : null));
}

/** Randomise the order the runs are carried out in (standard practice). */
export function randomOrder(n: number, rnd: () => number = Math.random): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export const DESIGN_NAMES: Record<DesignType, string> = {
  bb: 'Box-Behnken',
  ccd: 'Central composite',
  factorial: 'Full factorial',
  fractional: 'Fractional factorial',
  pb: 'Plackett-Burman',
  lattice: 'Simplex lattice',
  centroid: 'Simplex centroid',
};

export function designSummary(type: DesignType, k: number, runs: Run[], opts: DesignOptions = {}): string {
  const centers = runs.filter((r) => r.kind === 'center' || r.kind === 'centroid').length;
  if (isMixtureDesign(type)) {
    const parts = [
      type === 'lattice' ? `Simplex lattice {${k}, ${opts.degree ?? 2}} design` : 'Simplex centroid design',
      `${k} components`,
      `${runs.length} blends`,
    ];
    if (runs.some((r) => r.kind === 'check')) parts.push('axial check blends included');
    return parts.join(' · ');
  }
  const p = opts.fraction ?? 1;
  const head =
    type === 'fractional' ? `Fractional factorial 2^(${k}−${p}) design` : `${DESIGN_NAMES[type]} design`;
  const parts = [head, `${k} factors`, `${runs.length} runs`, `${centers} centre point(s)`];
  if (type === 'ccd') parts.push(`alpha = ${resolveAlpha(k, opts.alpha).toFixed(3)}`);
  if (type === 'fractional') {
    const gens = generatorsFor(k, p);
    if (gens) parts.push(`resolution ${ROMAN[resolutionOf(k, gens)] ?? resolutionOf(k, gens)}`);
  }
  if (type === 'pb') parts.push('resolution III');
  return parts.join(' · ');
}

// ---------- the value stored in a record ----------

export interface DesignRun extends Run {
  /** One measured value per response. */
  values: (number | null)[];
  note?: string;
}

export interface DesignValue {
  type: DesignType;
  centerPoints: number;
  alpha: number | 'rotatable' | 'face';
  factors: Factor[];
  responses: ResponseDef[];
  runs: DesignRun[];
  /** The order the runs are carried out in (standard order if empty). */
  order?: number[];
  /** Fractional factorial: how many generators, so the design is 2^(k−p). */
  fraction?: number;
  /** Plackett-Burman: how many runs. */
  pbRuns?: number;
  /** Simplex lattice: the degree m of {q, m}. */
  degree?: number;
  /** Mixture: add the axial check blends inside the simplex. */
  axial?: boolean;
  /** Mixture: what the components add up to, in the unit below. 100 for per cent. */
  total?: number;
  /** Mixture: the unit the total and the components are written in. */
  totalUnit?: string;
  /**
   * The batch made at the predicted optimum, and what it measured. Kept on
   * the design rather than in the screen, so that it is saved with the entry,
   * travels in the backup and reaches the report: a confirmation that lives
   * only in a text box is lost the moment the page is closed, which is how a
   * thesis ends up with an optimum nobody ever checked.
   */
  confirm?: ConfirmRecord;
}

export interface ConfirmRecord {
  /** The coded settings the batch was actually made at. */
  coded: number[];
  /** Those settings written out, as they were shown when it was recorded. */
  settings?: string;
  /** What was measured, keyed by response index. Every repeat, not a mean. */
  measured: Record<number, number[]>;
  /** When it was recorded. */
  at?: number;
  /**
   * The model the prediction was made from, saved so that a report judges the
   * batch against the same surface the student saw. Without it a report would
   * refit with whatever it assumed and quietly give a different interval.
   */
  model?: string;
  /** True when the model on screen had terms dropped from it. */
  reduced?: boolean;
}

/** The options a stored design was built with. */
export function optionsOf(d: DesignValue): DesignOptions {
  return {
    centerPoints: d.centerPoints,
    alpha: d.alpha,
    fraction: d.fraction,
    pbRuns: d.pbRuns,
    degree: d.degree,
    axial: d.axial,
  };
}

export const mixtureTotal = (d: DesignValue): number => (typeof d.total === 'number' && d.total > 0 ? d.total : 100);

/** The real amounts of every component of every blend, for the run table. */
export function mixtureRow(d: DesignValue, run: Run): number[] {
  return mixtureAmounts(d.factors, run.coded, mixtureTotal(d));
}

export function emptyDesign(): DesignValue {
  return { type: 'bb', centerPoints: 3, alpha: 'rotatable', factors: [], responses: [], runs: [] };
}

export function isDesign(v: unknown): v is DesignValue {
  return !!v && typeof v === 'object' && 'factors' in (v as object) && Array.isArray((v as DesignValue).runs);
}

const sig = (coded: number[]) => coded.map((c) => c.toFixed(4)).join(',');

/**
 * Build (or rebuild) the run table. Measurements already entered are kept
 * wherever the same combination of levels appears again.
 */
export function regenerateRuns(d: DesignValue): DesignValue {
  const k = d.factors.length;
  const fresh = buildDesign(d.type, k, optionsOf(d));
  const taken = new Map<string, DesignRun[]>();
  for (const r of d.runs) {
    const key = sig(r.coded);
    const list = taken.get(key) ?? [];
    list.push(r);
    taken.set(key, list);
  }
  const runs: DesignRun[] = fresh.map((r) => {
    const list = taken.get(sig(r.coded));
    const old = list?.shift();
    const values = d.responses.map((_, i) => old?.values?.[i] ?? null);
    return { ...r, values, note: old?.note };
  });
  return { ...d, runs, order: undefined };
}

/** Runs in the order they should be carried out. */
export function orderedRuns(d: DesignValue): DesignRun[] {
  if (!d.order || d.order.length !== d.runs.length) return d.runs;
  return d.order.map((i) => d.runs[i]).filter(Boolean);
}

export function designHasData(d: DesignValue | undefined): boolean {
  return !!d && (d.factors.length > 0 || d.runs.length > 0);
}

export function designText(d: DesignValue | undefined): string {
  if (!d) return '';
  const f = isMixtureDesign(d.type)
    ? d.factors
        .map((x) => `${x.name}: ${x.low ?? 0} to ${x.high ?? mixtureTotal(d)} ${d.totalUnit ?? '%'}`)
        .join('; ')
    : d.factors.map((x) => `${x.name}${x.unit ? ` (${x.unit})` : ''}: ${x.low} to ${x.high}`).join('; ');
  const r = d.responses.map((x) => `${x.name}${x.unit ? ` (${x.unit})` : ''}`).join('; ');
  const done = d.runs.filter((x) => x.values.some((v) => typeof v === 'number')).length;
  return [
    d.factors.length ? designSummary(d.type, d.factors.length, d.runs, optionsOf(d)) : '',
    f && `Factors – ${f}`,
    r && `Responses – ${r}`,
    d.runs.length ? `${done} of ${d.runs.length} runs have results` : '',
  ]
    .filter(Boolean)
    .join('. ');
}
