// Putting the whole thesis together out of the finished pieces.
//
// Each unit produces its passages; this decides where each one lands,
// numbers them the way the guideline numbers things, gathers the works
// actually cited into a reference list, collects the open questions, and
// runs the checks the guideline makes checkable - how many references, how
// recent they are.

import { parseAuthors, sortReferences, type Reference } from '../calc/citations';
import { disambiguate, type Cited } from './harvard';
import { DEFAULT_GUIDELINE, sectionNumber, type Guideline, type Part } from './guideline';
import { libraryEntries } from '../core/thesisSource';
import { allUnits } from './units';
import { spellSmallNumbers } from './numbers';
import type { FieldValue } from '../core/types';
import type { Vault } from '../core/vault';
import type { Answers, Draft, Gap, PlacedPassage, WriteContext } from './types';

/**
 * The student's answers to the writer's questions.
 *
 * Kept as an ordinary record rather than as a setting, for three reasons
 * that all matter: a record is in the encrypted backup, so the answers
 * survive a lost phone; a record is in the change log, so an answer that
 * changes is visible; and records are held in memory, so the draft can be
 * rebuilt as you type without waiting on the database.
 *
 * They are the student's own words and they end up in the thesis. That makes
 * them data to protect, not scratch.
 */
export const COL_ANSWERS = '_thesisAnswers';

export function answersRecord(v: Vault) {
  return v.list(COL_ANSWERS)[0];
}

export function readAnswers(v: Vault): Answers {
  const rec = answersRecord(v);
  const data = rec?.data as unknown as Answers | undefined;
  return data && typeof data === 'object' ? data : {};
}

/** Write one answer, leaving the rest alone. An empty answer clears it. */
export async function saveAnswer(v: Vault, id: string, text: string): Promise<void> {
  const rec = answersRecord(v);
  const next: Answers = { ...readAnswers(v) };
  if (text.trim()) next[id] = text.trim();
  else delete next[id];
  // Every answer is a string, which is a FieldValue, so this holds.
  const data = next as unknown as Record<string, FieldValue>;
  if (rec) await v.update(rec, data, 'Answered a thesis question');
  else await v.create(COL_ANSWERS, data, 'Answered a thesis question');
}

/**
 * Remember that a unit was written, and from which readings.
 *
 * Stored beside the answers under a key no question can collide with, so
 * that the desk can tell "written" from "ready to write", and can notice
 * when the entries behind a passage have changed since.
 */
export const writtenKey = (unitId: string) => `__written__:${unitId}`;

export async function markWritten(v: Vault, unitId: string, fingerprint: string): Promise<void> {
  await saveAnswer(v, writtenKey(unitId), fingerprint);
}

/** The library as citable works, with their a/b letters already settled. */
export function citableLibrary(v: Vault): Cited[] {
  const entries = libraryEntries(v) as unknown as Reference[];
  return disambiguate(entries);
}

/** The order the chapters come in. */
const PART_ORDER: Part[] = [
  'front',
  'intro',
  'review',
  'methods',
  'results',
  'discussion',
  'conclusion',
  'back',
];

export interface DraftOptions {
  guideline?: Guideline;
  answers?: Answers;
}

