/**
 * THE SUBMISSIONS DESK: everything between a finished Chapter Five and a
 * thesis a registry will accept.
 *
 * This is the part nobody builds a tool for, and it is the part that costs
 * people their submission date. The science is done, the chapters are
 * written, and then it turns out the declaration needed a wet signature, the
 * margins are wrong on every page, the list of tables was never updated, and
 * the whole thing is 40 pages over the limit with a week to go.
 *
 * None of it is hard. All of it is invisible until it is late.
 *
 * THREE THINGS LIVE HERE
 *
 *   PRELIMINARY PAGES  the pages before Chapter One, in their conventional
 *                      order, each with what it is for and what trips people
 *                      up on it.
 *   FORMAT RULES       the settings a university imposes - margins, font,
 *                      spacing, numbering - written down once, where you can
 *                      check a draft against them instead of remembering.
 *   PAGE BUDGET        a target length per chapter against what is actually
 *                      drafted, so "am I writing too much on methods" has a
 *                      number instead of a feeling.
 *
 * WHY THE DEFAULTS ARE DEFAULTS AND NOT RULES
 *
 * Every university's handbook differs, and the app has not read yours. The
 * preliminary pages below are the conventional set, the format rules are
 * blank until you fill them in from your own handbook, and the page budget
 * is a suggestion in proportion rather than an instruction. Each one says
 * where to check. An app that asserted your university's rules from memory
 * would be worse than one that asked.
 */

import type { Vault } from './vault';

/* --------------------------------------------------- preliminary pages */

export interface PrelimPage {
  id: string;
  name: string;
  /** What it is, in one line. */
  about: string;
  /** The thing that goes wrong with this one. */
  watch: string;
  /** Does it carry a roman numeral, or no number at all? */
  numbering: 'none' | 'roman';
  /** Can it only be finished once everything else is? */
  last?: boolean;
}

export const PRELIM_PAGES: PrelimPage[] = [
  {
    id: 'title',
    name: 'Title page',
    about: 'The full title, your name, the degree, the department, the university and the date.',
    watch:
      'The title must match the one on your registration exactly, word for word. A title that drifted during the project is a common reason for a thesis being sent back before it is even read.',
    numbering: 'none',
  },
  {
    id: 'declaration',
    name: 'Declaration',
    about: 'Your statement that the work is your own and has not been submitted elsewhere.',
    watch: 'Usually needs a wet signature and a date. Find out early whether a scan is accepted, because if it is not you need to be in the building.',
    numbering: 'roman',
  },
  {
    id: 'supervisor-cert',
    name: "Supervisor's certification",
    about: 'Your supervisor certifying that the work was done under their supervision.',
    watch: 'It needs their signature, which means it needs their diary. Ask for it weeks before you need it, not days.',
    numbering: 'roman',
  },
  {
    id: 'committee',
    name: 'Examining committee page',
    about: 'The page the examiners sign at the defence.',
    watch: 'Often left blank in the submitted copy and signed on the day. Check which your department wants.',
    numbering: 'roman',
  },
  {
    id: 'dedication',
    name: 'Dedication',
    about: 'Optional, one line, no heading in some styles.',
    watch: 'Optional almost everywhere. Skip it rather than pad it.',
    numbering: 'roman',
  },
  {
    id: 'acknowledgements',
    name: 'Acknowledgements',
    about: 'The people and the funding.',
    watch:
      'Name anyone who gave you material, access to an instrument, or animals, and name the funder with its grant number. Omitting a funder can be a contractual problem, not a courtesy one.',
    numbering: 'roman',
  },
  {
    id: 'abstract',
    name: 'Abstract',
    about: 'Background, aim, methods, key results with numbers, conclusion.',
    watch:
      'Word-limited almost everywhere, and the limit is enforced. Write it last, put real numbers in it, and count the words.',
    numbering: 'roman',
    last: true,
  },
  {
    id: 'contents',
    name: 'Table of contents',
    about: 'Every chapter and subsection with its page number.',
    watch:
      'Generate it from the word processor’s heading styles, never by typing. A hand-typed contents page is wrong the moment anything moves, and it always moves.',
    numbering: 'roman',
    last: true,
  },
  {
    id: 'tables',
    name: 'List of tables',
    about: 'Every table, numbered, with its caption and page.',
    watch: 'Generated from the caption style. If your captions are plain text this list cannot be built, so fix the captions before you write the list.',
    numbering: 'roman',
    last: true,
  },
  {
    id: 'figures',
    name: 'List of figures',
    about: 'Every figure, numbered, with its caption and page.',
    watch: 'Same as the tables. Also check that figure numbers run in the order they are first mentioned in the text.',
    numbering: 'roman',
    last: true,
  },
  {
    id: 'abbreviations',
    name: 'List of abbreviations and symbols',
    about: 'Every abbreviation you use, expanded.',
    watch:
      'Build it as you write rather than at the end. Each one must also be expanded at its first use in the text, which the list does not excuse.',
    numbering: 'roman',
  },
];

