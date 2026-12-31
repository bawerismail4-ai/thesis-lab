// What a piece of thesis writing is, in this app.
//
// THE UNIT IS ONE EXPERIMENT, NOT ONE STAGE
//
// "Preformulation" is not a thing that gets finished on a Tuesday. The
// gellan ladder is. So the writing is divided the way the work is actually
// done: the gellan concentration ladder, gelation in simulated nasal fluid,
// the UV calibration curve, the combination matrix. Finish one and the
// paragraphs for that one appear - in Methods and in Results, under the
// headings the guideline gives them - while everything else waits.
//
// NOTHING HERE INVENTS ANYTHING
//
// A passage is built out of three things and no others: the numbers in the
// records, the procedure the student followed, and the answers the student
// gave to the writer's questions. Where a sentence needs something none of
// those hold, the sentence is not written: a question is asked instead and
// the gap is marked in the text. That is the whole discipline of this
// feature. A thesis paragraph that reads well and says something nobody
// measured is the worst thing this app could produce.

import type { Cited } from './harvard';
import type { Part } from './guideline';
import type { Vault } from '../core/vault';

/* --------------------------------------------------------------- questions */

export type GapKind = 'text' | 'number' | 'choice' | 'yesno';

/**
 * Something the writing needs that the records do not hold.
 *
 * A notebook rarely records the make of the viscometer or the shear rate a
 * reading was taken at, because the person at the bench knew. A thesis has
 * to state both. So the writer asks - once - and remembers the answer.
 */
export interface Gap {
  /**
   * Stable across rebuilds, so an answer given in March still applies in
   * June. Built from the unit and the thing being asked about, never from a
   * row number or a position in a list.
   */
  id: string;
  unitId: string;
  /** Asked in plain words, as a person would ask it. */
  question: string;
  /** Why the thesis needs it. This is what stops it feeling like a form. */
  why: string;
  kind: GapKind;
  choices?: string[];
  /** The unit of the answer, where it is a number: '°C', 's⁻¹'. */
  unit?: string;
  /** A short stand-in shown in the prose where the answer will go. */
  placeholder: string;
}

export type Answers = Record<string, string>;

/* ---------------------------------------------------------------- passages */

/**
 * A run of prose that belongs at one place in the thesis.
 *
 * `paragraphs` are finished sentences. `holes` name the gaps whose answers
 * are still missing from them, so the screen can show which paragraph is
 * waiting and on what.
 */
export interface Passage {
  unitId: string;
  /** Which chapter part this belongs in: methods, results, discussion. */
  part: Part;
  /** The heading this sits under, without its number. */
  heading: string;
  /**
   * Where it sorts within its chapter. The order of the work, so the thesis
   * reads in the order the student actually did things.
   */
  order: number;
  paragraphs: string[];
  /** Gap ids still unanswered inside these paragraphs. */
  holes: string[];
  /** Works cited in this passage, for the reference list. */
  cites: Cited[];
  /** Works this rests on that are not in the library yet. */
  uncited: string[];
  /** Tables and figures this passage refers to, by caption. */
  exhibits: Exhibit[];
}

export interface Exhibit {
  kind: 'table' | 'figure';
  /** 'Table 4.1', filled in when the passage is placed. */
  label: string;
  caption: string;
  /** Column headings, then rows, for a table. */
  columns?: string[];
  rows?: string[][];
  /** For a figure: the record and field the picture lives in. */
  from?: { recId: string; fieldId: string };
}

/* ------------------------------------------------------------------- state */

export type UnitState =
  | 'not-started' // nothing recorded yet
  | 'in-progress' // some of it recorded, not enough to write
  | 'ready' // enough recorded: the passages below are the draft
  | 'waiting' // written, but questions are unanswered
  | 'written' // written and complete
  | 'stale'; // written, then the records changed underneath it

export interface Readiness {
  state: UnitState;
  /** How much of what this unit needs is present. */
  done: number;
  total: number;
  /** One line saying what it is waiting for, in the student's language. */
  why: string;
  /**
   * A fingerprint of the entries this was judged from. Stored when a passage
   * is accepted, and compared afterwards, which is how the desk knows that
   * writing has gone out of date rather than letting it quietly rot.
   */
  fingerprint?: string;
}

/* ------------------------------------------------------------------- units */

export interface WriteContext {
  v: Vault;
  library: Cited[];
  answers: Answers;
}

/**
 * One piece of work that becomes one or two pieces of thesis.
 *
 * A unit does not have to be hand-written: most are produced from a section
 * and its procedure by the generic writer, so a section the student invents
 * next month gets written too.
 */
export interface WritingUnit {
  id: string;
  /** What the student calls it: "Gellan concentration ladder". */
  name: string;
  /** The sections whose records feed it. */
  sources: string[];
  /** Roughly where in the work this falls, which sets the order in the chapter. */
  order: number;
  ready(ctx: WriteContext): Readiness;
  write(ctx: WriteContext): Passage[];
  gaps(ctx: WriteContext): Gap[];
}

/** Everything the desk needs, built in one pass. */
export interface Draft {
  units: { unit: WritingUnit; readiness: Readiness; passages: Passage[]; gaps: Gap[] }[];
  /** Every passage, in guideline order, with its number filled in. */
  placed: PlacedPassage[];
  /** Only the works actually cited, in reference-list order. */
  references: Cited[];
  /** Works relied on that are not in the library. */
  missingReferences: string[];
  /** Every unanswered question, across all units. */
  open: Gap[];
}

export interface PlacedPassage extends Passage {
  /** '3.4.2' */
  number: string;
  chapter: number;
  chapterTitle: string;
}
