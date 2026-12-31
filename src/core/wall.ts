// The results wall: every number in the notebook, gathered in one place.
//
// WHY THIS EXISTS
// The dashboard shows the handful of figures marked "show on the dashboard".
// Everything else - a shot weight here, a gelation score there, a viscosity
// in a third section - is only visible by opening the entry it sits in. By
// the end of a thesis that is several hundred numbers scattered across fifty
// sections, and the questions you actually want to ask of them are:
//
//   what have I measured at all?
//   how many times?
//   is it drifting?
//   which of these have I only done once, so cannot report a spread for?
//
// None of those can be answered an entry at a time.
//
// EVERY FIGURE HERE IS COUNTED FROM ENTRIES THAT EXIST.
// Nothing is estimated, nothing is carried over from a template, and a field
// nobody has filled in does not appear. The spread is the spread of what was
// actually recorded. Where there is one reading, it says one reading rather
// than drawing a line through a single point.
//
// WHAT COUNTS AS A NUMBER
// A plain number, a set of replicates (its mean), and a time course (the mean
// at its last time point) - which is exactly what the dashboard already
// treats as a number, so the two can never disagree.

import { idTime } from './id';
import { numericValue } from './records';
import { mean, sd } from '../calc/stats';
import type { FieldDef, Rec, SectionSchema } from './types';
import type { Vault } from './vault';

/** One measured thing: a field in a section, and every reading of it. */
export interface WallResult {
  sectionId: string;
  sectionName: string;
  fieldId: string;
  label: string;
  unit?: string;
  /** In the order they were recorded, oldest first. */
  values: number[];
  /** The entry each value came from, in the same order. */
  recIds: string[];
  n: number;
  last: number;
  mean: number;
  /** Undefined with fewer than two readings: a spread of one number is not a spread. */
  sd?: number;
  min: number;
  max: number;
  /** Which way it has moved overall - only where the order is actually known. */
  trend?: 'up' | 'down' | 'flat';
  /**
   * False when two or more of these readings cannot be put in order: no date
   * recorded, and the entries were made in the same millisecond, which is
   * what a spreadsheet import does. The readings are still real; which came
   * first is not known, so no direction is claimed for them.
   */
  ordered: boolean;
  /** True where it has been measured once, so it carries no spread yet. */
  single: boolean;
}

export interface WallGroup {
  sectionId: string;
  sectionName: string;
  /** The chapter heading the section sits under, where it has one. */
  group?: string;
  results: WallResult[];
}

export interface Wall {
  groups: WallGroup[];
  /** How many measured things there are, across every section. */
  measures: number;
  /** How many readings they are built from. */
  readings: number;
  /** Measured things with exactly one reading. */
  singles: number;
}

/** Up, down, or near enough unchanged. */
function direction(values: number[]): 'up' | 'down' | 'flat' | undefined {
  if (values.length < 2) return undefined;
  const first = values[0];
  const last = values[values.length - 1];
  const spread = Math.max(...values) - Math.min(...values);
  // Less than a twentieth of the spread is not a direction, it is noise.
  if (spread === 0 || Math.abs(last - first) < spread / 20) return 'flat';
  return last > first ? 'up' : 'down';
}

const NUMERIC = new Set(['number', 'replicates', 'series']);

/**
 * The entries of a section in the order they were recorded, oldest first.
 *
 * NOT the ordinary sort used for a list. That one puts the newest at the top
 * and settles ties by when an entry was last touched - which is right for a
 * list you are reading, and wrong here in two ways. Editing a typo in an old
 * entry would move its reading to the end of the line, and several entries
 * written on the same day would come out in whatever order the tie fell,
 * which could draw a rising result as a falling one.
 *
 * So: by the date you recorded against the entry where the section has one,
 * then by when the entry was made, then by its id - which never ties, so the
 * same notebook always draws the same line.
 */
function byTime(recs: Rec[], s: SectionSchema): Rec[] {
  const when = (r: Rec) => (s.dateField ? String(r.data[s.dateField] ?? '') : '');
  return [...recs].sort(
    (a, b) =>
      when(a).localeCompare(when(b), undefined, { numeric: true }) ||
      a.createdAt - b.createdAt ||
      // Identifiers carry the moment they were made, so entries saved
      // within the same millisecond still come out in the order they were
      // written. Never ties, so the same notebook always draws the same
      // line - and where the order is genuinely a guess, which happens only
      // for entries written before identifiers carried a time, `ordered`
      // declares it.
      (idTime(a.id) ?? 0) - (idTime(b.id) ?? 0) ||
      a.id.localeCompare(b.id),
  );
}

