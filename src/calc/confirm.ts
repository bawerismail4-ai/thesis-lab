// The confirmation batch: did the optimum the model promised actually happen?
//
// An optimisation design ends with a predicted best setting and a predicted
// value for each response. That prediction is an extrapolation from a handful
// of runs through a fitted surface, and it is worth exactly nothing until the
// formulation has been made at those settings and measured.
//
// Examiners ask about this more reliably than about anything else in a design
// chapter, and the honest answer has three parts: what the model predicted,
// what was measured, and whether the difference is inside what the model
// itself said its uncertainty was. The third part is the one students usually
// leave out, and it is the only one that distinguishes "close enough" from
// "I decided it was close enough".
//
// THE TWO INTERVALS, AND WHY THEY DIFFER
// A CONFIDENCE interval is for the mean response at that point: where the
// surface really sits. A PREDICTION interval is for a single new batch, and
// is always wider, because one batch carries the experimental error of making
// and measuring it on top of the uncertainty in the surface.
//
//   confidence: y ± t × s × sqrt(x' (X'X)^-1 x)
//   prediction: y ± t × s × sqrt(1 + x' (X'X)^-1 x)
//
// A single confirmation batch is a single new batch, so a prediction interval
// is the one to judge it against. The app reports both, because the narrower
// confidence interval is what a reader compares two formulations with.

import { tCritical } from './distributions';
import { predict, termValue, type ResponseFit } from './rsm';

/** How far a point sits from the middle of the design, in the model's terms. */
export function leverageAt(fit: ResponseFit, coded: number[]): number {
  const x = fit.terms.map((t) => termValue(t, coded));
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < x.length; j++) sum += x[i] * fit.xtxInv[i][j] * x[j];
  }
  return sum;
}

export interface Interval {
  value: number;
  low: number;
  high: number;
  /** The half-width, so a report can say "± 3.2". */
  margin: number;
}

/**
 * Where the model says a single new batch made at these settings should land.
 *
 * Returns null where the model has no degrees of freedom left for error — a
 * saturated model fits its own runs perfectly and can say nothing about a new
 * one, which is a real limitation and not a number to invent around.
 */
export function predictionInterval(
  fit: ResponseFit,
  coded: number[],
  confidence = 0.95,
): Interval | null {
  const df = fit.n - fit.termCount;
  if (df < 1) return null;
  const lev = leverageAt(fit, coded);
  if (!Number.isFinite(lev) || lev < 0) return null;
  const t = tCritical(confidence, df);
  const margin = t * fit.rmse * Math.sqrt(1 + lev);
  const value = predict(fit.terms, fit.coefficients, coded);
  if (!Number.isFinite(margin) || !Number.isFinite(value)) return null;
  return { value, low: value - margin, high: value + margin, margin };
}

/** Where the surface itself sits at these settings: narrower, and not the
 * interval to judge one batch against. */
export function confidenceInterval(
  fit: ResponseFit,
  coded: number[],
  confidence = 0.95,
): Interval | null {
  const df = fit.n - fit.termCount;
  if (df < 1) return null;
  const lev = leverageAt(fit, coded);
  if (!Number.isFinite(lev) || lev < 0) return null;
  const t = tCritical(confidence, df);
  const margin = t * fit.rmse * Math.sqrt(lev);
  const value = predict(fit.terms, fit.coefficients, coded);
  if (!Number.isFinite(margin) || !Number.isFinite(value)) return null;
  return { value, low: value - margin, high: value + margin, margin };
}

export type ConfirmVerdict = 'inside' | 'outside' | 'nointerval' | 'nodata';

export interface ResponseCheck {
  responseIndex: number;
  name: string;
  unit?: string;
  predicted: number;
  /** Every measurement of the confirmation batch, so n is visible. */
  measured: number[];
  mean: number | null;
  sd: number | null;
  /** Measured mean minus predicted. */
  difference: number | null;
  /** The difference as a percentage of the prediction. */
  percentError: number | null;
  prediction: Interval | null;
  confidence: Interval | null;
  verdict: ConfirmVerdict;
  /** One line a person can read. */
  line: string;
}

const fmtN = (n: number, dp = 3) => {
  const r = Number(n.toFixed(dp));
  return String(r);
};

function meanSd(xs: number[]): { mean: number | null; sd: number | null } {
  const ok = xs.filter((x) => Number.isFinite(x));
  if (!ok.length) return { mean: null, sd: null };
  const mean = ok.reduce((a, b) => a + b, 0) / ok.length;
  if (ok.length < 2) return { mean, sd: null };
  const v = ok.reduce((s, x) => s + (x - mean) ** 2, 0) / (ok.length - 1);
  return { mean, sd: Math.sqrt(v) };
}

