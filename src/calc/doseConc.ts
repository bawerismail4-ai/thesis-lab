/**
 * Working out what concentration of sumatriptan the dose actually needs, and
 * whether the drug will dissolve at that concentration.
 *
 * This is the arithmetic that decides whether the whole formulation is
 * possible, and it is also where a thesis most easily goes wrong, because
 * two different numbers are both called "the dose".
 *
 * The marketed nasal spray is labelled 20 mg of SUMATRIPTAN in 100 microlitres.
 * Sumatriptan base has a relative molecular mass of about 295.4; the succinate
 * salt about 413.5. The FDA labels state the equivalence outright - 8.4 mg of
 * sumatriptan succinate equivalent to 6 mg of sumatriptan - which is a factor
 * of 1.400. So a 20 mg dose expressed as base needs 28 mg of the salt weighed
 * out, and a student who weighs 20 mg of the salt has made a 14.3 mg dose
 * while writing 20 mg in the thesis.
 *
 * The app therefore never holds "the dose" as one number. It holds the basis
 * as well, and converts.
 */

/** Relative molecular mass of sumatriptan base, from the FDA label. */
export const MW_BASE = 295.4;
/** Relative molecular mass of sumatriptan succinate, from the FDA label. */
export const MW_SALT = 413.5;
/**
 * Multiply a base weight by this to get the salt weight. 1.400.
 *
 * Not a number anyone should retype: the FDA injection labels state the same
 * equivalence twice over (8.4 mg salt = 6 mg base, 5.6 mg salt = 4 mg base),
 * and both give 1.400 to three decimals.
 */
export const SALT_FACTOR = MW_SALT / MW_BASE;

export type Basis = 'base' | 'salt';

/** Convert a quantity between the salt and the base it contains. */
export function asSalt(mg: number, from: Basis): number {
  return from === 'salt' ? mg : mg * SALT_FACTOR;
}
export function asBase(mg: number, from: Basis): number {
  return from === 'base' ? mg : mg / SALT_FACTOR;
}

/**
 * The USP descriptive solubility scale, from General Notices 5.30. The bands
 * are "parts of solvent required for 1 part of solute" by mass, so a band can
 * be turned into mg/mL and compared with a measured figure.
 *
 * Worth knowing: "readily soluble", the phrase the FDA labels use for
 * sumatriptan succinate, is NOT on this scale. It is label prose, not a
 * pharmacopoeial descriptor, so it should not be written in a thesis as
 * though it were one.
 */
export interface SolubilityBand {
  term: string;
  /** Parts of solvent for 1 part of solute. */
  fromParts: number;
  toParts: number;
}
export const USP_BANDS: SolubilityBand[] = [
  { term: 'Very soluble', fromParts: 0, toParts: 1 },
  { term: 'Freely soluble', fromParts: 1, toParts: 10 },
  { term: 'Soluble', fromParts: 10, toParts: 30 },
  { term: 'Sparingly soluble', fromParts: 30, toParts: 100 },
  { term: 'Slightly soluble', fromParts: 100, toParts: 1000 },
  { term: 'Very slightly soluble', fromParts: 1000, toParts: 10000 },
  { term: 'Practically insoluble', fromParts: 10000, toParts: Infinity },
];

/**
 * Which USP band a measured solubility falls in.
 *
 * Taking the solvent as water at 1 g/mL, 1 part of solute in N parts of
 * solvent is 1000/N mg/mL. So the band boundaries in mg/mL are 1000/parts.
 */
export function uspBand(mgPerMl: number): SolubilityBand | null {
  if (!Number.isFinite(mgPerMl) || mgPerMl <= 0) return null;
  const parts = 1000 / mgPerMl;
  for (const b of USP_BANDS) {
    if (parts >= b.fromParts && parts < b.toParts) return b;
  }
  return USP_BANDS[USP_BANDS.length - 1];
}

/** mg/mL at the edges of a band, for showing the range a term covers. */
export function bandRange(b: SolubilityBand): { low: number; high: number } {
  return {
    low: b.toParts === Infinity ? 0 : 1000 / b.toParts,
    high: b.fromParts === 0 ? Infinity : 1000 / b.fromParts,
  };
}

export interface DoseNeed {
  /** What one actuation delivers, mL. */
  perActuation: number;
  actuations: number;
  /** Total volume delivered, mL. */
  volume: number;
  /** The dose, in both bases, mg. */
  doseBase: number;
  doseSalt: number;
  /** The concentration the vehicle must carry, in both bases, mg/mL. */
  needBase: number;
  needSalt: number;
}

