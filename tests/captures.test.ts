import { describe, expect, it } from 'vitest';
import { allProcedures } from '../src/templates/procedures';
import { templateLibrary } from '../src/templates/library';
import { fillCaptures, mapCapture, sampleField, noteField } from '../src/core/capture';
import type { StepCapture } from '../src/calc/steps';

const all = allProcedures();
const sections = new Map(templateLibrary().map((s) => [s.id, s]));

const captures: { procedure: string; step: number; capture: StepCapture }[] = [];
for (const p of all) {
  p.steps.forEach((s, i) => {
    if (s.capture) captures.push({ procedure: p.id, step: i + 1, capture: s.capture });
  });
}

describe('result boxes under the steps', () => {
  it('puts result boxes on the procedures that produce readings', () => {
    const withBoxes = new Set(captures.map((c) => c.procedure));
    for (const id of [
      'gellan-only',
      'gel-screening',
      'incorporation',
      'drug-loading',
      'physical-checks',
      'sol-gel',
      'gelling-capacity',
      'spray',
      'cast',
      'stability',
      'mucoadhesion',
      'rheology',
      'ciliotoxicity',
    ]) {
      expect(withBoxes, `${id} has no result boxes`).toContain(id);
    }
    expect(captures.length).toBeGreaterThanOrEqual(30);
  });

  /* The allowlist above only guards the procedures someone remembered to add
     to it. For a long time ten procedures had steps to follow and nowhere to
     write - the whole analytical chapter among them - and nothing failed,
     because none of them was on the list. A procedure you read but cannot
     record into leaves paper or memory in the middle of the work, which is
     where a number gets transcribed wrongly. So: every procedure, no list. */
  it('leaves no procedure with steps to follow and nowhere to write', () => {
    const withBoxes = new Set(captures.map((c) => c.procedure));
    const missing = all.filter((p) => p.steps.length > 0 && !withBoxes.has(p.id)).map((p) => p.id);
    expect(missing, `these procedures have steps but no result boxes: ${missing.join(', ')}`).toEqual([]);
  });

  /* The procedure-level check above is satisfied by ONE box in a procedure of
     seventeen steps, and that is exactly what was there: 102 boxes against 323
     steps, with the stability study on one and the nasal cast on one. You
     cannot write a reading into a procedure; you write it into a step. So this
     counts steps, not procedures.

     If this fails for a step you are adding, add a `logs:` to it. If the step
     genuinely produces nothing to write down - and very few do, because even
     "set the bench up" has a water and a balance worth recording - give it a
     box with a notes field rather than deleting this test. */
  it('leaves no single step with a result to write and nowhere to write it', () => {
    const naked: string[] = [];
    for (const p of all) {
      p.steps.forEach((s, i) => {
        if (!s.capture) naked.push(`${p.id} step ${i + 1}: "${s.text}"`);
      });
    }
    expect(naked, `these steps have nowhere to write the result:\n  ${naked.join('\n  ')}`).toEqual([]);
  });

  it('gives the ICH Q2 validation engine somewhere to live', () => {
    // The engine, its maths and its tests all existed while no section shipped
    // with the field, so the only way to record a validation was to add the
    // field by hand. The UV method and the assay both need it.
    for (const id of ['uv', 'eval-content']) {
      const schema = sections.get(id)!;
      expect(schema.fields.some((f) => f.type === 'validation'), `${id} has no validation field`).toBe(true);
    }
  });

  it('names a section that exists, and says what is being measured', () => {
    for (const { procedure, step, capture } of captures) {
      expect(capture.label.trim().length, `${procedure} step ${step}`).toBeGreaterThan(1);
      expect(capture.fields.length, `${procedure} step ${step}`).toBeGreaterThan(0);
      if (capture.into) expect(sections.has(capture.into), `${procedure} step ${step} → ${capture.into}`).toBe(true);
    }
  });

  it('gives every box a unique id and a label', () => {
    for (const { procedure, step, capture } of captures) {
      const ids = capture.fields.map((f) => f.id);
      expect(new Set(ids).size, `${procedure} step ${step}`).toBe(ids.length);
      for (const f of capture.fields) {
        expect(f.label.trim().length, `${procedure} step ${step} box ${f.id}`).toBeGreaterThan(1);
        if (f.type === 'select') expect(f.options?.length, `${procedure} step ${step} ${f.id}`).toBeGreaterThan(1);
      }
    }
  });

  it('lands the main measurement in a real field of that section, not in the notes', () => {
    for (const { procedure, step, capture } of captures) {
      if (!capture.into) continue;
      const schema = sections.get(capture.into)!;
      const { matched, loose } = mapCapture(capture, schema);
      expect(matched.length, `${procedure} step ${step} → ${capture.into}: nothing matched`).toBeGreaterThan(0);
      // Most of what is written should have a field of its own.
      expect(matched.length, `${procedure} step ${step}: too much goes to the notes`).toBeGreaterThanOrEqual(loose.length);
    }
  });

  it('can always write the sample name and the loose boxes somewhere', () => {
    for (const { procedure, capture } of captures) {
      if (!capture.into) continue;
      const schema = sections.get(capture.into)!;
      expect(sampleField(schema), `${capture.into} from ${procedure} has nowhere for the sample`).toBeTruthy();
      expect(noteField(schema), `${capture.into} from ${procedure} has no notes field`).toBeTruthy();
    }
  });

  it('matches the unit of the box to the unit of the field it fills', () => {
    for (const { procedure, step, capture } of captures) {
      if (!capture.into) continue;
      const schema = sections.get(capture.into)!;
      for (const { from, to } of mapCapture(capture, schema).matched) {
        if (from.unit && to.unit) expect(from.unit, `${procedure} step ${step}: ${from.id}`).toBe(to.unit);
      }
    }
  });

  it('offers the same choices as the field it fills', () => {
    for (const { procedure, step, capture } of captures) {
      if (!capture.into) continue;
      const schema = sections.get(capture.into)!;
      for (const { from, to } of mapCapture(capture, schema).matched) {
        if (from.type === 'select' && to.type === 'select') {
          expect(from.options, `${procedure} step ${step}: ${from.id}`).toEqual(to.options);
        }
      }
    }
  });
});

