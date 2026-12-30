// The banner must show a room that exists and is finished.
//
// A chapter screen showing the inside of a room that was never rendered is
// a broken picture at the top of the screen, and a banner pointing at a room
// you cannot walk into is a door that opens on nothing.

import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { HEROES, heroFor } from '../src/core/hero';
import { LAB_ROOMS } from '../src/lab/rooms';

describe('the chapter banner', () => {
  it('names a room the campus really has', () => {
    for (const [route, h] of Object.entries(HEROES)) {
      const room = LAB_ROOMS.find((r) => r.id === h.room);
      expect(room, `${route} points at a room called ${h.room}`).toBeTruthy();
      expect(room!.stem, `${route}`).toBe(h.stem);
    }
  });

  it('only uses rooms that have been rendered', () => {
    for (const [route, h] of Object.entries(HEROES)) {
      const room = LAB_ROOMS.find((r) => r.id === h.room)!;
      expect(room.built, `${route} shows ${h.room}, which is not built yet`).toBe(true);
    }
  });

  it('has the picture on disk', () => {
    for (const h of Object.values(HEROES)) {
      expect(existsSync(`public/wings/${h.stem}-f.webp`), `${h.stem}-f.webp`).toBe(true);
    }
  });

  it('names the wing the room is actually in', () => {
    for (const [route, h] of Object.entries(HEROES)) {
      const room = LAB_ROOMS.find((r) => r.id === h.room)!;
      expect(h.wing, `${route}`).toBe(room.wing);
    }
  });

  it('points only at screens the app really has', () => {
    // A banner on a route that does not exist is dead weight nobody sees,
    // and a sign that a screen was renamed without this being updated.
    const app = readFileSync('src/App.tsx', 'utf8');
    for (const route of Object.keys(HEROES)) {
      expect(app.includes(`case '${route}'`), `no screen called ${route}`).toBe(true);
    }
  });

  it('gives nothing for a screen that is not a place', () => {
    expect(heroFor('settings')).toBeNull();
    expect(heroFor(undefined)).toBeNull();
    expect(heroFor('')).toBeNull();
  });
});
