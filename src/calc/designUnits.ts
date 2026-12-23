/**
 * The units on a design's factors and responses.
 *
 * A response surface prints units in three places that all end up in the
 * thesis: the axes of the contour plot, the optimiser's "best settings", and
 * the confirmation batch's prediction interval. All three take the unit from
 * the design and print it without ever asking whether it is a unit.
 *
 * That matters more here than on an ordinary field, because a design is
 * written once at the start and then quoted for a year. A factor entered as
 * "percent" rather than "%w/v" gives a contour axis nobody can convert, an
 * optimum nobody can weigh out, and a confirmation whose measured value
 * cannot be checked against the predicted one.
 *
 * The check is the same one the figure axes use. What is different is what
 * the app can say about it: a design knows its factor's range, so it can also
 * say when a range makes no sense in the unit it is written in.
 */

import { checkAxis, type AxisVerdict } from './axisCheck';
import { findUnit, sameQuantity } from './units';

export interface DesignUnitNote {
  /** 'Gellan gum' or 'Gelation temperature'. */
  name: string;
  where: 'factor' | 'response';
  state: AxisVerdict['state'] | 'impossible';
  message: string;
  suggestions?: string[];
}

export interface FactorLike {
  name: string;
  unit?: string;
  /** null where the design has not been given a range yet. */
  low?: number | null;
  high?: number | null;
}

export interface ResponseLike {
  name: string;
  unit?: string;
}

/**
 * Everything wrong with a design's units, worst first.
 *
 * A factor with no unit is reported, but not as loudly as a response with
 * none: a coded factor like "mixing order" genuinely has no unit, whereas a
 * response is a measurement and a measurement without a unit is not one.
 */
export function designUnitNotes(
  factors: FactorLike[],
  responses: ResponseLike[],
): DesignUnitNote[] {
  const out: DesignUnitNote[] = [];

  for (const f of factors) {
    const range = rangeProblem(f);
    if (range) {
      out.push({ name: f.name, where: 'factor', state: 'impossible', message: range });
      continue;
    }
    const v = checkAxis(f.name, f.unit);
    if (v.state === 'missing') {
      out.push({
        name: f.name,
        where: 'factor',
        state: 'missing',
        message:
          `${f.name} has no unit. If it is a real quantity, the contour axis and the optimum will both be ` +
          'printed as bare numbers that nobody can weigh out. If it is a setting with no unit \u2014 a mixing ' +
          'order, a yes or no \u2014 then this is correct and can be ignored.',
      });
    } else if (v.state !== 'fine') {
      out.push({ name: f.name, where: 'factor', state: v.state, message: v.message, suggestions: v.suggestions });
    }
  }

  for (const r of responses) {
    const v = checkAxis(r.name, r.unit);
    if (v.state === 'missing') {
      out.push({
        name: r.name,
        where: 'response',
        state: 'missing',
        message:
          `${r.name} has no unit. A response is a measurement, and the confirmation batch compares a measured ` +
          'value against a predicted one \u2014 neither can be checked against the other without knowing what ' +
          'they are in.',
      });
    } else if (v.state !== 'fine') {
      out.push({ name: r.name, where: 'response', state: v.state, message: v.message, suggestions: v.suggestions });
    }
  }

  const rank: Record<DesignUnitNote['state'], number> = {
    impossible: 0,
    missing: 1,
    unknown: 2,
    ambiguous: 3,
    fine: 4,
  };
  return out.sort((a, b) => rank[a.state] - rank[b.state]);
}

/** A range that cannot be what it says it is. */
function rangeProblem(f: FactorLike): string | undefined {
  const { low, high, unit } = f;
  if (low == null || high == null || !Number.isFinite(low) || !Number.isFinite(high)) return undefined;
  if (low === high) {
    return `${f.name} runs from ${low} to ${high} \u2014 the same value, so it is not varying and the design cannot learn anything from it.`;
  }
  const u = unit ? findUnit(unit) : undefined;
  if (!u) return undefined;

  // A percentage outside 0 to 100 is not a percentage.
  const isPercent =
    sameQuantity(u.id, '%') ||
    sameQuantity(u.id, '%w/v') ||
    sameQuantity(u.id, '%w/w') ||
    sameQuantity(u.id, '%v/v');
  if (isPercent && (Math.min(low, high) < 0 || Math.max(low, high) > 100)) {
    return `${f.name} runs from ${low} to ${high} ${unit}. A percentage outside 0 to 100 is not a percentage \u2014 check whether the unit or the numbers are wrong.`;
  }

  // A negative amount of something there is no negative amount of.
  const nonNegative = ['mass', 'volume', 'massConcentration', 'molarity', 'time', 'viscosity', 'amount'];
  if (nonNegative.includes(u.quantity) && Math.min(low, high) < 0) {
    return `${f.name} runs from ${low} to ${high} ${unit}. There is no negative ${u.name}.`;
  }
  return undefined;
}

/** A one-line summary for a card heading. */
export function unitSummary(notes: DesignUnitNote[]): string {
  if (!notes.length) return 'Every factor and response carries a unit the app recognises.';
  const bad = notes.filter((n) => n.state === 'impossible').length;
  if (bad) return `${bad} ${bad === 1 ? 'range does' : 'ranges do'} not make sense in the unit written beside it.`;
  return `${notes.length} ${notes.length === 1 ? 'needs' : 'need'} a unit, or a unit the app recognises.`;
}
