/**
 * Whether an f2 is allowed to mean what people take it to mean.
 *
 * f2 is the number everybody quotes and almost nobody qualifies. It is a
 * single figure between 0 and 100, it has a bright line at 50, and once it is
 * written down it travels: into the thesis, into the viva, into a paper. That
 * is exactly why the guidance that defines it also puts conditions on it -
 * and those conditions are where the work usually falls down, because the
 * arithmetic will run on any two rows of numbers you give it.
 *
 * THE CONDITIONS, AND WHERE THEY COME FROM
 *
 * FDA, Guidance for Industry: Dissolution Testing of Immediate Release Solid
 * Oral Dosage Forms (1997), section VI.A; and EMA, Guideline on the
 * Investigation of Bioequivalence (CPMP/EWP/QWP/1401/98 Rev. 1, 2010),
 * appendix I:
 *
 *   1. At least twelve units per profile.
 *   2. The same sampling times for both profiles.
 *   3. At least three time points used, after rule 5 is applied.
 *   4. The relative standard deviation at the earliest point may be up to
 *      20 %; at every later point it must be at most 10 %.
 *   5. Only one point where either mean is above 85 % may be included.
 *   6. If both products release 85 % or more within fifteen minutes, the
 *      profiles count as similar and f2 is not needed at all.
 *
 * WHAT THIS IS NOT
 *
 * These conditions are written for immediate-release oral solid dosage forms.
 * An in situ nasal gel is neither, and release studies on semi-solids are
 * commonly run with three or six units rather than twelve. That is not a
 * mistake - but it does mean the f2 is being used outside the setting its
 * cut-off of 50 was validated in, and a thesis has to say so rather than
 * quote the number as though the guidance covered it. So the check reports
 * the shortfall and says what to write, rather than refusing to compute.
 *
 * AND THE ONE THE GUIDANCE DOES NOT SAY
 *
 * f2 compares two profiles. If each profile is one batch, the answer is about
 * those two batches. "F3 is similar to the reference" is a claim about the
 * formulation, and it needs more than one batch of each - the same
 * pseudo-replication that catches people with a t-test, in the one place
 * where the result is a regulatory number.
 */

export type ConditionState = 'met' | 'failed' | 'unknown' | 'caution';

export interface Condition {
  /** Short name for the row. */
  name: string;
  state: ConditionState;
  /** Said in full, for the student. */
  detail: string;
  /** Where the requirement comes from, when it comes from somewhere. */
  source?: string;
  /**
   * For a condition not met: the clause to drop into the sentence that goes
   * beside the f2. Written to read as English in a list, which the name of
   * the condition does not.
   */
  say?: string;
}

export interface F2Input {
  /** Mean per cent released, reference profile. */
  reference: number[];
  /** Mean per cent released, test profile. */
  test: number[];
  /** Sampling times, if known. */
  times?: number[];
  /** Units per point, if the profile came from saved per-vessel data. */
  referenceCounts?: number[];
  testCounts?: number[];
  /** RSD per point, as a percentage, if known. */
  referenceRsd?: number[];
  testRsd?: number[];
  /** How many independent batches each profile stands for. */
  referenceBatches?: number;
  testBatches?: number;
  /** How the app's own f2 routine judged the data. */
  pointsUsed?: number;
}

export interface F2Verdict {
  conditions: Condition[];
  /** True when nothing failed outright. */
  usable: boolean;
  /** Said in one line at the top. */
  headline: string;
  /** The sentence to put in the thesis beside the f2. */
  sentence: string;
  /** Set when f2 should not be quoted as a statement about formulations. */
  notAboutFormulations?: string;
}

const FDA = 'FDA, Dissolution Testing of Immediate Release Solid Oral Dosage Forms (1997), VI.A';
const EMA = 'EMA, Investigation of Bioequivalence (CPMP/EWP/QWP/1401/98 Rev. 1), appendix I';

