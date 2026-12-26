/**
 * The building is a second way into the notebook, and must not be a smaller
 * one: whatever the menu can reach, an object in the building must reach too.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allStations, buildingStations } from '../src/core/building';
import { menuItems } from '../src/core/menu';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';
import { BUILT, FLOORS } from '../src/lab/floors';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import { templateLibrary } from '../src/templates/library';

const fake = (schemas: SectionSchema[]): Vault =>
  ({ schemas: () => schemas, schema: (id: string) => schemas.find((s) => s.id === id) }) as unknown as Vault;
const S = (id: string, over: Partial<SectionSchema> = {}): SectionSchema =>
  ({ id, name: id, order: 10, fields: [], ...over }) as SectionSchema;

const routes = (() => {
  const src = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  return new Set([...src.matchAll(/^\s*case '([a-z-]+)':/gm)].map((m) => m[1]));
})();
const pathOf = (href: string) => href.replace(/^#\//, '').split('?')[0];

const all = new Map([...templateLibrary(), ...DEFAULT_SECTIONS].map((s) => [s.id, s]));
const everything = allStations(fake([...all.values()]), true);

describe('everything in the notebook has an object in the building', () => {
  it('every screen in the menu', () => {
    const reached = new Set(everything.flatMap((s) => s.links.map((l) => pathOf(l.href))));
    for (const item of menuItems(true)) expect(reached.has(pathOf(item.to)), `${item.label} is nowhere in the building`).toBe(true);
  });

  it('every section the app can make', () => {
    const reached = new Set(everything.flatMap((s) => s.links.map((l) => l.href)));
    for (const id of all.keys()) {
      const to = id === 'supervision' ? '#/supervision' : `#/s/${id}`;
      expect(reached.has(to), `${id} is nowhere in the building`).toBe(true);
    }
  });

  it('a section of your own is kept with the lab notebook', () => {
    const got = allStations(fake([...DEFAULT_SECTIONS, S('mine')]), false);
    const holds = got.find((s) => s.links.some((l) => l.href === '#/s/mine'))?.id;
    expect(holds).toBe('book');
  });

  it('every link goes to a screen that exists, once per object', () => {
    for (const s of everything) {
      if (!s.lift) expect(s.links.length, s.id).toBeGreaterThan(0);
      const hrefs = s.links.map((l) => l.href);
      expect(new Set(hrefs).size, `${s.id} lists something twice`).toBe(hrefs.length);
      for (const l of s.links) {
        expect(routes.has(pathOf(l.href).split('/')[0]), `${s.id}: ${l.href}`).toBe(true);
        expect(l.label.startsWith('#'), `${l.href} has no name`).toBe(false);
      }
      expect(s.name.length, s.id).toBeGreaterThan(1);
      expect(s.thing.length, s.id).toBeGreaterThan(1);
    }
  });

  it('a notebook with every section taken out still opens', () => {
    const got = allStations(fake([]), false);
    for (const s of got) {
      expect(s.addTo, s.id).toBeUndefined();
      expect(s.links.some((l) => l.href.startsWith('#/s/')), s.id).toBe(false);
    }
  });

  it('keeps the supervisor chat out until it is switched on', () => {
    const has = (on: boolean) => allStations(fake([]), on).some((s) => s.links.some((l) => l.href === '#/supervisor'));
    expect(has(false)).toBe(false);
    expect(has(true)).toBe(true);
  });
});

describe('the floors', () => {
  it('every object in a floor’s pictures has a plan, and every plan an object', () => {
    const byFloor = buildingStations(fake([...all.values()]), true);
    for (const id of BUILT) {
      const planned = new Set(byFloor[id].map((s) => s.id));
      for (const station of FLOORS[id].ids) expect(planned.has(station), `floor ${id}: ${station} opens nothing`).toBe(true);
    }
  });

  it('has a lift on every floor, and somewhere to stand', () => {
    const byFloor = buildingStations(fake([...all.values()]), true);
    for (const id of BUILT) {
      expect(byFloor[id].some((s) => s.lift), `floor ${id} has no lift`).toBe(true);
      expect(FLOORS[id].order.length, `floor ${id} has nowhere to stand`).toBeGreaterThan(0);
      for (const k of FLOORS[id].order) {
        const spot = FLOORS[id].spots[k];
        expect(spot.to.length, `${id}${k} leads nowhere`).toBeGreaterThan(0);
        expect(spot.to.includes(k), `${id}${k} leads to itself`).toBe(false);
        for (const other of spot.to) expect(FLOORS[id].spots[other], `${id}${k} leads to ${other}`).toBeDefined();
      }
    }
  });

  it('shows every object from somewhere, and knows how big it is', () => {
    for (const id of BUILT) {
      const floor = FLOORS[id];
      for (const station of floor.ids) {
        expect(floor.bounds[station], `floor ${id}: ${station} has no box`).toBeDefined();
        const most = Math.max(...Object.values(floor.seen).map((s) => s[station] ?? 0));
        // Parts per million of a standing place's whole view: 40 ppm is
        // about a thumbnail on a phone, small but easy to touch.
        expect(most, `floor ${id}: ${station} cannot be seen from anywhere`).toBeGreaterThan(40);
      }
    }
  });
});
