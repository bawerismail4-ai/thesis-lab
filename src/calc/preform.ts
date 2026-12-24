// Preformulation screening: ladders, combination matrices, grading scales and
// the go/no-go rule that is written down before the data arrives.
//
// Three shapes of work live in one field type, because at the bench they are
// the same act: you line up a row of tubes that differ in one thing, you look
// at each one, and you write the same few observations down for every one.
//
//   - a LADDER varies one thing across levels (gellan 0.1 ... 1.0 %)
//   - a MATRIX varies which components are present (gellan alone, gellan with
//     the drug, all four together, and so on)
//   - a SERIES OF CONDITIONS varies a method step (hydrated at 75, 80, 85, 90)
//
// What makes this worth code rather than a free-text note is the rule. A rule
// written after the numbers are in is a story; a rule written before them, and
// timestamped where it cannot be quietly edited, is a screen. So a rule carries
// the moment it was fixed, and the app marks rows against it without ever
// hiding or deleting a row.
//
// No grading scale for the gelation of gellan gum appears to be published, so
// the five-point scale below is this app's own, stated plainly as such, with
// grade 3 anchored to the criterion that published protocols do use: no flow
// within thirty seconds when the tube is held at ninety degrees.

import { fmt, mean, sd } from './stats';

import type { FileRef } from '../core/types';

/* ------------------------------------------------------------------ scales */

export interface GradeLevel {
  /** The number written in the notebook. */
  value: number;
  /** What that number means, in words that another person could apply. */
  meaning: string;
}

export interface GradeScale {
  id: string;
  name: string;
  /** Where the scale came from, or that it is your own. Printed in the report. */
  provenance: string;
  levels: GradeLevel[];
}

/**
 * The default scale for judging ion-triggered gelation by eye.
 *
 * Grade 3 is the published criterion: a sample is called a gel when it does
 * not flow under its own weight, and many protocols fix that as no visible
 * flow within thirty seconds with the tube at ninety degrees. Grades 0 to 2
 * and grade 4 are this app's own subdivisions either side of it, so that a
 * screen can separate a sol that has merely thickened from one that has set.
 */
export const GELATION_SCALE: GradeScale = {
  id: 'gelation',
  name: 'Gelation by eye (0-4)',
  provenance:
    "This app's own five-point scale. No published grading scale for gellan gelation was found. " +
    'Grade 3 is anchored to the criterion used in published protocols: no flow within 30 seconds ' +
    'with the tube held at 90 degrees. State in the thesis that the scale is your own, and report ' +
    'the agreement between two observers.',
  levels: [
    { value: 0, meaning: 'Flows freely. Runs like water when the tube is tilted.' },
    { value: 1, meaning: 'Viscous flow. Clearly thicker, but still runs down the glass.' },
    { value: 2, meaning: 'Slow creep. Moves within 30 seconds at 90 degrees, but only just.' },
    { value: 3, meaning: 'No flow within 30 seconds at 90 degrees. This is a gel.' },
    { value: 4, meaning: 'Stiff gel. Holds its own shape and can be lifted out in one piece.' },
  ],
};

/** A yes-or-no scale, for observations like "did it spray at all". */
export const SPRAY_SCALE: GradeScale = {
  id: 'spray',
  name: 'What the pump did (0-3)',
  provenance:
    "This app's own four-point scale for screening only. It is not a substitute for the " +
    'instrumented spray tests in the FDA and EMA guidance; say so wherever it appears.',
  levels: [
    { value: 0, meaning: 'Blocked. Nothing comes out, or the pump will not depress.' },
    { value: 1, meaning: 'Drips. Comes out as drops rather than a spray.' },
    { value: 2, meaning: 'Streams. A jet rather than a cone.' },
    { value: 3, meaning: 'Sprays. A proper cone of fine droplets.' },
  ],
};

