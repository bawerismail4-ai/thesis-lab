// Preservative efficacy and microbial limits: the counting, and the logs.
//
// A multi-dose aqueous nasal gel is warm sugar water with a polymer in it. It
// will grow things. If the product is multi-dose it needs a preservative, and
// the preservative needs a test - which is a month of plate counts and then
// some arithmetic in logarithms that is easy to get wrong in three specific
// ways. This module does the arithmetic and refuses to do the three wrong
// things.
//
// WHAT THIS MODULE WILL NOT DO: it will not tell you the pharmacopoeial
// acceptance criteria. The log reductions required at each day differ by
// pharmacopoeia, by product category and by revision, and I could not reach an
// authoritative copy of the current text from this machine. Putting a number
// here that I could not verify would be worse than useless in a thesis: it
// would be a compendial claim with nothing behind it. So the criteria are
// rows YOU enter, from YOUR copy of the chapter your laboratory follows, and
// the app says which table to copy them from. The app then does the judging,
// which is the part that actually goes wrong.
//
// Three things it gets right that a spreadsheet usually does not:
//
//   1. log(0) does not exist. When nothing grows you have not measured zero,
//      you have measured "below the limit of detection", and the honest log
//      reduction is "at least" something, not an exact figure.
//   2. "No increase" is not "the count did not go up". Pharmacopoeial texts
//      define it with an allowance - commonly not more than 0.5 log10 above
//      the previous measured value - because plate counts scatter.
//   3. A plate with 4 colonies and a plate with 400 are both unreliable.
//      Counts outside the countable range are flagged, not averaged in
//      silently.

/** Colonies counted on a plate, and how the sample got there. */
export interface PlateCount {
  /** Colonies counted. */
  colonies: number;
  /**
   * The dilution the plate came from, as the denominator: 1000 for a 1:1000
   * dilution. Use 1 for undiluted.
   */
  dilution: number;
  /** Millilitres of the diluted sample put on the plate. */
  volumePlated: number;
}

export interface CountResult {
  /** Colony-forming units per millilitre of the original sample. */
  perMl: number;
  log10: number;
  /** True when the plate count is outside the range a plate can be read on. */
  unreliable: boolean;
  note?: string;
}

/**
 * CFU per millilitre from a plate.
 *
 * The countable range is a property of the method, not of the arithmetic:
 * pour plates for bacteria are usually read between 25 and 250 colonies, and
 * moulds much lower because they spread. The default here is deliberately
 * wide; set your own from the method you follow.
 */
export function countPerMl(p: PlateCount, range: { low: number; high: number } = { low: 25, high: 250 }): CountResult {
  if (!(p.volumePlated > 0) || !(p.dilution > 0) || !Number.isFinite(p.colonies) || p.colonies < 0) {
    return { perMl: NaN, log10: NaN, unreliable: true, note: 'The plate, the dilution or the volume is missing.' };
  }
  const perMl = (p.colonies * p.dilution) / p.volumePlated;
  const unreliable = p.colonies > 0 && (p.colonies < range.low || p.colonies > range.high);
  let note: string | undefined;
  if (p.colonies === 0) {
    note = `Nothing grew. This is not a count of zero - it is a count below the limit of detection, which with this dilution and volume is ${(p.dilution / p.volumePlated).toFixed(0)} CFU/mL. Report it as "less than" that, not as zero.`;
  } else if (p.colonies < range.low) {
    note = `Only ${p.colonies} colonies: below the ${range.low} this method can be read reliably on. The figure is indicative; a less dilute plate would be better.`;
  } else if (p.colonies > range.high) {
    note = `${p.colonies} colonies: above the ${range.high} this method can be read reliably on, where colonies merge and crowd each other out. The true count is probably higher than this. Use a more dilute plate.`;
  }
  return {
    perMl,
    log10: perMl > 0 ? Math.log10(perMl) : NaN,
    unreliable,
    ...(note ? { note } : {}),
  };
}

/** One organism's counts through the test. */
export interface Challenge {
  /** "Staphylococcus aureus ATCC 6538", "Candida albicans ATCC 10231". */
  organism: string;
  kind: 'bacterium' | 'fungus';
  /** The count actually recovered from the inoculated product at time zero. */
  inoculum: number;
  /** Counts at each sampling day. A null means nothing grew at all. */
  counts: { day: number; perMl: number | null; limitOfDetection?: number }[];
}

