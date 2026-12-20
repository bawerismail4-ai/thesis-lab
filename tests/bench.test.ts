import { describe, expect, it } from 'vitest';
import { allProcedures } from '../src/templates/procedures';
import type { Step } from '../src/calc/steps';

const allSteps: { proc: string; i: number; step: Step }[] = [];
for (const p of allProcedures()) p.steps.forEach((step, i) => allSteps.push({ proc: p.id, i, step }));

const ratio = (test: (s: Step) => boolean) => allSteps.filter((x) => test(x.step)).length / allSteps.length;

describe('every procedure is written as a bench walkthrough', () => {
  it('has a good number of steps in each procedure', () => {
    for (const p of allProcedures()) {
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(7);
      expect(p.steps.length, p.id).toBeLessThanOrEqual(20);
    }
  });

  it('tells you what to have in front of you on most steps', () => {
    expect(ratio((s) => (s.needs?.length ?? 0) > 0)).toBeGreaterThan(0.8);
  });

  it('tells you what to actually do, in order, on most steps', () => {
    expect(ratio((s) => (s.how?.length ?? 0) > 1)).toBeGreaterThan(0.85);
  });

  it('warns about the usual mistake on most steps', () => {
    expect(ratio((s) => !!s.watch)).toBeGreaterThan(0.6);
  });

  it('says how long a step takes on most steps', () => {
    expect(ratio((s) => !!s.time)).toBeGreaterThan(0.8);
  });

  it('gives a tip that is not in the paper on many steps', () => {
    expect(ratio((s) => !!s.tip)).toBeGreaterThan(0.4);
  });

  it('says what must be true before going on, on most steps', () => {
    expect(ratio((s) => !!s.gate)).toBeGreaterThan(0.7);
  });

  it('gives every procedure at least one step with materials and one warning', () => {
    for (const p of allProcedures()) {
      expect(p.steps.some((s) => (s.needs?.length ?? 0) > 0), `${p.id}: needs`).toBe(true);
      expect(p.steps.some((s) => !!s.watch), `${p.id}: watch`).toBe(true);
      expect(p.steps.some((s) => !!s.tip), `${p.id}: tip`).toBe(true);
      expect(p.steps.some((s) => s.critical), `${p.id}: critical`).toBe(true);
    }
  });

  it('names a quantity, a vessel or a setting somewhere in every procedure', () => {
    // A walkthrough has to say how much, in what, at what setting.
    const amount = /\d+(\.\d+)?\s?(mL|L|g|mg|µL|µm|mm|cm|nm|°C|%|Hz|min|h|s|rpm|mM|M|N|kDa)/;
    for (const p of allProcedures()) {
      const text = p.steps
        .map((s) => [s.text, s.detail ?? '', ...(s.needs ?? []), ...(s.how ?? []), s.watch ?? '', s.tip ?? ''].join(' '))
        .join(' ');
      expect(amount.test(text), p.id).toBe(true);
    }
  });

  it('keeps each instruction short enough to read at the bench', () => {
    for (const { proc, i, step } of allSteps) {
      expect(step.text.length, `${proc} step ${i + 1}`).toBeLessThan(90);
      for (const line of step.how ?? []) expect(line.length, `${proc} step ${i + 1}`).toBeLessThan(400);
      for (const line of step.needs ?? []) expect(line.length, `${proc} step ${i + 1}`).toBeLessThan(140);
    }
  });

  it('never leaves a step with nothing but a title', () => {
    for (const { proc, i, step } of allSteps) {
      const body = (step.needs?.length ?? 0) + (step.how?.length ?? 0) + (step.detail ? 1 : 0);
      expect(body, `${proc} step ${i + 1}: ${step.text}`).toBeGreaterThan(0);
    }
  });

  it('puts the result boxes on steps that produce a reading', () => {
    const withCapture = allSteps.filter((x) => x.step.capture);
    expect(withCapture.length).toBeGreaterThan(20);
    for (const { proc, step } of withCapture) {
      expect(step.capture!.fields.length, `${proc}: ${step.capture!.label}`).toBeGreaterThan(0);
    }
  });
});
