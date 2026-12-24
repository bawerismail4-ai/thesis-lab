/**
 * A hub: one menu entry that gathers the screens belonging to one part of
 * the thesis, with a strip of tabs along the top.
 *
 * The menu reached thirty-one flat entries, and several of them were one job
 * seen from different angles - "Quality by Design" appeared twice, once as a
 * tool and once as a section to type into. This is the shared rule behind
 * the Library, Quality by Design and UV and calibration, written once
 * because writing it a third time by hand is how three copies drift apart.
 *
 * THE MEMBERSHIP RULE, AND WHY IT HAS A FALLBACK
 *
 * A section belongs to a hub if its menu heading says so. That alone would
 * be enough for a notebook created today, but notebooks created before a
 * hub existed carry no heading on those sections at all, and this app has no
 * schema migration: defaults are written once, at first setup, and never
 * rewritten. So each hub also names the section ids it started with, used
 * only when a section has no heading of its own.
 *
 * The effect is that an existing notebook picks up a new hub with nothing
 * migrated and nothing rewritten, and the student can still move a section
 * out by changing its heading in Add / edit sections. No code.
 */

import type { SectionSchema } from './types';
import type { Vault } from './vault';

export interface Tab {
  /** Where it goes. */
  href: string;
  label: string;
  /** One line about what it is for, shown on a hub's front screen. */
  about: string;
  icon: string;
  /** Is this tab the screen currently shown? */
  match: (path: string[]) => boolean;
}

/**
 * Build the "does this section belong here?" test for a hub.
 *
 * `group` is the heading that puts a section in. `defaultIds` are the
 * sections the hub started with, used only where a section carries no
 * heading - which is every section of a notebook older than the hub.
 */
export function membership(group: string, defaultIds: readonly string[]) {
  return (s: SectionSchema): boolean => {
    const g = s.group?.trim();
    if (g) return g === group;
    return defaultIds.includes(s.id);
  };
}

/** A hub's own sections, in menu order, as tabs. */
export function sectionTabs(v: Vault, belongs: (s: SectionSchema) => boolean): Tab[] {
  return v
    .schemas()
    .filter(belongs)
    .map((s) => ({
      href: `#/s/${s.id}`,
      label: s.name,
      about: s.description || '',
      icon: s.icon || '📁',
      match: (p: string[]) => p[0] === 's' && p[1] === s.id,
    }));
}
