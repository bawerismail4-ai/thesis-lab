/**
 * The app's maths against an independent implementation.
 *
 * Every expected value in tests/fixtures-scipy.json was computed by SciPy
 * 1.18 / NumPy 2.5 (scipy.stats.linregress, f_oneway, ttest_ind, ttest_rel,
 * t/f/chi2/norm, numpy.trapezoid and numpy.linalg.lstsq), NOT by this app.
 * A test that checks a calculation against the same code that produced it
 * proves nothing; this checks it against a library used by the field.
 */
import { describe, expect, it } from 'vitest';
import ref from './fixtures-scipy.json';
import { fitCalibration } from '../src/calc/calibration';
import { multipleFit, linearFit } from '../src/calc/regression';
import { oneWayAnova, pairedT, similarityFactors, twoSampleT } from '../src/calc/tests';
import { chiSquareTail, fCritical, fTail, normalCdf, normalQuantile, tCritical, tTwoSided } from '../src/calc/distributions';
import { nca } from '../src/calc/pk';
import { fitKinetics } from '../src/calc/kinetics';
import { twoSamplePower } from '../src/calc/power';

/** Agreement to a relative tolerance, which is how two implementations differ. */
const close = (got: number, want: number, rel = 1e-6) =>
  expect(Math.abs(got - want) / Math.max(1e-12, Math.abs(want))).toBeLessThan(rel);

describe('calibration, against SciPy linregress', () => {
  const c = ref.calibration;
  const fit = fitCalibration(c.x.map((x, i) => ({ conc: x, readings: [c.y[i]!] })))!;
  it('fits the same line', () => {
    expect(fit).not.toBeNull();
    close(fit.slope, c.slope);
    close(fit.intercept, c.intercept);
    close(fit.r2, c.r2);
  });
  it('gets the same standard errors', () => {
    close(fit.seSlope, c.se_slope, 1e-6);
    close(fit.seIntercept, c.se_intercept, 1e-6);
  });
  it('gets the same residual standard deviation, LOD and LOQ', () => {
    close(fit.residualSd, c.sy_x, 1e-6);
    close(fit.lod, c.lod, 1e-6);
    close(fit.loq, c.loq, 1e-6);
  });
});

describe('multiple regression, against NumPy least squares', () => {
  const m = ref.multiple;
  // multipleFit wants the constant column from the caller, in the same
  // order NumPy was given it: 1, A, B, AB.
  const X = m.X.map((r) => [1, r[0]!, r[1]!, r[0]! * r[1]!]);
  const fit = multipleFit(X, m.y)!;
  it('finds the same coefficients', () => {
    expect(fit).not.toBeNull();
    m.coef.forEach((want, i) => close(fit.coefficients[i]!, want, 1e-6));
  });
  it('finds the same r-squared and adjusted r-squared', () => {
    close(fit.r2, m.r2, 1e-6);
    close(fit.adjR2, m.adj_r2, 1e-6);
  });
});

describe('one-way ANOVA, against SciPy f_oneway', () => {
  const a = ref.anova1;
  const r = oneWayAnova(a.groups.map((values, i) => ({ name: `g${i}`, values })))!;
  it('gets the same F and p', () => {
    expect(r).not.toBeNull();
    close(r.statistic, a.F, 1e-6);
    close(r.p, a.p, 1e-5);
  });
});

describe('t-tests, against SciPy', () => {
  const t = ref.ttest;
  it('two-sample, pooled', () => {
    // The app defaults to Welch, which is the safer default; ask for pooled.
    const r = twoSampleT(t.a, t.b, { welch: false })!;
    close(Math.abs(r.statistic), Math.abs(t.t_pooled), 1e-6);
    close(r.p, t.p_pooled, 1e-5);
  });
  it('two-sample, Welch', () => {
    const r = twoSampleT(t.a, t.b, { welch: true })!;
    close(Math.abs(r.statistic), Math.abs(t.t_welch), 1e-6);
    close(r.df, t.df_welch, 1e-6);
    close(r.p, t.p_welch, 1e-5);
  });
  it('paired', () => {
    const r = pairedT(t.a, t.b)!;
    close(Math.abs(r.statistic), Math.abs(t.t_paired), 1e-6);
    close(r.p, t.p_paired, 1e-5);
  });
});