export const CLARITY_SCALE: GradeScale = {
  id: 'clarity',
  name: 'Clarity against black and white (0-3)',
  provenance:
    'Follows the common practice of inspecting the sample against black and white backgrounds. ' +
    'The four points are this app\'s own.',
  levels: [
    { value: 0, meaning: 'Opaque, or there is a precipitate at the bottom.' },
    { value: 1, meaning: 'Cloudy. Hazy against both backgrounds.' },
    { value: 2, meaning: 'Slight haze. Visible against black, not against white.' },
    { value: 3, meaning: 'Clear. Nothing visible against either background.' },
  ],
};

export const BUILT_IN_SCALES: GradeScale[] = [GELATION_SCALE, SPRAY_SCALE, CLARITY_SCALE];

export function scaleById(id: string, extra: GradeScale[] = []): GradeScale | null {
  return [...extra, ...BUILT_IN_SCALES].find((s) => s.id === id) ?? null;
}

export function meaningOf(scale: GradeScale, value: number): string {
  return scale.levels.find((l) => l.value === value)?.meaning ?? '';
}

export const scaleMax = (scale: GradeScale): number =>
  scale.levels.reduce((m, l) => Math.max(m, l.value), 0);

/* ----------------------------------------------------------------- columns */

/** What kind of thing one column of observations holds. */
export type ObsKind = 'grade' | 'number' | 'text' | 'yesno';

export interface ObsColumn {
  id: string;
  label: string;
  kind: ObsKind;
  /** For 'grade': which scale to use. */
  scaleId?: string;
  /** For 'number': the unit, printed beside the figure. */
  unit?: string;
  /**
   * True when the figure came from an instrument, false when it is a visual
   * stand-in for one. Reports print the difference, because a plume traced on
   * paper and a droplet size from laser diffraction are not the same evidence.
   */
  surrogate?: boolean;
  /** What the stand-in actually was, when it is one. */
  surrogateNote?: string;
}

export type ObsValue = number | string | boolean | null;

/* -------------------------------------------------------------------- rows */

export interface ScreenRow {
  id: string;
  /** What distinguishes this row: "0.4 %", "gellan + drug", "hydrated at 85". */
  label: string;
  /** Filled in per column, keyed by column id. */
  obs: Record<string, ObsValue>;
  /** Anything that happened that the columns do not cover. */
  note?: string;
  /** Who looked. Two observers on the same row is how a visual scale earns trust. */
  observer?: string;
  /**
   * Photographs of this tube. A grade by eye that nobody can check is an
   * assertion; a grade with the tube beside it is evidence, and the picture
   * is the only part of a visual scale that survives being questioned a year
   * later. Kept on the row itself so a photograph can never drift away from
   * the grade it belongs to.
   */
  photos?: FileRef[];
}

/* ------------------------------------------------------------------- rules */

export type RuleTest = 'atLeast' | 'atMost' | 'equals' | 'notEmpty';

export interface RuleClause {
  columnId: string;
  test: RuleTest;
  /** The number or word the column is tested against. Unused by 'notEmpty'. */
  against?: number | string;
}

/**
 * The go/no-go rule. Every clause must hold for a row to pass: this is
 * deliberately an AND, because a screen that lets a level through on one good
 * result out of four is not a screen.
 */
export interface GoRule {
  /** The rule in your own words, as you would say it to your supervisor. */
  wording: string;
  clauses: RuleClause[];
  /**
   * When the rule was fixed, as milliseconds. Written once, by the app, when
   * the rule is first saved; the point of it is that it precedes the data.
   */
  setAt?: number;
}

export interface ScreeningValue {
  type: 'screening';
  /** 'ladder' varies one quantity, 'matrix' varies which components are in. */
  shape: 'ladder' | 'matrix' | 'conditions';
  /** What is being varied: "Gellan gum", "Components present", "Hydration". */
  varying: string;
  /** The unit of the thing being varied, for a ladder. */
  unit?: string;
  columns: ObsColumn[];
  rows: ScreenRow[];
  rule?: GoRule;
  /** Scales invented for this field, on top of the built-in ones. */
  scales?: GradeScale[];
}

