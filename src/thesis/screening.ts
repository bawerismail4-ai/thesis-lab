// Writing up a ladder or a matrix - the gellan concentration series, the
// gelation test in simulated nasal fluid, the combination grid.
//
// These are the experiments the student named: finish the gellan ladder and
// the gellan ladder should be written, not "preformulation". They all share
// a shape in the app - a screening grid with rows, observation columns and a
// written go/no-go rule - so they share a writer, and it is worth doing
// properly because this prose is the spine of the results chapter.
//
// The rule that governs every sentence here: the grid holds the numbers and
// the grades, so the numbers and grades are reported; the grid does not hold
// what the student saw happen, so nothing is said about mechanism. Where a
// window closes at 0.5 % this says the window closes at 0.5 %. WHY it closes
// there is chapter five, and chapter five is the student's.

import {
  findings,
  judgeAll,
  levelOf,
  meaningOf,
  scaleById,
  type GradeScale,
  type ObsColumn,
  type ScreeningValue,
} from '../calc/preform';
import { fmt } from '../calc/stats';
import { listOf, Pen, passage, sentence, withCite } from './pen';
import type { Exhibit, Passage, WriteContext } from './types';

/** The columns that carry a reading, as opposed to a note. */
const measuring = (v: ScreeningValue): ObsColumn[] =>
  v.columns.filter((c) => c.kind === 'number' || c.kind === 'grade');

/** Every value in one column, as numbers, with the rows they came from. */
function column(v: ScreeningValue, col: ObsColumn): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = [];
  for (const r of v.rows) {
    const raw = r.obs[col.id];
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isFinite(n)) out.push({ label: r.label, value: n });
  }
  return out;
}

/** The grid as a table, which is how a results chapter shows a ladder. */
export function gridTable(v: ScreeningValue, caption: string): Exhibit {
  const cols = measuring(v);
  const judged = judgeAll(v);
  return {
    kind: 'table',
    label: '',
    caption,
    columns: [
      'Level',
      ...cols.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)),
      ...(v.rule ? ['Outcome'] : []),
    ],
    rows: v.rows.map((r) => {
      const verdict = judged.find((j) => j.label === r.label)?.verdict;
      return [
        r.label,
        ...cols.map((c) => {
          const raw = r.obs[c.id];
          if (raw === null || raw === undefined || raw === '') return '\u2014';
          return typeof raw === 'number' ? fmt(raw, 3) : String(raw);
        }),
        ...(v.rule ? [verdict === 'pass' ? 'Pass' : verdict === 'fail' ? 'Fail' : 'Not judged'] : []),
      ];
    }),
  };
}

/**
 * The sentence that states what a visual grade means.
 *
 * A grade of 3 means nothing to a reader without the scale. Thesis practice
 * is to give the scale once, in Methods, in the words the grader applied -
 * which the app has, because the scale carries its own definitions.
 */
/** "Gelation grade" names the scale, but "Gelation was graded" is the sentence. */
function thingGraded(label: string): string {
  const t = label.replace(/\s*(grade|score|rating)s?\s*$/i, '').trim();
  return t || label;
}

function scaleSentence(scale: GradeScale, what: string): string {
  // "0 = flows freely; 1 = viscous flow; ..." - set out the way a thesis
  // sets out a grading scale. Joining the definitions with commas ran them
  // into each other, because the definitions have full stops of their own.
  const levels = scale.levels
    .slice()
    .sort((a, b) => a.value - b.value)
    .map((l) => `${l.value} = ${l.meaning.replace(/\s+/g, ' ').replace(/[.]\s*$/, '')}`);
  return `${thingGraded(what)} was graded on a ${scale.levels.length}-point scale: ${levels.join('; ')}.`;
}

/**
 * Where a grading scale came from, in one sentence fit for a thesis.
 *
 * The scale's provenance in the app is written to the student - it can run
 * to several sentences of advice about what to state and what to check.
 * None of that belongs in a Methods chapter. What belongs is whether the
 * scale is published or the student's own, said plainly, because an
 * examiner will ask and because a scale invented for the work is perfectly
 * respectable as long as it is declared.
 */
