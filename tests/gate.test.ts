// The decision gate. These tests are mostly about what the gate REFUSES to
// decide, because that is where a go/no-go rule earns its keep.

import { describe, expect, it } from 'vitest';
import {
  DECISION_LABEL,
  emptyGate,
  gapOf,
  gateFromCqas,
  gateOutcome,
  hasLimit,
  isGate,
  judgeCheck,
  unsetLimits,
  usedChecks,
  type GateCheck,
  type GateValue,
} from '../src/calc/gate';
import { CQAS } from '../src/templates/qbd-dossier';

const check = (over: Partial<GateCheck> = {}): GateCheck => ({
  id: Math.random().toString(36).slice(2),
  attribute: 'Something',
  level: 'critical',
  rule: 'max',
  max: 10,
  value: 5,
  ...over,
});

const gate = (rows: GateCheck[]): GateValue => ({ type: 'gate', rows });

describe('the stored form', () => {
  it('starts empty and recognises itself', () => {
    const g = emptyGate();
    expect(isGate(g)).toBe(true);
    expect(g.rows).toEqual([]);
    expect(isGate({ type: 'criteria', rows: [] })).toBe(false);
    expect(isGate(null)).toBe(false);
    expect(isGate({ type: 'gate' })).toBe(false);
  });

  it('ignores rows that are not about anything yet', () => {
    expect(usedChecks(gate([check(), check({ attribute: '' }), check({ attribute: '   ' })]))).toHaveLength(1);
  });

  it('stores no verdict of its own', () => {
    // The decision is worked out from the criteria and the values every time,
    // so a printed report and the screen can never disagree.
    const g = gateFromCqas('F1');
    expect(JSON.stringify(g)).not.toMatch(/"decision"|"verdict"|"carry"|"reject"/);
  });
});

describe('a limit has to be a limit', () => {
  it('does not count an incomplete range as one', () => {
    expect(hasLimit(check({ rule: 'between', min: 1, max: 5 }))).toBe(true);
    expect(hasLimit(check({ rule: 'between', min: 1, max: undefined }))).toBe(false);
    expect(hasLimit(check({ rule: 'between', min: undefined, max: 5 }))).toBe(false);
    expect(hasLimit(check({ rule: 'min', min: undefined }))).toBe(false);
    expect(hasLimit(check({ rule: 'max', max: undefined }))).toBe(false);
    expect(hasLimit(check({ rule: 'contains', text: '' }))).toBe(false);
    expect(hasLimit(check({ rule: 'contains', text: 'clear' }))).toBe(true);
    expect(hasLimit(check({ rule: 'none' }))).toBe(false);
  });

  it('tells apart the three reasons a row decides nothing', () => {
    expect(gapOf(check())).toBe('none');
    expect(gapOf(check({ rule: 'none' }))).toBe('no limit');
    expect(gapOf(check({ value: null }))).toBe('no measurement');
    expect(gapOf(check({ value: '' }))).toBe('no measurement');
    expect(gapOf(check({ skipped: true }))).toBe('skipped');
    // skipped wins, because a row deliberately out of scope should not also
    // be reported as missing a measurement
    expect(gapOf(check({ skipped: true, value: null, rule: 'none' }))).toBe('skipped');
  });

  it('never calls an unjudgeable row a pass', () => {
    expect(judgeCheck(check({ rule: 'none' })).verdict).toBe('unknown');
    expect(judgeCheck(check({ value: null })).verdict).toBe('unknown');
    expect(judgeCheck(check({ skipped: true })).verdict).toBe('unknown');
    expect(judgeCheck(check()).verdict).toBe('pass');
    expect(judgeCheck(check({ value: 50 })).verdict).toBe('fail');
  });
});

