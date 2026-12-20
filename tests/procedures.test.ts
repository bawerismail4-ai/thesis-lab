import { describe, expect, it } from 'vitest';
import { PROCEDURE_SECTION } from '../src/templates/library';
import { allProcedures, procedureRecord, STAGE_ORDER } from '../src/templates/procedures';
import { usedSteps, gates, criticalSteps, isSteps } from '../src/calc/steps';

const all = allProcedures();

describe('ready-made procedures', () => {
  it('has a procedure for every stage of the work', () => {
    for (const stage of STAGE_ORDER) {
      expect(all.filter((p) => p.stage === stage).length).toBeGreaterThan(0);
    }
    expect(all.length).toBeGreaterThanOrEqual(18);
  });

  it('gives every procedure a unique id and name', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(new Set(all.map((p) => p.name)).size).toBe(all.length);
  });

  it('lists them in the order the work is actually done', () => {
    const ids = all.map((p) => p.id);
    // Characterise the drug before building the assay round it.
    expect(ids.indexOf('identity')).toBeLessThan(ids.indexOf('uv-assay'));
    // Make the triggering fluid before the gels that are tested with it.
    expect(ids.indexOf('snf')).toBeLessThan(ids.indexOf('gellan-gel'));
    // Build the formulation before evaluating it.
    expect(ids.indexOf('combined-gel')).toBeLessThan(ids.indexOf('release'));
    // Stability last.
    expect(ids[ids.length - 1]).toBe('stability');
  });

  it('fills in every field, with no empty sections', () => {
    for (const p of all) {
      for (const key of [
        'objective',
        'scope',
        'materials',
        'equipment',
        'critical',
        'acceptance',
        'calculations',
        'safety',
        'troubleshooting',
        'otherRefs',
        'notes',
        'summary',
      ] as const) {
        expect(p[key].trim().length, `${p.id}.${key}`).toBeGreaterThan(20);
      }
      expect(p.duration.trim().length, `${p.id}.duration`).toBeGreaterThan(8);
    }
  });

  it('gives real detail: enough steps, critical points and decision gates', () => {
    for (const p of all) {
      expect(p.steps.length, `${p.id} steps`).toBeGreaterThanOrEqual(7);
      expect(criticalSteps({ type: 'steps', rows: p.steps }), `${p.id} critical`).toBeGreaterThanOrEqual(2);
      expect(gates({ type: 'steps', rows: p.steps }).length, `${p.id} gates`).toBeGreaterThanOrEqual(3);
      for (const st of p.steps) expect(st.text.trim().length, `${p.id} step text`).toBeGreaterThan(1);
    }
  });

  it('says what to do when it goes wrong, in several separate cases', () => {
    for (const p of all) {
      const cases = p.troubleshooting.split('\n').filter((l) => l.trim());
      expect(cases.length, `${p.id} troubleshooting cases`).toBeGreaterThanOrEqual(5);
    }
  });

  it('names the references each one follows', () => {
    for (const p of all) {
      expect(p.otherRefs.split('\n').filter((l) => l.trim()).length, p.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('turns into a record the Experimental steps section can hold', () => {
    const fields = new Set(PROCEDURE_SECTION.fields.map((f) => f.id));
    for (const p of all) {
      const rec = procedureRecord(p);
      expect(rec.col).toBe(PROCEDURE_SECTION.id);
      for (const key of Object.keys(rec.data)) expect(fields.has(key), `${p.id}: field ${key}`).toBe(true);
      expect(rec.data.name).toBe(p.name);
      expect(rec.data.status).toBe('Draft');
      expect(isSteps(rec.data.steps)).toBe(true);
      expect(usedSteps(rec.data.steps as never).length).toBe(p.steps.length);
      expect(String(rec.data.notes)).toContain('Check every amount, time and temperature');
    }
  });

  it('uses the stage names the section offers', () => {
    const stageField = PROCEDURE_SECTION.fields.find((f) => f.id === 'stage');
    for (const p of all) expect(stageField?.options).toContain(p.stage);
  });

  it('gives every procedure its own id in the record, so adding twice makes two records', () => {
    const a = procedureRecord(all[0]);
    const b = procedureRecord(all[0]);
    expect(a.id).not.toBe(b.id);
  });
});
