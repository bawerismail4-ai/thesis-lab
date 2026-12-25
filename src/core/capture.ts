// Taking a reading written under a step and putting it where it belongs.
//
// A step in a procedure can carry result boxes (see src/calc/steps.ts). What
// you write in them is kept with the step, so the procedure holds the record
// of what actually happened at the bench. This module also copies the reading
// into the section it belongs to — a gelation time written under a step turns
// into a record in the Gelation time section — so the same number reaches the
// dashboard, the analysis and the thesis chapter without being typed twice.

import { captureSteps, type Step, type StepCapture, type StepReading, type StepsValue } from '../calc/steps';
import type { FieldDef, FieldValue, Rec, SectionSchema } from './types';
import { isEmpty, valueText } from './records';

/** Field ids a sample name is usually kept under. */
const SAMPLE_IDS = ['batchLabel', 'sample', 'code', 'name', 'title'];
/** Field ids a free note is usually kept under. */
const NOTE_IDS = ['notes', 'observations', 'result', 'comment'];

/** Can a value written in `from` be kept in `to` without changing its meaning? */
export function typesFit(from: FieldDef, to: FieldDef): boolean {
  if (from.type === to.type) return true;
  const textish = ['text', 'longtext', 'select', 'url'];
  if (textish.includes(from.type) && ['text', 'longtext'].includes(to.type)) return true;
  if (from.type === 'number' && to.type === 'replicates') return true;
  return false;
}

/** Turn a value into the shape the receiving field wants. */
export function fitValue(from: FieldDef, to: FieldDef, v: FieldValue): FieldValue {
  if (from.type === to.type) return v;
  if (from.type === 'number' && to.type === 'replicates') return v === null || v === undefined ? [] : [v as number];
  return v;
}

/**
 * The field of a section that says which sample a record is about.
 *
 * A `link` counts, and is the better answer where it exists: a section whose
 * test runs on several kinds of sample - gelation in nasal fluid and spray
 * performance run on a gellan rung, a combination matrix or a design batch -
 * names the sample by pointing at its record rather than by someone typing
 * the name again, which is how two records about the same sample end up
 * spelled differently and stop being comparable.
 */
const NAMES_A_SAMPLE = ['text', 'select', 'link'];

export function sampleField(schema: SectionSchema): FieldDef | undefined {
  const byId = schema.fields.find((f) => SAMPLE_IDS.includes(f.id) && NAMES_A_SAMPLE.includes(f.type));
  if (byId) return byId;
  const title = schema.fields.find((f) => f.id === schema.titleField);
  return title && NAMES_A_SAMPLE.includes(title.type) ? title : undefined;
}

/** The field of a section that takes loose notes. */
export function noteField(schema: SectionSchema): FieldDef | undefined {
  return schema.fields.find((f) => NOTE_IDS.includes(f.id) && ['longtext', 'text'].includes(f.type));
}

export interface Mapping {
  /** Boxes that have a home in the section, box id → section field. */
  matched: { from: FieldDef; to: FieldDef }[];
  /** Boxes with no home there; they are written into the notes instead. */
  loose: FieldDef[];
}

/** Which boxes of a capture fit which fields of the receiving section. */
export function mapCapture(capture: StepCapture, schema: SectionSchema): Mapping {
  const matched: Mapping['matched'] = [];
  const loose: FieldDef[] = [];
  const sample = sampleField(schema);
  for (const from of capture.fields) {
    const to = schema.fields.find((f) => f.id === from.id && f.id !== sample?.id && typesFit(from, f));
    if (to) matched.push({ from, to });
    else loose.push(from);
  }
  return { matched, loose };
}

/** The line that says where a copied reading came from. */
export const fromLine = (procedure: string, step: number): string =>
  `Written at step ${step} of \u201c${procedure}\u201d.`;

export interface CopyInput {
  capture: StepCapture;
  reading: StepReading;
  schema: SectionSchema;
  /** The procedure the step belongs to, named in the copy. */
  procedure: string;
  /** Which step it was, counted from 1. */
  step: number;
  /** The record already made from this reading, if there is one. */
  existing?: Rec;
  /** Today, as yyyy-mm-dd. */
  today: string;
}

/**
 * The data for the record in the receiving section. Fields that section has
 * and the boxes do not are left exactly as they were, so anything added in the
 * section itself survives being copied over.
 */
export function copyData(input: CopyInput): Rec['data'] {
  const { capture, reading, schema, existing, today } = input;
  const data: Rec['data'] = { ...(existing?.data ?? {}) };
  const { matched, loose } = mapCapture(capture, schema);

  const sample = sampleField(schema);
  if (sample && (reading.sample ?? '').trim()) data[sample.id] = reading.sample.trim();

  const dateId = schema.dateField;
  if (dateId && isEmpty(data[dateId])) data[dateId] = today;

  for (const { from, to } of matched) {
    const v = reading.values[from.id];
    if (isEmpty(v)) continue;
    data[to.id] = fitValue(from, to, v);
  }

  // Anything with no home of its own, plus the line saying where it came from.
  const note = noteField(schema);
  if (note) {
    const extra = loose
      .filter((f) => !isEmpty(reading.values[f.id]))
      .map((f) => `${f.label}: ${valueText(f, reading.values[f.id])}`);
    const stamp = fromLine(input.procedure, input.step);
    const kept = String(data[note.id] ?? '')
      .split('\n')
      .filter((l) => l.trim() !== '' && l.trim() !== stamp && !extra.some((e) => e.split(':')[0] === l.split(':')[0]));
    const lines = [...kept, ...extra, stamp];
    data[note.id] = lines.join('\n');
  }

  return data;
}

/** A short line describing what was written, for the step itself. */
export function readingSummary(capture: StepCapture, reading: StepReading): string {
  const bits = capture.fields
    .filter((f) => !isEmpty(reading.values[f.id]))
    .map((f) => {
      const text = valueText(f, reading.values[f.id]);
      const short = text.includes('\u2192') ? text.split('\u2192')[1].trim() : text;
      return `${f.label} ${short}`;
    });
  const head = (reading.sample ?? '').trim();
  if (!bits.length) return head || 'nothing written yet';
  return [head, bits.join(' \u00b7 ')].filter(Boolean).join(': ');
}

/** Rows for the printed table of everything written down under the steps. */
export function readingRows(steps: StepsValue | undefined | null): string[][] {
  const out: string[][] = [];
  for (const { step, capture, readings } of captureSteps(steps)) {
    for (const r of readings) {
      const values = capture.fields
        .filter((f) => !isEmpty(r.values[f.id]))
        .map((f) => `${f.label}: ${valueText(f, r.values[f.id])}`)
        .join('\n');
      out.push([String(step), capture.label, (r.sample ?? '').trim(), values]);
    }
  }
  return out;
}

/**
 * Put the ready-made result boxes onto a procedure that was added before they
 * existed. A step keeps whatever it already has, and is only given boxes if it
 * still reads exactly as the ready-made step does, so nothing you have
 * reworded is touched.
 */
export function fillCaptures(steps: StepsValue, from: Step[]): { steps: StepsValue; added: number } {
  const key = (s: string) => s.trim().toLowerCase();
  let added = 0;
  const rows: Step[] = steps.rows.map((row) => {
    if (row.capture) return row;
    const match = from.find((s) => s.capture && key(s.text) === key(row.text ?? ''));
    if (!match?.capture) return row;
    added += 1;
    return { ...row, capture: structuredClone(match.capture) };
  });
  return { steps: added ? { ...steps, rows } : steps, added };
}
