/**
 * THE GAPS WALL: the join between what is missing and what you will do.
 *
 * Chapter One makes three claims and a thesis stands on all of them:
 *
 *   1. here is what has been done        (prior art)
 *   2. here is what has not              (gaps)
 *   3. therefore here is what I will do  (objectives)
 *
 * Written as prose, the join between them cannot be checked by anyone,
 * including the author. This file does the join as data, and then asks the
 * three questions nobody asks of their own introduction:
 *
 *   - is there a gap you identified and then never answered?
 *   - is there an objective with no gap behind it?
 *   - is there an objective whose evidence sections are still empty?
 *
 * Each is reported as a question, never as an error. All three have perfectly
 * good answers — a gap can be noted as out of scope, an objective can be
 * methodological, a section can be work not yet done. The app's job is to put
 * the question in front of the person while there is still time to answer it,
 * not to decide.
 *
 * NOTHING HERE IS STORED
 *
 * Every number on this screen is worked out from the records each time it is
 * drawn. There is no cached verdict to go stale, and no field anywhere to
 * type one into: change a gap, an objective or a section and the wall changes
 * with it, on screen and in the report.
 */

import { isEmpty } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export const PRIOR_ID = 'lit-prior';
export const GAPS_ID = 'lit-gaps';
export const OBJECTIVES_ID = 'lit-objectives';

/** One of the sections an objective says will answer it. */
export interface Evidence {
  /** What the person typed: a section id, or a section name. */
  typed: string;
  /** The section it resolved to, if it resolved to one. */
  section: SectionSchema | null;
  /** How many records that section holds. */
  entries: number;
}

/** A gap, with everything the wall knows about it. */
export interface GapRow {
  rec: Rec;
  number: number | null;
  heading: string;
  statement: string;
  kind: string;
  confidence: string;
  checked: boolean;
  /** The studies that point at this gap. */
  studies: Rec[];
  /** The objectives that close it. */
  objectives: Rec[];
}

/** An objective, with the gap behind it and the evidence in front of it. */
export interface ObjectiveRow {
  rec: Rec;
  number: number | null;
  text: string;
  status: string;
  measure: string;
  chapter: string;
  /** The gap it answers, if it names one that still exists. */
  gap: Rec | null;
  /** The sections it says will answer it. */
  evidence: Evidence[];
}

/** A question the wall raises. Never an error: each has a good answer. */
export interface Question {
  /** Which way round the problem is, for grouping and for the report. */
  kind: 'gap-unanswered' | 'objective-unjustified' | 'objective-unevidenced' | 'gap-unsupported' | 'objective-unnumbered';
  /** The sentence shown. */
  what: string;
  /** Why it is worth answering, in plain words. */
  why: string;
  /** Where to go to settle it: the hash route, without the leading #/. */
  goTo: string[];
  goLabel: string;
}

/**
 * Does this record hold anything at all?
 *
 * A section can be full of records that were opened and never filled in, and
 * counting those as evidence would let an objective look answered when it is
 * not. Only the schema's own fields are looked at, so a stray key left behind
 * by a field that has since been removed cannot make an empty record count.
 */
function hasAnything(rec: Rec, schema: SectionSchema): boolean {
  return schema.fields.some((f) => !isEmpty(rec.data[f.id]));
}

function num(rec: Rec, id: string): number | null {
  const v = rec.data[id];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function str(rec: Rec, id: string): string {
  const v = rec.data[id];
  return typeof v === 'string' ? v.trim() : '';
}

function byNumber<T extends { number: number | null }>(a: T, b: T): number {
  if (a.number === null && b.number === null) return 0;
  if (a.number === null) return 1;
  if (b.number === null) return -1;
  return a.number - b.number;
}

/** How a gap is referred to in a sentence: by its number if it has one. */
export function gapLabel(row: { number: number | null; heading: string }): string {
  return row.number === null ? row.heading : `Gap ${row.number} — ${row.heading}`;
}

/** How an objective is referred to. */
export function objectiveLabel(row: { number: number | null; text: string }): string {
  return row.number === null ? row.text : `Objective ${row.number} — ${row.text}`;
}

/**
 * Resolve what an objective typed into "the sections that will answer it".
 *
 * A person types section ids at one moment and section names at another, and
 * both are reasonable things to have typed, so both are accepted. Matching is
 * case-insensitive and ignores surrounding space, because "Pre-SNF " and
 * "pre-snf" are the same intention.
 */
export function resolveEvidence(v: Vault, typed: string[]): Evidence[] {
  const schemas = v.schemas();
  return typed
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const key = t.toLowerCase();
      const section =
        schemas.find((s) => s.id.toLowerCase() === key) ??
        schemas.find((s) => s.name.trim().toLowerCase() === key) ??
        null;
      return {
        typed: t,
        section,
        entries: section ? v.list(section.id).filter((r) => hasAnything(r, section)).length : 0,
      };
    });
}

/** Every gap, in number order, joined to its studies and its objectives. */
export function gapRows(v: Vault): GapRow[] {
  const gaps = v.list(GAPS_ID);
  const studies = v.list(PRIOR_ID);
  const objectives = v.list(OBJECTIVES_ID);
  return gaps
    .map((rec) => ({
      rec,
      number: num(rec, 'number'),
      heading: str(rec, 'gap') || '(unnamed gap)',
      statement: str(rec, 'statement'),
      kind: str(rec, 'kind'),
      confidence: str(rec, 'confidence'),
      checked: rec.data.checked === true,
      studies: studies.filter((s) => str(s, 'gap') === rec.id),
      objectives: objectives.filter((o) => str(o, 'answers') === rec.id),
    }))
    .sort(byNumber);
}

