import { describe, it, expect } from 'vitest';
import {
  PLANS,
  addUnits,
  attrWords,
  buildPlan,
  fillLabel,
  emptySchedule,
  hasClockTime,
  isSchedule,
  isoLocal,
  newPull,
  nextPull,
  offsetWords,
  parseOffsets,
  pullTime,
  scheduleProgress,
  scheduleRows,
  scheduleText,
  sortPulls,
  urgencyOf,
  usedPulls,
  type Pull,
} from '../src/calc/schedule';

/** A fixed "now": 14 March 2026, 10:00 local time. */
const NOW = new Date(2026, 2, 14, 10, 0, 0).getTime();
const at = (y: number, m: number, d: number, h?: number, min?: number) =>
  isoLocal(new Date(y, m - 1, d, h ?? 0, min ?? 0), h != null);

describe('a moment in the plan', () => {
  it('reads a day on its own as the start of that day', () => {
    const p = newPull('Pull the 1-month sample', '2026-03-14');
    expect(pullTime(p)).toBe(new Date(2026, 2, 14, 0, 0, 0).getTime());
    expect(hasClockTime(p)).toBe(false);
  });

  it('reads a day with a time of day', () => {
    const p = newPull('Sample at 30 min', '2026-03-14T10:30');
    expect(pullTime(p)).toBe(new Date(2026, 2, 14, 10, 30, 0).getTime());
    expect(hasClockTime(p)).toBe(true);
  });

  it('says nothing when there is no date yet', () => {
    expect(pullTime(newPull('later', ''))).toBeNull();
  });

  it('writes a moment the way the boxes want it', () => {
    expect(isoLocal(new Date(2026, 2, 4, 9, 5), false)).toBe('2026-03-04');
    expect(isoLocal(new Date(2026, 2, 4, 9, 5), true)).toBe('2026-03-04T09:05');
  });
});

describe('how much attention a moment needs', () => {
  it('is late once its time has gone', () => {
    expect(urgencyOf(newPull('x', at(2026, 3, 14, 9, 0)), NOW)).toBe('overdue');
  });

  it('is within the hour when it is nearly time', () => {
    expect(urgencyOf(newPull('x', at(2026, 3, 14, 10, 30)), NOW)).toBe('now');
  });

  it('is due today when it is later today', () => {
    expect(urgencyOf(newPull('x', at(2026, 3, 14, 16, 0)), NOW)).toBe('today');
  });

  it('does not call a whole-day entry late until the day itself has gone', () => {
    // 14 March with no time of day: still "today" at 10:00 on 14 March.
    expect(urgencyOf(newPull('x', '2026-03-14'), NOW)).toBe('today');
    expect(urgencyOf(newPull('x', '2026-03-13'), NOW)).toBe('overdue');
  });

  it('is due this week, then later', () => {
    expect(urgencyOf(newPull('x', '2026-03-18'), NOW)).toBe('soon');
    expect(urgencyOf(newPull('x', '2026-04-30'), NOW)).toBe('later');
  });

  it('is done once it is ticked, whatever its date', () => {
    expect(urgencyOf({ ...newPull('x', '2026-01-01'), done: true }, NOW)).toBe('done');
  });
});

