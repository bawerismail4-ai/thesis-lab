/**
 * Drafting the student's half of the supervision form from recorded work.
 *
 * WHAT THIS MAY WRITE
 *
 * Two boxes, both of them statements about the student's own notebook:
 *
 *   "What was discussed"            what was done since the last form
 *   "What the student should do"    what the notebook shows is next
 *
 * Both are offered as a draft and both are editable. The meeting is the
 * student's; the app only saves them re-reading six weeks of entries to
 * remember what happened.
 *
 * WHAT THIS MAY NOT WRITE, AND WHY
 *
 * Not "recommendations made". Not "what the supervisor should do". Not the
 * supervisor's comments. Those three boxes record what another person said in
 * a room, the form is signed by both of them underneath, and a plausible
 * sentence generated from a database is not a record of anything. An app that
 * filled them in would be fabricating minutes of a meeting, which is a
 * different thing from saving someone typing.
 *
 * So those boxes come back empty, with the previous form's wording offered
 * beside them to copy if the supervisor did say the same thing again.
 */

import { stagesIn, followBatches, type BatchFlow } from './flow';
import { chapterReadiness } from './readiness';
import { recordTitle, sortRecords } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';
import { listOf } from '../calc/replication';
import { parseFormDate, type FormValues } from '../calc/supervision';

export interface DraftedForm {
  discussed: string;
  studentTasks: string;
  /** What the draft was built from, so the student can check it. */
  basedOn: string[];
  /** True when there is nothing recorded in the window to draft from. */
  empty: boolean;
}

/** Work recorded in a window, grouped by section. */
interface Worked {
  section: SectionSchema;
  added: Rec[];
  changed: Rec[];
}

/**
 * Build the draft.
 *
 * `since` is normally the date of the last form: the window is the week of
 * work the meeting was about.
 */
export function draftForm(v: Vault, since: Date | undefined, now = new Date()): DraftedForm {
  const from = since ? since.getTime() : 0;
  const to = now.getTime() + DAY;
  const schemas = v.schemas();
  const worked: Worked[] = [];

  for (const section of schemas) {
    const recs = v.list(section.id);
    const added = recs.filter((r) => r.createdAt >= from && r.createdAt <= to);
    const changed = recs.filter(
      (r) => r.createdAt < from && r.updatedAt >= from && r.updatedAt <= to,
    );
    if (added.length || changed.length) worked.push({ section, added, changed });
  }

  const basedOn: string[] = [];
  const discussed = discussedFrom(worked, v, basedOn);
  const studentTasks = tasksFrom(v, basedOn);

  return {
    discussed,
    studentTasks,
    basedOn,
    empty: worked.length === 0,
  };
}

const DAY = 24 * 60 * 60 * 1000;

/** "What was discussed": the work itself, named. */
function discussedFrom(worked: Worked[], v: Vault, basedOn: string[]): string {
  if (!worked.length) return '';

  // Biggest first - a week with twelve gelation tests and one note about a
  // reference was a week about gelation.
  const ordered = [...worked].sort(
    (a, b) => b.added.length + b.changed.length - (a.added.length + a.changed.length),
  );

  const parts: string[] = [];
  for (const w of ordered.slice(0, 4)) {
    const n = w.added.length;
    const names = sortRecords(w.added, w.section)
      .slice(0, 4)
      .map((r) => recordTitle(r, w.section))
      .filter((t) => t && t !== 'Untitled');

    if (n > 0) {
      const what = `${n} ${n === 1 ? 'entry' : 'entries'} in ${w.section.name.toLowerCase()}`;
      parts.push(names.length ? `${what} (${listOf(names)})` : what);
      basedOn.push(`${n} new in ${w.section.name}`);
    } else if (w.changed.length) {
      parts.push(`${w.changed.length} updated in ${w.section.name.toLowerCase()}`);
      basedOn.push(`${w.changed.length} updated in ${w.section.name}`);
    }
  }

  const flows = batchNews(v);
  if (flows) {
    parts.push(flows.sentence);
    basedOn.push(flows.basis);
  }

  if (!parts.length) return '';
  return `Work recorded since the last meeting: ${listOf(parts)}.`;
}

/** Batches that passed or failed a gate: the thing a supervisor asks about. */
function batchNews(v: Vault): { sentence: string; basis: string } | undefined {
  let flows: BatchFlow[];
  try {
    const stages = stagesIn(v);
    if (!stages.length) return undefined;
    flows = followBatches(v).batches;
  } catch {
    return undefined;
  }
  if (!flows.length) return undefined;

  const failed = flows.filter((f) => f.stages.some((s) => s.state === 'failed'));
  const passed = flows.filter(
    (f) => !failed.includes(f) && f.stages.some((s) => s.state === 'passed'),
  );
  const bits: string[] = [];
  if (passed.length) {
    bits.push(
      `${listOf(passed.slice(0, 5).map((f) => f.label))} ${passed.length === 1 ? 'has' : 'have'} passed`,
    );
  }
  if (failed.length) {
    bits.push(
      `${listOf(failed.slice(0, 5).map((f) => f.label))} ${failed.length === 1 ? 'has' : 'have'} stopped at a criterion`,
    );
  }
  if (!bits.length) return undefined;
  return {
    sentence: `on the batch flow, ${listOf(bits)}`,
    basis: `${passed.length} batches passing, ${failed.length} stopped`,
  };
}

/** "What the student should do": what the notebook says is outstanding. */
function tasksFrom(v: Vault, basedOn: string[]): string {
  const lines: string[] = [];

  // A batch stopped at a gate is the most concrete thing there is to do next.
  try {
    if (stagesIn(v).length) {
      for (const f of followBatches(v).batches) {
        const stuck = f.stages.find((s) => s.state === 'failed');
        if (stuck) {
          lines.push(
            `${f.label} stopped at ${stuck.stage.name.toLowerCase()} and needs either a repeat or a decision to drop it`,
          );
        }
      }
    }
  } catch {
    /* no batch flow set up yet */
  }

  // Then the bench work a chapter is waiting on. Desk work is left out: a
  // supervision form is not a to-do list, and "write the draft" on every
  // form for two years is noise.
  try {
    for (const chapter of chapterReadiness(v)) {
      for (const b of chapter.blocks.filter((x) => x.weight === 'bench')) {
        if (lines.length < 6 && !lines.includes(b.what)) lines.push(b.what);
      }
    }
  } catch {
    /* readiness needs a writing section */
  }

  if (!lines.length) return '';
  basedOn.push(`${lines.length} outstanding ${lines.length === 1 ? 'item' : 'items'}`);
  return `The student should ${listOf(lines.slice(0, 5))}.`;
}

/**
 * The wording the supervisor used last time, offered beside the boxes the app
 * will not fill in.
 *
 * Offered, not inserted. If the supervisor said the same thing again, copying
 * it is honest; if they did not, an empty box is the only correct state and
 * a pre-filled one would quietly become a lie.
 */
export function previousWording(previous: FormValues | undefined): {
  recommendations: string;
  supervisorTasks: string;
} {
  return {
    recommendations: previous?.recommendations ?? '',
    supervisorTasks: previous?.supervisorTasks ?? '',
  };
}

/** The most recent form, by the meeting date written on it. */
export function latestForm(forms: FormValues[]): FormValues | undefined {
  let best: FormValues | undefined;
  let bestAt = -Infinity;
  for (const f of forms) {
    const d = parseFormDate(f.meetingDate);
    const at = d ? d.getTime() : -Infinity;
    if (at > bestAt) {
      bestAt = at;
      best = f;
    }
  }
  return best ?? forms[0];
}
