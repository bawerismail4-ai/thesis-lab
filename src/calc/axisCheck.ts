/**
 * Does this figure's axis carry a unit, and is it a real one?
 *
 * A figure's axis labels are built from the field definition, not typed by
 * hand, so the unit on the axis is always the unit the numbers are stored in
 * and a figure can never mix two units. That part is safe.
 *
 * What is not checked anywhere is whether there is a unit at all, and whether
 * what is written is a unit rather than a word that looks like one. Both get
 * into a thesis easily:
 *
 *   - a field made before the unit picker existed, carrying "percent",
 *     "deg C" or "mg per ml" - readable by a person, not a unit the app can
 *     convert, compare or check against anything;
 *   - a field with no unit at all, giving an axis that reads "Gelation
 *     temperature" with nothing after it;
 *   - a deliberate hedge like "g or mL", which is two units and therefore
 *     none.
 *
 * An axis without a unit is the first thing an examiner circles, and it is
 * invisible on screen because the figure still looks finished.
 */

import { ambiguousSpelling, couldHaveMeant, findUnit } from './units';

export type AxisState = 'fine' | 'missing' | 'unknown' | 'ambiguous';

export interface AxisVerdict {
  state: AxisState;
  /** The axis this is about, for the message. */
  axis: string;
  message: string;
  /** What the app thinks was meant, when it can tell. */
  suggestions?: string[];
}

/**
 * Judge one axis.
 *
 * `unit` is the field's unit as stored; `quantityKnown` says whether the axis
 * is one where a unit is expected at all - a count of anything, or a
 * dimensionless ratio, has no unit and should not be nagged about.
 */
export function checkAxis(axis: string, unit: string | undefined, dimensionless = false): AxisVerdict {
  const text = (unit ?? '').trim();

  if (!text) {
    return dimensionless
      ? { state: 'fine', axis, message: `${axis} is a plain count or ratio, so it needs no unit.` }
      : {
          state: 'missing',
          axis,
          message: `${axis} has no unit. An axis without one is the first thing an examiner circles, and the figure looks finished without it.`,
        };
  }

  const known = findUnit(text);
  if (known) {
    const ambiguous = ambiguousSpelling(text);
    if (ambiguous) {
      return {
        state: 'ambiguous',
        axis,
        message: `${axis} is labelled "${text}", which could be read two ways. ${ambiguous}`,
      };
    }
    return { state: 'fine', axis, message: `${axis} is in ${known.name}.` };
  }

  const meant = couldHaveMeant(text);
  return {
    state: 'unknown',
    axis,
    message:
      `${axis} is labelled "${text}", which the app does not recognise as a unit. It will still be printed on ` +
      'the figure, but nothing can convert it, compare it against another field, or check it against what the ' +
      'numbers mean.',
    suggestions: meant.length ? meant.map((u) => u.name) : undefined,
  };
}

export interface FigureAxes {
  xLabel: string;
  yLabel: string;
  xUnit?: string;
  yUnit?: string;
  /** A bar chart's category axis carries no unit by design. */
  xIsCategory?: boolean;
}

/** Every axis of one figure, worst first. */
export function checkFigureAxes(f: FigureAxes): AxisVerdict[] {
  const out: AxisVerdict[] = [];
  if (!f.xIsCategory) out.push(checkAxis('The x-axis', f.xUnit));
  out.push(checkAxis('The y-axis', f.yUnit));
  const rank: Record<AxisState, number> = { missing: 0, unknown: 1, ambiguous: 2, fine: 3 };
  return out.sort((a, b) => rank[a.state] - rank[b.state]);
}

/** The ones worth showing: anything that is not already fine. */
export function axisGaps(f: FigureAxes): AxisVerdict[] {
  return checkFigureAxes(f).filter((v) => v.state !== 'fine');
}
