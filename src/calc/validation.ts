// Validating an analytical procedure: ICH Q2 in arithmetic.
//
// A thesis that measures sumatriptan by HPLC has to show the method can be
// trusted before any result from it means anything. That is a chapter of its
// own, and it is mostly a set of small calculations done on deliberately
// designed data: spiked recoveries, repeat injections, a placebo blank, the
// same analysis repeated on another day.
//
// ONE THING TO BE CLEAR ABOUT, BECAUSE IT IS THE MOST COMMON ERROR IN A
// METHODS CHAPTER. ICH Q2 names the characteristics that have to be assessed -
// specificity and selectivity, accuracy, precision, the reportable range,
// detection and quantitation limits, linearity - and it says the criteria
// should follow from the intended purpose of the procedure. It does NOT set
// the numbers. "RSD must not exceed 2 %", "recovery 98 to 102 %", "r-squared
// at least 0.999" are conventions from laboratory practice, from the
// pharmacopoeias and from what reviewers expect, not requirements of the
// guideline. A sentence in a thesis that says "ICH requires an RSD below 2 %"
// is wrong, and an examiner who knows the guideline will say so.
//
// So every criterion here is a DEFAULT THAT CAN BE CHANGED, each one carries a
// note saying where the conventional figure comes from, and the report says in
// as many words that the limits are the laboratory's own.

import { mean, rsd, sd } from './stats';
import { tCritical } from './distributions';

export type Outcome = 'pass' | 'fail' | 'nodata' | 'unjudged';

export interface Criterion {
  /** The limit itself. */
  value: number;
  /** Where the conventional figure comes from, in plain words. */
  source: string;
}

export interface Judged {
  label: string;
  /** What was found, written out. */
  found: string;
  /** The limit it was judged against, written out. */
  against: string;
  outcome: Outcome;
  /** The sentence for the report. */
  line: string;
  /** Anything that has to be said alongside it. */
  notes?: string[];
}

const fmt = (n: number, dp = 3): string => (Number.isFinite(n) ? String(Number(n.toFixed(dp))) : '-');

// ---------------------------------------------------------------------------
// Accuracy, as recovery from spiked samples.

export interface RecoveryLevel {
  /** What the level is called: "80 %", "100 %", "120 %". */
  label: string;
  /** How much was added, in whatever unit, one entry per replicate. */
  added: number[];
  /** How much was found, same order. */
  found: number[];
}

export interface LevelResult {
  label: string;
  n: number;
  /** Per-replicate recoveries, as percentages. */
  recoveries: number[];
  meanRecovery: number;
  sdRecovery: number;
  rsdRecovery: number;
  outcome: Outcome;
}

export interface Accuracy {
  levels: LevelResult[];
  /** Every replicate at every level, pooled. */
  n: number;
  meanRecovery: number;
  sdRecovery: number;
  rsdRecovery: number;
  /** 95 % confidence range for the mean recovery. */
  ciLow: number;
  ciHigh: number;
  /** True when the confidence range for the mean sits inside the band. */
  meanInside: boolean;
  judged: Judged;
}

/**
 * Accuracy from spiked recoveries.
 *
 * The usual design is three concentrations spanning the range, three
 * replicates at each, so nine determinations. The app reports each level
 * separately as well as pooled, because a method that recovers 99 % overall
 * while recovering 93 % at the bottom level is not an accurate method - it is
 * an inaccurate method with a flattering average, and pooling hides it.
 *
 * It also reports a confidence interval for the mean recovery. A mean of
 * 101 % from nine determinations with an RSD of 4 % does not establish that
 * the method recovers between 98 and 102 %; the interval is what says whether
 * the data can carry that claim.
 */
