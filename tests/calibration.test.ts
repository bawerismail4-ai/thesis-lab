import { describe, expect, it } from 'vitest';
import {
  MAX_STANDARDS,
  evenLevels,
  fitCalibration,
  judgeLinearity,
  lackOfFit,
  levelSpread,
  planAliquots,
  stockWeight,
  type CalPoint,
} from '../src/calc/calibration';

/** A perfectly straight line, so the arithmetic can be checked by hand. */
function exact(slope: number, intercept: number, concs: number[], reps = 1): CalPoint[] {
  return concs.map((c) => ({ conc: c, readings: Array.from({ length: reps }, () => slope * c + intercept) }));
}

describe('fitting a calibration curve', () => {
  it('recovers a line it was given exactly', () => {
    const cal = fitCalibration(exact(0.042, 0.0, [2, 4, 6, 8, 10]))!;
    expect(cal.slope).toBeCloseTo(0.042, 10);
    expect(cal.intercept).toBeCloseTo(0, 10);
    expect(cal.r2).toBeCloseTo(1, 10);
    expect(cal.residualSd).toBeCloseTo(0, 10);
  });

  it('agrees with the textbook least-squares answer on data worked by hand', () => {
    // (1,3) (2,5) (3,8) (4,9) (5,12). Means x=3, y=7.4.
    // Sxx = 4+1+0+1+4 = 10.
    // Sxy = (-2)(-4.4)+(-1)(-2.4)+0+(1)(1.6)+(2)(4.6) = 22, so slope = 2.2
    // and intercept = 7.4 - 2.2*3 = 0.8.
    // Syy = 19.36+5.76+0.36+2.56+21.16 = 49.2, so r2 = 484/492 = 0.983739...
    const pts: CalPoint[] = [
      { conc: 1, readings: [3] },
      { conc: 2, readings: [5] },
      { conc: 3, readings: [8] },
      { conc: 4, readings: [9] },
      { conc: 5, readings: [12] },
    ];
    const cal = fitCalibration(pts)!;
    expect(cal.slope).toBeCloseTo(2.2, 10);
    expect(cal.intercept).toBeCloseTo(0.8, 10);
    expect(cal.r2).toBeCloseTo(484 / 492, 10);
    expect(cal.n).toBe(5);
    expect(cal.levels).toBe(5);
  });

  it('fits every reading, not the level means', () => {
    // Fitting means would throw away the spread and claim a perfect fit.
    const pts: CalPoint[] = [
      { conc: 1, readings: [1.9, 2.1] },
      { conc: 2, readings: [3.8, 4.2] },
      { conc: 3, readings: [5.9, 6.1] },
    ];
    const cal = fitCalibration(pts)!;
    expect(cal.n).toBe(6);
    expect(cal.levels).toBe(3);
    expect(cal.residualSd).toBeGreaterThan(0);
  });

  it('refuses to fit a line through too little', () => {
    expect(fitCalibration([{ conc: 1, readings: [1] }, { conc: 2, readings: [2] }])).toBeNull();
    // Three readings at one concentration is not a calibration.
    expect(fitCalibration([{ conc: 5, readings: [1, 2, 3] }])).toBeNull();
  });

  it('leaves out a level marked excluded, without deleting it', () => {
    const pts: CalPoint[] = [
      ...exact(0.05, 0, [2, 4, 6, 8]),
      { conc: 10, readings: [0.9], excluded: true, why: 'cuvette scratched' },
    ];
    const cal = fitCalibration(pts)!;
    expect(cal.levels).toBe(4);
    expect(cal.range[1]).toBe(8);
    expect(cal.slope).toBeCloseTo(0.05, 10);
  });

  it('writes the equation the way it goes into a thesis', () => {
    expect(fitCalibration(exact(0.0421, 0.0032, [2, 4, 6, 8]))!.equation).toMatch(/^A = 0\.0421 C \+ 0\.0032$/);
    expect(fitCalibration(exact(0.04, -0.002, [2, 4, 6, 8]))!.equation).toMatch(/^A = 0\.04 C - 0\.002$/);
  });

  it('back-calculates each standard off the line', () => {
    const cal = fitCalibration(exact(0.05, 0, [2, 4, 6, 8, 10]))!;
    for (const r of cal.residuals) expect(r.percentOfNominal).toBeCloseTo(100, 6);
    expect(cal.worstPercentError).toBeCloseTo(0, 6);
  });

  it('does not divide by zero on the blank', () => {
    const cal = fitCalibration(exact(0.05, 0.001, [0, 2, 4, 6, 8]))!;
    const blank = cal.residuals.find((r) => r.conc === 0)!;
    expect(Number.isNaN(blank.percentOfNominal)).toBe(true);
    expect(Number.isFinite(cal.worstPercentError)).toBe(true);
  });

  it('estimates the detection and quantitation limits the ICH way', () => {
    // LOD = 3.3 sigma / S and LOQ = 10 sigma / S, so LOQ/LOD is 10/3.3.
    const pts: CalPoint[] = [
      { conc: 2, readings: [0.102, 0.098] },
      { conc: 4, readings: [0.199, 0.203] },
      { conc: 6, readings: [0.301, 0.297] },
      { conc: 8, readings: [0.402, 0.398] },
    ];
    const cal = fitCalibration(pts)!;
    expect(cal.loq / cal.lod).toBeCloseTo(10 / 3.3, 10);
    expect(cal.lod).toBeGreaterThan(0);
  });
});

