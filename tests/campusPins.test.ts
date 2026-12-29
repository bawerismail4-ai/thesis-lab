// The pins on the rendered campus and the rooms behind them are two files
// written by two different things: campusPins.ts comes out of Blender,
// campusRooms.ts is written by hand. If they ever stop agreeing, a building
// in the picture either does nothing when you touch it, or a room has no
// building at all. Both are silent failures on screen, so they are caught
// here instead.

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CAMPUS_PINS } from '../src/lab/campusPins';
import { ROOMS, roomFor } from '../src/core/campusRooms';
import { homeLinks, isOutsideRoute } from '../src/core/home';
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
  });

  it('still opens on whatever was chosen instead', () => {
    expect(isOutsideRoute([], 'dashboard')).toBe(false);
  });

  it('keeps the campus reachable by name whichever screen is home', () => {
    // Otherwise choosing the dashboard would strand the campus: "#/" would be
    // the dashboard and nothing would answer to the campus at all.
    for (const home of ['outside', 'dashboard'] as const) {
      expect(isOutsideRoute(['outside'], home)).toBe(true);
    }
  });

  it('gives every home screen exactly one address, and no two the same', () => {
    for (const home of ['outside', 'dashboard'] as const) {
      const links = homeLinks(home);
      const all = [links.outside, links.dashboard];
      expect(all.filter((h) => h === '#/')).toHaveLength(1);
      expect(new Set(all).size).toBe(2);
    }
  });
});

describe('the retired 3D lab', () => {
  /*
    The five-floor building the app began with has gone: every one of its
    floors is now a rendered room of the campus, and it was costing 13.6 MB
    of the 21.6 MB first install for a screen nobody needs any more.

    Someone who had chosen it as their home screen months ago still has
    'lab' written in their saved settings. Without this they would open the
    app on a screen that no longer exists.
  */
  it('moves anyone who had it as their home screen onto the campus', () => {
    const file = readFileSync('src/core/prefs.ts', 'utf8');
    expect(file).toContain("if ((out.home as string) === 'lab') out = { ...out, home: 'outside' };");
  });

  it('leaves nothing behind that points at it', () => {
    for (const f of ['src/pages/Building.tsx', 'src/lab/world.ts', 'src/lab/floors.ts', 'src/core/building.ts']) {
      expect(existsSync(f), `${f} is still here`).toBe(false);
    }
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).not.toContain('Building');
    expect(readFileSync('src/ui/Layout.tsx', 'utf8')).not.toContain('3D lab');
  });
});