export interface Point {
  day: number;
  perMl: number | null;
  log10: number | null;
  /** Log reduction from the inoculum. Null where it cannot be computed. */
  reduction: number | null;
  /** True when the reduction is a floor, because nothing grew. */
  atLeast: boolean;
  text: string;
}

const r2 = (n: number) => Number(n.toFixed(2));

/**
 * Log reductions through the test.
 *
 * Where nothing grew, the reduction is reported as AT LEAST the reduction to
 * the limit of detection. That is the honest statement and it is also the one
 * the pharmacopoeias expect; writing a reduction computed from a count of zero
 * means taking the logarithm of zero, which a spreadsheet will quietly turn
 * into an error or, worse, into a very large number.
 */
export function reductions(c: Challenge): Point[] {
  const start = c.inoculum > 0 ? Math.log10(c.inoculum) : NaN;
  return c.counts
    .slice()
    .sort((a, b) => a.day - b.day)
    .map((p) => {
      if (p.perMl == null || p.perMl <= 0) {
        const lod = p.limitOfDetection ?? 10;
        const red = Number.isFinite(start) ? start - Math.log10(lod) : NaN;
        return {
          day: p.day,
          perMl: null,
          log10: null,
          reduction: Number.isFinite(red) ? r2(red) : null,
          atLeast: true,
          text: Number.isFinite(red)
            ? `Day ${p.day}: nothing grew, so the recovery is below ${lod} CFU/mL and the reduction is AT LEAST ${r2(red)} log. It is not an exact figure, and should be written with a "greater than or equal to" sign.`
            : `Day ${p.day}: nothing grew, but the inoculum is missing so no reduction can be worked out.`,
        };
      }
      const lg = Math.log10(p.perMl);
      const red = Number.isFinite(start) ? start - lg : NaN;
      return {
        day: p.day,
        perMl: p.perMl,
        log10: r2(lg),
        reduction: Number.isFinite(red) ? r2(red) : null,
        atLeast: false,
        text: `Day ${p.day}: ${p.perMl.toExponential(2)} CFU/mL (log ${r2(lg)}), a reduction of ${r2(red)} log from the inoculum.`,
      };
    });
}

/** A criterion copied from the chapter the laboratory follows. */
export interface MicroCriterion {
  day: number;
  /** A required log reduction from the inoculum, or the no-increase rule. */
  kind: 'reduction' | 'noIncrease';
  /** For 'reduction': how many logs. */
  logs?: number;
}

export interface CriterionResult {
  day: number;
  requirement: string;
  found: string;
  outcome: 'pass' | 'fail' | 'nodata';
  line: string;
}

export interface ChallengeResult {
  organism: string;
  kind: Challenge['kind'];
  points: Point[];
  checks: CriterionResult[];
  passed: boolean;
  notes: string[];
}

/**
 * Judge one organism against the criteria entered.
 *
 * `noIncreaseAllowance` is the slack the chapter allows above the PREVIOUS
 * measured value - commonly 0.5 log10. Two things about it catch people out:
 * it is measured against the previous sampling point, not against the
 * inoculum, and it is an allowance, so a count that creeps up by 0.4 log still
 * passes while one that climbs 0.6 log does not.
 */
