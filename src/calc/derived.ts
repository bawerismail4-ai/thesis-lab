/**
 * Numbers in a draft that nobody recorded, because they were worked out.
 *
 * The drift check matches a number in the prose against the notebook and, if
 * it finds nothing within tolerance, says so. That is right for a typo and
 * wrong for a sentence like:
 *
 *   "The mean gelation temperature across the three batches was 31.2 °C."
 *
 * No recorded value equals 31.2. The three batch means are 30.1, 31.5 and
 * 32.0, and their average is 31.2 - the number is correct, and it is exactly
 * the kind of number a results chapter is made of. Reporting it as "not in
 * your recorded data" trains the student to ignore the check, which costs
 * them the real typo three sentences later.
 *
 * So before calling a number unmatched, try the handful of things a person
 * actually does to recorded numbers with a calculator.
 *
 * WHAT IS NOT TRIED, AND WHY
 *
 * Not every arithmetic combination of every pair. With a hundred recorded
 * values that is tens of thousands of candidates, and at a 5 % tolerance one
 * of them matches almost any number by chance - which would turn "this is
 * derived" into a meaningless reassurance. The list below is short on
 * purpose: each entry is something a student demonstrably does, and each is
 * reported with the working shown so it can be checked rather than believed.
 */

import type { RecordedValue } from './draftCheck';

export type Derivation =
  | 'meanOfMeans'
  | 'difference'
  | 'percentChange'
  | 'percentOf'
  | 'ratio'
  | 'sum'
  | 'range';

export interface DerivedMatch {
  kind: Derivation;
  /** The arithmetic, written out so it can be checked. */
  working: string;
  /** What it comes to. */
  value: number;
  /** The recorded values it was built from. */
  from: RecordedValue[];
}

const NAMES: Record<Derivation, string> = {
  meanOfMeans: 'the mean of several recorded means',
  difference: 'the difference between two recorded values',
  percentChange: 'a percentage change between two recorded values',
  percentOf: 'one recorded value as a percentage of another',
  ratio: 'the ratio of two recorded values',
  sum: 'the sum of several recorded values',
  range: 'the spread between the largest and smallest recorded value',
};

export function derivationName(k: Derivation): string {
  return NAMES[k];
}

const num = (x: number) => Number(x.toFixed(4)).toString();

/** How far apart two numbers are, as a fraction of the larger. */
function closeness(a: number, b: number): number {
  if (a === b) return 0;
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return scale === 0 ? Math.abs(a - b) : Math.abs(a - b) / scale;
}

/**
 * Could this number have been worked out from the notebook?
 *
 * Returns the best explanation, or nothing. "Best" is the closest match, and
 * where two are equally close, the one earliest in the list below - a mean of
 * means is a far more likely thing for a results chapter to contain than a
 * ratio that happens to come out right.
 */