export const emptyScreening = (): ScreeningValue => ({
  type: 'screening',
  shape: 'ladder',
  varying: '',
  columns: [],
  rows: [],
});

export function isScreening(v: unknown): v is ScreeningValue {
  const s = v as ScreeningValue;
  return (
    !!v &&
    typeof v === 'object' &&
    s.type === 'screening' &&
    Array.isArray(s.rows) &&
    Array.isArray(s.columns)
  );
}

/* --------------------------------------------------------- building a table */

const rowId = (() => {
  let n = 0;
  return () => `r${++n}-${Math.random().toString(36).slice(2, 8)}`;
})();

/**
 * The levels of a ladder, from `from` to `to` in steps of `step`.
 *
 * Steps are counted rather than added up, so that ten steps of 0.1 give
 * exactly 1.0 and not 0.9999999999999999.
 */
export function ladderLevels(from: number, to: number, step: number): number[] {
  if (!Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step) || step <= 0) return [];
  const count = Math.floor((to - from) / step + 1e-9);
  if (count < 0 || count > 500) return [];
  const decimals = (String(step).split('.')[1] ?? '').length;
  const out: number[] = [];
  for (let i = 0; i <= count; i++) out.push(Number((from + i * step).toFixed(decimals + 2)));
  return out.map((v) => Number(v.toFixed(Math.max(decimals, 0) + 2)));
}

/** The pre-loaded gellan ladder: 0.1 to 1.0 % in ten steps. */
export const GELLAN_LADDER = { from: 0.1, to: 1.0, step: 0.1, unit: '% w/v' };

/**
 * The ion-triggered gelation time course, as ONE table per gellan batch.
 *
 * Two things vary at once and neither can be dropped. How much nasal fluid
 * the formulation meets decides whether it gels at all - a formulation that
 * only sets at equal volumes of fluid is a laboratory artefact, because the
 * nose holds very little. And WHEN it sets decides whether it was any use:
 * a gel that forms after the dose has run down the throat has not helped.
 *
 * So the rows are nasal fluid strengths and the columns are times, and one
 * grid holds the whole experiment for one batch. The alternative - a set of
 * fields repeated for every strength and every time - is the same data typed
 * out thirty times, which is how a long experiment stops being recorded
 * properly somewhere around tube eleven.
 *
 * The times stop at an hour because mucociliary clearance has long since
 * carried the dose away by then; a gel that has not formed within the hour
 * has answered the question with a no.
 */
export const SNF_STRENGTHS = [25, 50, 75, 100];
export const SNF_STRENGTH_UNIT = '% of the standard recipe';
/**
 * The three-day hold on a made-up drug solution, as one grid per record.
 *
 * Rows are the time points and columns are what you look at, which is the
 * shape the compatibility literature uses: a sealed solution held at room
 * temperature and inspected at 0, 24 and 72 hours for clarity, pH, assay and
 * colour. Three days is long enough for slow crystallisation to show and
 * short enough to finish inside one working week.
 */
export const HOLD_HOURS = [0, 24, 72];

/**
 * The preservative challenge, as one grid per candidate.
 *
 * Five organisms at four time points is twenty cells. As separate fields it
 * would be twenty boxes nobody finishes; as a grid it is one table you fill
 * in as the plates come back.
 *
 * The organisms are the five USP <51> names. The days are the points the
 * criteria are stated at - a Category 2 product is judged at 14 and 28, but
 * 0 and 7 are counted because a preservative that does nothing by day 7 is
 * worth knowing about three weeks early.
 */
export const AET_ORGANISMS = [
  'S. aureus',
  'E. coli',
  'P. aeruginosa',
  'C. albicans',
  'A. brasiliensis',
];
export const AET_DAYS = [0, 7, 14, 28];
export const HOLD_HOUR_UNIT = 'h after making';

export const SNF_TIMES = [
  { id: 't30s', label: '30 s' },
  { id: 't1m', label: '1 min' },
  { id: 't2m', label: '2 min' },
  { id: 't5m', label: '5 min' },
  { id: 't15m', label: '15 min' },
  { id: 't30m', label: '30 min' },
  { id: 't60m', label: '60 min' },
];

