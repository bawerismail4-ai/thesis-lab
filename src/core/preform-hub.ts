/**
 * What belongs to Preformulation.
 *
 * The same duplication the Library, Quality by Design and UV and
 * calibration each had: a workbench under TOOLS and a pile of sections
 * under SECTIONS, both called Preformulation, one line apart in the menu.
 * One entry now, with the workbench and its subsections as tabs.
 */

import { membership, sectionTabs, type Tab } from './hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

export const PREFORM_GROUP = 'Preformulation';

/** The subsections the group started with, for notebooks older than the heading. */
export const DEFAULT_PREFORM_IDS = [
  // The free-form section every notebook starts with. It used to be a
  // second menu line reading "Preformulation", one apart from the tool
  // page; it is a tab under the hub now.
  'preformulation',
  'pre-gellan',
  'pre-materials',
  'pre-drug',
  'pre-binding',
  'pre-ph',
  'pre-components',
  'pre-matrix',
  'pre-compatibility',
  'pre-container',
  'pre-micro',
  'pre-irritation',
  'pre-stress',
  'pre-handover',
  'pre-gate',
];

export const inPreform = membership(PREFORM_GROUP, DEFAULT_PREFORM_IDS);

export function preformSections(v: Vault): SectionSchema[] {
  return v.schemas().filter(inPreform);
}

/**
 * The views that are not sections. Both live at #/preformulation and differ
 * by the query, so the browser's Back button steps through them.
 */
export const PREFORM_VIEWS: Tab[] = [
  {
    href: '#/preformulation?tab=plan',
    label: 'The plan',
    about: 'What preformulation has to answer before the design of experiments starts, and which of it you have done.',
    icon: '⚗️',
    match: (p) => p[0] === 'preformulation',
  },
  {
    href: '#/preformulation?tab=gellan',
    label: 'Gellan method',
    about: 'The gellan-only ladder written out: why these rungs, how to make each one, and every test it must pass, with the source beside each line.',
    icon: '\ud83e\uddeb',
    match: () => false,
  },
  {
    href: '#/preformulation?tab=drug',
    label: 'Drug concentration',
    about:
      'What the monographs say sumatriptan dissolves in, how to measure it yourself, the arithmetic that turns a dose into a concentration, and the three-day hold that decides whether it stays dissolved.',
    icon: '\ud83d\udca7',
    match: () => false,
  },
];

export function preformTabs(v: Vault): Tab[] {
  return [...PREFORM_VIEWS, ...sectionTabs(v, inPreform)];
}

export function isPreformRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'preformulation') return true;
  return preformTabs(v).some((t) => t.match(path));
}
