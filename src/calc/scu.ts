import { newId } from '../core/id';

/**
 * Spray content uniformity.
 *
 * How much DRUG comes out of the actuator, spray by spray, from the beginning
 * and the end of a batch of containers. It is a different question from shot
 * weight, which only asks how much liquid the pump throws, and it is the
 * measurement behind the "delivered dose uniformity" attribute: the one thing
 * a patient actually receives.
 *
 * The acceptance rule is taken from the FDA guidance for nasal spray drug
 * products (CMC documentation, July 2002), section III.F.1(g). It is unusual
 * among the criteria in this app in being completely specified, with numbers,
 * and in being TIERED: a batch that misses the first set of limits is not
 * necessarily failed, it may be re-tested against a wider sample. That tier
 * structure is exactly the kind of counting that goes wrong done by hand,
 * which is why it is done here instead.
 *
 * As everywhere else in this app, NOTHING STORES A VERDICT. The outcome is
 * worked out again from the determinations every time it is shown, so a
 * printed report and the screen cannot drift apart, and correcting one
 * number re-decides the batch.
 */

/** Where in the life of a container the spray was taken from. */
export type Position = 'beginning' | 'end';

export interface Determination {
  id: string;
  /** Which container it came from, as you labelled it. */
  container?: string;
  position: Position;
  /** Drug found, in the unit the record is kept in. */
  amount?: number | null;
  /** First twenty, or the twenty containers added for the second tier. */
  tier: 1 | 2;
  note?: string;
}

export interface ScuValue {
  type: 'scu';
  batch?: string;
  /** What one determination should contain, in the same unit as `amount`. */
  labelClaim?: number | null;
  unit?: string;
  /**
   * At most two sprays per determination, and one if the label says the
   * minimum dose is a single spray. Recorded because it changes what a
   * determination MEANS, and a reader cannot tell from the numbers.
   */
  spraysPerDetermination?: number | null;
  determinations: Determination[];
}

export const isScu = (v: unknown): v is ScuValue =>
  !!v && typeof v === 'object' && (v as ScuValue).type === 'scu';

export const emptyScu = (): ScuValue => ({ type: 'scu', determinations: [] });

/* ------------------------------------------------------------------ limits */

/** The band most determinations must sit in. */
export const INNER = { low: 80, high: 120 };
/** The band NO determination may leave, at either tier. */
export const OUTER = { low: 75, high: 125 };
/** The band each of the two means must sit in. */
export const MEAN_BAND = { low: 85, high: 115 };
/** How many determinations the first tier is made of. */
export const TIER1_N = 20;
/** How many there are once the second tier has been added. */
export const TIER2_N = 60;
/** At most this many may leave the inner band, per tier. */
export const ALLOWED_OUTSIDE = { 1: 2, 2: 6 } as const;
/** Above this many at tier 1, retesting is not offered. */
export const TIER1_RETEST_LIMIT = 6;

/* ------------------------------------------------------------- the readings */

export interface Reading extends Determination {
  /** Percentage of label claim, or undefined if it cannot be worked out. */
  percent?: number;
  outsideInner: boolean;
  outsideOuter: boolean;
}

/** Determinations that carry a number, as percentages of label claim. */
export function readings(v?: ScuValue): Reading[] {
  const claim = v?.labelClaim;
  return (v?.determinations ?? []).map((d) => {
    const ok = typeof d.amount === 'number' && Number.isFinite(d.amount)
      && typeof claim === 'number' && Number.isFinite(claim) && claim > 0;
    const percent = ok ? (d.amount as number) / (claim as number) * 100 : undefined;
    return {
      ...d,
      percent,
      outsideInner: percent !== undefined && (percent < INNER.low || percent > INNER.high),
      outsideOuter: percent !== undefined && (percent < OUTER.low || percent > OUTER.high),
    };
  });
}

export const mean = (xs: number[]): number | undefined =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined;

/** The mean of one position, as a percentage of label claim. */
export function positionMean(rs: Reading[], p: Position): number | undefined {
  return mean(rs.filter((r) => r.position === p && r.percent !== undefined).map((r) => r.percent!));
}

