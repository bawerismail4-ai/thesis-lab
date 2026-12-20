import { describe, expect, it } from 'vitest';
import { PROCEDURE_SECTION } from '../src/templates/library';
import { allProcedures, basedOnShort, procedureRecord, STAGE_ORDER } from '../src/templates/procedures';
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
    // Make the enhancer stock before the gel that contains it.
    expect(ids.indexOf('ddm')).toBeLessThan(ids.indexOf('gellan-gel'));
    // Build the formulation before evaluating it.
    expect(ids.indexOf('gellan-gel')).toBeLessThan(ids.indexOf('release'));
    // Bench work before the animals.
    expect(ids.indexOf('permeation')).toBeLessThan(ids.indexOf('invivo'));
    // Stability after the evaluation work.
    expect(ids.indexOf('invivo')).toBeLessThan(ids.indexOf('stability'));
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
        'basedOn',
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

  it('says beside every method which references it is built on, with years', () => {
    for (const p of all) {
      const lines = p.basedOn.split('\n').filter((l) => l.trim());
      expect(lines.length, `${p.id} basedOn lines`).toBeGreaterThanOrEqual(3);
      // Every line must be traceable: a year, or a DOI for the undated compendial monographs.
      for (const line of lines) expect(line, `${p.id}: ${line}`).toMatch(/\((?:19|20)\d{2}[a-z]?\)|10\.\d{4,}/);
    }
  });

  it('is built around gellan, DDM and mannitol, with no poloxamer anywhere', () => {
    for (const p of all) {
      const whole = [
        p.name,
        p.summary,
        p.basedOn,
        p.objective,
        p.scope,
        p.materials,
        p.equipment,
        p.critical,
        p.acceptance,
        p.calculations,
        p.safety,
        p.troubleshooting,
        p.otherRefs,
        p.notes,
        ...p.steps.map((st) => `${st.text} ${st.detail ?? ''} ${st.gate ?? ''}`),
      ].join('\n');
      expect(whole.toLowerCase(), `${p.id} mentions poloxamer`).not.toContain('poloxamer');
    }
    const ids = all.map((p) => p.id);
    for (const wanted of ['gellan-gel', 'ddm', 'hplc-assay', 'cast', 'invivo', 'rheology', 'qbd-risk']) {
      expect(ids, `missing ${wanted}`).toContain(wanted);
    }
  });

  it('shortens the reference list to fit beside the method in the list', () => {
    expect(basedOnShort('Lobo, S. et al. (2025), Improving ex vivo nasal mucosa experimental design')).toBe('Lobo 2025');
    expect(basedOnShort('Williams, G. and Suman, J.D. (2022), In vitro anatomical models')).toBe('Williams 2022');
    expect(basedOnShort('ICH Q2(R2) (2023), Validation of analytical procedures \u2014 the standard')).toBe('ICH Q2(R2) 2023');
    // The long compendial line is cut, not printed whole.
    const usp = basedOnShort(
      'USP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) \u2014 identity, description and limits',
    );
    expect(usp.length).toBeLessThanOrEqual(36);
    expect(usp).toContain('USP-NF');
    // Four or more references are summarised.
    expect(basedOnShort('A, B. (2001)\nC, D. (2002)\nE, F. (2003)\nG, H. (2004)\nI, J. (2005)')).toBe(
      'A 2001; C 2002; E 2003; and 2 more',
    );
    expect(basedOnShort('')).toBe('');
  });

  it('shows a short reference line for every procedure', () => {
    for (const p of all) {
      const short = basedOnShort(p.basedOn);
      expect(short.length, `${p.id}: ${short}`).toBeGreaterThan(3);
      expect(short.length, `${p.id}: ${short}`).toBeLessThanOrEqual(140);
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
