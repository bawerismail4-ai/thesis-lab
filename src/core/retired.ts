/**
 * Sections this app used to have, and what took their place.
 *
 * WHY THIS FILE HAS TO EXIST
 *
 * The app writes its default sections once, at first setup, and never again.
 * That is deliberate: it means an update can never reach in and rewrite work
 * already done. But it has a consequence nobody sees until a notebook is a
 * few months old. When a section is replaced by a better one, the new one
 * never arrives in an existing notebook, and - worse - the OLD one never
 * leaves. A notebook built up over a project therefore accumulates sections
 * that the app itself no longer ships, sitting in the menu beside the
 * sections that replaced them, looking exactly like duplicates.
 *
 * They ARE duplicates, from where the student is standing. "Gelation time"
 * and "Gelation temperature" were folded into "Ion-triggered gelation", and
 * the student asked for them to go. They went from the templates that day.
 * They are still in the notebook, because nothing in the app had any way of
 * saying so.
 *
 * This file is that way. Each entry names a section the app has retired,
 * what replaced it, and why - in words a person can check against their own
 * memory of the project, because a tool that quietly removes sections from a
 * thesis notebook would have to be trusted far more than this one deserves.
 *
 * NOTHING HERE DELETES ANYTHING ON ITS OWN. The screen built on it shows
 * what it found, how many records each one holds, and lets the person
 * decide. A section with records in it is never offered for removal at all:
 * it is shown with a note of where the work now belongs, and the person
 * moves it themselves. Losing a student's measurements to tidy a menu would
 * be the worst thing this app could do.
 */

import type { SectionSchema } from './types';
import { schemaRecId, type Vault } from './vault';

export interface RetiredSection {
  /** The id as it is in an older notebook. */
  id: string;
  /** What it was called, so it can be recognised in the menu. */
  name: string;
  /** The id of the section that does this job now, if one does. */
  replacedBy?: string;
  /** What replaced it, in words. */
  nowDoneBy: string;
  /** Why it went. */
  why: string;
}