export function derivedFrom(
  value: number,
  recorded: RecordedValue[],
  tolerance = 0.05,
): DerivedMatch | undefined {
  if (!recorded.length) return undefined;
  const candidates: DerivedMatch[] = [];

  // ---- Over a group of values of the same thing -------------------------
  //
  // Grouped by field, because "the mean across the batches" means the mean of
  // one measurement made on several batches, not a mean of every number in
  // the notebook.
  const byField = new Map<string, RecordedValue[]>();
  for (const r of recorded) {
    const key = r.fieldId;
    if (!byField.has(key)) byField.set(key, []);
    byField.get(key)!.push(r);
  }

  for (const group of byField.values()) {
    // ONE VALUE PER ENTRY. "The mean across the three batches" takes one
    // number from each batch. Averaging a reading together with the mean of
    // the set it belongs to - 32.8 and 32.9 from the same entry - is not
    // arithmetic anybody does, and it used to produce a near-miss that beat
    // the real recorded value and reported a plain number as derived.
    const perRecord = new Map<string, RecordedValue>();
    for (const r of group) {
      const held = perRecord.get(r.recordId);
      if (!held || (held.kind === 'reading' && r.kind === 'mean')) perRecord.set(r.recordId, r);
    }
    const set = [...perRecord.values()];
    if (set.length < 2) continue;
    const values = set.map((r) => r.value);

    push(candidates, 'meanOfMeans', values.reduce((s, x) => s + x, 0) / values.length, set, (v) =>
      `(${values.map(num).join(' + ')}) / ${values.length} = ${num(v)}`,
    );
    push(candidates, 'sum', values.reduce((s, x) => s + x, 0), set, (v) =>
      `${values.map(num).join(' + ')} = ${num(v)}`,
    );
    const hi = Math.max(...values);
    const lo = Math.min(...values);
    push(candidates, 'range', hi - lo, set, (v) => `${num(hi)} \u2212 ${num(lo)} = ${num(v)}`);
  }

  // ---- Between two values of the same measurement -------------------------
  //
  // WITHIN ONE FIELD ONLY. Trying every pair of every recorded number looked
  // more helpful and was the opposite: a notebook with a few hundred values
  // offers tens of thousands of pairs, and at that scale some ratio lands on
  // almost any number by chance. The app's own test data caught it - a
  // genuinely drifted melting point was explained away as "worked out from
  // your data", which is worse than the plain "not in your data" it
  // replaced, because it tells the student to stop looking.
  //
  // Same-field pairs are the ones a thesis actually contains: the change
  // from the first time point to the last, one batch against another, a
  // reading as a percentage of the starting value. They are also few enough
  // that a match means something.
  const pairs: RecordedValue[] = [];
  for (const group of byField.values()) if (group.length <= 40) pairs.push(...group);
  const pool = pairs;
  for (let i = 0; i < pool.length; i++) {
    for (let j = 0; j < pool.length; j++) {
      if (i === j) continue;
      const a = pool[i];
      const b = pool[j];
      if (a.fieldId !== b.fieldId) continue;
      // A reading against its own mean is the same measurement twice, so the
      // difference between them is noise, not a result. Two fields of one
      // entry - "rose from 300 to 450" - is a real comparison and stays.
      if (a.recordId === b.recordId && a.fieldId === b.fieldId) continue;
      if (i < j) {
        push(candidates, 'difference', a.value - b.value, [a, b], (v) =>
          `${num(a.value)} \u2212 ${num(b.value)} = ${num(v)}`,
        );
      }
      if (b.value !== 0) {
        push(candidates, 'percentChange', ((a.value - b.value) / b.value) * 100, [a, b], (v) =>
          `(${num(a.value)} \u2212 ${num(b.value)}) / ${num(b.value)} \u00d7 100 = ${num(v)} %`,
        );
        push(candidates, 'percentOf', (a.value / b.value) * 100, [a, b], (v) =>
          `${num(a.value)} / ${num(b.value)} \u00d7 100 = ${num(v)} %`,
        );
        push(candidates, 'ratio', a.value / b.value, [a, b], (v) =>
          `${num(a.value)} / ${num(b.value)} = ${num(v)}`,
        );
      }
    }
  }

  const order: Derivation[] = [
    'meanOfMeans',
    'difference',
    'percentChange',
    'percentOf',
    'range',
    'sum',
    'ratio',
  ];
  let best: DerivedMatch | undefined;
  let bestGap = Infinity;
  for (const c of candidates) {
    const gap = closeness(value, c.value);
    if (gap > tolerance) continue;
    if (
      gap < bestGap ||
      (gap === bestGap && best && order.indexOf(c.kind) < order.indexOf(best.kind))
    ) {
      bestGap = gap;
      best = c;
    }
  }
  return best;

  function push(
    into: DerivedMatch[],
    kind: Derivation,
    v: number,
    from: RecordedValue[],
    working: (v: number) => string,
  ) {
    if (!Number.isFinite(v)) return;
    into.push({ kind, value: v, from, working: working(v) });
  }
}

/** What to say about a number the app worked out rather than found. */
export function derivedMessage(m: DerivedMatch): string {
  const where = [...new Set(m.from.map((r) => r.where))];
  const places =
    where.length === 1
      ? where[0]
      : where.length === 2
        ? `${where[0]} and ${where[1]}`
        : `${where.slice(0, -1).join(', ')} and ${where[where.length - 1]}`;
  return (
    `Not recorded anywhere, but it is ${NAMES[m.kind]}: ${m.working}. From ${places}. ` +
    'Check the working rather than take the app\u2019s word for it \u2014 a number can match by coincidence.'
  );
}
