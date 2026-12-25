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

import { membership, sectionTabs, type Tab } from './hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

/** The heading that puts a section inside Quality by Design. */
export const QBD_GROUP = 'Quality by Design';

/**
 * Sections that start off here, and the fallback for older notebooks.
 *
 * "Experimental design" used to be listed here too. It moved to the DoE
 * chapter, where the batches it describes and the analysis of their results
 * sit beside it; Quality by Design still links to it from its own screen,
 * because the design space is a QbD idea, but the records live there.
 */
export const DEFAULT_QBD_IDS = ['qbd'];

export const inQbd = membership(QBD_GROUP, DEFAULT_QBD_IDS);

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
  return [...QBD_VIEWS, ...sectionTabs(v, inQbd)];
}

/** Is the screen being shown one of Quality by Design's? */
export function isQbdRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'qbd') return true;
  return qbdTabs(v).some((t) => t.match(path));
}
