import { describe, expect, it } from 'vitest';
import { compareManyUnits, compareUnits } from '../src/calc/unitCheck';

describe('comparing the units of two things', () => {
  it('says nothing useful is wrong when they match', () => {
    expect(compareUnits('mg/mL', 'mg/mL').verdict).toBe('same');
    expect(compareUnits(undefined, undefined).verdict).toBe('same');
  });

  it('offers to convert when they measure the same thing', () => {
    const c = compareUnits('mg', 'g');
    expect(c.verdict).toBe('convertible');
    expect(c.convert?.(2500)).toBe(2.5);
    expect(c.message).toMatch(/can be put in the same unit/);
  });

  it('converts temperature correctly through the comparison', () => {
    const c = compareUnits('°C', 'K');
    expect(c.verdict).toBe('convertible');
    expect(c.convert?.(0)).toBeCloseTo(273.15, 9);
  });

  it('refuses, and says why, when they measure different things', () => {
    const c = compareUnits('mg', 'mL', ['the batch size', 'the volume made']);
    expect(c.verdict).toBe('mismatched');
    expect(c.convert).toBeUndefined();
    expect(c.message).toMatch(/batch size/);
    expect(c.message).toMatch(/different things/);
  });

  it('treats % w/v and mg/mL as the same thing written twice', () => {
    const c = compareUnits('% w/v', 'mg/mL');
    expect(c.verdict).toBe('convertible');
    expect(c.convert?.(0.5)).toBeCloseTo(5, 9);
  });

  it('will not pretend % w/w can be converted', () => {
    const c = compareUnits('% w/w', 'mg/mL');
    expect(c.verdict).toBe('mismatched');
    expect(c.message).toMatch(/density of the solution/);
  });

  it('admits it cannot tell when a unit was typed by hand', () => {
    // An honest "I do not know", not a refusal to work.
    const c = compareUnits('arbitrary units', 'mg');
    expect(c.verdict).toBe('unknown');
    expect(c.message).toMatch(/does not know/);
  });

  it('notices when one side has no unit at all', () => {
    const c = compareUnits('', 'mg', ['the reading', 'the target']);
    expect(c.verdict).toBe('unknown');
    expect(c.message).toMatch(/no unit/);
  });
});

describe('a set of columns about to be treated as one', () => {
  // The case that actually bites: five batches of release data, four in % and
  // one in mg, averaged into a mean that means nothing.
  it('is happy when every column is in the same unit', () => {
    const r = compareManyUnits([
      { name: 'F1', unit: '%' },
      { name: 'F2', unit: '%' },
      { name: 'F3', unit: '%' },
    ]);
    expect(r.verdict).toBe('same');
  });

  it('offers to put them in one unit when they only differ by scale', () => {
    const r = compareManyUnits([
      { name: 'F1', unit: 'mg' },
      { name: 'F2', unit: 'g' },
      { name: 'F3', unit: 'µg' },
    ]);
    expect(r.verdict).toBe('convertible');
    expect(r.units).toEqual(['mg', 'g', 'µg']);
  });

  it('calls out the one column that does not belong', () => {
    const r = compareManyUnits([
      { name: 'F1', unit: '%' },
      { name: 'F2', unit: '%' },
      { name: 'F3', unit: 'mg' },
    ]);
    expect(r.verdict).toBe('mismatched');
    expect(r.message).toMatch(/would give a number that means nothing/);
  });

  it('notices a column with no unit among columns that have one', () => {
    const r = compareManyUnits([
      { name: 'F1', unit: 'mg/mL' },
      { name: 'F2', unit: '' },
    ]);
    expect(r.verdict).toBe('unknown');
    expect(r.message).toMatch(/F2 has no unit/);
  });

  it('accepts % w/v mixed with mg/mL, which really is one thing', () => {
    const r = compareManyUnits([
      { name: 'gellan', unit: '% w/v' },
      { name: 'sumatriptan', unit: 'mg/mL' },
    ]);
    expect(r.verdict).toBe('convertible');
  });

  it('says nothing about an empty set, rather than inventing a complaint', () => {
    expect(compareManyUnits([]).verdict).toBe('same');
  });

  it('reads naturally with one, two and three names', () => {
    expect(compareManyUnits([{ name: 'a', unit: 'mg' }, { name: 'b', unit: '' }]).message)
      .toMatch(/^b has no unit/);
    const three = compareManyUnits([
      { name: 'a', unit: '' },
      { name: 'b', unit: '' },
      { name: 'c', unit: 'mg' },
    ]).message;
    expect(three).toMatch(/a and b have no unit/);
  });
});
