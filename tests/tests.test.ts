// Every expected number here was worked out independently (SciPy 1.18 /
// statsmodels, or a published table), not read back from this code.

import { describe, expect, it } from 'vitest';
import { studentizedRangeCritical, studentizedRangeTail } from '../src/calc/distributions';
import {
  arrhenius,
  calibration,
  confidenceInterval,
  grubbs,
  normality,
  oneSampleT,
  oneWayAnova,
  pairedT,
  pearson,
  ranks,
  shelfLife,
  similarityFactors,
  spearman,
  twoSampleT,
  varianceRatioTest,
} from '../src/calc/tests';

const A = [32.1, 31.8, 32.4, 32.0, 31.9, 32.3];
const B = [30.2, 30.5, 29.8, 30.1, 30.6, 30.0];

describe('t-tests', () => {
  it('tests one set of readings against a claimed value', () => {
    const r = oneSampleT(A, 32)!;
    expect(r.statistic).toBeCloseTo(0.88113422106283, 10); // SciPy ttest_1samp
    expect(r.df).toBe(5);
    expect(r.p).toBeCloseTo(0.41858023203304, 10);
    expect(r.significant).toBe(false);
    expect(r.verdict).toContain('No difference');
  });

  it('gives a confidence interval that brackets the difference', () => {
    const r = oneSampleT(A, 32)!;
    expect(r.low!).toBeLessThan(r.estimate!);
    expect(r.high!).toBeGreaterThan(r.estimate!);
    expect(r.low!).toBeLessThan(0); // not significant, so it crosses zero
    expect(r.high!).toBeGreaterThan(0);
  });

  it("compares two batches with Welch's t-test", () => {
    const r = twoSampleT(A, B)!;
    expect(r.statistic).toBeCloseTo(12.0871170329958, 10); // SciPy ttest_ind equal_var=False
    expect(r.df).toBeCloseTo(9.3523316062176, 8);
    expect(r.p).toBeCloseTo(5.103598158114934e-7, 15);
    expect(r.significant).toBe(true);
    expect(r.estimate).toBeCloseTo(1.8833333333333333, 10); // 32.0833 − 30.2
  });

  it('compares two batches assuming the same spread', () => {
    const r = twoSampleT(A, B, { welch: false })!;
    expect(r.statistic).toBeCloseTo(12.0871170329958, 10);
    expect(r.df).toBe(10);
    expect(r.p).toBeCloseTo(2.729206233571244e-7, 15); // SciPy equal_var=True
  });

  it('tests a before-and-after change on the same samples', () => {
    const before = [98.2, 97.5, 99.1, 98.8, 97.9];
    const after = [95.1, 94.8, 96.2, 95.9, 94.6];
    const r = pairedT(before, after)!;
    expect(r.statistic).toBeCloseTo(-29.2213041355887, 9); // SciPy ttest_rel
    expect(r.df).toBe(4);
    expect(r.p).toBeCloseTo(8.165254493578044e-6, 14);
    expect(r.verdict).toContain('real');
  });

  it('checks whether two groups scatter by the same amount', () => {
    const r = varianceRatioTest(A, B)!;
    expect(r.p).toBeGreaterThan(0.05);
    expect(r.verdict).toContain('pooled t-test is safe');
  });

  it('refuses a group of one', () => {
    expect(oneSampleT([5], 4)).toBeNull();
    expect(twoSampleT([1, 2, 3], [4])).toBeNull();
  });
});

describe('one-way ANOVA with Tukey', () => {
  const groups = [
    { name: 'A', values: [88.2, 89.1, 87.6] },
    { name: 'B', values: [92.4, 93.1, 91.8] },
    { name: 'C', values: [85.0, 84.2, 85.9] },
  ];

  it('matches SciPy f_oneway', () => {
    const r = oneWayAnova(groups)!;
    expect(r.statistic).toBeCloseTo(72.10097087378627, 8);
    expect(r.p).toBeCloseTo(6.374220899127986e-5, 12);
    expect(r.betweenDf).toBe(2);
    expect(r.withinDf).toBe(6);
    expect(r.significant).toBe(true);
  });

  it('matches the Tukey HSD of statsmodels', () => {
    const r = oneWayAnova(groups)!;
    const ab = r.postHoc.find((x) => x.a === 'A' && x.b === 'B')!;
    expect(ab.difference).toBeCloseTo(-4.1333, 4);
    expect(Math.abs(ab.low)).toBeCloseTo(6.0284, 3); // statsmodels: 2.2382 to 6.0284
    expect(Math.abs(ab.high)).toBeCloseTo(2.2382, 3);
    expect(ab.q).toBeCloseTo(9.464086434455007, 8); // statsmodels psturng input
    expect(ab.p).toBeCloseTo(0.00131026, 4);
    const ac = r.postHoc.find((x) => x.a === 'A' && x.b === 'C')!;
    expect(ac.q).toBeCloseTo(7.4796812143273295, 8);
    expect(ac.p).toBeCloseTo(0.00442356, 4);
    const bc = r.postHoc.find((x) => x.a === 'B' && x.b === 'C')!;
    expect(bc.difference).toBeCloseTo(7.4, 6);
    expect(bc.p).toBeLessThan(0.001); // statsmodels' table stops at 0.001
    expect(r.postHoc.every((x) => x.significant)).toBe(true);
  });

  it('names the pairs that differ', () => {
    const r = oneWayAnova(groups)!;
    expect(r.verdict).toContain('A vs B');
    expect(r.verdict).toContain('B vs C');
  });

  it('finds nothing when the groups are the same', () => {
    const r = oneWayAnova([
      { name: 'A', values: [10.1, 9.9, 10.0] },
      { name: 'B', values: [10.0, 10.2, 9.8] },
      { name: 'C', values: [9.9, 10.1, 10.05] },
    ])!;
    expect(r.significant).toBe(false);
    expect(r.verdict).toContain('not distinguishable');
    expect(r.postHoc.every((x) => !x.significant)).toBe(true);
  });
});

