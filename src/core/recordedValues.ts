/**
 * Every number in the notebook, in one list, with a plain-English name for
 * where it came from.
 *
 * Used by the chapter check (is this number in the thesis still the number in
 * the data?) and by provenance (what is behind this number?). Both need the
 * same thing: not just the value, but somewhere to go back to.
 *
 * Means are included as well as individual readings, because a chapter
 * almost always quotes the mean. Both are listed so that either can match.
 */

import { seriesStats, type SeriesValue } from '../calc/series';
import { mean as meanOf, sd as sdOf } from '../calc/stats';
import type { RecordedValue } from '../calc/draftCheck';
import { recordTitle } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export interface ValueSource extends RecordedValue {
  sectionId: string;
  sectionName: string;
  /** The readings behind a mean, for showing what a number is made of. */
  readings?: number[];
  /** When the entry was last changed. */
  changed?: number;
  /** Whether a second pair of eyes has signed it off. */
  verified?: boolean;
}

function verifiedOf(rec: Rec): boolean {
  const v = (rec as unknown as { verified?: unknown }).verified;
  return v === true || (typeof v === 'string' && v.length > 0);
}

/** Every number recorded anywhere, newest entries first. */
export function recordedValues(v: Vault, sectionId?: string): ValueSource[] {
  const out: ValueSource[] = [];
  for (const schema of v.schemas()) {
    if (sectionId && schema.id !== sectionId) continue;
    for (const rec of v.list(schema.id)) {
      out.push(...valuesIn(rec, schema));
    }
  }
  return out;
}

/** Every number in one entry. */
export function valuesIn(rec: Rec, schema: SectionSchema): ValueSource[] {
  const out: ValueSource[] = [];
  const title = recordTitle(rec, schema) || 'Untitled';
  const base = {
    sectionId: schema.id,
    sectionName: schema.name,
    recordId: rec.id,
    changed: rec.updatedAt ?? rec.createdAt,
    verified: verifiedOf(rec),
  };

  for (const f of schema.fields) {
    const raw = rec.data[f.id];
    if (raw == null) continue;

    if (f.type === 'number' && typeof raw === 'number' && Number.isFinite(raw)) {
      out.push({
        ...base,
        fieldId: f.id,
        value: raw,
        unit: f.unit,
        kind: 'reading',
        where: `${f.label} of ${title}`,
      });
      continue;
    }

    if (f.type === 'replicates' && Array.isArray(raw)) {
      const nums = (raw as (number | null)[]).filter((n): n is number => Number.isFinite(n as number));
      if (nums.length === 0) continue;
      // The mean first: it is what a chapter quotes.
      if (nums.length > 1) {
        out.push({
          ...base,
          fieldId: f.id,
          value: meanOf(nums),
          unit: f.unit,
          kind: 'mean',
          readings: nums,
          where: `the mean ${f.label.toLowerCase()} of ${title}`,
        });
        const s = sdOf(nums);
        if (Number.isFinite(s) && s !== 0) {
          out.push({
            ...base,
            fieldId: f.id,
            value: s,
            unit: f.unit,
            kind: 'mean',
            readings: nums,
            where: `the SD of ${f.label.toLowerCase()} for ${title}`,
          });
        }
      }
      for (const n of nums) {
        out.push({
          ...base,
          fieldId: f.id,
          value: n,
          unit: f.unit,
          kind: 'reading',
          readings: nums,
          where: `a reading of ${f.label.toLowerCase()} for ${title}`,
        });
      }
      continue;
    }

    if (f.type === 'series' && Array.isArray(raw)) {
      for (const row of seriesStats(raw as SeriesValue)) {
        if (!Number.isFinite(row.mean)) continue;
        out.push({
          ...base,
          fieldId: f.id,
          value: row.mean,
          unit: f.unit,
          kind: 'mean',
          readings: row.values,
          where: `${f.label} of ${title} at ${row.t}${f.xUnit ? ' ' + f.xUnit : ''}`,
        });
      }
    }
  }
  return out;
}
