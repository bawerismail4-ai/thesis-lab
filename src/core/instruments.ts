// Which column of an instrument file is which.
//
// The point of this file is that you should only ever have to say it once.
// The app guesses from the column names, you correct whatever it got wrong,
// and the arrangement is remembered for that instrument. The next export from
// the same machine lands by itself.

import type { FieldDef, SectionSchema } from './types';

export type Target =
  | { kind: 'ignore' }
  /** Names the entry this row belongs to (a sample or batch name). */
  | { kind: 'title' }
  /** One value for the whole entry (a number, a date, a word). */
  | { kind: 'field'; field: string }
  /** The x axis of a measurement table: time, shear rate, concentration. */
  | { kind: 'time'; field: string }
  /** One repeat of the measured value, down the rows of a measurement table. */
  | { kind: 'value'; field: string };

export type Mapping = Target[];

export interface Instrument {
  id: string;
  name: string;
  icon: string;
  /** What a file from this machine usually looks like. */
  blurb: string;
  /** Column names it tends to write, used for the first guess. */
  values: RegExp;
  times?: RegExp;
}

export const INSTRUMENTS: Instrument[] = [
  {
    id: 'hplc',
    name: 'HPLC / UPLC',
    icon: '🧫',
    blurb: 'A sequence report: one row per injection, with sample name, retention time, area and height.',
    values: /\b(area|height|amount|conc|concentration|response|resp|purity|assay|%\s*label|recovery)\b/i,
    times: /\b(rt|retention|ret\.?\s*time)\b/i,
  },
  {
    id: 'dissolution',
    name: 'Dissolution / release',
    icon: '📉',
    blurb: 'One row per time point, one column per vessel or replicate, holding % released or concentration.',
    values: /\b(released|release|dissolved|cumulative|%|percent|conc|concentration|amount|vessel|cell|vial|unit|flask|r\d|rep\s*\d|n\s*\d)\b/i,
    times: /\b(time|min|minute|minutes|h|hr|hour|hours|t|point|interval|sampling)\b/i,
  },
  {
    id: 'rheometer',
    name: 'Rheometer / viscometer',
    icon: '🌀',
    blurb: 'A sweep: shear rate or frequency down the rows, with viscosity, stress, G′ and G″ beside them.',
    values: /\b(viscosity|visc|eta|η|stress|tau|τ|g'|g''|g\u2032|g\u2033|storage|loss|modulus|tan\s*δ|tan\s*delta|torque|cp|mpa)\b/i,
    times: /\b(shear\s*rate|rate|frequency|freq|omega|ω|angular|strain|temperature|temp|time)\b/i,
  },
  {
    id: 'texture',
    name: 'Texture analyser',
    icon: '📏',
    blurb: 'Force against distance or time, used here for mucoadhesion and syringeability.',
    values: /\b(force|load|n\b|peak|work|adhesiveness|adhesion|area|energy|stickiness|hardness)\b/i,
    times: /\b(distance|displacement|travel|time|gap|strain)\b/i,
  },
  {
    id: 'plate',
    name: 'Plate reader',
    icon: '🔬',
    blurb: 'Absorbance or fluorescence per well, often with the plate laid out in a grid.',
    values: /\b(abs|absorbance|od|a\d{3}|fluor|fluorescence|rfu|lum|signal|reading|blank\s*corrected|mean)\b/i,
    times: /\b(time|cycle|read|wavelength|nm|concentration|conc|standard|std)\b/i,
  },
  {
    id: 'ph',
    name: 'pH meter',
    icon: '🧪',
    blurb: 'A list of readings, usually sample, pH and temperature.',
    values: /\b(ph|mv|potential|temperature|temp|conductivity|osmolality|mosm)\b/i,
    times: /\b(time|reading|no\.?|number)\b/i,
  },
  {
    id: 'other',
    name: 'Something else',
    icon: '📄',
    blurb: 'Any CSV, TSV or block of cells copied from a spreadsheet.',
    values: /.^/,
  },
];

export const instrumentById = (id: string): Instrument =>
  INSTRUMENTS.find((i) => i.id === id) ?? INSTRUMENTS[INSTRUMENTS.length - 1];

const TITLEISH = /\b(sample|name|id|ident|label|batch|formulation|formula|code|vial|well|run|specimen|description)\b/i;
const TIMEISH = /\b(time|min|mins|minute|minutes|hour|hours|hr|hrs|day|days|week|weeks|month|months|t)\b/i;

/** Lower case, unit in brackets removed, punctuation flattened. */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9%′″'\u00b0\u03bc\u00e5-\u00ff]+/g, ' ')
    .trim();
}

const STOP = new Set(['the', 'of', 'in', 'at', 'per', 'and', 'a', 'for', 'to', 'value', 'result']);
const tokens = (s: string) => normalizeName(s).split(' ').filter((t) => t && !STOP.has(t));

/** How well a column name matches a field's label (0 = not at all). */
export function nameScore(column: string, field: FieldDef): number {
  const c = normalizeName(column);
  const f = normalizeName(field.label);
  if (!c || !f) return 0;
  if (c === f) return 100;
  if (c.startsWith(f) || f.startsWith(c)) return 80;
  const ct = tokens(column);
  const ft = tokens(field.label);
  const shared = ct.filter((t) => ft.includes(t)).length;
  if (!shared) return 0;
  const score = (shared / Math.max(ct.length, ft.length)) * 60;
  // A matching unit is a good sign ("Viscosity (cP)" against a cP field).
  const unit = field.unit ? normalizeName(field.unit) : '';
  return unit && normalizeName(column).includes(unit) ? score + 10 : score;
}