describe('the intercept, treated as a measurement', () => {
  it('reports a clean intercept as nothing to explain', () => {
    const cal = fitCalibration([
      { conc: 2, readings: [0.1001, 0.0999] },
      { conc: 4, readings: [0.2002, 0.1998] },
      { conc: 6, readings: [0.3001, 0.2999] },
      { conc: 8, readings: [0.4002, 0.3998] },
    ])!;
    expect(cal.interceptMatters).toBe(false);
  });

  it('flags an offset big enough to shift a result, and says what causes it', () => {
    // Every reading lifted by 0.05: a blank that is not blank.
    const cal = fitCalibration([
      { conc: 2, readings: [0.1501, 0.1499] },
      { conc: 4, readings: [0.2502, 0.2498] },
      { conc: 6, readings: [0.3501, 0.3499] },
      { conc: 8, readings: [0.4502, 0.4498] },
    ])!;
    expect(cal.interceptMatters).toBe(true);
    const row = judgeLinearity(cal).find((j) => j.label === 'Intercept against zero')!;
    expect(row.outcome).toBe('fail');
    expect(row.notes?.join(' ')).toMatch(/dodecyl maltoside|gellan/i);
  });

  it('does not fail a trivial offset just because many readings made it significant', () => {
    // A tiny real offset, measured very precisely. Statistically significant,
    // practically irrelevant - the case that makes a bare p-value useless.
    const pts: CalPoint[] = [];
    for (const c of [2, 4, 6, 8, 10]) {
      pts.push({ conc: c, readings: [0.05 * c + 0.0002 + 1e-6, 0.05 * c + 0.0002 - 1e-6] });
    }
    const cal = fitCalibration(pts)!;
    expect(cal.interceptP).toBeLessThan(0.05);
    expect(cal.interceptMatters).toBe(false);
    expect(judgeLinearity(cal).find((j) => j.label === 'Intercept against zero')!.outcome).toBe('pass');
  });
});

