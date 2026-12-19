// The worked examples here come from standard pharmaceutics textbooks
// (Martin's Physical Pharmacy, Ansel's Pharmaceutical Calculations) and from
// arithmetic done by hand, not from this code.

import { describe, expect, it } from 'vitest';
import {
  cellArea,
  cumulativeRelease,
  entrapment,
  eValueFromFreezingPoint,
  eValueFromLiso,
  microgramsPerMlToMicromolar,
  micromolarToMicrogramsPerMl,
  mucoadhesion,
  osmolarity,
  permeation,
  serialDilution,
  sprayDose,
  tonicityByEValue,
  tonicityByFreezingPoint,
} from '../src/calc/nasal';

describe('tonicity', () => {
  it('matches the textbook ephedrine sulfate example', () => {
    // 30 mL of 1 % w/v ephedrine sulfate, E = 0.23 → add 0.201 g NaCl
    const r = tonicityByEValue([{ name: 'Ephedrine sulfate', percent: 1, eValue: 0.23 }], 30)!;
    expect(r.equivalentNacl).toBeCloseTo(0.069, 10);
    expect(r.neededNacl).toBeCloseTo(0.27, 10);
    expect(r.addNacl).toBeCloseTo(0.201, 10);
    expect(r.addPercent).toBeCloseTo(0.67, 10);
    expect(r.note).toContain('Hypotonic');
  });

  it('adds up several ingredients', () => {
    const r = tonicityByEValue(
      [
        { name: 'Drug', percent: 0.5, eValue: 0.2 },
        { name: 'Benzalkonium chloride', percent: 0.02, eValue: 0.16 },
        { name: 'Sodium chloride', percent: 0.3, eValue: 1 },
      ],
      100,
    )!;
    // 0.5×0.2 + 0.02×0.16 + 0.3×1 = 0.1 + 0.0032 + 0.3 = 0.4032 g
    expect(r.equivalentNacl).toBeCloseTo(0.4032, 10);
    expect(r.addNacl).toBeCloseTo(0.4968, 10);
    expect(r.tonicity).toBeCloseTo(0.448, 3);
  });

  it('says when a solution is already hypertonic', () => {
    const r = tonicityByEValue([{ name: 'Sodium chloride', percent: 1.5, eValue: 1 }], 10)!;
    expect(r.addNacl).toBeLessThan(0);
    expect(r.tonicity).toBeCloseTo(1.6667, 4);
    expect(r.note).toContain('hypertonic');
  });

  it('gives the same answer by the freezing-point method', () => {
    // 1 % w/v ephedrine sulfate depresses the freezing point by 0.13 °C
    const r = tonicityByFreezingPoint([0.13], 30)!;
    expect(r.percent).toBeCloseTo(0.6724, 4); // (0.52 − 0.13) / 0.58
    expect(r.grams).toBeCloseTo(0.2017, 4); // the same 0.201 g as the E-value method
  });

  it('converts a freezing point into a sodium chloride equivalent', () => {
    expect(eValueFromFreezingPoint(0.58)).toBeCloseTo(1, 10); // sodium chloride itself
    expect(eValueFromFreezingPoint(0.13)).toBeCloseTo(0.2241, 4); // ephedrine sulfate, table value 0.23
  });

  it('works the equivalent out from molecular weight and Liso', () => {
    expect(eValueFromLiso(58.44, 3.4)).toBeCloseTo(0.989, 3); // sodium chloride, should be ~1
    expect(eValueFromLiso(180.16, 1.9)).toBeCloseTo(0.1793, 4); // glucose, table value 0.18
  });

  it('computes osmolarity of normal saline', () => {
    const r = osmolarity([{ name: 'Sodium chloride', gramsPerLitre: 9, molecularWeight: 58.44, particles: 2 }]);
    expect(r.total).toBeCloseTo(308.0, 1); // the 308 mOsm/L on a saline bag
    expect(r.note).toContain('isotonic');
  });

  it('warns about a hypertonic formulation', () => {
    const r = osmolarity([
      { name: 'Sodium chloride', gramsPerLitre: 9, molecularWeight: 58.44, particles: 2 },
      { name: 'Mannitol', gramsPerLitre: 50, molecularWeight: 182.17, particles: 1 },
    ]);
    expect(r.total).toBeCloseTo(582.5, 1);
    expect(r.note).toContain('hypertonic');
  });
});

