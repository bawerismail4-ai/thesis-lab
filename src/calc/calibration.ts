/**
 * The calibration curve: a straight line, and everything that has to be true
 * about it before a reading taken from it means anything.
 *
 * A calibration curve is the first thing built in a quantitative thesis and
 * the thing most often reported in the least useful way. The usual methods
 * chapter says "the curve was linear (r2 = 0.999)" and stops. That sentence
 * is close to worthless, for three reasons that this file exists to fix.
 *
 * ONE. r SQUARED CANNOT TELL YOU THAT A LINE FITS.
 * It tells you how much of the spread in absorbance is explained by the
 * spread in concentration, and over a wide concentration range a curve that
 * is visibly bent still returns 0.999, because the range dominates the
 * arithmetic. A gently curving calibration - which is exactly what you get
 * when you run past the top of the linear range, where absorbance starts to
 * flatten - will pass an r-squared test and give wrong answers at the top of
 * the curve. The test that actually detects this is the LACK-OF-FIT F TEST,
 * which needs genuine replicates at each level and asks a sharper question:
 * is the scatter of the points about the line bigger than the scatter of
 * replicates about their own mean? If it is, the line is the wrong shape,
 * whatever r-squared says. That test is here and it is the one to quote.
 *
 * TWO. THE INTERCEPT IS A MEASUREMENT, NOT A NUISANCE.
 * An intercept significantly different from zero means something is adding
 * absorbance that is not the drug: a blank that is not really blank, stray
 * light, a dirty cuvette, or - the case that matters for this thesis -
 * excipients absorbing at the wavelength you chose. The app tests the
 * intercept against zero and says what a significant one implies.
 *
 * THREE. THE POINTS MUST BE CHECKED BACK AGAINST THE LINE.
 * The honest question is not how well the line is drawn but how badly a
 * single reading can be misread from it. Back-calculating each standard from
 * the fitted line and expressing it as a percentage of what it should have
 * been answers that directly, and it is what shows up a bad point that
 * r-squared hides.
 *
 * ON THE LIMITS. As in validation.ts: ICH Q2 names the characteristics and
 * says the criteria follow from the purpose. It does NOT set the numbers.
 * "r-squared at least 0.999" is a laboratory convention. Every criterion
 * here is a default that can be changed and carries a note saying so.
 */

import { tCritical, tTwoSided, fTail, pText } from './distributions';
import { mean, sd } from './stats';
import type { Criterion, Judged, Outcome } from './validation';


const fmt = (n: number, dp = 4): string => (Number.isFinite(n) ? String(Number(n.toFixed(dp))) : '-');

/** One level of the curve: a concentration, and the readings taken at it. */
export interface CalPoint {
  /** Nominal concentration of the standard. */
  conc: number;
  /** Every reading taken at this concentration. One is allowed; more is better. */
  readings: number[];
  /** Left out of the fit, with the reason recorded rather than deleted. */
  excluded?: boolean;
  why?: string;
}

export interface Residual {
  conc: number;
  /** The mean reading at this level. */
  observed: number;
  predicted: number;
  residual: number;
  /** The standard back-calculated from the line, as a percentage of nominal. */
  backCalculated: number;
  percentOfNominal: number;
}

export interface Calibration {
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  /** Levels used. */
  levels: number;
  /** Individual readings used. */
  n: number;
  /** Residual standard deviation of the fit (the "sigma" of LOD and LOQ). */
  residualSd: number;
  seSlope: number;
  seIntercept: number;
  /** 95 % confidence interval, as [low, high]. */
  ciSlope: [number, number];
  ciIntercept: [number, number];
  /** t and p for the intercept against zero. */
  interceptT: number;
  interceptP: number;
  interceptMatters: boolean;
  /** y = mx + c, written out. */
  equation: string;
  residuals: Residual[];
  /** Worst back-calculated point, as |% of nominal - 100|. */
  worstPercentError: number;
  range: [number, number];
  /** 3.3 sigma / S and 10 sigma / S. */
  lod: number;
  loq: number;
}

/**
 * Fit the line.
 *
 * Every reading is a point. Fitting the MEANS instead - which is what a
 * spreadsheet does when you paste in averages - throws away the information
 * about how repeatable each level was, inflates r-squared, and makes the
 * lack-of-fit test impossible. If you have three readings at each of seven
 * levels, this fits twenty-one points, not seven.
 */
