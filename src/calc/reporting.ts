// What has to sit under every statistical answer before it can go in a thesis:
// which test was run, on how many readings, which assumptions were checked and
// what the check said, and which version of this app worked it out.
//
// Nothing here guesses. An assumption is reported as met or doubtful only when
// the data were actually tested; where no test is possible \u2014 independence, for
// instance, which depends on how the samples were taken \u2014 it says so plainly.

import { grubbs, normality, varianceRatioTest } from './tests';
import { mean, sd } from './stats';

export type AssumptionVerdict = 'met' | 'doubtful' | 'untestable' | 'too-few';

export interface AssumptionCheck {
  name: string;
  verdict: AssumptionVerdict;
  /** What the check found, in words. */
  detail: string;
}

export interface StatSample {
  label: string;
  values: number[];
}

export interface StatReport {
  /** The test that was run, named the way a paper would name it. */
  test: string;
  /** How many readings, group by group. */
  n: string;
  /** Total readings. */
  total: number;
  assumptions: AssumptionCheck[];
  /** Which program produced the number. */
  software: string;
  /** The whole thing as lines of text, for a report or the clipboard. */
  lines: string[];
}

/** Which family of test is being reported, so the right assumptions are listed. */
export type StatKind =
  | 'one-sample-t'
  | 'paired-t'
  | 'pooled-t'
  | 'welch-t'
  | 'anova'
  | 'variance-ratio'
  | 'correlation'
  | 'regression'
  | 'rank'
  | 'profile'
  | 'outlier'
  | 'stability'
  | 'model'
  | 'descriptive';

export const APP_NAME = 'Thesis Lab';