const inBand = (x: number | undefined, b: { low: number; high: number }) =>
  x !== undefined && x >= b.low && x <= b.high;

/* ------------------------------------------------------------- the decision */

export type ScuDecision =
  /** Every condition met, at whichever tier was reached. */
  | 'pass'
  /** A condition was missed in a way the guidance does not let you retest. */
  | 'fail'
  /** Tier 1 was missed narrowly: 20 more containers decide it. */
  | 'second tier'
  /** Not enough has been measured yet to say anything. */
  | 'incomplete';

export interface ScuOutcome {
  decision: ScuDecision;
  /** Which tier the decision was taken at. */
  tier: 1 | 2;
  why: string;
  next: string;
  counted: number;
  expected: number;
  outsideInner: number;
  outsideOuter: number;
  allowedOutside: number;
  beginningMean?: number;
  endMean?: number;
  /** Conditions, in the order the guidance states them. */
  checks: { label: string; met: boolean | null; detail: string }[];
}

const pct = (x?: number) => (x === undefined ? '\u2013' : `${x.toFixed(1)} %`);

/**
 * Judge a batch.
 *
 * The order matters and is the argument of the whole file. A determination
 * outside the outer band fails outright at either tier: that is the condition
 * with no second chance. Only the count outside the INNER band is tiered, and
 * only between 3 and 6 of twenty does retesting apply.
 */
