// What is due — the one screen to look at in the morning.
//
// Nothing here is a separate to-do list. Everything shown is already written
// somewhere in the app: a time point in a study plan, a task, a meeting, a
// reagent's expiry date, a timer still running. This module gathers them and
// puts them in the order they matter.

import {
  hasClockTime,
  isSchedule,
  pullTime,
  urgencyOf,
  usedPulls,
  type Pull,
  type ScheduleValue,
  type Urgency,
} from '../calc/schedule';
import { daysUntil, inventorySections } from './detect';
import { recordTitle } from './records';
import { msLeft, ringing, timerState, type Timer } from './timers';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export type DueKind = 'pull' | 'task' | 'meeting' | 'expiry' | 'timer';

export interface Due {
  kind: DueKind;
  /** What to do, in one line. */
  what: string;
  /** Where it came from, e.g. "Stability study — F3". */
  where: string;
  /** The moment it is due (ms), or null when only a day is known. */
  at: number | null;
  /** The day it is due, for grouping: 2026-03-14. */
  day?: string;
  urgency: Urgency;
  /** Where to go to deal with it. */
  link?: { col: string; recId: string } | { href: string };
  /** The field and row, so it can be ticked from here. */
  tick?: { col: string; recId: string; fieldId: string; pullId: string };
  /** Something extra worth seeing, e.g. "3 of 5 done" or "expired 4 days ago". */
  note?: string;
}

