// Which figures the recorded data can actually produce.
//
// The student should not have to decide what can be plotted. The app holds
// every reading; it can see for itself that a section has a time series across
// four entries, and that is a release profile. This file finds them.
//
// Nothing here draws anything: it reports what is plottable and hands the
// numbers over. Pure, so the discovery can be tested without a browser.

import { seriesStats } from '../calc/series';
import { mean, sd } from '../calc/stats';
import type { FieldDef, Rec, SectionSchema } from './types';
import type { Vault } from './vault';
import type { Bar, CaptionInput, ProfileSeries } from '../export/figures';

export type FigureKind = 'profile' | 'bar';

export interface FigureSource {
  /** Stable across reloads, so an edited caption stays with its figure. */
  id: string;
  kind: FigureKind;
  /** For the list: "Cumulative release · Release study". */
  title: string;
  sectionId: string;
  fieldId: string;
  xLabel: string;
  yLabel: string;
  /** The field's units as stored, so the axes can be checked for one. */
  xUnit?: string;
  yUnit?: string;
  /** A bar chart's x-axis is F1, F2, F3: a name, not a measurement. */
  xIsCategory?: boolean;
  /** Filled for a profile. */
  series?: ProfileSeries[];
  /** Filled for a bar chart. */
  bars?: Bar[];
  /** Replicates behind every point, when they all agree; null when they differ. */
  n: number | null;
  /** A caption started from what the app knows, for the student to finish. */
  suggested: CaptionInput;
}

/**
 * Entries oldest first, which is NOT how the app lists them on screen.
 *
 * A section lists its entries newest first, because that is what you want when
 * you open it at the bench. A figure wants the opposite: a legend reading
 * F4, F3, F2, F1 looks wrong, and a bar chart in reverse order of making is
 * worse. Batches are almost always numbered in the order they were made, so
 * oldest first is the order a reader expects - and for a stability study, where
 * the section has a date field, it is the order the study actually ran in.
 */
function chronological(recs: Rec[], schema: SectionSchema): Rec[] {
  const df = schema.dateField;
  return [...recs].sort((a, b) => {
    if (df) {
      const da = String(a.data[df] ?? '');
      const db = String(b.data[df] ?? '');
      if (da !== db) return da.localeCompare(db, undefined, { numeric: true });
    }
    return a.createdAt - b.createdAt;
  });
}

function titleOf(rec: Rec, schema: SectionSchema): string {
  const key = schema.titleField;
  const raw = key ? rec.data[key] : undefined;
  const text = typeof raw === 'string' ? raw.trim() : typeof raw === 'number' ? String(raw) : '';
  return text || 'Untitled';
}

const axisLabel = (f: FieldDef, fallback: string) =>
  f.unit?.trim() ? `${f.label} (${f.unit.trim()})` : f.label || fallback;

/** One replicate count if every point has the same, otherwise null. */
function sharedN(counts: number[]): number | null {
  const real = counts.filter((c) => c > 0);
  if (!real.length) return null;
  return real.every((c) => c === real[0]) ? real[0]! : null;
}

/**
 * Every figure the vault's data supports.
 *
 * Two kinds, because two kinds cover almost every figure in this sort of
 * thesis: something against time, and something compared across formulations.
 */
export function figureSources(v: Vault): FigureSource[] {
  const out: FigureSource[] = [];
  for (const schema of v.schemas()) {
    const recs = chronological(v.list(schema.id), schema);
    if (!recs.length) continue;

    for (const field of schema.fields) {
      // ---- Something against time: one line per entry.
      if (field.type === 'series') {
        const series: ProfileSeries[] = [];
        const counts: number[] = [];
        for (const rec of recs) {
          const stats = seriesStats(rec.data[field.id] as never);
          if (stats.length < 2) continue;
          series.push({
            label: titleOf(rec, schema),
            points: stats.map((s) => ({ t: s.t, mean: s.mean, sd: s.sd, n: s.n })),
          });
          for (const s of stats) counts.push(s.n);
        }
        if (series.length) {
          const n = sharedN(counts);
          out.push({
            id: `${schema.id}:${field.id}:profile`,
            kind: 'profile',
            title: `${field.label} · ${schema.name}`,
            sectionId: schema.id,
            fieldId: field.id,
            xLabel: field.xUnit?.trim() ? `${field.xLabel || 'Time'} (${field.xUnit.trim()})` : field.xLabel || 'Time',
            yLabel: axisLabel(field, 'Value'),
            xUnit: field.xUnit,
            yUnit: field.unit,
            series,
            n,
            suggested: {
              what: `${field.label} of ${series.length === 1 ? series[0]!.label : `formulations ${series.map((s) => s.label).join(', ')}`}`,
              n,
              spread: 'sd',
            },
          });
        }
        continue;
      }

      // ---- Something compared across entries: one bar per entry.
      if (field.type === 'number' || field.type === 'replicates') {
        const bars: Bar[] = [];
        const counts: number[] = [];
        for (const rec of recs) {
          const raw = rec.data[field.id];
          if (field.type === 'number') {
            if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
            bars.push({ label: titleOf(rec, schema), mean: raw, n: 1 });
            counts.push(1);
          } else {
            const nums = Array.isArray(raw) ? (raw as number[]).filter((x) => typeof x === 'number' && Number.isFinite(x)) : [];
            if (!nums.length) continue;
            bars.push({ label: titleOf(rec, schema), mean: mean(nums), sd: nums.length > 1 ? sd(nums) : 0, n: nums.length });
            counts.push(nums.length);
          }
        }
        // One bar is not a figure; it is a number, and belongs in the text.
        if (bars.length >= 2) {
          const n = sharedN(counts);
          out.push({
            id: `${schema.id}:${field.id}:bar`,
            kind: 'bar',
            title: `${field.label} · ${schema.name}`,
            sectionId: schema.id,
            fieldId: field.id,
            xLabel: '',
            yLabel: axisLabel(field, 'Value'),
            yUnit: field.unit,
            xIsCategory: true,
            bars,
            n,
            suggested: {
              what: `${field.label} of ${bars.map((b) => b.label).join(', ')}`,
              n,
              spread: field.type === 'replicates' && n && n > 1 ? 'sd' : 'none',
            },
          });
        }
      }
    }
  }
  return out;
}
