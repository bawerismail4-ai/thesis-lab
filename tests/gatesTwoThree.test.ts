import { describe, expect, it } from 'vitest';
import {
  ALL_GATE_IDS,
  DOE_GATE_SECTION,
  EXTRA_GATE_SECTIONS,
  GATE_QUESTIONS,
  GATE_TITLES,
  OPT_GATE_SECTION,
} from '../src/templates/gates-two-three';
import { GATE_SECTION } from '../src/templates/gate-section';
import { templateLibrary } from '../src/templates/library';
import { DEFAULT_DOE_IDS } from '../src/core/doe-hub';

describe('there are three gates, not one', () => {
  it('names them in the order they are reached', () => {
    expect(ALL_GATE_IDS).toEqual(['pre-gate', 'doe-gate', 'opt-gate']);
  });

  it('ships all three, so an existing notebook can add any of them', () => {
    // Gate one arrives with the preformulation chapter and gates two and
    // three with a new notebook, but all three are in the ready-made list,
    // which is what an existing notebook actually adds from.
    const ids = templateLibrary().map((s) => s.id);
    for (const id of ALL_GATE_IDS) expect(ids, id).toContain(id);
  });

  it('gives each a title and the question it answers', () => {
    for (const id of ALL_GATE_IDS) {
      expect(GATE_TITLES[id]).toMatch(/^Gate [123] /);
      expect(GATE_QUESTIONS[id].endsWith('?')).toBe(true);
    }
  });

  it('puts gate 2 on the batches stair and gate 3 on the analysis stair', () => {
    expect(DEFAULT_DOE_IDS.batches).toContain('doe-gate');
    expect(DEFAULT_DOE_IDS.analysis).toContain('opt-gate');
    expect(DOE_GATE_SECTION.group).toBe('Formulation batches');
    expect(OPT_GATE_SECTION.group).toBe('Analysis');
  });

  it('reaches them in the right order in the sidebar', () => {
    expect(GATE_SECTION.order).toBeLessThan(DOE_GATE_SECTION.order);
    expect(DOE_GATE_SECTION.order).toBeLessThan(OPT_GATE_SECTION.order);
  });
});

describe('every gate obeys the same two rules', () => {
  const all = [GATE_SECTION, ...EXTRA_GATE_SECTIONS];

  it('runs the decision through the gate field, so it is worked out and not stored', () => {
    for (const s of all) {
      expect(s.fields.some((f) => f.type === 'gate'), s.id).toBe(true);
    }
  });

  it('has nowhere at all to type a verdict', () => {
    // This is the rule the whole gate design rests on. A select field with
    // Pass and Fail in it would undo every other safeguard in one line.
    for (const s of all) {
      for (const f of s.fields) {
        expect(f.id, `${s.id}.${f.id}`).not.toBe('verdict');
        expect(f.id, `${s.id}.${f.id}`).not.toBe('decision');
        if (f.type === 'select') {
          const opts = (f.options ?? []).join(' ').toLowerCase();
          expect(opts, `${s.id}.${f.id}`).not.toMatch(/\bpass\b|\bfail\b|\bgo\b|\breject\b/);
        }
      }
    }
  });

  it('asks whether the limits were set before the measurements', () => {
    for (const s of all) {
      expect(s.fields.some((f) => f.id === 'limitsFirst'), s.id).toBe(true);
    }
  });

  it('asks where each measurement came from, so a reader can follow it back', () => {
    for (const s of all) {
      expect(s.fields.some((f) => f.id === 'whereFrom'), s.id).toBe(true);
    }
  });

  it('asks for a reason whenever something goes forward with a failure', () => {
    expect(GATE_SECTION.fields.some((f) => f.id === 'conditionReason')).toBe(true);
    expect(DOE_GATE_SECTION.fields.some((f) => f.id === 'conditionReason')).toBe(true);
  });

  it('asks that stopping work is agreed with somebody', () => {
    for (const s of all) {
      expect(s.fields.some((f) => f.id === 'supervisor'), s.id).toBe(true);
    }
  });
});

describe('gate two, on the batches', () => {
  it('is about one batch, picked rather than retyped', () => {
    const f = DOE_GATE_SECTION.fields.find((x) => x.id === 'batch')!;
    expect(f.type).toBe('link');
    expect(f.linkTo).toBe('batches');
  });

  it('asks what it looked like the morning after, because that is when batches fail', () => {
    expect(DOE_GATE_SECTION.fields.some((f) => f.id === 'firstLook')).toBe(true);
  });

  it('records which evaluation panel each surviving batch went through', () => {
    const f = DOE_GATE_SECTION.fields.find((x) => x.id === 'panel')!;
    expect(f.type).toBe('tags');
  });

  it('treats a rejected batch as a finding rather than as a deletion', () => {
    const text = JSON.stringify(DOE_GATE_SECTION).toLowerCase();
    expect(text).toContain('edge of your design space');
  });
});

describe('gate three, on the optimum', () => {
  it('needs an actual confirmation batch, not just a prediction', () => {
    const f = OPT_GATE_SECTION.fields.find((x) => x.id === 'confirmBatch')!;
    expect(f.type).toBe('link');
    expect(f.linkTo).toBe('batches');
  });

  it('asks how many INDEPENDENT confirmation batches, not how many measurements', () => {
    const f = OPT_GATE_SECTION.fields.find((x) => x.id === 'replicates')!;
    expect(f.help).toMatch(/independent/i);
    expect(f.help).toMatch(/not three measurements of one batch/i);
  });

  it('asks whether the optimum is inside the space that was actually run', () => {
    const f = OPT_GATE_SECTION.fields.find((x) => x.id === 'inSpace')!;
    expect(f.type).toBe('checkbox');
    expect(f.help).toMatch(/extrapolation/i);
  });

  it('asks for the disagreement between predicted and measured, not just the numbers', () => {
    expect(OPT_GATE_SECTION.fields.some((f) => f.id === 'agreement')).toBe(true);
  });

  it('sets the gate limits to the prediction interval, which is what makes it a test', () => {
    const f = OPT_GATE_SECTION.fields.find((x) => x.type === 'gate')!;
    expect(f.help).toMatch(/prediction interval/i);
  });

  it('does not let desirability stand in for the model being any good', () => {
    const f = OPT_GATE_SECTION.fields.find((x) => x.id === 'desirability')!;
    expect(f.help).toMatch(/diagnostics/i);
  });
});
