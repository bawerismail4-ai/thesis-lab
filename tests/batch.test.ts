import { describe, expect, it } from 'vitest';
import {
  aliquotScheme,
  concKind,
  judgeWeighing,
  minimumWeight,
  readable,
  sheetText,
  weighRows,
  weighSheet,
  type Balance,
  type BatchIngredient,
} from '../src/calc/batch';

/** A four-place analytical balance, reading to 0.1 mg. */
const fourPlace: Balance = { readability: 0.1, name: 'Four-place analytical' };
/** The same, with its repeatability actually measured. */
const measured: Balance = { readability: 0.1, repeatabilitySd: 0.08, name: 'Four-place, calibrated' };
/** A two-place balance, reading to 10 mg. */
const twoPlace: Balance = { readability: 10, name: 'Two-place' };

describe('reading a unit', () => {
  it('knows the concentrations a formulation is written in', () => {
    expect(concKind('% w/v')).toBe('percentWV');
    expect(concKind('%w/v')).toBe('percentWV');
    expect(concKind('% w/w')).toBe('percentWW');
    expect(concKind('mg/mL')).toBe('mgPerMl');
    expect(concKind('g/L')).toBe('mgPerMl'); // the same number
    expect(concKind('mg/g')).toBe('mgPerG');
    expect(concKind('mg')).toBe('perBatch');
    expect(concKind('%')).toBe('percentWV');
  });

  it('refuses to guess at a unit it does not know', () => {
    expect(concKind('ppm')).toBe('unknown');
    expect(concKind('parts')).toBe('unknown');
    expect(concKind(undefined)).toBe('unknown');
  });
});

describe('turning a formulation into amounts', () => {
  const formula: BatchIngredient[] = [
    { name: 'Sumatriptan succinate', value: 2, unit: '% w/v', role: 'Drug' },
    { name: 'Gellan gum (low acyl)', value: 0.55, unit: '% w/v', role: 'Gelling polymer' },
    { name: 'Dodecyl maltoside', value: 0.125, unit: '% w/v', role: 'Permeation enhancer' },
    { name: 'Mannitol', value: 4.9, unit: '% w/v', role: 'Tonicity' },
  ];

  it('works out each mass for the batch size', () => {
    const rows = weighRows(formula, { amount: 50, unit: 'mL' });
    // 0.55 % w/v of 50 mL = 0.275 g = 275 mg
    expect(rows[1].mg).toBeCloseTo(275, 9);
    expect(rows[1].reads).toBe('275 mg');
    // 0.125 % w/v of 50 mL = 62.5 mg
    expect(rows[2].mg).toBeCloseTo(62.5, 9);
    // 2 % w/v of 50 mL = 1 g
    expect(rows[0].mg).toBeCloseTo(1000, 9);
    expect(rows[0].reads).toBe('1 g');
  });

  it('will not weigh a percentage w/v against a batch given as a mass', () => {
    const rows = weighRows(formula, { amount: 50, unit: 'g' });
    expect(rows[0].mg).toBeNull();
    expect(rows[0].problem).toMatch(/grams per 100 mL/);
  });

  it('says what it cannot read rather than inventing an amount', () => {
    const rows = weighRows([{ name: 'Mystery', value: 1, unit: 'ppm' }], { amount: 50, unit: 'mL' });
    expect(rows[0].mg).toBeNull();
    expect(rows[0].problem).toMatch(/does not know what "ppm" means/);
  });

  it('writes amounts the way a balance shows them', () => {
    expect(readable(1500)).toBe('1.5 g');
    expect(readable(62.5)).toBe('62.5 mg');
    expect(readable(0.4)).toBe('400 µg');
  });
});

describe('the minimum weight', () => {
  it('uses the 0.41d floor when repeatability has never been measured', () => {
    // 2000 x 0.41 x 0.1 mg = 82 mg, the textbook figure for a four-place balance.
    const m = minimumWeight(fourPlace);
    expect(m.usp).toBeCloseTo(82, 9);
    expect(m.use).toBeCloseTo(82, 9);
    expect(m.floored).toBe(true);
    expect(m.basis).toMatch(/most favourable figure/);
  });

  it('uses the measured repeatability once it is larger than the floor', () => {
    // 2000 x 0.08 mg = 160 mg
    const m = minimumWeight(measured);
    expect(m.usp).toBeCloseTo(160, 9);
    expect(m.floored).toBeUndefined();
    expect(m.basis).toMatch(/measured repeatability/);
  });

  it('will not let a repeatability smaller than the floor lower the answer', () => {
    const optimistic = minimumWeight({ readability: 0.1, repeatabilitySd: 0.001 });
    expect(optimistic.use).toBeCloseTo(82, 9);
    expect(optimistic.floored).toBe(true);
  });

  it('works out the classical rule, and obeys whichever is stricter', () => {
    // A Class A balance: 6 mg sensitivity requirement, 5 % allowed error = 120 mg.
    const classA: Balance = { readability: 1, sensitivityRequirement: 6 };
    const m = minimumWeight(classA);
    expect(m.classical).toBeCloseTo(120, 9);
    // USP on the same balance: 2000 x 0.41 x 1 mg = 820 mg, which is stricter.
    expect(m.usp).toBeCloseTo(820, 9);
    expect(m.use).toBeCloseTo(820, 9);
    expect(m.basis).toMatch(/stricter of the two/);
  });

  it('tightens as the allowed error tightens', () => {
    const at5 = minimumWeight({ readability: 1, sensitivityRequirement: 6 }, 0.05).classical!;
    const at1 = minimumWeight({ readability: 1, sensitivityRequirement: 6 }, 0.01).classical!;
    expect(at1).toBeCloseTo(at5 * 5, 6);
  });
});

