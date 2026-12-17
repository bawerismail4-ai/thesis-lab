import { clean, mean, sd } from './stats';

// A "profile": a list of time points, each with one or more replicate
// measurements (e.g. % drug released at 0.5, 1, 2, 4, 6, 8 hours).

export interface SeriesPoint {
  t: number | null;
  v: (number | null)[];
}

export type SeriesValue = SeriesPoint[];

export interface SeriesStat {
  t: number;
  values: number[];
  n: number;
  mean: number;
  sd: number;
}

export function emptySeries(times: number[] = [0, 0.5, 1, 2, 4, 6, 8], replicates = 3): SeriesValue {
  return times.map((t) => ({ t, v: Array<number | null>(replicates).fill(null) }));
}

export function isSeries(v: unknown): v is SeriesValue {
  return Array.isArray(v) && v.every((p) => p && typeof p === 'object' && 't' in p && Array.isArray((p as SeriesPoint).v));
}

/** Time points that have at least one value, sorted by time, with mean and SD. */
export function seriesStats(series: SeriesValue | undefined): SeriesStat[] {
  if (!series) return [];
  return series
    .filter((p) => typeof p.t === 'number' && Number.isFinite(p.t) && clean(p.v).length > 0)
    .map((p) => {
      const values = clean(p.v);
      return { t: p.t as number, values, n: values.length, mean: mean(values), sd: sd(values) };
    })
    .sort((a, b) => a.t - b.t);
}

/** The highest mean value reached (e.g. maximum % released). */
export function seriesMax(series: SeriesValue | undefined): SeriesStat | null {
  const s = seriesStats(series);
  if (!s.length) return null;
  return s.reduce((best, p) => (p.mean > best.mean ? p : best), s[0]);
}

/** The mean value at the last time point. */
export function seriesLast(series: SeriesValue | undefined): SeriesStat | null {
  const s = seriesStats(series);
  return s.length ? s[s.length - 1] : null;
}

export function maxReplicates(series: SeriesValue | undefined): number {
  return series?.reduce((m, p) => Math.max(m, p.v.length), 0) ?? 0;
}