describe('the new procedures', () => {
  const byId = new Map(all.map((p) => [p.id, p]));

  it('adds the polymer, screening, incorporation and loading work', () => {
    for (const id of ['gellan-only', 'gel-screening', 'incorporation', 'drug-loading']) {
      expect(byId.has(id), `missing ${id}`).toBe(true);
    }
    expect(all.length).toBeGreaterThanOrEqual(25);
  });

  it('runs them in the order the work is done', () => {
    const ids = all.map((p) => p.id);
    expect(ids.indexOf('gellan-only')).toBeLessThan(ids.indexOf('gel-screening'));
    expect(ids.indexOf('gel-screening')).toBeLessThan(ids.indexOf('incorporation'));
    expect(ids.indexOf('incorporation')).toBeLessThan(ids.indexOf('drug-loading'));
    expect(ids.indexOf('drug-loading')).toBeLessThan(ids.indexOf('gellan-gel'));
    expect(ids.indexOf('snf')).toBeLessThan(ids.indexOf('gel-screening'));
  });

  it('sends the gelation readings to the gelation sections', () => {
    const targets = (id: string) => byId.get(id)!.steps.flatMap((s) => (s.capture?.into ? [s.capture.into] : []));
    // "Gellan solutions" used to hold this and duplicated Gellan testing;
    // the panels land in the one gellan subsection now.
    expect(targets('gellan-only')).toContain('pre-gellan');
    expect(targets('gellan-only')).not.toContain('eval-gellan');
    // "Gelation time" was eight fields doing what Gellan testing does with
    // the nasal fluid time course, so the reading goes there now. "Gelation
    // temperature" is gone outright: an ion-triggered gellan gel has no
    // gelation temperature, as that section's own description admitted.
    // Gelation in nasal fluid is its own section now, because the same test
    // runs on the gellan ladder, on the combination matrices and on the
    // design batches. A gelation screening step files there, not into the
    // section about the gellan solution itself.
    expect(targets('gel-screening')).toContain('pre-snf');
    expect(targets('gel-screening')).not.toContain('eval-gel-time');
    expect(targets('gel-screening')).toContain('eval-sol-gel');
    expect(targets('incorporation')).toContain('eval-feasibility');
    expect(targets('drug-loading')).toContain('eval-feasibility');
  });

  it('gives the new sections to put the readings in', () => {
    for (const id of ['pre-gellan', 'eval-feasibility']) {
      const s = sections.get(id);
      expect(s, `missing ${id}`).toBeTruthy();
      expect(s!.fields.some((f) => f.dashboard), `${id} has nothing for the dashboard`).toBe(true);
      // Each is titled by its own unit of work: a gellan record by the rung,
      // an incorporation trial by the batch. What matters is that the title
      // field is one the section actually has, or the list shows blanks.
      expect(
        s!.fields.some((f) => f.id === s!.titleField),
        `${id} is titled by ${s!.titleField}, which is not one of its fields`,
      ).toBe(true);
    }
  });
});

describe('bringing the boxes into a procedure added earlier', () => {
  const template = allProcedures().find((p) => p.id === 'gel-screening')!;
  const asRecord = (): { type: 'steps'; rows: { text: string; detail?: string; capture?: StepCapture }[] } => ({
    type: 'steps',
    rows: template.steps.map((s) => ({ text: s.text, ...(s.detail ? { detail: s.detail } : {}) })),
  });

  it('puts the boxes on the steps that still read the same', () => {
    const { steps, added } = fillCaptures(asRecord(), template.steps);
    expect(added).toBe(template.steps.filter((s) => s.capture).length);
    expect(steps.rows.filter((r) => r.capture).length).toBe(added);
  });

  it('leaves a step you have reworded alone', () => {
    const mine = asRecord();
    const i = template.steps.findIndex((s) => s.capture);
    mine.rows[i].text = 'My own version of this step';
    const { added, steps } = fillCaptures(mine, template.steps);
    expect(added).toBe(template.steps.filter((s) => s.capture).length - 1);
    expect(steps.rows[i].capture).toBeUndefined();
  });

  it('does nothing the second time, and keeps boxes you have set up yourself', () => {
    const once = fillCaptures(asRecord(), template.steps);
    const twice = fillCaptures(once.steps, template.steps);
    expect(twice.added).toBe(0);
    expect(twice.steps).toBe(once.steps);

    const mine = asRecord();
    const i = template.steps.findIndex((s) => s.capture);
    mine.rows[i].capture = { label: 'Mine', fields: [{ id: 'x', label: 'x', type: 'text' }] };
    const out = fillCaptures(mine, template.steps);
    expect(out.steps.rows[i].capture?.label).toBe('Mine');
  });
});