/** One response of a confirmation batch, judged against its own model. */
export function checkResponse(
  fit: ResponseFit,
  coded: number[],
  measured: number[],
  unit?: string,
  confidence = 0.95,
): ResponseCheck {
  const prediction = predictionInterval(fit, coded, confidence);
  const conf = confidenceInterval(fit, coded, confidence);
  const predicted = predict(fit.terms, fit.coefficients, coded);
  const { mean, sd } = meanSd(measured);
  const difference = mean == null ? null : mean - predicted;
  const percentError =
    mean == null || predicted === 0 ? null : ((mean - predicted) / Math.abs(predicted)) * 100;

  let verdict: ConfirmVerdict;
  if (mean == null) verdict = 'nodata';
  else if (!prediction) verdict = 'nointerval';
  else verdict = mean >= prediction.low && mean <= prediction.high ? 'inside' : 'outside';

  const u = unit ? ` ${unit}` : '';
  const pct = (confidence * 100).toFixed(0);
  let line: string;
  if (verdict === 'nodata') {
    line = `${fit.responseName}: predicted ${fmtN(predicted)}${u}, not yet measured.`;
  } else if (verdict === 'nointerval') {
    line =
      `${fit.responseName}: predicted ${fmtN(predicted)}${u}, measured ${fmtN(mean!)}${u}` +
      ` (${fmtN(percentError ?? 0, 1)} % away). The model has no degrees of freedom left for error, so it cannot` +
      ' say how wide its own uncertainty is, and this comparison cannot be judged statistically.';
  } else if (verdict === 'inside') {
    line =
      `${fit.responseName}: predicted ${fmtN(predicted)}${u}, measured ${fmtN(mean!)}${u}` +
      ` (${fmtN(percentError ?? 0, 1)} % away), inside the ${pct} % prediction interval of` +
      ` ${fmtN(prediction!.low)} to ${fmtN(prediction!.high)}${u}. The model held.`;
  } else {
    line =
      `${fit.responseName}: predicted ${fmtN(predicted)}${u}, measured ${fmtN(mean!)}${u}` +
      ` (${fmtN(percentError ?? 0, 1)} % away), OUTSIDE the ${pct} % prediction interval of` +
      ` ${fmtN(prediction!.low)} to ${fmtN(prediction!.high)}${u}. The model did not hold here.`;
  }

  return {
    responseIndex: fit.responseIndex,
    name: fit.responseName,
    ...(unit ? { unit } : {}),
    predicted,
    measured,
    mean,
    sd,
    difference,
    percentError,
    prediction,
    confidence: conf,
    verdict,
    line,
  };
}

export interface Confirmation {
  checks: ResponseCheck[];
  /** How many responses were measured and judged. */
  judged: number;
  inside: number;
  outside: number;
  /** True only when every judged response landed inside its interval. */
  held: boolean;
  /** One line for the top of a report. */
  summary: string;
  /** What has to be said alongside it. */
  notes: string[];
}

/**
 * Judge a whole confirmation batch.
 *
 * `measured` is keyed by response index, with every repeat measurement, so
 * that the number of replicates is visible rather than hidden in a mean.
 */
export function confirmBatch(
  fits: ResponseFit[],
  coded: number[],
  measured: Record<number, number[]>,
  units: Record<number, string | undefined> = {},
  confidence = 0.95,
): Confirmation {
  const checks = fits.map((f) =>
    checkResponse(f, coded, measured[f.responseIndex] ?? [], units[f.responseIndex], confidence),
  );
  const judged = checks.filter((c) => c.verdict === 'inside' || c.verdict === 'outside').length;
  const inside = checks.filter((c) => c.verdict === 'inside').length;
  const outside = checks.filter((c) => c.verdict === 'outside').length;
  const held = judged > 0 && outside === 0;

  const notes: string[] = [];
  if (checks.some((c) => c.verdict === 'nointerval')) {
    notes.push(
      'At least one model has no degrees of freedom left for error, so it cannot state its own uncertainty. Reduce the model, or add centre points, before claiming the confirmation succeeded for that response.',
    );
  }
  if (checks.some((c) => (c.measured.length ?? 0) === 1 && c.verdict !== 'nodata')) {
    notes.push(
      'A confirmation measured once cannot be told apart from an ordinary batch-to-batch difference. Three replicates is the usual minimum, and lets you quote a standard deviation beside the mean.',
    );
  }
  if (checks.some((c) => c.verdict === 'nodata')) {
    notes.push('Some responses have not been measured on the confirmation batch yet.');
  }
  const far = checks.filter((c) => c.percentError != null && Math.abs(c.percentError) > 10 && c.verdict === 'inside');
  if (far.length) {
    notes.push(
      `${far.map((c) => c.name).join(', ')} landed inside the interval but more than 10 % away from the prediction. Inside a wide interval is a weaker result than it looks; quote the interval, not only the percentage.`,
    );
  }

  let summary: string;
  if (judged === 0) {
    summary = 'The confirmation batch has not been measured yet, so the optimum is still only a prediction.';
  } else if (held) {
    summary = `All ${judged} measured ${judged === 1 ? 'response' : 'responses'} fell inside their ${(confidence * 100).toFixed(0)} % prediction intervals. The model held at the optimum.`;
  } else {
    summary = `${outside} of ${judged} measured ${judged === 1 ? 'response' : 'responses'} fell outside the ${(confidence * 100).toFixed(0)} % prediction interval. The model did not hold at the optimum, and that has to be reported rather than explained away.`;
  }

  return { checks, judged, inside, outside, held, summary, notes };
}

/** The paragraph for the results chapter. */
export function confirmText(c: Confirmation, settings: string): string {
  const lines = ['Confirmation of the optimised formulation', ''];
  if (settings.trim()) lines.push(`Made at: ${settings.trim()}`, '');
  lines.push(c.summary, '');
  for (const ch of c.checks) {
    lines.push(ch.line);
    if (ch.mean != null && ch.measured.length > 1) {
      lines.push(
        `  n = ${ch.measured.length}${ch.sd != null ? `, standard deviation ${fmtN(ch.sd)}` : ''} (${ch.measured.map((m) => fmtN(m)).join(', ')}).`,
      );
    }
    if (ch.confidence) {
      lines.push(
        `  The surface itself sits between ${fmtN(ch.confidence.low)} and ${fmtN(ch.confidence.high)} at this point; a single new batch is judged against the wider prediction interval above.`,
      );
    }
  }
  if (c.notes.length) {
    lines.push('');
    for (const n of c.notes) lines.push(`Note: ${n}`);
  }
  return lines.join('\n');
}
