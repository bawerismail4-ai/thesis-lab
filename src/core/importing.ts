// Turning a mapped table into entries, and then into records.
//
// Nothing is written while a plan is being made: the plan is exactly what the
// preview shows, so what you approve is what is saved. Readings that could not
// be understood are kept as problems to show, never silently turned into zero.

import { toNumber, toTime, type Row } from '../calc/table';
import type { SeriesPoint, SeriesValue } from '../calc/series';
import { mappingId, type Mapping, type SavedMapping } from './instruments';
import { COL_MAPPING, type FieldDef, type FieldValue, type Rec, type SectionSchema } from './types';
import type { Vault } from './vault';

export interface PlannedEntry {
  /** What the entry will be called. */
  title: string;
  /** Values that belong to the entry as a whole. */
  fields: Record<string, FieldValue>;
  /** Measurement tables built from the time and reading columns. */
  series: Record<string, SeriesValue>;
  /** How many rows of the file went into this entry. */
  rows: number;
  /** An existing record with this title, when one was found. */
  existing?: string;
  notes: string[];
}

export interface ImportPlan {
  entries: PlannedEntry[];
  /** Cells that held something, but not a number, where a number was wanted. */
  problems: { row: number; column: string; text: string }[];
  /** Columns left out on purpose. */
  ignored: string[];
  rows: number;
  /** Readings that landed in a measurement table. */
  readings: number;
}

export interface PlanInput {
  header: string[];
  body: Row[];
  mapping: Mapping;
  schema: SectionSchema;
  /** Existing records of the section, so an import can update instead of duplicate. */
  existing?: Rec[];
  /** What the entry is called when no column names it. */
  fallbackTitle?: string;
}

const fieldOf = (schema: SectionSchema, id: string): FieldDef | undefined => schema.fields.find((f) => f.id === id);

/** A cell on its way into a plain field, read according to the field's type. */
function cellToValue(cell: string, field: FieldDef | undefined): FieldValue {
  const text = cell.trim();
  if (!field) return text;
  if (field.type === 'number') return toNumber(text);
  if (field.type === 'tags') return text ? text.split(/[;,]/).map((t) => t.trim()).filter(Boolean) : [];
  if (field.type === 'checkbox') return /^(y|yes|true|1|✓)$/i.test(text);
  if (field.type === 'date') {
    const d = asDate(text);
    return d ?? text;
  }
  return text;
}

