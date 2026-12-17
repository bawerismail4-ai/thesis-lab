// Quality by Design: the targets you set from the literature, and a plain
// pass / fail check of your own results against them.

export type Rule = 'min' | 'max' | 'between' | 'equals' | 'contains' | 'none';

export interface Criterion {
  id: string;
  /** What is being judged, e.g. "Gelation temperature". */
  attribute: string;
  /** Where the result lives: section id and field id. */
  section?: string;
  field?: string;
  rule: Rule;
  min?: number;
  max?: number;
  /** For text rules such as "contains". */
  text?: string;
  unit?: string;
  /** Why this target – the reference or guideline it comes from. */
  source?: string;
  /** Must pass (a critical quality attribute) or nice to have. */
  critical?: boolean;
}

export interface CriteriaValue {
  type: 'criteria';
  rows: Criterion[];
}

export type Verdict = 'pass' | 'fail' | 'unknown';

export const emptyCriteria = (): CriteriaValue => ({ type: 'criteria', rows: [] });

export function isCriteria(v: unknown): v is CriteriaValue {
  return !!v && typeof v === 'object' && (v as CriteriaValue).type === 'criteria' && Array.isArray((v as CriteriaValue).rows);
}

export function usedCriteria(v?: CriteriaValue | null): Criterion[] {
  return (v?.rows ?? []).filter((c) => (c.attribute ?? '').trim() !== '');
}

/** Human wording of the target, e.g. "28 to 34 °C". */
export function ruleText(c: Criterion): string {
  const u = c.unit ? ` ${c.unit}` : '';
  switch (c.rule) {
    case 'min':
      return c.min == null ? '' : `at least ${c.min}${u}`;
    case 'max':
      return c.max == null ? '' : `at most ${c.max}${u}`;
    case 'between':
      return c.min == null || c.max == null ? '' : `${c.min} to ${c.max}${u}`;
    case 'equals':
      return c.text ? `exactly “${c.text}”` : c.min == null ? '' : `exactly ${c.min}${u}`;
    case 'contains':
      return c.text ? `mentions “${c.text}”` : '';
    default:
      return 'no target set';
  }
}

/** Judges one measured value against one target. */
export function judge(c: Criterion, value: number | string | null | undefined): Verdict {
  if (c.rule === 'none') return 'unknown';
  if (value == null || value === '') return 'unknown';
  if (c.rule === 'contains') {
    if (!c.text) return 'unknown';
    return String(value).toLowerCase().includes(c.text.toLowerCase()) ? 'pass' : 'fail';
  }
  if (c.rule === 'equals' && typeof value === 'string' && c.text) {
    return value.trim().toLowerCase() === c.text.trim().toLowerCase() ? 'pass' : 'fail';
  }
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n)) return 'unknown';
  switch (c.rule) {
    case 'min':
      return c.min == null ? 'unknown' : n >= c.min ? 'pass' : 'fail';
    case 'max':
      return c.max == null ? 'unknown' : n <= c.max ? 'pass' : 'fail';
    case 'between':
      return c.min == null || c.max == null ? 'unknown' : n >= c.min && n <= c.max ? 'pass' : 'fail';
    case 'equals':
      return c.min == null ? 'unknown' : Math.abs(n - c.min) < 1e-9 ? 'pass' : 'fail';
    default:
      return 'unknown';
  }
}

export interface Sample {
  /** The entry the value came from. */
  id: string;
  label: string;
  value: number | string | null;
}

export interface CriterionResult {
  criterion: Criterion;
  samples: { sample: Sample; verdict: Verdict }[];
  pass: number;
  fail: number;
  unknown: number;
  /** pass when every measured sample passes and there is at least one. */
  verdict: Verdict;
}

export function checkCriterion(c: Criterion, samples: Sample[]): CriterionResult {
  const judged = samples.map((sample) => ({ sample, verdict: judge(c, sample.value) }));
  const pass = judged.filter((j) => j.verdict === 'pass').length;
  const fail = judged.filter((j) => j.verdict === 'fail').length;
  const unknown = judged.length - pass - fail;
  return {
    criterion: c,
    samples: judged,
    pass,
    fail,
    unknown,
    verdict: fail > 0 ? 'fail' : pass > 0 ? 'pass' : 'unknown',
  };
}

export interface Summary {
  pass: number;
  fail: number;
  unknown: number;
  /** Fails among the criteria marked as critical. */
  criticalFail: number;
  met: number;
  total: number;
}

export function summarise(results: CriterionResult[]): Summary {
  const pass = results.filter((r) => r.verdict === 'pass').length;
  const fail = results.filter((r) => r.verdict === 'fail').length;
  return {
    pass,
    fail,
    unknown: results.length - pass - fail,
    criticalFail: results.filter((r) => r.verdict === 'fail' && r.criterion.critical).length,
    met: pass,
    total: results.length,
  };
}

/** How one entry (one batch) does against every target. */
export function perSample(results: CriterionResult[]): { id: string; label: string; pass: number; fail: number; unknown: number }[] {
  const map = new Map<string, { id: string; label: string; pass: number; fail: number; unknown: number }>();
  for (const r of results) {
    for (const { sample, verdict } of r.samples) {
      const row = map.get(sample.id) ?? { id: sample.id, label: sample.label, pass: 0, fail: 0, unknown: 0 };
      row[verdict] += 1;
      map.set(sample.id, row);
    }
  }
  return [...map.values()].sort((a, b) => b.pass - a.pass || a.label.localeCompare(b.label));
}
