import { describe, expect, it } from 'vitest';
import { enteringUnits } from '../src/ui/UnitEntry';
import { convertAllowingPercentWeightVolume } from '../src/calc/units';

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

describe('units on a series field', () => {
  // The grid stores through the same conversion the single-number box uses;
  // these check the rule rather than the React, which the browser suite covers.
  const store = (n: number | null, from: string | undefined, to: string | undefined) =>
    n === null ? null : from === to ? n : (convertAllowingPercentWeightVolume(n, from, to) ?? n);

  it('converts the time column and the readings separately', () => {
    // A dissolution run: minutes against per cent, so one shared unit would
    // be wrong for whichever column it was not chosen for.
    expect(store(0.5, 'h', 'min')).toBe(30);
    expect(store(12, 'mg/mL', 'ug/mL')).toBe(12000);
  });

  it('leaves a reading alone when the unit is the field\u2019s own', () => {
    expect(store(37, '\u00b0C', '\u00b0C')).toBe(37);
  });

  it('keeps an empty cell empty', () => {
    expect(store(null, 'h', 'min')).toBeNull();
  });

  it('stores what a Fahrenheit thermometer showed as the Celsius the field keeps', () => {
    expect(store(98.6, '\u00b0F', '\u00b0C')).toBeCloseTo(37, 6);
  });

  it('keeps the typed number when the two units cannot be converted', () => {
    // Better a number in the wrong unit, which a person can see and fix, than
    // a silent zero or a blank where their reading was.
    expect(store(5, 'mg', 'mL')).toBe(5);
  });

  it('offers nothing when a field has no unit to convert from', () => {
    expect(enteringUnits(undefined)).toEqual([]);
    expect(enteringUnits('g or mL')).toEqual([]);
  });
});