/** The app version, or "unknown" when the page was not built by Vite. */
export function appVersion(): string {
  try {
    return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** The line a methods section needs: what did the arithmetic. */
export function softwareNote(): string {
  return `${APP_NAME} ${appVersion()}, calculated on the device (no external statistics package)`;
}

/** "n = 12 in all: Batch A 6, Batch B 6". */
export function describeSamples(samples: StatSample[]): string {
  const counts = samples.map((s) => `${s.label} ${s.values.length}`);
  const total = samples.reduce((t, s) => t + s.values.length, 0);
  if (samples.length === 0) return 'n = 0';
  if (samples.length === 1) return `n = ${total}`;
  return `n = ${total} in all: ${counts.join(', ')}`;
}

const TOO_FEW_FOR_NORMALITY = 5;

function normalityCheck(samples: StatSample[], noun = 'readings'): AssumptionCheck {
  const title = `The ${noun} follow a normal distribution`;
  const tested = samples.filter((s) => s.values.length >= TOO_FEW_FOR_NORMALITY);
  if (tested.length === 0) {
    return {
      name: title,
      verdict: 'too-few',
      detail: `Not checked: a normality test needs at least ${TOO_FEW_FOR_NORMALITY} values in a group, and there are fewer. With so few, this assumption rests on what is known about the measurement, not on the data.`,
    };
  }
  const bad: string[] = [];
  const good: string[] = [];
  for (const s of tested) {
    const r = normality(s.values);
    if (!r) continue;
    const text = `${s.label}: A\u00b2 = ${r.a2.toPrecision(4)}, p = ${r.p.toPrecision(3)}`;
    if (r.normal) good.push(text);
    else bad.push(text);
  }
  const untested = samples.length - tested.length;
  const tail = untested > 0 ? ` ${untested} group${untested === 1 ? ' was' : 's were'} too small to test.` : '';
  if (bad.length) {
    return {
      name: title,
      verdict: 'doubtful',
      detail: `Checked with the Anderson-Darling test; it is doubtful for ${bad.join('; ')}.${good.length ? ` It held for ${good.join('; ')}.` : ''}${tail} Consider a rank-based test instead, or look for an outlier.`,
    };
  }
  return {
    name: title,
    verdict: 'met',
    detail: `Checked with the Anderson-Darling test and not rejected (${good.join('; ')}).${tail}`,
  };
}

function varianceCheck(samples: StatSample[]): AssumptionCheck {
  const usable = samples.filter((s) => s.values.length >= 2);
  const name = 'The groups scatter by about the same amount';
  if (usable.length < 2) {
    return { name, verdict: 'too-few', detail: 'Not checked: two groups of at least two readings each are needed.' };
  }
  if (usable.length === 2) {
    const r = varianceRatioTest(usable[0].values, usable[1].values);
    if (!r) return { name, verdict: 'too-few', detail: 'Not checked: at least one group has no scatter at all.' };
    return {
      name,
      verdict: r.significant ? 'doubtful' : 'met',
      detail: `Checked with an F-test for equal spread: F = ${r.statistic.toPrecision(4)}, p = ${r.p.toPrecision(3)}. ${
        r.significant ? 'The spreads differ, so the pooled t-test is not safe; use Welch.' : 'No difference in spread was found.'
      }`,
    };
  }
  // Several groups: the usual rule of thumb is the ratio of the largest to the
  // smallest standard deviation.
  const sds = usable.map((s) => ({ label: s.label, s: sd(s.values) })).filter((x) => x.s > 0);
  if (sds.length < 2) return { name, verdict: 'too-few', detail: 'Not checked: the groups have no scatter to compare.' };
  const biggest = sds.reduce((a, b) => (b.s > a.s ? b : a));
  const smallest = sds.reduce((a, b) => (b.s < a.s ? b : a));
  const ratio = biggest.s / smallest.s;
  return {
    name,
    verdict: ratio <= 2 ? 'met' : 'doubtful',
    detail: `The widest standard deviation (${biggest.label}, ${biggest.s.toPrecision(4)}) is ${ratio.toPrecision(3)} times the narrowest (${smallest.label}, ${smallest.s.toPrecision(4)}). ${
      ratio <= 2
        ? 'A ratio of 2 or less is the usual rule of thumb for calling the spreads equal.'
        : 'Above about 2 the ANOVA p-value becomes unreliable, especially with unequal group sizes; consider a rank-based test or a transformation.'
    }`,
  };
}

function independenceCheck(): AssumptionCheck {
  return {
    name: 'The readings are independent of each other',
    verdict: 'untestable',
    detail:
      'Nothing in the numbers can show this. It holds only if each reading came from a separately prepared and separately measured sample: three readings from one vial are not three independent results.',
  };
}

function pairingCheck(samples: StatSample[]): AssumptionCheck {
  const name = 'The two columns are matched pair by pair';
  const [a, b] = samples;
  if (!a || !b) return { name, verdict: 'too-few', detail: 'Not checked: two columns are needed.' };
  if (a.values.length !== b.values.length) {
    return {
      name,
      verdict: 'doubtful',
      detail: `The columns are different lengths (${a.values.length} and ${b.values.length}), so they cannot be paired as they stand.`,
    };
  }
  return {
    name,
    verdict: 'untestable',
    detail: `Both columns hold ${a.values.length} readings, so they can be paired, but only your record shows that row 1 in one really is the same sample as row 1 in the other.`,
  };
}

function outlierCheck(samples: StatSample[]): AssumptionCheck {
  const name = 'No single reading is driving the answer';
  const flagged: string[] = [];
  let tested = 0;
  for (const s of samples) {
    if (s.values.length < 3) continue;
    const g = grubbs(s.values);
    if (!g) continue;
    tested++;
    if (g.isOutlier) flagged.push(`${s.label}: ${g.value}`);
  }
  if (tested === 0) return { name, verdict: 'too-few', detail: 'Not checked: at least three readings in a group are needed.' };
  if (flagged.length) {
    return {
      name,
      verdict: 'doubtful',
      detail: `Grubbs\u2019 test flags ${flagged.join('; ')} as an outlier. Do not delete it on the strength of the test alone \u2014 look for a reason in the notebook, and report it either way.`,
    };
  }
  return { name, verdict: 'met', detail: `Grubbs\u2019 test found no outlier in ${tested} group${tested === 1 ? '' : 's'}.` };
}

/** How many sign changes the residuals make, as a rough check on a straight line. */
export function runsOfSigns(residuals: number[]): { runs: number; expected: number; tooFew: boolean } {
  const signs = residuals.filter((r) => r !== 0).map((r) => r > 0);
  const pos = signs.filter(Boolean).length;
  const neg = signs.length - pos;
  let runs = signs.length > 0 ? 1 : 0;
  for (let i = 1; i < signs.length; i++) if (signs[i] !== signs[i - 1]) runs++;
  const expected = signs.length > 0 ? (2 * pos * neg) / signs.length + 1 : 0;
  // Too few runs means the residuals sit in long blocks above and below the
  // line, which is what a curve looks like.
  return { runs, expected, tooFew: signs.length >= 6 && runs < expected - 1 };
}

function linearityCheck(residuals: number[] | undefined): AssumptionCheck {
  const name = 'The relationship really is a straight line';
  if (!residuals || residuals.length < 4) {
    return { name, verdict: 'too-few', detail: 'Not checked: at least four points are needed to judge the pattern of the residuals.' };
  }
  const r = runsOfSigns(residuals);
  return {
    name,
    verdict: r.tooFew ? 'doubtful' : 'met',
    detail: `The residuals change sign ${r.runs} time${r.runs === 1 ? '' : 's'} where about ${r.expected.toPrecision(3)} would be expected from a straight line. ${
      r.tooFew
        ? 'They sit in long blocks above and below the line, which is what a curve looks like: plot them before trusting the fit.'
        : 'They are scattered either side of the line rather than sitting in blocks, which is what a straight line should give.'
    }`,
  };
}

function constantSpreadCheck(residuals: number[] | undefined): AssumptionCheck {
  const name = 'The scatter is the same all along the line';
  if (!residuals || residuals.length < 6) {
    return { name, verdict: 'too-few', detail: 'Not checked: at least six points are needed to compare the two halves.' };
  }
  const half = Math.floor(residuals.length / 2);
  const first = residuals.slice(0, half);
  const second = residuals.slice(residuals.length - half);
  const s1 = sd(first);
  const s2 = sd(second);
  if (!(s1 > 0) || !(s2 > 0)) return { name, verdict: 'too-few', detail: 'Not checked: one half of the residuals has no scatter.' };
  const ratio = Math.max(s1, s2) / Math.min(s1, s2);
  return {
    name,
    verdict: ratio <= 3 ? 'met' : 'doubtful',
    detail: `The residuals scatter ${s1.toPrecision(3)} over the first half of the range and ${s2.toPrecision(3)} over the last, a ratio of ${ratio.toPrecision(3)}. ${
      ratio <= 3
        ? 'That is near enough even for an unweighted fit.'
        : 'That is uneven enough to matter: a weighted fit (1/x or 1/x\u00b2) is usually the answer for a calibration line.'
    }`,
  };
}

/** The assumptions that belong to each kind of test, each actually checked. */
export function assumptionChecks(
  kind: StatKind,
  samples: StatSample[],
  opts: { residuals?: number[] } = {},
): AssumptionCheck[] {
  switch (kind) {
    case 'one-sample-t':
      return [normalityCheck(samples), independenceCheck(), outlierCheck(samples)];
    case 'paired-t':
      return [pairingCheck(samples), normalityCheck(samples), independenceCheck()];
    case 'pooled-t':
      return [normalityCheck(samples), varianceCheck(samples), independenceCheck(), outlierCheck(samples)];
    case 'welch-t':
      return [
        normalityCheck(samples),
        {
          name: 'The groups scatter by about the same amount',
          verdict: 'untestable',
          detail: 'Welch\u2019s t-test does not need this, which is why it was used.',
        },
        independenceCheck(),
      ];
    case 'anova':
      return [normalityCheck(samples), varianceCheck(samples), independenceCheck(), outlierCheck(samples)];
    case 'variance-ratio':
      return [normalityCheck(samples), independenceCheck()];
    case 'correlation':
    case 'regression':
      return [linearityCheck(opts.residuals), constantSpreadCheck(opts.residuals), independenceCheck()];
    case 'stability':
      return [linearityCheck(opts.residuals), constantSpreadCheck(opts.residuals), independenceCheck()];
    case 'model':
      return [
        normalityCheck(samples, 'residuals'),
        constantSpreadCheck(opts.residuals),
        {
          name: 'The model fits: no lack of fit against the pure error',
          verdict: 'untestable',
          detail:
            'This is the lack-of-fit line in the table above, and it can only be worked out when the design holds repeated runs at the same settings. Without replicates there is no pure error to test against.',
        },
        {
          name: 'The runs were carried out in a random order',
          verdict: 'untestable',
          detail:
            'Nothing in the numbers can show this. If the runs were done in the order the table lists them, anything that drifted through the day — the room, the balance, the operator — is mixed in with the factors.',
        },
      ];
    case 'rank':
      return [
        {
          name: 'The readings follow a normal distribution',
          verdict: 'untestable',
          detail: 'A rank-based test does not need this, which is why it was used.',
        },
        independenceCheck(),
      ];
    case 'profile':
      return [
        {
          name: 'The two profiles were sampled at the same times',
          verdict: 'untestable',
          detail:
            'The similarity factors compare point against point, so the time points must match. The guidance also asks for at least three time points, no more than one past 85 % released, and a coefficient of variation under 20 % early and under 10 % later.',
        },
        independenceCheck(),
      ];
    case 'outlier':
      return [normalityCheck(samples), independenceCheck()];
    case 'descriptive':
      return [independenceCheck()];
  }
}

export function statReport(args: {
  test: string;
  kind: StatKind;
  samples: StatSample[];
  residuals?: number[];
  /** Anything else worth stating, e.g. "alpha = 0.05, two-sided". */
  extras?: string[];
}): StatReport {
  const assumptions = assumptionChecks(args.kind, args.samples, { residuals: args.residuals });
  const n = describeSamples(args.samples);
  const total = args.samples.reduce((t, s) => t + s.values.length, 0);
  const software = softwareNote();
  const lines = [`Test: ${args.test}`, `Readings: ${n}`];
  for (const e of args.extras ?? []) lines.push(e);
  lines.push('Assumptions checked:');
  for (const a of assumptions) lines.push(`  \u2022 ${a.name} \u2014 ${verdictWord(a.verdict)}. ${a.detail}`);
  lines.push(`Worked out by: ${software}`);
  return { test: args.test, n, total, assumptions, software, lines };
}

export function verdictWord(v: AssumptionVerdict): string {
  switch (v) {
    case 'met':
      return 'checked, and it holds';
    case 'doubtful':
      return 'checked, and it is doubtful';
    case 'untestable':
      return 'cannot be checked from the numbers';
    case 'too-few':
      return 'not checked, too few readings';
  }
}

export function verdictMark(v: AssumptionVerdict): string {
  switch (v) {
    case 'met':
      return '\u2705';
    case 'doubtful':
      return '\u26a0\ufe0f';
    case 'untestable':
      return '\u2139\ufe0f';
    case 'too-few':
      return '\u2753';
  }
}

/**
 * Residuals of a straight-line fit, in the order the points were given, so the
 * pattern checks above have something to look at.
 */
export function residualsOf(xs: number[], ys: number[], slope: number, intercept: number): number[] {
  const n = Math.min(xs.length, ys.length);
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(ys[i] - (slope * xs[i] + intercept));
  return out;
}

/** Mean and SD written the way a table wants them, for the record. */
export function meanSd(values: number[], digits = 4): string {
  if (values.length === 0) return '\u2013';
  if (values.length === 1) return values[0].toPrecision(digits);
  return `${mean(values).toPrecision(digits)} \u00b1 ${sd(values).toPrecision(digits)}`;
}
