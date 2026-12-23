import { describe, expect, it } from 'vitest';
import { enteringUnits } from '../src/ui/UnitEntry';

describe('offering to type a reading in another unit', () => {
  it('offers the other units of the same kind', () => {
    const ids = enteringUnits('mg').map((u) => u.id);
    expect(ids).toContain('g');
    expect(ids).toContain('µg');
    expect(ids).toContain('kg');
    expect(ids).not.toContain('mL');
  });

  it('offers %w/v beside mg/mL, because that conversion is exact', () => {
    // The one a formulation student does by hand most often.
    expect(enteringUnits('mg/mL').map((u) => u.id)).toContain('% w/v');
    expect(enteringUnits('% w/v').map((u) => u.id)).toContain('mg/mL');
  });

  it('offers nothing for a unit the app does not know', () => {
    // Rather than an inert dropdown beside every such number.
    expect(enteringUnits('arbitrary units')).toEqual([]);
    expect(enteringUnits(undefined)).toEqual([]);
    expect(enteringUnits('')).toEqual([]);
  });

  it('offers nothing where there is only one unit of that kind', () => {
    // A field in rpm has nothing to convert to, so it shows no control.
    expect(enteringUnits('rpm')).toEqual([]);
  });

  it('offers the temperature scales, which is where it earns its keep', () => {
    const ids = enteringUnits('°C').map((u) => u.id);
    expect(ids).toEqual(expect.arrayContaining(['°C', 'K', '°F']));
  });
});
