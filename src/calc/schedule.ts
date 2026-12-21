// A plan of time points: when each sample is to be taken.
//
// A stability study says "0, 1, 2, 3 and 6 months". A release study says
// "5, 10, 15, 30, 45, 60, 90 and 120 minutes". An overnight hydration says
// "tomorrow at 9". All of them are the same thing: a list of moments, each
// with something to do, each either done or not yet.
//
// Written down this way, the app can say what is due today instead of leaving
// it to memory and a sticky note on the fume hood.

import { newId } from '../core/id';

/** One planned moment. */
export interface Pull {
  id: string;
  /** What to do then, e.g. "Pull the 1-month sample". */
  label: string;
  /**
   * When: `2026-03-14` for a day, or `2026-03-14T09:30` for a time of day.
   * Local time, as typed — never a time zone from somewhere else.
   */
  at: string;
  /** Ticked once it has been done. */
  done?: boolean;
  /** When it was ticked (ms), which is not always when it was due. */
  doneAt?: number;
  /** Anything worth saying about it afterwards. */
  note?: string;
}

export interface ScheduleValue {
  type: 'schedule';
  rows: Pull[];
}

export const emptySchedule = (): ScheduleValue => ({ type: 'schedule', rows: [] });

export function isSchedule(v: unknown): v is ScheduleValue {
  return !!v && typeof v === 'object' && (v as ScheduleValue).type === 'schedule' && Array.isArray((v as ScheduleValue).rows);
}

export function usedPulls(v?: ScheduleValue | null): Pull[] {
  return isSchedule(v) ? v.rows.filter((r) => (r.label ?? '').trim() !== '' || (r.at ?? '').trim() !== '') : [];
}

export function newPull(label = '', at = '', extra: Partial<Pull> = {}): Pull {
  return { id: newId(), label, at, ...extra };
}

// ---------- reading and writing the moment ----------

/** The moment as a number of milliseconds, or null when it cannot be read. */
export function pullTime(p: Pull): number | null {
  const at = (p.at ?? '').trim();
  if (!at) return null;
  // A bare date means the start of that day, in the device's own time zone.
  const d = new Date(at.length === 10 ? at + 'T00:00:00' : at);
  const t = d.getTime();
  return Number.isNaN(t) ? null : t;
}

/** Does this moment name a time of day, or only a day? */
export function hasClockTime(p: Pull): boolean {
  return (p.at ?? '').length > 10;
}

const two = (n: number) => String(n).padStart(2, '0');

/** A moment written the way the boxes want it, in local time. */
export function isoLocal(d: Date, withTime: boolean): string {
  const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  return withTime ? `${day}T${two(d.getHours())}:${two(d.getMinutes())}` : day;
}

// ---------- making a whole plan at once ----------

export type Unit = 'min' | 'h' | 'day' | 'week' | 'month';

/** Adds a number of minutes, hours, days, weeks or months to a moment. */
export function addUnits(from: Date, n: number, unit: Unit): Date {
  const d = new Date(from.getTime());
  if (unit === 'min') d.setMinutes(d.getMinutes() + n);
  else if (unit === 'h') d.setHours(d.getHours() + n);
  else if (unit === 'day') d.setDate(d.getDate() + n);
  else if (unit === 'week') d.setDate(d.getDate() + n * 7);
  else d.setMonth(d.getMonth() + n);
  return d;
}

export const UNIT_WORDS: Record<Unit, [one: string, many: string]> = {
  min: ['minute', 'minutes'],
  h: ['hour', 'hours'],
  day: ['day', 'days'],
  week: ['week', 'weeks'],
  month: ['month', 'months'],
};