export function fitCalibration(points: readonly CalPoint[]): Calibration | null {
  const used = points.filter((p) => !p.excluded && Number.isFinite(p.conc));
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of used) {
    for (const y of p.readings) {
      if (Number.isFinite(y)) {
        xs.push(p.conc);
        ys.push(y);
      }
    }
  }
  const n = xs.length;
  const levels = new Set(xs).size;
  if (n < 3 || levels < 3) return null;

  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0) return null;

  const slope = sxy / sxx;
  const intercept = my - slope * mx;

  let ssResid = 0;
  for (let i = 0; i < n; i++) ssResid += (ys[i] - (slope * xs[i] + intercept)) ** 2;
  const df = n - 2;
  const residualSd = df > 0 ? Math.sqrt(ssResid / df) : 0;
  const seSlope = Math.sqrt((residualSd * residualSd) / sxx);
  const seIntercept = residualSd * Math.sqrt(1 / n + (mx * mx) / sxx);
  const t = tCritical(0.95, Math.max(1, df));

  const interceptT = seIntercept > 0 ? intercept / seIntercept : 0;
  const interceptP = df > 0 && seIntercept > 0 ? tTwoSided(Math.abs(interceptT), df) : 1;

  const residuals: Residual[] = [];
  let worst = 0;
  for (const p of used) {
    const vals = p.readings.filter((v) => Number.isFinite(v));
    if (!vals.length) continue;
    const observed = mean(vals);
    const predicted = slope * p.conc + intercept;
    // Back-calculation is the inverse of the line, which is where a
    // calibration is actually used: you have an absorbance and you want a
    // concentration. At zero concentration the percentage is undefined, so
    // the blank is reported without one rather than as a division by zero.
    const back = slope !== 0 ? (observed - intercept) / slope : NaN;
    const pct = p.conc > 0 && Number.isFinite(back) ? (back / p.conc) * 100 : NaN;
    if (Number.isFinite(pct)) worst = Math.max(worst, Math.abs(pct - 100));
    residuals.push({
      conc: p.conc,
      observed,
      predicted,
      residual: observed - predicted,
      backCalculated: back,
      percentOfNominal: pct,
    });
  }
  residuals.sort((a, b) => a.conc - b.conc);

  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  const concs = used.map((p) => p.conc);

  return {
    slope,
    intercept,
    r: Math.sign(slope) * Math.sqrt(Math.max(0, r2)),
    r2,
    levels,
    n,
    residualSd,
    seSlope,
    seIntercept,
    ciSlope: [slope - t * seSlope, slope + t * seSlope],
    ciIntercept: [intercept - t * seIntercept, intercept + t * seIntercept],
    interceptT,
    interceptP,
    // "Matters" is deliberately two conditions, not one. A huge data set makes
    // a trivially small intercept statistically significant; what matters is
    // whether it is significant AND big enough to shift a result. The second
    // test asks whether the intercept is more than 2 % of the absorbance at
    // the top of the range.
    interceptMatters:
      interceptP < 0.05 &&
      Math.abs(intercept) > 0.02 * Math.abs(slope * Math.max(...concs) + intercept),
    equation: `A = ${fmt(slope, 5)} C ${intercept >= 0 ? '+' : '-'} ${fmt(Math.abs(intercept), 5)}`,
    residuals,
    worstPercentError: worst,
    range: [Math.min(...concs), Math.max(...concs)],
    lod: slope !== 0 ? (3.3 * residualSd) / Math.abs(slope) : NaN,
    loq: slope !== 0 ? (10 * residualSd) / Math.abs(slope) : NaN,
  };
}

// ---------------------------------------------------------------------------
// Lack of fit: the test that r-squared cannot do.

export interface LackOfFit {
  F: number;
  p: number;
  dfLackOfFit: number;
  dfPureError: number;
  /** True when the line is the wrong shape for the data. */
  bent: boolean;
  judged: Judged;
}

/**
 * Is a straight line the right shape?
 *
 * This splits the leftover variation into two parts: how much the replicates
 * scatter about their own level mean (pure error - the limit of what the
 * method can do), and how much the level means miss the line by (lack of
 * fit). If the second is significantly bigger than the first, the data are
 * more repeatable than the line is accurate, which can only mean the line is
 * the wrong shape.
 *
 * It needs real replicates at at least one level, and at least four levels.
 * Replicates means separately prepared standards, not the same cuvette read
 * three times: re-reading one cuvette measures the detector, not the method,
 * and will make pure error look far too small and the line look bent when it
 * is not.
 */
