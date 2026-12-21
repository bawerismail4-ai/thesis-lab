// Gathering what the thesis builder needs out of the vault: the chapters and
// their drafts, the reference library, every photo that could become a figure,
// and every field that could become a table.
//
// It is kept apart from the screen so the awkward parts — which picture goes
// with which caption, what a series of measurements looks like as a table —
// can be tested on their own.

import { percentOf, usedRows, type CompositionValue } from '../calc/composition';
import { listItems } from '../calc/lists';
import { actualRow, isMixtureDesign, mixtureRow, orderedRuns, type DesignValue } from '../calc/doe';
import { seriesStats } from '../calc/series';
import type { Attachment, ChapterInput, LibraryEntry } from '../calc/thesis';
import { referenceSections, writingSections } from './detect';
import { recordTitle } from './records';
import type { FieldDef, FieldValue, Rec, SectionSchema } from './types';
import type { Vault } from './vault';

/** Kept on the chapter record, so a picture choice travels with the chapter. */
export const FIGURE_KEY = '_figures';

/** What is stored for one caption: a picture, or a pointer at real data. */
export interface SavedAttachment {
  fileId?: string;
  mime?: string;
  recordId?: string;
  fieldId?: string;
}

export type SavedAttachments = Record<string, SavedAttachment>;

export function savedAttachments(rec: Rec): SavedAttachments {
  const raw = (rec.data as Record<string, unknown>)[FIGURE_KEY];
  return raw && typeof raw === 'object' ? ({ ...(raw as SavedAttachments) }) : {};
}

export interface ChapterSource {
  rec: Rec;
  schema: SectionSchema;
  number?: number;
  title: string;
  draft: string;
  figures: string;
  tables: string;
  saved: SavedAttachments;
  /** Which field holds the draft, so the page can send the student to it. */
  draftField?: FieldDef;
}

const numberOf = (rec: Rec, schema: SectionSchema): number | undefined => {
  const field = schema.fields.find((f) => f.id === 'number' || /number/i.test(f.label));
  const raw = field ? rec.data[field.id] : undefined;
  const n = typeof raw === 'number' ? raw : raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Every chapter the app can see, in chapter order. */
export function chapterSources(v: Vault): ChapterSource[] {
  const out: ChapterSource[] = [];
  for (const { schema, figures, tables } of writingSections(v)) {
    const draftField =
      schema.fields.find((f) => f.id === 'draft') ??
      schema.fields.find((f) => f.type === 'longtext' && /draft|text|body/i.test(f.label));
    for (const rec of v.list(schema.id)) {
      out.push({
        rec,
        schema,
        number: numberOf(rec, schema),
        title: recordTitle(rec, schema),
        draft: draftField ? String(rec.data[draftField.id] ?? '') : '',
        figures: figures ? String(rec.data[figures.id] ?? '') : '',
        tables: tables ? String(rec.data[tables.id] ?? '') : '',
        saved: savedAttachments(rec),
        draftField,
      });
    }
  }
  return out.sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9));
}

/**
 * The chapters as the builder wants them, with each saved choice moved from
 * the caption it was made against to the number the caption now carries.
 */
export function chapterInputs(sources: ChapterSource[], v?: Vault): ChapterInput[] {
  const lines = sources.map((s) => ({ number: s.number, title: s.title, figures: s.figures, tables: s.tables }));
  const labelled = new Map<string, string>(); // chapter title + caption -> label
  for (const kind of ['figure', 'table'] as const) {
    for (const item of listItems(lines, kind)) labelled.set(`${item.chapter}\u0000${item.text}`, item.label);
  }
  return sources.map((s) => {
    const attachments: Record<string, Attachment> = {};
    for (const [caption, saved] of Object.entries(s.saved)) {
      const label = labelled.get(`${s.title}\u0000${caption}`);
      if (!label) continue; // the caption was edited or removed since the choice was made
      const resolved = resolveAttachment(saved, v);
      if (resolved) attachments[label] = resolved;
    }
    return { id: s.rec.id, number: s.number, title: s.title, draft: s.draft, figures: s.figures, tables: s.tables, attachments };
  });
}

function resolveAttachment(saved: SavedAttachment, v?: Vault): Attachment | null {
  if (saved.fileId) return { fileId: saved.fileId, mime: saved.mime };
  if (saved.recordId && saved.fieldId && v) {
    const rec = v.get(saved.recordId);
    const schema = rec ? v.schema(rec.col) : undefined;
    const field = schema?.fields.find((f) => f.id === saved.fieldId);
    if (rec && field) {
      const table = fieldTable(field, rec.data[field.id]);
      if (table) return table;
    }
  }
  return null;
}

// ------------------------------------------------------------- the library

const text = (rec: Rec, schema: SectionSchema, ...ids: string[]): string | undefined => {
  for (const id of ids) {
    const field = schema.fields.find((f) => f.id === id) ?? schema.fields.find((f) => new RegExp(id, 'i').test(f.label));
    const value = field ? rec.data[field.id] : undefined;
    if (value !== undefined && value !== null && value !== '') return String(value);
  }
  return undefined;
};