const startOfDay = (now: number) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const dayOf = (ms: number) => {
  const d = new Date(ms);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

/** Sections that hold a plan of time points, with the field it is in. */
export function scheduleSections(v: Vault): { schema: SectionSchema; fieldId: string }[] {
  const out: { schema: SectionSchema; fieldId: string }[] = [];
  for (const s of v.schemas()) {
    for (const f of s.fields) if (f.type === 'schedule') out.push({ schema: s, fieldId: f.id });
  }
  return out;
}

/** Time points from every study plan in the app. */
export function pullsDue(v: Vault, now = Date.now()): Due[] {
  const out: Due[] = [];
  for (const { schema, fieldId } of scheduleSections(v)) {
    for (const rec of v.list(schema.id)) {
      const value = rec.data[fieldId];
      if (!isSchedule(value)) continue;
      const rows = usedPulls(value as ScheduleValue);
      const left = rows.filter((p) => !p.done).length;
      for (const p of rows) {
        if (p.done) continue;
        const urgency = urgencyOf(p, now);
        if (urgency === 'later') continue;
        const t = pullTime(p);
        out.push({
          kind: 'pull',
          what: p.label || 'A sample is due',
          where: `${recordTitle(rec, schema)} · ${schema.name}`,
          at: t,
          day: t == null ? undefined : dayOf(t),
          urgency,
          link: { col: schema.id, recId: rec.id },
          tick: { col: schema.id, recId: rec.id, fieldId, pullId: p.id },
          note: `${rows.length - left} of ${rows.length} time points done`,
        });
      }
    }
  }
  return out;
}

/** Sections that look like a task or meeting list: a date and a status. */
export function taskSections(v: Vault): { schema: SectionSchema; dateId: string; statusId?: string; kindId?: string }[] {
  const out: { schema: SectionSchema; dateId: string; statusId?: string; kindId?: string }[] = [];
  for (const s of v.schemas()) {
    const date = s.fields.find((f) => f.id === (s.dateField ?? 'date') && f.type === 'date');
    if (!date) continue;
    const status = s.fields.find((f) => f.type === 'select' && (f.options ?? []).includes('Done'));
    if (!status) continue;
    const kind = s.fields.find((f) => f.type === 'select' && (f.options ?? []).some((o) => /meeting/i.test(o)));
    out.push({ schema: s, dateId: date.id, statusId: status.id, kindId: kind?.id });
  }
  return out;
}

/** Tasks and meetings that are due today or late. */
export function tasksDue(v: Vault, now = Date.now()): Due[] {
  const out: Due[] = [];
  const today = startOfDay(now);
  for (const { schema, dateId, statusId, kindId } of taskSections(v)) {
    for (const rec of v.list(schema.id)) {
      if (statusId && rec.data[statusId] === 'Done') continue;
      const raw = rec.data[dateId];
      if (!raw) continue;
      const at = new Date(String(raw) + 'T00:00:00').getTime();
      if (Number.isNaN(at)) continue;
      const days = Math.round((at - today) / 86_400_000);
      if (days > 7) continue;
      const isMeeting = kindId ? /meeting/i.test(String(rec.data[kindId] ?? '')) : false;
      out.push({
        kind: isMeeting ? 'meeting' : 'task',
        what: recordTitle(rec, schema),
        where: schema.name,
        at,
        day: dayOf(at),
        urgency: days < 0 ? 'overdue' : days === 0 ? 'today' : 'soon',
        link: { col: schema.id, recId: rec.id },
        note: days < 0 ? `was due ${-days} day${days === -1 ? '' : 's'} ago` : undefined,
      });
    }
  }
  return out;
}

/** Reagents that have run out, or are about to. */
export function expiriesDue(v: Vault, warnDays: number, now = Date.now()): Due[] {
  const out: Due[] = [];
  for (const { schema, expiry } of inventorySections(v)) {
    for (const rec of v.list(schema.id)) {
      const raw = rec.data[expiry.id];
      if (!raw) continue;
      const days = daysUntil(String(raw), new Date(now));
      if (!Number.isFinite(days) || days > warnDays) continue;
      out.push({
        kind: 'expiry',
        what: `${recordTitle(rec, schema)} ${days < 0 ? 'has expired' : days === 0 ? 'expires today' : `expires in ${days} day${days === 1 ? '' : 's'}`}`,
        where: schema.name,
        at: new Date(String(raw) + 'T00:00:00').getTime(),
        day: String(raw).slice(0, 10),
        urgency: days < 0 ? 'overdue' : days === 0 ? 'today' : 'soon',
        link: { col: schema.id, recId: rec.id },
      });
    }
  }
  return out;
}

/** Timers still counting, and timers that have gone off. */
export function timersDue(timers: Timer[], now = Date.now()): Due[] {
  return timers
    .filter((t) => timerState(t, now) !== 'paused')
    .map((t) => ({
      kind: 'timer' as const,
      what: t.label,
      where: 'Timer',
      at: t.endsAt,
      day: dayOf(t.endsAt),
      urgency: (ringing(t, now) ? 'overdue' : msLeft(t, now) <= 3_600_000 ? 'now' : 'today') as Urgency,
      link: t.from ? { col: t.from.col, recId: t.from.recId } : { href: '#/timers' },
      note: ringing(t, now) ? 'finished' : undefined,
    }));
}

const RANK: Record<Urgency, number> = { overdue: 0, now: 1, today: 2, soon: 3, later: 4, done: 5 };

/** Everything due, worst first, then earliest. */
export function dayPlan(
  v: Vault,
  opts: { warnDays: number; timers?: Timer[]; now?: number },
): Due[] {
  const now = opts.now ?? Date.now();
  const all = [
    ...timersDue(opts.timers ?? [], now),
    ...pullsDue(v, now),
    ...tasksDue(v, now),
    ...expiriesDue(v, opts.warnDays, now),
  ];
  // Worst first; and among equally urgent things a ringing timer comes first,
  // because it is the one that wants doing this minute.
  const first = (d: Due) => (d.kind === 'timer' ? 0 : 1);
  return all.sort(
    (a, b) => RANK[a.urgency] - RANK[b.urgency] || first(a) - first(b) || (a.at ?? Infinity) - (b.at ?? Infinity),
  );
}

/** The piles the Today screen shows, in the order it shows them. */
export interface DayPiles {
  overdue: Due[];
  now: Due[];
  today: Due[];
  soon: Due[];
}

export function piles(list: Due[]): DayPiles {
  return {
    overdue: list.filter((d) => d.urgency === 'overdue'),
    now: list.filter((d) => d.urgency === 'now'),
    today: list.filter((d) => d.urgency === 'today'),
    soon: list.filter((d) => d.urgency === 'soon'),
  };
}

/** One plain sentence for the dashboard and for a notification. */
export function daySummary(list: Due[]): string {
  const p = piles(list);
  const late = p.overdue.length;
  const due = p.now.length + p.today.length;
  if (!late && !due && !p.soon.length) return 'Nothing is due today.';
  const bits: string[] = [];
  if (late) bits.push(`${late} late`);
  if (due) bits.push(`${due} due today`);
  if (!late && !due && p.soon.length) bits.push(`${p.soon.length} due this week`);
  return bits.join(', ') + '.';
}

/** Ticks one time point off, wherever it lives. */
export async function tickPull(
  v: Vault,
  where: { col: string; recId: string; fieldId: string; pullId: string },
  done: boolean,
  now = Date.now(),
): Promise<void> {
  const rec = v.get(where.recId);
  if (!rec) return;
  const value = rec.data[where.fieldId];
  if (!isSchedule(value)) return;
  const next: ScheduleValue = {
    ...value,
    rows: value.rows.map((p: Pull) => (p.id === where.pullId ? { ...p, done, doneAt: done ? now : undefined } : p)),
  };
  const label = value.rows.find((p: Pull) => p.id === where.pullId)?.label ?? 'Time point';
  await v.update(rec as Rec, { ...rec.data, [where.fieldId]: next }, `${done ? 'Ticked off' : 'Un-ticked'} “${label}”`);
}

/** How many moments are due, for the badge on the menu. */
export function dueCount(list: Due[]): number {
  return list.filter((d) => d.urgency === 'overdue' || d.urgency === 'now' || d.urgency === 'today').length;
}

/** Whether a moment names a time of day, used to decide how to print it. */
export { hasClockTime };
