// Turning a result on the screen into something another program can be asked
// to work out independently.
//
// Each of these takes the numbers that went in and the answer the app came
// out with, and describes them in the plain shape the cross-check uses: named
// columns of data, and named quantities to compare. Nothing here does any
// arithmetic of its own — that would defeat the point.

import type { Analysis, Column, Quantity } from '../core/crosscheck';
import type { DesignRun, DesignValue } from './doe';
import { MODEL_NAMES, type ResponseFit } from './rsm';
import type {
  ArrheniusResult,
  Calibration,
  Correlation,
  GrubbsResult,
  NormalityResult,
  OneWayAnova,
  ShelfLife,
  SimilarityResult,
  TestResult,
} from './tests';

const col = (id: string, label: string, numbers: number[]): Column => ({ id, label, numbers: [...numbers] });

/** The three numbers every test in this app reports. */
function testQuantities(r: TestResult): Quantity[] {
  const out: Quantity[] = [
    { id: 'statistic', label: 'Test statistic', value: r.statistic, decimals: 4 },
    { id: 'df', label: 'Degrees of freedom', value: r.df, decimals: 3 },
    { id: 'p', label: 'p-value', value: r.p, kind: 'p' },
  ];
  if (r.estimate !== undefined) out.push({ id: 'estimate', label: 'Difference between the means', value: r.estimate, decimals: 4 });
  if (r.low !== undefined) out.push({ id: 'low', label: 'Confidence range, lower', value: r.low, decimals: 4 });
  if (r.high !== undefined) out.push({ id: 'high', label: 'Confidence range, upper', value: r.high, decimals: 4 });
  return out;
}

export function fromTwoSample(title: string, a: number[], b: number[], labels: [string, string], r: TestResult, welch: boolean): Analysis {
  return {
    kind: 'two-sample-t',
    title,
    settings: `${r.name} \u2014 ${welch ? 'Welch, variances not pooled' : 'Pooled (Student) variances'}`,
    options: { varEqual: !welch },
    columns: [col('g1', labels[0], a), col('g2', labels[1], b)],
    quantities: testQuantities(r),
  };
}

export function fromPaired(title: string, before: number[], after: number[], r: TestResult): Analysis {
  return {
    kind: 'paired-t',
    title,
    settings: `${r.name} \u2014 paired, two-sided`,
    columns: [col('before', 'Before', before), col('after', 'After', after)],
    quantities: testQuantities(r),
  };
}

export function fromOneSample(title: string, values: number[], claimed: number, r: TestResult): Analysis {
  return {
    kind: 'one-sample-t',
    title,
    settings: `${r.name} \u2014 against a claimed value of ${claimed}`,
    columns: [col('values', 'Readings', values)],
    quantities: [{ id: 'claimed', label: 'Claimed value', value: claimed }, ...testQuantities(r)],
  };
}

export function fromAnova(title: string, groups: { name: string; values: number[] }[], r: OneWayAnova): Analysis {
  return {
    kind: 'one-way-anova',
    title,
    settings: `One-way, ${groups.length} groups, post-hoc ${r.postHocName}`,
    columns: groups.map((g, i) => col(`g${i + 1}`, g.name, g.values)),
    quantities: [
      { id: 'statistic', label: 'F', value: r.statistic, decimals: 4 },
      { id: 'df', label: 'Degrees of freedom, between', value: r.betweenDf },
      { id: 'dfWithin', label: 'Degrees of freedom, within', value: r.withinDf },
      { id: 'p', label: 'p-value', value: r.p, kind: 'p' },
      { id: 'betweenSS', label: 'Sum of squares, between', value: r.betweenSS, decimals: 4 },
      { id: 'withinSS', label: 'Sum of squares, within', value: r.withinSS, decimals: 4 },
    ],
  };
}

