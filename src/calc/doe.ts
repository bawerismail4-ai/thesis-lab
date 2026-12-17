// Experimental designs: Box-Behnken, central composite and full factorial.
// Everything is worked out on the device; no statistics package is used.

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

export type RunKind = 'factorial' | 'axial' | 'center' | 'design';

export interface Run {
  /** Standard order, starting at 1. */
  std: number;
  kind: RunKind;
  /** Coded levels (−1, 0, +1, ±alpha). */
  coded: number[];
}

export type DesignType = 'bb' | 'ccd' | 'factorial';

export interface DesignOptions {
  centerPoints?: number;
  /** Central composite only: how far the star points sit from the centre. */
  alpha?: number | 'rotatable' | 'face';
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

export function buildDesign(type: DesignType, k: number, opts: DesignOptions = {}): Run[] {
  if (type === 'bb') return boxBehnken(k, opts);
  if (type === 'ccd') return centralComposite(k, opts);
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

export function designSummary(type: DesignType, k: number, runs: Run[], opts: DesignOptions = {}): string {
  const names: Record<DesignType, string> = { bb: 'Box-Behnken', ccd: 'Central composite', factorial: 'Full factorial' };
  const centers = runs.filter((r) => r.kind === 'center').length;
  const parts = [`${names[type]} design`, `${k} factors`, `${runs.length} runs`, `${centers} centre point(s)`];
  if (type === 'ccd') parts.push(`alpha = ${resolveAlpha(k, opts.alpha).toFixed(3)}`);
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
  const fresh = buildDesign(d.type, k, { centerPoints: d.centerPoints, alpha: d.alpha });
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
  const f = d.factors.map((x) => `${x.name}${x.unit ? ` (${x.unit})` : ''}: ${x.low} to ${x.high}`).join('; ');
  const r = d.responses.map((x) => `${x.name}${x.unit ? ` (${x.unit})` : ''}`).join('; ');
  const done = d.runs.filter((x) => x.values.some((v) => typeof v === 'number')).length;
  return [
    d.factors.length ? designSummary(d.type, d.factors.length, d.runs, { alpha: d.alpha }) : '',
    f && `Factors – ${f}`,
    r && `Responses – ${r}`,
    d.runs.length ? `${done} of ${d.runs.length} runs have results` : '',
  ]
    .filter(Boolean)
    .join('. ');
}
