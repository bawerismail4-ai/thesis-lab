import { describe, expect, it } from 'vitest';
import { allProcedures } from '../src/templates/procedures';
import { criticalSteps, gates, usedSteps } from '../src/calc/steps';

const NEW = ['hydration-matrix', 'mannitol-tonicity', 'drug-solution', 'combination-matrix', 'spray-feasibility'];
const byId = (id: string) => {
  const p = allProcedures().find((x) => x.id === id);
  if (!p) throw new Error(`no procedure ${id}`);
  return p;
};

describe('the preformulation screens are written out in full', () => {
  it('has all five of them, in the preformulation stage', () => {
    for (const id of NEW) expect(byId(id).stage, id).toBe('Preformulation');
  });

  it('gives each one enough steps to be a day at the bench', () => {
    for (const id of NEW) {
      const steps = usedSteps({ type: 'steps', rows: byId(id).steps });
      expect(steps.length, id).toBeGreaterThanOrEqual(7);
      expect(criticalSteps({ type: 'steps', rows: byId(id).steps }), id).toBeGreaterThanOrEqual(2);
      expect(gates({ type: 'steps', rows: byId(id).steps }).length, id).toBeGreaterThanOrEqual(5);
    }
  });

  it('writes down where the reading goes, on several steps of each', () => {
    for (const id of NEW) {
      const withBoxes = byId(id).steps.filter((s) => s.capture);
      expect(withBoxes.length, id).toBeGreaterThanOrEqual(2);
      for (const s of withBoxes) expect(s.capture!.fields.length, `${id}: ${s.text}`).toBeGreaterThan(0);
    }
  });

  it('sends those readings into preformulation sections that exist', async () => {
    const { PREFORM_SECTIONS } = await import('../src/templates/preform-sections');
    const known = new Set(PREFORM_SECTIONS.map((s) => s.id));
    for (const id of NEW) {
      for (const s of byId(id).steps) {
        const into = s.capture?.into;
        if (into && into.startsWith('pre-')) expect(known, `${id} -> ${into}`).toContain(into);
      }
    }
  });

  it('never lets a visual stand-in be called an instrument reading', () => {
    const spray = JSON.stringify(byId('spray-feasibility'));
    expect(spray).toMatch(/stand-in/);
    expect(spray).toMatch(/laser diffraction/i);
    // The imprint and the plume are named as what they are, and the droplet
    // table is to be left empty rather than filled with something else.
    expect(spray).toMatch(/leave the droplet(-| )size table empty|leave the droplet table empty/i);
  });

  it('says in the matrix procedure why all fifteen are made', () => {
    const m = JSON.stringify(byId('combination-matrix'));
    expect(m).toMatch(/fifteen/);
    expect(m).toMatch(/order of addition/i);
    // The gellan-plus-drug row is the one the literature does not answer.
    expect(m).toMatch(/cationic/i);
  });

  it('keeps the hydration grid honest about the sources disagreeing', () => {
    const h = JSON.stringify(byId('hydration-matrix'));
    expect(h).toMatch(/disagree/i);
    expect(h).toMatch(/24 h|overnight/);
  });

  it('does not present a calculated osmolality as a measured one', () => {
    const m = JSON.stringify(byId('mannitol-tonicity'));
    expect(m).toMatch(/predicted|calculated/i);
    expect(m).toMatch(/non-ionic|cations/i);
  });

  it('tests the filter and the plastic in the drug-solution screen', () => {
    const d = JSON.stringify(byId('drug-solution'));
    expect(d).toMatch(/filter/i);
    expect(d).toMatch(/plastic/i);
    expect(d).toMatch(/salt or base|as base/i);
  });
});
