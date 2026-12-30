// NOTHING MAY BE LOST BY TAKING THE MENU AWAY.
//
// The app has no menu: the home scroll is the only way around. That is only
// safe if the scroll holds every way in the menu used to hold. It very
// nearly did not - six routes (the campus, the entrance hall, Today, Search,
// Add / edit sections) lived in the menu alone, in no MENU group and in no
// section, and building the reel from sections plus MENU left them out.
//
// So this file is the guarantee. It fails if any route the app can reach is
// not somewhere in the scroll, which means a screen can never again be
// orphaned by a change to the menu data or to the reel.

import { describe, it, expect } from 'vitest';
import { reelBlocks } from '../src/core/reel';
import { MENU } from '../src/core/menu';
import type { Vault } from '../src/core/vault';
import type { SectionSchema, Rec } from '../src/core/types';

function fakeVault(schemas: SectionSchema[], recs: Rec[] = []): Vault {
  return { schemas: () => schemas, allUserRecords: () => recs } as unknown as Vault;
}
const section = (id: string, name: string, group: string, order = 0): SectionSchema =>
  ({ id, name, icon: '', group, fields: [], titleField: 'x', order }) as SectionSchema;

/** Every route in the scroll, for either setting of the supervisor chat. */
function routesIn(schemas: SectionSchema[], chatOn: boolean): string[] {
  return reelBlocks(fakeVault(schemas), chatOn).flatMap((b) => b.items.map((i) => i.to));
}

describe('the scroll holds every way in', () => {
  // These were reachable ONLY from the menu. Each line is a screen that
  // would have become unreachable the day the menu was deleted.
  const MENU_ONLY = [
    '#/outside',   // the campus: the front door of the whole app
    '#/hall',      // the entrance hall
    '#/today',     // the day planner
    '#/search',    // search across every entry
    '#/sections',  // add, rename and remove sections without code
  ];

  it.each(MENU_ONLY)('still offers %s', (route) => {
    expect(routesIn([section('a', 'A', 'Preformulation')], false)).toContain(route);
  });

  it('offers every screen that was in a menu group', () => {
    const routes = routesIn([], true);
    for (const g of MENU) {
      for (const i of g.items) expect(routes).toContain(i.to);
    }
  });

  it('offers every section in the notebook', () => {
    const schemas = [
      section('gellan', 'Gellan ladders', 'Preformulation', 1),
      section('snf', 'SNF gelation', 'Preformulation', 2),
      section('qbd1', 'Target profile', 'Quality by Design', 3),
      section('loose', 'A section with no heading', '', 4),
    ];
    const routes = routesIn(schemas, false);
    for (const s of schemas) {
      expect(routes.some((r) => r === `#/s/${s.id}` || r.endsWith(`/${s.id}`))).toBe(true);
    }
  });

  it('sends the supervision section to its own screen, not the plain list', () => {
    const routes = routesIn([section('supervision', 'Supervision', 'Supervision', 1)], false);
    expect(routes).toContain('#/supervision');
    expect(routes).not.toContain('#/s/supervision');
  });

  it('hides the chat screens when the chat is off, and offers them when on', () => {
    const chatRoutes = MENU.flatMap((g) => g.items.filter((i) => i.chatOnly).map((i) => i.to));
    if (!chatRoutes.length) return;
    const off = routesIn([], false);
    const on = routesIn([], true);
    for (const r of chatRoutes) {
      expect(off).not.toContain(r);
      expect(on).toContain(r);
    }
  });

  it('never offers the same route twice', () => {
    const routes = routesIn([section('a', 'A', 'Preformulation')], true);
    expect(new Set(routes).size).toBe(routes.length);
  });
});
