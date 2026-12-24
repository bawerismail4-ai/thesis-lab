/**
 * What belongs to UV and calibration.
 *
 * The same duplication that Quality by Design had: the workbench is a tool
 * page and the curves live in a section, so the words "UV and calibration"
 * would otherwise appear twice in the menu, one line apart. One entry, with
 * the workbench's four tabs and the section beside them.
 */

import { membership, sectionTabs, type Tab } from './hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

export const UV_GROUP = 'UV and calibration';
export const DEFAULT_UV_IDS = ['uv'];

export const inUv = membership(UV_GROUP, DEFAULT_UV_IDS);

export function uvSections(v: Vault): SectionSchema[] {
  return v.schemas().filter(inUv);
}

/** The four views of the workbench. They share one address and differ by the query. */
export const UV_VIEWS: Tab[] = [
  {
    href: '#/uv?tab=method',
    label: 'The method',
    about: 'What the literature says, why it disagrees with itself, and which band this formulation can use.',
    icon: '📖',
    match: (p) => p[0] === 'uv',
  },
  {
    href: '#/uv?tab=media',
    label: 'Wavelength per medium',
    about: 'What is reported for each medium, beside what you found when you scanned it.',
    icon: '🌈',
    match: () => false,
  },
  {
    href: '#/uv?tab=plan',
    label: 'Stock and aliquots',
    about: 'The stock to weigh and the aliquot for every standard, up to fifteen, with what will not work flagged.',
    icon: '🧪',
    match: () => false,
  },
  {
    href: '#/uv?tab=curves',
    label: 'Your curves',
    about: 'Every calibration you have built, with its equation and whether it passed.',
    icon: '📈',
    match: () => false,
  },
];

export function uvTabs(v: Vault): Tab[] {
  return [...UV_VIEWS, ...sectionTabs(v, inUv)];
}

export function isUvRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'uv') return true;
  return uvTabs(v).some((t) => t.match(path));
}