function provenanceSentence(scale: GradeScale): string {
  const p = (scale.provenance ?? '').trim();
  if (!p) return '';
  const own = /own|devised|no published|this app/i.test(p);
  if (own) {
    return 'The scale was devised for this work rather than taken from a published source, and is reported here in full so that it can be applied by another observer.';
  }
  // A real citation-like provenance: give its first sentence only.
  const first = p.split(/(?<=[.])\s/)[0]!.trim();
  return sentence(`The scale follows ${first.replace(/[.]$/, '')}`);
}

export interface ScreeningInput {
  unitId: string;
  /** What this experiment is called in the thesis. */
  name: string;
  value: ScreeningValue;
  ctx: WriteContext;
  order: number;
  /** What was varied down the rows: 'gellan gum concentration'. */
  varied: string;
  /** The unit of the row labels, where they are numbers: '% w/v'. */
  variedUnit?: string;
  basedOn?: string;
  /** Extra questions this particular experiment needs. */
  extraQuestions?: { id: string; question: string; why: string; placeholder: string }[];
}

export function writeScreening(input: ScreeningInput): { passages: Passage[]; pen: Pen } {
  const { unitId, name, value, ctx, order, varied, variedUnit, basedOn } = input;
  const pen = new Pen(unitId, ctx.answers, ctx.library);
  const cols = measuring(value);
  const found = findings(value);
  const judged = judgeAll(value);
  const out: Passage[] = [];

  /* ------------------------------------------------------------- methods */

  const levels = value.rows.map((r) => r.label);
  const numeric = value.rows.map((r) => levelOf(r.label)).filter((n): n is number => n !== null);
  const span =
    numeric.length >= 2
      ? `from ${fmt(Math.min(...numeric), 3)} to ${fmt(Math.max(...numeric), 3)}${variedUnit ? ` ${variedUnit}` : ''}`
      : listOf(levels);

  const prep = pen.ask({
    id: 'preparation',
    question: `How were the samples for ${name.toLowerCase()} prepared?`,
    why: 'Methods has to say how the samples came to exist before it says what was done to them \u2014 the dispersion temperature, the stirring, how long they stood.',
    placeholder: 'how the samples were prepared',
  });

  const methodParas: string[] = [];
  // "Polymer concentration was varied across three levels, from 0.2 to
  // 0.6 % w/v" - the thing varied is the subject, which is how a methods
  // chapter says it, and it avoids naming the section twice in one line.
  const subject = varied.charAt(0).toUpperCase() + varied.slice(1);
  methodParas.push(
    withCite(
      sentence(`${subject} was varied across ${value.rows.length} levels,`, `${span}.`, prep),
      pen.cite(basedOn),
    ),
  );

  // Each measured column, and how it was judged.
  const colLines: string[] = [];
  for (const c of cols) {
    if (c.kind === 'grade') {
      const scale = scaleById(c.scaleId ?? '', value.scales ?? []);
      if (scale) {
        colLines.push(scaleSentence(scale, c.label));
        const prov = provenanceSentence(scale);
        if (prov) colLines.push(prov);
      }
    } else if (c.surrogate) {
      // An honest distinction the app already records and most theses blur.
      colLines.push(
        sentence(
          `${c.label} was assessed by ${c.surrogateNote ?? 'a visual stand-in'} rather than by instrument,`,
          'and is reported as such',
        ),
      );
    }
  }
  methodParas.push(...colLines.filter(Boolean));

  const observer = value.rows.some((r) => r.observer)
    ? sentence(
        'Grades were assigned by',
        listOf([...new Set(value.rows.map((r) => r.observer).filter(Boolean) as string[])]),
      )
    : pen.ask({
        id: 'observer',
        question: `Who assigned the grades in ${name.toLowerCase()}, and was any sample graded by a second person?`,
        why: 'A grade by eye that only one person ever saw cannot be checked. Thesis practice is to name the observers, and to say where two agreed.',
        placeholder: 'who graded the samples',
      });
  methodParas.push(sentence(observer));

  if (value.rule && value.rule.clauses.length) {
    const clauses = value.rule.clauses.map((cl) => {
      const col = value.columns.find((c) => c.id === cl.columnId);
      const label = col?.label.toLowerCase() ?? 'the reading';
      const unit = col?.unit ? ` ${col.unit}` : '';
      const against = cl.against ?? '';
      switch (cl.test) {
        case 'atLeast':
          return `${label} of at least ${against}${unit}`;
        case 'atMost':
          return `${label} of no more than ${against}${unit}`;
        case 'equals':
          return `${label} equal to ${against}${unit}`;
        default:
          return `${label} recorded`;
      }
    });
    methodParas.push(
      sentence(
        'A level was taken forward where it met all of the following:',
        `${listOf(clauses)}.`,
        'The criteria were fixed before the readings were taken.',
      ),
    );
  }

  out.push(passage(unitId, 'methods', name, order, methodParas, pen));

  /* ------------------------------------------------------------- results */

  const resultParas: string[] = [];

  for (const c of cols) {
    const vals = column(value, c);
    if (vals.length < 2) continue;
    const first = vals[0]!;
    const last = vals[vals.length - 1]!;
    const rising = last.value > first.value;
    const unit = c.unit ? ` ${c.unit}` : '';
    if (c.kind === 'grade') {
      const scale = scaleById(c.scaleId ?? '', value.scales ?? []);
      const top = vals.filter((x) => x.value === Math.max(...vals.map((y) => y.value)));
      const best = Math.max(...vals.map((y) => y.value));
      resultParas.push(
        sentence(
          `${c.label} ${rising ? 'increased' : 'varied'} across the series, from grade ${fmt(first.value, 3)} at ${first.label}`,
          `to grade ${fmt(last.value, 3)} at ${last.label}.`,
          // Only the first sentence of the definition: these run to two or
          // three, and a results chapter wants the name of the grade, not
          // the whole instruction for assigning it.
          scale
            ? `Grade ${fmt(best, 3)} (${meaningOf(scale, best).split(/(?<=[.])\s/)[0]!.replace(/[.]\s*$/, '').toLowerCase()}) was the highest recorded, at ${listOf(top.map((t) => t.label))}`
            : '',
        ),
      );
    } else {
      resultParas.push(
        sentence(
          `${c.label} ${rising ? 'rose' : 'fell'} from ${fmt(first.value, 3)}${unit} at ${first.label}`,
          `to ${fmt(last.value, 3)}${unit} at ${last.label}`,
        ),
      );
    }
  }

  // The finding, which is the point of the whole grid.
  if (value.rule && value.rule.clauses.length) {
    const passing = judged.filter((j) => j.verdict === 'pass').map((j) => j.label);
    if (passing.length === 0) {
      resultParas.push(
        sentence(
          'No level met all of the criteria.',
          found.failing ? `${found.failing} failed` : '',
          found.incomplete ? `and ${found.incomplete} could not be judged` : '',
        ),
      );
    } else if (found.lowest !== undefined && found.highest !== undefined && passing.length > 1) {
      resultParas.push(
        sentence(
          `Levels from ${fmt(found.lowest, 3)} to ${fmt(found.highest, 3)}${variedUnit ? ` ${variedUnit}` : ''} met every criterion`,
          `(${passing.length} of ${value.rows.length} levels tested)`,
        ),
      );
    } else {
      resultParas.push(
        sentence(`Only ${listOf(passing)} met every criterion, of the ${value.rows.length} levels tested`),
      );
    }
    if (found.incomplete > 0) {
      // Stated, not hidden: an unjudged row is a hole in the result.
      resultParas.push(
        sentence(
          `${found.incomplete} of the ${value.rows.length} levels could not be judged, because not every criterion had a reading against it`,
        ),
      );
    }
  }

  const table = gridTable(value, `${name}: readings at each level, and the outcome against the criteria.`);
  out.push(passage(unitId, 'results', name, order, resultParas, pen, [table]));

  return { passages: out, pen };
}
