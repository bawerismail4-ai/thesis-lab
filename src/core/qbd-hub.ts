/**
 * What belongs to Quality by Design.
 *
 * The same problem the Library had, on a smaller scale: "Quality by Design"
 * appeared twice in the menu - once as a tool page, once as a section to
 * type records into - and "Experimental design" sat somewhere else again,
 * although a design of experiments is the part of QbD that finds the design
 * space. Three menu lines, one chapter of the thesis.
 *
 * Membership works exactly as it does for the Library: a section belongs
 * here if its menu heading says so, and the default list below covers
 * notebooks made before this existed, where those sections carry no heading
 * at all. Change the heading in Add / edit sections and it moves. No code.
 */

import type { SectionSchema } from './types';
import type { Vault } from './vault';
import type { Tab } from './library';

/** The heading that puts a section inside Quality by Design. */
export const QBD_GROUP = 'Quality by Design';

/** Sections that start off here, and the fallback for older notebooks. */
export const DEFAULT_QBD_IDS = ['qbd', 'design'];

export function inQbd(s: SectionSchema): boolean {
  const g = s.group?.trim();
  if (g) return g === QBD_GROUP;
  return DEFAULT_QBD_IDS.includes(s.id);
}

export function qbdSections(v: Vault): SectionSchema[] {
  return v.schemas().filter(inQbd);
}

/**
 * The three screens that are views of the chapter rather than sections of
 * records. They all live at #/qbd and differ by the tab query.
 */
export const QBD_VIEWS: Tab[] = [
  {
    href: '#/qbd?tab=dossier',
    label: 'The chapter',
    about: 'The whole QbD chapter for this formulation, written out, with the source beside every line.',
    icon: '📖',
    match: (p) => p[0] === 'qbd',
  },
  {
    href: '#/qbd?tab=targets',
    label: 'Quality targets',
    about: 'Check your own measured results against the acceptance criteria you set.',
    icon: '🎯',
    match: () => false,
  },
  {
    href: '#/qbd?tab=risk',
    label: 'Risk tools',
    about: 'Score risks, rank them, and see which factors the scores say to study.',
    icon: '⚠',
    match: () => false,
  },
];

/** Every tab: the three views of the chapter, then the sections. */
export function qbdTabs(v: Vault): Tab[] {
  const sections: Tab[] = qbdSections(v).map((s) => ({
    href: `#/s/${s.id}`,
    label: s.name,
    about: s.description || '',
    icon: s.icon || '📁',
    match: (p: string[]) => p[0] === 's' && p[1] === s.id,
  }));
  return [...QBD_VIEWS, ...sections];
}

/** Is the screen being shown one of Quality by Design's? */
export function isQbdRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'qbd') return true;
  return qbdTabs(v).some((t) => t.match(path));
}