export const seriesFields = (schema: SectionSchema): FieldDef[] => schema.fields.filter((f) => f.type === 'series');

/** Fields that can take one value per entry. */
export const plainFields = (schema: SectionSchema): FieldDef[] =>
  schema.fields.filter((f) => ['number', 'text', 'date', 'select', 'longtext', 'url', 'tags'].includes(f.type));

export interface GuessInput {
  header: string[];
  /** A few rows of the body, used to see which columns hold numbers. */
  body?: string[][];
  schema: SectionSchema;
  instrument?: Instrument;
  /** Which measurement table to fill, when the section has more than one. */
  seriesField?: string;
}

/**
 * The first guess at what each column is. Field names in the section win;
 * after that the instrument's usual column names are used; a text column at
 * the front names the entry, and numbers beside a time column are readings.
 */
export function guessMapping({ header, body = [], schema, instrument, seriesField }: GuessInput): Mapping {
  const series = seriesFields(schema);
  const target = series.find((f) => f.id === seriesField) ?? series[0];
  const plain = plainFields(schema);
  const numeric = header.map((_, i) => body.filter((r) => /\d/.test(r[i] ?? '')).length);
  const mostlyNumber = (i: number) => body.length > 0 && numeric[i] >= Math.ceil(body.length / 2);

  const out: Mapping = header.map(() => ({ kind: 'ignore' }) as Target);
  let haveTitle = false;
  let haveTime = false;

  // 1. A column that is plainly one of the section's own fields.
  const taken = new Set<string>();
  header.forEach((h, i) => {
    let best: { f: FieldDef; s: number } | null = null;
    for (const f of plain) {
      if (taken.has(f.id)) continue;
      const s = nameScore(h, f);
      if (s >= 60 && (!best || s > best.s)) best = { f, s };
    }
    if (best) {
      // The field that names the entry is the entry's name, not a value.
      if (best.f.id === schema.titleField && !haveTitle) {
        out[i] = { kind: 'title' };
        haveTitle = true;
      } else {
        out[i] = { kind: 'field', field: best.f.id };
      }
      taken.add(best.f.id);
    }
  });

  // 2. The time axis of the measurement table.
  if (target) {
    header.forEach((h, i) => {
      if (out[i].kind !== 'ignore' || haveTime) return;
      const axis = `${target.xLabel ?? 'Time'} ${target.xUnit ?? ''}`;
      const matchesAxis = nameScore(h, { ...target, label: axis }) >= 60;
      const byInstrument = instrument?.times?.test(h) ?? false;
      if ((matchesAxis || TIMEISH.test(h) || byInstrument) && mostlyNumber(i)) {
        out[i] = { kind: 'time', field: target.id };
        haveTime = true;
      }
    });
  }

  // 3. What names the entry.
  header.forEach((h, i) => {
    if (out[i].kind !== 'ignore' || haveTitle) return;
    if (TITLEISH.test(h) && !mostlyNumber(i)) {
      out[i] = { kind: 'title' };
      haveTitle = true;
    }
  });

  // 4. Readings: numeric columns the instrument would call values, or any
  //    numeric column once a time axis has been found.
  if (target) {
    header.forEach((h, i) => {
      if (out[i].kind !== 'ignore') return;
      const named = instrument?.values.test(h) ?? false;
      const labelled = nameScore(h, target) >= 50;
      if ((named || labelled || haveTime) && mostlyNumber(i)) out[i] = { kind: 'value', field: target.id };
    });
  }

  // 5. Still nothing, and the first column is text: it names the entry.
  if (!haveTitle) {
    const i = out.findIndex((t, k) => t.kind === 'ignore' && !mostlyNumber(k));
    if (i >= 0) out[i] = { kind: 'title' };
  }
  return out;
}

/** What one column is set to do, in words. */
export function targetLabel(t: Target, schema: SectionSchema): string {
  switch (t.kind) {
    case 'title':
      return 'Names the entry';
    case 'field':
      return schema.fields.find((f) => f.id === t.field)?.label ?? t.field;
    case 'time': {
      const f = schema.fields.find((x) => x.id === t.field);
      return `${f?.label ?? t.field}: ${f?.xLabel ?? 'Time'}${f?.xUnit ? ` (${f.xUnit})` : ''}`;
    }
    case 'value': {
      const f = schema.fields.find((x) => x.id === t.field);
      return `${f?.label ?? t.field}: a reading${f?.unit ? ` (${f.unit})` : ''}`;
    }
    default:
      return 'Skip this column';
  }
}

export const sameMapping = (a: Mapping, b: Mapping): boolean => JSON.stringify(a) === JSON.stringify(b);

/** A saved arrangement for one instrument writing into one section. */
export interface SavedMapping {
  instrument: string;
  section: string;
  header: string[];
  mapping: Mapping;
  savedAt: number;
}

export const mappingId = (instrument: string, section: string) => `_map:${instrument}:${section}`;

/** Whether a saved arrangement still fits the file in front of us. */
export function fits(saved: SavedMapping | undefined, header: string[]): boolean {
  if (!saved) return false;
  if (saved.mapping.length !== header.length) return false;
  const a = saved.header.map(normalizeName).join('|');
  const b = header.map(normalizeName).join('|');
  return a === b;
}