export function judgeChallenge(
  c: Challenge,
  criteria: MicroCriterion[],
  opts: { noIncreaseAllowance?: number } = {},
): ChallengeResult {
  const allowance = opts.noIncreaseAllowance ?? 0.5;
  const points = reductions(c);
  const byDay = new Map(points.map((p) => [p.day, p]));
  const checks: CriterionResult[] = [];
  const notes: string[] = [];

  for (const crit of criteria.slice().sort((a, b) => a.day - b.day)) {
    const p = byDay.get(crit.day);
    if (!p) {
      checks.push({
        day: crit.day,
        requirement: crit.kind === 'reduction' ? `at least ${crit.logs} log reduction` : 'no increase',
        found: 'not sampled',
        outcome: 'nodata',
        line: `Day ${crit.day}: no count was recorded, so this requirement cannot be judged. A missing time point is a missing time point, not a pass.`,
      });
      continue;
    }
    if (crit.kind === 'reduction') {
      const need = crit.logs ?? 0;
      const got = p.reduction;
      const ok = got != null && got >= need;
      checks.push({
        day: crit.day,
        requirement: `at least ${need} log reduction`,
        found: got == null ? 'cannot be worked out' : `${p.atLeast ? '>= ' : ''}${got} log`,
        outcome: got == null ? 'nodata' : ok ? 'pass' : 'fail',
        line:
          got == null
            ? `Day ${crit.day}: the reduction cannot be worked out from what was entered.`
            : ok
              ? `Day ${crit.day}: ${p.atLeast ? 'at least ' : ''}${got} log reduction, against the ${need} log required. Met.`
              : `Day ${crit.day}: ${got} log reduction, against the ${need} log required. NOT met.`,
      });
    } else {
      // No increase from the previous measured value.
      //
      // When the criterion falls on the FIRST sampling point there is no
      // earlier plate, and the baseline is the inoculum itself - which is what
      // the pharmacopoeial phrase "no increase from the initial calculated
      // count" means. The inoculum is the count at day zero, not a separate
      // kind of number, so it is treated as one here and the requirement says
      // which baseline was used, because a reader cannot tell otherwise.
      const earlier = points.filter((x) => x.day < crit.day);
      const prev: Point | null = earlier.length
        ? earlier[earlier.length - 1]
        : c.inoculum > 0
          ? {
              day: 0,
              perMl: c.inoculum,
              log10: r2(Math.log10(c.inoculum)),
              reduction: 0,
              atLeast: false,
              text: '',
            }
          : null;
      if (!prev) {
        checks.push({
          day: crit.day,
          requirement: 'no increase',
          found: 'nothing earlier to compare with',
          outcome: 'nodata',
          line: `Day ${crit.day}: "no increase" is measured against the previous count, and neither an earlier sampling point nor a recovered inoculum was entered.`,
        });
        continue;
      }
      const baseline = prev.day === 0 ? 'the inoculum' : `day ${prev.day}`;
      // With nothing grown at either point there is nothing to compare, and
      // "still nothing grew" is the strongest result there is.
      if (p.perMl == null) {
        checks.push({
          day: crit.day,
          requirement: `no increase (not more than ${allowance} log above ${baseline})`,
          found: 'nothing grew',
          outcome: 'pass',
          line: `Day ${crit.day}: nothing grew, so there is no increase from ${baseline}. Met.`,
        });
        continue;
      }
      const prevLog = prev.log10 ?? (prev.perMl != null ? Math.log10(prev.perMl) : null);
      if (prevLog == null) {
        // Nothing grew before and something grew now: that IS an increase.
        checks.push({
          day: crit.day,
          requirement: `no increase above ${baseline}`,
          found: `${p.perMl.toExponential(2)} CFU/mL after nothing at ${baseline}`,
          outcome: 'fail',
          line: `Day ${crit.day}: nothing grew at ${baseline} and ${p.perMl.toExponential(2)} CFU/mL grew now. Growth returning after the count fell below detection is a failure, and is worth looking at closely: it can mean the preservative was consumed, or that the organism adapted.`,
        });
        continue;
      }
      const rise = (p.log10 ?? 0) - prevLog;
      const ok = rise <= allowance;
      checks.push({
        day: crit.day,
        requirement: `no increase (not more than ${allowance} log above ${baseline})`,
        found: `${rise >= 0 ? '+' : ''}${r2(rise)} log from ${baseline}`,
        outcome: ok ? 'pass' : 'fail',
        line: ok
          ? `Day ${crit.day}: ${rise <= 0 ? 'the count fell' : `the count rose ${r2(rise)} log`} from ${baseline}, within the ${allowance} log the chapter allows. Met.`
          : `Day ${crit.day}: the count rose ${r2(rise)} log from ${baseline}, more than the ${allowance} log allowed. NOT met.`,
      });
    }
  }

  if (!(c.inoculum >= 1e5 && c.inoculum <= 1e6)) {
    notes.push(
      `The recovered inoculum is ${c.inoculum.toExponential(2)} CFU/mL. The usual requirement is that the count in the inoculated product falls between 1 x 10^5 and 1 x 10^6 CFU/mL; outside that the test is not valid, however good the reductions look.`,
    );
  }
  if (!criteria.length) {
    notes.push('No acceptance criteria were entered, so nothing was judged. Copy the criteria for your product category out of the chapter your laboratory follows.');
  }
  const failed = checks.filter((x) => x.outcome === 'fail').length;
  const unjudged = checks.filter((x) => x.outcome === 'nodata').length;
  return {
    organism: c.organism,
    kind: c.kind,
    points,
    checks,
    passed: checks.length > 0 && failed === 0 && unjudged === 0,
    notes,
  };
}

