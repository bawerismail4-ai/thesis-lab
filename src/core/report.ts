// The standing report: where the thesis is, in one screen, from the records.
//
// WHAT THIS IS FOR
// The dashboard used to open on a title and two lists. Lists are honest but
// they are not an answer: "where am I?" is a question about shape - how much
// is done, how fast it is going, what has stalled, which formulations are
// still alive - and you cannot see a shape in a list of the last six things
// you touched.
//
// THE RULE THIS MODULE KEEPS
// Every number here is counted from records that exist. Nothing is a target
// invented to make a ring look full, nothing is estimated, and where a figure
// would be a guess the report says so instead of printing it. A progress bar
// that flatters is worse than no progress bar, because it is consulted on the
// night before a meeting and believed.
//
// WHY WEEKS AND NOT DAYS
// Laboratory work is not daily. A week with nothing in it is normal - a week
// of reading, a week waiting on a stability pull - so the pulse counts weeks
// and names the quiet ones rather than drawing a flat line and implying that
// nothing happened all month.

import { followBatches, type BatchFlow, type StageDef } from './flow';
import type { Rec } from './types';
import type { Vault } from './vault';

/** Monday of the week a moment falls in, as milliseconds. */
export function weekStart(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  // getDay() is 0 on Sunday, and a laboratory week does not start on Sunday.
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return d.getTime();
}

export interface PulseWeek {
  /** Monday of the week, in milliseconds. */
  start: number;
  /** How many records were first written that week. */
  count: number;
  /** A week inside the worked span with nothing in it. */
  quiet: boolean;
}

/**
 * How much was written each week, for the last `weeks` weeks.
 *
 * Counted on createdAt, not updatedAt: re-reading an old record and fixing a
 * typo is not a week's work, and counting it as one turns the pulse into a
 * picture of tidying rather than of the thesis.
 */
export function pulse(recs: Rec[], weeks = 12, now = Date.now()): PulseWeek[] {
  const thisWeek = weekStart(now);
  const WEEK = 7 * 24 * 3600 * 1000;
  const first = thisWeek - (weeks - 1) * WEEK;
  const counts = new Map<number, number>();
  let earliest = Infinity;
  for (const r of recs) {
    const w = weekStart(r.createdAt);
    if (w < earliest) earliest = w;
    if (w < first) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const out: PulseWeek[] = [];
  for (let i = 0; i < weeks; i++) {
    const start = first + i * WEEK;
    const count = counts.get(start) ?? 0;
    // Only weeks after the first record are "quiet". The empty weeks before
    // you started are not silence, they are weeks you had not begun.
    out.push({ start, count, quiet: count === 0 && start >= earliest });
  }
  return out;
}

export interface Funnel {
  /** The stages in order, with how many batches have cleared each. */
  steps: { stage: StageDef; passed: number; stopped: number; waiting: number }[];
  batches: number;
  /** Batches stopped by a criterion somewhere. */
  stopped: number;
}

/**
 * The formulations, and how far each has got.
 *
 * This reuses the flow engine rather than counting records itself, so the
 * dashboard and the board can never disagree about whether a batch is alive.
 */
export function funnel(v: Vault): Funnel | null {
  const { stages, batches } = followBatches(v);
  if (!stages.length || !batches.length) return null;
  const steps = stages.map((stage) => {
    let passed = 0;
    let stopped = 0;
    let waiting = 0;
    for (const b of batches) {
      const s = b.stages.find((x) => x.stage.id === stage.id);
      if (!s) continue;
      if (s.state === 'passed') passed++;
      else if (s.state === 'failed') stopped++;
      else waiting++;
    }
    return { stage, passed, stopped, waiting };
  });
  return {
    steps,
    batches: batches.length,
    stopped: batches.filter((b: BatchFlow) => b.stoppedAt).length,
  };
}

export interface Report {
  /** Morning, afternoon or evening, by the clock on this device. */
  partOfDay: 'morning' | 'afternoon' | 'evening';
  /** One sentence: the thing worth knowing before anything else. */
  headline: string;
  weeks: PulseWeek[];
  /** Records written in the span the pulse covers. */
  inSpan: number;
  /** Records written in the span before that, for a direction of travel. */
  inPrevious: number;
  /** Every record, ever. */
  total: number;
  /** Sections with something in them, out of the sections that exist. */
  sectionsUsed: number;
  sections: number;
  /** The busiest sections in the span. */
  ranked: { id: string; name: string; icon?: string; count: number }[];
  funnel: Funnel | null;
  /** The last day anything was written, or null on an empty notebook. */
  lastWorked: number | null;
}

export function partOfDay(now = Date.now()): 'morning' | 'afternoon' | 'evening' {
  const h = new Date(now).getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

/**
 * The headline sentence.
 *
 * In order of what a person needs to hear first: nothing recorded at all, a
 * formulation stopped by a criterion, a long silence, a good week, and
 * otherwise plainly where the work stands. It never congratulates and it
 * never scolds - it reports.
 */
function headlineFor(r: Omit<Report, 'headline'>, now: number): string {
  if (r.total === 0) return 'Nothing recorded yet. Any section will take its first entry.';
  const f = r.funnel;
  if (f && f.stopped > 0) {
    const one = f.stopped === 1;
    return `${f.stopped} of ${f.batches} formulation${f.batches === 1 ? '' : 's'} ${one ? 'has' : 'have'} been stopped by a criterion.`;
  }
  const days = r.lastWorked === null ? 0 : Math.floor((now - r.lastWorked) / 86400000);
  if (days >= 14) return `Nothing has been recorded for ${days} days.`;
  const thisWeek = r.weeks[r.weeks.length - 1]?.count ?? 0;
  if (thisWeek > 0) {
    return `${thisWeek} entr${thisWeek === 1 ? 'y' : 'ies'} this week, ${r.total} in all, across ${r.sectionsUsed} section${r.sectionsUsed === 1 ? '' : 's'}.`;
  }
  return `${r.total} entr${r.total === 1 ? 'y' : 'ies'} so far, across ${r.sectionsUsed} section${r.sectionsUsed === 1 ? '' : 's'}.`;
}

export function buildReport(v: Vault, weeks = 12, now = Date.now()): Report {
  const schemas = v.schemas();
  const all: Rec[] = [];
  const ranked: { id: string; name: string; icon?: string; count: number }[] = [];
  const WEEK = 7 * 24 * 3600 * 1000;
  const from = weekStart(now) - (weeks - 1) * WEEK;
  const before = from - weeks * WEEK;
  let inSpan = 0;
  let inPrevious = 0;
  let sectionsUsed = 0;
  let lastWorked: number | null = null;

  for (const s of schemas) {
    const recs = v.list(s.id);
    if (recs.length) sectionsUsed++;
    let here = 0;
    for (const r of recs) {
      all.push(r);
      if (lastWorked === null || r.createdAt > lastWorked) lastWorked = r.createdAt;
      if (r.createdAt >= from) {
        inSpan++;
        here++;
      } else if (r.createdAt >= before) inPrevious++;
    }
    if (here) ranked.push({ id: s.id, name: s.name, ...(s.icon ? { icon: s.icon } : {}), count: here });
  }
  ranked.sort((a, b) => b.count - a.count);

  const base: Omit<Report, 'headline'> = {
    partOfDay: partOfDay(now),
    weeks: pulse(all, weeks, now),
    inSpan,
    inPrevious,
    total: all.length,
    sectionsUsed,
    sections: schemas.length,
    ranked: ranked.slice(0, 6),
    funnel: funnel(v),
    lastWorked,
  };
  return { ...base, headline: headlineFor(base, now) };
}
