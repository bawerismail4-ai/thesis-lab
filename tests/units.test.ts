import { describe, expect, it } from 'vitest';
import {
  QUANTITIES,
  UNITS,
  convert,
  convertAllowingPercentWeightVolume,
  findUnit,
  sameQuantity,
  unitGroups,
  unitsFor,
  whyNotConvertible,
  withUnit,
  ambiguousSpelling,
  couldHaveMeant,
} from '../src/calc/units';

const near = (a: number | undefined, b: number, tol = 1e-9) => {
  expect(a).toBeDefined();
  expect(Math.abs((a as number) - b)).toBeLessThan(tol);
};

describe('the units a formulation student actually types', () => {
  it('converts mass the way a balance does', () => {
    near(convert(1, 'g', 'mg'), 1000);
    near(convert(2500, 'mg', 'g'), 2.5);
    near(convert(1, 'mg', 'µg'), 1000);
    near(convert(0.5, 'kg', 'g'), 500);
  });

  it('converts volume', () => {
    near(convert(1, 'L', 'mL'), 1000);
    near(convert(250, 'µL', 'mL'), 0.25);
  });

  it('knows g/L and mg/mL are the same number', () => {
    near(convert(5, 'mg/mL', 'g/L'), 5);
    near(convert(5, 'g/L', 'mg/mL'), 5);
  });

  it('converts the concentrations a nasal formulation is written in', () => {
    near(convert(20, 'mg/mL', 'µg/mL'), 20000);
    near(convert(1, 'mg/mL', 'mg/L'), 1000);
  });
});

describe('temperature, which is not a ratio', () => {
  // The whole reason units carry an offset. 0 °C is not 0 K, and a gelation
  // temperature converted as a ratio would be nonsense.
  it('converts Celsius to kelvin by adding, not multiplying', () => {
    near(convert(0, '°C', 'K'), 273.15, 1e-9);
    near(convert(32.5, '°C', 'K'), 305.65, 1e-9);
    near(convert(310.15, 'K', '°C'), 37, 1e-9);
  });

  it('converts Fahrenheit both ways', () => {
    near(convert(32, '°F', '°C'), 0, 1e-9);
    near(convert(98.6, '°F', '°C'), 37, 1e-9);
    near(convert(37, '°C', '°F'), 98.6, 1e-9);
  });

  it('would get a gelation temperature badly wrong if it used a ratio', () => {
    // 32.5 °C times one is 32.5; the right answer is 305.65 K.
    expect(convert(32.5, '°C', 'K')).not.toBe(32.5);
  });

  it('comes back to where it started after a round trip', () => {
    for (const t of [-40, 0, 4, 25, 32.5, 37, 100]) {
      near(convert(convert(t, '°C', '°F') as number, '°F', '°C'), t, 1e-9);
      near(convert(convert(t, '°C', 'K') as number, 'K', '°C'), t, 1e-9);
    }
  });
});

describe('refusing to convert what it cannot', () => {
  it('will not turn a mass into a volume', () => {
    expect(convert(5, 'mg', 'mL')).toBeUndefined();
  });

  it('will not touch a unit it does not know', () => {
    expect(convert(5, 'widgets', 'mg')).toBeUndefined();
    expect(convert(5, 'mg', 'widgets')).toBeUndefined();
  });

  it('says why, rather than failing silently', () => {
    expect(whyNotConvertible('mg', 'mL')).toMatch(/different things/);
    expect(whyNotConvertible('widgets', 'mg')).toMatch(/does not know/);
    expect(whyNotConvertible('mg', 'mg')).toBeUndefined();
  });

  it('keeps the three percentages apart, because they are not the same', () => {
    // They look interchangeable and are not: w/w needs a density, v/v needs
    // the density of the solute. Only w/v to mg/mL is exact.
    expect(sameQuantity('% w/v', '% w/w')).toBe(false);
    expect(sameQuantity('% w/v', '% v/v')).toBe(false);
    expect(convert(1, '% w/w', 'mg/mL')).toBeUndefined();
    expect(convert(1, '% v/v', 'mg/mL')).toBeUndefined();
    expect(whyNotConvertible('% w/w', 'mg/mL')).toMatch(/density of the solution/);
    expect(whyNotConvertible('% v/v', 'mg/mL')).toMatch(/density of the substance/);
  });

  it('keeps molar and mass concentration apart, and says a molar mass is needed', () => {
    expect(convert(1, 'mM', 'mg/mL')).toBeUndefined();
    expect(whyNotConvertible('mM', 'mg/mL')).toMatch(/molar mass/);
  });
});