export interface PreservativeResult {
  organisms: ChallengeResult[];
  passed: boolean;
  summary: string;
  caveats: string[];
}

/** The whole test, over every organism challenged. */
export function preservativeTest(
  challenges: Challenge[],
  criteria: { bacterium: MicroCriterion[]; fungus: MicroCriterion[] },
  opts: { noIncreaseAllowance?: number } = {},
): PreservativeResult {
  const organisms = challenges.map((c) => judgeChallenge(c, c.kind === 'fungus' ? criteria.fungus : criteria.bacterium, opts));
  const judged = organisms.filter((o) => o.checks.length > 0);
  const failing = organisms.filter((o) => o.checks.some((c) => c.outcome === 'fail'));
  const unjudged = organisms.filter((o) => o.checks.some((c) => c.outcome === 'nodata'));
  const passed = judged.length > 0 && failing.length === 0 && unjudged.length === 0;
  let summary: string;
  if (!judged.length) {
    summary = 'Nothing has been judged yet: enter the counts and the acceptance criteria your laboratory follows.';
  } else if (failing.length) {
    summary = `${failing.map((o) => o.organism).join(', ')} did not meet the criteria entered. The preservative system does not pass as it stands, and that belongs in the thesis - a multi-dose aqueous product that fails this test is not a product.`;
  } else if (unjudged.length) {
    summary = `No failures so far, but some time points were never sampled. The test is incomplete until they are.`;
  } else {
    summary = `All ${judged.length} organisms met the criteria entered, at every time point.`;
  }
  return {
    organisms,
    passed,
    summary,
    caveats: [
      'The acceptance criteria above are the ones YOU entered from the chapter your laboratory follows. They differ between pharmacopoeias, between product categories and between revisions, and this app does not supply them. Copy them from your own current copy, write in the thesis which pharmacopoeia and which category you used, and state the revision.',
      'A reduction written with "at least" came from a sample where nothing grew. That is a floor set by the limit of detection, not a measurement, and it should carry the "greater than or equal to" sign everywhere it appears - including in the table in your thesis.',
      'A count recovered from the product has to be shown not to be suppressed by the product itself. Without a validated neutralisation or recovery step, a low count can mean the preservative killed the organism or that it simply stopped it growing on the plate, and the test cannot tell those apart.',
    ],
  };
}

// ---------------------------------------------------------------------------
// Microbial limits.

export interface LimitCheckInput {
  /** Total aerobic microbial count, CFU per mL or per g. */
  tamc?: number;
  /** Total combined yeasts and moulds count. */
  tymc?: number;
  /** Limits the laboratory applies, in the same units. */
  limits: { tamc?: number; tymc?: number };
  /** Organisms that must be absent, and whether each was found. */
  specified?: { organism: string; found: boolean }[];
}

export interface LimitResult {
  rows: { label: string; found: string; against: string; outcome: 'pass' | 'fail' | 'nodata' }[];
  passed: boolean;
  notes: string[];
}

/**
 * Microbial limits, with the interpretation rule that trips people up.
 *
 * Compendial limits are set as powers of ten and interpreted that way: a limit
 * of 10^2 CFU/g means a maximum acceptable count of 200, because the result is
 * read to the nearest power of ten. A count of 150 against a "limit of 100" is
 * therefore not automatically a failure, and a thesis that reports it as one
 * has misread the chapter. The app applies the rule and says it is doing so.
 */
export function microbialLimits(input: LimitCheckInput): LimitResult {
  const rows: LimitResult['rows'] = [];
  const notes: string[] = [];
  const judge = (label: string, found: number | undefined, limit: number | undefined) => {
    if (found == null || limit == null) {
      rows.push({ label, found: found == null ? 'not measured' : String(found), against: limit == null ? 'no limit set' : String(limit), outcome: 'nodata' });
      return;
    }
    // The maximum acceptable count is twice the stated power of ten.
    const maximum = limit * 2;
    rows.push({
      label,
      found: `${found} CFU`,
      against: `${limit} (maximum acceptable count ${maximum})`,
      outcome: found <= maximum ? 'pass' : 'fail',
    });
  };
  judge('Total aerobic microbial count', input.tamc, input.limits.tamc);
  judge('Total yeasts and moulds', input.tymc, input.limits.tymc);
  for (const s of input.specified ?? []) {
    rows.push({
      label: `Absence of ${s.organism}`,
      found: s.found ? 'detected' : 'not detected',
      against: 'must be absent',
      outcome: s.found ? 'fail' : 'pass',
    });
  }
  notes.push(
    'Compendial limits are powers of ten and are interpreted as such: a limit of 10^2 means a maximum acceptable count of 200, because the result is read to the nearest power of ten. The app has applied that rule; say in the thesis that you did.',
  );
  if (!(input.specified ?? []).length) {
    notes.push('No specified organisms were checked. Which organisms must be absent depends on the route of administration, and for a nasal product the chapter names them; look them up and record the result for each.');
  }
  const judged = rows.filter((r) => r.outcome !== 'nodata');
  return {
    rows,
    passed: judged.length > 0 && judged.every((r) => r.outcome === 'pass'),
    notes,
  };
}

