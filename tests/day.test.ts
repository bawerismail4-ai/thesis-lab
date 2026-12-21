import { describe, it, expect } from 'vitest';
import {
  dayPlan,
  daySummary,
  dueCount,
  expiriesDue,
  piles,
  pullsDue,
  scheduleSections,
  taskSections,
  tasksDue,
  timersDue,
} from '../src/core/day';
import { isoLocal, newPull, type ScheduleValue } from '../src/calc/schedule';
import { pauseTimer, startTimer } from '../src/core/timers';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

/** A fixed "now": 14 March 2026, 10:00 local time. */
const NOW = new Date(2026, 2, 14, 10, 0, 0).getTime();
const day = (y: number, m: number, d: number) => isoLocal(new Date(y, m - 1, d), false);

const stability: SectionSchema = {
  id: 'stability',
  name: 'Stability study',
  icon: '📅',
  titleField: 'title',
  order: 1,
  fields: [
    { id: 'title', label: 'Study', type: 'text' },
    { id: 'plan', label: 'Time points', type: 'schedule' },
  ],
};

const meetings: SectionSchema = {
  id: 'meetings',
  name: 'Meetings & tasks',
  icon: '📅',
  titleField: 'title',
  dateField: 'date',
  order: 2,
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'kind', label: 'Kind', type: 'select', options: ['Task', 'Meeting'] },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'status', label: 'Status', type: 'select', options: ['To do', 'In progress', 'Done'] },
  ],
};

const materials: SectionSchema = {
  id: 'materials',
  name: 'Materials',
  icon: '🧫',
  titleField: 'name',
  order: 3,
  fields: [
    { id: 'name', label: 'Name', type: 'text' },
    { id: 'expiry', label: 'Expiry', type: 'date' },
  ],
};

function fakeVault(schemas: SectionSchema[], recs: Rec[]): Vault {
  return {
    schemas: () => schemas,
    schema: (id: string) => schemas.find((s) => s.id === id),
    list: (col: string) => recs.filter((r) => r.col === col),
    get: (id: string) => recs.find((r) => r.id === id),
  } as unknown as Vault;
}

const rec = (col: string, id: string, data: Rec['data']): Rec => ({ id, col, createdAt: NOW, updatedAt: NOW, data });

const plan = (rows: ReturnType<typeof newPull>[]): ScheduleValue => ({ type: 'schedule', rows });

describe('finding where the plans and the tasks are', () => {
  it('finds a section with a plan of time points', () => {
    const v = fakeVault([stability, meetings], []);
    expect(scheduleSections(v)).toEqual([{ schema: stability, fieldId: 'plan' }]);
  });

  it('finds a section that looks like a task list', () => {
    const v = fakeVault([stability, meetings], []);
    const found = taskSections(v);
    expect(found).toHaveLength(1);
    expect(found[0].schema.id).toBe('meetings');
    expect(found[0].dateId).toBe('date');
    expect(found[0].kindId).toBe('kind');
  });

  it('does not mistake a plain date field for a task list', () => {
    // Materials has a date but no "Done" status, so it is not a task list.
    expect(taskSections(fakeVault([materials], []))).toEqual([]);
  });
});

describe('time points that are due', () => {
  const v = () =>
    fakeVault(
      [stability],
      [
        rec('stability', 'r1', {
          title: 'F3 at 40 °C',
          plan: plan([
            { ...newPull('Pull the starting sample', day(2026, 3, 1)), done: true },
            newPull('Pull the 1-month sample', day(2026, 3, 13)), // yesterday: late
            newPull('Look at it', day(2026, 3, 14)), // today
            newPull('Pull the 3-month sample', day(2026, 6, 1)), // far off
          ]),
        }),
      ],
    );

  it('shows the late one and today’s one, and leaves the far-off one alone', () => {
    const due = pullsDue(v(), NOW);
    expect(due.map((d) => [d.what, d.urgency])).toEqual([
      ['Pull the 1-month sample', 'overdue'],
      ['Look at it', 'today'],
    ]);
  });

  it('never shows one that is already ticked off', () => {
    expect(pullsDue(v(), NOW).some((d) => d.what.includes('starting'))).toBe(false);
  });

  it('says where it came from and how far through the plan you are', () => {
    const first = pullsDue(v(), NOW)[0];
    expect(first.where).toBe('F3 at 40 °C · Stability study');
    expect(first.note).toBe('1 of 4 time points done');
    expect(first.link).toEqual({ col: 'stability', recId: 'r1' });
    expect(first.tick).toEqual({ col: 'stability', recId: 'r1', fieldId: 'plan', pullId: expect.any(String) });
  });
});

