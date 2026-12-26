/**
 * The sidebar, checked as a list.
 *
 * It grew one line at a time: every new screen went under a single heading
 * called "Tools", and by twenty-six of them it was a column of unrelated
 * words in which nothing could be found by looking. Grouping it is only an
 * improvement if nothing fell out of the list in the process, and if every
 * line still goes somewhere. Both are checked here.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MENU, headingIsOurs, menuItems } from '../src/core/menu';
import { templateLibrary } from '../src/templates/library';

/** The routes App.tsx actually handles, read from the file rather than listed again here. */
function realRoutes(): Set<string> {
  const src = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  return new Set([...src.matchAll(/^\s*case '([a-z-]+)':/gm)].map((m) => m[1]));
}

describe('every line goes somewhere', () => {
  it('names a route the app handles', () => {
    const routes = realRoutes();
    expect(routes.size, 'the route table was found').toBeGreaterThan(20);
    for (const item of menuItems(true)) {
      const path = item.to.replace(/^#\//, '');
      expect(routes.has(path), `${item.label} points at #/${path}, which nothing handles`).toBe(true);
    }
  });

  it('lists nothing twice', () => {
    const all = menuItems(true);
    const tos = all.map((i) => i.to);
    expect(new Set(tos).size, `a route appears twice: ${tos.join(', ')}`).toBe(tos.length);
    const labels = all.map((i) => i.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('keeps every screen that used to be in the flat Tools list', () => {
    // This is the list as it stood before the grouping. If a screen is taken
    // out of the menu deliberately it comes off this list in the same commit,
    // and the reason goes in the changelog; what this stops is one going
    // missing by accident while the lines are being moved around.
    const BEFORE = [
      '#/analysis', '#/modelling', '#/supervisor', '#/preformulation', '#/doe', '#/uv',
      '#/qbd', '#/verification', '#/crosscheck', '#/signoff', '#/import-data',
      '#/procedures', '#/figures', '#/charts', '#/flow', '#/characterisation',
      '#/compare', '#/calculators', '#/timers', '#/export', '#/backup', '#/history',
      '#/recovery', '#/device-check', '#/appearance', '#/music', '#/settings',
    ];
    // Screens put in the menu SINCE the flat list was broken up. Each is a
    // deliberate act, and adding a line here is how that act is declared: the
    // count below then still catches anything that arrives without one.
    const SINCE = ['#/outside'];
    const now = new Set(menuItems(true).map((i) => i.to));
    for (const to of BEFORE) expect(now.has(to), `${to} fell out of the menu`).toBe(true);
    for (const to of SINCE) expect(now.has(to), `${to} fell out of the menu`).toBe(true);
    expect(now.size, 'and nothing was quietly added either').toBe(BEFORE.length + SINCE.length);
  });
});

describe('the groups themselves', () => {
  it('are few enough to take in at a glance', () => {
    expect(MENU.length).toBeLessThanOrEqual(7);
    expect(MENU.length).toBeGreaterThan(3);
  });

  it('are each short enough to read without scanning', () => {
    // The point of the change. One heading with twenty-six lines under it is
    // not a group; it is the wall it replaced.
    for (const g of MENU) {
      expect(g.items.length, `${g.heading} has ${g.items.length} lines`).toBeLessThanOrEqual(6);
      expect(g.items.length, `${g.heading} is a heading over too little`).toBeGreaterThan(2);
    }
  });

  it('say different things from one another', () => {
    const headings = MENU.map((g) => g.heading);
    expect(new Set(headings).size).toBe(headings.length);
    const abouts = MENU.map((g) => g.about);
    expect(new Set(abouts).size).toBe(abouts.length);
    for (const g of MENU) {
      expect(g.about.length, `${g.heading} does not say what it is for`).toBeGreaterThan(30);
      expect(g.about.endsWith('.'), `${g.heading}: its note is a sentence`).toBe(true);
    }
  });

  it('runs chapters first and settings last, which is the order of the work', () => {
    expect(MENU[0].heading).toBe('Chapters');
    expect(MENU[MENU.length - 1].heading).toBe('How it looks');
    // The chapters are the thesis, so they come before any tool.
    const chapters = MENU[0].items.map((i) => i.to);
    expect(chapters).toEqual(expect.arrayContaining(['#/preformulation', '#/doe', '#/uv', '#/qbd']));
  });

  it('keeps the supervisor chat out of the menu until it is switched on', () => {
    // The chat is the one feature that uses the internet. It is off by
    // default and must not advertise itself in the sidebar of someone who
    // has never turned it on.
    const off = menuItems(false).map((i) => i.to);
    expect(off).not.toContain('#/supervisor');
    expect(menuItems(true)).toContain(MENU.flatMap((g) => g.items).find((i) => i.to === '#/supervisor'));
    expect(menuItems(false).length).toBe(menuItems(true).length - 1);
  });

  it('puts the chat with the rest of the supervisor’s business', () => {
    const group = MENU.find((g) => g.items.some((i) => i.to === '#/supervisor'))!;
    expect(group.items.map((i) => i.to)).toContain('#/signoff');
  });
});

describe('a heading over a single section', () => {
  it('disappears when the app wrote it', () => {
    // "METHODS", with one line under it, is a label with a label above it.
    expect(headingIsOurs('Methods')).toBe(true);
    expect(headingIsOurs('Supervision')).toBe(true);
    expect(headingIsOurs('  evaluation  ')).toBe(true);
  });

  it('stays when somebody typed it themselves', () => {
    // This is the important half. A heading the person chose is how they
    // think about their own work; it is not the app's to tidy away, however
    // few sections sit under it. They asked for their choices to stay put,
    // and a vanishing heading is a choice being undone.
    expect(headingIsOurs('My own heading')).toBe(false);
    expect(headingIsOurs('Week 3')).toBe(false);
    expect(headingIsOurs('Things to redo')).toBe(false);
  });

  it('knows every heading the app itself puts on a section', () => {
    // If a template gains a new group name and it is not listed, its heading
    // is treated as the person's and never collapses - which is the safe way
    // round, but this catches it anyway.
    const fromTemplates = new Set(
      templateLibrary()
        .map((s) => s.group?.trim())
        .filter((g): g is string => !!g),
    );
    for (const g of fromTemplates) {
      expect(headingIsOurs(g), `"${g}" comes from a template but is not listed as the app's`).toBe(true);
    }
  });
});
