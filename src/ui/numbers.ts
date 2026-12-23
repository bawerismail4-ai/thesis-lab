// Turning what someone types or pastes into a list of numbers, and finding
// the numbers already stored in their records so they need not retype them.

import { seriesStats, type SeriesValue } from '../calc/series';
import { sortRecords } from '../core/records';
import type { Vault } from '../core/vault';

/** Reads numbers out of free text: commas, spaces, tabs or new lines. */
export function parseNumbers(text: string): number[] {
  return text
    .split(/[\s,;]+/)
    .map((s) => s.replace(/[^\d.eE+-]/g, ''))
    .filter((s) => s.length > 0)
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

export interface DataSource {
  id: string;
  label: string;
  values: number[];
  /** For a profile: the times that go with the values. */
  times?: number[];
  unit?: string;
  /**
   * For a profile pulled from a saved series: how many vessels contributed to
   * each point, and the relative standard deviation at each. f2 has
   * conditions written in terms of both, and a profile that arrives as a row
   * of means alone cannot be checked against them.
   */
  counts?: number[];
  rsd?: number[];
}

/**
 * Every list of numbers already in the notebook: replicate sets, profile
 * points and the columns of a profile, so a test can be run on real data
 * without typing it again.
 */
export function dataSources(v: Vault): DataSource[] {
  const out: DataSource[] = [];
  for (const schema of v.schemas()) {
    const fields = schema.fields.filter((f) => f.type === 'replicates' || f.type === 'series');
    if (!fields.length) continue;
    for (const rec of sortRecords(v.list(schema.id), schema)) {
      const title = (rec.data[schema.fields[0]?.id] as string) || 'Untitled';
      for (const f of fields) {
        const raw = rec.data[f.id];
        if (f.type === 'replicates' && Array.isArray(raw)) {
          const values = (raw as (number | null)[]).filter((n): n is number => Number.isFinite(n as number));
          if (values.length >= 2) {
            out.push({ id: `${rec.id}|${f.id}`, label: `${title} – ${f.label}`, values, unit: f.unit });
          }
        }
        if (f.type === 'series' && Array.isArray(raw)) {
          const stats = seriesStats(raw as SeriesValue);
          if (stats.length >= 2) {
            out.push({
              id: `${rec.id}|${f.id}`,
              label: `${title} – ${f.label} (mean at each point)`,
              values: stats.map((s) => s.mean),
              times: stats.map((s) => s.t),
              unit: f.unit,
              counts: stats.map((s) => s.n),
              rsd: stats.map((s) => (s.mean === 0 ? NaN : Math.abs((s.sd / s.mean) * 100))),
            });
          }
        }
      }
    }
  }
  return out;
}
