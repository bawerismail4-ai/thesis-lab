// Shapes of the data the app keeps. Everything a user enters is a "record"
// that belongs to a "section" (collection). Sections are themselves described
// by editable templates (SectionSchema), so fields can be added, renamed and
// removed without code.

export type FieldType =
  | 'text'
  | 'longtext'
  | 'number'
  | 'replicates'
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
  unit?: string; // for number / replicates
  linkTo?: string; // for link: section id
  help?: string;
  dashboard?: boolean; // show as a key result on the dashboard
}

export interface SectionSchema {
  id: string; // also the collection id of its records
  name: string;
  icon: string;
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
}

export type FieldValue = string | number | boolean | number[] | string[] | FileRef[] | null | undefined;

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
export const SETTINGS_ID = 'settings';
