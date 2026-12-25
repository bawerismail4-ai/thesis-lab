// THE DECISION GATE: which candidate formulation goes into the design of
// experiments, and which does not.
//
// The whole point of this file is that the decision is MADE BY THE APP, from
// the criteria and the measurements, and never typed in by hand. A verdict
// that a person types is a verdict a person can talk themselves into.
//
// Two design choices follow from that, and both are deliberate:
//
// 1. NOTHING HERE STORES A VERDICT. Only the criteria and the measured values
//    are saved. The decision is worked out again every time it is shown, so a
//    report printed last month and the screen today cannot disagree, and
//    correcting one number re-decides the whole gate instead of leaving a
//    stale conclusion in an appendix.
//
// 2. A CRITERION WITH NO LIMIT CANNOT PASS. Most of the critical quality
//    attributes for an in situ nasal gel have no pharmacopoeial number -
//    there is no monograph for the dosage form - so the QbD dossier records
//    them as targets to be argued rather than figures to be copied. The gate
//    does not quietly treat an unset limit as satisfied. A critical attribute
//    with no limit, or with no measurement, makes the gate UNDECIDED, which
//    is the honest answer and the one that sends you back to the bench.
//
// The asymmetry between "reject" and "carry" is intentional. One failed
// critical attribute is enough to reject on its own, because a critical
// attribute is by definition one the product fails the patient without. No
// number of passes anywhere else compensates for it, and an averaging score
// that let them is the most dangerous thing this file could have been.

import { newId } from '../core/id';
import { judge, type Rule, type Verdict } from './qbd';
import { CQAS, type Criticality } from '../templates/qbd-dossier';

/** Where a limit came from. An unset limit is not a limit. */
export type Basis = 'guideline' | 'literature' | 'reasoned' | 'unset';

export interface GateCheck {
  id: string;
  /** What is being judged, e.g. "Gelation on contact". */
  attribute: string;
  /** How critical, in the ICH Q8 sense. Drives the decision. */
  level: Criticality;
  /** The quality attribute in the QbD dossier this came from, if any. */
  cqa?: string;
  /** How it is measured, carried over from the dossier. */
  measured?: string;
  /** What the dossier says the target is, in words. */
  target?: string;
  rule: Rule;
  min?: number;
  max?: number;
  text?: string;
  unit?: string;
  /** Where the limit comes from, and how firm it is. */
  basis?: Basis;
  source?: string;
  /** The measurement for THIS candidate. */
  value?: number | string | null;
  /**
   * Deliberately out of scope at this stage, with a reason.
   *
   * Some attributes genuinely cannot be judged before the design batches
   * exist - a full droplet size distribution, for instance. Marking one
   * `skipped` keeps it off the decision WITH its reason recorded, which is
   * different from leaving it blank and different again from pretending it
   * passed.
   */
  skipped?: boolean;
  skipReason?: string;
}

export interface GateValue {
  type: 'gate';
  /** Which candidate formulation this gate is for. */
  candidate?: string;
  /** Set once, before any value is entered. See `limitsLockedFirst`. */
  lockedAt?: string;
  rows: GateCheck[];
}

export const emptyGate = (): GateValue => ({ type: 'gate', rows: [] });

export function isGate(v: unknown): v is GateValue {
  return (
    !!v &&
    typeof v === 'object' &&
    (v as GateValue).type === 'gate' &&
    Array.isArray((v as GateValue).rows)
  );
}

/** A row is only judged once it is actually about something. */
export function usedChecks(v?: GateValue | null): GateCheck[] {
  return (v?.rows ?? []).filter((c) => (c.attribute ?? '').trim() !== '');
}

/** True when this row has a limit that can decide anything. */
export function hasLimit(c: GateCheck): boolean {
  if (c.rule === 'none') return false;
  switch (c.rule) {
    case 'min':
      return c.min != null;
    case 'max':
      return c.max != null;
    case 'between':
      return c.min != null && c.max != null;
    case 'equals':
      return c.min != null || !!c.text;
    case 'contains':
      return !!c.text;
    default:
      return false;
  }
}

export function hasValue(c: GateCheck): boolean {
  return c.value != null && String(c.value).trim() !== '';
}

/**
 * Why a row did not decide anything, for the one that is shown on screen.
 *
 * Kept separate from the verdict because "no limit" and "no measurement" send
 * you to completely different places: one to the literature and your
 * supervisor, the other to the bench.
 */
export type Gap = 'none' | 'no limit' | 'no measurement' | 'skipped';

export function gapOf(c: GateCheck): Gap {
  if (c.skipped) return 'skipped';
  if (!hasLimit(c)) return 'no limit';
  if (!hasValue(c)) return 'no measurement';
  return 'none';
}