describe('lack of fit: the test r-squared cannot do', () => {
  it('passes a straight line', () => {
    const pts: CalPoint[] = [
      { conc: 2, readings: [0.1001, 0.0999] },
      { conc: 4, readings: [0.2002, 0.1998] },
      { conc: 6, readings: [0.3001, 0.2999] },
      { conc: 8, readings: [0.4002, 0.3998] },
      { conc: 10, readings: [0.5001, 0.4999] },
    ];
    const lof = lackOfFit(pts)!;
    expect(lof.bent).toBe(false);
    expect(lof.judged.outcome).toBe('pass');
  });

  it('catches a curve that r-squared waves through', () => {
    // Absorbance flattening at the top, as it does past the linear range.
    // This is the whole reason the test exists, so the test asserts BOTH:
    // that r-squared is reassuring and that lack of fit is not.
    const pts: CalPoint[] = [
      { conc: 2, readings: [0.1001, 0.0999] },
      { conc: 4, readings: [0.2002, 0.1998] },
      { conc: 6, readings: [0.2901, 0.2899] },
      { conc: 8, readings: [0.3602, 0.3598] },
      { conc: 10, readings: [0.4101, 0.4099] },
    ];
    const cal = fitCalibration(pts)!;
    expect(cal.r2).toBeGreaterThan(0.98);
    const lof = lackOfFit(pts)!;
    expect(lof.bent).toBe(true);
    expect(lof.judged.outcome).toBe('fail');
    expect(lof.judged.line).toMatch(/whatever r-squared says/i);
  });

  it('will not run without real replicates, and says so by returning nothing', () => {
    expect(lackOfFit(exact(0.05, 0, [2, 4, 6, 8, 10]))).toBeNull();
    expect(lackOfFit(exact(0.05, 0, [2, 4, 6], 3))).toBeNull(); // too few levels
  });

  it('warns that re-reading one cuvette is not a replicate', () => {
    const lof = lackOfFit([
      { conc: 2, readings: [0.1001, 0.0999] },
      { conc: 4, readings: [0.2002, 0.1998] },
      { conc: 6, readings: [0.3001, 0.2999] },
      { conc: 8, readings: [0.4002, 0.3998] },
    ])!;
    expect(lof.judged.notes?.join(' ')).toMatch(/same cuvette read three times/i);
  });
});

describe('planning the standards', () => {
  it('works out the aliquot for each level', () => {
    // 100 ug/mL stock, want 10 ug/mL in 10 mL: 1 mL of stock.
    const plan = planAliquots({ stockConc: 100, wanted: [10, 20, 30], finalVolume: 10 });
    expect(plan.map((p) => p.aliquot)).toEqual([1, 2, 3]);
    expect(plan.map((p) => p.conc)).toEqual([10, 20, 30]);
    expect(plan.every((p) => p.warnings.length === 0)).toBe(true);
  });

  it('allows fifteen standards and no more', () => {
    const plan = planAliquots({ stockConc: 1000, wanted: evenLevels(2, 30, 20), finalVolume: 10 });
    expect(plan.length).toBe(MAX_STANDARDS);
    expect(evenLevels(2, 30, 15).length).toBe(15);
    expect(evenLevels(2, 30, 15)[0]).toBe(2);
    expect(evenLevels(2, 30, 15)[14]).toBe(30);
  });

  it('says plainly when a standard cannot be made from the stock', () => {
    const plan = planAliquots({ stockConc: 20, wanted: [50], finalVolume: 10 });
    expect(plan[0].warnings[0]).toMatch(/stronger than the stock/i);
  });

  it('catches the aliquot too small to pipette, which ruins the bottom point', () => {
    const plan = planAliquots({ stockConc: 1000, wanted: [2], finalVolume: 10, smallestPipette: 0.1 });
    expect(plan[0].aliquot).toBeCloseTo(0.02, 10);
    expect(plan[0].warnings[0]).toMatch(/intermediate dilution/i);
  });

  it('warns about a top standard that would read above 1 absorbance', () => {
    const plan = planAliquots({ stockConc: 1000, wanted: [10, 60], finalVolume: 10, absorptivity: 0.025 });
    expect(plan[0].warnings.length).toBe(0);
    expect(plan[1].warnings.join(' ')).toMatch(/stray light/i);
    expect(plan[1].expectedAbs).toBeCloseTo(1.5, 10);
  });

  it('corrects the weighing for the salt, which is a third of the answer', () => {
    // 100 ug/mL in 100 mL is 10 mg as base; as the succinate salt it is more.
    expect(stockWeight(0.1, 100)).toBeCloseTo(10, 10);
    expect(stockWeight(0.1, 100, 1.4)).toBeCloseTo(14, 10);
    expect(Number.isNaN(stockWeight(0, 100))).toBe(true);
  });

  it('measures how repeatable one level was', () => {
    const s = levelSpread([0.201, 0.199, 0.2])!;
    expect(s.mean).toBeCloseTo(0.2, 10);
    expect(s.rsd).toBeLessThan(1);
    expect(levelSpread([0.2])).toBeNull();
  });
});
