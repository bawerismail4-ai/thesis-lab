// The pins on the rendered campus and the rooms behind them are two files
// written by two different things: campusPins.ts comes out of Blender,
// campusRooms.ts is written by hand. If they ever stop agreeing, a building
// in the picture either does nothing when you touch it, or a room has no
// building at all. Both are silent failures on screen, so they are caught
// here instead.

import { describe, it, expect } from 'vitest';
import { CAMPUS_PINS } from '../src/lab/campusPins';
import { ROOMS, roomFor } from '../src/core/campusRooms';
import { homeLinks, isLabRoute, isOutsideRoute } from '../src/core/home';
import { DEFAULTS } from '../src/core/prefs';

describe('the campus pins', () => {
  it('every pin opens a room', () => {
    const orphans = CAMPUS_PINS.filter((p) => !roomFor(p.key)).map((p) => p.key);
    expect(orphans).toEqual([]);
  });

  it('every room has a pin on the picture', () => {
    const pinned = new Set(CAMPUS_PINS.map((p) => p.key));
    const missing = ROOMS.filter((r) => !pinned.has(r.key)).map((r) => r.key);
    expect(missing).toEqual([]);
  });

  it('every pin is inside the picture', () => {
    for (const p of CAMPUS_PINS) {
      expect(p.x, `${p.key} x`).toBeGreaterThanOrEqual(0);
      expect(p.x, `${p.key} x`).toBeLessThanOrEqual(1);
      expect(p.y, `${p.key} y`).toBeGreaterThanOrEqual(0);
      expect(p.y, `${p.key} y`).toBeLessThanOrEqual(1);
    }
  });

  it('no two buildings sit on the same spot', () => {
    for (let i = 0; i < CAMPUS_PINS.length; i++) {
      for (let j = i + 1; j < CAMPUS_PINS.length; j++) {
        const a = CAMPUS_PINS[i];
        const b = CAMPUS_PINS[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        expect(d, `${a.key} and ${b.key} overlap`).toBeGreaterThan(0.012);
      }
    }
  });
});

describe('the front door', () => {
  it('opens on the campus, because that is what a laboratory is entered through', () => {
    expect(DEFAULTS.home).toBe('outside');
    expect(isOutsideRoute([], DEFAULTS.home)).toBe(true);
    expect(isLabRoute([], DEFAULTS.home)).toBe(false);
  });

  it('still opens on whatever was chosen instead', () => {
    expect(isOutsideRoute([], 'dashboard')).toBe(false);
    expect(isLabRoute([], 'lab')).toBe(true);
    expect(isOutsideRoute([], 'lab')).toBe(false);
  });

  it('keeps the campus reachable by name whichever screen is home', () => {
    // Otherwise choosing the dashboard would strand the campus: "#/" would be
    // the dashboard and nothing would answer to the campus at all.
    for (const home of ['outside', 'lab', 'dashboard'] as const) {
      expect(isOutsideRoute(['outside'], home)).toBe(true);
    }
  });

  it('gives every home screen exactly one address, and no two the same', () => {
    for (const home of ['outside', 'lab', 'dashboard'] as const) {
      const links = homeLinks(home);
      const all = [links.outside, links.lab, links.dashboard];
      expect(all.filter((h) => h === '#/')).toHaveLength(1);
      expect(new Set(all).size).toBe(3);
    }
  });
});