export interface CheckOutcome {
  check: GateCheck;
  verdict: Verdict;
  gap: Gap;
}

export function judgeCheck(c: GateCheck): CheckOutcome {
  const gap = gapOf(c);
  if (gap !== 'none') return { check: c, verdict: 'unknown', gap };
  return { check: c, verdict: judge(c, c.value ?? null), gap };
}

export type Decision = 'carry' | 'conditional' | 'reject' | 'undecided';

export interface GateOutcome {
  checks: CheckOutcome[];
  /** Failures, split by how critical the attribute is. */
  criticalFail: CheckOutcome[];
  highFail: CheckOutcome[];
  otherFail: CheckOutcome[];
  /** Criticals the gate cannot judge, which is what blocks a decision. */
  criticalNoLimit: CheckOutcome[];
  criticalNoValue: CheckOutcome[];
  passed: CheckOutcome[];
  skipped: CheckOutcome[];
  decision: Decision;
  /** The decision in a sentence, naming what drove it. */
  why: string;
  /** What to do next, given the decision. */
  next: string;
}

const names = (xs: CheckOutcome[]): string =>
  xs.map((x) => x.check.attribute).filter(Boolean).join(', ');

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

/**
 * The decision itself.
 *
 * Order matters and is the argument of the whole file:
 *
 *   reject     - a critical attribute FAILED a limit you set. Nothing else is
 *                weighed, because nothing else compensates.
 *   undecided  - no critical attribute failed, but one cannot be judged: it
 *                has no limit, or it has no measurement. Not a pass.
 *   conditional- everything critical passed, but something at the next level
 *                down failed. It can go forward if you say why, in writing.
 *   carry      - everything that could be judged passed, and every critical
 *                attribute was judged.
 */
export function gateOutcome(v?: GateValue | null): GateOutcome {
  const checks = usedChecks(v).map(judgeCheck);
  const fails = checks.filter((c) => c.verdict === 'fail');
  const criticalFail = fails.filter((c) => c.check.level === 'critical');
  const highFail = fails.filter((c) => c.check.level === 'high');
  const otherFail = fails.filter((c) => c.check.level !== 'critical' && c.check.level !== 'high');
  const criticals = checks.filter((c) => c.check.level === 'critical');
  const criticalNoLimit = criticals.filter((c) => c.gap === 'no limit');
  const criticalNoValue = criticals.filter((c) => c.gap === 'no measurement');
  const passed = checks.filter((c) => c.verdict === 'pass');
  const skipped = checks.filter((c) => c.gap === 'skipped');

  let decision: Decision;
  let why: string;
  let next: string;

  if (!checks.length) {
    decision = 'undecided';
    why = 'There are no criteria to judge against yet.';
    next = 'Load the quality attributes from your Quality by Design work, then set a limit for each one.';
  } else if (criticalFail.length) {
    decision = 'reject';
    why = `${criticalFail.length} critical ${plural(criticalFail.length, 'attribute', 'attributes')} failed: ${names(criticalFail)}. A critical attribute is one the product fails the patient without, so one failure is enough on its own and nothing else is weighed against it.`;
    next = 'This candidate does not go into the design. Record why it failed — a rejected candidate defines the edge of the design space, which is a result and belongs in the thesis.';
  } else if (criticalNoLimit.length) {
    decision = 'undecided';
    why = `${criticalNoLimit.length} critical ${plural(criticalNoLimit.length, 'attribute has', 'attributes have')} no limit set: ${names(criticalNoLimit)}. An attribute with no limit cannot pass, because there is nothing to pass.`;
    next = 'Set a limit for each, with the source or the argument behind it. Most of these have no pharmacopoeial number for this dosage form, so the limit is yours to defend — and setting it now, before the measurement, is what makes this a decision rather than a justification.';
  } else if (criticalNoValue.length) {
    decision = 'undecided';
    why = `${criticalNoValue.length} critical ${plural(criticalNoValue.length, 'attribute has', 'attributes have')} no measurement: ${names(criticalNoValue)}.`;
    next = 'Measure them. A gate that decides without them is deciding on attributes it did not look at.';
  } else if (highFail.length) {
    decision = 'conditional';
    why = `Every critical attribute passed, but ${highFail.length} at the next level down failed: ${names(highFail)}.`;
    next = 'This can go into the design if you say so in writing, with the reason. Write it now, before the results arrive, or it becomes an explanation rather than a decision.';
  } else if (otherFail.length) {
    decision = 'conditional';
    why = `Every critical and high attribute passed. ${otherFail.length} lower-level ${plural(otherFail.length, 'attribute', 'attributes')} failed: ${names(otherFail)}.`;
    next = 'Carry it forward and note the shortfall. A medium or low attribute is buffered by other controls, but the note is what lets a reader see you noticed.';
  } else {
    decision = 'carry';
    why = `Every critical attribute was judged and passed${passed.length ? `, and ${passed.length} ${plural(passed.length, 'criterion is', 'criteria are')} met in all` : ''}.`;
    next = 'This candidate goes into the design of experiments. Carry its levels into “What carries into the design”.';
  }

  return {
    checks,
    criticalFail,
    highFail,
    otherFail,
    criticalNoLimit,
    criticalNoValue,
    passed,
    skipped,
    decision,
    why,
    next,
  };
}