describe('judging an amount against the balance', () => {
  it('passes an amount comfortably above the minimum', () => {
    const j = judgeWeighing(275, fourPlace);
    expect(j.verdict).toBe('fine');
    expect(j.relativeError).toBeLessThan(0.1);
  });

  it('flags an amount that only just clears it', () => {
    const j = judgeWeighing(100, fourPlace); // minimum 82 mg
    expect(j.verdict).toBe('tight');
    expect(j.line).toMatch(/not by much/);
  });

  it('refuses an amount below the minimum, and says what the error would be', () => {
    // 62.5 mg of DDM on a two-place balance: minimum 820 x 10 = 8.2 g.
    const j = judgeWeighing(62.5, twoPlace);
    expect(j.verdict).toBe('tooSmall');
    expect(j.line).toContain('BELOW');
    expect(j.relativeError).toBeGreaterThan(10);
  });
});

describe('the aliquot, for an amount too small to weigh', () => {
  it('builds a scheme whose every weighing clears the minimum', () => {
    const min = minimumWeight(fourPlace).use!; // 82 mg
    const a = aliquotScheme(10, fourPlace)!; // we need 10 mg
    expect(a.weigh).toBeCloseTo(min, 9);
    expect(a.takeAliquot).toBeGreaterThanOrEqual(min);
    expect(a.valid).toBe(true);
    // And the arithmetic has to actually deliver what was asked for.
    expect(a.delivers).toBeCloseTo(10, 9);
    expect(a.diluent).toBeCloseTo(a.diluteTo - a.weigh, 9);
  });

  it('carries the diluent into the batch, and says so', () => {
    const a = aliquotScheme(10, fourPlace, { diluentName: 'mannitol' })!;
    expect(a.steps.join(' ')).toMatch(/brings .* of mannitol into the batch/);
    expect(a.steps.join(' ')).toMatch(/Mix until it is even/);
  });

  it('offers nothing when the amount can simply be weighed', () => {
    expect(aliquotScheme(500, fourPlace)).toBeNull();
    expect(aliquotScheme(0, fourPlace)).toBeNull();
  });

  it('scales the dilution with how small the amount is', () => {
    const small = aliquotScheme(1, fourPlace)!;
    const bigger = aliquotScheme(40, fourPlace)!;
    expect(small.diluteTo).toBeGreaterThan(bigger.diluteTo);
    expect(small.delivers).toBeCloseTo(1, 9);
    expect(bigger.delivers).toBeCloseTo(40, 9);
  });
});

describe('the whole sheet', () => {
  const formula: BatchIngredient[] = [
    { name: 'Sumatriptan succinate', value: 2, unit: '% w/v' },
    { name: 'Gellan gum', value: 0.55, unit: '% w/v' },
    { name: 'Dodecyl maltoside', value: 0.125, unit: '% w/v' },
  ];

  it('warns to make up to volume at the end, not the start', () => {
    const s = weighSheet(formula, { amount: 50, unit: 'mL' }, fourPlace);
    expect(s.notes.join(' ')).toMatch(/not at the start/);
    expect(s.makeUpTo).toBe('Make up to 50 mL');
  });

  it('adds up what goes into the batch', () => {
    const s = weighSheet(formula, { amount: 50, unit: 'mL' }, fourPlace);
    expect(s.totalMg).toBeCloseTo(1000 + 275 + 62.5, 6);
  });

  it('gives an aliquot for every amount the balance cannot weigh', () => {
    const s = weighSheet(formula, { amount: 2, unit: 'mL' }, twoPlace);
    // On 2 mL: 40 mg, 11 mg and 2.5 mg, all far below 8.2 g.
    expect(Object.keys(s.aliquots).length).toBe(3);
    expect(s.notes.join(' ')).toMatch(/not the batch the design describes/);
  });

  it('says plainly when no balance was given', () => {
    const s = weighSheet(formula, { amount: 50, unit: 'mL' });
    expect(s.notes.join(' ')).toMatch(/No balance was given/);
    expect(Object.keys(s.judgements)).toHaveLength(0);
  });

  it('writes a sheet a person can take to the bench', () => {
    const s = weighSheet(formula, { amount: 50, unit: 'mL' }, fourPlace);
    const text = sheetText(s, 'Optimised batch F-opt');
    expect(text).toContain('Optimised batch F-opt');
    expect(text).toContain('Batch: 50 mL');
    expect(text).toContain('Gellan gum: 0.55 % w/v -> weigh 275 mg');
    expect(text).toContain('Make up to 50 mL');
  });
});
