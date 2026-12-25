/**
 * The 3D lab is a second way into the notebook, and must not be a smaller one:
 * whatever the menu can reach, an object in the hall must reach too.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { homeLinks, isLabRoute } from '../src/core/home';
import { labStations } from '../src/core/labHome';
import { menuItems } from '../src/core/menu';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';
import { BOUNDS, IDS, MAP, SEEN, SPOTS } from '../src/lab/places';
import { faceOf, nearestTurn } from '../src/lab/turn';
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

describe('everything in the notebook has an object in the lab', () => {
  const all = new Map([...templateLibrary(), ...DEFAULT_SECTIONS].map((s) => [s.id, s]));
  const everything = labStations(fake([...all.values()]), true);

  it('every screen in the menu', () => {
    const reached = new Set(everything.flatMap((s) => s.links.map((l) => pathOf(l.href))));
    for (const item of menuItems(true)) expect(reached.has(pathOf(item.to)), `${item.label} is not in the lab`).toBe(true);
  });

  it('every section the app can make', () => {
    const reached = new Set(everything.flatMap((s) => s.links.map((l) => l.href)));
    for (const id of all.keys()) {
      const to = id === 'supervision' ? '#/supervision' : `#/s/${id}`;
      expect(reached.has(to), `${id} is not in the lab`).toBe(true);
    }
  });

  it('a section of your own, by its heading or else with the notebook', () => {
    const got = labStations(fake([...DEFAULT_SECTIONS, S('mine'), S('extra-test', { group: 'Evaluation' })]), false);
    const holds = (id: string) => got.find((s) => s.links.some((l) => l.href === `#/s/${id}`))?.id;
    expect(holds('mine')).toBe('notebook');
    expect(holds('extra-test')).toBe('evaluation');
  });

  it('and every link goes to a screen that exists, once per object', () => {
    for (const s of everything) {
      expect(s.links.length, s.id).toBeGreaterThan(0);
      const hrefs = s.links.map((l) => l.href);
      expect(new Set(hrefs).size, `${s.id} lists something twice`).toBe(hrefs.length);
      for (const l of s.links) {
        expect(routes.has(pathOf(l.href).split('/')[0]), `${s.id}: ${l.href}`).toBe(true);
        expect(l.label.startsWith('#'), `${l.href} has no name`).toBe(false);
      }
    }
  });
});

describe('a notebook with sections taken out', () => {
  it('still opens, and offers nothing that is not there', () => {
    const got = labStations(fake([]), false);
    expect(got.map((s) => s.id).sort()).toEqual([...IDS].sort());
    for (const s of got) {
      expect(s.addTo, s.id).toBeUndefined();
      expect(s.links.some((l) => l.href.startsWith('#/s/')), s.id).toBe(false);
    }
  });

  it('keeps the supervisor chat out until it is switched on', () => {
    const has = (on: boolean) => labStations(fake([]), on).some((s) => s.links.some((l) => l.href === '#/supervisor'));
    expect(has(false)).toBe(false);
    expect(has(true)).toBe(true);
  });
});

describe('the hall', () => {
  const file = (name: string) => existsSync(new URL(`../public/lab/${name}`, import.meta.url));

  it('has every picture it will ask for', () => {
    for (const spot of Object.keys(SPOTS)) {
      for (const face of 'flrbud') {
        expect(file(`hall-${spot}-${face}.jpg`), `hall-${spot}-${face}`).toBe(true);
        expect(file(`deep-${spot}-${face}.png`), `deep-${spot}-${face}`).toBe(true);
      }
    }
    for (const id of IDS) expect(file(`close-${id}.jpg`), id).toBe(true);
  });

  it('shows every object from somewhere, and marks it on the map', () => {
    for (const id of IDS) {
      expect(Math.max(...Object.values(SEEN).map((s) => s[id] ?? 0)), id).toBeGreaterThan(1000);
      expect(BOUNDS[id], id).toBeDefined();
      expect(MAP[id], id).toBeDefined();
    }
  });

  it('stores its pictures on the device, or it would be blank offline', () => {
    const config = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
    expect(config).toMatch(/globPatterns: \['\*\*\/\*\.\{[^}]*\bjpg\b[^}]*\bpng\b|globPatterns: \['\*\*\/\*\.\{[^}]*\bpng,jpg\b/);
  });

  it('turns the short way round', () => {
    expect(nearestTurn(1.5 * Math.PI)).toBeCloseTo(-0.5 * Math.PI);
    expect(nearestTurn(-1.5 * Math.PI)).toBeCloseTo(0.5 * Math.PI);
    expect(nearestTurn(0.3)).toBeCloseTo(0.3);
  });

  it('knows which picture a finger is on', () => {
    expect(faceOf(0, 0, -1)).toEqual({ face: 'f', u: 0.5, v: 0.5 });
    expect(faceOf(1, 0, 0).face).toBe('r');
    expect(faceOf(-1, 0, 0).face).toBe('l');
    expect(faceOf(0, 0, 1).face).toBe('b');
    expect(faceOf(0, 1, 0).face).toBe('u');
    expect(faceOf(0, -1, 0).face).toBe('d');
    expect(faceOf(0.5, 0.5, -1)).toEqual({ face: 'f', u: 0.75, v: 0.25 });
  });
});

describe('which screen is home', () => {
  it('is the one that was chosen, and the other keeps an address', () => {
    for (const home of ['lab', 'dashboard'] as const) {
      const links = homeLinks(home);
      expect(links[home]).toBe('#/');
      expect(isLabRoute(pathOf(links.lab).split('/').filter(Boolean), home)).toBe(true);
      expect(isLabRoute(pathOf(links.dashboard).split('/').filter(Boolean), home)).toBe(false);
    }
  });
});