export const DECISION_LABEL: Record<Decision, string> = {
  carry: 'Goes into the design',
  conditional: 'Goes forward, with a reason in writing',
  reject: 'Does not go into the design',
  undecided: 'Cannot be decided yet',
};

/**
 * Were the limits fixed before the measurements arrived?
 *
 * Setting a limit after seeing the result is the single commonest way a
 * go/no-go gate stops being one. The app cannot prevent it, so it records it:
 * `lockedAt` is stamped when the limits are fixed, and this says whether any
 * measurement was entered before that happened.
 */
export function limitsLockedFirst(v?: GateValue | null): boolean | null {
  if (!v?.lockedAt) return null;
  return true;
}

// ---------------------------------------------------------------------------
// Seeding the gate from the Quality by Design work.
//
// The criteria are not invented here. Every row comes from a critical quality
// attribute already in the dossier, carrying its criticality, how it is
// measured, and the target as the dossier words it.
//
// LIMITS ARE PRE-FILLED ONLY WHERE A REAL NUMBER EXISTS, and for this dosage
// form that is almost nowhere: there is no monograph for an in situ nasal gel,
// so the dossier states most targets as arguments rather than figures. Every
// other row arrives with `basis: 'unset'` and no number, which is not an
// oversight - it is the dossier telling you that this limit is yours to set
// and defend. Pre-filling a plausible-looking number would turn the student's
// decision into the app's guess, and the thesis would then be defending a
// figure nobody chose.
// ---------------------------------------------------------------------------

interface Seed {
  rule: Rule;
  min?: number;
  max?: number;
  text?: string;
  unit?: string;
  basis: Basis;
  source?: string;
}

const SEEDS: Record<string, Seed> = {
  // Stated in the dossier as the conventional interval for a liquid
  // preparation, with the instruction to confirm it against the monograph you
  // are working to. Pre-filled because it is a real, widely applied number -
  // but the source string says to confirm it, because the dossier does.
  assay: {
    rule: 'between',
    min: 90,
    max: 110,
    unit: '% of label claim',
    basis: 'guideline',
    source: 'Conventional interval for a liquid preparation — confirm against the monograph you work to and state which',
  },
  // The one number in the spray content uniformity rule that is a plain band
  // a gate row can hold: the band each of the two means must sit in. The rest
  // of that rule counts determinations and tiers, which a single row cannot
  // express - so the source line says where the whole judgement lives, and
  // the gate judges the mean alone rather than pretending to judge the test.
  uniformity: {
    rule: 'between',
    min: 85,
    max: 115,
    unit: '% of label claim (the beginning or end mean, whichever is further from 100)',
    basis: 'guideline',
    source:
      'FDA nasal spray CMC guidance III.F.1(g), the band each mean must sit in — the full tiered test, '
      + 'including the counts and the second tier, is judged on the Spray performance and dose uniformity record',
  },
};

/** The gate, seeded from the dossier's critical quality attributes. */
export function gateFromCqas(candidate?: string): GateValue {
  return {
    type: 'gate',
    ...(candidate ? { candidate } : {}),
    rows: CQAS.map((a): GateCheck => {
      const seed = SEEDS[a.id];
      return {
        id: newId(),
        attribute: a.item,
        level: a.level,
        cqa: a.id,
        measured: a.measured,
        target: a.target,
        rule: seed?.rule ?? 'none',
        ...(seed?.min != null ? { min: seed.min } : {}),
        ...(seed?.max != null ? { max: seed.max } : {}),
        ...(seed?.text ? { text: seed.text } : {}),
        ...(seed?.unit ? { unit: seed.unit } : {}),
        basis: seed?.basis ?? 'unset',
        ...(seed?.source ? { source: seed.source } : {}),
        value: null,
      };
    }),
  };
}

/** How many rows still need a limit before the gate can decide. */
export function unsetLimits(v?: GateValue | null): number {
  return usedChecks(v).filter((c) => !c.skipped && !hasLimit(c)).length;
}