describe('the decision', () => {
  it('rejects on one failed critical attribute, whatever else passed', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Gelation', level: 'critical', value: 50 }),
        check({ attribute: 'pH', level: 'high', value: 1 }),
        check({ attribute: 'Osmolality', level: 'medium', value: 1 }),
        check({ attribute: 'Appearance', level: 'low', value: 1 }),
      ]),
    );
    expect(o.decision).toBe('reject');
    expect(o.criticalFail).toHaveLength(1);
    expect(o.why).toMatch(/Gelation/);
    // the asymmetry is the whole point: three passes do not buy off one
    // critical failure
    expect(o.passed).toHaveLength(3);
  });

  it('will not decide while a critical attribute has no limit', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Gelation', level: 'critical', rule: 'none' }),
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
      ]),
    );
    expect(o.decision).toBe('undecided');
    expect(o.criticalNoLimit).toHaveLength(1);
    expect(o.why).toMatch(/no limit set/);
    expect(o.next).toMatch(/before the measurement/);
  });

  it('will not decide while a critical attribute has no measurement', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Gelation', level: 'critical', value: null }),
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
      ]),
    );
    expect(o.decision).toBe('undecided');
    expect(o.criticalNoValue).toHaveLength(1);
    expect(o.next).toMatch(/did not look at/);
  });

  it('reports a missing limit ahead of a missing measurement', () => {
    // They send you to different places - one to the literature, the other to
    // the bench - and the limit has to come first, because a limit set after
    // the measurement is not a limit.
    const o = gateOutcome(
      gate([
        check({ attribute: 'No limit', level: 'critical', rule: 'none' }),
        check({ attribute: 'No value', level: 'critical', value: null }),
      ]),
    );
    expect(o.why).toMatch(/no limit set/);
    expect(o.why).not.toMatch(/no measurement/);
  });

  it('rejects ahead of everything, even with limits missing elsewhere', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Failed', level: 'critical', value: 99 }),
        check({ attribute: 'No limit', level: 'critical', rule: 'none' }),
      ]),
    );
    expect(o.decision).toBe('reject');
  });

  it('carries forward conditionally when only a high attribute failed', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
        check({ attribute: 'Mucoadhesion', level: 'high', value: 99 }),
      ]),
    );
    expect(o.decision).toBe('conditional');
    expect(o.highFail).toHaveLength(1);
    expect(o.why).toMatch(/Every critical attribute passed/);
    expect(o.next).toMatch(/in writing/);
  });

  it('carries forward conditionally when only a medium or low attribute failed', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
        check({ attribute: 'Osmolality', level: 'medium', value: 99 }),
      ]),
    );
    expect(o.decision).toBe('conditional');
    expect(o.otherFail).toHaveLength(1);
  });

  it('carries forward when every critical attribute was judged and passed', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
        check({ attribute: 'Gelation', level: 'critical', value: 2 }),
      ]),
    );
    expect(o.decision).toBe('carry');
    expect(o.next).toMatch(/Design factors and ranges/i);
  });

  it('lets a non-critical attribute be unjudgeable without blocking the gate', () => {
    // Only CRITICAL gaps block. A medium attribute nobody has measured yet
    // should not stop a decision, or the gate never decides anything.
    const o = gateOutcome(
      gate([
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
        check({ attribute: 'Osmolality', level: 'medium', value: null }),
        check({ attribute: 'Spray pattern', level: 'high', rule: 'none' }),
      ]),
    );
    expect(o.decision).toBe('carry');
  });

  it('keeps a skipped attribute off the decision but on the record', () => {
    const o = gateOutcome(
      gate([
        check({ attribute: 'Assay', level: 'critical', value: 1 }),
        check({
          attribute: 'Droplet size',
          level: 'critical',
          skipped: true,
          skipReason: 'Needs a laser diffractometer and the design batches',
        }),
      ]),
    );
    expect(o.decision).toBe('carry');
    expect(o.skipped).toHaveLength(1);
    expect(o.skipped[0].check.skipReason).toMatch(/laser/);
    // skipping is not passing
    expect(o.passed.map((p) => p.check.attribute)).not.toContain('Droplet size');
  });

  it('says plainly when there is nothing to judge', () => {
    const o = gateOutcome(emptyGate());
    expect(o.decision).toBe('undecided');
    expect(o.next).toMatch(/Quality by Design/);
    expect(gateOutcome(null).decision).toBe('undecided');
    expect(gateOutcome(undefined).decision).toBe('undecided');
  });

  it('gives every decision a plain-language label', () => {
    for (const d of ['carry', 'conditional', 'reject', 'undecided'] as const) {
      expect(DECISION_LABEL[d]).toBeTruthy();
      expect(DECISION_LABEL[d].length).toBeGreaterThan(8);
    }
    expect(DECISION_LABEL.reject).toMatch(/not go into/);
  });

  it('writes the reason in whole sentences, naming what drove it', () => {
    const o = gateOutcome(gate([check({ attribute: 'Gelation on contact', value: 99 })]));
    expect(o.why.endsWith('.')).toBe(true);
    expect(o.next.endsWith('.')).toBe(true);
    expect(o.why).toMatch(/Gelation on contact/);
  });
});