/**
 * What concentration the vehicle has to carry to deliver a given dose.
 *
 * Everything hinges on the volume, which is small and not negotiable: a human
 * nostril holds on the order of 100 to 140 microlitres before the dose simply
 * runs out, so you cannot solve a solubility problem by spraying more.
 */
export function doseNeed(
  dose: number,
  basis: Basis,
  perActuation: number,
  actuations = 1,
): DoseNeed | null {
  if (!(dose > 0) || !(perActuation > 0) || !(actuations >= 1)) return null;
  const volume = perActuation * actuations;
  const doseBase = asBase(dose, basis);
  const doseSalt = asSalt(dose, basis);
  return {
    perActuation,
    actuations,
    volume,
    doseBase,
    doseSalt,
    needBase: doseBase / volume,
    needSalt: doseSalt / volume,
  };
}

export type Headroom = 'comfortable' | 'tight' | 'over';

export interface Feasibility {
  /** What the vehicle must carry, as the salt, mg/mL. */
  needSalt: number;
  /** What the salt was measured to dissolve, mg/mL. */
  measured: number;
  /** measured / needSalt. Above 1 means it dissolves. */
  ratio: number;
  headroom: Headroom;
  /** The largest dose this solubility supports, as base, mg. */
  maxDoseBase: number;
  verdict: string;
}

/**
 * Whether the dose can dissolve at all, with the margin named.
 *
 * A formulation sitting at 95 % of saturation is not a formulation. It will
 * crystallise in a cold room, in a cold car, or on the day the laboratory
 * air conditioning fails, and the first you will know is a blocked actuator.
 * So "it dissolved" is not the test; having room to spare is the test, and
 * the margin belongs in the thesis next to the number.
 */
export function feasibility(need: DoseNeed, measuredSaltMgPerMl: number): Feasibility | null {
  if (!(measuredSaltMgPerMl > 0)) return null;
  const ratio = measuredSaltMgPerMl / need.needSalt;
  // Two thirds is the line: below it the solution is close enough to
  // saturation that ordinary temperature swings can bring the drug out.
  const headroom: Headroom = ratio < 1 ? 'over' : ratio < 1.5 ? 'tight' : 'comfortable';
  const maxDoseBase = (measuredSaltMgPerMl * need.volume) / SALT_FACTOR;
  const verdict =
    headroom === 'over'
      ? `The dose needs ${fmtN(need.needSalt)} mg/mL of the salt and only ${fmtN(measuredSaltMgPerMl)} mg/mL dissolves. This dose will not go into this volume. The honest options are a smaller dose, more actuations, or both nostrils - not a warmer solution.`
      : headroom === 'tight'
        ? `It dissolves, but at ${pct(ratio)} of saturation there is little room. Expect crystals if it gets cold. Say so in the thesis and consider a lower dose.`
        : `It dissolves with room to spare: saturation is ${ratio.toFixed(1)} times what the dose needs.`;
  return { needSalt: need.needSalt, measured: measuredSaltMgPerMl, ratio, headroom, maxDoseBase, verdict };
}

function fmtN(x: number): string {
  return x >= 100 ? x.toFixed(0) : x.toFixed(1);
}
function pct(ratio: number): string {
  return `${(100 / ratio).toFixed(0)} %`;
}

/**
 * How much solid to weigh for a saturation flask.
 *
 * The method needs undissolved solid present at the end, otherwise you have
 * measured the concentration you made rather than the concentration it will
 * hold. A common recommendation is an excess of about 10 % above the expected
 * saturation, but with a salt this soluble that excess is itself grams, so
 * the app shows the number rather than leaving it to be guessed.
 */
export function flaskSolid(expectedMgPerMl: number, volumeMl: number, excessPct = 20): number | null {
  if (!(expectedMgPerMl > 0) || !(volumeMl > 0)) return null;
  return expectedMgPerMl * volumeMl * (1 + excessPct / 100);
}

/**
 * Judging the 24 and 72 hour hold.
 *
 * A solution that is clear when you make it tells you almost nothing. The
 * failures that matter appear later: the drug comes out of solution overnight,
 * the pH drifts as the buffer loses the argument with the drug's own acid
 * groups, or the solution yellows. So the working concentration is not
 * established at time zero. It is established when it has survived being left
 * alone, and the hold is the cheapest experiment in the whole project.
 *
 * Three days is the span the compatibility literature settles on, sampled at
 * 0, 24 and 72 hours. It is long enough for slow crystallisation to show and
 * short enough to run inside one working week.
 */