export function judgeF2(input: F2Input): F2Verdict {
  const conditions: Condition[] = [];
  const {
    reference,
    test,
    times,
    referenceCounts,
    testCounts,
    referenceRsd,
    testRsd,
    referenceBatches,
    testBatches,
  } = input;

  // 1. Twelve units.
  const counts = [...(referenceCounts ?? []), ...(testCounts ?? [])].filter((n) =>
    Number.isFinite(n),
  );
  if (counts.length === 0) {
    conditions.push({
      name: 'Twelve units per profile',
      state: 'unknown',
      detail:
        'These profiles were typed in as means, so the app cannot see how many vessels each came from. Pull them from a saved release study and it will check this itself.',
      source: FDA,
    });
  } else {
    const fewest = Math.min(...counts);
    if (fewest >= 12) {
      conditions.push({
        name: 'Twelve units per profile',
        state: 'met',
        detail: `Every point comes from at least ${fewest} units.`,
        source: FDA,
      });
    } else {
      conditions.push({
        name: 'Twelve units per profile',
        state: 'caution',
        say: `${fewest} units per profile rather than the twelve the guidance asks for`,
        detail:
          `The fewest at any point is ${fewest}. The guidance asks for twelve, and it was written for immediate-release oral tablets. ` +
          'Release studies on a semi-solid are routinely run with three or six, which is not a mistake \u2014 but the f2 is then being used outside the setting its cut-off of 50 was validated in. Say so where you report it, and say why.',
        source: FDA,
      });
    }
  }

  // 2. The same sampling times.
  if (reference.length !== test.length) {
    conditions.push({
      name: 'The same sampling times',
      state: 'failed',
      say: 'profiles with different numbers of points, which f2 cannot pair up',
      detail: `The reference profile has ${reference.length} points and the test profile has ${test.length}. f2 pairs them point by point, so they must be the same times in the same order.`,
      source: EMA,
    });
  } else {
    conditions.push({
      name: 'The same sampling times',
      state: 'met',
      detail: times?.length
        ? `Both profiles are sampled at ${times.join(', ')}.`
        : `Both profiles have ${reference.length} points.`,
      source: EMA,
    });
  }

  // 3. At least three points after the 85 % rule.
  const used = input.pointsUsed ?? Math.min(reference.length, test.length);
  conditions.push({
    name: 'At least three points',
    state: used >= 3 ? 'met' : 'failed',
    say: used >= 3 ? undefined : 'fewer than the three usable points f2 needs',
    detail:
      used >= 3
        ? `${used} points are used in the calculation.`
        : `Only ${used} ${used === 1 ? 'point is' : 'points are'} usable once the rule about points above 85 % has been applied. f2 cannot be computed from fewer than three.`,
    source: FDA,
  });

  // 4. RSD limits.
  const rsdCheck = checkRsd(referenceRsd, testRsd);
  conditions.push(rsdCheck);

  // 5. Only one point above 85 %.
  const above = countAbove85(reference, test);
  conditions.push({
    name: 'One point above 85 % at most',
    // Always met, because the f2 routine has already dropped the extra
    // points rather than leaving it to the student. The detail says so.
    state: 'met',
    detail:
      above <= 1
        ? above === 0
          ? 'Neither profile passes 85 % within the sampling window.'
          : 'One point is above 85 %, which the guidance allows.'
        : `${above} points are above 85 %. Only the first of them is used in the f2; the rest are dropped, which the app has already done.`,
    source: FDA,
  });

  // 6. Both at 85 % within fifteen minutes: f2 not needed.
  if (times?.length) {
    const i15 = times.findIndex((t) => t <= 15 && t > 0);
    if (i15 >= 0 && reference[i15] >= 85 && test[i15] >= 85) {
      conditions.push({
        name: 'Is f2 needed at all?',
        state: 'caution',
        say: 'both profiles releasing 85 % within fifteen minutes, where the guidance treats f2 as unnecessary',
        detail:
          'Both profiles release 85 % or more within fifteen minutes. The guidance counts profiles like these as similar on that ground alone, and says f2 is unnecessary \u2014 and unreliable, because it is very sensitive when the profiles are this close.',
        source: EMA,
      });
    }
  }

  // The one the guidance does not say.
  let notAboutFormulations: string | undefined;
  const batches = [referenceBatches, testBatches].filter((n): n is number => n != null);
  if (batches.length === 2) {
    if (Math.min(...batches) < 2) {
      notAboutFormulations =
        'Each profile here stands for a single batch. The f2 compares those two batches. To say that the formulations are similar \u2014 which is what an f2 is usually quoted for \u2014 you need more than one independent batch of each, or the claim rests on one preparation.';
      conditions.push({
        name: 'More than one batch of each',
        state: 'caution',
        say: 'a single batch of each, so this compares two batches rather than two formulations',
        // Shorter than the banner above, which carries the full explanation.
        // The same paragraph printed twice in one card is read as neither.
        detail: `${batches[0]} batch of the reference and ${batches[1]} of the test. See above.`,
      });
    } else {
      conditions.push({
        name: 'More than one batch of each',
        state: 'met',
        detail: `${referenceBatches} independent batches of the reference and ${testBatches} of the test, so this is a comparison of formulations rather than of two preparations.`,
      });
    }
  } else {
    conditions.push({
      name: 'More than one batch of each',
      state: 'unknown',
      detail:
        'Say how many independent batches each profile stands for. One batch of each gives an f2 about those two batches, not about the formulations.',
    });
  }

  const failed = conditions.filter((c) => c.state === 'failed');
  const caution = conditions.filter((c) => c.state === 'caution');
  const unknown = conditions.filter((c) => c.state === 'unknown');

  const headline = failed.length
    ? `${failed.length} ${failed.length === 1 ? 'condition is' : 'conditions are'} not met, so this f2 does not mean what an f2 usually means.`
    : caution.length
      ? `The f2 can be computed, but ${caution.length} ${caution.length === 1 ? 'thing needs' : 'things need'} saying when you report it.`
      : unknown.length
        ? `${unknown.length} ${unknown.length === 1 ? 'condition cannot' : 'conditions cannot'} be checked from what the app can see.`
        : 'Every condition the guidance puts on f2 is met.';

  return {
    conditions,
    usable: failed.length === 0,
    headline,
    sentence: sentenceFor(input, conditions),
    notAboutFormulations,
  };
}