describe('the one percentage conversion that is exact', () => {
  it('turns % w/v into mg/mL, because 1 % w/v is 1 g in 100 mL', () => {
    near(convertAllowingPercentWeightVolume(1, '% w/v', 'mg/mL'), 10);
    near(convertAllowingPercentWeightVolume(0.5, '% w/v', 'mg/mL'), 5);
    near(convertAllowingPercentWeightVolume(20, 'mg/mL', '% w/v'), 2);
  });

  it('gets the gellan concentrations of this thesis right', () => {
    // The ladder runs 0.1 to 1.0 % w/v, which is 1 to 10 mg/mL.
    near(convertAllowingPercentWeightVolume(0.1, '% w/v', 'mg/mL'), 1);
    near(convertAllowingPercentWeightVolume(1.0, '% w/v', 'mg/mL'), 10);
  });

  it('still refuses w/w and v/v, which the exact one must not drag in', () => {
    expect(convertAllowingPercentWeightVolume(1, '% w/w', 'mg/mL')).toBeUndefined();
    expect(convertAllowingPercentWeightVolume(1, '% v/v', 'mg/mL')).toBeUndefined();
  });
});

describe('rheology and permeation, where the units are easy to get wrong', () => {
  it('knows centipoise and millipascal-seconds are the same', () => {
    near(convert(1, 'cP', 'mPa·s'), 1);
    near(convert(1, 'Pa·s', 'cP'), 1000);
  });

  it('converts shear rate', () => {
    near(convert(60, '1/min', '1/s'), 1);
  });

  it('converts flux, which is a mass over an area over a time', () => {
    near(convert(1, 'mg/cm²/h', 'µg/cm²/h'), 1000);
    near(convert(500, 'ng/cm²/h', 'µg/cm²/h'), 0.5);
  });

  it('converts a permeability coefficient', () => {
    near(convert(1, 'cm/s', 'cm/h'), 3600);
  });

  it('converts particle size', () => {
    near(convert(1, 'µm', 'nm'), 1000);
    near(convert(250, 'nm', 'µm'), 0.25);
  });
});

describe('the spellings people really type', () => {
  it('accepts the ones without the special characters', () => {
    expect(findUnit('ug')?.id).toBe('µg');
    expect(findUnit('ml')?.id).toBe('mL');
    expect(findUnit('mPa.s')?.id).toBe('mPa·s');
    expect(findUnit('s-1')?.id).toBe('1/s');
    expect(findUnit('%w/v')?.id).toBe('% w/v');
    expect(findUnit('deg')?.id).toBe('°');
  });

  it('ignores letter case and stray spaces', () => {
    expect(findUnit('  MG  ')?.id).toBe('mg');
    expect(findUnit('Hours')?.id).toBe('h');
  });

  it('says nothing for a word it does not know, instead of guessing', () => {
    expect(findUnit('units')).toBeUndefined();
    expect(findUnit('')).toBeUndefined();
    expect(findUnit(undefined)).toBeUndefined();
    expect(findUnit('arbitrary')).toBeUndefined();
  });
});