describe("Tukey's q against published tables", () => {
  it('gives the textbook critical values at 5 %', () => {
    expect(studentizedRangeCritical(0.05, 3, 6)).toBeCloseTo(4.34, 2);
    expect(studentizedRangeCritical(0.05, 3, 10)).toBeCloseTo(3.88, 2);
    expect(studentizedRangeCritical(0.05, 4, 12)).toBeCloseTo(4.2, 2);
    expect(studentizedRangeCritical(0.05, 5, 20)).toBeCloseTo(4.23, 2);
    expect(studentizedRangeCritical(0.05, 6, 30)).toBeCloseTo(4.3, 2);
  });

  it('agrees with the t distribution for two groups', () => {
    // with k = 2, q is simply t × √2
    expect(studentizedRangeCritical(0.05, 2, 5)).toBeCloseTo(2.570582 * Math.SQRT2, 3);
    expect(studentizedRangeCritical(0.05, 2, 20)).toBeCloseTo(2.085963 * Math.SQRT2, 3);
  });

  it('runs from 1 down to 0 as the spread grows', () => {
    expect(studentizedRangeTail(0.5, 3, 10)).toBeGreaterThan(0.9);
    expect(studentizedRangeTail(20, 3, 10)).toBeLessThan(0.001);
  });
});

describe('confidence interval', () => {
  it('is the mean plus or minus t × standard error', () => {
    const ci = confidenceInterval(A)!;
    expect(ci.mean).toBeCloseTo(32.0833333, 6);
    expect(ci.n).toBe(6);
    // t(0.025, 5) = 2.570582, SE = 0.0927
    expect(ci.half).toBeCloseTo(2.570582 * ci.sem, 7);
    expect(ci.text).toContain('95 % CI');
  });
});

describe('dissolution similarity', () => {
  it('computes f1 and f2 the way the guidance does', () => {
    const r = similarityFactors([20, 45, 65, 80, 88], [18, 42, 62, 78, 85])!;
    expect(r.f1).toBeCloseTo(4.3624161073825505, 10);
    expect(r.f2).toBeCloseTo(77.4227503252014, 10);
    expect(r.similar).toBe(true);
  });

  it('keeps only one point past 85 % release', () => {
    const r = similarityFactors([20, 45, 65, 80, 88, 95], [18, 42, 62, 78, 85, 93])!;
    expect(r.points).toBe(5);
    expect(r.f2).toBeCloseTo(77.4227503252014, 10);
  });

  it('calls clearly different profiles different', () => {
    const r = similarityFactors([20, 45, 65, 80], [5, 15, 28, 40])!;
    expect(r.f2).toBeLessThan(50);
    expect(r.similar).toBe(false);
    expect(r.note).toContain('not similar');
  });
});

describe('calibration curve', () => {
  const x = [0, 2, 4, 6, 8, 10];
  const y = [0.012, 0.145, 0.281, 0.42, 0.551, 0.698];

  it('matches SciPy linregress', () => {
    const c = calibration(x, y)!;
    expect(c.slope).toBeCloseTo(0.06838571428571427, 12);
    expect(c.intercept).toBeCloseTo(0.009238095238095323, 12);
    expect(c.r2).toBeCloseTo(0.999803256663593, 10);
    expect(c.slopeSe).toBeCloseTo(0.00047965407035831806, 12);
    expect(c.interceptSe).toBeCloseTo(0.00290444963192933, 12);
  });

  it('gives LOD and LOQ by the ICH formula', () => {
    const c = calibration(x, y)!;
    expect(c.residualSd).toBeCloseTo(0.004013073872327999, 12);
    expect(c.lod).toBeCloseTo(0.19365365876494, 10);
    expect(c.loq).toBeCloseTo(0.5868292689846668, 10);
    expect(c.loq / c.lod).toBeCloseTo(10 / 3.3, 10);
  });

  it('reads a concentration back off the line', () => {
    const c = calibration(x, y)!;
    const conc = c.concentrationFor(0.35);
    expect(c.slope * conc + c.intercept).toBeCloseTo(0.35, 12);
    expect(conc).toBeGreaterThan(4);
    expect(conc).toBeLessThan(6);
  });

  it('warns when the line is poor', () => {
    const c = calibration([0, 2, 4, 6, 8], [0.01, 0.3, 0.15, 0.62, 0.4])!;
    expect(c.r2).toBeLessThan(0.99);
    expect(c.note).toContain('below the 0.99');
  });
});