export function lackOfFit(points: readonly CalPoint[]): LackOfFit | null {
  const used = points.filter((p) => !p.excluded && Number.isFinite(p.conc));
  const withReps = used.filter((p) => p.readings.filter((v) => Number.isFinite(v)).length > 1);
  if (used.length < 4 || withReps.length < 1) return null;
  const cal = fitCalibration(points);
  if (!cal) return null;

  let ssPure = 0;
  let dfPure = 0;
  let ssLof = 0;
  let dfLof = 0;
  for (const p of used) {
    const vals = p.readings.filter((v) => Number.isFinite(v));
    if (!vals.length) continue;
    const m = mean(vals);
    for (const v of vals) ssPure += (v - m) ** 2;
    dfPure += vals.length - 1;
    ssLof += vals.length * (m - (cal.slope * p.conc + cal.intercept)) ** 2;
    dfLof += 1;
  }
  dfLof -= 2;
  if (dfPure < 1 || dfLof < 1 || ssPure <= 0) return null;

  const msLof = ssLof / dfLof;
  const msPure = ssPure / dfPure;
  const F = msLof / msPure;
  const p = fTail(F, dfLof, dfPure);
  const bent = p < 0.05;
  return {
    F,
    p,
    dfLackOfFit: dfLof,
    dfPureError: dfPure,
    bent,
    judged: {
      label: 'Lack of fit (is a straight line the right shape?)',
      found: `F = ${fmt(F, 3)} on ${dfLof} and ${dfPure} degrees of freedom, ${pText(p)}`,
      against: 'no significant lack of fit (p of 0.05 or more)',
      outcome: bent ? 'fail' : 'pass',
      line: bent
        ? `A straight line does NOT fit these data: F = ${fmt(F, 3)} on ${dfLof} and ${dfPure} degrees of freedom, ${pText(p)}. The points miss the line by more than the replicates scatter among themselves, so the relationship is curved, whatever r-squared says. The usual cause is running past the top of the linear range, where absorbance starts to flatten off. Narrow the range and refit.`
        : `A straight line fits: F = ${fmt(F, 3)} on ${dfLof} and ${dfPure} degrees of freedom, ${pText(p)}. The points sit as close to the line as the replicates sit to each other, which is as good as the method can do.`,
      notes: [
        'This is the test that r-squared cannot do. A visibly bent calibration over a wide range still returns an r-squared of 0.999, because the range dominates the arithmetic. If you report one number about the shape of your line, report this one.',
        'It is only as good as your replicates. Separately prepared standards measure the method; the same cuvette read three times measures the detector, makes pure error far too small, and can declare a perfectly straight line bent.',
      ],
    },
  };
}

// ---------------------------------------------------------------------------
// Judging the curve.

export interface LinearityCriteria {
  r2?: Criterion;
  /** Largest allowed |back-calculated % of nominal - 100| at any level. */
  backCalculation?: Criterion;
}

