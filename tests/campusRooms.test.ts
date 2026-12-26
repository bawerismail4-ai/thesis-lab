import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOMS, roomFor, WINGS, wingRooms, type Room } from '../src/core/campusRooms';
import { templateLibrary } from '../src/templates/library';

// The atoms the campus is actually built on, read from the plan itself so
// this test cannot drift from the building.
const atoms = (() => {
  const src = readFileSync(new URL('../src/lab/molecule.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('ATOMS'));
  return new Set([...body.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9]*):\s*\{/gm)].map((m) => m[1]));
})();

const routes = (() => {
  const src = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  return new Set([...src.matchAll(/^\s*case '([a-z-]+)':/gm)].map((m) => m[1]));
})();

const sections = new Set(templateLibrary().map((s) => s.id));
const path = (to: string) => to.replace(/^#\//, '').split('?')[0];

describe('the campus is the molecule', () => {
  it('stands every room on an atom that exists', () => {
    for (const r of ROOMS) {
      expect(atoms.has(r.key), `${r.name} stands on ${r.key}, which is not in the plan`).toBe(true);
    }
  });

  it('puts no two rooms on the same atom', () => {
    const seen = new Set<string>();
    for (const r of ROOMS) {
      expect(seen.has(r.key), `${r.key} has two rooms on it`).toBe(false);
      seen.add(r.key);
    }
  });

  it('covers the whole molecule, so no building is nameless', () => {
    for (const a of atoms) {
      expect(roomFor(a), `the building on ${a} has no name`).toBeTruthy();
    }
  });
});

describe('every building is a way in', () => {
  it('opens a screen the app really has', () => {
    for (const r of ROOMS) {
      if (!r.to) continue;
      const p = path(r.to);
      const ok = routes.has(p) || (p.startsWith('s/') && sections.has(p.slice(2)));
      expect(ok, `${r.name} opens ${r.to}, which is nowhere in the app`).toBe(true);
    }
  });

  it('leaves only the bridges and the stores without one', () => {
    const shut = ROOMS.filter((r) => !r.to).map((r) => r.key);
    // Three link bridges, and the two sample stores, which hold things rather
    // than records. Everything else must lead somewhere.
    expect(shut.sort()).toEqual(['B1', 'B2', 'M3', 'O2', 'S1']);
  });

  it('reaches the work this thesis is actually made of', () => {
    const open = new Set(ROOMS.map((r) => r.to).filter(Boolean) as string[]);
    for (const must of ['#/preformulation', '#/doe', '#/library', '#/gaps', '#/submission', '#/uv']) {
      expect(open.has(must) || [...open].some((t) => t.startsWith(must + '?')), `${must} is in no building`).toBe(true);
    }
  });
});

describe('what the buildings say', () => {
  it('names a wing for every room', () => {
    for (const r of ROOMS) expect(WINGS[r.wing], `${r.name} is in no wing`).toBeTruthy();
  });

  it('fills every wing', () => {
    for (const w of Object.keys(WINGS) as Room['wing'][]) {
      expect(wingRooms(w).length, `${WINGS[w]} is empty`).toBeGreaterThan(0);
    }
  });

  it('says what is done in each one, in a sentence', () => {
    for (const r of ROOMS) {
      expect(r.about.length, `${r.name} says nothing about itself`).toBeGreaterThan(20);
      expect(r.about.trim().endsWith('.'), `${r.name} does not finish its sentence`).toBe(true);
    }
  });

  it('keeps the supervisor\u2019s name off the building', () => {
    // It belongs in the supervision records, inside the encrypted notebook,
    // not in a label in a public repository.
    const said = ROOMS.map((r) => `${r.name} ${r.about}`).join(' ');
    expect(/huner/i.test(said)).toBe(false);
    expect(/supervisor/i.test(said)).toBe(true);
  });
});
