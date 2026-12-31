// The pen: how a writer puts a sentence together without ever asserting
// something nobody measured.
//
// Every writer in this feature is handed a Pen. Asking it for a number it
// does not have gets a question back, not a guess. Asking it to cite a
// method gets a citation only if the work is in the library. It keeps the
// books - which gaps were opened, which works were cited, which could not
// be - so a writer can read like prose instead of like bookkeeping.

import { fmt, mean, sd } from '../calc/stats';
import { citeMethod, type Cited } from './harvard';
import type { Answers, Exhibit, Gap, GapKind, Passage } from './types';
import type { Part } from './guideline';

/** What stands in the text where an answer is still wanted. */
export const HOLE_OPEN = '[?';
export const HOLE_CLOSE = ']';
export const holeFor = (placeholder: string): string => `${HOLE_OPEN} ${placeholder}${HOLE_CLOSE}`;

/** Does this run of prose still have something unanswered in it? */
export const hasHole = (text: string): boolean => text.includes(HOLE_OPEN);

export interface AskSpec {
  /** Unique within the unit. Stable: never a row index. */
  id: string;
  question: string;
  why: string;
  kind?: GapKind;
  choices?: string[];
  unit?: string;
  /** The few words that stand in the sentence until it is answered. */
  placeholder: string;
}

export class Pen {
  readonly gaps: Gap[] = [];
  readonly cites: Cited[] = [];
  readonly missing: string[] = [];
  private readonly seenGap = new Set<string>();
  private readonly seenCite = new Set<string>();

  constructor(
    readonly unitId: string,
    private readonly answers: Answers,
    private readonly library: Cited[],
  ) {}

  /**
   * The answer to a question, or a marked hole in the sentence.
   *
   * Either way the question is recorded, so the desk can list it and the
   * student can answer it once and never again.
   */
  ask(spec: AskSpec): string {
    const id = `${this.unitId}:${spec.id}`;
    if (!this.seenGap.has(id)) {
      this.seenGap.add(id);
      this.gaps.push({
        id,
        unitId: this.unitId,
        question: spec.question,
        why: spec.why,
        kind: spec.kind ?? 'text',
        choices: spec.choices,
        unit: spec.unit,
        placeholder: spec.placeholder,
      });
    }
    const given = (this.answers[id] ?? '').trim();
    if (!given) return holeFor(spec.placeholder);
    return spec.unit && !given.includes(spec.unit) ? `${given} ${spec.unit}` : given;
  }

  /** True once the student has answered that question. */
  answered(id: string): boolean {
    return (this.answers[`${this.unitId}:${id}`] ?? '').trim().length > 0;
  }

  /** The citation for a method, from the procedure's own sources. */
  cite(basedOn: string | undefined): string {
    if (!basedOn) return '';
    const out = citeMethod(basedOn, this.library);
    for (const c of out.cited) {
      if (!this.seenCite.has(c.key)) {
        this.seenCite.add(c.key);
        this.cites.push(c);
      }
    }
    for (const m of out.missing) if (!this.missing.includes(m)) this.missing.push(m);
    return out.text;
  }

  /* ----------------------------------------------------------- the numbers */

  /**
   * A measured value as a thesis prints it.
   *
   * Significant figures, not decimal places: 0.0042 and 42 are both written
   * to three figures, which is what an analytical result means.
   */
  num(x: number, digits = 3, unit?: string): string {
    if (!Number.isFinite(x)) return holeFor('value');
    const s = fmt(x, Math.max(1, digits));
    return unit ? `${s} ${unit}` : s;
  }

  /** "4.21 ± 0.18 mPa·s (n = 3)", or the single value where there is one reading. */
  summary(values: number[], unit?: string, digits = 3): string {
    const good = values.filter((x) => Number.isFinite(x));
    if (good.length === 0) return holeFor('no readings');
    if (good.length === 1) return this.num(good[0]!, digits, unit);
    const m = mean(good);
    const s = sd(good);
    const body = `${fmt(m, digits)} \u00b1 ${fmt(s, Math.max(1, digits - 1))}`;
    return `${body}${unit ? ` ${unit}` : ''} (n = ${good.length})`;
  }

  /** "from 4.2 to 212 mPa·s" */
  range(values: number[], unit?: string, digits = 3): string {
    const good = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
    if (good.length === 0) return holeFor('no readings');
    if (good.length === 1) return this.num(good[0]!, digits, unit);
    return `from ${fmt(good[0]!, digits)} to ${this.num(good[good.length - 1]!, digits, unit)}`;
  }
}

/* ------------------------------------------------------------- small words */

/** "a, b and c" - the serial comma left out, as British usage has it. */
export function listOf(items: string[]): string {
  const xs = items.filter(Boolean);
  if (xs.length === 0) return '';
  if (xs.length === 1) return xs[0]!;
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** Joins the pieces of a sentence and ends it properly. */
export function sentence(...parts: (string | false | undefined | null)[]): string {
  const body = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  if (!body) return '';
  return /[.!?]$/.test(body) ? body : `${body}.`;
}

/** A citation goes before the full stop, which is where Harvard puts it. */
export function withCite(text: string, cite: string): string {
  if (!cite) return sentence(text);
  const body = text.replace(/[.]\s*$/, '');
  return `${body} ${cite}.`;
}

/** The plural of a count: "3 batches", "1 batch". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function passage(
  unitId: string,
  part: Part,
  heading: string,
  order: number,
  paragraphs: string[],
  pen: Pen,
  exhibits: Exhibit[] = [],
): Passage {
  const kept = paragraphs.map((p) => p.trim()).filter(Boolean);
  const holes = pen.gaps.filter((g) => kept.some((p) => p.includes(holeFor(g.placeholder)))).map((g) => g.id);
  return {
    unitId,
    part,
    heading,
    order,
    paragraphs: kept,
    holes,
    cites: [...pen.cites],
    uncited: [...pen.missing],
    exhibits,
  };
}
