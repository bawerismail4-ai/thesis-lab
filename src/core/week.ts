// What happened this week, in one page you can hand over.
//
// WHY A WEEK
// Supervision runs on weeks. The question at a meeting is never "how is the
// project going" in the abstract - it is "what did you do since we last
// spoke, and what is stuck". This answers exactly that from the notebook,
// so the answer is the record rather than a recollection of it.
//
// WHAT IT COUNTS
// Entries written in the week, grouped by the section they went into; the
// batches that were written or changed; the deviations recorded against
// procedure steps; and what is overdue now. Every one of those is a thing
// in the notebook with a timestamp. There is no progress score, because a
// week in a laboratory does not have one.
//
// A WEEK THAT WAS QUIET IS REPORTED AS QUIET
// It does not reach backwards for something to show. Weeks with nothing in
// them happen in every thesis - reading weeks, teaching weeks, ill weeks -
// and a report that invents activity for them is worse than useless at a
// meeting where the other person was there.

import { deviationsOf, type Deviation } from './deviations';
import type { StepsValue } from '../calc/steps';
import { isEmpty } from './records';
import { weekStart } from './report';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export interface WeekEntry {
  section: string;
  title: string;
  at: number;
  to: string;
}

export interface WeekDeviation {
  section: string;
  title: string;
  dev: Deviation;
  /** Which step of the procedure it was written against, 1-based. */
  step: number;
}

export interface WeekReport {
  /** Monday 00:00 of the week being reported. */
  start: number;
  /** The Monday after it. */
  end: number;
  /** Entries written in the week, newest first. */
  entries: WeekEntry[];
  /** How many entries went into each section, biggest first. */
  bySection: { section: string; n: number }[];
  /** Entries changed this week that were written before it. */
  revisited: number;
  deviations: WeekDeviation[];
  /** One sentence for the top of the page. */
  headline: string;
}

function titleOf(rec: Rec, schema?: SectionSchema): string {
  const f = schema?.titleField;
  const t = f ? rec.data[f] : undefined;
  const s = t === null || t === undefined ? '' : String(t).trim();
  return s || 'Untitled entry';
}

/**
 * The report for the week containing `when` (default: now).
 *
 * `weeks` back shifts it: 1 means last week.
 */
export function weekReport(v: Vault, back = 0, now = Date.now()): WeekReport {
  const start = weekStart(now) - back * 7 * 24 * 3600 * 1000;
  const end = start + 7 * 24 * 3600 * 1000;
  const schemas = new Map(v.schemas().map((s: SectionSchema) => [s.id, s]));

  const entries: WeekEntry[] = [];
  const counts = new Map<string, number>();
  const deviations: WeekDeviation[] = [];
  let revisited = 0;

  for (const rec of v.allUserRecords()) {
    const schema = schemas.get(rec.col);
    const name = schema?.name ?? rec.col;
    if (rec.createdAt >= start && rec.createdAt < end) {
      entries.push({ section: name, title: titleOf(rec, schema), at: rec.createdAt, to: `#/r/${rec.col}/${rec.id}` });
      counts.set(name, (counts.get(name) ?? 0) + 1);
    } else if (rec.updatedAt >= start && rec.updatedAt < end) {
      revisited++;
    }

    // Deviations live inside steps fields, and carry their own timestamp -
    // which is the one that matters: a deviation written on Thursday belongs
    // to Thursday's week even if the entry was started a month before.
    if (!schema) continue;
    for (const f of schema.fields) {
      if (f.type !== 'steps') continue;
      const value = rec.data[f.id];
      if (isEmpty(value)) continue;
      for (const found of deviationsOf(value as StepsValue)) {
        if (found.dev.at >= start && found.dev.at < end) {
          deviations.push({ section: name, title: titleOf(rec, schema), dev: found.dev, step: found.step });
        }
      }
    }
  }

  entries.sort((a, b) => b.at - a.at);
  const bySection = [...counts.entries()]
    .map(([section, n]) => ({ section, n }))
    .sort((a, b) => b.n - a.n || a.section.localeCompare(b.section));

  return { start, end, entries, bySection, revisited, deviations, headline: headline(entries, revisited, deviations) };
}

function headline(entries: WeekEntry[], revisited: number, deviations: WeekDeviation[]): string {
  if (entries.length === 0 && revisited === 0) {
    return 'Nothing was written in the notebook this week.';
  }
  const bits: string[] = [];
  bits.push(`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} written`);
  if (revisited) bits.push(`${revisited} older ${revisited === 1 ? 'entry' : 'entries'} changed`);
  if (deviations.length) {
    bits.push(`${deviations.length} ${deviations.length === 1 ? 'deviation' : 'deviations'} recorded`);
  }
  return `${bits.join(', ')}.`;
}

/** Monday 3 November 2025 — Sunday 9 November 2025. */
export function weekTitle(r: WeekReport): string {
  const d = (t: number) =>
    new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  return `${d(r.start)} to ${d(r.end - 86400000)}`;
}