/**
 * Whether these entries really can be put in order.
 *
 * Two entries with the same date and the same creation millisecond are, as
 * far as anything recorded knows, simultaneous. Sorting them by id puts them
 * in a fixed order, but a fixed order is not a true one, and an arrow saying
 * a result is rising when the readings might be the other way round is the
 * sort of thing that ends up in a thesis.
 *
 * Identifiers now carry the moment they were made, and a counter that
 * separates the ones made within a single millisecond, so sorting them
 * sorts by the order they were written. Where every entry in the set has
 * such an identifier the order is real, and only entries written before
 * that - whose identifiers are random - fall back to being unordered.
 *
 * One honest limit: the counter runs per device. Two entries made on two
 * devices inside the same millisecond, later brought together by a backup,
 * are put in a fixed order that is not necessarily the true one. That is a
 * far narrower case than the one this replaced, where a whole imported
 * spreadsheet lost its order.
 */
function knowable(recs: Rec[], s: SectionSchema): boolean {
  if (recs.every((r) => idTime(r.id) !== null)) return true;

  const key = (r: Rec) => `${s.dateField ? String(r.data[s.dateField] ?? '') : ''}|${r.createdAt}`;
  const seen = new Set<string>();
  for (const r of recs) {
    const k = key(r);
    if (seen.has(k)) return false;
    seen.add(k);
  }
  return true;
}

function resultsFor(v: Vault, s: SectionSchema): WallResult[] {
  const recs = byTime(v.list(s.id), s);
  const out: WallResult[] = [];
  for (const f of s.fields as FieldDef[]) {
    if (!NUMERIC.has(f.type)) continue;
    const values: number[] = [];
    const recIds: string[] = [];
    for (const r of recs) {
      const y = numericValue(f, r.data[f.id]);
      if (y === null || !Number.isFinite(y)) continue;
      values.push(y);
      recIds.push(r.id);
    }
    if (!values.length) continue;
    const ordered = knowable(
      recs.filter((r) => numericValue(f, r.data[f.id]) !== null),
      s,
    );
    out.push({
      sectionId: s.id,
      sectionName: s.name,
      fieldId: f.id,
      label: f.label,
      unit: f.unit,
      values,
      recIds,
      n: values.length,
      last: values[values.length - 1],
      mean: mean(values),
      sd: values.length > 1 ? sd(values) : undefined,
      min: Math.min(...values),
      max: Math.max(...values),
      // No direction is claimed for readings whose order is not known.
      trend: ordered ? direction(values) : undefined,
      ordered,
      single: values.length === 1,
    });
  }
  // The most measured first: the thing with twenty readings is the thing the
  // work has been about.
  out.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
  return out;
}

/**
 * Every number recorded in the notebook, grouped by the section it is in.
 *
 * Sections with nothing measured in them are left out entirely rather than
 * listed as empty: a wall of empty shelves tells you nothing, and the
 * sections screen already says what exists.
 */
export function resultWall(v: Vault): Wall {
  const groups: WallGroup[] = [];
  let measures = 0;
  let readings = 0;
  let singles = 0;
  for (const s of v.schemas()) {
    const results = resultsFor(v, s);
    if (!results.length) continue;
    groups.push({ sectionId: s.id, sectionName: s.name, group: s.group, results });
    measures += results.length;
    for (const r of results) {
      readings += r.n;
      if (r.single) singles++;
    }
  }
  // Chapters in the order the work is done, then sections within them.
  groups.sort(
    (a, b) =>
      (a.group ?? '\uffff').localeCompare(b.group ?? '\uffff') || a.sectionName.localeCompare(b.sectionName),
  );
  return { groups, measures, readings, singles };
}

/** "12.4 ± 0.3 mg" - or "12.4 mg, measured once". */
export function summarise(r: WallResult, fmt: (x: number, d?: number) => string): string {
  const unit = r.unit ? ` ${r.unit}` : '';
  if (r.single) return `${fmt(r.mean, 4)}${unit}, measured once`;
  return `${fmt(r.mean, 4)} ± ${fmt(r.sd ?? 0, 2)}${unit} (n = ${r.n})`;
}