describe('spray dosing', () => {
  it('works out what one actuation delivers', () => {
    const r = sprayDose({ concentrationMgPerMl: 10, volumePerActuationUl: 100, wantedDoseMg: 2, fillVolumeMl: 5, primingActuations: 4 })!;
    expect(r.perActuation).toBeCloseTo(1, 10); // 10 mg/mL × 0.1 mL
    expect(r.actuationsNeeded).toBeCloseTo(2, 10);
    expect(r.actuationsPerBottle).toBeCloseTo(46, 10); // 50 sprays less 4 for priming
    expect(r.dosesPerBottle).toBe(23);
    expect(r.note).toContain('within what a nostril holds');
  });

  it('flags a dose too large for the nose', () => {
    const r = sprayDose({ concentrationMgPerMl: 1, volumePerActuationUl: 140, wantedDoseMg: 1.4, nostrils: 1 })!;
    expect(r.actuationsNeeded).toBeCloseTo(10, 6);
    expect(r.note).toContain('above the roughly 150 µL');
  });

  it('suggests the concentration that gives whole sprays', () => {
    const r = sprayDose({ concentrationMgPerMl: 7, volumePerActuationUl: 100, wantedDoseMg: 2 })!;
    expect(r.actuationsNeeded).toBeCloseTo(2.857, 3);
    // three sprays of 100 µL for 2 mg needs 6.667 mg/mL
    expect(r.concentrationForWholeSprays).toBeCloseTo(6.6667, 4);
  });
});

describe('nanoparticle entrapment', () => {
  it('computes entrapment efficiency from the free drug', () => {
    const r = entrapment({ totalDrug: 50, freeDrug: 8.5, carrierMass: 200 })!;
    expect(r.entrappedDrug).toBeCloseTo(41.5, 10);
    expect(r.entrapmentEfficiency).toBeCloseTo(83, 10);
    expect(r.drugLoading).toBeCloseTo((41.5 / 241.5) * 100, 10);
  });

  it('uses the pellet result when that is what was measured', () => {
    const r = entrapment({ totalDrug: 100, measuredEntrappedDrug: 72, recoveredParticleMass: 450, theoreticalParticleMass: 600 })!;
    expect(r.entrapmentEfficiency).toBeCloseTo(72, 10);
    expect(r.drugLoading).toBeCloseTo(16, 10);
    expect(r.yieldPercent).toBeCloseTo(75, 10);
  });

  it('points out an impossible result', () => {
    const r = entrapment({ totalDrug: 50, freeDrug: -2 })!;
    expect(r.entrapmentEfficiency).toBeGreaterThan(100);
    expect(r.note).toContain('under-measured');
  });
});

describe('mucoadhesion', () => {
  it('turns a detachment weight into force and stress', () => {
    const r = mucoadhesion({ weightGrams: 5.2, contactAreaCm2: 2 })!;
    expect(r.forceN).toBeCloseTo((5.2 / 1000) * 9.80665, 12);
    expect(r.forceN).toBeCloseTo(0.050995, 6);
    expect(r.stressNPerCm2).toBeCloseTo(0.0254975, 6);
    expect(r.stressPa).toBeCloseTo(254.9729, 4); // 0.050995 N over 2 cm² = 0.0002 m²
  });

  it('adds the work of adhesion when the travel is known', () => {
    const r = mucoadhesion({ weightGrams: 5.2, contactAreaCm2: 2, travelMm: 3 })!;
    expect(r.workMilliJoule).toBeCloseTo((0.050994580000000005 * 0.003 * 1000) / 2, 8);
    expect(r.workPerArea).toBeCloseTo(r.workMilliJoule! / 2, 10);
    expect(r.note).toContain('Work of adhesion');
  });
});

describe('release studies', () => {
  it('puts back the drug carried away in the samples', () => {
    // calibration: A = 0.05 × C (µg/mL); 50 mL vessel, 5 mL sampled, 10 mg dose
    const r = cumulativeRelease({
      points: [
        { time: 1, absorbance: 0.5 },
        { time: 2, absorbance: 0.9 },
        { time: 4, absorbance: 1.2 },
      ],
      slope: 0.05,
      vesselVolumeMl: 50,
      sampleVolumeMl: 5,
      doseMg: 10,
    })!;
    // hour 1: C = 10 µg/mL → 0.5 mg in the vessel, nothing carried away yet
    expect(r.rows[0].concentration).toBeCloseTo(10, 10);
    expect(r.rows[0].amountInVessel).toBeCloseTo(0.5, 10);
    expect(r.rows[0].cumulativeAmount).toBeCloseTo(0.5, 10);
    expect(r.rows[0].cumulativePercent).toBeCloseTo(5, 10);
    // hour 2: C = 18 → 0.9 mg present, plus 10 µg/mL × 5 mL = 0.05 mg taken at hour 1
    expect(r.rows[1].cumulativeAmount).toBeCloseTo(0.95, 10);
    expect(r.rows[1].cumulativePercent).toBeCloseTo(9.5, 10);
    // hour 4: C = 24 → 1.2 mg, plus 0.05 + (18 × 5 µg = 0.09) = 0.14 mg
    expect(r.rows[2].cumulativeAmount).toBeCloseTo(1.34, 10);
    expect(r.rows[2].cumulativePercent).toBeCloseTo(13.4, 10);
  });

  it('honours the dilution factor and the intercept', () => {
    const r = cumulativeRelease({
      points: [{ time: 1, absorbance: 0.3, dilution: 10 }],
      slope: 0.05,
      intercept: 0.01,
      vesselVolumeMl: 20,
      sampleVolumeMl: 2,
      doseMg: 5,
    })!;
    expect(r.rows[0].concentration).toBeCloseTo(58, 10); // (0.3 − 0.01)/0.05 × 10
    expect(r.rows[0].amountInVessel).toBeCloseTo(1.16, 10);
  });

  it('warns when the total runs past 105 %', () => {
    const r = cumulativeRelease({
      points: [{ time: 1, absorbance: 2 }],
      slope: 0.05,
      vesselVolumeMl: 50,
      sampleVolumeMl: 5,
      doseMg: 1,
    })!;
    expect(r.note).toContain('check the calibration slope');
  });
});

