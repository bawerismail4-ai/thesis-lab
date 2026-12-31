/**
 * Bringing a set of finished records in from a file.
 *
 * WHY THIS EXISTS
 *
 * Work gets done on paper and in word processors long before it gets into
 * this app, and some of it was done before the app had anywhere to put it.
 * A screening campaign written up as a stack of laboratory reports is a real
 * example: the numbers are all there, they are correct, and typing two
 * hundred of them back in by hand is how transcription errors get made.
 *
 * The spreadsheet importer already handles one section at a time with
 * columns that have to be mapped. That is the right tool for a file an
 * instrument wrote. It is the wrong tool for a whole campaign spanning
 * several sections, where some values are grids rather than columns.
 *
 * So: a file that says which section each entry belongs to and gives its
 * fields by name. It is the same shape the app's own open-data export
 * writes, so an export from one notebook can be read into another.
 *
 * WHAT IT REFUSES TO DO
 *
 * It does not guess. A section the notebook does not have is reported and
 * skipped, not created. A field the section does not have is reported and
 * skipped, not invented. Nothing is written until the whole file has been
 * read and the person has seen what it would add, because a half-applied
 * import is worse than none.
 *
 * It only ever adds. It never updates or deletes an entry that is already
 * there, so running the same file twice gives duplicates rather than silent
 * overwriting - which is visible, and undoable, where a lost measurement is
 * neither.
 */

import { newId } from './id';
import type { FieldValue, Rec, SectionSchema } from './types';

/** What the file calls itself. Anything else is not one of these. */
export const RECORD_FILE_FORMAT = 'thesis-lab-records';

/**
 * A value that points at another entry in the same file.
 *
 * A link field holds the id of a record, and an id does not exist until the
 * record does. So a file describing a gellan rung AND the gelation test run
 * on it cannot write the second's link by hand. Instead an entry names
 * itself with `ref`, and another entry points at that name. The ids are
 * minted when the file is planned, and the pointers are filled in then.
 */
export interface LocalRef {
  $ref: string;
}

/** One entry to be added to one section. */
export interface FileEntry {
  /** A name other entries in this file can point at. Never stored. */
  ref?: string;
  /** What to call it. Falls back to the section's own title field. */
  title?: string;
  /** Field id to value, exactly as the section defines them. */
  fields: Record<string, FieldValue | LocalRef>;
}

/** Everything meant for one section. */
export interface FileSection {
  id: string;
  entries: FileEntry[];
}

/** A whole file. */
export interface RecordFile {
  format: string;
  version: number;
  /** Where this came from, in the person's own words. Kept, not acted on. */
  note?: string;
  sections: FileSection[];
}

/** One entry, checked against the section it says it belongs to. */
export interface PlannedEntry {
  /** The id this entry will be written under. Fixed at planning time so
   * that other entries can point at it. */
  id: string;
  title: string;
  /** The fields that will actually be written. */
  data: Record<string, FieldValue>;
  /** Field ids in the file that this section has no home for. */
  unknownFields: string[];
  /** Names this entry pointed at that no entry in the file declares. */
  unresolvedRefs: string[];
}

/** What would happen to one section. */
export interface PlannedSection {
  id: string;
  /** The section's name, when the notebook has it. */
  name: string;
  /** False when the notebook has no such section: nothing will be written. */
  known: boolean;
  entries: PlannedEntry[];
  /** How many entries that section already holds, so nothing looks like a merge. */
  existing: number;
}

/** The whole plan, before anything is written. */
export interface RecordPlan {
  sections: PlannedSection[];
  /** Entries that will be added if this is applied. */
  adding: number;
  /** Sections named in the file that the notebook does not have. */
  missingSections: string[];
  /** Every "section.field" the file carries that has no home. */
  droppedFields: string[];
  /** Pointers in the file that lead nowhere. */
  unresolvedRefs: string[];
  note: string;
}

/** Why a file could not be read at all. */
export class RecordFileError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Turn the bytes of a file into a RecordFile, or say plainly what is wrong
 * with it. Everything here is a sentence a person can act on, because the
 * person reading it did not write the file and cannot read a stack trace.
 */
export function readRecordFile(text: string): RecordFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RecordFileError('That file is not readable as data. It should be a .json file, and it looks like it was damaged or is something else entirely.');
  }
  if (!isObj(raw)) throw new RecordFileError('That file does not hold a set of records.');
  if (raw.format !== RECORD_FILE_FORMAT) {
    throw new RecordFileError(`That file says it is "${String(raw.format ?? 'nothing in particular')}". This screen reads files of type "${RECORD_FILE_FORMAT}".`);
  }
  const version = typeof raw.version === 'number' ? raw.version : 0;
  if (version !== 1) {
    throw new RecordFileError(`That file is version ${version}. This version of the app reads version 1.`);
  }
  if (!Array.isArray(raw.sections)) throw new RecordFileError('That file has no sections in it.');

  const sections: FileSection[] = [];
  for (const s of raw.sections) {
    if (!isObj(s) || typeof s.id !== 'string') {
      throw new RecordFileError('One of the sections in that file has no name, so there is no way to tell where its entries belong.');
    }
    if (!Array.isArray(s.entries)) {
      throw new RecordFileError(`The section "${s.id}" in that file has no entries.`);
    }
    const entries: FileEntry[] = [];
    for (const e of s.entries) {
      if (!isObj(e) || !isObj(e.fields)) {
        throw new RecordFileError(`An entry in "${s.id}" has no fields.`);
      }
      entries.push({
        ref: typeof e.ref === 'string' ? e.ref : undefined,
        title: typeof e.title === 'string' ? e.title : undefined,
        fields: e.fields as Record<string, FieldValue | LocalRef>,
      });
    }
    sections.push({ id: s.id, entries });
  }
  return {
    format: RECORD_FILE_FORMAT,
    version: 1,
    note: typeof raw.note === 'string' ? raw.note : undefined,
    sections,
  };
}