describe('tasks and meetings that are due', () => {
  const v = () =>
    fakeVault(
      [meetings],
      [
        rec('meetings', 'm1', { title: 'Send the draft', kind: 'Task', date: day(2026, 3, 12), status: 'To do' }),
        rec('meetings', 'm2', { title: 'See the supervisor', kind: 'Meeting', date: day(2026, 3, 14), status: 'To do' }),
        rec('meetings', 'm3', { title: 'Order gellan', kind: 'Task', date: day(2026, 3, 17), status: 'To do' }),
        rec('meetings', 'm4', { title: 'Already done', kind: 'Task', date: day(2026, 3, 12), status: 'Done' }),
        rec('meetings', 'm5', { title: 'Months away', kind: 'Task', date: day(2026, 6, 1), status: 'To do' }),
      ],
    );

  it('shows what is late, what is today and what is this week', () => {
    expect(tasksDue(v(), NOW).map((d) => [d.what, d.kind, d.urgency])).toEqual([
      ['Send the draft', 'task', 'overdue'],
      ['See the supervisor', 'meeting', 'today'],
      ['Order gellan', 'task', 'soon'],
    ]);
  });

  it('leaves out what is done and what is far off', () => {
    const what = tasksDue(v(), NOW).map((d) => d.what);
    expect(what).not.toContain('Already done');
    expect(what).not.toContain('Months away');
  });

  it('says how late a late one is', () => {
    expect(tasksDue(v(), NOW)[0].note).toBe('was due 2 days ago');
  });
});

describe('reagents running out', () => {
  const v = () =>
    fakeVault(
      [materials],
      [
        rec('materials', 'x1', { name: 'Gellan gum lot A', expiry: day(2026, 3, 10) }),
        rec('materials', 'x2', { name: 'DDM', expiry: day(2026, 3, 14) }),
        rec('materials', 'x3', { name: 'Mannitol', expiry: day(2026, 4, 1) }),
        rec('materials', 'x4', { name: 'Sumatriptan', expiry: day(2027, 1, 1) }),
      ],
    );

  it('says which have gone and which are about to', () => {
    expect(expiriesDue(v(), 30, NOW).map((d) => [d.what, d.urgency])).toEqual([
      ['Gellan gum lot A has expired', 'overdue'],
      ['DDM expires today', 'today'],
      ['Mannitol expires in 18 days', 'soon'],
    ]);
  });

  it('keeps quiet about one that is a year off', () => {
    expect(expiriesDue(v(), 30, NOW).some((d) => d.what.includes('Sumatriptan'))).toBe(false);
  });
});

describe('timers on the day plan', () => {
  it('shows a finished one as late and a running one with its time', () => {
    const gone = startTimer('Hold at 34 °C', 60, undefined, NOW - 120_000);
    const running = startTimer('Hydrate', 1800, undefined, NOW);
    const held = pauseTimer(startTimer('Paused', 600, undefined, NOW), NOW);
    const due = timersDue([gone, running, held], NOW);
    expect(due.map((d) => [d.what, d.urgency])).toEqual([
      ['Hold at 34 °C', 'overdue'],
      ['Hydrate', 'now'],
    ]);
    expect(due[0].note).toBe('finished');
  });

  it('points at the step it was started from', () => {
    const t = startTimer('x', 60, { col: 'procedures', recId: 'p1', step: 2 }, NOW);
    expect(timersDue([t], NOW)[0].link).toEqual({ col: 'procedures', recId: 'p1' });
  });

  it('points at the timers page when it was started on its own', () => {
    expect(timersDue([startTimer('x', 60, undefined, NOW)], NOW)[0].link).toEqual({ href: '#/timers' });
  });
});

describe('the whole day, in order', () => {
  const v = () =>
    fakeVault(
      [stability, meetings, materials],
      [
        rec('stability', 'r1', { title: 'F3 at 40 °C', plan: plan([newPull('Pull the 1-month sample', day(2026, 3, 13))]) }),
        rec('meetings', 'm1', { title: 'See the supervisor', kind: 'Meeting', date: day(2026, 3, 14), status: 'To do' }),
        rec('materials', 'x1', { name: 'Mannitol', expiry: day(2026, 4, 1) }),
      ],
    );

  it('puts the late things first, then the rest in time order', () => {
    const list = dayPlan(v(), { warnDays: 30, timers: [startTimer('Hold', 60, undefined, NOW - 120_000)], now: NOW });
    expect(list.map((d) => d.urgency)).toEqual(['overdue', 'overdue', 'today', 'soon']);
    expect(list[0].kind).toBe('timer');
  });

  it('splits them into the piles the screen shows', () => {
    const p = piles(dayPlan(v(), { warnDays: 30, now: NOW }));
    expect(p.overdue).toHaveLength(1);
    expect(p.today).toHaveLength(1);
    expect(p.soon).toHaveLength(1);
    expect(p.now).toHaveLength(0);
  });

  it('counts what needs doing now, not what is merely coming', () => {
    expect(dueCount(dayPlan(v(), { warnDays: 30, now: NOW }))).toBe(2);
  });

  it('says it in one plain sentence', () => {
    expect(daySummary(dayPlan(v(), { warnDays: 30, now: NOW }))).toBe('1 late, 1 due today.');
  });

  it('says so plainly when there is nothing to do', () => {
    expect(daySummary([])).toBe('Nothing is due today.');
  });

  it('mentions the week when nothing is due today', () => {
    const quiet = fakeVault([materials], [rec('materials', 'x1', { name: 'Mannitol', expiry: day(2026, 3, 18) })]);
    expect(daySummary(dayPlan(quiet, { warnDays: 30, now: NOW }))).toBe('1 due this week.');
  });

  it('copes with an app that has no plans, tasks or materials at all', () => {
    expect(dayPlan(fakeVault([], []), { warnDays: 30, now: NOW })).toEqual([]);
  });
});
