// The writer that works on any section, including ones that do not exist yet.
//
// A hand-written writer per experiment reads better, and the next file has
// several. But a thesis tool that only writes the paragraphs someone thought
// of in advance is a trap: the student adds a section in March, finishes the
// work in April, and the writing desk has nothing to say about it.
//
// So this is the floor. Give it any section and it produces a methods
// paragraph from the procedure that section carries, and a results paragraph
// from whatever numbers are in its entries - with the mean, the spread and
// the n, the citation from the procedure's own sources, and a question
// wherever a thesis needs something the records do not hold.

import { draftFromRecord, draftMethods, isPlural } from '../core/methodsDraft';
import { numericValue, recordTitle, sortRecords } from '../core/records';
import { fmt } from '../calc/stats';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import { listOf, Pen, passage, sentence, withCite, type AskSpec } from './pen';
import type { Exhibit, Passage, WriteContext } from './types';

const NUMERIC = new Set(['number', 'replicates', 'series']);

/** The procedure a section's steps field points at, where it names one. */
export function procedureOf(schema: SectionSchema): string | undefined {
  const steps = schema.fields.find((f) => f.type === 'steps');
  return steps?.fromProcedure;
}

/**
 * The questions a Methods paragraph cannot do without.
 *
 * These are the things an examiner asks and a notebook rarely holds, because
 * the person at the bench knew them and never wrote them down. They are
 * asked once per section, not once per entry.
 */
export function methodQuestions(schema: SectionSchema): AskSpec[] {
  const out: AskSpec[] = [];
  const hasNumbers = schema.fields.some((f) => NUMERIC.has(f.type));
  out.push({
    id: 'instrument',
    question: `Which instrument did you use for ${schema.name.toLowerCase()}, and what model?`,
    why: 'A method has to name the instrument. "A viscometer" cannot be repeated; "a Brookfield DV2T, spindle 62" can.',
    placeholder: 'instrument and model',
  });
  if (hasNumbers) {
    out.push({
      id: 'replicates',
      question: `How many times was each sample measured in ${schema.name.toLowerCase()}?`,
      why: 'The n behind a mean is the difference between a result and an anecdote. If every sample was read in triplicate, say three.',
      kind: 'number',
      placeholder: 'number of replicates',
    });
    out.push({
      id: 'temperature',
      question: 'At what temperature were these measurements made?',
      why: 'Viscosity, gelation and solubility all move with temperature. A reading without one cannot be compared with anybody else\u2019s.',
      kind: 'text',
      unit: '\u00b0C',
      placeholder: 'temperature',
    });
  }
  return out;
}

/** Every numeric field in a section that actually has readings behind it. */
/**
 * The measurements this section can honestly report, and the ones it cannot.
 *
 * A measurement is reportable when it was recorded for EVERY entry. One
 * recorded for some entries is held back: the mean of four batches out of
 * seven, written as "the mean", is a false statement about the set, and it
 * is the kind that survives into a printed thesis because nothing about it
 * looks wrong. Those are named instead, so the student knows what to go and
 * measure rather than wondering why a column is missing.
 */
export function measuredFields(
  v: Vault,
  schema: SectionSchema,
): { field: FieldDef; values: number[]; recIds: string[] }[] {
  return splitMeasured(v, schema).whole;
}

export function splitMeasured(
  v: Vault,
  schema: SectionSchema,
): {
  whole: { field: FieldDef; values: number[]; recIds: string[] }[];
  partial: { field: FieldDef; have: number; of: number }[];
} {
  const recs = v.list(schema.id);
  const whole: { field: FieldDef; values: number[]; recIds: string[] }[] = [];
  const partial: { field: FieldDef; have: number; of: number }[] = [];
  for (const f of schema.fields) {
    if (!NUMERIC.has(f.type)) continue;
    const values: number[] = [];
    const recIds: string[] = [];
    for (const r of recs) {
      const n = numericValue(f, r.data[f.id]);
      if (n !== null && Number.isFinite(n)) {
        values.push(n);
        recIds.push(r.id);
      }
    }
    if (values.length === 0) continue; // not measured at all: nothing to say
    if (values.length === recs.length) whole.push({ field: f, values, recIds });
    else partial.push({ field: f, have: values.length, of: recs.length });
  }
  return { whole, partial };
}

/** The entries oldest first, which is the order a results table is read in. */
function inOrder(v: Vault, schema: SectionSchema): Rec[] {
  return sortRecords(v.list(schema.id), schema).reverse();
}

/**
 * A table of every entry against every measured field.
 *
 * Built only when there is more than one entry: a one-row table is a
 * sentence, and padding a results chapter with one-row tables is a habit
 * examiners comment on.
 */
