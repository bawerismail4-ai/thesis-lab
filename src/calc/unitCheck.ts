/**
 * Noticing when two sets of numbers are not in the same unit.
 *
 * Picking units from a list is only half the value. The other half is that
 * the app can now look at two columns about to be compared, plotted or
 * averaged together and say "these are not the same kind of thing" - or, more
 * often and more usefully, "these are the same kind of thing in different
 * units, shall I convert?"
 *
 * The three verdicts, and why there are three rather than two:
 *
 *   same        nothing to say.
 *   convertible same quantity, different unit. The app can fix this itself
 *               and should offer to, because the student's alternative is
 *               arithmetic at a keyboard.
 *   mismatched  different quantities. Nothing can fix this; comparing a mass
 *               with a volume is a mistake, not a conversion.
 *   unknown     at least one unit is a typed word. The app says it cannot
 *               tell, which is honest, and does not block anything.
 *
 * The last one matters. A check that refused to run whenever it met an
 * unrecognised unit would punish every student who typed a unit before this
 * existed. It reports what it does not know and gets out of the way.
 */

import { convert, convertAllowingPercentWeightVolume, findUnit, whyNotConvertible } from './units';

export type UnitVerdict = 'same' | 'convertible' | 'mismatched' | 'unknown';

export interface UnitComparison {
  verdict: UnitVerdict;
  /** Said in full, for the student rather than for a log. */
  message: string;
  /** Set only when the verdict is convertible: turns a into b's unit. */
  convert?: (value: number) => number | undefined;
}

/** Compare the units of two things about to be used together. */
export function compareUnits(
  a: string | undefined,
  b: string | undefined,
  names: [string, string] = ['the first', 'the second'],
): UnitComparison {
  const ta = (a ?? '').trim();
  const tb = (b ?? '').trim();

  if (!ta && !tb) return { verdict: 'same', message: 'Neither carries a unit.' };
  if (!ta || !tb) {
    const which = !ta ? names[0] : names[1];
    const other = !ta ? names[1] : names[0];
    const unit = !ta ? tb : ta;
    return {
      verdict: 'unknown',
      message: `${cap(which)} has no unit, while ${other} is in ${unit}. The app cannot tell whether they belong together.`,
    };
  }
  if (ta === tb) return { verdict: 'same', message: `Both are in ${ta}.` };

  const ua = findUnit(ta);
  const ub = findUnit(tb);
  if (!ua || !ub) {
    const unknown = !ua ? ta : tb;
    return {
      verdict: 'unknown',
      message: `The app does not know the unit \u201c${unknown}\u201d, so it cannot say whether ${names[0]} and ${names[1]} are comparable. Check by eye.`,
    };
  }

  if (ua.quantity === ub.quantity) {
    return {
      verdict: 'convertible',
      message: `${cap(names[0])} is in ${ua.id} and ${names[1]} is in ${ub.id}. Both measure ${lower(ua.quantity)}, so they can be put in the same unit.`,
      convert: (value: number) => convert(value, ua.id, ub.id),
    };
  }

  // The one cross-quantity case that is exact.
  const exact = convertAllowingPercentWeightVolume(1, ua.id, ub.id);
  if (exact !== undefined) {
    return {
      verdict: 'convertible',
      message: `${cap(names[0])} is in ${ua.id} and ${names[1]} is in ${ub.id}. These are the same thing written two ways, and the conversion is exact.`,
      convert: (value: number) => convertAllowingPercentWeightVolume(value, ua.id, ub.id),
    };
  }

  return {
    verdict: 'mismatched',
    message: `${cap(names[0])} is in ${ua.id} and ${names[1]} is in ${ub.id}. ${whyNotConvertible(ua.id, ub.id)}`,
  };
}

/**
 * Check a whole set of columns that are about to be treated as one.
 *
 * This is the case that actually bites: five batches of release data, four of
 * them recorded in % and one in mg, averaged into a single mean that means
 * nothing. Returns the units found and what to say about them.
 */
export function compareManyUnits(
  entries: { name: string; unit: string | undefined }[],
): { verdict: UnitVerdict; message: string; units: string[] } {
  const present = entries.filter((e) => (e.unit ?? '').trim());
  const units = [...new Set(present.map((e) => (e.unit as string).trim()))];

  if (entries.length === 0) return { verdict: 'same', message: '', units: [] };
  if (units.length === 0) return { verdict: 'same', message: 'None of these carry a unit.', units: [] };

  if (present.length < entries.length) {
    const missing = entries.filter((e) => !(e.unit ?? '').trim()).map((e) => e.name);
    return {
      verdict: 'unknown',
      message: `${list(missing)} ${missing.length === 1 ? 'has' : 'have'} no unit, while the rest are in ${list(units)}. The app cannot tell whether they belong together.`,
      units,
    };
  }

  if (units.length === 1) return { verdict: 'same', message: `All are in ${units[0]}.`, units };

  const known = units.map((u) => findUnit(u));
  if (known.some((u) => !u)) {
    const unknown = units.filter((u) => !findUnit(u));
    return {
      verdict: 'unknown',
      message: `These are in ${list(units)}. The app does not know ${list(unknown)}, so it cannot say whether they are comparable \u2014 check by eye.`,
      units,
    };
  }

  const quantities = [...new Set(known.map((u) => u!.quantity))];
  if (quantities.length === 1) {
    return {
      verdict: 'convertible',
      message: `These are in ${list(units)}. All measure ${lower(quantities[0])}, so they can be put in one unit before anything is worked out.`,
      units,
    };
  }

  // % w/v mixed with mg/mL is still one thing written two ways.
  if (
    quantities.length === 2 &&
    quantities.includes('percentWeightVolume') &&
    quantities.includes('massConcentration')
  ) {
    return {
      verdict: 'convertible',
      message: `These are in ${list(units)}. A % w/v is a mass in a volume, so these are the same thing written two ways and the conversion is exact.`,
      units,
    };
  }

  const byQuantity = quantities.map(
    (q) => `${lower(q)} (${units.filter((u) => findUnit(u)!.quantity === q).join(', ')})`,
  );
  return {
    verdict: 'mismatched',
    message: `These do not measure the same thing: ${list(byQuantity)}. Averaging or comparing them would give a number that means nothing.`,
    units,
  };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A quantity id, said the way a person would say it. */
function lower(q: string): string {
  const words: Record<string, string> = {
    massConcentration: 'a concentration by mass',
    percentWeightVolume: 'a concentration in % w/v',
    percentWeightWeight: 'a concentration in % w/w',
    percentVolumeVolume: 'a concentration in % v/v',
    molarity: 'a molar concentration',
    molarMass: 'a molar mass',
    shearRate: 'a shear rate',
    stress: 'a stress or modulus',
    amount: 'an amount of substance',
    potential: 'a potential',
    count: 'a plain count',
    percent: 'a percentage',
    flux: 'a permeation flux',
    permeability: 'a permeability',
  };
  return words[q] ?? q;
}

function list(xs: string[]): string {
  if (xs.length === 0) return '';
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