/* ------------------------------------------------------- format rules */

export interface FormatRule {
  id: string;
  name: string;
  /** What the app suggests if your handbook says nothing. */
  common: string;
  /** Why it matters. */
  why: string;
}

export const FORMAT_RULES: FormatRule[] = [
  { id: 'font', name: 'Body font and size', common: 'Times New Roman 12 pt, or the department’s house font', why: 'The commonest single rule, and the commonest one broken by pasting from a paper.' },
  { id: 'spacing', name: 'Line spacing', common: 'Double, or 1.5', why: 'Changes the page count by half. Decide before you budget pages.' },
  { id: 'margins', name: 'Margins', common: '3 cm on the binding edge, 2.5 cm elsewhere', why: 'The binding edge is wider than the others. A thesis set with equal margins loses text into the spine.' },
  { id: 'pagenum', name: 'Page numbering', common: 'Roman for the preliminaries, arabic from Chapter One', why: 'Needs a section break in the word processor. Doing it at the end usually renumbers everything twice.' },
  { id: 'headings', name: 'Heading numbering', common: 'Decimal, to three levels (4.3.2)', why: 'The contents page is generated from these, so they have to be real heading styles.' },
  { id: 'captions', name: 'Caption placement', common: 'Tables above, figures below', why: 'Nearly universal, nearly always got wrong at least once.' },
  { id: 'citation', name: 'Citation style', common: 'Vancouver (numbered) or the department’s choice', why: 'Changing it late means re-checking every citation. Settle it in the first month.' },
  { id: 'tablestyle', name: 'Table style', common: 'No vertical rules; horizontal rules at top, under the header and at the bottom', why: 'A thesis with ten different table styles reads as ten different authors.' },
  { id: 'units', name: 'Units and decimals', common: 'SI, a space before the unit, decimals consistent within a table', why: 'Mixing mg/mL and mg mL⁻¹ across chapters is the kind of thing an examiner notices and a student does not.' },
  { id: 'binding', name: 'Copies and binding', common: 'Soft-bound for examination, hard-bound after corrections', why: 'Binding takes days and has to be booked. Find out now how many copies and by when.' },
];

/* --------------------------------------------------------- page budget */

export interface BudgetLine {
  chapter: string;
  title: string;
  /** A share of the whole, as a proportion. */
  share: number;
  why: string;
}

/**
 * A length budget, as proportions rather than page counts.
 *
 * Proportions travel between universities; page counts do not. Put your own
 * total in and the app turns these into pages. The shares are the usual
 * shape of a formulation thesis: methods and results carry it, the
 * introduction is a third at most, and the conclusion is short.
 */
export const BUDGET: BudgetLine[] = [
  { chapter: '1', title: 'Introduction and literature review', share: 0.28, why: 'Enough to establish the gap, no more. A review that runs to half the thesis reads as a thesis with thin results.' },
  { chapter: '2', title: 'Materials and methods', share: 0.18, why: 'Complete enough to repeat. Long method sections are not a fault here, but detail belongs in appendices once it runs past a few pages.' },
  { chapter: '3', title: 'Results', share: 0.30, why: 'The largest single chapter, and the one the degree is actually for.' },
  { chapter: '4', title: 'Discussion', share: 0.18, why: 'Roughly the size of the methods. A discussion much shorter than this usually means the results were not interpreted, only described.' },
  { chapter: '5', title: 'Conclusions and recommendations', share: 0.06, why: 'Short on purpose. No new data and no new citations belong here.' },
];

