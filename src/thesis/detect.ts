// Knowing when a piece of work is finished.
//
// The student asked for this to be per step, not per stage: finish the
// gellan ladder and the gellan ladder gets written, whatever else is still
// running. So "finished" has to be read off the records themselves.
//
// What counts as finished, in order of how much it proves:
//
//   1. A decision gate on the section has been passed. The strongest signal
//      there is - the student has formally closed the stage.
//   2. A screening grid (a ladder, a matrix) has every row judged against a
//      written go/no-go rule, with nothing left incomplete.
//   3. Entries exist and their result fields are filled. The ordinary case.
//
// And one that matters as much: STALE. Once something is written, the
// records underneath it can still change - a repeat run, a corrected
// transcription. Writing that silently went out of date would be worse than
// no writing, so every unit remembers the records it was written from and
// says when they have moved.

import { gateOutcome, isGate } from '../calc/gate';
import { isScreening, judgeAll, type ScreeningValue } from '../calc/preform';
import type { Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import type { Readiness, UnitState } from './types';

/** Fields that carry a result, as opposed to a label or a note. */
const RESULT_TYPES = new Set([
  'number',
  'replicates',
  'series',
  'screening',
  'calibration',
  'gate',
  'select',
  'grade',
]);

export function resultFields(schema: SectionSchema) {
  return schema.fields.filter((f) => RESULT_TYPES.has(f.type));
}

/** Has this field actually been filled in on this record? */
export function filled(rec: Rec, fieldId: string, type: string): boolean {
  const v = rec.data[fieldId];
  if (v === undefined || v === null || v === '') return false;
  if (type === 'screening' && isScreening(v)) {
    const judged = judgeAll(v as ScreeningValue);
    return judged.length > 0 && judged.some((r) => r.verdict !== 'incomplete');
  }
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v as object).length > 0;
  return true;
}

/**
 * A screening grid counts as done when every row has been judged and none is
 * left incomplete. A half-filled ladder is the commonest reason a result
 * paragraph would be wrong, because the missing rows are usually the ones
 * that failed.
 */
export function screeningDone(value: ScreeningValue): { done: number; total: number } {
  const judged = judgeAll(value);
  return { done: judged.filter((r) => r.verdict !== 'incomplete').length, total: judged.length };
}

/**
 * Has the gate on this record been DECIDED?
 *
 * Decided, not passed. A candidate that was rejected still belongs in the
 * thesis - a formulation that failed its gate is a result, and leaving it
 * out is how a results chapter quietly becomes a sales pitch. What matters
 * for the writing is that the work reached a verdict, whichever way it went.
 */
export function gateDecided(rec: Rec, schema: SectionSchema): boolean {
  const gate = schema.fields.find((f) => f.type === 'gate');
  if (!gate) return false;
  const v = rec.data[gate.id];
  if (!isGate(v)) return false;
  return gateOutcome(v).decision !== 'undecided';
}

/**
 * A fingerprint of everything a unit was written from.
 *
 * It has to change when a value changes and NOT change when something
 * unrelated does, or the student would be told their writing is out of date
 * every time they opened the app. So it is built from the record ids and
 * their updatedAt stamps, which is exactly "did any of these entries change".
 */
export function fingerprint(recs: Rec[]): string {
  return recs
    .map((r) => `${r.id}@${r.updatedAt}`)
    .sort()
    .join(',');
}

export interface DetectInput {
  v: Vault;
  sections: string[];
  /** The fingerprint stored when this unit was last written, if it was. */
  writtenFrom?: string;
  /** Whether every question this unit asked has been answered. */
  allAnswered: boolean;
  /** The fewest entries this unit needs before it can say anything. */
  needs?: number;
}