export function judgeLinearity(cal: Calibration, criteria: LinearityCriteria = {}): Judged[] {
  const r2Limit = criteria.r2 ?? {
    value: 0.999,
    source:
      'An r-squared of at least 0.999 is the usual expectation for a UV calibration in a methods chapter. It is a laboratory convention, not an ICH requirement, and on its own it is weak evidence - see the lack-of-fit test.',
  };
  const backLimit = criteria.backCalculation ?? {
    value: 2,
    source:
      'Back-calculated standards within 2 % of nominal is a common expectation for a simple UV method; some laboratories allow 5 %, and more at the lowest level. A laboratory figure.',
  };

  const rows: Judged[] = [];

  rows.push({
    label: 'Linearity (coefficient of determination)',
    found: `r2 = ${fmt(cal.r2, 5)} over ${cal.levels} levels and ${cal.n} readings`,
    against: `at least ${fmt(r2Limit.value, 4)}`,
    outcome: cal.r2 >= r2Limit.value ? 'pass' : 'fail',
    line: `The calibration gave ${cal.equation}, with r2 = ${fmt(cal.r2, 5)} over ${cal.levels} levels (${fmt(cal.range[0], 3)} to ${fmt(cal.range[1], 3)}).`,
    notes: [
      r2Limit.source,
      'r-squared says how much of the spread in absorbance the spread in concentration explains. It does not say the line is the right shape, and over a wide range a curved calibration passes it comfortably. Quote it, but do not rest the claim on it.',
    ],
  });

  rows.push({
    label: 'Back-calculated standards',
    found: `worst level ${fmt(100 + Math.sign(1) * cal.worstPercentError, 2)} % of nominal (deviation ${fmt(cal.worstPercentError, 2)} %)`,
    against: `every level within ${fmt(backLimit.value, 1)} % of nominal`,
    outcome: cal.worstPercentError <= backLimit.value ? 'pass' : 'fail',
    line: `Reading each standard back off the fitted line, the worst level was out by ${fmt(cal.worstPercentError, 2)} %.`,
    notes: [
      backLimit.source,
      'This is the honest question: not how well the line is drawn, but how badly one reading can be misread from it. It catches a bad point that r-squared hides.',
    ],
  });

  const sig = cal.interceptP < 0.05;
  rows.push({
    label: 'Intercept against zero',
    found: `${fmt(cal.intercept, 5)} (95 % CI ${fmt(cal.ciIntercept[0], 5)} to ${fmt(cal.ciIntercept[1], 5)}), t = ${fmt(cal.interceptT, 3)}, ${pText(cal.interceptP)}`,
    against: 'not significantly different from zero, or small enough not to matter',
    outcome: cal.interceptMatters ? 'fail' : ('pass' as Outcome),
    line: cal.interceptMatters
      ? `The intercept is ${fmt(cal.intercept, 5)}, significantly different from zero (${pText(cal.interceptP)}) and large enough to shift a result. Something is adding absorbance that is not the drug.`
      : sig
        ? `The intercept is ${fmt(cal.intercept, 5)}. It is statistically different from zero (${pText(cal.interceptP)}) but too small to shift a result, which is what a large number of readings does to a trivial offset.`
        : `The intercept is ${fmt(cal.intercept, 5)}, not significantly different from zero (${pText(cal.interceptP)}), as it should be.`,
    notes: cal.interceptMatters
      ? [
          'An intercept that matters has a cause, and it is worth finding before anything else is measured. In this formulation the likeliest are, in order: excipients absorbing at the wavelength chosen - gellan gum scatters light and dodecyl maltoside and many buffers absorb strongly below about 240 nm - a blank that is not the same matrix as the standards, a dirty or mismatched cuvette, and stray light at the short-wavelength end.',
          'Moving to the longer-wavelength band usually fixes an excipient intercept, at the cost of sensitivity. That trade is the point of the specificity work.',
        ]
      : undefined,
  });

  return rows;
}

// ---------------------------------------------------------------------------
// Planning the standards: stock, aliquots, and what each one comes out at.

export interface AliquotPlan {
  /** 1, 2, 3 ... */
  n: number;
  /** Volume of stock to take, in mL. */
  aliquot: number;
  /** Volume to make up to, in mL. */
  madeUpTo: number;
  /** What that gives. */
  conc: number;
  /** Predicted absorbance, if an absorptivity was supplied. */
  expectedAbs?: number;
  warnings: string[];
}

export interface PlanInput {
  /** Concentration of the stock, same unit as the wanted concentrations. */
  stockConc: number;
  /** The concentrations wanted, in order. At most 15. */
  wanted: number[];
  /** Volume each standard is made up to, in mL. */
  finalVolume: number;
  /** Smallest volume the pipettes can deliver accurately, in mL. */
  smallestPipette?: number;
  /** A1%, 1 cm, or any absorptivity, to predict absorbance. Optional. */
  absorptivity?: number;
}

export const MAX_STANDARDS = 15;

/**
 * Work out the aliquot of stock for each standard.
 *
 * The warnings are the useful part. A dilution scheme that is arithmetically
 * correct can still be impossible to do accurately: taking 0.05 mL with a
 * 1 mL graduated pipette is the single commonest reason a calibration curve
 * has a bad bottom point, and nothing about the arithmetic shows it.
 */