/**
 * Work out exactly what the file would add, against the notebook as it is
 * now. Nothing is written. The person reads this and decides.
 */
export function planRecordFile(
  file: RecordFile,
  schemas: SectionSchema[],
  existing: (sectionId: string) => Rec[],
): RecordPlan {
  const by = new Map(schemas.map((s) => [s.id, s]));

  // First pass: every entry gets the id it will be written under, so that a
  // pointer from one entry to another can be filled in before anything is
  // written. Entries in sections this notebook does not have get no id,
  // because they are not going to exist.
  const ids = new Map<string, string>();
  for (const fs of file.sections) {
    if (!by.has(fs.id)) continue;
    for (const e of fs.entries) {
      if (e.ref && !ids.has(e.ref)) ids.set(e.ref, newId());
    }
  }

  const isRef = (v: unknown): v is LocalRef =>
    typeof v === 'object' && v !== null && typeof (v as LocalRef).$ref === 'string';

  const sections: PlannedSection[] = [];
  const missingSections: string[] = [];
  const droppedFields: string[] = [];
  const allUnresolved: string[] = [];
  let adding = 0;

  for (const fs of file.sections) {
    const schema = by.get(fs.id);
    if (!schema) {
      missingSections.push(fs.id);
      sections.push({ id: fs.id, name: fs.id, known: false, entries: [], existing: 0 });
      continue;
    }
    const known = new Set(schema.fields.map((f) => f.id));
    const entries: PlannedEntry[] = [];
    for (const e of fs.entries) {
      const data: Record<string, FieldValue> = {};
      const unknownFields: string[] = [];
      const unresolvedRefs: string[] = [];
      for (const [k, v] of Object.entries(e.fields)) {
        if (!known.has(k)) {
          unknownFields.push(k);
          const where = `${schema.name}.${k}`;
          if (!droppedFields.includes(where)) droppedFields.push(where);
          continue;
        }
        if (isRef(v)) {
          const target = ids.get(v.$ref);
          if (target) data[k] = target;
          else {
            // A pointer with nothing at the other end. The field is left
            // empty rather than filled with a name that is not an id, which
            // would read on screen as a deleted record.
            unresolvedRefs.push(v.$ref);
            if (!allUnresolved.includes(v.$ref)) allUnresolved.push(v.$ref);
          }
          continue;
        }
        data[k] = v;
      }
      const titleValue = data[schema.titleField];
      const title = e.title ?? (typeof titleValue === 'string' ? titleValue : '') ?? '';
      entries.push({
        id: (e.ref && ids.get(e.ref)) || newId(),
        title: title || 'Untitled',
        data,
        unknownFields,
        unresolvedRefs,
      });
      adding += 1;
    }
    sections.push({
      id: fs.id,
      name: schema.name,
      known: true,
      entries,
      existing: existing(fs.id).length,
    });
  }
  return {
    sections,
    adding,
    missingSections,
    droppedFields,
    unresolvedRefs: allUnresolved,
    note: file.note ?? '',
  };
}

/**
 * One line, in words, for what the plan would do. The screen shows this
 * above the detail so there is no way to apply a file without having been
 * told how much it carries.
 */
export function planSummary(plan: RecordPlan): string {
  if (plan.adding === 0) return 'There is nothing in that file to add.';
  const live = plan.sections.filter((s) => s.known && s.entries.length > 0);
  const entries = plan.adding === 1 ? '1 entry' : `${plan.adding} entries`;
  const where = live.length === 1 ? live[0].name : `${live.length} sections`;
  let out = `${entries} would be added to ${where}. Nothing already in the notebook is changed or removed.`;
  if (plan.missingSections.length > 0) {
    out += ` ${plan.missingSections.length} section${plan.missingSections.length === 1 ? '' : 's'} in the file ${plan.missingSections.length === 1 ? 'is' : 'are'} not in this notebook and will be skipped.`;
  }
  if (plan.unresolvedRefs.length > 0) {
    out += ` ${plan.unresolvedRefs.length} link${plan.unresolvedRefs.length === 1 ? '' : 's'} in the file point${plan.unresolvedRefs.length === 1 ? 's' : ''} at an entry the file does not contain, and will be left empty.`;
  }
  if (plan.droppedFields.length > 0) {
    out += ` ${plan.droppedFields.length} field${plan.droppedFields.length === 1 ? '' : 's'} in the file ${plan.droppedFields.length === 1 ? 'has' : 'have'} nowhere to go and will be left out.`;
  }
  return out;
}
