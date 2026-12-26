/**
 * What belongs to the Library.
 *
 * The menu had grown to thirty-one entries in one flat list, and seven of
 * them were the same job seen from different angles: the references
 * themselves, the screen that brings them in, the one that formats them, the
 * materials you bought, the notebook you keep, the chapters you write and
 * the screen that says how far along they are. All of that is "the written
 * side of the thesis". It is now one entry with subsections.
 *
 * WHY MEMBERSHIP IS NOT HARD-CODED
 *
 * A section belongs to the Library if its menu heading says so. The default
 * list below is only what a new notebook starts with, and it is also used
 * for notebooks made before this existed, where those sections carry no
 * heading at all. Set a section's heading to something else in Add / edit
 * sections and it leaves the Library; set it to Library and it joins. No
 * code, which is the rule this app is built on.
 */

import type { SectionSchema } from './types';
import type { Vault } from './vault';

/** The heading that puts a section inside the Library. */
export const LIBRARY_GROUP = 'Library';

/**
 * Sections that start off in the Library. Used only when a section carries
 * no heading of its own - which is the case for every notebook created
 * before the Library existed, so those get the new arrangement without
 * anything having to be migrated or rewritten.
 */
export const DEFAULT_LIBRARY_IDS = [
  'library',
  'lit-prior',
  'lit-gaps',
  'lit-objectives',
  'materials',
  'notebook',
  'writing',
  'submission',
];

export function inLibrary(s: SectionSchema): boolean {
  const g = s.group?.trim();
  if (g) return g === LIBRARY_GROUP;
  return DEFAULT_LIBRARY_IDS.includes(s.id);
}

/** The Library's own sections, in menu order. */
export function librarySections(v: Vault): SectionSchema[] {
  return v.schemas().filter(inLibrary);
}

export interface Tab {
  /** Where it goes. */
  href: string;
  label: string;
  /** One line about what it is for, shown on the Library's front screen. */
  about: string;
  icon: string;
  /** The first part of the route this tab is showing. */
  match: (path: string[]) => boolean;
}

/**
 * The screens that join the Library without being sections of their own.
 * They hold no records; each one works on what the sections hold.
 */
export const LIBRARY_TOOLS: Tab[] = [
  {
    href: '#/import-references',
    label: 'Import references',
    about: 'Bring in references from a RIS, BibTeX, EndNote or CSV file, or from a pasted list.',
    icon: '📥',
    match: (p) => p[0] === 'import-references',
  },
  {
    href: '#/citations',
    label: 'Citations',
    about: 'Format the references you have into a numbered list, in the style you need.',
    icon: '📚',
    match: (p) => p[0] === 'citations',
  },
  {
    href: '#/submission',
    label: 'Submissions desk',
    about:
      'Preliminary pages, the format rules from your handbook, and a length budget per chapter.',
    icon: '\u{1F4EC}',
    match: (p) => p[0] === 'submission',
  },
  {
    href: '#/gaps',
    label: 'The gaps wall',
    about:
      'Every gap joined to the objective that closes it, read both ways: a gap nobody answers, and an objective with nothing behind it.',
    icon: '\u{1F573}\uFE0F',
    match: (p) => p[0] === 'gaps',
  },
  {
    href: '#/thesis',
    label: 'Thesis builder',
    about: 'Put the chapters together into one Word file, with the figures and tables in place.',
    icon: '📝',
    match: (p) => p[0] === 'thesis',
  },
  {
    href: '#/readiness',
    label: 'Chapter readiness',
    about: 'How finished each chapter is, and what is still missing from it.',
    icon: '🚧',
    match: (p) => p[0] === 'readiness',
  },
];

/** Every tab of the Library: its sections first, then the tools. */
export function libraryTabs(v: Vault): Tab[] {
  const sections: Tab[] = librarySections(v).map((s) => ({
    href: `#/s/${s.id}`,
    label: s.name,
    about: s.description || '',
    icon: s.icon || '📁',
    match: (p: string[]) => p[0] === 's' && p[1] === s.id,
  }));
  return [...sections, ...LIBRARY_TOOLS];
}

/** Is the screen being shown one of the Library's? */
export function isLibraryRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'library') return true;
  return libraryTabs(v).some((t) => t.match(path));
}