export function offsetWords(n: number, unit: Unit): string {
  if (n === 0) return 'Start';
  const [one, many] = UNIT_WORDS[unit];
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * The form used before a noun: "the 3-month sample", not "the 3 months
 * sample". English hyphenates and keeps the singular there.
 */
export function attrWords(n: number, unit: Unit): string {
  return `${n}-${UNIT_WORDS[unit][0]}`;
}

/** A ready-made plan, so the usual studies do not have to be typed out. */
export interface Plan {
  id: string;
  name: string;
  /**
   * What each time point is called. `{n}` becomes the offset in words
   * ("3 months"), `{a}` the form used before a noun ("3-month"), `{d}` the
   * bare number.
   */
  what: string;
  /** What the very first point (offset 0) is called, which reads differently. */
  zero?: string;
  unit: Unit;
  offsets: number[];
  /** True when the time of day matters (release sampling), false for a date. */
  clock: boolean;
  why: string;
}

export const PLANS: Plan[] = [
  {
    id: 'release',
    name: 'In vitro release / diffusion run',
    what: 'Sample at {n}',
    unit: 'min',
    offsets: [5, 10, 15, 30, 45, 60, 90, 120, 180, 240],
    clock: true,
    why: 'Close together at the start, where most of the drug comes out, then wider.',
  },
  {
    id: 'release-short',
    name: 'Short release run (2 hours)',
    what: 'Sample at {n}',
    unit: 'min',
    offsets: [5, 10, 15, 30, 45, 60, 90, 120],
    clock: true,
    why: 'For a nasal gel that gives up most of its drug in the first hour.',
  },
  {
    id: 'stability-long',
    name: 'ICH long-term stability (12 months)',
    what: 'Pull the {a} sample',
    zero: 'Pull the starting sample',
    unit: 'month',
    offsets: [0, 3, 6, 9, 12],
    clock: false,
    why: '25 °C / 60 % RH, tested at 0, 3, 6, 9 and 12 months — the usual long-term set.',
  },
  {
    id: 'stability-accel',
    name: 'ICH accelerated stability (6 months)',
    what: 'Pull the {a} sample',
    zero: 'Pull the starting sample',
    unit: 'month',
    offsets: [0, 1, 2, 3, 6],
    clock: false,
    why: '40 °C / 75 % RH, tested at 0, 1, 2, 3 and 6 months.',
  },
  {
    id: 'short-term',
    name: 'Short-term stability (4 weeks)',
    what: 'Check at {n}',
    zero: 'Check at the start',
    unit: 'week',
    offsets: [0, 1, 2, 4],
    clock: false,
    why: 'For an early formulation screen, before a full study is worth the material.',
  },
  {
    id: 'overnight',
    name: 'Overnight, then the next morning',
    what: 'Check at {n}',
    unit: 'h',
    offsets: [1, 12, 24],
    clock: true,
    why: 'Hydration left to stand, or a sample left at 4 °C.',
  },
  {
    id: 'daily',
    name: 'Once a day for a week',
    what: 'Day {d}',
    unit: 'day',
    offsets: [1, 2, 3, 4, 5, 6, 7],
    clock: false,
    why: 'A clogging test, or a look at a sample each morning.',
  },
];

/** Puts the offset into a plan's wording: {n} in words, {a} before a noun, {d} as a number. */
export function fillLabel(what: string, n: number, unit: Unit): string {
  return what
    .replace('{n}', offsetWords(n, unit).toLowerCase())
    .replace('{a}', attrWords(n, unit))
    .replace('{d}', String(n));
}

/** Turns a plan and a starting moment into the rows of a schedule. */
export function buildPlan(plan: Plan, startISO: string, label?: string): Pull[] {
  const start = new Date(startISO.length === 10 ? startISO + 'T09:00:00' : startISO);
  if (Number.isNaN(start.getTime())) return [];
  return plan.offsets.map((n) => {
    const at = isoLocal(addUnits(start, n, plan.unit), plan.clock);
    const what = n === 0 && plan.zero ? plan.zero : fillLabel(plan.what, n, plan.unit);
    return newPull(label ? `${label} — ${what}` : what, at);
  });
}

/** Offsets typed by hand, e.g. "0, 1, 2, 4, 8, 24". */
export function parseOffsets(text: string): number[] {
  return String(text ?? '')
    .split(/[,;\s]+/)
    .filter((s) => s.trim() !== '')
    .map((s) => Number(s.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n >= 0);
}

// ---------- what it looks like from today ----------

export type Urgency = 'overdue' | 'now' | 'today' | 'soon' | 'later' | 'done';

/** How much attention a moment needs, from the point of view of right now. */
export function urgencyOf(p: Pull, now = Date.now()): Urgency {
  if (p.done) return 'done';
  const t = pullTime(p);
  if (t == null) return 'later';
  const today = new Date(now);
  const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999).getTime();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (t < now) {
    // A whole-day entry is not "late" until the day itself has gone: a sample
    // due "on 14 March" is not late at ten in the morning on 14 March.
    if (!hasClockTime(p) && t >= startOfToday) return 'today';
    return 'overdue';
  }
  if (t - now <= 60 * 60 * 1000) return 'now';
  if (t <= endOfToday) return 'today';
  if (t - now <= 7 * 86_400_000) return 'soon';
  return 'later';
}

export const URGENCY_ORDER: Urgency[] = ['overdue', 'now', 'today', 'soon', 'later', 'done'];

/** Moments in the order they happen, undone first. */
export function sortPulls(rows: Pull[]): Pull[] {
  return [...rows].sort((a, b) => {
    if (!!a.done !== !!b.done) return a.done ? 1 : -1;
    return (pullTime(a) ?? Infinity) - (pullTime(b) ?? Infinity);
  });
}

export function scheduleProgress(v?: ScheduleValue | null): { done: number; total: number; percent: number } {
  const rows = usedPulls(v);
  const done = rows.filter((r) => r.done).length;
  return { done, total: rows.length, percent: rows.length ? Math.round((done / rows.length) * 100) : 0 };
}

/** The next moment still to come, for the line under the field. */
export function nextPull(v?: ScheduleValue | null, now = Date.now()): Pull | null {
  const left = sortPulls(usedPulls(v).filter((p) => !p.done));
  const ahead = left.find((p) => (pullTime(p) ?? 0) >= now);
  return ahead ?? left[0] ?? null;
}

/** One line of text for the search and for the printed table. */
export function scheduleText(v?: ScheduleValue | null): string {
  return sortPulls(usedPulls(v))
    .map((p) => `${p.at || 'no date'} ${p.label}${p.done ? ' [done]' : ''}${p.note ? ` — ${p.note}` : ''}`)
    .join('\n');
}

export function scheduleRows(v?: ScheduleValue | null): string[][] {
  return sortPulls(usedPulls(v)).map((p) => [
    p.at || '-',
    p.label,
    p.done ? 'done' : 'not yet',
    p.note ?? '',
  ]);
}