/* ----------------------------------------------------------- the state */

export interface PrelimStanding {
  page: PrelimPage;
  done: boolean;
  note: string;
}

export interface BudgetStanding {
  line: BudgetLine;
  /** The target, if a total page count has been set. */
  target: number | null;
  /** Pages drafted, from the word count of the drafts, if there are any. */
  drafted: number | null;
}

/** Roughly how many pages a piece of writing makes, at the usual settings. */
export const WORDS_PER_PAGE = 300;

/** The id of the section that holds the desk's own record. */
export const SUBMISSION_ID = 'submission';

/** The field id a preliminary page is ticked off in. */
export const prelimField = (id: string) => `prelim-${id}`;
/** The field id a format rule is written into. */
export const formatField = (id: string) => `fmt-${id}`;

/**
 * The desk's record, if there is one.
 *
 * The desk keeps everything in ONE record of an ordinary section, with
 * ordinary fields, rather than in a settings blob of its own. That is the
 * rule this app is built on: anything the student might want to rename,
 * remove or add to has to be a section they can edit without code. A
 * university that wants a twelfth preliminary page can have one.
 */
export function submissionRecord(v: Vault) {
  return v.list(SUBMISSION_ID)[0] ?? null;
}

/** The target length, if one has been set. */
export function totalPages(v: Vault): number | null {
  const rec = submissionRecord(v);
  const n = rec?.data.totalPages;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
}

/** The preliminary pages, with whatever has been ticked off. */
export function prelimStanding(v: Vault): PrelimStanding[] {
  const rec = submissionRecord(v);
  return PRELIM_PAGES.map((page) => ({
    page,
    done: rec?.data[prelimField(page.id)] === true,
    note: '',
  }));
}

/** The format rules, with what you have written in from your handbook. */
export function formatStanding(v: Vault): { rule: FormatRule; set: string }[] {
  const rec = submissionRecord(v);
  return FORMAT_RULES.map((rule) => {
    const value = rec?.data[formatField(rule.id)];
    return { rule, set: typeof value === 'string' ? value.trim() : '' };
  });
}

/**
 * The budget, against what is actually drafted.
 *
 * Words are counted from the drafts in Thesis writing and divided by a
 * words-per-page figure, because a page count cannot be known from text
 * alone — it depends on the spacing, the font and how many figures sit in
 * the chapter. The number is therefore an estimate, and is labelled as one
 * everywhere it is shown.
 */
export function budgetStanding(v: Vault, pages: number | null): BudgetStanding[] {
  const drafts = v.list('writing');
  const words = new Map<string, number>();
  for (const d of drafts) {
    const n = d.data.number;
    const key = typeof n === 'number' ? String(n) : typeof n === 'string' ? n.trim().split('.')[0] : '';
    if (!key) continue;
    const body = typeof d.data.draft === 'string' ? d.data.draft : '';
    const count = body.trim() ? body.trim().split(/\s+/).length : 0;
    words.set(key, (words.get(key) ?? 0) + count);
  }
  return BUDGET.map((line) => {
    const w = words.get(line.chapter);
    return {
      line,
      target: pages === null ? null : Math.round(pages * line.share),
      drafted: w === undefined ? null : Math.max(1, Math.round(w / WORDS_PER_PAGE)),
    };
  });
}

/** One line for the desk and the dashboard. */
export function submissionSummary(v: Vault): string {
  const prelim = prelimStanding(v);
  const done = prelim.filter((p) => p.done).length;
  const rules = formatStanding(v).filter((r) => r.set).length;
  return `${done} of ${prelim.length} preliminary pages done \u00b7 ${rules} of ${FORMAT_RULES.length} format rules written down`;
}