export function fromCalibration(title: string, concentrations: number[], signals: number[], c: Calibration): Analysis {
  return {
    kind: 'calibration',
    title,
    settings: 'Least squares, unweighted',
    columns: [col('conc', 'Concentration', concentrations), col('signal', 'Signal', signals)],
    quantities: [
      { id: 'slope', label: 'Slope', value: c.slope, decimals: 6 },
      { id: 'intercept', label: 'Intercept', value: c.intercept, decimals: 6 },
      { id: 'r2', label: 'R squared', value: c.r2, decimals: 6 },
      { id: 'slopeSe', label: 'Standard error of the slope', value: c.slopeSe, decimals: 6 },
      { id: 'residualSd', label: 'Residual standard deviation', value: c.residualSd, decimals: 6 },
    ],
  };
}

export function fromCorrelation(title: string, xs: number[], ys: number[], c: Correlation, labels: [string, string] = ['x', 'y']): Analysis {
  return {
    kind: 'correlation',
    title,
    settings: `${c.kind} correlation`,
    columns: [col('x', labels[0], xs), col('y', labels[1], ys)],
    quantities: [
      { id: 'r', label: `${c.kind} r`, value: c.r, decimals: 5 },
      { id: 'statistic', label: 't statistic', value: c.t, decimals: 4 },
      { id: 'df', label: 'Degrees of freedom', value: c.df },
      { id: 'p', label: 'p-value', value: c.p, kind: 'p' },
    ],
  };
}

export function fromSimilarity(title: string, reference: number[], test: number[], s: SimilarityResult): Analysis {
  return {
    kind: 'similarity',
    title,
    settings: `${s.points} time points used`,
    columns: [col('ref', 'Reference', reference), col('test', 'Test', test)],
    quantities: [
      { id: 'f1', label: 'f1 (difference factor)', value: s.f1, decimals: 4 },
      { id: 'f2', label: 'f2 (similarity factor)', value: s.f2, decimals: 4 },
    ],
  };
}

export function fromShelfLife(title: string, times: number[], values: number[], s: ShelfLife): Analysis {
  const q: Quantity[] = [
    { id: 'slope', label: 'Slope', value: s.slope, decimals: 6 },
    { id: 'intercept', label: 'Intercept', value: s.intercept, decimals: 6 },
    { id: 'r2', label: 'R squared', value: s.r2, decimals: 6 },
  ];
  if (s.shelfLife !== null) q.push({ id: 'shelfLife', label: 'Shelf life (95% one-sided band)', value: s.shelfLife, decimals: 3 });
  return {
    kind: 'shelf-life',
    title,
    settings: `ICH Q1E, limit ${s.limit}, going ${s.direction}`,
    columns: [col('time', 'Time', times), col('value', 'Value', values)],
    quantities: q,
  };
}

export function fromArrhenius(title: string, celsius: number[], rateConstants: number[], a: ArrheniusResult): Analysis {
  return {
    kind: 'arrhenius',
    title,
    settings: 'ln k against 1/T in kelvin',
    columns: [col('temp', 'Temperature', celsius), col('k', 'Rate constant', rateConstants)],
    quantities: [
      // The engine keeps it in joules per mole; the R block and the screen both report kilojoules.
      { id: 'ea', label: 'Activation energy (kJ/mol)', value: a.activationEnergy / 1000, decimals: 3 },
      { id: 'lnA', label: 'ln A', value: a.lnA, decimals: 5 },
      { id: 'r2', label: 'R squared', value: a.r2, decimals: 6 },
    ],
  };
}

export function fromNormality(title: string, values: number[], n: NormalityResult): Analysis {
  return {
    kind: 'normality',
    title,
    settings: 'Anderson-Darling (R: nortest::ad.test; Shapiro-Wilk is also printed)',
    columns: [col('values', 'Readings', values)],
    quantities: [
      { id: 'a2', label: 'A squared', value: n.a2, decimals: 5 },
      { id: 'p', label: 'p-value', value: n.p, kind: 'p' },
    ],
  };
}

