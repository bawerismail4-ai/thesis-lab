import { describe, expect, it } from 'vitest';
import {
  BUFFER_RECIPES,
  dilution,
  flux,
  massForMolarity,
  massForPercent,
  mgPerMlToPercent,
  percentFromMass,
  percentOfLabel,
  percentToMgPerMl,
  permeabilityCoefficient,
  saltAcidRatio,
  scaleRecipe,
  stockDilution,
} from '../src/calc/calculators';

describe('dilution C1V1 = C2V2', () => {
  it('finds the missing volume', () => {
    // 10 mg/mL stock, 5 mL → 2 mg/mL: final volume 25 mL
    expect(dilution({ c1: 10, v1: 5, c2: 2 })).toBeCloseTo(25, 10);
  });
  it('finds the missing concentration', () => {
    expect(dilution({ c1: 10, v1: 5, v2: 25 })).toBeCloseTo(2, 10);
    expect(dilution({ c2: 2, v2: 25, v1: 5 })).toBeCloseTo(10, 10);
  });
  it('finds the stock volume needed', () => {
    expect(dilution({ c2: 0.5, v2: 100, c1: 10 })).toBeCloseTo(5, 10);
  });
  it('refuses impossible or incomplete input', () => {
    expect(dilution({ c1: 10, v1: 5, c2: 0 })).toBeNull();
    expect(dilution({ c1: 10 })).toBeNull();
  });
});

describe('percentages and strengths', () => {
  it('mass for a % w/w preparation', () => {
    // 18 % w/w poloxamer in a 50 g batch = 9 g
    expect(massForPercent(18, 50)).toBeCloseTo(9, 10);
    expect(massForPercent(0.5, 100)).toBeCloseTo(0.5, 10);
  });
  it('percentage from a mass', () => {
    expect(percentFromMass(9, 50)).toBeCloseTo(18, 10);
    expect(Number.isNaN(percentFromMass(1, 0))).toBe(true);
  });
  it('converts % w/v to mg/mL and back', () => {
    expect(percentToMgPerMl(0.5)).toBeCloseTo(5, 10);
    expect(mgPerMlToPercent(20)).toBeCloseTo(2, 10);
  });
  it('mass for a molar solution', () => {
    // 0.1 M NaCl (MW 58.44) in 0.5 L = 2.922 g
    expect(massForMolarity(0.1, 0.5, 58.44)).toBeCloseTo(2.922, 6);
  });
  it('drug content against the label amount', () => {
    expect(percentOfLabel(4.91, 5)).toBeCloseTo(98.2, 6);
  });
});

describe('buffers', () => {
  it('Henderson–Hasselbalch ratio', () => {
    expect(saltAcidRatio(7.4, 7.4)).toBeCloseTo(1, 10);
    expect(saltAcidRatio(5.4, 4.4)).toBeCloseTo(10, 10);
  });
  it('scales a recipe to the volume wanted', () => {
    const snf = BUFFER_RECIPES.find((r) => r.id === 'snf')!;
    const parts = scaleRecipe(snf, 500);
    expect(parts[0].name).toContain('Sodium chloride');
    expect(parts[0].grams).toBeCloseTo(4.385, 6); // half of 8.77 g/L
    expect(scaleRecipe(snf, 1000)[1].grams).toBeCloseTo(2.98, 10);
    expect(scaleRecipe(snf, 250)[2].grams).toBeCloseTo(0.1475, 6);
  });
  it('every built-in recipe has components and instructions', () => {
    for (const r of BUFFER_RECIPES) {
      expect(r.perLitre.length).toBeGreaterThan(0);
      expect(r.finish.length).toBeGreaterThan(10);
      for (const p of r.perLitre) expect(p.gramsPerLitre).toBeGreaterThan(0);
    }
  });
});

describe('stock dilution', () => {
  it('splits into stock and diluent', () => {
    expect(stockDilution(100, 20, 50)).toEqual({ stock: 10, diluent: 40 });
  });
  it('refuses a wanted strength above the stock', () => {
    expect(stockDilution(10, 20, 50)).toBeNull();
    expect(stockDilution(0, 5, 50)).toBeNull();
  });
});

describe('permeation', () => {
  it('flux per area per hour and permeability', () => {
    // 1200 µg through 1.5 cm² in 8 h = 100 µg/cm²/h
    expect(flux(1200, 1.5, 8)).toBeCloseTo(100, 10);
    // flux 100 µg/cm²/h with donor 5000 µg/mL → 0.02 cm/h
    expect(permeabilityCoefficient(100, 5000)).toBeCloseTo(0.02, 10);
    expect(Number.isNaN(flux(10, 0, 5))).toBe(true);
  });
});
