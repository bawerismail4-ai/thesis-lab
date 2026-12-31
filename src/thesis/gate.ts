// Writing up a decision gate.
//
// A gate is where a thesis says "these went forward and those did not, and
// here is why". It is the most quotable paragraph in a formulation chapter
// and the one most often written badly - usually because only the survivors
// get described, which turns a results chapter into a sales pitch.
//
// So this reports the decision WHICHEVER WAY IT WENT, names the attribute
// that drove it, and says plainly when a gate could not be decided because
// something critical had no limit or no measurement. A rejected candidate
// is a result.

import { gateOutcome, usedChecks, type GateValue } from '../calc/gate';
import { fmt } from '../calc/stats';
import { listOf, Pen, passage, sentence } from './pen';
import type { Exhibit, Passage, WriteContext } from './types';

const DECISION_WORD: Record<string, string> = {
  carry: 'was carried forward',
  conditional: 'was carried forward conditionally',
  reject: 'was not carried forward',
  undecided: 'could not be decided',
};

export interface GateInput {
  unitId: string;
  name: string;
  /** Every gate recorded in this section, with the candidate each is for. */
  gates: { label: string; value: GateValue }[];
  ctx: WriteContext;
  order: number;
  basedOn?: string;
}

export function writeGate(input: GateInput): { passages: Passage[]; pen: Pen } {
  const { unitId, name, gates, ctx, order } = input;
  const pen = new Pen(unitId, ctx.answers, ctx.library);
  const out: Passage[] = [];

  /* ------------------------------------------------------------- methods */

  const first = gates[0];
  const checks = first ? usedChecks(first.value) : [];
  const criticals = checks.filter((c) => c.level === 'critical');

  const methodParas: string[] = [];
  methodParas.push(
    sentence(
      `Each candidate was judged against ${checks.length} predefined quality ${checks.length === 1 ? 'attribute' : 'attributes'},`,
      criticals.length
        ? `of which ${criticals.length} ${criticals.length === 1 ? 'was' : 'were'} treated as critical in the sense of ICH Q8`
        : '',
    ),
  );
  if (first?.value.lockedAt) {
    // The app records when the limits were fixed, and it was before any
    // value was entered. That is worth a sentence, because an acceptance
    // limit chosen after seeing the data is not an acceptance limit.
    methodParas.push(
      sentence(
        'The acceptance limits were fixed and recorded before any measurement was entered against them',
      ),
    );
  }
  methodParas.push(
    sentence(
      'A candidate failing any critical attribute was rejected outright;',
      'one passing every critical attribute but failing a lesser one was carried forward only with the reason recorded;',
      'and a candidate with any critical attribute that could not be judged was left undecided rather than passed',
    ),
  );

  out.push(passage(unitId, 'methods', name, order, methodParas, pen));

  /* ------------------------------------------------------------- results */

  const resultParas: string[] = [];
  const exhibits: Exhibit[] = [];

  for (const g of gates) {
    const o = gateOutcome(g.value);
    const who = g.label || 'The candidate';
    const bits: string[] = [`${who} ${DECISION_WORD[o.decision] ?? 'was judged'}.`];

    if (o.criticalFail.length) {
      bits.push(
        `${listOf(o.criticalFail.map((c) => c.check.attribute))} failed ${o.criticalFail.length === 1 ? 'its' : 'their'} critical limit`,
      );
    } else if (o.criticalNoValue.length || o.criticalNoLimit.length) {
      const gaps = [...o.criticalNoValue, ...o.criticalNoLimit].map((c) => c.check.attribute);
      bits.push(
        `${listOf(gaps)} could not be judged, ${o.criticalNoValue.length ? 'having no measurement recorded' : 'having no limit set'}`,
      );
    } else if (o.otherFail.length || o.highFail.length) {
      const lesser = [...o.highFail, ...o.otherFail].map((c) => c.check.attribute);
      bits.push(`${listOf(lesser)} fell outside ${lesser.length === 1 ? 'its limit' : 'their limits'}, while every critical attribute passed`);
    } else {
      bits.push(`all ${o.passed.length} judged attributes met their limits`);
    }
    resultParas.push(sentence(...bits));

    exhibits.push({
      kind: 'table',
      label: '',
      caption: `${name}${g.label ? `: ${g.label}` : ''} - each attribute against its predefined limit.`,
      columns: ['Attribute', 'Criticality', 'Limit', 'Measured', 'Outcome'],
      rows: o.checks.map((c) => [
        c.check.attribute,
        c.check.level,
        limitText(c.check),
        c.check.value === undefined || c.check.value === null
          ? '\u2014'
          : `${fmt(Number(c.check.value), 3)}${c.check.unit ? ` ${c.check.unit}` : ''}`,
        c.verdict === 'pass' ? 'Pass' : c.verdict === 'fail' ? 'Fail' : 'Not judged',
      ]),
    });
  }

  // The tally across every candidate, which is the sentence a reader wants.
  if (gates.length > 1) {
    const decisions = gates.map((g) => gateOutcome(g.value).decision);
    const carried = decisions.filter((d) => d === 'carry' || d === 'conditional').length;
    resultParas.push(
      sentence(
        `Of the ${gates.length} candidates judged, ${carried} ${carried === 1 ? 'was' : 'were'} carried forward`,
        decisions.filter((d) => d === 'reject').length
          ? `and ${decisions.filter((d) => d === 'reject').length} rejected`
          : '',
        decisions.filter((d) => d === 'undecided').length
          ? `; ${decisions.filter((d) => d === 'undecided').length} could not be decided`
          : '',
      ),
    );
  }

  out.push(passage(unitId, 'results', name, order, resultParas, pen, exhibits));
  return { passages: out, pen };
}

function limitText(c: { rule: string; min?: number; max?: number; text?: string; unit?: string }): string {
  const u = c.unit ? ` ${c.unit}` : '';
  if (c.min !== undefined && c.max !== undefined) return `${fmt(c.min, 3)} to ${fmt(c.max, 3)}${u}`;
  if (c.min !== undefined) return `\u2265 ${fmt(c.min, 3)}${u}`;
  if (c.max !== undefined) return `\u2264 ${fmt(c.max, 3)}${u}`;
  return c.text ?? '\u2014';
}