export function judgeScu(v?: ScuValue): ScuOutcome {
  const rs = readings(v).filter((r) => r.percent !== undefined);
  const tier: 1 | 2 = (v?.determinations ?? []).some((d) => d.tier === 2) ? 2 : 1;
  const expected = tier === 1 ? TIER1_N : TIER2_N;
  const allowed = ALLOWED_OUTSIDE[tier];

  const outsideInner = rs.filter((r) => r.outsideInner).length;
  const outsideOuter = rs.filter((r) => r.outsideOuter).length;
  const bMean = positionMean(rs, 'beginning');
  const eMean = positionMean(rs, 'end');
  const meansOk = inBand(bMean, MEAN_BAND) && inBand(eMean, MEAN_BAND);
  const enough = rs.length >= expected;

  const checks: ScuOutcome['checks'] = [
    {
      label: `No more than ${allowed} of ${expected} outside ${INNER.low}\u2013${INNER.high} % of label claim`,
      met: enough ? outsideInner <= allowed : null,
      detail: `${outsideInner} of ${rs.length} measured so far`,
    },
    {
      label: `None outside ${OUTER.low}\u2013${OUTER.high} %`,
      met: outsideOuter > 0 ? false : enough ? true : null,
      detail: outsideOuter ? `${outsideOuter} outside it` : 'none so far',
    },
    {
      label: `The beginning mean within ${MEAN_BAND.low}\u2013${MEAN_BAND.high} %`,
      met: bMean === undefined ? null : inBand(bMean, MEAN_BAND),
      detail: pct(bMean),
    },
    {
      label: `The end mean within ${MEAN_BAND.low}\u2013${MEAN_BAND.high} %`,
      met: eMean === undefined ? null : inBand(eMean, MEAN_BAND),
      detail: pct(eMean),
    },
  ];

  const base = {
    tier, counted: rs.length, expected, outsideInner, outsideOuter,
    allowedOutside: allowed, beginningMean: bMean, endMean: eMean, checks,
  };

  // A determination outside the outer band ends it, at either tier, however
  // few there are and however good the rest look. This is the one condition
  // the guidance offers no second chance on, so it is tested first - before
  // the question of whether enough has been measured, because no further
  // measuring can undo it.
  if (outsideOuter > 0) {
    return {
      ...base,
      decision: 'fail',
      why: `${outsideOuter} determination${outsideOuter === 1 ? '' : 's'} fell outside ${OUTER.low}\u2013${OUTER.high} % of label claim. No number of good sprays makes up for one that far out, and retesting is not offered for it.`,
      next: 'Find out why before making another batch. A single wild determination is usually the pump, a blocked actuator or the container held at the wrong angle - not the formulation.',
    };
  }

  if (!enough) {
    const short = expected - rs.length;
    return {
      ...base,
      decision: 'incomplete',
      why: `${rs.length} of ${expected} determinations measured. ${short} still to go${tier === 2 ? ' in the second tier' : ''}.`,
      next: tier === 1
        ? `Ten from the beginning and ten from the end of ten containers. Until all ${expected} are in, nothing here is a result.`
        : `The second tier needs ${TIER2_N} in all, the first twenty included.`,
    };
  }

  if (!meansOk) {
    const which = [
      !inBand(bMean, MEAN_BAND) ? `the beginning mean (${pct(bMean)})` : '',
      !inBand(eMean, MEAN_BAND) ? `the end mean (${pct(eMean)})` : '',
    ].filter(Boolean).join(' and ');
    return {
      ...base,
      decision: 'fail',
      why: `${which} is outside ${MEAN_BAND.low}\u2013${MEAN_BAND.high} % of label claim. The means are a condition in their own right, and missing one is not retestable.`,
      next: 'A beginning mean and an end mean that differ point at the container emptying unevenly or the drug settling; both means off together point at the strength of the formulation or at the assay.',
    };
  }

  if (outsideInner <= allowed) {
    return {
      ...base,
      decision: 'pass',
      why: `All ${rs.length} determinations sat within ${OUTER.low}\u2013${OUTER.high} %, ${outsideInner} of them outside ${INNER.low}\u2013${INNER.high} % against ${allowed} allowed, and both means within ${MEAN_BAND.low}\u2013${MEAN_BAND.high} %.`,
      next: tier === 1
        ? 'Record the batch as meeting the criteria at the first tier.'
        : 'Record the batch as meeting the criteria at the second tier, and say in the thesis that a second tier was needed.',
    };
  }

  // Tier 1 only: between 3 and 6 outside the inner band, with everything else
  // met, is explicitly a reason to test more - not a failure.
  if (tier === 1 && outsideInner <= TIER1_RETEST_LIMIT) {
    return {
      ...base,
      decision: 'second tier',
      why: `${outsideInner} of ${TIER1_N} fell outside ${INNER.low}\u2013${INNER.high} %, which is more than the ${allowed} allowed but within the ${TIER1_RETEST_LIMIT} that permit a second tier. Nothing left ${OUTER.low}\u2013${OUTER.high} % and both means held, so this is not a failure yet.`,
      next: `Sample 20 more containers and add them as second-tier determinations. The batch then needs no more than ${ALLOWED_OUTSIDE[2]} of all ${TIER2_N} outside ${INNER.low}\u2013${INNER.high} %, with the other two conditions still met.`,
    };
  }

  return {
    ...base,
    decision: 'fail',
    why: `${outsideInner} of ${rs.length} fell outside ${INNER.low}\u2013${INNER.high} % of label claim, against ${allowed} allowed${tier === 1 ? ` and ${TIER1_RETEST_LIMIT} that would have permitted a second tier` : ''}.`,
    next: 'This is a spread problem rather than a single bad spray. Look at the pump, at how the container is primed, and at whether the gel is uniform before it is filled.',
  };
}

export const DECISION_LABEL: Record<ScuDecision, string> = {
  pass: 'Meets the criteria',
  fail: 'Does not meet the criteria',
  'second tier': 'Needs a second tier of 20 more containers',
  incomplete: 'Not enough measured yet',
};

/* --------------------------------------------------------------- the layout */

/**
 * The twenty determinations of a first tier: ten containers, one from the
 * beginning of each and one from the end.
 */
export function layOutTier(containers = 10, tier: 1 | 2 = 1, startAt = 1): Determination[] {
  const out: Determination[] = [];
  for (let i = 0; i < containers; i += 1) {
    const container = `Container ${startAt + i}`;
    out.push({ id: newId(), container, position: 'beginning', tier, amount: null });
    out.push({ id: newId(), container, position: 'end', tier, amount: null });
  }
  return out;
}

/** How many containers a value already covers, at a given tier. */
export function containerCount(v: ScuValue | undefined, tier: 1 | 2): number {
  return new Set(
    (v?.determinations ?? []).filter((d) => d.tier === tier).map((d) => d.container ?? ''),
  ).size;
}