export function buildLadder(
  varying: string,
  levels: number[],
  columns: ObsColumn[],
  unit?: string,
): ScreeningValue {
  return {
    type: 'screening',
    shape: 'ladder',
    varying,
    unit,
    columns,
    rows: levels.map((v) => ({
      id: rowId(),
      label: unit ? `${fmt(v)} ${unit}` : fmt(v),
      obs: {},
    })),
  };
}

/**
 * Every combination of the components given: each alone, then every pair,
 * every triple, and so on up to all of them together. Four components give
 * fifteen rows, which is the matrix a four-component formulation needs.
 */
export function combinations(components: string[]): string[][] {
  const clean = components.map((c) => c.trim()).filter(Boolean);
  if (clean.length === 0 || clean.length > 12) return [];
  const out: string[][] = [];
  for (let mask = 1; mask < 1 << clean.length; mask++) {
    const group = clean.filter((_, i) => mask & (1 << i));
    out.push(group);
  }
  // Singles first, then pairs, then triples: the order you work in at the bench.
  return out.sort((a, b) => a.length - b.length || clean.indexOf(a[0]) - clean.indexOf(b[0]));
}

export function buildMatrix(components: string[], columns: ObsColumn[]): ScreeningValue {
  return {
    type: 'screening',
    shape: 'matrix',
    varying: 'Components present',
    columns,
    rows: combinations(components).map((group) => ({
      id: rowId(),
      label: group.length === 1 ? `${group[0]} alone` : group.join(' + '),
      obs: {},
    })),
  };
}

export function buildConditions(
  varying: string,
  labels: string[],
  columns: ObsColumn[],
): ScreeningValue {
  return {
    type: 'screening',
    shape: 'conditions',
    varying,
    columns,
    rows: labels.map((label) => ({ id: rowId(), label, obs: {} })),
  };
}

/* ------------------------------------------------------------- judging rows */

export type RowVerdict = 'pass' | 'fail' | 'incomplete' | 'norule';

export interface JudgedRow extends ScreenRow {
  verdict: RowVerdict;
  /** Which clauses this row failed, in words. */
  failed: string[];
  /** Columns the rule needs that have nothing in them yet. */
  missing: string[];
}

const asNumber = (v: ObsValue): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

function clauseWords(c: RuleClause, col?: ObsColumn): string {
  const name = col?.label ?? c.columnId;
  if (c.test === 'notEmpty') return `${name} is filled in`;
  const word = c.test === 'atLeast' ? 'at least' : c.test === 'atMost' ? 'at most' : 'exactly';
  return `${name} ${word} ${c.against ?? ''}`.trim();
}

/** Judge one row against the rule. Nothing is hidden: a fail is only a mark. */
export function judgeRow(row: ScreenRow, value: ScreeningValue): JudgedRow {
  const rule = value.rule;
  if (!rule || rule.clauses.length === 0) {
    return { ...row, verdict: 'norule', failed: [], missing: [] };
  }
  const failed: string[] = [];
  const missing: string[] = [];
  for (const c of rule.clauses) {
    const col = value.columns.find((x) => x.id === c.columnId);
    const got = row.obs[c.columnId];
    if (got === undefined || got === null || got === '') {
      missing.push(col?.label ?? c.columnId);
      continue;
    }
    if (c.test === 'notEmpty') continue;
    if (c.test === 'equals') {
      if (String(got) !== String(c.against)) failed.push(clauseWords(c, col));
      continue;
    }
    const n = asNumber(got);
    const target = typeof c.against === 'number' ? c.against : Number(c.against);
    if (n === null || !Number.isFinite(target)) {
      failed.push(clauseWords(c, col));
      continue;
    }
    if (c.test === 'atLeast' && n < target) failed.push(clauseWords(c, col));
    if (c.test === 'atMost' && n > target) failed.push(clauseWords(c, col));
  }
  const verdict: RowVerdict = failed.length > 0 ? 'fail' : missing.length > 0 ? 'incomplete' : 'pass';
  return { ...row, verdict, failed, missing };
}