export function resultsTable(v: Vault, schema: SectionSchema): Exhibit | null {
  const measured = measuredFields(v, schema); // whole columns only
  const recs = inOrder(v, schema);
  if (measured.length === 0 || recs.length < 2) return null;
  const columns = [schema.name, ...measured.map((m) => (m.field.unit ? `${m.field.label} (${m.field.unit})` : m.field.label))];
  const rows = recs.map((r) => [
    recordTitle(r, schema),
    ...measured.map((m) => {
      const n = numericValue(m.field, r.data[m.field.id]);
      return n === null || !Number.isFinite(n) ? '\u2014' : fmt(n, 3);
    }),
  ]);
  return {
    kind: 'table',
    label: '',
    caption: `${schema.name}: every value recorded.`,
    columns,
    rows,
  };
}

export interface GenericInput {
  schema: SectionSchema;
  ctx: WriteContext;
  /** Where this falls in the order of the work. */
  order: number;
  /** The procedure text this method rests on, for the citation. */
  basedOn?: string;
}

export function writeGeneric(input: GenericInput): { passages: Passage[]; pen: Pen } {
  const { schema, ctx, order, basedOn } = input;
  const pen = new Pen(schema.id, ctx.answers, ctx.library);
  const recs = inOrder(ctx.v, schema);
  const out: Passage[] = [];

  /* ------------------------------------------------------------- methods */

  const methodParas: string[] = [];
  // The procedure, turned from instructions into the past tense. This is the
  // student's own written method, rearranged - not a description of it.
  const withSteps = recs.find((r) => {
    const f = schema.fields.find((x) => x.type === 'steps');
    return f && r.data[f.id];
  });
  if (withSteps) {
    const draft = draftMethods(draftFromRecord(withSteps, schema));
    // The drafter already splits the method into its parts (preparation,
    // measurement, and so on); each becomes a paragraph.
    for (const part of draft.parts) if (part.body.trim()) methodParas.push(part.body.trim());
  }

  const instrument = pen.ask(methodQuestions(schema)[0]!);
  const qs = methodQuestions(schema);
  const reps = qs.find((q) => q.id === 'replicates');
  const temp = qs.find((q) => q.id === 'temperature');

  const opener = sentence(
    methodParas.length
      ? `Measurements were made on ${instrument}`
      : // "Formulation batches was carried out" is the sort of thing that
        // makes a reader distrust everything after it.
        `${schema.name} ${isPlural(schema.name) ? 'were' : 'was'} carried out as described below, using ${instrument}`,
    reps ? `with each sample measured ${pen.ask(reps)} times` : '',
    temp ? `at ${pen.ask(temp)}` : '',
  );
  methodParas.push(basedOn ? withCite(opener, pen.cite(basedOn)) : opener);

  out.push(
    passage(schema.id, 'methods', schema.name, order, methodParas, pen),
  );

  /* ------------------------------------------------------------- results */

  const { whole: measured, partial } = splitMeasured(ctx.v, schema);
  const resultParas: string[] = [];
  if (measured.length) {
    const lines = measured.map((m) => {
      const unit = m.field.unit;
      const label = m.field.label.toLowerCase();
      if (m.values.length === 1) {
        return `${label} was ${pen.num(m.values[0]!, 3, unit)}`;
      }
      // A column with one value repeated is a condition that was held, not
      // a result that varied. "50 +/- 0, ranging from 50 to 50" is true and
      // unreadable, and it invites a reader to think a spread was measured.
      const same = m.values.every((x) => x === m.values[0]);
      if (same) return `${label} was ${pen.num(m.values[0]!, 3, unit)} throughout`;
      return `${label} was ${pen.summary(m.values, unit)}, ranging ${pen.range(m.values, unit)}`;
    });
    resultParas.push(
      sentence(
        `Across ${recs.length === 1 ? 'the single preparation' : `the ${recs.length} preparations`} tested,`,
        listOf(lines),
      ),
    );
    if (partial.length) {
      // Said in the draft, not hidden in a status line: a reader of the
      // draft should see what was left out and why, and the student should
      // see what is worth going back and measuring.
      resultParas.push(
        sentence(
          `${listOf(partial.map((p) => `${p.field.label.toLowerCase()} (${p.have} of ${p.of})`))}`,
          partial.length === 1 ? 'was recorded for' : 'were recorded for',
          'only some of the preparations, and so is not summarised here',
        ),
      );
    }
  } else {
    resultParas.push(
      sentence(
        `${recs.length} ${recs.length === 1 ? 'entry was' : 'entries were'} recorded for ${schema.name.toLowerCase()}`,
        'without a numerical measurement, so the findings are described rather than tabulated',
      ),
    );
  }

  const table = resultsTable(ctx.v, schema);
  out.push(
    passage(schema.id, 'results', schema.name, order, resultParas, pen, table ? [table] : []),
  );

  return { passages: out, pen };
}