export function accuracy(
  levels: RecoveryLevel[],
  band: { low: Criterion; high: Criterion } = {
    low: { value: 98, source: 'A 98 to 102 % band is the convention for an assay of a drug product. It is laboratory practice and what reviewers expect, not a figure set by ICH Q2.' },
    high: { value: 102, source: 'See above.' },
  },
): Accuracy | null {
  const results: LevelResult[] = [];
  const all: number[] = [];
  for (const lv of levels) {
    const n = Math.min(lv.added.length, lv.found.length);
    const recoveries: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = lv.added[i];
      const f = lv.found[i];
      if (Number.isFinite(a) && Number.isFinite(f) && a !== 0) recoveries.push((f / a) * 100);
    }
    if (!recoveries.length) continue;
    const m = mean(recoveries);
    results.push({
      label: lv.label,
      n: recoveries.length,
      recoveries,
      meanRecovery: m,
      sdRecovery: recoveries.length > 1 ? sd(recoveries) : NaN,
      rsdRecovery: recoveries.length > 1 ? rsd(recoveries) : NaN,
      outcome: m >= band.low.value && m <= band.high.value ? 'pass' : 'fail',
    });
    all.push(...recoveries);
  }
  if (!all.length) return null;
  const m = mean(all);
  const s = all.length > 1 ? sd(all) : NaN;
  const r = all.length > 1 ? rsd(all) : NaN;
  const margin = all.length > 1 ? (tCritical(0.95, all.length - 1) * s) / Math.sqrt(all.length) : NaN;
  const ciLow = m - margin;
  const ciHigh = m + margin;
  const meanInside = m >= band.low.value && m <= band.high.value;
  const intervalInside = Number.isFinite(margin) && ciLow >= band.low.value && ciHigh <= band.high.value;
  const failing = results.filter((x) => x.outcome === 'fail');

  const notes: string[] = [];
  if (meanInside && !intervalInside && Number.isFinite(margin)) {
    notes.push(
      `The mean recovery is inside the band, but its 95 % confidence range (${fmt(ciLow, 2)} to ${fmt(ciHigh, 2)} %) is not. ` +
        'With this much scatter the data do not establish that the method recovers within the band; they are consistent with it. Say so, or add replicates.',
    );
  }
  if (failing.length) {
    notes.push(
      `${failing.map((x) => `${x.label} recovered ${fmt(x.meanRecovery, 2)} %`).join('; ')}. A level outside the band is a failure at that level, whatever the pooled mean says.`,
    );
  }
  if (results.length < 3) {
    notes.push(`Accuracy was assessed at ${results.length} ${results.length === 1 ? 'level' : 'levels'}. Three levels across the range, three replicates each, is the usual design.`);
  }
  if (results.some((x) => x.n < 3)) {
    notes.push('At least one level has fewer than three replicates, so its scatter cannot be estimated.');
  }

  return {
    levels: results,
    n: all.length,
    meanRecovery: m,
    sdRecovery: s,
    rsdRecovery: r,
    ciLow,
    ciHigh,
    meanInside,
    judged: {
      label: 'Accuracy (recovery)',
      found: `${fmt(m, 2)} %${Number.isFinite(r) ? `, RSD ${fmt(r, 2)} %` : ''} from ${all.length} determinations`,
      against: `${fmt(band.low.value, 2)} to ${fmt(band.high.value, 2)} %`,
      outcome: failing.length || !meanInside ? 'fail' : 'pass',
      line:
        failing.length || !meanInside
          ? `Mean recovery ${fmt(m, 2)} % over ${all.length} determinations: OUTSIDE the ${fmt(band.low.value, 2)} to ${fmt(band.high.value, 2)} % band the laboratory set.`
          : `Mean recovery ${fmt(m, 2)} % over ${all.length} determinations, inside the ${fmt(band.low.value, 2)} to ${fmt(band.high.value, 2)} % band the laboratory set.`,
      ...(notes.length ? { notes } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Precision: repeatability, and precision between days or analysts.

export interface PrecisionGroup {
  /** "Day 1", "Analyst B", "Column 2". */
  label: string;
  values: number[];
}

export interface Precision {
  /** Scatter within a group: the method on one day, by one person. */
  repeatabilitySd: number;
  repeatabilityRsd: number;
  /** Degrees of freedom behind the repeatability estimate. */
  repeatabilityDf: number;
  /** The component added by changing day, analyst or instrument. */
  betweenSd: number | null;
  /** Repeatability and the between-group component together. */
  intermediateSd: number | null;
  intermediateRsd: number | null;
  grandMean: number;
  groups: { label: string; n: number; mean: number; sd: number; rsd: number }[];
  judged: Judged[];
}

/**
 * Precision from one or more groups of repeat determinations.
 *
 * With one group this is repeatability alone. With several - different days,
 * analysts or instruments - the between-group component is pulled out by
 * one-way analysis of variance, and intermediate precision is the two added in
 * quadrature:
 *
 *     s_between^2 = (MS_between - MS_within) / n_per_group
 *     s_intermediate = sqrt(s_repeatability^2 + s_between^2)
 *
 * Reporting the pooled RSD of everything instead, as if it were one long run,
 * understates intermediate precision when the days agree and overstates
 * repeatability when they do not. Where the between-group mean square comes
 * out below the within-group one, the between-group variance estimate is
 * negative; that means the data show no day-to-day effect, and the app reports
 * zero and says why rather than printing a square root of a negative number.
 */
export function precision(
  groups: PrecisionGroup[],
  limits: { repeatability?: Criterion; intermediate?: Criterion } = {},
): Precision | null {
  const used = groups.filter((g) => g.values.filter((v) => Number.isFinite(v)).length >= 2);
  if (!used.length) return null;
  const clean = used.map((g) => ({ label: g.label, values: g.values.filter((v) => Number.isFinite(v)) }));
  const all = clean.flatMap((g) => g.values);
  const grandMean = mean(all);

  // Pooled within-group variance: the repeatability.
  let withinSS = 0;
  let withinDf = 0;
  for (const g of clean) {
    const m = mean(g.values);
    withinSS += g.values.reduce((s, v) => s + (v - m) ** 2, 0);
    withinDf += g.values.length - 1;
  }
  const msWithin = withinDf > 0 ? withinSS / withinDf : NaN;
  const repeatabilitySd = Math.sqrt(msWithin);
  const repeatabilityRsd = grandMean !== 0 ? (repeatabilitySd / Math.abs(grandMean)) * 100 : NaN;

  let betweenSd: number | null = null;
  let intermediateSd: number | null = null;
  const notes: string[] = [];
  if (clean.length > 1) {
    const betweenSS = clean.reduce((s, g) => s + g.values.length * (mean(g.values) - grandMean) ** 2, 0);
    const betweenDf = clean.length - 1;
    const msBetween = betweenSS / betweenDf;
    // The harmonic-style average group size, for unequal groups.
    const n = all.length;
    const sumSq = clean.reduce((s, g) => s + g.values.length ** 2, 0);
    const nEff = (n - sumSq / n) / betweenDf;
    const variance = nEff > 0 ? (msBetween - msWithin) / nEff : NaN;
    if (Number.isFinite(variance) && variance > 0) {
      betweenSd = Math.sqrt(variance);
    } else {
      betweenSd = 0;
      notes.push(
        'The groups vary no more than the repeats within them, so the between-group variance works out at zero or below. Read that as no detectable day-to-day effect, not as a perfect method: with few groups the estimate is coarse.',
      );
    }
    intermediateSd = Math.sqrt(repeatabilitySd ** 2 + betweenSd ** 2);
  }
  const intermediateRsd =
    intermediateSd != null && grandMean !== 0 ? (intermediateSd / Math.abs(grandMean)) * 100 : null;

  const repLimit = limits.repeatability ?? {
    value: 2,
    source: 'An RSD of 2 % or below is the usual expectation for the assay of a drug product, from laboratory practice and the pharmacopoeias. ICH Q2 sets no number.',
  };
  const judged: Judged[] = [
    {
      label: 'Precision - repeatability',
      found: `RSD ${fmt(repeatabilityRsd, 2)} % (${withinDf + clean.length} determinations, ${withinDf} degrees of freedom)`,
      against: `not more than ${fmt(repLimit.value, 2)} %`,
      outcome: Number.isFinite(repeatabilityRsd) ? (repeatabilityRsd <= repLimit.value ? 'pass' : 'fail') : 'nodata',
      line: `Repeatability RSD ${fmt(repeatabilityRsd, 2)} %, against the ${fmt(repLimit.value, 2)} % the laboratory set. ${repLimit.source}`,
      ...(all.length < 6 ? { notes: ['Fewer than six determinations: repeatability is usually assessed on at least six, or on nine across three levels.'] } : {}),
    },
  ];
  if (intermediateRsd != null) {
    const intLimit = limits.intermediate ?? {
      value: 3,
      source: 'Intermediate precision is usually allowed to be a little wider than repeatability; 3 % is a common choice for a drug-product assay. Again a laboratory figure, not an ICH one.',
    };
    judged.push({
      label: 'Precision - intermediate',
      found: `RSD ${fmt(intermediateRsd, 2)} % across ${clean.length} ${clean.length === 2 ? 'groups' : 'groups'} (between-group SD ${fmt(betweenSd ?? 0, 4)})`,
      against: `not more than ${fmt(intLimit.value, 2)} %`,
      outcome: intermediateRsd <= intLimit.value ? 'pass' : 'fail',
      line: `Intermediate precision RSD ${fmt(intermediateRsd, 2)} %, against the ${fmt(intLimit.value, 2)} % the laboratory set. ${intLimit.source}`,
      ...(notes.length ? { notes } : {}),
    });
  }

  return {
    repeatabilitySd,
    repeatabilityRsd,
    repeatabilityDf: withinDf,
    betweenSd,
    intermediateSd,
    intermediateRsd,
    grandMean,
    groups: clean.map((g) => ({
      label: g.label,
      n: g.values.length,
      mean: mean(g.values),
      sd: sd(g.values),
      rsd: rsd(g.values),
    })),
    judged,
  };
}

// ---------------------------------------------------------------------------
// Specificity: does anything but the analyte give a signal?

export interface Specificity {
  /** The blank or placebo response as a percentage of the analyte response. */
  interference: number;
  judged: Judged;
}

/**
 * Specificity from a placebo injection.
 *
 * The number this produces is the placebo response at the analyte's retention
 * time, as a percentage of the response the analyte itself gives at the
 * working concentration. It is a necessary check and not a sufficient one: a
 * co-eluting degradation product gives a clean placebo and an unspecific
 * method, which is what forced-degradation samples and peak purity are for.
 * The report says that rather than letting a clean placebo stand for
 * specificity on its own.
 */
export function specificity(
  placeboResponse: number,
  analyteResponse: number,
  limit: Criterion = {
    value: 2,
    source: 'A placebo response below about 2 % of the analyte response is the usual expectation. A laboratory figure.',
  },
): Specificity | null {
  if (!Number.isFinite(placeboResponse) || !Number.isFinite(analyteResponse) || analyteResponse === 0) return null;
  const interference = (Math.abs(placeboResponse) / Math.abs(analyteResponse)) * 100;
  return {
    interference,
    judged: {
      label: 'Specificity (placebo interference)',
      found: `${fmt(interference, 3)} % of the analyte response`,
      against: `not more than ${fmt(limit.value, 2)} %`,
      outcome: interference <= limit.value ? 'pass' : 'fail',
      line: `The placebo gives ${fmt(interference, 3)} % of the analyte response at the same retention time, against the ${fmt(limit.value, 2)} % the laboratory set.`,
      notes: [
        'A clean placebo shows that the formulation does not interfere. It does not show that a degradation product would not co-elute. Specificity needs forced-degradation samples - acid, alkali, oxidation, heat, light - and a peak-purity check, and those cannot be worked out from a placebo injection.',
      ],
    },
  };
}

// ---------------------------------------------------------------------------
// System suitability, by the chromatographic formulae.

export interface Suitability {
  /** USP tailing factor, from the width at 5 % of peak height. */
  tailing?: number;
  /** Theoretical plates. */
  plates?: number;
  /** Resolution from the next peak. */
  resolution?: number;
  /** RSD of replicate injections of the standard. */
  injectionRsd?: number;
  judged: Judged[];
}

export interface SuitabilityInput {
  /** Retention time of the peak. */
  retentionTime?: number;
  /** Peak width at 5 % of the height, same units as the retention time. */
  widthAt5?: number;
  /** Distance from the peak's leading edge to its centre, at 5 % height. */
  frontAt5?: number;
  /** Peak width at half height. */
  widthAtHalf?: number;
  /** Retention time and half-height width of the neighbouring peak. */
  neighbourRetention?: number;
  neighbourWidthAtHalf?: number;
  /** Areas of replicate injections of the standard. */
  replicateAreas?: number[];
}

/**
 * The checks run before every sequence, by their standard formulae:
 *
 *   tailing   T  = W(0.05) / (2 f)
 *   plates    N  = 5.54 (tR / W(0.5))^2
 *   resolution Rs = 1.18 (tR2 - tR1) / (W(0.5)1 + W(0.5)2)
 *
 * Each is computed only where the measurements it needs are present; a missing
 * one is left out of the report rather than filled with a default.
 */
export function suitability(
  input: SuitabilityInput,
  limits: {
    tailing?: Criterion;
    plates?: Criterion;
    resolution?: Criterion;
    injectionRsd?: Criterion;
  } = {},
): Suitability {
  const out: Suitability = { judged: [] };
  const lim = {
    tailing: limits.tailing ?? { value: 2, source: 'A tailing factor of 2.0 or less is the usual limit, from USP <621>.' },
    plates: limits.plates ?? { value: 2000, source: 'At least 2000 theoretical plates is a common requirement for an isocratic assay.' },
    resolution: limits.resolution ?? { value: 2, source: 'A resolution of at least 2.0 between the analyte and its nearest neighbour is the usual requirement.' },
    injectionRsd: limits.injectionRsd ?? { value: 1, source: 'An RSD of 1 % or less over five or six replicate injections is the usual system-suitability limit for an assay.' },
  };

  if (input.widthAt5 != null && input.frontAt5 != null && input.frontAt5 > 0) {
    const t = input.widthAt5 / (2 * input.frontAt5);
    out.tailing = t;
    out.judged.push({
      label: 'System suitability - tailing factor',
      found: fmt(t, 3),
      against: `not more than ${fmt(lim.tailing.value, 2)}`,
      outcome: t <= lim.tailing.value ? 'pass' : 'fail',
      line: `Tailing factor ${fmt(t, 3)}, from W(0.05) / 2f. ${lim.tailing.source}`,
    });
  }
  if (input.retentionTime != null && input.widthAtHalf != null && input.widthAtHalf > 0) {
    const n = 5.54 * (input.retentionTime / input.widthAtHalf) ** 2;
    out.plates = n;
    out.judged.push({
      label: 'System suitability - theoretical plates',
      found: fmt(n, 0),
      against: `at least ${fmt(lim.plates.value, 0)}`,
      outcome: n >= lim.plates.value ? 'pass' : 'fail',
      line: `${fmt(n, 0)} theoretical plates, from 5.54 (tR / W(0.5))^2. ${lim.plates.source}`,
    });
  }
  if (
    input.retentionTime != null &&
    input.widthAtHalf != null &&
    input.neighbourRetention != null &&
    input.neighbourWidthAtHalf != null &&
    input.widthAtHalf + input.neighbourWidthAtHalf > 0
  ) {
    const rs =
      (1.18 * Math.abs(input.neighbourRetention - input.retentionTime)) /
      (input.widthAtHalf + input.neighbourWidthAtHalf);
    out.resolution = rs;
    out.judged.push({
      label: 'System suitability - resolution',
      found: fmt(rs, 3),
      against: `at least ${fmt(lim.resolution.value, 2)}`,
      outcome: rs >= lim.resolution.value ? 'pass' : 'fail',
      line: `Resolution ${fmt(rs, 3)} from the neighbouring peak, by the half-height formula. ${lim.resolution.source}`,
    });
  }
  const areas = (input.replicateAreas ?? []).filter((a) => Number.isFinite(a));
  if (areas.length >= 2) {
    const r = rsd(areas);
    out.injectionRsd = r;
    out.judged.push({
      label: 'System suitability - replicate injections',
      found: `RSD ${fmt(r, 3)} % over ${areas.length} injections`,
      against: `not more than ${fmt(lim.injectionRsd.value, 2)} %`,
      outcome: r <= lim.injectionRsd.value ? 'pass' : 'fail',
      line: `Replicate injections of the standard give an RSD of ${fmt(r, 3)} % over ${areas.length} injections. ${lim.injectionRsd.source}`,
      ...(areas.length < 5 ? { notes: ['Five or six replicate injections is the usual number; fewer makes the RSD a poor estimate.'] } : {}),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The quantitation limit, and whether it was ever verified.

export interface LimitCheck {
  /** The limit as the calibration line estimates it. */
  estimated: number;
  /** What a determination AT that limit actually did. */
  measuredRsd?: number;
  measuredRecovery?: number;
  judged: Judged;
}

/**
 * Check a quantitation limit against a determination made at it.
 *
 * 10 sigma / S is an estimate from the calibration line, and the guideline
 * calls for it to be validated by analysing samples at that level. Students
 * routinely quote the estimate and stop. An estimate that has never been
 * tested is a prediction, and the app will not let it be reported as a
 * measured limit.
 */
export function quantitationLimit(
  estimated: number,
  measured?: { values: number[]; nominal: number },
  limits: { rsd?: Criterion; recovery?: { low: number; high: number } } = {},
): LimitCheck {
  const rsdLimit = limits.rsd ?? {
    value: 10,
    source: 'An RSD of 10 % or below at the quantitation limit is the usual expectation.',
  };
  const band = limits.recovery ?? { low: 80, high: 120 };
  if (!measured || measured.values.filter((v) => Number.isFinite(v)).length < 2 || !(measured.nominal > 0)) {
    return {
      estimated,
      judged: {
        label: 'Quantitation limit',
        found: `${fmt(estimated, 4)} (estimated as 10 sigma / S)`,
        against: 'to be confirmed by analysing samples at that level',
        outcome: 'unjudged',
        line:
          `The quantitation limit is estimated at ${fmt(estimated, 4)} from the calibration line. It has not been confirmed. ` +
          'An estimate from the line is a prediction about a concentration that was never measured; until samples have been analysed at that level and shown acceptable precision and accuracy, report it as an estimate and say so.',
      },
    };
  }
  const vals = measured.values.filter((v) => Number.isFinite(v));
  const r = rsd(vals);
  const rec = (mean(vals) / measured.nominal) * 100;
  const ok = r <= rsdLimit.value && rec >= band.low && rec <= band.high;
  return {
    estimated,
    measuredRsd: r,
    measuredRecovery: rec,
    judged: {
      label: 'Quantitation limit',
      found: `${fmt(estimated, 4)}; at that level, RSD ${fmt(r, 2)} % and recovery ${fmt(rec, 1)} % over ${vals.length} determinations`,
      against: `RSD not more than ${fmt(rsdLimit.value, 1)} %, recovery ${fmt(band.low, 0)} to ${fmt(band.high, 0)} %`,
      outcome: ok ? 'pass' : 'fail',
      line: ok
        ? `The quantitation limit of ${fmt(estimated, 4)} was confirmed: ${vals.length} determinations at that level gave an RSD of ${fmt(r, 2)} % and ${fmt(rec, 1)} % recovery.`
        : `The quantitation limit of ${fmt(estimated, 4)} was NOT confirmed: ${vals.length} determinations at that level gave an RSD of ${fmt(r, 2)} % and ${fmt(rec, 1)} % recovery, outside what the laboratory set. The working limit is higher than the line suggests.`,
    },
  };
}

// ---------------------------------------------------------------------------
// The report.

export interface ValidationReport {
  rows: Judged[];
  passed: number;
  failed: number;
  unjudged: number;
  /**
   * True only when every characteristic entered was judged and none failed.
   * An unjudged characteristic keeps this false: a method with an unverified
   * quantitation limit is not a validated method with a footnote, it is a
   * method whose validation is unfinished.
   */
  valid: boolean;
  summary: string;
  /** The standing caveats, said once. */
  caveats: string[];
}

export function validationReport(parts: (Judged | Judged[] | null | undefined)[]): ValidationReport {
  const rows: Judged[] = [];
  for (const p of parts) {
    if (!p) continue;
    if (Array.isArray(p)) rows.push(...p);
    else rows.push(p);
  }
  const passed = rows.filter((r) => r.outcome === 'pass').length;
  const failed = rows.filter((r) => r.outcome === 'fail').length;
  const unjudged = rows.filter((r) => r.outcome === 'unjudged' || r.outcome === 'nodata').length;
  const valid = rows.length > 0 && failed === 0 && unjudged === 0 && passed > 0;
  let summary: string;
  if (!rows.length) {
    summary = 'Nothing has been entered, so nothing has been judged.';
  } else if (failed) {
    summary = `${failed} of ${rows.length} characteristics did not meet the criteria set. The method is not validated for its intended purpose until those are resolved, and a chapter that reports them is stronger than one that quietly omits them.`;
  } else if (unjudged) {
    summary = `${passed} characteristics met the criteria set and ${unjudged} could not be judged from what has been entered. Validation is not complete until those are done.`;
  } else {
    summary = `All ${passed} characteristics assessed met the criteria the laboratory set.`;
  }
  return {
    rows,
    passed,
    failed,
    unjudged,
    valid,
    summary,
    caveats: [
      'The numeric limits above are the laboratory\'s own. ICH Q2 names the characteristics that have to be assessed and says the criteria should follow from the intended purpose of the procedure; it does not fix the numbers. Do not write that ICH requires a particular RSD or recovery band - write that the laboratory set it, and why.',
      'Specificity cannot be established by a placebo injection alone. It needs forced-degradation samples and evidence that nothing co-elutes with the analyte.',
      'Robustness - small deliberate changes to flow, pH, column temperature and mobile-phase composition - is assessed by running the method under those changes, and is discussed in ICH Q14 as part of developing the procedure. It is not computed from the data here.',
    ],
  };
}

/** The whole report as plain text, for the methods chapter. */
export function reportText(r: ValidationReport, title = 'Validation of the analytical procedure'): string {
  const lines = [title, '', r.summary, ''];
  for (const row of r.rows) {
    const mark = row.outcome === 'pass' ? 'PASS' : row.outcome === 'fail' ? 'FAIL' : 'not judged';
    lines.push(`${row.label}: ${row.found} (criterion: ${row.against}) - ${mark}`);
    lines.push(`  ${row.line}`);
    for (const n of row.notes ?? []) lines.push(`  Note: ${n}`);
  }
  lines.push('');
  for (const c of r.caveats) lines.push(`Important: ${c}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// The stored form.
//
// A validation worked out in a calculator and never written down is lost when
// the page closes, and cannot reach the backup, the change log or the report.
// Since a validation IS a chapter of the thesis, it is stored as a value on an
// entry like everything else the app records: the raw measurements, the
// criteria that were set, and nothing computed. Every number in the report is
// derived again from these, so a stored report can never drift from the data
// it came from.

export interface ValidationValue {
  type: 'validation';
  /** What was validated: "HPLC assay for sumatriptan in the gel". */
  procedure?: string;
  levels: { label: string; added: number[]; found: number[] }[];
  band: { low: number; high: number };
  precision: { label: string; values: number[] }[];
  limits: { repeatability: number; intermediate: number };
  placebo: number | null;
  analyte: number | null;
  suitability: {
    retentionTime: number | null;
    widthAt5: number | null;
    frontAt5: number | null;
    widthAtHalf: number | null;
    neighbourRetention: number | null;
    neighbourWidthAtHalf: number | null;
    replicateAreas: number[];
  };
  calibration: { concentrations: number[]; signals: number[] };
  loq: { values: number[]; nominal: number | null };
}

export function emptyValidation(): ValidationValue {
  return {
    type: 'validation',
    levels: [
      { label: '80 %', added: [], found: [] },
      { label: '100 %', added: [], found: [] },
      { label: '120 %', added: [], found: [] },
    ],
    band: { low: 98, high: 102 },
    precision: [
      { label: 'Day 1', values: [] },
      { label: 'Day 2', values: [] },
    ],
    limits: { repeatability: 2, intermediate: 3 },
    placebo: null,
    analyte: null,
    suitability: {
      retentionTime: null,
      widthAt5: null,
      frontAt5: null,
      widthAtHalf: null,
      neighbourRetention: null,
      neighbourWidthAtHalf: null,
      replicateAreas: [],
    },
    calibration: { concentrations: [], signals: [] },
    loq: { values: [], nominal: null },
  };
}

export function isValidation(v: unknown): v is ValidationValue {
  return !!v && typeof v === 'object' && (v as ValidationValue).type === 'validation';
}

/** True when nothing at all has been entered. */
export function validationIsEmpty(v: ValidationValue): boolean {
  return (
    v.levels.every((l) => !l.added.length && !l.found.length) &&
    v.precision.every((p) => !p.values.length) &&
    v.placebo == null &&
    v.analyte == null &&
    !v.suitability.replicateAreas.length &&
    v.suitability.retentionTime == null &&
    v.suitability.widthAt5 == null &&
    !v.calibration.concentrations.length &&
    !v.loq.values.length &&
    !(v.procedure ?? '').trim()
  );
}

/**
 * Work the whole report out from a stored value.
 *
 * Nothing computed is stored, so this is the single place a validation is
 * turned into findings - the screen, the report and the PDF all call it, and
 * cannot disagree with one another.
 */
export function reportFor(
  v: ValidationValue,
  calibrationOf: (xs: number[], ys: number[]) => { loq: number } | null,
): ValidationReport {
  const acc = accuracy(
    v.levels.filter((l) => l.added.length && l.found.length),
    {
      low: {
        value: v.band.low,
        source: `A ${v.band.low} to ${v.band.high} % band, set by this laboratory for this procedure. ICH Q2 names accuracy as a characteristic to assess; it does not set the band.`,
      },
      high: { value: v.band.high, source: 'See above.' },
    },
  );
  const prec = precision(
    v.precision.filter((p) => p.values.length >= 2),
    {
      repeatability: { value: v.limits.repeatability, source: 'Set by this laboratory. ICH Q2 sets no number.' },
      intermediate: { value: v.limits.intermediate, source: 'Set by this laboratory. ICH Q2 sets no number.' },
    },
  );
  const spec = v.placebo != null && v.analyte != null ? specificity(v.placebo, v.analyte) : null;
  const s = v.suitability;
  const suit = suitability({
    ...(s.retentionTime != null ? { retentionTime: s.retentionTime } : {}),
    ...(s.widthAt5 != null ? { widthAt5: s.widthAt5 } : {}),
    ...(s.frontAt5 != null ? { frontAt5: s.frontAt5 } : {}),
    ...(s.widthAtHalf != null ? { widthAtHalf: s.widthAtHalf } : {}),
    ...(s.neighbourRetention != null ? { neighbourRetention: s.neighbourRetention } : {}),
    ...(s.neighbourWidthAtHalf != null ? { neighbourWidthAtHalf: s.neighbourWidthAtHalf } : {}),
    replicateAreas: s.replicateAreas,
  });
  const cal =
    v.calibration.concentrations.length >= 3 && v.calibration.signals.length >= 3
      ? calibrationOf(v.calibration.concentrations, v.calibration.signals)
      : null;
  const loq = cal
    ? quantitationLimit(
        cal.loq,
        v.loq.values.length >= 2 && v.loq.nominal != null && v.loq.nominal > 0
          ? { values: v.loq.values, nominal: v.loq.nominal }
          : undefined,
      )
    : null;
  return validationReport([acc?.judged, prec?.judged, spec?.judged, suit.judged.length ? suit.judged : null, loq?.judged]);
}
