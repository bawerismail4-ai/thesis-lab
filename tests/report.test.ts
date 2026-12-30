// The standing report counts; it never estimates.
//
// The thing these tests are really guarding is the promise in the module's
// own comment: every figure on that band came from a record that exists. A
// dashboard is consulted the night before a supervision meeting and believed,
// so a flattering number here is worse than no number.

import { describe, expect, it } from 'vitest';
import { partOfDay, pulse, weekStart } from '../src/core/report';
import type { Rec } from '../src/core/types';

const DAY = 86400000;
const WEEK = 7 * DAY;

const rec = (createdAt: number, id = String(createdAt)): Rec => ({
  id,
  col: 'notebook',
  data: {},
  createdAt,
  updatedAt: createdAt,
});

describe('the week a moment falls in', () => {
  it('starts on Monday, not Sunday', () => {
    // 2026-12-29 is a Tuesday; its week began on Monday the 28th.
    const tue = new Date(2026, 11, 29, 15, 30).getTime();
    const start = new Date(weekStart(tue));
    expect(start.getDay()).toBe(1);
    expect(start.getDate()).toBe(28);
  });

  it('puts Sunday night in the week that is ending, not the one starting', () => {
    const sun = new Date(2027, 0, 3, 23, 0).getTime();
    expect(new Date(weekStart(sun)).getDate()).toBe(28);
  });

  it('strips the time, so two moments in one day share a week', () => {
    const a = weekStart(new Date(2026, 11, 29, 1, 0).getTime());
    const b = weekStart(new Date(2026, 11, 29, 23, 59).getTime());
    expect(a).toBe(b);
  });
});

describe('the pulse', () => {
  const now = new Date(2026, 11, 29, 12, 0).getTime();

  it('counts a record into the week it was written', () => {
    const weeks = pulse([rec(now), rec(now - DAY), rec(now - 8 * DAY)], 4, now);
    expect(weeks).toHaveLength(4);
    expect(weeks[weeks.length - 1].count).toBe(2);
    expect(weeks[weeks.length - 2].count).toBe(1);
  });

  it('counts when a record was written, not when it was last touched', () => {
    // Re-reading an old entry and fixing a typo is not a week's work.
    const old: Rec = { ...rec(now - 5 * WEEK), updatedAt: now };
    const weeks = pulse([old], 8, now);
    expect(weeks[weeks.length - 1].count).toBe(0);
    expect(weeks[weeks.length - 6].count).toBe(1);
  });

  it('marks a week with nothing in it as quiet', () => {
    const weeks = pulse([rec(now), rec(now - 2 * WEEK)], 3, now);
    expect(weeks.map((w) => w.quiet)).toEqual([false, true, false]);
  });

  it('does not call the weeks before you started quiet', () => {
    // A bar reading "nothing was recorded that week" for a week before the
    // first entry is a reproach for time that was not yours to spend.
    const weeks = pulse([rec(now)], 6, now);
    expect(weeks.slice(0, 5).every((w) => !w.quiet)).toBe(true);
    expect(weeks.every((w) => w.count >= 0)).toBe(true);
  });

  it('returns a bar for every week asked for, even on an empty notebook', () => {
    const weeks = pulse([], 12, now);
    expect(weeks).toHaveLength(12);
    expect(weeks.every((w) => w.count === 0 && !w.quiet)).toBe(true);
  });

  it('leaves out what is older than the span, instead of piling it on the first bar', () => {
    const weeks = pulse([rec(now - 40 * WEEK), rec(now)], 4, now);
    expect(weeks.reduce((a, w) => a + w.count, 0)).toBe(1);
  });

  it('runs in order, oldest first, one week apart', () => {
    const weeks = pulse([], 5, now);
    for (let i = 1; i < weeks.length; i++) {
      expect(weeks[i].start - weeks[i - 1].start).toBe(WEEK);
    }
  });
});

describe('the time of day', () => {
  it('reads the clock on this device', () => {
    expect(partOfDay(new Date(2026, 11, 29, 7).getTime())).toBe('morning');
    expect(partOfDay(new Date(2026, 11, 29, 13).getTime())).toBe('afternoon');
    expect(partOfDay(new Date(2026, 11, 29, 23).getTime())).toBe('evening');
  });
});