/** The whole thing as text, for the results chapter. */
export function microText(r: PreservativeResult, title = 'Efficacy of antimicrobial preservation'): string {
  const lines = [title, '', r.summary, ''];
  for (const o of r.organisms) {
    lines.push(`${o.organism} (${o.kind})`);
    for (const p of o.points) lines.push(`  ${p.text}`);
    for (const c of o.checks) lines.push(`  ${c.line}`);
    for (const n of o.notes) lines.push(`  Note: ${n}`);
    lines.push('');
  }
  for (const c of r.caveats) lines.push(`Important: ${c}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// The stored form.
//
// As with the validation field, ONLY MEASUREMENTS ARE STORED - never a
// verdict. The judging is done again from the counts wherever the result is
// shown, so a saved report cannot drift from its data, and correcting a
// criterion re-judges the whole test instead of leaving a stale conclusion in
// an appendix.

export interface MicroValue {
  type: 'micro';
  title?: string;
  /** Which pharmacopoeia and category the criteria below were copied from. */
  source?: string;
  challenges: Challenge[];
  criteria: { bacterium: MicroCriterion[]; fungus: MicroCriterion[] };
  allowance: number;
  limits: {
    tamc: number | null;
    tymc: number | null;
    tamcLimit: number | null;
    tymcLimit: number | null;
    specified: { organism: string; found: boolean }[];
  };
}

export function emptyMicro(): MicroValue {
  return {
    type: 'micro',
    title: '',
    source: '',
    challenges: [],
    criteria: { bacterium: [], fungus: [] },
    allowance: 0.5,
    limits: { tamc: null, tymc: null, tamcLimit: null, tymcLimit: null, specified: [] },
  };
}

export function isMicro(v: unknown): v is MicroValue {
  return !!v && typeof v === 'object' && (v as MicroValue).type === 'micro';
}

export function microIsEmpty(v: MicroValue): boolean {
  if (v.challenges.some((c) => c.counts.length > 0 || c.inoculum > 0)) return false;
  if (v.limits.tamc != null || v.limits.tymc != null) return false;
  if (v.limits.specified.length > 0) return false;
  return true;
}

/** Everything judged, from the stored measurements alone. */
export function microReport(v: MicroValue): { preservation: PreservativeResult; limits: LimitResult } {
  return {
    preservation: preservativeTest(v.challenges, v.criteria, { noIncreaseAllowance: v.allowance }),
    limits: microbialLimits({
      ...(v.limits.tamc != null ? { tamc: v.limits.tamc } : {}),
      ...(v.limits.tymc != null ? { tymc: v.limits.tymc } : {}),
      limits: {
        ...(v.limits.tamcLimit != null ? { tamc: v.limits.tamcLimit } : {}),
        ...(v.limits.tymcLimit != null ? { tymc: v.limits.tymcLimit } : {}),
      },
      specified: v.limits.specified,
    }),
  };
}

/** The stored value as text, for valueText and the clipboard. */
export function microValueText(v: MicroValue): string {
  const r = microReport(v);
  const lines = [microText(r.preservation, v.title || 'Microbiological testing')];
  if (v.source?.trim()) lines.unshift(`Criteria taken from: ${v.source.trim()}`, '');
  const judged = r.limits.rows.filter((x) => x.outcome !== 'nodata');
  if (judged.length) {
    lines.push('', 'Microbial limits', '');
    for (const row of r.limits.rows) {
      if (row.outcome === 'nodata') continue;
      lines.push(`  ${row.label}: ${row.found}, against ${row.against} - ${row.outcome === 'pass' ? 'within the limit' : 'OUTSIDE the limit'}`);
    }
    for (const n of r.limits.notes) lines.push(`  Note: ${n}`);
  }
  return lines.join('\n');
}