export function fromGrubbs(title: string, values: number[], g: GrubbsResult): Analysis {
  return {
    kind: 'normality',
    title,
    settings: 'Grubbs test for one outlier (R: outliers::grubbs.test)',
    columns: [col('values', 'Readings', values)],
    quantities: [
      { id: 'a2', label: 'G statistic', value: g.g, decimals: 5 },
      { id: 'p', label: 'p-value', value: g.p, kind: 'p' },
    ],
  };
}

/**
 * A linearised release-kinetics fit: whichever x and y the model plots, so
 * the straight line another program draws is the same straight line.
 */
export function fromKinetics(
  title: string,
  xs: number[],
  ys: number[],
  fit: { slope: number; intercept: number; r2: number },
  axes: [string, string],
): Analysis {
  return {
    kind: 'kinetics',
    title,
    settings: `Linearised: ${axes[1]} against ${axes[0]}`,
    columns: [col('x', axes[0], xs), col('y', axes[1], ys)],
    quantities: [
      { id: 'slope', label: 'Slope', value: fit.slope, decimals: 6 },
      { id: 'intercept', label: 'Intercept', value: fit.intercept, decimals: 6 },
      { id: 'r2', label: 'R squared', value: fit.r2, decimals: 6 },
    ],
  };
}

/**
 * A design of experiments fit: one column per factor in coded units, the
 * response last, and the model terms named so the other program fits the same
 * model rather than one of its own choosing.
 */
export function fromDesign(
  title: string,
  factors: { name: string; coded: number[] }[],
  response: { name: string; values: number[] },
  stats: { label: string; value: number; decimals?: number; kind?: 'p' }[],
  terms: string,
  formula: string,
): Analysis {
  return {
    kind: 'doe-anova',
    title,
    settings: `Model terms: ${terms}`,
    formula,
    columns: [...factors.map((f, i) => col(`f${i + 1}`, f.name, f.coded)), col('y', response.name, response.values)],
    quantities: stats.map((s, i) => ({ id: `q${i}`, label: s.label, value: s.value, decimals: s.decimals, kind: s.kind })),
  };
}

/**
 * The design, its response and its ANOVA, in the shape another program needs
 * to fit the same model — coded factor levels, the response last, and the
 * model written out as an R formula so nothing is left to the program’s
 * defaults.
 */
export function designAnalysis(design: DesignValue, fit: ResponseFit): Analysis {
  const names = design.factors.map((f, i) => ({ name: f.name || `Factor ${i + 1}`, i }));
  // `used` holds the standard-order numbers of the runs that had a result,
  // not their positions in the array, so each one has to be looked up.
  const used = fit.used.map((std) => design.runs.find((r) => r.std === std)).filter((r): r is DesignRun => !!r);
  const rName = (i: number) => `f${i + 1}`;
  const quadratic = /quadratic|cubic/.test(fit.modelType);
  const squares = quadratic ? names.map((f) => `I(${rName(f.i)}^2)`) : [];
  const formula = [names.length > 1 && !/^linear$/.test(fit.modelType) ? '.^2' : '.', ...squares].join(' + ');
  const anova = fit.anova!;
  const response = design.responses[fit.responseIndex];
  return fromDesign(
    `${response?.name || 'Response'} \u2014 ${MODEL_NAMES[fit.modelType]} model`,
    names.map((f) => ({ name: f.name, coded: used.map((r) => r.coded[f.i] ?? 0) })),
    { name: response?.name || 'Response', values: used.map((r) => r.values[fit.responseIndex] as number) },
    [
      { label: 'Model F', value: anova.model.f, decimals: 4 },
      { label: 'Model p-value', value: anova.model.p, kind: 'p' },
      { label: 'Model sum of squares', value: anova.model.ss, decimals: 5 },
      { label: 'Residual sum of squares', value: anova.residual.ss, decimals: 5 },
      { label: 'R squared', value: anova.r2, decimals: 6 },
      { label: 'Adjusted R squared', value: anova.adjR2, decimals: 6 },
    ],
    fit.terms.map((t: { label: string }) => t.label).join(', '),
    formula,
  );
}