export function planAliquots(input: PlanInput): AliquotPlan[] {
  const { stockConc, finalVolume } = input;
  const smallest = input.smallestPipette ?? 0.1;
  if (!(stockConc > 0) || !(finalVolume > 0)) return [];
  const wanted = input.wanted.filter((c) => Number.isFinite(c) && c >= 0).slice(0, MAX_STANDARDS);
  return wanted.map((conc, i) => {
    const aliquot = (conc * finalVolume) / stockConc;
    const warnings: string[] = [];
    if (aliquot > finalVolume) {
      warnings.push(
        `Impossible: this needs ${fmt(aliquot, 3)} mL of stock made up to ${fmt(finalVolume, 2)} mL. The standard is stronger than the stock. Make a stronger stock, or drop this level.`,
      );
    } else if (conc > 0 && aliquot < smallest) {
      warnings.push(
        `Only ${fmt(aliquot, 3)} mL of stock, below the ${fmt(smallest, 3)} mL you said you can measure accurately. This is the commonest reason the lowest standard is the worst point on a curve. Make an intermediate dilution of the stock and take a larger volume of that.`,
      );
    }
    if (input.absorptivity != null && conc * input.absorptivity > 1.2) {
      warnings.push(
        `Predicted absorbance about ${fmt(conc * input.absorptivity, 2)}. Above roughly 1.0 the relationship bends and stray light starts to matter; a point up here is what makes a calibration fail the lack-of-fit test.`,
      );
    }
    return {
      n: i + 1,
      aliquot,
      madeUpTo: finalVolume,
      conc,
      expectedAbs: input.absorptivity != null ? conc * input.absorptivity : undefined,
      warnings,
    };
  });
}

/** Evenly spaced concentrations from low to high, for a starting scheme. */
export function evenLevels(low: number, high: number, count: number): number[] {
  const n = Math.max(2, Math.min(MAX_STANDARDS, Math.floor(count)));
  if (!(high > low)) return [];
  const step = (high - low) / (n - 1);
  return Array.from({ length: n }, (_, i) => Number((low + i * step).toFixed(6)));
}

/**
 * How much drug to weigh for a stock.
 *
 * Returns milligrams. The salt correction is the part that is quietly got
 * wrong: sumatriptan succinate is the salt you weigh and sumatriptan is
 * usually what a result is reported as, and the two differ by about a third.
 * If a result is to be reported as base, the weight has to be corrected, and
 * the thesis has to say which it is reporting.
 */
export function stockWeight(conc: number, volumeMl: number, saltFactor = 1): number {
  if (!(conc > 0) || !(volumeMl > 0)) return NaN;
  return conc * volumeMl * saltFactor;
}

export interface Spread {
  mean: number;
  sd: number;
  rsd: number;
}

/** Repeatability at one level, for the precision of the curve itself. */
export function levelSpread(readings: readonly number[]): Spread | null {
  const vals = readings.filter((v) => Number.isFinite(v));
  if (vals.length < 2) return null;
  const m = mean(vals);
  const s = sd(vals);
  return { mean: m, sd: s, rsd: m === 0 ? NaN : (s / m) * 100 };
}

// ---------------------------------------------------------------------------
// The value kept with an entry.

export interface CalibrationValue {
  type: 'calibration';
  /** Which medium this curve was measured in. */
  medium: string;
  /** The wavelength used, in nm - the one YOU found, not the one in a paper. */
  lambda: number | null;
  /** What the literature reports for this medium, for comparison only. */
  reportedLambda?: string;
  /** Unit of the concentrations, e.g. "\u00b5g/mL". */
  unit: string;
  points: CalPoint[];
  /** The placebo read at the same wavelength, for specificity. */
  placebo: number | null;
  /** A standard at the working concentration, to judge the placebo against. */
  analyte: number | null;
  /** Limits the laboratory set. */
  limits: { r2: number; backCalculation: number };
  notes?: string;
}

export function emptyCalibration(): CalibrationValue {
  return {
    type: 'calibration',
    medium: '',
    lambda: null,
    unit: '\u00b5g/mL',
    points: [
      { conc: 5, readings: [] },
      { conc: 10, readings: [] },
      { conc: 15, readings: [] },
      { conc: 20, readings: [] },
      { conc: 25, readings: [] },
      { conc: 30, readings: [] },
    ],
    placebo: null,
    analyte: null,
    limits: { r2: 0.999, backCalculation: 2 },
  };
}

export function isCalibration(v: unknown): v is CalibrationValue {
  return !!v && typeof v === 'object' && (v as CalibrationValue).type === 'calibration';
}

export function calibrationIsEmpty(v: CalibrationValue): boolean {
  return (
    !v.medium.trim() &&
    v.lambda == null &&
    v.placebo == null &&
    v.analyte == null &&
    v.points.every((p) => p.readings.filter((r) => Number.isFinite(r)).length === 0)
  );
}

