// From a formulation on paper to a weighing sheet at the balance.
//
// A design point is a set of concentrations: "gellan gum 0.55 % w/v, dodecyl
// maltoside 0.125 % w/v". A batch is a set of masses: "0.275 g, 0.0625 g, make
// up to 50 mL". Turning one into the other is arithmetic a student does by
// hand, at the bench, usually in a hurry, and it is where a 10x slip lives.
//
// It is also where a quieter mistake lives, and this module exists mostly for
// that one: AN AMOUNT CAN BE TOO SMALL FOR THE BALANCE IT IS WEIGHED ON. A
// two-decimal balance asked for 6 mg is not approximately right; it is a
// number with no information in it, and every result from that batch inherits
// the error. The answer taught in pharmacy and written into the
// pharmacopoeias is the minimum weighable quantity, and when the amount falls
// below it, an aliquot.

import { massForPercent } from './calculators';

/** How the amount in a batch is expressed. */
export type ConcKind = 'percentWV' | 'percentWW' | 'mgPerMl' | 'mgPerG' | 'perBatch' | 'unknown';

/**
 * Work out what a unit means, so that a concentration can be turned into a
 * mass. Anything not recognised returns 'unknown', and the caller must then
 * ask rather than guess: guessing here produces a batch.
 */
export function concKind(unit: string | undefined): ConcKind {
  const u = (unit ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (!u) return 'unknown';
  if (u === '%w/v' || u === '%(w/v)' || u === 'w/v%' || u === '%wv') return 'percentWV';
  if (u === '%w/w' || u === '%(w/w)' || u === 'w/w%' || u === '%ww') return 'percentWW';
  if (u === '%') return 'percentWV'; // the usual meaning in a liquid formulation
  if (u === 'mg/ml' || u === 'mgml-1' || u === 'mg.ml-1') return 'mgPerMl';
  if (u === 'mg/g' || u === 'mgg-1') return 'mgPerG';
  if (u === 'g/l' || u === 'gl-1') return 'mgPerMl'; // g/L and mg/mL are the same number
  if (u === 'mg' || u === 'g' || u === 'mcg' || u === 'µg' || u === 'ug') return 'perBatch';
  return 'unknown';
}

export interface BatchIngredient {
  name: string;
  /** The concentration as the design or the formulation states it. */
  value: number;
  unit: string;
  /** What it is for, if known: carried through to the sheet. */
  role?: string;
}

export interface BatchSize {
  /** How much is being made. */
  amount: number;
  /** 'mL' for a volume, 'g' for a mass. */
  unit: 'mL' | 'g';
}

export interface WeighRow {
  name: string;
  role?: string;
  /** The concentration it came from, written out. */
  states: string;
  /** What to weigh or measure, in milligrams where it is a mass. */
  mg: number | null;
  /** The same amount written the way a person would read it off a balance. */
  reads: string;
  /** Set when the unit could not be understood, so nothing was computed. */
  problem?: string;
}

const fmt = (n: number, dp = 4): string => {
  const r = Number(n.toFixed(dp));
  return String(r);
};

/** Write a mass the way it is easiest to read on a balance. */
export function readable(mg: number): string {
  if (!Number.isFinite(mg)) return '-';
  if (mg >= 1000) return `${fmt(mg / 1000, 4)} g`;
  if (mg >= 1) return `${fmt(mg, 3)} mg`;
  return `${fmt(mg * 1000, 2)} µg`;
}

/**
 * Turn each stated concentration into an amount for this batch.
 *
 * A percentage w/v is grams per 100 mL, so it needs a volume; a percentage w/w
 * is grams per 100 g, so it needs a mass. Asking for one against the other is
 * a category error, and the row says so rather than producing a number.
 */
export function weighRows(ingredients: BatchIngredient[], batch: BatchSize): WeighRow[] {
  return ingredients.map((ing) => {
    const kind = concKind(ing.unit);
    const states = `${fmt(ing.value, 6)} ${ing.unit ?? ''}`.trim();
    const base = { name: ing.name, ...(ing.role ? { role: ing.role } : {}), states };
    if (!Number.isFinite(ing.value)) {
      return { ...base, mg: null, reads: '-', problem: 'No amount was given.' };
    }
    switch (kind) {
      case 'percentWV':
        if (batch.unit !== 'mL') {
          return {
            ...base,
            mg: null,
            reads: '-',
            problem: 'A percentage w/v is grams per 100 mL, so the batch has to be given as a volume.',
          };
        }
        return { ...base, mg: massForPercent(ing.value, batch.amount) * 1000, reads: readable(massForPercent(ing.value, batch.amount) * 1000) };
      case 'percentWW':
        if (batch.unit !== 'g') {
          return {
            ...base,
            mg: null,
            reads: '-',
            problem: 'A percentage w/w is grams per 100 g, so the batch has to be given as a mass.',
          };
        }
        return { ...base, mg: massForPercent(ing.value, batch.amount) * 1000, reads: readable(massForPercent(ing.value, batch.amount) * 1000) };
      case 'mgPerMl':
        if (batch.unit !== 'mL') {
          return { ...base, mg: null, reads: '-', problem: 'Milligrams per millilitre needs the batch as a volume.' };
        }
        return { ...base, mg: ing.value * batch.amount, reads: readable(ing.value * batch.amount) };
      case 'mgPerG':
        if (batch.unit !== 'g') {
          return { ...base, mg: null, reads: '-', problem: 'Milligrams per gram needs the batch as a mass.' };
        }
        return { ...base, mg: ing.value * batch.amount, reads: readable(ing.value * batch.amount) };
      case 'perBatch': {
        const u = (ing.unit ?? '').trim().toLowerCase();
        const mg = u === 'g' ? ing.value * 1000 : u === 'mg' ? ing.value : ing.value / 1000;
        return { ...base, mg, reads: readable(mg) };
      }
      default:
        return {
          ...base,
          mg: null,
          reads: '-',
          problem: `The app does not know what "${ing.unit}" means as a concentration, so it has not guessed an amount. Write the unit as % w/v, % w/w, mg/mL, mg/g, mg or g.`,
        };
    }
  });
}

// ---------------------------------------------------------------------------
// Is this amount actually weighable?

export interface Balance {
  /** The smallest division the balance displays, in milligrams. */
  readability: number;
  /**
   * The balance's repeatability as a standard deviation, in milligrams, from
   * its own calibration certificate or from weighing one mass ten times. The
   * pharmacopoeial minimum weight is built on this, not on the readability.
   */
  repeatabilitySd?: number;
  /** The old mechanical measure, in milligrams, where it is all that is known. */
  sensitivityRequirement?: number;
  name?: string;
}

export interface MinimumWeight {
  /** USP <41>: 2000 x the repeatability standard deviation. */
  usp?: number;
  /** True when the 0.41d floor stood in for a measured repeatability. */
  floored?: boolean;
  /** The classical pharmacy rule: sensitivity requirement / allowed error. */
  classical?: number;
  /** The one to judge against: the larger of those available. */
  use: number | null;
  /** How it was arrived at, in words. */
  basis: string;
}

/**
 * The smallest mass this balance may be used to weigh.
 *
 * TWO RULES, AND THEY ARE NOT THE SAME THING.
 *
 * USP General Chapter <41> requires that the repeatability of the balance be
 * no more than 0.10 % of the weight being measured, judged with a coverage
 * factor of 2 and a safety factor of... in practice:
 *
 *     minimum weight = 2 x sd / 0.001 = 2000 x sd
 *
 * The classical pharmacy rule predates electronic balances and is built on the
 * sensitivity requirement, the load that moves the pointer one division:
 *
 *     minimum weighable quantity = sensitivity requirement / allowed error
 *
 * with the allowed error usually taken as 5 %. For a Class A balance with a
 * sensitivity requirement of 6 mg, that is 6 / 0.05 = 120 mg.
 *
 * Where both can be worked out, the stricter one is the one to obey.
 *
 * The chapter also puts a floor under the standard deviation: where the
 * measured repeatability is below 0.41 x the scale interval, 0.41d is used
 * instead. So a balance whose repeatability has never been measured still has
 * a minimum weight - 2000 x 0.41d, which is 820 x the scale interval, or 82 mg
 * on a four-place balance reading to 0.1 mg. That is the most favourable
 * figure the chapter allows, and the app says so: a real measured
 * repeatability can only push the minimum weight up.
 *
 * The 2019 revision of <41> recast this as the balance's operating range
 * rather than a single minimum weight. The arithmetic is the same, and the
 * figure is still the right one to quote in a methods section; a laboratory
 * following the revised chapter should describe it as the bottom of the
 * operating range.
 */
export function minimumWeight(balance: Balance, allowedError = 0.05): MinimumWeight {
  // The chapter puts a floor under the standard deviation: where the measured
  // repeatability is smaller than 0.41 x the scale interval, 0.41d is used in
  // its place, because a balance cannot be more repeatable than its own
  // display can show. That floor is what makes a minimum weight computable
  // when only the readability is known - 2000 x 0.41d = 820d - and it is the
  // most favourable answer there is: measuring the real repeatability can only
  // push the minimum weight up, never down.
  const floor = 0.41 * balance.readability;
  const measured = balance.repeatabilitySd != null && balance.repeatabilitySd > 0 ? balance.repeatabilitySd : undefined;
  const sd = measured != null ? Math.max(measured, floor) : floor;
  const floored = measured == null || measured < floor;
  const usp = Number.isFinite(sd) && sd > 0 ? 2000 * sd : undefined;
  const classical =
    balance.sensitivityRequirement != null && balance.sensitivityRequirement > 0 && allowedError > 0
      ? balance.sensitivityRequirement / allowedError
      : undefined;
  const both = [usp, classical].filter((x): x is number => x != null);
  const use = both.length ? Math.max(...both) : null;
  const uspBasis =
    usp == null
      ? ''
      : floored
        ? `USP <41> gives ${readable(usp)}, from the chapter's own floor of 0.41 x the scale interval (2000 x 0.41 x ${readable(balance.readability)} = 820 x the scale interval)` +
          `${measured != null ? ', because the repeatability entered is smaller than that floor' : ', because no measured repeatability was entered'}. ` +
          'That is the most favourable figure the chapter allows. Weigh one mass ten times, take the standard deviation, and the real minimum weight can only come out the same or higher.'
        : `USP <41> gives ${readable(usp)} (2000 x a measured repeatability of ${readable(sd)}).`;
  let basis: string;
  if (usp != null && classical != null) {
    basis =
      `${uspBasis} The classical rule gives ${readable(classical)} (a sensitivity requirement of ${readable(balance.sensitivityRequirement!)} divided by an allowed error of ` +
      `${(allowedError * 100).toFixed(0)} %). The stricter of the two is the one to obey.`;
  } else if (usp != null) {
    basis = uspBasis;
  } else if (classical != null) {
    basis = `The classical rule: a sensitivity requirement of ${readable(balance.sensitivityRequirement!)} divided by an allowed error of ${(allowedError * 100).toFixed(0)} %.`;
  } else {
    basis = 'Neither rule could be worked out: the balance needs at least a readability.';
  }
  return {
    ...(usp != null ? { usp } : {}),
    ...(floored ? { floored } : {}),
    ...(classical != null ? { classical } : {}),
    use,
    basis,
  };
}

export type WeighVerdict = 'fine' | 'tight' | 'tooSmall' | 'unknown';

export interface WeighJudgement {
  verdict: WeighVerdict;
  /** The error in this weighing that the balance alone contributes, as a percentage. */
  relativeError: number | null;
  line: string;
}

/** Judge one amount against the balance it would be weighed on. */
export function judgeWeighing(mg: number, balance: Balance, allowedError = 0.05): WeighJudgement {
  const min = minimumWeight(balance, allowedError);
  const sd = Math.max(balance.repeatabilitySd ?? 0, 0.41 * balance.readability);
  const relativeError = sd > 0 && mg > 0 ? (2 * sd * 100) / mg : null;
  if (min.use == null) {
    return {
      verdict: 'unknown',
      relativeError,
      line: `${readable(mg)}: the balance's minimum weight is not known, so this cannot be judged. ${min.basis}`,
    };
  }
  if (mg < min.use) {
    return {
      verdict: 'tooSmall',
      relativeError,
      line:
        `${readable(mg)} is BELOW the minimum weight of ${readable(min.use)} for this balance. Weighing it directly puts an error of` +
        `${relativeError != null ? ` about ${relativeError.toFixed(1)} %` : ' unknown size'} into every result from the batch. Weigh an aliquot instead.`,
    };
  }
  if (mg < min.use * 2) {
    return {
      verdict: 'tight',
      relativeError,
      line: `${readable(mg)} is above the minimum weight of ${readable(min.use)}, but not by much. Weigh carefully, and quote the balance in the methods.`,
    };
  }
  return {
    verdict: 'fine',
    relativeError,
    line: `${readable(mg)} is comfortably above the minimum weight of ${readable(min.use)} for this balance.`,
  };
}

// ---------------------------------------------------------------------------
// The aliquot, for when the amount is below the minimum weight.

export interface Aliquot {
  /** What is actually weighed out of the bottle. */
  weigh: number;
  /** What it is made up to with the diluent, as a total mass. */
  diluteTo: number;
  /** The diluent that takes it there. */
  diluent: number;
  /** What is then weighed out of that mixture. */
  takeAliquot: number;
  /** How much of the wanted substance that aliquot carries. */
  delivers: number;
  /** Each weighing in the scheme is itself above the minimum weight. */
  valid: boolean;
  steps: string[];
}

/**
 * An aliquot scheme for an amount too small to weigh.
 *
 * Weigh a larger amount, mix it evenly with a diluent to a known total, then
 * weigh out part of that mixture. Both weighings have to clear the minimum
 * weight, which is what sets how much diluent is needed:
 *
 *   aliquot = wanted x total / weighed,  and the aliquot must be >= minimum,
 *   so  total >= minimum x weighed / wanted.
 *
 * `round` rounds the total up to something a person would actually make up to.
 */
export function aliquotScheme(
  wanted: number,
  balance: Balance,
  opts: { allowedError?: number; diluentName?: string; round?: number } = {},
): Aliquot | null {
  const min = minimumWeight(balance, opts.allowedError ?? 0.05).use;
  if (min == null || !(wanted > 0) || wanted >= min) return null;
  const weigh = min;
  const need = (min * weigh) / wanted;
  const round = opts.round ?? 10 ** Math.floor(Math.log10(need));
  const diluteTo = Math.ceil(need / round) * round;
  const takeAliquot = (wanted * diluteTo) / weigh;
  const diluent = diluteTo - weigh;
  const name = opts.diluentName ?? 'a diluent that does not interfere';
  return {
    weigh,
    diluteTo,
    diluent,
    takeAliquot,
    delivers: takeAliquot * (weigh / diluteTo),
    valid: takeAliquot >= min && weigh >= min,
    steps: [
      `Weigh ${readable(weigh)} of the substance - the smallest amount this balance may be trusted with.`,
      `Add ${readable(diluent)} of ${name} and mix to a total of ${readable(diluteTo)}. Mix until it is even: the whole scheme assumes every part of the mixture has the same strength, and a badly mixed trituration is worse than no aliquot at all.`,
      `Weigh ${readable(takeAliquot)} of that mixture. It carries ${readable(wanted)} of the substance, which is what the formula asks for.`,
      `Remember that the aliquot brings ${readable(diluent * (takeAliquot / diluteTo))} of ${name} into the batch as well. Account for it, or choose a diluent the formulation already contains.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// The whole sheet.

export interface WeighSheet {
  batch: BatchSize;
  rows: WeighRow[];
  /** Judgements, one per row that produced an amount. */
  judgements: Record<string, WeighJudgement>;
  /** Aliquot schemes for the rows that need one. */
  aliquots: Record<string, Aliquot>;
  /** What the rows add up to, in milligrams. */
  totalMg: number;
  /** For a volume batch: how much solvent takes it to volume, roughly. */
  makeUpTo: string;
  problems: string[];
  notes: string[];
}

export function weighSheet(
  ingredients: BatchIngredient[],
  batch: BatchSize,
  balance?: Balance,
  opts: { allowedError?: number; diluentName?: string } = {},
): WeighSheet {
  const rows = weighRows(ingredients, batch);
  const judgements: Record<string, WeighJudgement> = {};
  const aliquots: Record<string, Aliquot> = {};
  if (balance) {
    for (const r of rows) {
      if (r.mg == null) continue;
      const j = judgeWeighing(r.mg, balance, opts.allowedError);
      judgements[r.name] = j;
      if (j.verdict === 'tooSmall') {
        const a = aliquotScheme(r.mg, balance, opts);
        if (a) aliquots[r.name] = a;
      }
    }
  }
  const totalMg = rows.reduce((s, r) => s + (r.mg ?? 0), 0);
  const problems = rows.filter((r) => r.problem).map((r) => `${r.name}: ${r.problem}`);
  const notes: string[] = [];
  if (batch.unit === 'mL') {
    notes.push(
      `Make up to ${batch.amount} mL at the end, not at the start: the solids take up room of their own, and adding ${batch.amount} mL of solvent to ${readable(totalMg)} of powder gives a batch bigger than ${batch.amount} mL and a formulation weaker than the one on the design.`,
    );
  }
  if (!balance) {
    notes.push('No balance was given, so nothing here has been checked against a minimum weight.');
  }
  const small = Object.values(judgements).filter((j) => j.verdict === 'tooSmall').length;
  if (small) {
    notes.push(
      `${small} ${small === 1 ? 'amount is' : 'amounts are'} below what this balance may be trusted to weigh. An aliquot scheme is given for each; a batch made by weighing them directly is not the batch the design describes.`,
    );
  }
  return {
    batch,
    rows,
    judgements,
    aliquots,
    totalMg,
    makeUpTo: batch.unit === 'mL' ? `Make up to ${batch.amount} mL` : `Bring the total to ${batch.amount} g`,
    problems,
    notes,
  };
}

/** The sheet as plain text, for the bench or the methods. */
export function sheetText(sheet: WeighSheet, title: string): string {
  const lines = [title || 'Weighing sheet', `Batch: ${sheet.batch.amount} ${sheet.batch.unit}`, ''];
  for (const r of sheet.rows) {
    const j = sheet.judgements[r.name];
    lines.push(`${r.name}${r.role ? ` (${r.role})` : ''}: ${r.states} -> weigh ${r.reads}`);
    if (r.problem) lines.push(`  ${r.problem}`);
    if (j && j.verdict !== 'fine') lines.push(`  ${j.line}`);
    const a = sheet.aliquots[r.name];
    if (a) for (const s of a.steps) lines.push(`    ${s}`);
  }
  lines.push('', sheet.makeUpTo);
  if (sheet.notes.length) {
    lines.push('');
    for (const n of sheet.notes) lines.push(`Note: ${n}`);
  }
  return lines.join('\n');
}