/** Every objective, in number order, with its gap and its evidence. */
export function objectiveRows(v: Vault): ObjectiveRow[] {
  const gaps = v.list(GAPS_ID);
  return v
    .list(OBJECTIVES_ID)
    .map((rec) => {
      const raw = rec.data.sections;
      const typed = Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? raw.split(/[,;]/) : [];
      return {
        rec,
        number: num(rec, 'number'),
        text: str(rec, 'objective') || '(unnamed objective)',
        status: str(rec, 'status'),
        measure: str(rec, 'measure'),
        chapter: str(rec, 'chapter'),
        gap: gaps.find((g) => g.id === str(rec, 'answers')) ?? null,
        evidence: resolveEvidence(v, typed),
      };
    })
    .sort(byNumber);
}

/**
 * The questions the wall raises, worst first.
 *
 * "Worst" means: how much of the argument falls over if it is left. A gap
 * nobody answers breaks the chain outright; an objective with no numbers
 * behind it yet is simply work still to do.
 */
export function questions(v: Vault): Question[] {
  const out: Question[] = [];
  const gaps = gapRows(v);
  const objectives = objectiveRows(v);

  for (const g of gaps) {
    if (g.objectives.length === 0) {
      out.push({
        kind: 'gap-unanswered',
        what: `${gapLabel(g)} has no objective answering it.`,
        why:
          'You have said the literature leaves this open and then not said what you will do about it. Either set an objective that closes it, or say in the chapter that it is out of scope and why — an examiner who reads the gap will look for one or the other.',
        goTo: ['s', OBJECTIVES_ID],
        goLabel: 'Set an objective',
      });
    }
    if (g.studies.length === 0) {
      out.push({
        kind: 'gap-unsupported',
        what: `${gapLabel(g)} has no study behind it.`,
        why:
          'A gap is a claim about the literature, and a claim about the literature needs the literature. Open the studies that show it and point them at this gap, or record where you searched and found nothing.',
        goTo: ['s', PRIOR_ID],
        goLabel: 'Point a study at it',
      });
    }
  }

  for (const o of objectives) {
    if (!o.gap) {
      out.push({
        kind: 'objective-unjustified',
        what: `${objectiveLabel(o)} does not name a gap.`,
        why:
          'This is the question an examiner asks first: why this objective? If it closes a gap, name it. If it is there for another reason — a method you must establish before anything else works — that is a perfectly good answer, but it has to be written down somewhere.',
        goTo: ['s', OBJECTIVES_ID],
        goLabel: 'Name the gap',
      });
    }
    if (o.number === null) {
      out.push({
        kind: 'objective-unnumbered',
        what: `${objectiveLabel(o)} has no number.`,
        why: 'Chapter One lists the objectives in order and every later chapter refers back by number. Without one it cannot be referred to.',
        goTo: ['s', OBJECTIVES_ID],
        goLabel: 'Number it',
      });
    }
    const missing = o.evidence.filter((e) => !e.section);
    if (missing.length) {
      out.push({
        kind: 'objective-unevidenced',
        what: `${objectiveLabel(o)} names ${missing.length === 1 ? 'a section' : 'sections'} that ${missing.length === 1 ? 'does' : 'do'} not exist: ${missing.map((m) => `“${m.typed}”`).join(', ')}.`,
        why: 'Probably a typo or a section that has since been renamed. Until it resolves, the app cannot tell you whether the objective has any data behind it.',
        goTo: ['s', OBJECTIVES_ID],
        goLabel: 'Fix the section name',
      });
    } else if (o.evidence.length === 0) {
      out.push({
        kind: 'objective-unevidenced',
        what: `${objectiveLabel(o)} names no section that will answer it.`,
        why:
          'An objective that no part of the notebook feeds is a promise with nothing behind it. Name the sections now, while you still have the choice of adding one.',
        goTo: ['s', OBJECTIVES_ID],
        goLabel: 'Name the sections',
      });
    } else if (o.evidence.every((e) => e.entries === 0) && o.status !== 'Abandoned, with a reason') {
      out.push({
        kind: 'objective-unevidenced',
        what: `${objectiveLabel(o)} has sections named but none of them hold anything yet.`,
        why: 'Not a problem — it is work still to do. It is here so that the list of what is left is honest.',
        goTo: ['s', o.evidence[0].section!.id],
        goLabel: `Open ${o.evidence[0].section!.name}`,
      });
    }
  }

  const order: Question['kind'][] = [
    'gap-unanswered',
    'objective-unjustified',
    'gap-unsupported',
    'objective-unnumbered',
    'objective-unevidenced',
  ];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/** One line for the dashboard and the top of the wall. */
export function summary(v: Vault): string {
  const g = gapRows(v);
  const o = objectiveRows(v);
  if (!g.length && !o.length) return 'No gaps or objectives recorded yet.';
  const unanswered = g.filter((x) => x.objectives.length === 0).length;
  const unjustified = o.filter((x) => !x.gap).length;
  const parts = [`${g.length} ${g.length === 1 ? 'gap' : 'gaps'}`, `${o.length} ${o.length === 1 ? 'objective' : 'objectives'}`];
  if (unanswered) parts.push(`${unanswered} unanswered`);
  if (unjustified) parts.push(`${unjustified} with no gap behind ${unjustified === 1 ? 'it' : 'them'}`);
  return parts.join(' · ');
}

/** The wall as rows of text, for the PDF. */
export function wallRows(v: Vault): string[][] {
  return gapRows(v).map((g) => [
    g.number === null ? '—' : String(g.number),
    g.heading,
    g.studies.length ? `${g.studies.length}` : 'none',
    g.objectives.length
      ? g.objectives
          .map((o) => {
            const n = num(o, 'number');
            return n === null ? str(o, 'objective') : `Objective ${n}`;
          })
          .join(', ')
      : 'NOT ANSWERED',
  ]);
}