/** Everything the screen and the report need, worked out in one place. */
export interface CalibrationReport {
  fit: Calibration | null;
  lof: LackOfFit | null;
  rows: Judged[];
  /** True only when every row was judged and none failed. */
  allPassed: boolean;
  /** Said plainly when a curve cannot be judged yet. */
  blocked: string | null;
}

export function calibrationReport(v: CalibrationValue): CalibrationReport {
  const fit = fitCalibration(v.points);
  if (!fit) {
    return {
      fit: null,
      lof: null,
      rows: [],
      allPassed: false,
      blocked:
        'A calibration needs readings at three or more concentrations before anything can be worked out from it.',
    };
  }
  const rows = judgeLinearity(fit, {
    r2: {
      value: v.limits.r2,
      source: 'Set by this laboratory for this procedure. ICH Q2 names linearity as a characteristic to assess; it sets no number.',
    },
    backCalculation: {
      value: v.limits.backCalculation,
      source: 'Set by this laboratory for this procedure. ICH Q2 sets no number.',
    },
  });
  const lof = lackOfFit(v.points);
  if (lof) rows.push(lof.judged);
  else
    rows.push({
      label: 'Lack of fit (is a straight line the right shape?)',
      found: 'not testable',
      against: 'needs four or more levels with genuine replicates at at least one',
      outcome: 'unjudged',
      line: 'Whether a straight line is the right shape could not be tested: it needs four or more levels with separately prepared replicates at at least one of them. Without it, r-squared is the only evidence about the shape of the line, and r-squared cannot detect a gentle curve.',
    });

  if (v.placebo != null && v.analyte != null) {
    const s = specificityOf(v.placebo, v.analyte);
    if (s) rows.push(s);
  } else {
    rows.push({
      label: 'Specificity (placebo at this wavelength)',
      found: 'not measured',
      against: 'the placebo read at the same wavelength, against a standard',
      outcome: 'unjudged',
      line: 'The placebo was not read at this wavelength, so nothing is known about whether the excipients interfere. For a gellan and dodecyl maltoside formulation read in the ultraviolet this is not a formality: the polymer scatters light and the scatter rises steeply as wavelength falls. A calibration built on drug in water cannot show it.',
    });
  }

  return {
    fit,
    lof,
    rows,
    allPassed: rows.every((r) => r.outcome === 'pass'),
    blocked: null,
  };
}

/**
 * Placebo interference at the chosen wavelength.
 *
 * Deliberately separate from the chromatographic specificity in
 * validation.ts: in UV there is no retention time to separate anything, so
 * the placebo response is not merely a check, it is the whole of what a
 * simple UV method can say about specificity - which is itself the argument
 * for reading at the longer wavelength.
 */
export function specificityOf(placebo: number, analyte: number, limitPct = 2): Judged | null {
  if (!Number.isFinite(placebo) || !Number.isFinite(analyte) || analyte === 0) return null;
  const pct = (Math.abs(placebo) / Math.abs(analyte)) * 100;
  const ok = pct <= limitPct;
  return {
    label: 'Specificity (placebo at this wavelength)',
    found: `the placebo reads ${fmt(pct, 2)} % of the standard`,
    against: `not more than ${fmt(limitPct, 1)} %`,
    outcome: ok ? 'pass' : 'fail',
    line: ok
      ? `At this wavelength the placebo gives ${fmt(pct, 2)} % of the standard's absorbance, so the excipients do not meaningfully interfere.`
      : `At this wavelength the placebo gives ${fmt(pct, 2)} % of the standard's absorbance. The excipients interfere, and every assay result measured here is high by roughly that much.`,
    notes: ok
      ? [
          'In ultraviolet spectrophotometry there is no retention time to separate anything, so a clean placebo is most of what the technique can say about specificity. It still cannot see a degradation product that absorbs where the drug does - that needs forced-degradation samples, and ideally a separation.',
        ]
      : [
          'Two things usually cause this, and they are fixed differently. Absorption by an excipient falls away at longer wavelengths, so moving from the strong band near 226 nm to the weaker one near 282 nm often clears it, at the cost of sensitivity. Light SCATTERED by the gellan does not absorb at all but reads exactly like absorbance; it also falls with wavelength, and filtering or centrifuging the sample reduces it further.',
          'Do not subtract the placebo and carry on. A blank correction hides an interference that may not be constant across the range, and a calibration that needs one is not specific - say so, or change the wavelength.',
        ],
  };
}