describe('the distributions themselves, against SciPy', () => {
  const d = ref.dist;
  it('t critical values', () => {
    close(tCritical(0.95, 10), d.t_crit_95_df10, 1e-6);
    close(tCritical(0.99, 5), d.t_crit_99_df5, 1e-6);
  });
  it('t two-sided tail', () => close(tTwoSided(2.5, 8), d.t_two_sided_2p5_df8, 1e-6));
  it('F critical and tail', () => {
    close(fCritical(0.05, 3, 12), d.f_crit_05_3_12, 1e-5);
    close(fTail(4.5, 2, 9), d.f_tail_4p5_2_9, 1e-6);
  });
  it('the normal distribution', () => {
    close(normalCdf(1.96), d.normal_cdf_1p96, 1e-7);
    close(normalQuantile(0.975), d.normal_q_975, 1e-6);
  });
  it('the chi-squared tail', () => close(chiSquareTail(7.8, 3), d.chi2_tail_7p8_3, 1e-6));
});

describe('non-compartmental analysis, against NumPy', () => {
  const k = ref.nca;
  const r = nca(k.t.map((time, i) => ({ time, concentration: k.c[i]! })))!;
  it('finds the same Cmax, Tmax and AUC to the last point', () => {
    expect(r).not.toBeNull();
    close(r.cmax, k.cmax);
    close(r.tmax, k.tmax);
    close(r.aucLast, k.auc_last, 1e-6);
  });
  it('picks the same points for the terminal line', () => {
    expect(r.lambdaZPoints).toBe(k.lambda_z_points);
    close(r.lambdaZStart, k.lambda_z_from);
  });
  it('finds the same terminal slope, half-life and AUC to infinity', () => {
    close(r.lambdaZ, k.lambda_z, 1e-6);
    close(r.halfLife, k.t_half, 1e-6);
    close(r.aucInf, k.auc_inf, 1e-6);
  });
});

describe('release kinetics, against SciPy regressions', () => {
  const p = ref.peppas;
  const fits = fitKinetics(p.t.map((t_, i) => ({ t: t_, q: p.q[i]! })));
  const by = (id: string) => fits.find((f) => f.id === id)!;
  it('Korsmeyer-Peppas gives the same exponent and rate constant', () => {
    const f = by('peppas');
    close(f.exponent!, p.n, 1e-6);
    close(f.k, p.k, 1e-6);
    close(f.r2, p.r2, 1e-6);
  });
  it('Higuchi gives the same slope', () => {
    const f = by('higuchi');
    close(f.k, ref.higuchi.k, 1e-6);
    close(f.r2, ref.higuchi.r2, 1e-6);
  });
  it('zero order gives the same slope', () => {
    const f = by('zero');
    close(f.k, ref.zero.k, 1e-6);
    close(f.r2, ref.zero.r2, 1e-6);
  });
});

describe('f1 and f2 similarity, against the formulae', () => {
  const f = ref.f2;
  const r = similarityFactors(f.ref, f.test)!;
  it('matches', () => {
    close(r.f2, f.f2, 1e-6);
    close(r.f1, f.f1, 1e-6);
  });
});

describe('power, against the non-central t distribution', () => {
  const p = ref.power;
  it('two-sample t power', () => {
    // Cohen's d of 1.0 is a difference of 1 sd, so difference and sd say it.
    close(twoSamplePower({ difference: 1.0, sd: 1.0, n: 10 }), p.d_1_n_10, 2e-3);
    close(twoSamplePower({ difference: 0.8, sd: 1.0, n: 20 }), p.d_0p8_n_20, 2e-3);
    close(twoSamplePower({ difference: 1.5, sd: 1.0, n: 6 }), p.d_1p5_n_6, 2e-3);
  });
});

describe('the power-law flow model, against a log-log regression', () => {
  const p = ref.powerlaw;
  const fit = linearFit(p.shear.map(Math.log), p.tau.map(Math.log))!;
  it('gives the same flow index and consistency index', () => {
    close(fit.slope, p.n, 1e-6);
    close(Math.exp(fit.intercept), p.K, 1e-6);
    close(fit.r2, p.r2, 1e-6);
  });
});