/** Everything in the reference library, ready to cite. */
export function libraryEntries(v: Vault): LibraryEntry[] {
  const out: LibraryEntry[] = [];
  for (const schema of referenceSections(v)) {
    for (const rec of v.list(schema.id)) {
      out.push({
        id: rec.id,
        authors: text(rec, schema, 'authors', 'author'),
        year: text(rec, schema, 'year'),
        title: text(rec, schema, 'title') ?? recordTitle(rec, schema),
        journal: text(rec, schema, 'journal', 'source'),
        volume: text(rec, schema, 'volume'),
        pages: text(rec, schema, 'pages'),
        doi: text(rec, schema, 'doi'),
        url: text(rec, schema, 'url'),
      });
    }
  }
  return out;
}

// -------------------------------------------------------------- the photos

export interface PhotoChoice {
  fileId: string;
  name: string;
  mime?: string;
  where: string;
}

const isPicture = (mime?: string, name?: string) =>
  (mime ?? '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(name ?? '');

/** Every picture anywhere in the app, so any of them can become a figure. */
export function allPhotos(v: Vault): PhotoChoice[] {
  const out: PhotoChoice[] = [];
  const seen = new Set<string>();
  for (const rec of v.allUserRecords()) {
    const schema = v.schema(rec.col);
    if (!schema) continue;
    for (const field of schema.fields) {
      if (field.type !== 'photos' && field.type !== 'files') continue;
      const refs = rec.data[field.id] as { fileId: string; name: string; mime?: string }[] | undefined;
      if (!Array.isArray(refs)) continue;
      for (const ref of refs) {
        if (!ref?.fileId || seen.has(ref.fileId) || !isPicture(ref.mime, ref.name)) continue;
        seen.add(ref.fileId);
        out.push({ fileId: ref.fileId, name: ref.name, mime: ref.mime, where: `${schema.name} · ${recordTitle(rec, schema)}` });
      }
    }
  }
  return out;
}

// -------------------------------------------------------------- the tables

export interface TableChoice {
  recordId: string;
  fieldId: string;
  label: string;
  where: string;
  rowCount: number;
}

const TABLE_TYPES: FieldDef['type'][] = ['series', 'replicates', 'composition', 'design'];

/** Every field anywhere in the app that holds something table-shaped. */
export function tableChoices(v: Vault): TableChoice[] {
  const out: TableChoice[] = [];
  for (const rec of v.allUserRecords()) {
    const schema = v.schema(rec.col);
    if (!schema) continue;
    for (const field of schema.fields) {
      if (!TABLE_TYPES.includes(field.type)) continue;
      const table = fieldTable(field, rec.data[field.id]);
      if (!table?.rows?.length) continue;
      out.push({
        recordId: rec.id,
        fieldId: field.id,
        label: `${recordTitle(rec, schema)} — ${field.label}`,
        where: schema.name,
        rowCount: table.rows.length,
      });
    }
  }
  return out;
}

const show = (n: number | null | undefined, places = 3): string =>
  n === null || n === undefined || !Number.isFinite(n) ? '' : String(Number(n.toFixed(places)));

/** Turns one recorded field into the rows and headers a thesis table has. */
export function fieldTable(field: FieldDef, value: FieldValue): Attachment | null {
  if (value === undefined || value === null) return null;
  const unit = field.unit ? ` (${field.unit})` : '';
  switch (field.type) {
    case 'series': {
      const stats = seriesStats(value as never);
      if (!stats.length) return null;
      const most = Math.max(...stats.map((s) => s.values.length));
      const headers = [
        `${field.xLabel ?? 'Time'}${field.xUnit ? ` (${field.xUnit})` : ''}`,
        ...Array.from({ length: most }, (_, i) => `Run ${i + 1}`),
        `Mean${unit}`,
        'SD',
      ];
      const rows = stats.map((s) => [
        show(s.t),
        ...Array.from({ length: most }, (_, i) => show(s.values[i])),
        show(s.mean),
        show(s.sd),
      ]);
      return { headers, rows };
    }
    case 'replicates': {
      const nums = (value as number[]).filter((n) => typeof n === 'number' && Number.isFinite(n));
      if (!nums.length) return null;
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd =
        nums.length > 1 ? Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / (nums.length - 1)) : 0;
      return {
        headers: [`${field.label}${unit}`, ...nums.map((_, i) => `Run ${i + 1}`), 'Mean', 'SD'],
        rows: [[field.label, ...nums.map((n) => show(n)), show(mean), show(sd)]],
      };
    }
    case 'composition': {
      const composition = value as CompositionValue;
      const rows = usedRows(composition);
      if (!rows.length) return null;
      const amountUnit = composition.unit ?? '';
      return {
        headers: ['Ingredient', 'Role', `Amount${amountUnit ? ` (${amountUnit})` : ''}`, '% of batch'],
        rows: rows.map((r) => [r.name, r.role ?? '', show(r.amount), show(percentOf(r, composition), 2)]),
      };
    }
    case 'design': {
      const design = value as DesignValue;
      const runs = orderedRuns(design);
      if (!runs.length) return null;
      const factors = design.factors ?? [];
      const responses = design.responses ?? [];
      const mixture = isMixtureDesign(design.type);
      return {
        headers: [
          'Run',
          ...factors.map((f) => `${f.name}${f.unit ? ` (${f.unit})` : ''}`),
          ...responses.map((r) => `${r.name}${r.unit ? ` (${r.unit})` : ''}`),
        ],
        rows: runs.map((run, i) => {
          const levels = mixture ? mixtureRow(design, run) : actualRow(factors, run);
          return [
            String(run.std ?? i + 1),
            ...factors.map((_, j) => show(levels[j])),
            ...responses.map((_, j) => show((run.values ?? [])[j])),
          ];
        }),
      };
    }
    default:
      return null;
  }
}
