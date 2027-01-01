// Every result box in a written procedure must have a field to land in.
//
// WHY THIS TEST EXISTS
// A step's result boxes name the section they belong to and the field ids they
// fill. When a box names a field the section does not have, nothing fails and
// nothing is lost: the value is written into the section's notes as a line of
// prose. That is the problem. Prose cannot be averaged, plotted, exported as a
// column, compared between batches or read by the thesis writer. A number that
// was measured at the bench quietly stops being data.
//
// This was found by audit, not by a test, after fifteen boxes across eleven
// sections had been shipped with nowhere to land. The app's own matcher is
// used here, so this test agrees with what actually happens at the bench.

import { describe, expect, it } from 'vitest';

import { mapCapture, sampleField } from '../src/core/capture';
import { allProcedures } from '../src/templates/procedures';
import { templateLibrary } from '../src/templates/library';

const SECTIONS = templateLibrary();
const byId = new Map(SECTIONS.map((s) => [s.id, s]));
const norm = (u?: string) => (u ?? '').replace(/\s|·/g, '').toLowerCase();

interface Box {
  where: string;
  into: string;
  id: string;
  label: string;
  boxUnit?: string;
  fieldUnit?: string;
}

/** Every result box in every procedure, paired with the section it names. */
function boxes(): { landed: Box[]; orphan: Box[]; noSection: string[] } {
  const landed: Box[] = [];
  const orphan: Box[] = [];
  const noSection: string[] = [];
  for (const p of allProcedures()) {
    p.steps.forEach((st, i) => {
      const c = st.capture;
      if (!c) return;
      const where = `${p.name}, step ${i + 1} (“${c.label}”)`;
      if (!c.into) {
        noSection.push(`${where} names no section at all`);
        return;
      }
      const sec = byId.get(c.into);
      if (!sec) {
        noSection.push(`${where} names section “${c.into}”, which does not exist`);
        return;
      }
      const title = sampleField(sec);
      const { matched, loose } = mapCapture(c, sec);
      for (const f of loose) {
        // The title box is filled from the sample name, not matched as a field.
        if (title && f.id === title.id) continue;
        orphan.push({ where, into: c.into, id: f.id, label: f.label });
      }
      for (const { from, to } of matched) {
        landed.push({ where, into: c.into, id: to.id, label: to.label, boxUnit: from.unit, fieldUnit: to.unit });
      }
    });
  }
  return { landed, orphan, noSection };
}

describe('every result box has somewhere to land', () => {
  const { landed, orphan, noSection } = boxes();

  it('finds result boxes to check at all', () => {
    // A guard on the guard: if the procedures stopped loading, the rest of
    // this file would pass by checking nothing.
    expect(allProcedures().length).toBeGreaterThan(30);
    expect(landed.length).toBeGreaterThan(700);
  });

  it('names a section that exists, on every box', () => {
    expect(noSection).toEqual([]);
  });

  it('names a field that exists in that section, on every box', () => {
    const lines = orphan.map((o) => `${o.into}.${o.id} (“${o.label}”) — written at ${o.where}`);
    expect(lines).toEqual([]);
  });

  it('agrees with the field about the unit, so no reading changes magnitude', () => {
    // A box in microlitres landing in a field in millilitres writes the number
    // unchanged: a thousandfold error that nothing on screen would reveal.
    const lines = landed
      .filter((b) => norm(b.boxUnit) !== norm(b.fieldUnit))
      .map((b) => `${b.into}.${b.id}: box is ${b.boxUnit ?? 'unitless'}, field is ${b.fieldUnit ?? 'unitless'} — at ${b.where}`);
    expect([...new Set(lines)]).toEqual([]);
  });
});

