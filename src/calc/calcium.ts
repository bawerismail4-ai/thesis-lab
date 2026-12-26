/**
 * THE CALCIUM BUDGET.
 *
 * Low-acyl gellan gels because divalent cations bridge the carboxylate
 * groups on neighbouring helices. In the nose, those cations come from the
 * nasal fluid, and there is not very much of it. So the question that decides
 * whether an ion-triggered nasal gel works at all is arithmetic:
 *
 *     does the fluid supply enough calcium to bridge the polymer
 *     that lands in it?
 *
 * Almost nobody does this sum. A gellan concentration is chosen because it
 * gelled in a beaker with a generous volume of simulated fluid, and the
 * beaker ratio is nothing like the ratio in a nose. This file puts the three
 * numbers side by side.
 *
 * WHAT IS THEORY AND WHAT IS MEASURED - THE WHOLE POINT OF THIS FILE
 *
 * The stoichiometric demand below is THEORY. It assumes every carboxylate is
 * available, every calcium ion finds one, and bridging is the only thing
 * calcium does. None of those is exactly true: sodium competes, some
 * carboxylates are buried, and the helix has to form before anything can
 * bridge it. The real threshold - the critical ionic concentration - can only
 * be measured, and the app has a field for it.
 *
 * So this file never says "it will gel". It says what the fluid supplies,
 * what the stoichiometry asks for, and - if you have measured a critical
 * concentration - whether the supply clears the measurement. When theory and
 * measurement disagree, it reports the disagreement rather than choosing one,
 * because that disagreement is a real finding about your system.
 *
 * THE REPEAT UNIT MASS IS AN INPUT, NOT A CONSTANT
 *
 * Gellan is a polysaccharide of a tetrasaccharide repeat carrying one
 * carboxylate. Published masses for that repeat differ with the counter-ion
 * and with how the authors treat water of hydration, so it is an input with
 * a stated default rather than a number this file asserts. Change it and
 * everything downstream changes; the screen says which value was used.
 */

/** One carboxylate per tetrasaccharide repeat unit. */
export const CARBOXYLATES_PER_REPEAT = 1;

/**
 * Default mass of the gellan repeat unit, in g/mol.
 *
 * A starting point, not a fact this file asserts: see the note above. State
 * in your methods which value you used and why.
 */
export const DEFAULT_REPEAT_MW = 648;

/**
 * Calcium ions per carboxylate for complete bridging.
 *
 * One Ca2+ carries two charges and can bridge two carboxylates, so complete
 * bridging needs half a calcium per carboxylate. This is the stoichiometric
 * floor, not a prediction: real systems need more, because not every ion
 * bridges and sodium competes for the same sites.
 */
export const BRIDGING_RATIO = 0.5;

export interface BudgetInput {
  /** Gellan in the sol as made, % w/v (g per 100 mL). */
  gellanPc: number;
  /** Calcium in the undiluted simulated nasal fluid, mM. */
  fluidCalcium: number;
  /** Parts of sol in the mixture. */
  solParts: number;
  /** Parts of nasal fluid in the mixture. */
  fluidParts: number;
  /** Mass of the repeat unit, g/mol. Defaults to DEFAULT_REPEAT_MW. */
  repeatMw?: number;
  /** Calcium per carboxylate for complete bridging. Defaults to BRIDGING_RATIO. */
  bridging?: number;
  /**
   * The critical ionic concentration you MEASURED, mM, if you have one.
   * This is the only number here that is evidence rather than arithmetic.
   */
  measuredCic?: number | null;
}

export interface Budget {
  /** Gellan in the mixture after dilution, % w/v. */
  gellanAfter: number;
  /** Carboxylate groups in the mixture, mM. */
  carboxylate: number;
  /** Calcium the stoichiometry asks for, mM. */
  demand: number;
  /** Calcium the fluid actually supplies to the mixture, mM. */
  supply: number;
  /** supply / demand. Above 1 means the stoichiometry is covered. */
  ratio: number;
  /** supply / measured critical concentration, when one is known. */
  measuredRatio: number | null;
  /** The fraction of the mixture that is sol. */
  solFraction: number;
  /** What was assumed, so the screen can say it. */
  repeatMw: number;
  bridging: number;
}

/** Is every input a number this calculation can use? */
export function usable(i: Partial<BudgetInput>): boolean {
  const ok = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0;
  return ok(i.gellanPc) && ok(i.fluidCalcium) && ok(i.solParts) && ok(i.fluidParts);
}