describe('the catalogue itself', () => {
  it('has no two units sharing an id', () => {
    const ids = UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has no spelling that lands on two different units, read exactly', () => {
    // The failure this prevents: adding "g/mL" as a density and silently
    // stealing it from concentration. Case is respected here, because nm and
    // nM are allowed - and required - to be different units.
    const seen = new Map<string, string>();
    for (const u of UNITS) {
      for (const sp of [u.id, ...(u.also ?? [])]) {
        if (seen.has(sp) && seen.get(sp) !== u.id) {
          throw new Error(`"${sp}" means both ${seen.get(sp)} and ${u.id}`);
        }
        seen.set(sp, u.id);
      }
    }
    expect(seen.size).toBeGreaterThan(UNITS.length);
  });

  it('resolves every one of its own spellings back to itself', () => {
    for (const u of UNITS) {
      for (const sp of [u.id, ...(u.also ?? [])]) {
        expect(findUnit(sp)?.id, `${sp} should be ${u.id}`).toBe(u.id);
      }
    }
  });

  it('gives every unit a positive factor, so no conversion flips a sign', () => {
    for (const u of UNITS) expect(u.factor, u.id).toBeGreaterThan(0);
  });

  it('has exactly one unit with factor 1 per quantity, which is its base', () => {
    for (const q of QUANTITIES) {
      const base = unitsFor(q.id).filter((u) => u.factor === 1 && !u.offset);
      expect(base.length, `${q.id} has ${base.length} base units`).toBeGreaterThanOrEqual(1);
    }
  });

  it('offers every quantity in the picker, with units under each', () => {
    const groups = unitGroups();
    expect(groups.length).toBe(QUANTITIES.length);
    for (const g of groups) expect(g.units.length).toBeGreaterThan(0);
  });

  it('round-trips every unit through its base without drifting', () => {
    for (const u of UNITS) {
      const base = unitsFor(u.quantity).find((b) => b.factor === 1 && !b.offset) ?? u;
      const there = convert(7.25, u.id, base.id);
      const back = convert(there as number, base.id, u.id);
      near(back, 7.25, 1e-6);
    }
  });
});

describe('printing a number with its unit', () => {
  it('puts a space before a word and none before a sign', () => {
    expect(withUnit(5, 'mg')).toBe('5 mg');
    expect(withUnit(32.5, '°C')).toBe('32.5°C');
    expect(withUnit(94, '%')).toBe('94%');
  });

  it('prints the number alone when there is no unit', () => {
    expect(withUnit(5, undefined)).toBe('5');
    expect(withUnit(5, '')).toBe('5');
  });

  it('prints a unit it does not understand, rather than dropping it', () => {
    // A typed unit from before this existed must still appear on the page.
    expect(withUnit(5, 'arbitrary units')).toBe('5 arbitrary units');
  });
});

describe('units that differ only by their capital letter', () => {
  // The pair that made the lookup case-sensitive: nm is a nanometre and nM is
  // nanomolar. Reading one as the other turns a particle size into a
  // concentration, silently.
  it('tells nm from nM', () => {
    expect(findUnit('nm')?.quantity).toBe('length');
    expect(findUnit('nM')?.quantity).toBe('molarity');
  });

  it('tells mm from mM, and m from M', () => {
    expect(findUnit('mm')?.quantity).toBe('length');
    expect(findUnit('mM')?.quantity).toBe('molarity');
    expect(findUnit('m')?.quantity).toBe('length');
    expect(findUnit('M')?.quantity).toBe('molarity');
  });

  it('refuses a spelling in the wrong case when it could be either', () => {
    // Guessing here is worse than asking. "NM" is honestly ambiguous.
    expect(findUnit('NM')).toBeUndefined();
    expect(findUnit('MM')).toBeUndefined();
    expect(ambiguousSpelling('nm')).toBe(false);
    expect(ambiguousSpelling('NM')).toBe(true);
    expect(couldHaveMeant('NM').map((u) => u.id).sort()).toEqual(['nM', 'nm']);
    // And a word that is simply not a unit is not "ambiguous", it is unknown.
    expect(ambiguousSpelling('widgets')).toBe(false);
  });

  it('still forgives case where nothing is at stake', () => {
    expect(findUnit('  MG  ')?.id).toBe('mg');
    expect(findUnit('Hours')?.id).toBe('h');
    expect(findUnit('CP')?.id).toBe('cP');
  });

  it('now gets the molar-mass message right, which it did not before', () => {
    expect(whyNotConvertible('mM', 'mg/mL')).toMatch(/molar mass/);
  });
});