describe('making a whole plan at once', () => {
  it('builds the ICH accelerated set from the day it starts', () => {
    const plan = PLANS.find((p) => p.id === 'stability-accel')!;
    const rows = buildPlan(plan, '2026-03-14', 'F3');
    expect(rows).toHaveLength(5);
    expect(rows[0].label).toBe('F3 — Pull the starting sample');
    expect(rows[1].label).toBe('F3 — Pull the 1-month sample');
    expect(rows[4].label).toBe('F3 — Pull the 6-month sample');
    expect(rows[0].at).toBe('2026-03-14');
    expect(rows[1].at).toBe('2026-04-14');
    expect(rows[4].at).toBe('2026-09-14');
    // A pull date is a day, not a time of day.
    expect(hasClockTime(rows[0])).toBe(false);
  });

  it('builds a release run with the times of day', () => {
    const plan = PLANS.find((p) => p.id === 'release-short')!;
    const rows = buildPlan(plan, '2026-03-14T10:00');
    expect(rows).toHaveLength(8);
    expect(rows[0].at).toBe('2026-03-14T10:05');
    expect(rows[7].at).toBe('2026-03-14T12:00');
    expect(rows[0].label).toBe('Sample at 5 minutes');
    expect(rows[2].label).toBe('Sample at 15 minutes');
  });

  it('starts a day-only plan at nine in the morning, not at midnight', () => {
    const plan = PLANS.find((p) => p.id === 'overnight')!;
    const rows = buildPlan(plan, '2026-03-14');
    expect(rows[0].at).toBe('2026-03-14T10:00');
  });

  it('refuses a start it cannot read', () => {
    expect(buildPlan(PLANS[0], 'not a date')).toEqual([]);
  });

  it('counts months by the calendar, not by 30 days', () => {
    // 31 January + 1 month lands in March, as every calendar does it.
    expect(isoLocal(addUnits(new Date(2026, 0, 31), 1, 'month'), false)).toBe('2026-03-03');
    expect(isoLocal(addUnits(new Date(2026, 2, 14), 3, 'month'), false)).toBe('2026-06-14');
  });

  it('adds minutes, hours, days and weeks', () => {
    const d = new Date(2026, 2, 14, 10, 0);
    expect(isoLocal(addUnits(d, 90, 'min'), true)).toBe('2026-03-14T11:30');
    expect(isoLocal(addUnits(d, 24, 'h'), true)).toBe('2026-03-15T10:00');
    expect(isoLocal(addUnits(d, 3, 'day'), false)).toBe('2026-03-17');
    expect(isoLocal(addUnits(d, 2, 'week'), false)).toBe('2026-03-28');
  });

  it('reads time points typed by hand', () => {
    expect(parseOffsets('0, 1, 2, 4, 8, 24')).toEqual([0, 1, 2, 4, 8, 24]);
    expect(parseOffsets('5 10 15; 30')).toEqual([5, 10, 15, 30]);
    expect(parseOffsets('')).toEqual([]);
    expect(parseOffsets('a, b')).toEqual([]);
  });

  it('uses the form English wants before a noun', () => {
    const plan = PLANS.find((p) => p.id === 'daily')!;
    expect(buildPlan(plan, '2026-03-14')[2].label).toBe('Day 3');
    expect(fillLabel('Pull the {a} sample', 3, 'month')).toBe('Pull the 3-month sample');
    expect(fillLabel('Check at {n}', 2, 'week')).toBe('Check at 2 weeks');
    expect(attrWords(1, 'month')).toBe('1-month');
  });

  it('names an offset in words', () => {
    expect(offsetWords(0, 'month')).toBe('Start');
    expect(offsetWords(1, 'month')).toBe('1 month');
    expect(offsetWords(3, 'month')).toBe('3 months');
    expect(offsetWords(1, 'min')).toBe('1 minute');
  });
});

describe('the plan as a whole', () => {
  const plan = (): Pull[] => [
    { ...newPull('0 h', at(2026, 3, 14, 10, 0)), done: true },
    newPull('1 h', at(2026, 3, 14, 11, 0)),
    newPull('24 h', at(2026, 3, 15, 10, 0)),
  ];

  it('counts how far through it you are', () => {
    const p = scheduleProgress({ type: 'schedule', rows: plan() });
    expect(p).toEqual({ done: 1, total: 3, percent: 33 });
    expect(scheduleProgress(emptySchedule())).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it('puts the undone ones first, in the order they happen', () => {
    const order = sortPulls(plan()).map((p) => p.label);
    expect(order).toEqual(['1 h', '24 h', '0 h']);
  });

  it('names the next one still to come', () => {
    expect(nextPull({ type: 'schedule', rows: plan() }, NOW)?.label).toBe('1 h');
  });

  it('names the earliest one left when they have all gone by', () => {
    const past = [newPull('was due', at(2026, 3, 13, 9, 0))];
    expect(nextPull({ type: 'schedule', rows: past }, NOW)?.label).toBe('was due');
  });

  it('counts a row with nothing in it as not there', () => {
    expect(usedPulls({ type: 'schedule', rows: [newPull('', '')] })).toEqual([]);
    expect(usedPulls({ type: 'schedule', rows: [newPull('x', '')] })).toHaveLength(1);
  });

  it('knows a schedule when it sees one', () => {
    expect(isSchedule(emptySchedule())).toBe(true);
    expect(isSchedule({ type: 'steps', rows: [] })).toBe(false);
    expect(isSchedule(null)).toBe(false);
  });
});

describe('writing the plan out', () => {
  it('makes one line per moment for the search', () => {
    const text = scheduleText({
      type: 'schedule',
      rows: [{ ...newPull('Pull 1 month', '2026-04-14'), done: true, note: 'clear, pH 5.9' }],
    });
    expect(text).toBe('2026-04-14 Pull 1 month [done] — clear, pH 5.9');
  });

  it('makes rows for the printed table', () => {
    expect(scheduleRows({ type: 'schedule', rows: [newPull('Pull 1 month', '2026-04-14')] })).toEqual([
      ['2026-04-14', 'Pull 1 month', 'not yet', ''],
    ]);
  });
});
