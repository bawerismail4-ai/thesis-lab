import { useMemo } from 'react';
import { isCriteria, type CriteriaValue, type Criterion } from '../calc/qbd';
import { seriesStats, type SeriesValue } from '../calc/series';
import { checkNumber, worst, type Check } from '../core/checking';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';

// Showing what the app noticed about a number, where the number is being typed.

export type Checker = (field: FieldDef, value: unknown) => Check[];

/** Every target the user has set that points at this section's fields. */
export function targetsFor(vault: Vault, sectionId: string): Criterion[] {
  const out: Criterion[] = [];
  for (const rec of vault.allUserRecords()) {
    for (const v of Object.values(rec.data)) {
      if (!isCriteria(v)) continue;
      for (const c of (v as CriteriaValue).rows) {
        if (c.section === sectionId && c.field) out.push(c);
      }
    }
  }
  return out;
}

/**
 * The last few values of one field, newest first, ignoring the entry being
 * edited. A field of repeats counts once, as its mean — which is the number a
 * person would compare against anyway.
 */
export function historyFor(records: Rec[], fieldId: string, exceptId?: string): number[] {
  const out: number[] = [];
  for (const r of records.filter((x) => x.id !== exceptId).sort((a, b) => b.updatedAt - a.updatedAt)) {
    const v = r.data[fieldId];
    if (typeof v === 'number' && Number.isFinite(v)) out.push(v);
    else if (Array.isArray(v) && v.length && v.every((x) => typeof x === 'number')) {
      const xs = v as number[];
      out.push(xs.reduce((s, x) => s + x, 0) / xs.length);
    }
  }
  return out;
}

/**
 * A function that checks one value of this section, using the targets set for
 * it and the entries recorded before this one.
 */
export function useChecker(vault: Vault, schema: SectionSchema, exceptId?: string): Checker {
  const records = vault.list(schema.id);
  const targets = useMemo(() => targetsFor(vault, schema.id), [vault, schema.id]);
  return useMemo(() => {
    return (field: FieldDef, value: unknown): Check[] => {
      const mine = targets.filter((t) => t.field === field.id);
      if (typeof value === 'number') {
        return checkNumber({ field, value, targets: mine, history: historyFor(records, field.id, exceptId) });
      }
      // A measurement table: look at every reading, and say it once per kind.
      if (Array.isArray(value) && value.length && typeof value[0] === 'object' && value[0] !== null && 't' in (value[0] as object)) {
        const stats = seriesStats(value as SeriesValue);
        const seen = new Map<string, { check: Check; n: number }>();
        for (const point of stats) {
          for (const v of point.values) {
            for (const c of checkNumber({ field, value: v, targets: mine })) {
              const key = `${c.because}:${c.level}`;
              const got = seen.get(key);
              if (got) got.n++;
              else seen.set(key, { check: c, n: 1 });
            }
          }
        }
        return [...seen.values()].map(({ check, n }) =>
          n === 1 ? check : { ...check, text: `${check.text} (${n} readings like this one.)` },
        );
      }
      if (Array.isArray(value) && value.every((x) => typeof x === 'number')) {
        const seen = new Map<string, Check>();
        for (const v of value as number[]) {
          for (const c of checkNumber({ field, value: v, targets: mine, history: historyFor(records, field.id, exceptId) })) {
            if (!seen.has(c.because)) seen.set(c.because, c);
          }
        }
        return [...seen.values()];
      }
      return [];
    };
  }, [records, targets, exceptId]);
}

export function ValueChecks({ checks }: { checks: Check[] }) {
  if (!checks.length) return null;
  const level = worst(checks);
  return (
    <div className={`value-checks ${level}`} role="status">
      {checks.map((c, i) => (
        <p key={i} className="small">
          {c.level === 'warn' ? '⚠️' : '🔎'} {c.text}
        </p>
      ))}
    </div>
  );
}