describe('seeding from the Quality by Design work', () => {
  const seeded = gateFromCqas('F1');

  it('brings in every critical quality attribute from the dossier', () => {
    expect(seeded.rows).toHaveLength(CQAS.length);
    for (const a of CQAS) {
      const row = seeded.rows.find((r) => r.cqa === a.id)!;
      expect(row, a.id).toBeTruthy();
      expect(row.attribute).toBe(a.item);
      expect(row.level).toBe(a.level);
      expect(row.measured).toBe(a.measured);
      expect(row.target).toBe(a.target);
    }
  });

  it('gives each row its own id', () => {
    const ids = seeded.rows.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('carries the candidate through', () => {
    expect(seeded.candidate).toBe('F1');
    expect(gateFromCqas().candidate).toBeUndefined();
  });

  it('leaves almost every limit unset, because the dossier has no number', () => {
    // There is no monograph for an in situ nasal gel, so the dossier states
    // most targets as arguments. Pre-filling a plausible number would turn
    // the student's decision into the app's guess.
    const unset = seeded.rows.filter((r) => r.basis === 'unset');
    expect(unset.length).toBeGreaterThan(seeded.rows.length - 4);
    for (const r of unset) {
      expect(r.rule, r.attribute).toBe('none');
      expect(r.min, r.attribute).toBeUndefined();
      expect(r.max, r.attribute).toBeUndefined();
    }
  });

  it('pre-fills assay, and says to confirm it against your own monograph', () => {
    const assay = seeded.rows.find((r) => r.cqa === 'assay')!;
    expect(assay.rule).toBe('between');
    expect(assay.min).toBe(90);
    expect(assay.max).toBe(110);
    expect(assay.basis).toBe('guideline');
    expect(assay.source).toMatch(/confirm/i);
  });

  it('cannot decide anything the moment it is seeded', () => {
    // Which is the point. A freshly loaded gate is a list of questions, not a
    // verdict waiting to be rubber-stamped.
    const o = gateOutcome(seeded);
    expect(o.decision).toBe('undecided');
    expect(o.criticalNoLimit.length).toBeGreaterThan(0);
  });

  it('counts what still needs a limit', () => {
    expect(unsetLimits(seeded)).toBe(seeded.rows.filter((r) => r.rule === 'none').length);
    expect(unsetLimits(emptyGate())).toBe(0);
    // a skipped row is not something you still have to set
    const g = gate([check({ rule: 'none', skipped: true }), check({ rule: 'none' })]);
    expect(unsetLimits(g)).toBe(1);
  });

  it('seeds the attributes a nasal in situ gel actually turns on', () => {
    const ids = seeded.rows.map((r) => r.cqa);
    for (const must of ['assay', 'gelation', 'viscosity-sol', 'droplet', 'micro', 'tolerability']) {
      expect(ids, must).toContain(must);
    }
    // and they are critical, so a failure on any of them rejects outright
    for (const must of ['assay', 'gelation', 'viscosity-sol', 'micro']) {
      expect(seeded.rows.find((r) => r.cqa === must)!.level).toBe('critical');
    }
  });
});