describe('correlation', () => {
  it('matches SciPy pearsonr', () => {
    const r = pearson([0, 2, 4, 6, 8, 10], [0.012, 0.145, 0.281, 0.42, 0.551, 0.698])!;
    expect(r.r).toBeCloseTo(0.9999016234928282, 12);
    expect(r.p).toBeCloseTo(1.4516429704162074e-8, 16);
    expect(r.note).toContain('very strong');
  });

  it('ranks ties by sharing the rank', () => {
    expect(ranks([10, 20, 20, 30])).toEqual([1, 2.5, 2.5, 4]);
  });

  it('matches SciPy spearmanr', () => {
    const r = spearman([1, 2, 3, 4, 5], [2, 1, 4, 3, 5])!;
    expect(r.r).toBeCloseTo(0.7999999999999999, 12);
  });
});

describe('outliers', () => {
  it("flags a reading Grubbs' test rejects", () => {
    const r = grubbs([12.1, 12.3, 12.0, 12.4, 12.2, 15.9])!;
    expect(r.value).toBe(15.9);
    expect(r.g).toBeCloseTo(2.032353566332778, 10);
    expect(r.critical).toBeCloseTo(1.8871451177839336, 10);
    expect(r.isOutlier).toBe(true);
    expect(r.note).toContain('Check it before leaving it out');
  });

  it('leaves ordinary scatter alone', () => {
    const r = grubbs([12.1, 12.3, 12.0, 12.4, 12.2, 12.5])!;
    expect(r.isOutlier).toBe(false);
    expect(r.note).toContain('No outlier');
  });
});

describe('normality', () => {
  it('matches the Anderson-Darling test of R nortest', () => {
    const r = normality([4.9, 5.1, 5.0, 5.2, 4.8, 5.05, 4.95, 5.15])!;
    expect(r.a2).toBeCloseTo(0.13461648217165423, 10);
    expect(r.p).toBeCloseTo(0.9792505170540663, 10);
    expect(r.normal).toBe(true);
  });

  it('rejects data with a long tail', () => {
    const r = normality([1, 1.1, 1.2, 1.15, 1.05, 1.3, 9.5, 1.25, 1.12, 1.18, 1.22, 1.08])!;
    expect(r.a2).toBeCloseTo(3.9727297432695283, 9);
    expect(r.normal).toBe(false);
    expect(r.skewness).toBeGreaterThan(2);
    expect(r.note).toContain('do not look normal');
  });
});

describe('stability', () => {
  it('finds the shelf life where the confidence band meets the limit', () => {
    const r = shelfLife([0, 3, 6, 9, 12], [100.2, 99.1, 98.3, 97.2, 96.4], 95)!;
    expect(r.slope).toBeCloseTo(-0.3166666666666662, 10);
    expect(r.intercept).toBeCloseTo(100.14, 10);
    expect(r.linePoint).toBeCloseTo(16.231578947368448, 6); // where the line itself crosses
    expect(r.shelfLife).toBeCloseTo(15.461008317587018, 4); // where the 95 % band crosses
    expect(r.shelfLife!).toBeLessThan(r.linePoint!); // the band is always the stricter answer
    expect(r.direction).toBe('down');
  });

  it('says so when nothing reaches the limit', () => {
    const r = shelfLife([0, 3, 6, 9, 12], [100.1, 100.0, 100.2, 99.9, 100.05], 95, { maxTime: 60 })!;
    expect(r.shelfLife).toBeNull();
    expect(r.note).toContain('no significant change');
  });

  it('fits the Arrhenius line and carries a rate to another temperature', () => {
    const r = arrhenius([25, 40, 60], [0.0012, 0.0048, 0.0251])!;
    expect(r.activationEnergy).toBeCloseTo(71745.15407573924, 4);
    expect(r.r2).toBeCloseTo(1, 8);
    expect(r.rateAt(25)).toBeCloseTo(0.0012, 6);
    expect(r.accelerationFactor(25, 40)).toBeCloseTo(0.0048 / 0.0012, 2);
    expect(r.note).toContain('kJ/mol');
  });
});