/** Dates as instruments write them: 2026-12-21, 21/12/2026, 12/21/2026. */
export function asDate(text: string): string | null {
  const t = text.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    // Day first unless that is impossible (an American export).
    const [day, month] = a > 12 && b <= 12 ? [a, b] : b > 12 ? [b, a] : [a, b];
    return `${m[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

/**
 * Work out what would be saved. Rows are grouped by the column that names the
 * entry; with no such column every row belongs to one entry.
 */
export function planImport({ header, body, mapping, schema, existing = [], fallbackTitle = '' }: PlanInput): ImportPlan {
  const problems: ImportPlan['problems'] = [];
  const titleCol = mapping.findIndex((t) => t.kind === 'title');
  const groups = new Map<string, Row[]>();
  for (const row of body) {
    const key = titleCol >= 0 ? (row[titleCol] ?? '').trim() : '';
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }

  let readings = 0;
  const entries: PlannedEntry[] = [];
  for (const [key, rows] of groups) {
    const title = key || fallbackTitle;
    const fields: Record<string, FieldValue> = {};
    const series: Record<string, SeriesValue> = {};
    const notes: string[] = [];

    // One value per entry: the first row that has something to say.
    mapping.forEach((t, i) => {
      if (t.kind !== 'field') return;
      const def = fieldOf(schema, t.field);
      for (const row of rows) {
        const raw = (row[i] ?? '').trim();
        if (raw === '') continue;
        const value = cellToValue(raw, def);
        if (def?.type === 'number' && value === null) {
          problems.push({ row: body.indexOf(row) + 1, column: header[i] ?? `Column ${i + 1}`, text: raw });
          continue;
        }
        fields[t.field] = value;
        break;
      }
      const differing = new Set(rows.map((r) => (r[i] ?? '').trim()).filter(Boolean));
      if (differing.size > 1) {
        notes.push(`“${header[i] ?? `Column ${i + 1}`}” is not the same on every row; the first one was kept.`);
      }
    });

    // Measurement tables: one row per time, one column per reading.
    const byField = new Map<string, { time: number; values: number[] }>();
    mapping.forEach((t, i) => {
      if (t.kind === 'time') byField.set(t.field, { time: i, values: byField.get(t.field)?.values ?? [] });
      if (t.kind === 'value') {
        const got = byField.get(t.field) ?? { time: -1, values: [] };
        got.values.push(i);
        byField.set(t.field, got);
      }
    });
    for (const [fieldId, cols] of byField) {
      if (!cols.values.length) continue;
      const def = fieldOf(schema, fieldId);
      const points: SeriesPoint[] = [];
      rows.forEach((row, n) => {
        const t = cols.time >= 0 ? toTime(row[cols.time] ?? '', def?.xUnit) : n;
        const v = cols.values.map((c) => {
          const raw = (row[c] ?? '').trim();
          const num = toNumber(raw);
          if (num === null && raw !== '') {
            problems.push({ row: body.indexOf(row) + 1, column: header[c] ?? `Column ${c + 1}`, text: raw });
          }
          if (num !== null) readings++;
          return num;
        });
        if (t === null && v.every((x) => x === null)) return;
        points.push({ t, v });
      });
      if (points.length) series[fieldId] = points;
      if (cols.time < 0) {
        notes.push(`No column was marked as ${def?.xLabel ?? 'the time'}, so the rows were numbered 0, 1, 2…`);
      }
    }

    const match = existing.find((r) => String(r.data[schema.titleField] ?? '').trim().toLowerCase() === title.trim().toLowerCase() && title.trim() !== '');
    entries.push({ title, fields, series, rows: rows.length, existing: match?.id, notes });
  }

  return {
    entries,
    problems,
    ignored: mapping.map((t, i) => (t.kind === 'ignore' ? (header[i] ?? `Column ${i + 1}`) : '')).filter(Boolean),
    rows: body.length,
    readings,
  };
}

/** Where a value came from, written so it still makes sense in a year. */
export function provenance(file: string, instrument: string, at = Date.now(), rows = 0): string {
  const when = new Date(at).toLocaleString();
  return `Imported from ${file || 'pasted cells'} (${instrument})${rows ? `, ${rows} rows` : ''} on ${when}`;
}

export const SOURCE_KEY = '_source';

export interface ApplyChoice {
  /** Entries to leave out. */
  skip?: Set<string>;
  /** Add to the matching entry instead of making a new one. */
  update?: boolean;
}

export interface ApplyResult {
  created: number;
  updated: number;
  skipped: number;
}

/**
 * Save the plan. Each entry becomes one record, or updates the record with the
 * same name when that was asked for. Every record keeps a line saying where
 * its numbers came from.
 */
export async function applyImport(
  vault: Vault,
  schema: SectionSchema,
  plan: ImportPlan,
  source: string,
  choice: ApplyChoice = {},
): Promise<ApplyResult> {
  let created = 0;
  let updated = 0;
  let skipped = 0;
  for (const entry of plan.entries) {
    if (choice.skip?.has(entry.title)) {
      skipped++;
      continue;
    }
    const data: Record<string, FieldValue> = { ...entry.fields };
    for (const [k, v] of Object.entries(entry.series)) data[k] = v;
    if (entry.title) data[schema.titleField] = entry.title;
    data[SOURCE_KEY] = source;
    if (choice.update && entry.existing) {
      const rec = vault.get(entry.existing);
      if (rec) {
        await vault.update(rec, { ...rec.data, ...data }, `Imported into “${entry.title}”`);
        updated++;
        continue;
      }
    }
    await vault.create(schema.id, data, `Imported “${entry.title || schema.name}”`);
    created++;
  }
  return { created, updated, skipped };
}

// ---------------------------------------------------------------------------
// Remembering the arrangement, so it is only ever done once per instrument
// ---------------------------------------------------------------------------

/** The arrangement saved last time for this instrument and section. */
export function savedMapping(vault: Vault, instrument: string, section: string): SavedMapping | undefined {
  const rec = vault.get(mappingId(instrument, section));
  return rec ? (rec.data as unknown as SavedMapping) : undefined;
}

export async function rememberMapping(vault: Vault, saved: SavedMapping): Promise<void> {
  const id = mappingId(saved.instrument, saved.section);
  const old = vault.get(id);
  const now = Date.now();
  await vault.quietPut({
    id,
    col: COL_MAPPING,
    createdAt: old?.createdAt ?? now,
    updatedAt: now,
    data: saved as unknown as Rec['data'],
  });
}

export async function forgetMapping(vault: Vault, instrument: string, section: string): Promise<void> {
  await vault.quietDelete(mappingId(instrument, section));
}