export const RETIRED: RetiredSection[] = [
  {
    id: 'eval-gel-time',
    name: 'Gelation time',
    replacedBy: 'eval-sol-gel',
    nowDoneBy: 'Ion-triggered gelation',
    why:
      'You asked for this one to go. Gelation time on its own hides the thing that matters: a gel that forms in ten seconds and collapses after twenty minutes is worse for the patient than one that forms slowly and holds. Ion-triggered gelation records the time AND the grade at each time point, so the collapse shows up.',
  },
  {
    id: 'eval-gel-temp',
    name: 'Gelation temperature',
    replacedBy: 'eval-sol-gel',
    nowDoneBy: 'Ion-triggered gelation',
    why:
      'You asked for this one to go as well. Gellan gels because of the ions in nasal fluid, not because of temperature. A gelation temperature is the right measurement for a poloxamer gel, which this project no longer uses.',
  },
  {
    id: 'eval-gellan',
    name: 'Gellan solutions',
    replacedBy: 'pre-gellan',
    nowDoneBy: '“Gellan solutions: the ladder”, in Preformulation',
    why:
      'The polymer on its own is preformulation work: it decides which concentrations are worth putting a drug into. It was being recorded in the evaluation chapter, where it looked like a result rather than a screen. The preformulation section covers the whole ladder from 0.1 to 1.0 %, and what nasal fluid does to each rung is recorded in “Gelation in simulated nasal fluid” next to it.',
  },
  {
    id: 'eval-safety',
    name: 'Nasal mucosal safety',
    replacedBy: 'pre-irritation',
    nowDoneBy: 'Irritation screening, in Preformulation',
    why:
      'You asked for the mucosal safety work to be merged. Two sections were asking for the same observations on the same tissue; they are one now.',
  },
  {
    id: 'methods',
    name: 'Methods & protocols',
    replacedBy: 'procedures',
    nowDoneBy: 'Experimental steps',
    why:
      'Every one of its ten fields had a counterpart in Experimental steps, which adds numbered steps you can tick off at the bench, result boxes, the reference the method came from, acceptance criteria, safety and troubleshooting.',
  },
  {
    id: 'pre-solubility',
    name: 'Solubility',
    replacedBy: 'pre-drug',
    nowDoneBy: 'Sumatriptan concentration',
    why:
      'Solubility, the dose arithmetic and the three-day hold were three sections asking about one decision: what concentration the formulation can carry. They are one section now, in that order.',
  },
  {
    id: 'preformulation',
    name: 'Spot measurements',
    replacedBy: 'pre-ph',
    nowDoneBy: 'the sixteen stages of the Preformulation chapter',
    why:
      'This was the app\u2019s very first section, from when the whole of preformulation was one free-form box, and it was later renamed rather than removed. Its list of studies has since been overtaken: appearance, melting point, FTIR and DSC are asked for on the material\u2019s own record in Materials as received; solubility belongs to Sumatriptan concentration; \u03bbmax and the calibration curve belong to the UV chapter. Each of those stages asks the questions that study actually needs, instead of one box labelled Measurements. The last thing it still held on its own, the partition coefficient, is now in \u201cpH profile: solubility and stability\u201d \u2014 which is where it belongs, because for an ionisable drug the partition is a pH question. Keeping both meant half your DSC traces could end up in one place and half in the other, with no way to tell which set was complete.',
  },
  {
    id: 'pre-hydration',
    name: 'Gellan hydration trials',
    replacedBy: 'pre-gellan',
    nowDoneBy: 'Gellan solutions: the ladder',
    why: 'This really was the same section twice. How a rung was hydrated - the water, the temperature, the hold, the fisheyes - is recorded on the rung itself, where the concentration it produced is also written down. Two sections meant typing one rung twice and getting two slightly different answers.',
  },
  {
    id: 'pre-gelation',
    name: 'Gelation screening',
    replacedBy: 'pre-snf',
    nowDoneBy: 'Gelation in simulated nasal fluid',
    why:
      'The same test, in a section that can hold all of it: the grid runs out to an hour in one table, and the sample is chosen on each record, so the same section takes a rung of the gellan ladder, a combination matrix or a design batch. The old section could only ever be about gellan.',
  },
  {
    id: 'pre-spray',
    name: 'Spray feasibility',
    replacedBy: 'pre-spray-perf',
    nowDoneBy: 'Spray performance',
    why:
      'Replaced by a fuller section that follows the FDA nasal spray guidance all the way through - priming and repriming, shot weight at the start and near the end of the bottle, spray pattern, ovality, coverage, plume, droplet size and tail-off to exhaustion - and that lets you choose the sample, so it runs on a gellan rung, on a combination matrix or on a design batch.',
  },
  {
    id: 'poloxamer-gel',
    name: 'Poloxamer gel',
    nowDoneBy: 'nothing - the project dropped poloxamer',
    why:
      'You told me poloxamer was not part of this thesis. Everything built around it went that day. If this section is still in your notebook it is from before then.',
  },
  {
    id: 'combined-gel',
    name: 'Combined gel',
    nowDoneBy: 'Formulation batches',
    why: 'A batch is a batch. The formulation batches section records what went into each one.',
  },
  {
    id: 'gelation-temp',
    name: 'Gelation temperature',
    replacedBy: 'eval-sol-gel',
    nowDoneBy: 'Ion-triggered gelation',
    why: 'An earlier copy of the gelation temperature section, from before the evaluation chapter was built.',
  },
];

const BY_ID = new Map(RETIRED.map((r) => [r.id, r]));

export interface Leftover extends RetiredSection {
  /** The section as it stands in this notebook. */
  schema: SectionSchema;
  /** How many records are in it. Zero means nothing is lost by removing it. */
  count: number;
  /** Is the section that replaced it actually in this notebook? */
  replacementPresent: boolean;
}

/**
 * The retired sections this notebook still has.
 *
 * A notebook created today has none of them, so the screen that uses this
 * shows nothing at all and no student ever has to think about it.
 */
export function leftovers(v: Vault): Leftover[] {
  const have = new Set(v.schemas().map((s) => s.id));
  return v
    .schemas()
    .filter((s) => BY_ID.has(s.id))
    .map((schema) => {
      const r = BY_ID.get(schema.id)!;
      return {
        ...r,
        schema,
        count: v.list(schema.id).length,
        replacementPresent: !!r.replacedBy && have.has(r.replacedBy),
      };
    });
}

/** The ones that can be removed with nothing at stake: they are empty. */
export const removable = (all: Leftover[]): Leftover[] => all.filter((l) => l.count === 0);

/** The ones holding work, which this app will not touch. */
export const holdingWork = (all: Leftover[]): Leftover[] => all.filter((l) => l.count > 0);

/**
 * Remove the empty ones, in a single write so one undo brings them back.
 *
 * It re-reads the count for each section at the moment of removal rather
 * than trusting the list it was handed, because the list may have been built
 * before something was typed into one of them.
 */
export async function removeEmpty(v: Vault, ids: string[]): Promise<number> {
  const safe = ids.filter((id) => BY_ID.has(id) && v.schema(id) && v.list(id).length === 0);
  if (!safe.length) return 0;
  await v.apply(
    safe.map((id) => ({ del: schemaRecId(id) })),
    `${safe.length} replaced section${safe.length === 1 ? '' : 's'} removed`,
  );
  return safe.length;
}