export function buildDraft(v: Vault, opts: DraftOptions = {}): Draft {
  const guideline = opts.guideline ?? DEFAULT_GUIDELINE;
  const answers = opts.answers ?? readAnswers(v);
  const library = citableLibrary(v);
  const ctx: WriteContext = { v, library, answers };

  const units = allUnits(v).map((unit) => {
    const readiness = unit.ready(ctx);
    // Nothing is written for work that has not happened. A paragraph about
    // an experiment with no readings would be fiction, however carefully
    // hedged.
    const writable = readiness.state !== 'not-started' && readiness.state !== 'in-progress';
    return {
      unit,
      readiness,
      passages: writable ? unit.write(ctx) : [],
      gaps: writable ? unit.gaps(ctx) : [],
    };
  });

  /* ------------------------------------------------------- placing them */

  const placed: PlacedPassage[] = [];
  for (const part of PART_ORDER) {
    const chapter = guideline.chapters.find((c) => c.part === part);
    if (!chapter) continue;
    const mine = units
      .flatMap((u) => u.passages)
      .filter((p) => p.part === part)
      .sort((a, b) => a.order - b.order || a.heading.localeCompare(b.heading));
    mine.forEach((p, i) => {
      placed.push({
        ...p,
        paragraphs: guideline.prose.spellSmallNumbers
          ? p.paragraphs.map((t) => spellSmallNumbers(t, guideline.prose.spellUpTo))
          : p.paragraphs,
        number: sectionNumber(guideline, chapter.n, [i + 1]),
        chapter: chapter.n,
        chapterTitle: chapter.title,
      });
    });
  }

  // Tables and figures are numbered by the chapter they appear in and the
  // order they are first mentioned (14.4.8).
  const counters = new Map<number, { table: number; figure: number }>();
  for (const p of placed) {
    const c = counters.get(p.chapter) ?? { table: 0, figure: 0 };
    for (const ex of p.exhibits) {
      if (ex.kind === 'table') ex.label = `Table ${p.chapter}.${++c.table}`;
      else ex.label = `${guideline.prose.figureWord} ${p.chapter}.${++c.figure}`;
    }
    counters.set(p.chapter, c);
  }

  /* ------------------------------------------------- the reference list */

  const usedKeys = new Set<string>();
  for (const p of placed) for (const c of p.cites) usedKeys.add(c.key);
  const used = library.filter((r) => usedKeys.has(r.key));
  // Alphabetical by first surname, which is what 15.3.1 asks for.
  const references = sortReferences(used, 'harvard') as Cited[];

  const missing = new Set<string>();
  for (const p of placed) for (const m of p.uncited) missing.add(m);

  const open: Gap[] = [];
  for (const u of units) {
    for (const g of u.gaps) if (!(answers[g.id] ?? '').trim()) open.push(g);
  }

  return {
    units,
    placed,
    references,
    missingReferences: [...missing],
    open,
  };
}

/* -------------------------------------------------- what the rules check */

export interface GuidelineCheck {
  /** What is being checked, in the student's words. */
  what: string;
  ok: boolean;
  /** Where it stands now. */
  detail: string;
  /** The clause, so it can be looked up. */
  clause: string;
}

/**
 * The guideline rules a program can actually test.
 *
 * Only the countable ones. Nothing here judges whether the literature
 * review is a critical synthesis or a list, because that is a judgement and
 * pretending otherwise would be worse than silence.
 */
export function checkGuideline(v: Vault, g: Guideline = DEFAULT_GUIDELINE): GuidelineCheck[] {
  const refs = libraryEntries(v) as unknown as Reference[];
  const thisYear = new Date().getFullYear();
  const years = refs
    .map((r) => Number(String(r.year ?? '').slice(0, 4)))
    .filter((y) => Number.isFinite(y) && y > 1800);
  const recent = years.filter((y) => thisYear - y <= g.checks.recentYears).length;
  const share = years.length ? recent / years.length : 0;

  const noAuthor = refs.filter((r) => parseAuthors(r.authors).length === 0).length;

  return [
    {
      what: `At least ${g.checks.minReferences} references`,
      ok: refs.length >= g.checks.minReferences,
      detail: `${refs.length} in the library.`,
      clause: '2.9',
    },
    {
      what: `More than ${Math.round(g.checks.recentShare * 100)} % from the last ${g.checks.recentYears} years`,
      ok: share > g.checks.recentShare,
      detail: years.length
        ? `${recent} of ${years.length} dated references are from ${thisYear - g.checks.recentYears} or later (${Math.round(share * 100)} %).`
        : 'No reference carries a year yet.',
      clause: '2.9',
    },
    {
      what: 'Every reference can be identified',
      ok: noAuthor === 0,
      detail:
        noAuthor === 0
          ? 'Every entry has an author or a corporate name.'
          : `${noAuthor} ${noAuthor === 1 ? 'entry has' : 'entries have'} no author, so ${noAuthor === 1 ? 'it' : 'they'} would be cited as "Anon."`,
      clause: '15.1.13, 15.2.8',
    },
  ];
}