export function detect(input: DetectInput): Readiness & { fingerprint: string } {
  const { v, sections, writtenFrom, allAnswered, needs = 1 } = input;
  const recs: Rec[] = [];
  const schemas: SectionSchema[] = [];
  for (const id of sections) {
    const s = v.schemas().find((x) => x.id === id);
    if (!s) continue;
    schemas.push(s);
    recs.push(...v.list(id));
  }
  const print = fingerprint(recs);

  if (recs.length === 0) {
    return {
      state: 'not-started',
      done: 0,
      total: needs,
      why: 'Nothing recorded here yet.',
      fingerprint: print,
    };
  }

  // How much of what matters has been filled in - counted COLUMN by column,
  // not field by field across the section.
  //
  // This distinction decides whether the feature works at all. A section
  // like Formulation batches carries eighteen measurable fields, and no
  // student fills all eighteen: they measure the six that their design
  // calls for. Counting every field against every entry made such a section
  // permanently "in progress", so it was never written up - the writing
  // waited for measurements that were never going to be taken.
  //
  // Judged per column, the honesty is kept exactly where it belongs: a
  // measurement recorded for EVERY entry can be summarised, because the
  // mean of that column is the mean of the whole set. A measurement
  // recorded for some entries only is left out and named, because the mean
  // of three batches out of five, reported as the mean, is the actual
  // error this rule exists to prevent.
  let done = 0;
  let total = 0;
  let anyGate = false;
  let anyGrid = false;
  const partial: string[] = [];
  for (const s of schemas) {
    const fields = resultFields(s);
    const list = v.list(s.id);
    if (list.length === 0) continue;
    for (const rec of list) if (gateDecided(rec, s)) anyGate = true;

    for (const f of fields) {
      // A grid or a gate is a whole result in one field: judged on its own
      // terms, by the entry it sits in, not by how many entries have one.
      if (f.type === 'screening' || f.type === 'gate' || f.type === 'calibration') {
        for (const rec of list) {
          const val = rec.data[f.id];
          if (f.type === 'screening' && isScreening(val)) {
            const grid = screeningDone(val as ScreeningValue);
            done += grid.done;
            total += Math.max(grid.total, 1);
            if (grid.done > 0 && grid.done >= grid.total) anyGrid = true;
          } else if (filled(rec, f.id, f.type)) {
            done += 1;
            total += 1;
            anyGrid = true;
          }
        }
        continue;
      }

      // An ordinary measurement: a column across the entries.
      const have = list.filter((rec) => filled(rec, f.id, f.type)).length;
      if (have === 0) continue; // never attempted: not a gap, just not measured
      total += list.length;
      done += have;
      if (have < list.length) partial.push(f.label);
    }
  }

  // Ready when there is something whole to say: a decided gate, a judged
  // grid, or at least one measurement recorded for every entry.
  const enough = (anyGate || anyGrid || done > 0) && recs.length >= needs;
  const settled = (st: UnitState): Readiness & { fingerprint: string } => ({
    state: st,
    done,
    total,
    why: whyFor(st, done, total, anyGate, partial),
    fingerprint: print,
  });

  if (!enough) return settled('in-progress');
  if (writtenFrom && writtenFrom !== print) return settled('stale');
  if (!allAnswered) return settled('waiting');
  if (writtenFrom === print) return settled('written');
  return settled('ready');
}

function whyFor(
  state: UnitState,
  done: number,
  total: number,
  gate: boolean,
  partial: string[] = [],
): string {
  const held = partial.length
    ? ` ${partial.length === 1 ? `${partial[0]} is` : `${partial.slice(0, 3).join(', ')} are`} recorded for only some entries, so ${partial.length === 1 ? 'it is' : 'they are'} left out rather than averaged over a part of the set.`
    : '';
  switch (state) {
    case 'not-started':
      return 'Nothing recorded here yet.';
    case 'in-progress':
      return done === 0
        ? 'Entries exist, but no measurement has been recorded in them yet.'
        : `${done} of ${total} measurements recorded. The writing waits until a measurement is complete across the entries, so a paragraph never reports part of a set as if it were all of it.`;
    case 'ready':
      return (
        (gate
          ? 'The decision gate on this work has been decided, so it is ready to write - whichever way it went.'
          : `Written from the ${done} of ${total} values recorded.`) + held
      );
    case 'waiting':
      return 'Written, but some questions are still open. Answer them and the sentences complete themselves.';
    case 'written':
      return `Written, and nothing is outstanding.${held}`;
    case 'stale':
      return 'The entries behind this changed after it was written. Rewrite it so the thesis matches the notebook.';
  }
}