export interface HoldPoint {
  /** Hours since the solution was made. */
  hours: number;
  /** Clear, or not. */
  clear?: boolean;
  ph?: number;
  /** Assay as a percentage of the time-zero value. */
  assayPct?: number;
  /** Any visible colour. */
  colour?: string;
}

export type HoldFail = 'precipitate' | 'ph' | 'assay' | 'colour';

export interface HoldVerdict {
  pass: boolean;
  fails: HoldFail[];
  /** The largest pH move from time zero. */
  phDrift: number | null;
  /** The lowest assay seen, as a percentage of time zero. */
  lowestAssay: number | null;
  notes: string[];
}

/**
 * The thresholds are stated here rather than hidden, because they are a
 * choice and a thesis has to defend them.
 *
 * - Any visible precipitate or haze fails. This is the whole point of the
 *   test and there is no tolerance to argue about: a nasal spray that throws
 *   a crystal can block its own actuator.
 * - A pH move of more than 0.5 fails. The published compatibility work uses
 *   a 10 % change in pH, but pH is a logarithm, so 10 % of 5.5 is 0.55 units
 *   and "10 %" quietly means half a unit. The app says half a unit outright.
 * - Assay below 95 % of time zero fails. Below 95 % something is consuming
 *   the drug, and three days at room temperature should not do that.
 * - Any new colour is recorded as a failure to investigate rather than a
 *   pass, because the degradation products are not coloured by accident.
 */
export const HOLD_LIMITS = { phDrift: 0.5, assayPct: 95 };

export function judgeHold(points: HoldPoint[]): HoldVerdict | null {
  const sorted = [...points].filter((p) => Number.isFinite(p.hours)).sort((a, b) => a.hours - b.hours);
  if (sorted.length === 0) return null;
  const zero = sorted[0];
  const fails: HoldFail[] = [];
  const notes: string[] = [];

  if (sorted.some((p) => p.clear === false)) {
    fails.push('precipitate');
    const first = sorted.find((p) => p.clear === false)!;
    notes.push(`Not clear at ${first.hours} h. A nasal spray that throws a crystal can block its own actuator, so this ends the concentration, not the experiment.`);
  }

  let phDrift: number | null = null;
  if (Number.isFinite(zero.ph)) {
    for (const p of sorted) {
      if (!Number.isFinite(p.ph)) continue;
      const d = Math.abs((p.ph as number) - (zero.ph as number));
      if (phDrift === null || d > phDrift) phDrift = d;
    }
    if (phDrift !== null && phDrift > HOLD_LIMITS.phDrift) {
      fails.push('ph');
      notes.push(`pH moved ${phDrift.toFixed(2)} units, past the half unit this app allows. Either the buffer is too weak for the amount of drug in it, or something is being consumed.`);
    }
  }

  let lowestAssay: number | null = null;
  for (const p of sorted) {
    if (!Number.isFinite(p.assayPct)) continue;
    if (lowestAssay === null || (p.assayPct as number) < lowestAssay) lowestAssay = p.assayPct as number;
  }
  if (lowestAssay !== null && lowestAssay < HOLD_LIMITS.assayPct) {
    fails.push('assay');
    notes.push(`Assay fell to ${lowestAssay.toFixed(1)} % of time zero. Three days at room temperature should not cost 5 %, so find out what did before going on.`);
  }

  const zeroColour = (zero.colour ?? '').trim().toLowerCase();
  const changed = sorted.find((p) => p.hours > 0 && (p.colour ?? '').trim().toLowerCase() !== zeroColour && (p.colour ?? '').trim() !== '');
  if (changed) {
    fails.push('colour');
    notes.push(`Colour changed by ${changed.hours} h. Degradation products are not coloured by accident; record it as something to investigate rather than a pass.`);
  }

  if (fails.length === 0) {
    notes.push('Clear, in pH and in assay, through three days. That is what makes this a working concentration rather than a concentration that happened to dissolve.');
  }
  // Having only a time-zero reading is not a pass, and the app says so.
  if (sorted.length === 1 || !sorted.some((p) => p.hours >= 24)) {
    notes.push('Only the fresh reading is here. Nothing has been held yet, so nothing has been shown.');
  }
  return { pass: fails.length === 0, fails, phDrift, lowestAssay, notes };
}