export function judgeAll(value: ScreeningValue): JudgedRow[] {
  return value.rows.map((r) => judgeRow(r, value));
}

/* ------------------------------------------------------------ what it found */

export interface ScreenFinding {
  /** One line a person can read, such as the window that is still open. */
  line: string;
  /** The rows that passed, in the order they were entered. */
  passing: string[];
  failing: number;
  incomplete: number;
  /** For a ladder of numbers: the lowest and highest level that passed. */
  lowest?: number;
  highest?: number;
}

/** The number at the front of a ladder label: "0.4 % w/v" gives 0.4. */
export function levelOf(label: string): number | null {
  const m = /-?\d+(\.\d+)?/.exec(label);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

export function findings(value: ScreeningValue): ScreenFinding {
  const judged = judgeAll(value);
  const passed = judged.filter((r) => r.verdict === 'pass');
  const failing = judged.filter((r) => r.verdict === 'fail').length;
  const incomplete = judged.filter((r) => r.verdict === 'incomplete').length;
  const passing = passed.map((r) => r.label);

  if (!value.rule || value.rule.clauses.length === 0) {
    return {
      line: 'No go/no-go rule is written down yet, so nothing is marked pass or fail.',
      passing: [],
      failing: 0,
      incomplete: 0,
    };
  }
  if (passed.length === 0) {
    const done = judged.length - incomplete;
    return {
      line:
        done === 0
          ? 'Nothing is filled in yet.'
          : `Nothing has passed yet: ${failing} of ${done} filled-in rows failed the rule.`,
      passing: [],
      failing,
      incomplete,
    };
  }

  const nums = passed.map((r) => levelOf(r.label)).filter((n): n is number => n !== null);
  if (value.shape === 'ladder' && nums.length === passed.length && nums.length > 0) {
    const lowest = Math.min(...nums);
    const highest = Math.max(...nums);
    const unit = value.unit ? ` ${value.unit}` : '';
    const line =
      lowest === highest
        ? `Only ${fmt(lowest)}${unit} passes the rule.`
        : `${fmt(lowest)}${unit} to ${fmt(highest)}${unit} passes the rule (${passed.length} of ${value.rows.length} levels).`;
    return { line, passing, failing, incomplete, lowest, highest };
  }
  return {
    line: `${passed.length} of ${value.rows.length} passed the rule: ${passing.join(', ')}.`,
    passing,
    failing,
    incomplete,
  };
}

/* ------------------------------------------------------- observer agreement */

export interface Agreement {
  /** How many rows two people both graded. */
  compared: number;
  /** How many of those they gave the same grade. */
  same: number;
  /** Same, as a percentage, or null when nothing was compared. */
  percent: number | null;
  /** The largest gap between two graders on any one row. */
  worstGap: number | null;
}

/**
 * Agreement between two sets of grades for the same rows. Pass the rows each
 * observer filled in; rows that only one of them graded are ignored, and said
 * to be ignored.
 */
export function agreement(a: ScreenRow[], b: ScreenRow[], columnId: string): Agreement {
  let compared = 0;
  let same = 0;
  let worstGap: number | null = null;
  for (const rowA of a) {
    const rowB = b.find((r) => r.label === rowA.label);
    if (!rowB) continue;
    const x = asNumber(rowA.obs[columnId]);
    const y = asNumber(rowB.obs[columnId]);
    if (x === null || y === null) continue;
    compared++;
    if (x === y) same++;
    const gap = Math.abs(x - y);
    worstGap = worstGap === null ? gap : Math.max(worstGap, gap);
  }
  return {
    compared,
    same,
    percent: compared === 0 ? null : (same / compared) * 100,
    worstGap,
  };
}

/* -------------------------------------------------------------- for reports */

/** Mean and spread of one numeric column, for the methods chapter. */
export function columnSummary(value: ScreeningValue, columnId: string): string {
  const nums = value.rows
    .map((r) => asNumber(r.obs[columnId]))
    .filter((n): n is number => n !== null);
  if (nums.length === 0) return 'nothing entered';
  if (nums.length === 1) return fmt(nums[0]);
  const m = mean(nums);
  const s = sd(nums);
  const rsd = m === 0 ? null : (s / m) * 100;
  return `${fmt(m)} ± ${fmt(s)} (n = ${nums.length}${rsd === null ? '' : `, RSD ${fmt(rsd)} %`})`;
}

/** The whole table as plain text, for the PDF, the Word file and the clipboard. */
export function screeningText(value: ScreeningValue, scales: GradeScale[] = []): string {
  if (!isScreening(value)) return '';
  const lines: string[] = [];
  lines.push(`Varying: ${value.varying || '(not named)'}`);
  if (value.rule?.wording) {
    const when = value.rule.setAt ? new Date(value.rule.setAt).toISOString().slice(0, 10) : 'not recorded';
    lines.push(`Rule fixed on ${when}: ${value.rule.wording}`);
  } else {
    lines.push('No go/no-go rule was written down for this screen.');
  }
  const surrogates = value.columns.filter((c) => c.surrogate);
  if (surrogates.length > 0) {
    lines.push(
      `Visual stand-ins, not instrument readings: ${surrogates
        .map((c) => `${c.label}${c.surrogateNote ? ` (${c.surrogateNote})` : ''}`)
        .join('; ')}.`,
    );
  }
  for (const c of value.columns) {
    if (c.kind !== 'grade' || !c.scaleId) continue;
    const scale = scaleById(c.scaleId, [...(value.scales ?? []), ...scales]);
    if (scale) lines.push(`${c.label} uses "${scale.name}". ${scale.provenance}`);
  }
  lines.push('');
  const head = [value.varying || 'Row', ...value.columns.map((c) => c.label + (c.unit ? ` (${c.unit})` : '')), 'Verdict'];
  lines.push(head.join('\t'));
  for (const r of judgeAll(value)) {
    const cells = value.columns.map((c) => {
      const v = r.obs[c.id];
      if (v === undefined || v === null || v === '') return '-';
      if (typeof v === 'boolean') return v ? 'yes' : 'no';
      return String(v);
    });
    const verdict =
      r.verdict === 'norule' ? '' : r.verdict === 'pass' ? 'pass' : r.verdict === 'fail' ? 'FAIL' : 'not finished';
    lines.push([r.label, ...cells, verdict].join('\t'));
  }
  lines.push('');
  // Notes, who looked, and whether there is a photograph. The last matters in
  // a written report: a grade with a picture behind it can be checked, and one
  // without it has to be taken on trust. Saying which is which is the whole
  // point of recording them at the row.
  const annotated = value.rows.filter((r) => (r.note ?? '').trim() || r.observer || (r.photos?.length ?? 0) > 0);
  if (annotated.length > 0) {
    lines.push('Notes:');
    for (const r of annotated) {
      const bits: string[] = [];
      if ((r.note ?? '').trim()) bits.push(r.note!.trim());
      if (r.observer) bits.push(`observed by ${r.observer}`);
      const n = r.photos?.length ?? 0;
      if (n > 0) bits.push(n === 1 ? '1 photograph' : `${n} photographs`);
      lines.push(`  ${r.label}: ${bits.join('; ')}`);
    }
    lines.push('');
  }
  const photographed = value.rows.filter((r) => (r.photos?.length ?? 0) > 0).length;
  if (photographed > 0) {
    lines.push(`${photographed} of ${value.rows.length} rows have a photograph of the tube itself.`);
  } else if (value.columns.some((c) => c.kind === 'grade')) {
    lines.push('No row has a photograph. A grade given by eye with no picture behind it cannot be checked afterwards.');
  }
  lines.push(findings(value).line);
  return lines.join('\n');
}
