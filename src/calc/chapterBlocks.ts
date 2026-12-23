/**
 * What is actually standing between you and a finished chapter.
 *
 * A progress bar that says "Evaluation 60 %" tells you nothing you can act
 * on. It does not say which experiment is missing, whether the missing thing
 * is a week's work or ten minutes, or which chapter it holds up. So the
 * student looks at it, feels vaguely behind, and closes the app.
 *
 * This turns the same information into a list of sentences, each naming one
 * thing and where to go to fix it. The ordering is the point: the blocks that
 * need bench time come first, because they are the ones with a lead time. A
 * caption with no picture is a five-minute job; a batch that has not been
 * made is three weeks.
 *
 * HOW A CHAPTER KNOWS WHAT FEEDS IT
 *
 * Nothing is configured. A chapter is linked to a section when either:
 *
 *   - a figure or table in that chapter points at an entry in that section
 *     (a hard link the student made themselves), or
 *   - the chapter's title or draft names the section.
 *
 * The second is a guess, so the app says it is guessing and says what it
 * matched on. A wrong guess costs a line in a list; a missing link costs a
 * chapter written without noticing an experiment was never done.
 */

export type BlockWeight = 'bench' | 'desk' | 'minutes';

export interface ChapterBlock {
  /** What is missing, in one sentence. */
  what: string;
  /** Why it matters for this chapter. */
  why: string;
  /** Roughly what it will cost to clear. */
  weight: BlockWeight;
  /** Where to go, as a route for href(). */
  goTo?: string[];
  /** The label of the button that goes there. */
  goLabel?: string;
}

export interface ChapterReadiness {
  chapterId: string;
  title: string;
  blocks: ChapterBlock[];
  /** Sections judged to feed this chapter, and why they were judged so. */
  feeds: { sectionId: string; sectionName: string; reason: string; guessed: boolean }[];
  /** One line for the top of the card. */
  summary: string;
}

const ORDER: Record<BlockWeight, number> = { bench: 0, desk: 1, minutes: 2 };

export function sortBlocks(blocks: ChapterBlock[]): ChapterBlock[] {
  return [...blocks].sort((a, b) => ORDER[a.weight] - ORDER[b.weight]);
}

export function weightWords(w: BlockWeight): string {
  switch (w) {
    case 'bench':
      return 'Bench work';
    case 'desk':
      return 'Desk work';
    default:
      return 'A few minutes';
  }
}

/**
 * Does this chapter's text name this section?
 *
 * Matched on whole words so that "pH" does not match "graph", and only on
 * names long enough to mean something - a section called "Notes" would match
 * every chapter ever written.
 */
export function namesSection(text: string, sectionName: string): string | undefined {
  const name = sectionName.trim();
  // A single short word would attach itself to every chapter ever written:
  // a section called "Notes" is not evidence that a chapter draws on it.
  const words = name.split(/\s+/);
  if (words.length < 2 && name.length < 8) return undefined;

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // \b only means anything next to a word character. A name that ends in a
  // bracket needs no boundary there, or it can never match.
  const left = /^\w/.test(name) ? '\\b' : '';
  const right = /\w$/.test(name) ? '\\b' : '';
  const whole = new RegExp(`${left}${escaped}${right}`, 'i');
  if (whole.test(text)) return name;
  // Also the distinctive words of a two- or three-word name, all of which
  // must appear, so "Gelation temperature" matches "the gelation temperatures
  // recorded" but not a chapter that merely mentions temperature.
  const distinctive = words
    .map((w) => w.replace(/[^\w]/g, ''))
    .filter((w) => w.length >= 5);
  if (distinctive.length >= 2 && distinctive.every((w) => new RegExp(`\\b${w}`, 'i').test(text))) {
    return distinctive.join(' ');
  }
  return undefined;
}

/** The one-line summary for the top of a chapter's card. */
export function readinessSummary(blocks: ChapterBlock[]): string {
  if (blocks.length === 0) return 'Nothing is holding this chapter up.';
  const bench = blocks.filter((b) => b.weight === 'bench').length;
  const rest = blocks.length - bench;
  if (bench && rest) {
    return `${bench} ${bench === 1 ? 'experiment' : 'experiments'} still to run, and ${rest} ${rest === 1 ? 'thing' : 'things'} to finish at the desk.`;
  }
  if (bench) return `${bench} ${bench === 1 ? 'experiment' : 'experiments'} still to run.`;
  return `${rest} ${rest === 1 ? 'thing' : 'things'} to finish at the desk \u2014 no more bench work.`;
}