describe('the diffusion cell', () => {
  it('computes the open area from the bore', () => {
    expect(cellArea(1.5)).toBeCloseTo(1.7671458676442586, 12);
    expect(cellArea(0.9)).toBeCloseTo(0.6361725123519331, 12);
  });

  it('finds flux, lag time and permeability from a straight run', () => {
    // amount per cm² = 20 × (t − 0.5), so flux 20, lag 0.5 h
    const area = 2;
    const times = [1, 2, 3, 4, 5, 6];
    const amounts = times.map((t) => 20 * (t - 0.5) * area);
    const r = permeation({ times, cumulativeAmount: amounts, areaCm2: area, donorConcentration: 1000, membraneThicknessCm: 0.05 })!;
    expect(r.flux).toBeCloseTo(20, 10);
    expect(r.lagTime).toBeCloseTo(0.5, 10);
    expect(r.r2).toBeCloseTo(1, 12);
    expect(r.permeability).toBeCloseTo(0.02, 12);
    expect(r.diffusionCoefficient).toBeCloseTo((0.05 * 0.05) / (6 * 0.5), 12);
  });

  it('ignores the points before the plot is straight', () => {
    const area = 1;
    const times = [0.5, 1, 2, 3, 4, 5];
    const amounts = [0.2, 0.4, 15, 35, 55, 75]; // the first two are still the lag
    const all = permeation({ times, cumulativeAmount: amounts, areaCm2: area })!;
    const straight = permeation({ times, cumulativeAmount: amounts, areaCm2: area, fromTime: 2 })!;
    expect(straight.flux).toBeCloseTo(20, 10);
    expect(straight.r2).toBeGreaterThan(all.r2);
  });

  it('gives the enhancement ratio against a control', () => {
    const r = permeation({
      times: [1, 2, 3],
      cumulativeAmount: [10, 20, 30],
      areaCm2: 1,
      controlFlux: 4,
    })!;
    expect(r.flux).toBeCloseTo(10, 10);
    expect(r.enhancementRatio).toBeCloseTo(2.5, 10);
  });
});

describe('serial dilution', () => {
  it('plans each step from the one before', () => {
    const r = serialDilution({ stock: 100, targets: [50, 25, 10, 5], volumeMl: 10 })!;
    expect(r.steps).toHaveLength(4);
    expect(r.steps[0].takeMl).toBeCloseTo(5, 10); // 50 from 100 in 10 mL
    expect(r.steps[1].fromConcentration).toBe(50);
    expect(r.steps[1].takeMl).toBeCloseTo(5, 10); // 25 from 50
    expect(r.steps[2].takeMl).toBeCloseTo(4, 10); // 10 from 25
    expect(r.steps[3].diluentMl).toBeCloseTo(5, 10); // 5 from 10
  });

  it('can make every standard straight from the stock', () => {
    const r = serialDilution({ stock: 100, targets: [50, 25, 10], volumeMl: 10, fromStockEachTime: true })!;
    expect(r.steps.every((s) => s.fromConcentration === 100)).toBe(true);
    expect(r.steps[2].takeMl).toBeCloseTo(1, 10);
  });

  it('warns about a step too small to pipette', () => {
    const r = serialDilution({ stock: 1000, targets: [1], volumeMl: 10, fromStockEachTime: true })!;
    expect(r.steps[0].takeMl).toBeCloseTo(0.01, 10);
    expect(r.note).toContain('under 50 µL');
  });
});

describe('unit conversions', () => {
  it('converts between µg/mL and µM with the molecular weight', () => {
    // caffeine, MW 194.19: 100 µg/mL = 514.96 µM
    expect(microgramsPerMlToMicromolar(100, 194.19)).toBeCloseTo(514.96, 2);
    expect(micromolarToMicrogramsPerMl(514.96, 194.19)).toBeCloseTo(100, 3);
  });

  it('comes back to where it started', () => {
    const there = microgramsPerMlToMicromolar(37.5, 325.8);
    expect(micromolarToMicrogramsPerMl(there, 325.8)).toBeCloseTo(37.5, 10);
  });
});
