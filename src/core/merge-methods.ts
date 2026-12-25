/**
 * The last real duplicate in the app: two sections for writing down a method.
 *
 * "Methods & protocols" is one of the sections the app started with. Later,
 * "Experimental steps" was built with a proper step model: numbered steps
 * that can be ticked off at the bench, result boxes that feed a section, a
 * main reference and the references the method is based on, acceptance
 * criteria, calculations, safety and troubleshooting.
 *
 * Every one of the ten fields of Methods & protocols has a counterpart in
 * Experimental steps, and the two sat one line apart under the same heading.
 * Nothing is gained by keeping both.
 *
 * WHAT THIS DOES AND DOES NOT DO
 *
 * A section lives in the notebook, so removing it from the template reaches
 * new notebooks only. For a notebook that already exists this file offers a
 * move, and the move is careful:
 *
 *  - Nothing is thrown away. The steps of the old section are a paragraph of
 *    text, not real steps, and there is no honest way to turn a paragraph
 *    into numbered steps with result boxes. So the text is carried across
 *    into a field that holds text, clearly labelled as what it is, and the
 *    person rewrites it as real steps when they want to.
 *  - Every move happens in one write, so the change log records it as one
 *    thing and a single undo puts it all back.
 *  - Links are repointed. Other sections link to "the method used"; those
 *    links are by section, not by record, so they are repointed in the
 *    template rather than rewritten in the notebook.
 */

import { newId } from './id';
import type { Rec, SectionSchema } from './types';
import { schemaRecId, type Op, type Vault } from './vault';

export const OLD_SECTION = 'methods';
export const NEW_SECTION = 'procedures';

/**
 * Which field of Experimental steps each field of Methods & protocols goes
 * into. Only `steps` is awkward, and it is handled separately.
 */
export const FIELD_MAP: Record<string, string> = {
  name: 'name',
  version: 'version',
  date: 'date',
  status: 'status',
  purpose: 'objective',
  materials: 'materials',
  equipment: 'equipment',
  changes: 'notes',
  files: 'files',
};

export interface MergePlan {
  /** Records that would move. */
  records: Rec[];
  /** True when there is anything at all to do. */
  possible: boolean;
  /** Why not, when there is not. */
  why?: string;
}

export function planMerge(v: Vault): MergePlan {
  const from = v.schema(OLD_SECTION);
  const to = v.schema(NEW_SECTION);
  if (!from) return { records: [], possible: false, why: 'This notebook has no Methods & protocols section.' };
  if (!to) {
    return {
      records: [],
      possible: false,
      why: 'Add "Experimental steps" to the notebook first: it is the section these methods move into.',
    };
  }
  return { records: v.list(OLD_SECTION), possible: true };
}

/** One old record, as a record of the new section. */
export function converted(rec: Rec, from: SectionSchema): Rec {
  const data: Rec['data'] = {};
  for (const f of from.fields) {
    const value = rec.data[f.id];
    if (value === undefined || value === null || value === '') continue;
    const target = FIELD_MAP[f.id];
    if (target) data[target] = value as never;
  }

  // The old steps are a paragraph. Turning a paragraph into numbered steps
  // with result boxes would mean guessing where one step ends and the next
  // begins, and a guess in a method is worse than plain text. So it is kept
  // as text, labelled, and left for the person to rewrite properly.
  const oldSteps = rec.data.steps;
  if (typeof oldSteps === 'string' && oldSteps.trim()) {
    const note =
      'Steps as they were written in the old Methods & protocols section. '
      + 'Rewrite them as numbered steps above when you have a moment; nothing is lost in the '
      + 'meantime.\n\n' + oldSteps.trim();
    data.scope = typeof data.scope === 'string' && data.scope ? `${data.scope}\n\n${note}` : note;
  }

  return {
    id: newId(),
    col: NEW_SECTION,
    createdAt: rec.createdAt,
    updatedAt: Date.now(),
    data,
  };
}

/**
 * Move every method across and remove the old section, in one write.
 *
 * Returns how many records moved. The old records are deleted only once
 * their replacements are in the same operation, so there is no moment at
 * which the work exists nowhere.
 */
export async function mergeMethods(v: Vault): Promise<number> {
  const plan = planMerge(v);
  if (!plan.possible) return 0;
  const from = v.schema(OLD_SECTION)!;
  const ops: Op[] = [];
  for (const rec of plan.records) {
    ops.push({ put: converted(rec, from) });
    ops.push({ del: rec.id });
  }
  ops.push({ del: schemaRecId(OLD_SECTION) });
  await v.apply(
    ops,
    `${plan.records.length} method${plan.records.length === 1 ? '' : 's'} moved into Experimental steps`,
  );
  return plan.records.length;
}