export function budget(i: BudgetInput): Budget {
  const repeatMw = i.repeatMw && i.repeatMw > 0 ? i.repeatMw : DEFAULT_REPEAT_MW;
  const bridging = i.bridging && i.bridging > 0 ? i.bridging : BRIDGING_RATIO;

  const total = i.solParts + i.fluidParts;
  const solFraction = i.solParts / total;
  const fluidFraction = i.fluidParts / total;

  // % w/v is g per 100 mL, so x10 gives g per litre.
  const gellanAfter = i.gellanPc * solFraction;
  const carboxylate = ((gellanAfter * 10) / repeatMw) * CARBOXYLATES_PER_REPEAT * 1000; // mM
  const demand = carboxylate * bridging;
  const supply = i.fluidCalcium * fluidFraction;

  return {
    gellanAfter,
    carboxylate,
    demand,
    supply,
    ratio: demand > 0 ? supply / demand : Number.POSITIVE_INFINITY,
    measuredRatio:
      typeof i.measuredCic === 'number' && i.measuredCic > 0 ? supply / i.measuredCic : null,
    solFraction,
    repeatMw,
    bridging,
  };
}

export type Reading = 'short' | 'marginal' | 'covered' | 'disagrees';

export interface Verdict {
  reading: Reading;
  /** The headline, in plain words. */
  says: string;
  /** What to do about it. */
  then: string;
}

/**
 * What the budget means, in words.
 *
 * Deliberately cautious in both directions. "Covered" means the arithmetic
 * is satisfied, which is not the same as "it gels" - the helix still has to
 * form, sodium still competes, and only the bench settles it. "Short" is the
 * stronger statement, because stoichiometry is a floor: if there is not
 * enough calcium to bridge the chains, no amount of anything else will make
 * a bridged network.
 */
export function readBudget(b: Budget): Verdict {
  if (b.measuredRatio !== null) {
    const theoryOk = b.ratio >= 1;
    const measuredOk = b.measuredRatio >= 1;
    if (theoryOk !== measuredOk) {
      return {
        reading: 'disagrees',
        says: measuredOk
          ? 'Your measured critical concentration says it gels; the stoichiometry says there is not enough calcium to bridge the chains.'
          : 'The stoichiometry is satisfied, but the concentration you measured as critical is higher than the fluid supplies.',
        then: measuredOk
          ? 'Trust the measurement over the arithmetic, and say in the thesis why they differ — a repeat-unit mass that does not match your grade of gellan is the usual reason, and partial bridging is the other.'
          : 'Trust the measurement. The stoichiometric floor is a floor, not a threshold: real networks need more calcium than the formula asks for, and your number is the evidence for how much more.',
      };
    }
  }
  if (b.ratio < 0.7) {
    return {
      reading: 'short',
      says: `The fluid supplies ${b.supply.toFixed(2)} mM calcium where bridging the polymer needs at least ${b.demand.toFixed(2)} mM. It is short by a wide margin.`,
      then: 'Lower the gellan, or accept that gelation in the nose will be partial and say so. A gel that formed in a beaker at 1:4 may not form at the ratio a nose actually gives you, and that is a result worth reporting rather than hiding.',
    };
  }
  if (b.ratio < 1.3) {
    return {
      reading: 'marginal',
      says: `The fluid supplies ${b.supply.toFixed(2)} mM against a stoichiometric demand of ${b.demand.toFixed(2)} mM. That is close enough to the line that small changes decide it.`,
      then: 'Measure the critical ionic concentration rather than relying on this sum, and check how much the ratio moves when the dose volume or the fluid batch changes. A formulation that sits on the line is one that behaves differently in different noses.',
    };
  }
  return {
    reading: 'covered',
    says: `The fluid supplies ${b.supply.toFixed(2)} mM against a stoichiometric demand of ${b.demand.toFixed(2)} mM — about ${b.ratio.toFixed(1)}× what bridging asks for.`,
    then: 'The arithmetic is satisfied. It does not prove the gel forms: the helix still has to form and sodium competes for the same sites, so confirm it on the bench and report the measurement, not this sum.',
  };
}

/** The sum written out, so it can go in the methods instead of being retyped. */
export function workings(i: BudgetInput, b: Budget): string[] {
  return [
    `Gellan in the sol: ${i.gellanPc} % w/v.`,
    `Mixed ${i.solParts}:${i.fluidParts} with nasal fluid, so the sol is ${(b.solFraction * 100).toFixed(0)} % of the mixture.`,
    `Gellan after mixing: ${b.gellanAfter.toFixed(3)} % w/v, i.e. ${(b.gellanAfter * 10).toFixed(2)} g/L.`,
    `Repeat unit taken as ${b.repeatMw} g/mol with one carboxylate, giving ${b.carboxylate.toFixed(2)} mM carboxylate.`,
    `Complete bridging at ${b.bridging} Ca²⁺ per carboxylate asks for ${b.demand.toFixed(2)} mM calcium.`,
    `The fluid holds ${i.fluidCalcium} mM calcium and makes up ${((1 - b.solFraction) * 100).toFixed(0)} % of the mixture, supplying ${b.supply.toFixed(2)} mM.`,
    `Supply ÷ demand = ${b.ratio.toFixed(2)}.`,
  ];
}
