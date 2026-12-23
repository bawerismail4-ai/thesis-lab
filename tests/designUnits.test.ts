import { describe, expect, it } from 'vitest';
import { designUnitNotes, unitSummary } from '../src/calc/designUnits';

const gellan = { name: 'Gellan gum', unit: '%w/v', low: 0.1, high: 1.0 };
const ddm = { name: 'DDM', unit: '%w/v', low: 0.1, high: 0.5 };
const gelTemp = { name: 'Gelation temperature', unit: '\u00b0C' };
const visc = { name: 'Viscosity', unit: 'mPa\u00b7s' };

describe('a design whose units are all real', () => {
  it('has nothing to say about it', () => {
    expect(designUnitNotes([gellan, ddm], [gelTemp, visc])).toEqual([]);
    expect(unitSummary([])).toMatch(/Every factor and response carries a unit/);
  });
});

describe('a response with no unit', () => {
  it('is reported, because the confirmation batch compares two numbers', () => {
    const n = designUnitNotes([gellan], [{ name: 'Gelation temperature' }]);
    expect(n).toHaveLength(1);
    expect(n[0].where).toBe('response');
    expect(n[0].state).toBe('missing');
    expect(n[0].message).toMatch(/neither can be checked against the other/);
  });
});

describe('a factor with no unit', () => {
  it('is reported, but allows that some factors genuinely have none', () => {
    // Mixing order, or a yes/no, is a real factor with no unit.
    const n = designUnitNotes([{ name: 'Mixing order', low: 0, high: 1 }], [gelTemp]);
    expect(n).toHaveLength(1);
    expect(n[0].message).toMatch(/then this is correct and can be ignored/);
  });
});

describe('a unit the app does not recognise', () => {
  it('is caught on a factor', () => {
    // "percent" itself IS recognised - the catalogue carries it as a
    // spelling of %. This is a spelling that is not.
    const n = designUnitNotes([{ ...gellan, unit: 'w/v percent' }], [gelTemp]);
    expect(n[0].state).toBe('unknown');
    expect(n[0].message).toMatch(/does not recognise as a unit/);
  });

  it('accepts the long spellings a person actually types', () => {
    for (const u of ['percent', 'per cent', 'percentage', 'mg/ml', 'ug/mL', 'degC', 'deg C', 'centigrade']) {
      const n = designUnitNotes([{ name: 'X', unit: u }], []);
      expect(n.filter((x) => x.state === 'unknown')).toEqual([]);
    }
  });

  it('is caught on a response', () => {
    const n = designUnitNotes([gellan], [{ name: 'Viscosity', unit: 'centipoise units' }]);
    expect(n[0].state).toBe('unknown');
  });
});

describe('a range that cannot be what it says it is', () => {
  it('catches a percentage over 100', () => {
    const n = designUnitNotes([{ name: 'Gellan', unit: '%w/v', low: 10, high: 150 }], []);
    expect(n[0].state).toBe('impossible');
    expect(n[0].message).toMatch(/A percentage outside 0 to 100 is not a percentage/);
  });

  it('catches a negative mass', () => {
    const n = designUnitNotes([{ name: 'Drug', unit: 'mg', low: -5, high: 20 }], []);
    expect(n[0].state).toBe('impossible');
    expect(n[0].message).toMatch(/no negative/);
  });

  it('catches a factor that does not vary', () => {
    const n = designUnitNotes([{ name: 'Gellan', unit: '%w/v', low: 0.5, high: 0.5 }], []);
    expect(n[0].state).toBe('impossible');
    expect(n[0].message).toMatch(/not varying and the design cannot learn anything/);
  });

  it('allows a negative temperature, because there is such a thing', () => {
    expect(designUnitNotes([{ name: 'Storage', unit: '\u00b0C', low: -20, high: 40 }], [])).toEqual([]);
  });

  it('reports the impossible range instead of the unit, not both', () => {
    // One problem per factor: the first thing to fix.
    const n = designUnitNotes([{ name: 'X', unit: '%w/v', low: 0, high: 400 }], []);
    expect(n).toHaveLength(1);
  });

  it('says nothing when a range is missing altogether', () => {
    expect(designUnitNotes([{ name: 'X', unit: 'mg' }], [])).toEqual([]);
  });
});

describe('the summary line', () => {
  it('leads with an impossible range over a missing unit', () => {
    const n = designUnitNotes(
      [{ name: 'A', unit: '%w/v', low: 0, high: 300 }, { name: 'B' }],
      [{ name: 'C' }],
    );
    expect(n[0].state).toBe('impossible');
    expect(unitSummary(n)).toMatch(/does not make sense in the unit/);
  });

  it('counts what needs a unit otherwise', () => {
    const n = designUnitNotes([{ name: 'B' }], [{ name: 'C' }]);
    expect(unitSummary(n)).toMatch(/2 need a unit/);
  });
});
