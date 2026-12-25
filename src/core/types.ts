// Shapes of the data the app keeps. Everything a user enters is a "record"
// that belongs to a "section" (collection). Sections are themselves described
// by editable templates (SectionSchema), so fields can be added, renamed and
// removed without code.

import type { SeriesValue } from '../calc/series';
import type { CompositionValue } from '../calc/composition';
import type { DesignValue } from '../calc/doe';
import type { StepsValue } from '../calc/steps';
import type { ScheduleValue } from '../calc/schedule';
import type { CriteriaValue } from '../calc/qbd';
import type { GateValue } from '../calc/gate';
import type { RiskValue } from '../calc/risk';
import type { ScreeningValue } from '../calc/preform';
import type { ValidationValue } from '../calc/validation';
import type { CalibrationValue } from '../calc/calibration';
import type { MicroValue } from '../calc/micro';
import type { ScuValue } from '../calc/scu';
import type { CharacterisationValue } from '../calc/characterisation';
import type { CaptionInput } from '../export/figures';

export type FieldType =
  | 'text'
  | 'longtext'
  | 'number'
  | 'replicates'
  | 'series'
  | 'composition'
  | 'design'
  | 'steps'
  | 'schedule'
  | 'criteria'
  | 'gate'
  | 'risk'
  | 'screening'
  | 'validation'
  | 'calibration'
  | 'micro'
  | 'scu'
  | 'characterisation'
  | 'date'
  | 'select'
  | 'tags'
  | 'checkbox'
  | 'url'
  | 'link'
  | 'photos'
  | 'files';

export interface FieldDef {
  id: string;
  label: string;
  type: FieldType;
  options?: string[]; // for select
  unit?: string; // for number / replicates / series (the measured value)
  xLabel?: string; // for series: what each row is (e.g. "Time")
  xUnit?: string; // for series: unit of the row value (e.g. "h")
  replicates?: number; // for series: how many measurement columns to start with
  /**
   * For a `link` field: which section's records can be picked.
   *
   * Several ids are allowed, and that is the point. A test is often not tied
   * to one kind of sample: gelation in nasal fluid and spray performance are
   * run on the gellan ladder, on the combination matrices AND on the design
   * batches, and which one a given record is about is the person's choice at
   * the bench, not something the app should decide for them. A single id
   * still works and still means what it always did.
   */
  linkTo?: string | string[];
  help?: string;
  dashboard?: boolean; // show as a key result on the dashboard
  /**
   * For a `steps` field: the id of a ready-made procedure whose steps this
   * field can be filled from, with one button, when it is still empty.
   *
   * The procedure stays the master copy in Experimental steps. What lands
   * here is this run's own copy, to tick through and write deviations into,
   * which is what a batch record is for. Changing the procedure afterwards
   * does not rewrite a batch that was already made, and it should not.
   */
  fromProcedure?: string;
}

export interface SectionSchema {
  id: string; // also the collection id of its records
  name: string;
  icon: string;
  group?: string; // heading it appears under in the menu
  description?: string;
  fields: FieldDef[];
  titleField: string;
  dateField?: string;
  showInProgress?: boolean; // list "In progress" items on the dashboard
  order: number;
}

export interface FileRef {
  fileId: string;
  name: string;
  mime: string;
  size: number;
  /**
   * A small copy of a photograph, shown in lists and under an entry so that
   * looking through a notebook does not pull whole pictures into memory. The
   * full picture is fetched only when it is opened. Photographs taken before
   * this existed simply have no thumbnail, and are shown full size as before.
   */
  thumbId?: string;
  /** Size of that small copy, in bytes. */
  thumbSize?: number;
  /** The untouched picture from the camera, kept only if the user asked. */
  originalId?: string;
  /** Size of that untouched picture, in bytes. */
  originalSize?: number;
}

export type FieldValue =
  | string
  | number
  | boolean
  | number[]
  | string[]
  | FileRef[]
  | SeriesValue
  | CompositionValue
  | DesignValue
  | StepsValue
  | ScheduleValue
  | CriteriaValue
  | GateValue
  | RiskValue
  | ScreeningValue
  | ValidationValue
  | CalibrationValue
  | MicroValue
  | ScuValue
  | CharacterisationValue
  | null
  | undefined;

export interface Rec {
  id: string;
  col: string;
  createdAt: number;
  updatedAt: number;
  data: Record<string, FieldValue>;
}

export interface Phase {
  id: string;
  name: string;
  percent: number;
}

export interface AppSettings {
  phases: Phase[];
  /**
   * Captions the student has written for their figures, keyed by the figure's
   * id. They live here, in a record, rather than in device settings, so that a
   * caption written over a week is in the encrypted backup and in the change
   * log like every other piece of work, and comes back on a new device.
   */
  figureCaptions?: Record<string, CaptionInput>;
  thesisTitle?: string;
  author?: string;
  supervisor?: string;
  institution?: string;
}

/** One recorded change, for history and undo. */
export interface Change {
  group: string; // changes made together are undone together
  at: number;
  label: string;
  recordId: string;
  before: Rec | null;
  after: Rec | null;
}

// Collections used internally (start with "_").
export const COL_SCHEMA = '_schema';
export const COL_SETTINGS = '_settings';
/** Encrypted odds and ends that are not thesis data (e.g. the supervisor link). */
export const COL_SECRET = '_secret';
/** Saved column arrangements for importing instrument files. */
export const COL_MAPPING = '_mapping';
export const SETTINGS_ID = 'settings';


/**
 * A new value, or a function that works it out from the one held right now.
 * The second form matters when several cells of a table are changed faster
 * than the screen redraws: without it the later change would be built on a
 * stale copy and the earlier one would be lost.
 */
export type Update<T> = T | ((previous: T) => T);

/** Resolves either form against the value held now. */
export function applyUpdate<T>(update: Update<T>, previous: T): T {
  return typeof update === 'function' ? (update as (p: T) => T)(previous) : update;
}
