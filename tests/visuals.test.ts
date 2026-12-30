// The engines behind this release's visual work.
//
// They are small, but every one of them puts a number in front of the user,
// and a number on a dashboard is read as a fact. These check that each is
// counted from what is really there.

import { describe, expect, it } from 'vitest';
import { weekStart, partOfDay } from '../src/core/report';
import { lightFor, lightStyle, LIGHTS } from '../src/core/chapterLight';
import { heroFor, HEROES } from '../src/core/hero';
import { skyNow } from '../src/ui/CampusTile';
import { arcsFrom } from '../src/ui/StageDial';
import type { ChapterProgress } from '../src/core/progress';

describe('the week the dashboard counts in', () => {
  it('starts on a Monday, whatever day you look', () => {
    for (let d = 0; d < 14; d++) {
      const day = new Date(2026, 0, 5 + d, 13, 30);
      const start = new Date(weekStart(day.getTime()));
      expect(start.getDay()).toBe(1);
      expect(start.getHours()).toBe(0);
    }
  });

  it('puts Sunday in the week that began the Monday before, not the one after', () => {
    // Sunday 11 January 2026 belongs to the week that started Monday the 5th.
    const sunday = new Date(2026, 0, 11, 23, 0).getTime();
    expect(new Date(weekStart(sunday)).getDate()).toBe(5);
  });
});

describe('the greeting', () => {
  it('matches the clock', () => {
    expect(partOfDay(new Date(2026, 0, 5, 8, 0).getTime())).toBe('morning');
    expect(partOfDay(new Date(2026, 0, 5, 14, 0).getTime())).toBe('afternoon');
    expect(partOfDay(new Date(2026, 0, 5, 20, 0).getTime())).toBe('evening');
  });
});

describe('the sky on the campus tile', () => {
  it('follows the hour, and only ever names a picture that was rendered', () => {
    const made = ['day', 'dusk', 'night'];
    for (let h = 0; h < 24; h++) {
      expect(made).toContain(skyNow(new Date(2026, 0, 5, h, 0)));
    }
    expect(skyNow(new Date(2026, 0, 5, 9, 0))).toBe('day');
    expect(skyNow(new Date(2026, 0, 5, 18, 0))).toBe('dusk');
    expect(skyNow(new Date(2026, 0, 5, 2, 0))).toBe('night');
  });
});

describe('the colour each chapter is lit in', () => {
  it('gives every chapter a hue that is a real angle and a sat that is a real percent', () => {
    for (const [route, light] of Object.entries(LIGHTS)) {
      expect(light.hue, route).toBeGreaterThanOrEqual(0);
      expect(light.hue, route).toBeLessThan(360);
      expect(light.sat, route).toBeGreaterThan(0);
      expect(light.sat, route).toBeLessThanOrEqual(100);
      expect(light.name.length, route).toBeGreaterThan(2);
    }
  });

  it('gives a screen that is not a chapter no colour at all', () => {
    expect(lightFor('settings')).toBeNull();
    expect(lightStyle(null)).toEqual({});
  });

  it('turns a chapter into two custom properties and nothing else', () => {
    const style = lightStyle(lightFor('uv'));
    expect(Object.keys(style).sort()).toEqual(['--chapter-h', '--chapter-s']);
  });
});

describe('the banner over a chapter', () => {
  it('is only given to screens that have a room behind them', () => {
    expect(heroFor('settings')).toBeNull();
    expect(heroFor('')).toBeNull();
    for (const route of Object.keys(HEROES)) {
      expect(heroFor(route)?.stem, route).toBeTruthy();
    }
  });
});

describe('the stage dial', () => {
  const made: ChapterProgress[] = [
    { route: 'qbd', label: 'Quality by Design', done: 1, total: 1, says: '1 of 1 section started' },
    { route: 'uv', label: 'UV calibration', done: 0, total: 3, says: 'none of 3 sections started' },
    { route: 'doe', label: 'DoE', done: 5, total: 21, says: '5 of 21 sections started' },
  ];

  it('keeps the order of the plan, not the order the counts came in', () => {
    const arcs = arcsFrom(made, ['uv', 'doe', 'qbd']);
    expect(arcs.map((a) => a.label)).toEqual(['UV calibration', 'DoE', 'Quality by Design']);
  });

  it('leaves out a stage that has no sections at all rather than drawing an empty promise', () => {
    const arcs = arcsFrom(made, ['uv', 'stability', 'qbd']);
    expect(arcs.map((a) => a.label)).toEqual(['UV calibration', 'Quality by Design']);
  });

  it('never claims more done than there are', () => {
    for (const a of arcsFrom(made, ['qbd', 'uv', 'doe'])) {
      expect(a.done).toBeLessThanOrEqual(a.total);
      expect(a.done).toBeGreaterThanOrEqual(0);
    }
  });

  it('points each arc at a screen that exists', () => {
    for (const a of arcsFrom(made, ['qbd', 'uv', 'doe'])) {
      expect(a.to).toMatch(/^#\/[a-z-]+$/);
    }
  });
});