describe('the quantities the acceptance criteria name have a field', () => {
  // One case per gap found in the audit, so that removing the field brings the
  // reason back with the failure rather than only the name of an id.
  // A field existing in the section is not enough, and assuming it was is how
  // fourteen of these were shipped half-done. If no step offers a box for it,
  // the number is only reachable by leaving the bench, opening the section and
  // hunting for the field by hand — which, with gloves on and a timer running,
  // means it does not get written down. So this asks for both: the section can
  // hold it, AND some step puts it in front of you at the moment you measure it.
  const offered = new Set<string>();
  for (const p of allProcedures()) {
    for (const st of p.steps) {
      const c = st.capture;
      if (!c) continue;
      const sec = byId.get(c.into ?? '');
      if (!sec) continue;
      for (const pair of mapCapture(c, sec).matched) offered.add(`${sec.id}.${pair.to.id}`);
    }
  }

  const has = (sectionId: string, fieldId: string) =>
    (byId.get(sectionId)?.fields ?? []).some((f) => f.id === fieldId) &&
    offered.has(`${sectionId}.${fieldId}`);

  const cases: [string, string, string][] = [
    ['uv', 'lambdaMax', 'the UV method is accepted on λmax being within 2 nm of the published value'],
    ['uv', 'filterRecovery', 'a filter that holds drug back biases every assay that follows it'],
    ['pre-materials', 'dscEnthalpy', 'the compatibility study compares a mixture against half this figure'],
    ['pre-compatibility', 'dscEnthalpy', 'the enthalpy comparison is a number, not a sentence'],
    ['pre-compatibility', 'bandShift', 'the 10 cm⁻¹ limit can only be judged against a measured shift'],
    ['pre-snf', 'snfCalcium', 'calcium is the ion that crosslinks the gellan'],
    ['pre-components', 'assayInterference', 'an excipient absorbing at λmax makes every content result too high'],
    ['eval-sol-gel', 'ph', 'the acceptance asks for pH unchanged through the titration'],
    ['eval-release', 'massBalance', 'release is accepted on a mass balance of 95–105 %'],
    ['eval-permeation', 'massBalance', 'permeation is accepted on a mass balance of 85–115 %'],
    ['eval-permeation', 'enhancement', 'the enhancement ratio is the comparison the permeation chapter rests on'],
    ['eval-mucoadhesion', 'contactArea', 'force cannot be compared with a paper that used a different probe'],
    ['eval-invivo', 'lloq', 'every reading below the quantitation limit is reported differently'],
    ['eval-invivo', 'aucExtrap', 'above about 20 % extrapolated, the sampling did not run long enough'],
    ['eval-stability', 'shotWeight', 'stability is accepted on shot weight within 10 % of time zero'],
    ['eval-stability', 'gelStrength', 'the acceptance asks for strength inside the agreed band'],

    // Found by reading what each step tells you to do, rather than by matching
    // box names against field names. Each of these was an instruction to measure
    // something with only a free-text box under it.
    ['pre-materials', 'meltFrom', 'a melting range is checked against 165\u2013170 \u00b0C, which needs two numbers'],
    ['pre-materials', 'meltTo', 'the end of melting is the half of the range that shows decomposition'],
    ['pre-ph', 'equilibriumPh', 'dissolving the salt of a base moves the buffer, and the curve belongs to the pH reached'],
    ['pre-irritation', 'tissueThickness', 'the step will not release a result until thickness is recorded'],
    ['eval-cast', 'insertionDepth', 'the acceptance asks for the difference between two geometries, as a number'],
    ['eval-cast', 'deviceAngle', 'deposition moves further on a few degrees than on most formulation changes'],
    ['eval-permeation', 'dose', 'the mass balance is a percentage of the dose, so without it it cannot be checked'],
    ['uv', 'robustWorst', 'robustness is judged on the condition that moved the result most'],
    ['pre-gellan', 'solViscosity', 'the lot-to-lot repeat is only a comparison if it records the same numbers'],
    ['pre-gellan', 'ph', 'the repeat measures pH as well, and had nowhere to put it'],
  ];

  for (const [section, field, why] of cases) {
    it(`${section} can record ${field}, because ${why}`, () => {
      expect(has(section, field)).toBe(true);
    });
  }
});
