// How far each chapter has got, counted from what is in the notebook.
//
// WHAT A RING MEANS, EXACTLY
// "Four of eleven" means four of that chapter's eleven sections have at
// least one entry in them. Not four-elevenths of the work; not a percentage
// of some target nobody set. A section with one entry counts the same as a
// section with forty, because this is a map of where you have been, not a
// measure of how much you did there.
//
// WHY IT IS SAID THAT WAY AND NOT AS A PERCENTAGE
// A bare "36%" invites the question "of what?", and in a thesis the honest
// answer is usually "of a denominator I made up". Four of eleven can be
// checked by counting. A percentage cannot.
//
// WHAT IT NEVER DOES
// It does not guess, estimate, extrapolate, or score quality. A chapter
// whose sections are all empty reads zero, and that is the correct reading.

import { inDoe } from './doe-hub';
import { inPreform } from './preform-hub';
import { inQbd } from './qbd-hub';
import { inUv } from './uv-hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

export interface ChapterProgress {
  /** The route it belongs to, without the hash: 'preformulation'. */
  route: string;
  label: string;
  /** Sections in this chapter that hold at least one entry. */
  done: number;
  /** Sections in this chapter. */
  total: number;
  /** Plain words for a screen reader and a tooltip. */
  says: string;
}

/** Which chapters have a countable set of sections, and how to find them. */
const CHAPTERS: { route: string; label: string; holds: (s: SectionSchema) => boolean }[] = [
  { route: 'preformulation', label: 'Preformulation', holds: inPreform },
  { route: 'doe', label: 'DoE', holds: inDoe },
  { route: 'uv', label: 'UV and calibration', holds: inUv },
  { route: 'qbd', label: 'Quality by Design', holds: inQbd },
];

/**
 * Count one chapter.
 *
 * `counts` maps a section id to how many entries it holds; the caller reads
 * that once for the whole notebook rather than once per chapter.
 */
export function chapterFrom(
  v: Vault,
  chapter: { route: string; label: string; holds: (s: SectionSchema) => boolean },
  counts: Map<string, number>,
): ChapterProgress {
  const mine = v.schemas().filter(chapter.holds);
  const done = mine.filter((s) => (counts.get(s.id) ?? 0) > 0).length;
  return {
    route: chapter.route,
    label: chapter.label,
    done,
    total: mine.length,
    says: mine.length
      ? `${done} of ${mine.length} ${mine.length === 1 ? 'section' : 'sections'} started`
      : 'no sections yet',
  };
}

/** Every chapter that can be counted, in menu order. */
export function chapterProgress(v: Vault): ChapterProgress[] {
  const counts = new Map<string, number>();
  for (const r of v.allUserRecords()) counts.set(r.col, (counts.get(r.col) ?? 0) + 1);
  return CHAPTERS.map((c) => chapterFrom(v, c, counts)).filter((p) => p.total > 0);
}

/** The one for a route, or nothing if that route is not a counted chapter. */
export function progressFor(all: ChapterProgress[], to: string): ChapterProgress | undefined {
  const route = to.replace(/^#\//, '');
  return all.find((p) => p.route === route);
}
