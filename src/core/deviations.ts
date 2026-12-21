// Protocol deviations: "I did this differently".
//
// A written procedure says what should happen. What actually happens at the
// bench is sometimes different — the water bath was at 92 °C and not 90, the
// gellan was left to hydrate overnight because the day ran out, the second
// replicate was made with a new lot. None of that makes the work wrong, but
// leaving it unwritten does, because the result can no longer be explained.
//
// So every step takes a one-tap note of what was done differently and why. The
// note is kept with the step, is found by the search, can point at the entry
// that came out of it, and is printed in the report under the step it belongs
// to — and all of them together, so nothing is buried.

import { usedSteps, type Step, type StepsValue } from '../calc/steps';
import { newId } from './id';
import { recordTitle } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';
import { procedureSections } from './detect';

/** How much the difference is thought to matter. */
export type Impact = 'none' | 'maybe' | 'yes';

export const IMPACT_WORDS: Record<Impact, string> = {
  none: 'Should not affect the result',
  maybe: 'Might affect the result',
  yes: 'Does affect the result',
};

export interface Deviation {
  id: string;
  /** What was actually done, in your own words. */
  text: string;
  /** Why it happened. */
  why?: string;
  /** When it happened (ms since 1970). */
  at: number;
  /** Which sample or batch it applies to, e.g. "F3". */
  sample?: string;
  /** The entry that came out of it, so the reading and its reason stay joined. */
  recordId?: string;
  impact?: Impact;
}

export function newDeviation(text: string, extra: Partial<Deviation> = {}, now = Date.now()): Deviation {
  return { id: newId(), text: text.trim(), at: now, impact: 'maybe', ...extra };
}

/** Add one to a step of a procedure, counting blank rows out. */
export function addDeviation(value: StepsValue, usedIndex: number, dev: Deviation): StepsValue {
  return editUsedStep(value, usedIndex, (row) => ({ ...row, deviations: [...(row.deviations ?? []), dev] }));
}

export function removeDeviation(value: StepsValue, usedIndex: number, devId: string): StepsValue {
  return editUsedStep(value, usedIndex, (row) => ({
    ...row,
    deviations: (row.deviations ?? []).filter((d) => d.id !== devId),
  }));
}

export function updateDeviation(value: StepsValue, usedIndex: number, dev: Deviation): StepsValue {
  return editUsedStep(value, usedIndex, (row) => ({
    ...row,
    deviations: (row.deviations ?? []).map((d) => (d.id === dev.id ? dev : d)),
  }));
}

/**
 * Changes the nth step that has words in it. The editor keeps blank rows at
 * the end, and they must not shift the numbering.
 */
export function editUsedStep(value: StepsValue, usedIndex: number, patch: (s: Step) => Step): StepsValue {
  let seen = -1;
  return {
    ...value,
    rows: value.rows.map((r) => {
      if ((r.text ?? '').trim() === '') return r;
      seen += 1;
      return seen === usedIndex ? patch(r) : r;
    }),
  };
}

/** How many differences are written down in a procedure. */
export function deviationCount(value?: StepsValue | null): number {
  return usedSteps(value).reduce((n, s) => n + (s.deviations?.length ?? 0), 0);
}

/** One line of text for the search and for the printed list. */
export function deviationText(d: Deviation): string {
  const bits = [d.text.trim()];
  if (d.sample?.trim()) bits.push(`on ${d.sample.trim()}`);
  if (d.why?.trim()) bits.push(`because ${d.why.trim()}`);
  if (d.impact && d.impact !== 'maybe') bits.push(`(${IMPACT_WORDS[d.impact].toLowerCase()})`);
  return bits.join(' — ');
}

/** Every difference in one procedure, with the step it belongs to. */
export interface StepDeviation {
  dev: Deviation;
  /** 1-based, as the step is numbered on screen. */
  step: number;
  stepText: string;
}

export function deviationsOf(value?: StepsValue | null): StepDeviation[] {
  const out: StepDeviation[] = [];
  usedSteps(value).forEach((s, i) => {
    for (const dev of s.deviations ?? []) out.push({ dev, step: i + 1, stepText: s.text.trim() });
  });
  return out;
}

/** Every difference written anywhere in the app, newest first. */
export interface FoundDeviation extends StepDeviation {
  col: string;
  recId: string;
  /** The procedure it is in, named. */
  procedure: string;
  /** The section the procedure lives in. */
  section: string;
  fieldId: string;
}

export function allDeviations(v: Vault): FoundDeviation[] {
  const out: FoundDeviation[] = [];
  for (const { schema, field } of procedureSections(v)) {
    for (const rec of v.list(schema.id)) {
      const value = rec.data[field.id] as StepsValue | undefined;
      for (const d of deviationsOf(value)) {
        out.push({
          ...d,
          col: schema.id,
          recId: rec.id,
          procedure: recordTitle(rec, schema),
          section: schema.name,
          fieldId: field.id,
        });
      }
    }
  }
  return out.sort((a, b) => b.dev.at - a.dev.at);
}

/** The ones that were said to matter — what a reader of the thesis needs first. */
export function mattering(list: FoundDeviation[]): FoundDeviation[] {
  return list.filter((d) => d.dev.impact === 'yes');
}

/** Rows for the printed table of differences. */
export function deviationRows(list: FoundDeviation[], dateOf: (ms: number) => string): string[][] {
  return list.map((d) => [
    dateOf(d.dev.at),
    `${d.procedure} · step ${d.step}`,
    d.dev.sample?.trim() || '—',
    deviationText(d.dev),
    d.dev.impact ? IMPACT_WORDS[d.dev.impact] : IMPACT_WORDS.maybe,
  ]);
}

/** Which entry a difference points at, if it is still there. */
export function linkedRecord(v: Vault, d: Deviation): { rec: Rec; schema?: SectionSchema } | null {
  if (!d.recordId) return null;
  const rec = v.get(d.recordId);
  return rec ? { rec, schema: v.schema(rec.col) } : null;
}