function checkRsd(ref?: number[], test?: number[]): Condition {
  const name = 'Spread within the limits';
  const src = FDA;
  if (!ref?.length && !test?.length) {
    return {
      name,
      state: 'unknown',
      detail:
        'The guidance allows up to 20 % relative standard deviation at the earliest point and 10 % at every later one. These profiles were typed in as means, so the spread is not here to check. Pull them from a saved release study and the app will check it.',
      source: src,
    };
  }
  const problems: string[] = [];
  const over: string[] = [];
  for (const [label, rsds] of [
    ['the reference', ref],
    ['the test', test],
  ] as const) {
    if (!rsds?.length) continue;
    rsds.forEach((r, i) => {
      if (!Number.isFinite(r)) return;
      const limit = i === 0 ? 20 : 10;
      if (r > limit) {
        problems.push(
          `${label} profile at point ${i + 1}: ${r.toFixed(1)} % against a limit of ${limit} %`,
        );
        over.push(`point ${i + 1}`);
      }
    });
  }
  if (problems.length === 0) {
    return {
      name,
      state: 'met',
      detail: 'Every point is inside the limits: 20 % at the first, 10 % at the rest.',
      source: src,
    };
  }
  return {
    name,
    state: 'failed',
    say: `vessel-to-vessel spread above the limits the guidance sets, at ${[...new Set(over)].join(' and ')}`,
    detail:
      `The vessels disagree by more than the guidance allows \u2014 ${problems.join('; ')}. ` +
      'f2 is worked out from the mean at each point, so when the vessels scatter this much the mean is not describing them, and the f2 built on it is not either. This usually means a method problem: coning, a sinker, the sampling position.',
    source: src,
  };
}

function countAbove85(reference: number[], test: number[]): number {
  let n = 0;
  for (let i = 0; i < Math.min(reference.length, test.length); i++) {
    if (reference[i] > 85 || test[i] > 85) n++;
  }
  return n;
}

/** What to write beside the f2, which is the part that gets left out. */
export function sentenceFor(input: F2Input, conditions: Condition[]): string {
  const parts: string[] = [];
  const counts = [...(input.referenceCounts ?? []), ...(input.testCounts ?? [])].filter((n) =>
    Number.isFinite(n),
  );
  if (counts.length) {
    const fewest = Math.min(...counts);
    parts.push(`n = ${fewest} units per profile`);
  }
  if (input.pointsUsed) parts.push(`${input.pointsUsed} sampling points used`);
  if (input.referenceBatches != null && input.testBatches != null) {
    parts.push(
      `${input.referenceBatches} independent ${input.referenceBatches === 1 ? 'batch' : 'batches'} of the reference and ${input.testBatches} of the test`,
    );
  }
  const base = parts.length ? `Similarity factor f2 calculated with ${parts.join(', ')}.` : '';
  // Only clauses written to read as English go in; a condition's name is a
  // label for a row, not something that can be dropped into a sentence.
  const say = conditions.map((c) => c.say).filter((x): x is string => !!x);
  if (!say.length) return base;
  const list =
    say.length === 1
      ? say[0]
      : `${say.slice(0, -1).join('; ')}${say.length > 2 ? ';' : ''} and ${say[say.length - 1]}`;
  return `${base} State where this is reported: ${list}.`.trim();
}
