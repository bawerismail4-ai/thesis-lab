/**
 * The building's own numbers: they come from the 3D model, through
 * src/lab/floors.json, and the app has to be able to trust them.
 */
import { describe, expect, it } from 'vitest';
import { BUILT, centre, extent, FLOORS, floorWith, lookAt } from '../src/lab/floors';
import { shelfOrder } from '../src/lab/books';

describe('the floors', () => {
  it('are numbered from the ground up, and each has a name', () => {
    expect(BUILT[0]).toBe('0');
    for (const id of BUILT) {
      expect(FLOORS[id].level.length).toBeGreaterThan(3);
      expect(FLOORS[id].name.length).toBeGreaterThan(3);
      expect(FLOORS[id].about.length).toBeGreaterThan(20);
    }
  });

  it('name every object once, across the whole building', () => {
    const seen = new Map<string, string>();
    for (const id of BUILT) {
      for (const station of FLOORS[id].ids) {
        if (station === 'lift') continue;
        expect(seen.has(station), `${station} is on two floors`).toBe(false);
        seen.set(station, id);
        expect(floorWith(station)).toBe(id);
      }
    }
  });

  it('stand you inside the floor, looking at something on it', () => {
    for (const id of BUILT) {
      const floor = FLOORS[id];
      const size = extent(floor);
      for (const k of floor.order) {
        const spot = floor.spots[k];
        expect(Math.abs(spot.p[0]), `${id}${k} is outside the floor`).toBeLessThanOrEqual(size.x);
        expect(Math.abs(spot.p[1]), `${id}${k} is outside the floor`).toBeLessThanOrEqual(size.y);
        expect(spot.p[2]).toBeGreaterThan(1);
        const look = lookAt(floor, spot);
        expect(Math.hypot(look[0] - spot.p[0], look[1] - spot.p[1]), `${id}${k} looks at its own feet`).toBeGreaterThan(0.5);
      }
    }
  });

  it('know where the middle of each object is', () => {
    for (const id of BUILT) {
      for (const station of FLOORS[id].ids) {
        const [x, y] = centre(FLOORS[id], station);
        expect(Number.isFinite(x) && Number.isFinite(y), station).toBe(true);
      }
    }
  });
});

describe('the books on the library shelves', () => {
  const b = (id: string, title: string) => ({ id, title });
  it('stand in the order a person reads them', () => {
    const got = shelfOrder([b('3', 'Zeta of gellan'), b('1', 'The nasal route'), b('2', 'absorption enhancers')]);
    expect(got.map((x) => x.id)).toEqual(['2', '1', '3']);
  });

  it('keep a steady order when two share a title', () => {
    const got = shelfOrder([b('b', 'Same'), b('a', 'Same')]);
    expect(got.map((x) => x.id)).toEqual(['a', 'b']);
  });
});
