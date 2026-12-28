// The pins on the rendered campus and the rooms behind them are two files
// written by two different things: campusPins.ts comes out of Blender,
// campusRooms.ts is written by hand. If they ever stop agreeing, a building
// in the picture either does nothing when you touch it, or a room has no
// building at all. Both are silent failures on screen, so they are caught
// here instead.

import { describe, it, expect } from 'vitest';
import { CAMPUS_PINS } from '../src/lab/campusPins';
import { ROOMS, roomFor } from '../src/core/campusRooms';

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
