/**
 * Units: what a number actually means.
 *
 * Every measured number in this notebook carries a unit, and until now that
 * unit was a word typed into a box. A typed word is fine for printing and
 * useless for everything else: the app could not tell you that 0.5 %w/v and
 * 5 mg/mL are the same thing, could not stop you averaging a column of mg
 * with a column of g, and could not convert a reading you took in one unit
 * into the one your table is written in.
 *
 * So units are now things the app knows about. You pick one from a list
 * instead of spelling it, and once picked:
 *
 *   - a reading can be typed in whatever unit the instrument showed and
 *     stored in the unit the field is in;
 *   - two fields can be compared only if they measure the same KIND of thing,
 *     and the app says so plainly when they do not;
 *   - a number printed in a report carries a unit that means something.
 *
 * TYPED UNITS STILL WORK. Anything already written in a field is kept exactly
 * as it was. A unit this file does not recognise is treated as a label - it is
 * printed, it is never converted, and nothing pretends to understand it. An
 * app that quietly reinterpreted "units" as something it guessed at would be
 * far worse than one that admits it does not know.
 *
 * HOW CONVERSION WORKS
 *
 * Each unit says how to get to the base unit of its quantity: multiply by
 * `factor`, then add `offset`. Only temperature needs the offset, and it is
 * the reason conversion is not simply a ratio - 0 °C is not 0 K, and treating
 * it as such turns a gelation temperature into nonsense.
 *
 * WHAT IS NOT HERE, AND WHY
 *
 * Percentages of concentration (%w/v, %w/w, %v/v) are given their own
 * quantities rather than being folded in with mg/mL. They look
 * interchangeable and they are not: %w/v to mg/mL is exact (1 %w/v is
 * 10 mg/mL by definition), but %w/w needs the density of the solution and
 * %v/v needs the density of the solute. The app knows the one it can do and
 * refuses the two it cannot, rather than quietly assuming water.
 *
 * Molarity is also kept apart from mass concentration. Going between them
 * needs the molar mass, which belongs to the substance and not to the field -
 * so the conversion is offered where the substance is known, and not here.
 */

export type Quantity =
  | 'mass'
  | 'volume'
  | 'amount'
  | 'massConcentration'
  | 'molarity'
  | 'percentWeightVolume'
  | 'percentWeightWeight'
  | 'percentVolumeVolume'
  | 'percent'
  | 'time'
  | 'temperature'
  | 'pressure'
  | 'length'
  | 'area'
  | 'angle'
  | 'viscosity'
  | 'shearRate'
  | 'stress'
  | 'force'
  | 'energy'
  | 'molarMass'
  | 'osmolality'
  | 'conductivity'
  | 'potential'
  | 'speed'
  | 'flow'
  | 'flux'
  | 'permeability'
  | 'diffusivity'
  | 'frequency'
  | 'rotation'
  | 'density'
  | 'count';

export interface Unit {
  /** What is typed and stored, e.g. "mg/mL". Also what is printed. */
  id: string;
  /** What the picker shows, e.g. "milligrams per millilitre". */
  name: string;
  quantity: Quantity;
  /** Multiply by this to reach the quantity's base unit. */
  factor: number;
  /** Then add this. Only temperature uses it. */
  offset?: number;
  /** Other spellings that mean the same unit, so typed values still land. */
  also?: string[];
}

/** What each quantity is called on screen, and the order the picker uses. */
export const QUANTITIES: { id: Quantity; name: string }[] = [
  { id: 'mass', name: 'Mass' },
  { id: 'volume', name: 'Volume' },
  { id: 'massConcentration', name: 'Concentration (by mass)' },
  { id: 'percentWeightVolume', name: 'Concentration (% w/v)' },
  { id: 'percentWeightWeight', name: 'Concentration (% w/w)' },
  { id: 'percentVolumeVolume', name: 'Concentration (% v/v)' },
  { id: 'molarity', name: 'Concentration (molar)' },
  { id: 'amount', name: 'Amount of substance' },
  { id: 'molarMass', name: 'Molar mass' },
  { id: 'percent', name: 'Percentage' },
  { id: 'time', name: 'Time' },
  { id: 'temperature', name: 'Temperature' },
  { id: 'viscosity', name: 'Viscosity' },
  { id: 'shearRate', name: 'Shear rate' },
  { id: 'stress', name: 'Shear stress and modulus' },
  { id: 'length', name: 'Length and particle size' },
  { id: 'area', name: 'Area' },
  { id: 'volumeFlowPlaceholder' as Quantity, name: '' },
  { id: 'flow', name: 'Flow rate' },
  { id: 'flux', name: 'Permeation flux' },
  { id: 'permeability', name: 'Permeability coefficient' },
  { id: 'diffusivity', name: 'Diffusion coefficient' },
  { id: 'pressure', name: 'Pressure' },
  { id: 'osmolality', name: 'Osmolality' },
  { id: 'conductivity', name: 'Conductivity' },
  { id: 'potential', name: 'Zeta potential and voltage' },
  { id: 'density', name: 'Density' },
  { id: 'speed', name: 'Speed' },
  { id: 'rotation', name: 'Rotation' },
  { id: 'frequency', name: 'Frequency' },
  { id: 'angle', name: 'Angle' },
  { id: 'force', name: 'Force' },
  { id: 'energy', name: 'Energy' },
  { id: 'count', name: 'Counts and plain numbers' },
].filter((q) => q.name !== '') as { id: Quantity; name: string }[];

/**
 * Every unit the app knows.
 *
 * Chosen for an intranasal in situ gel: the ones a formulation student
 * actually types. Weighing, making up solutions, rheology, particle size,
 * permeation, osmolality and zeta potential all appear, because all of them
 * appear in this thesis.
 */
export const UNITS: Unit[] = [
  // ---- mass, base gram ----
  { id: 'ng', name: 'nanogram', quantity: 'mass', factor: 1e-9 },
  { id: 'µg', name: 'microgram', quantity: 'mass', factor: 1e-6, also: ['ug', 'mcg', 'μg'] },
  { id: 'mg', name: 'milligram', quantity: 'mass', factor: 1e-3 },
  { id: 'g', name: 'gram', quantity: 'mass', factor: 1 },
  { id: 'kg', name: 'kilogram', quantity: 'mass', factor: 1e3 },

  // ---- volume, base millilitre ----
  { id: 'nL', name: 'nanolitre', quantity: 'volume', factor: 1e-6, also: ['nl'] },
  { id: 'µL', name: 'microlitre', quantity: 'volume', factor: 1e-3, also: ['uL', 'ul', 'μL'] },
  { id: 'mL', name: 'millilitre', quantity: 'volume', factor: 1, also: ['ml', 'cm3', 'cc'] },
  { id: 'L', name: 'litre', quantity: 'volume', factor: 1e3, also: ['l'] },

  // ---- amount, base millimole ----
  { id: 'nmol', name: 'nanomole', quantity: 'amount', factor: 1e-6 },
  { id: 'µmol', name: 'micromole', quantity: 'amount', factor: 1e-3, also: ['umol', 'μmol'] },
  { id: 'mmol', name: 'millimole', quantity: 'amount', factor: 1 },
  { id: 'mol', name: 'mole', quantity: 'amount', factor: 1e3 },

  // ---- concentration by mass, base mg/mL ----
  { id: 'ng/mL', name: 'nanograms per millilitre', quantity: 'massConcentration', factor: 1e-6, also: ['ng/ml'] },
  { id: 'µg/mL', name: 'micrograms per millilitre', quantity: 'massConcentration', factor: 1e-3, also: ['ug/mL', 'ug/ml', 'µg/ml', 'μg/mL'] },
  { id: 'mg/mL', name: 'milligrams per millilitre', quantity: 'massConcentration', factor: 1, also: ['mg/ml'] },
  { id: 'g/L', name: 'grams per litre', quantity: 'massConcentration', factor: 1, also: ['g/l'] },
  { id: 'mg/L', name: 'milligrams per litre', quantity: 'massConcentration', factor: 1e-3, also: ['mg/l'] },
  { id: 'µg/g', name: 'micrograms per gram', quantity: 'massConcentration', factor: 1e-3, also: ['ug/g'] },
  { id: 'mg/g', name: 'milligrams per gram', quantity: 'massConcentration', factor: 1 },
  { id: 'g/100 mL', name: 'grams per 100 millilitres', quantity: 'massConcentration', factor: 10 },

  // ---- the three percentages, each its own quantity ----
  { id: '% w/v', name: 'percent weight in volume', quantity: 'percentWeightVolume', factor: 1, also: ['%w/v', 'percent w/v', 'w/v %', '% (w/v)'] },
  { id: '% w/w', name: 'percent weight in weight', quantity: 'percentWeightWeight', factor: 1, also: ['%w/w', 'percent w/w', '% (w/w)'] },
  { id: '% v/v', name: 'percent volume in volume', quantity: 'percentVolumeVolume', factor: 1, also: ['%v/v', 'percent v/v', '% (v/v)'] },

  // ---- molarity, base millimolar ----
  { id: 'nM', name: 'nanomolar', quantity: 'molarity', factor: 1e-6 },
  { id: 'µM', name: 'micromolar', quantity: 'molarity', factor: 1e-3, also: ['uM', 'μM'] },
  { id: 'mM', name: 'millimolar', quantity: 'molarity', factor: 1 },
  { id: 'M', name: 'molar', quantity: 'molarity', factor: 1e3, also: ['mol/L', 'mol/l'] },

  // ---- molar mass ----
  { id: 'g/mol', name: 'grams per mole', quantity: 'molarMass', factor: 1, also: ['Da', 'dalton'] },
  { id: 'kg/mol', name: 'kilograms per mole', quantity: 'molarMass', factor: 1e3, also: ['kDa'] },

  // ---- plain percentage ----
  { id: '%', name: 'percent', quantity: 'percent', factor: 1, also: ['percent', 'pct', 'per cent', 'percentage'] },

  // ---- time, base minute ----
  { id: 'ms', name: 'millisecond', quantity: 'time', factor: 1 / 60000 },
  { id: 's', name: 'second', quantity: 'time', factor: 1 / 60, also: ['sec', 'secs'] },
  { id: 'min', name: 'minute', quantity: 'time', factor: 1, also: ['mins', 'minute', 'minutes'] },
  { id: 'h', name: 'hour', quantity: 'time', factor: 60, also: ['hr', 'hrs', 'hour', 'hours'] },
  { id: 'd', name: 'day', quantity: 'time', factor: 1440, also: ['day', 'days'] },
  { id: 'week', name: 'week', quantity: 'time', factor: 10080, also: ['wk', 'weeks'] },
  { id: 'month', name: 'month (30 days)', quantity: 'time', factor: 43200, also: ['mo', 'months'] },

  // ---- temperature, base degrees Celsius. The one with an offset. ----
  { id: '°C', name: 'degrees Celsius', quantity: 'temperature', factor: 1, offset: 0, also: ['C', 'degC', 'oC', 'celsius', 'deg C', 'deg. C', 'degrees C', 'centigrade'] },
  { id: 'K', name: 'kelvin', quantity: 'temperature', factor: 1, offset: -273.15, also: ['kelvin'] },
  { id: '°F', name: 'degrees Fahrenheit', quantity: 'temperature', factor: 5 / 9, offset: (-32 * 5) / 9, also: ['F', 'degF', 'fahrenheit', 'deg F', 'deg. F', 'degrees F'] },

  // ---- viscosity, base millipascal-second (= centipoise) ----
  { id: 'mPa·s', name: 'millipascal-seconds', quantity: 'viscosity', factor: 1, also: ['mPa.s', 'mPas', 'mPa s'] },
  { id: 'cP', name: 'centipoise', quantity: 'viscosity', factor: 1, also: ['cp', 'centipoise'] },
  { id: 'Pa·s', name: 'pascal-seconds', quantity: 'viscosity', factor: 1e3, also: ['Pa.s', 'Pas', 'Pa s'] },
  { id: 'P', name: 'poise', quantity: 'viscosity', factor: 100, also: ['poise'] },

  // ---- shear rate ----
  { id: '1/s', name: 'reciprocal seconds', quantity: 'shearRate', factor: 1, also: ['s-1', 's^-1', '/s', 'sec-1'] },
  { id: '1/min', name: 'reciprocal minutes', quantity: 'shearRate', factor: 1 / 60, also: ['min-1', '/min'] },

  // ---- stress and modulus, base pascal ----
  { id: 'mPa', name: 'millipascal', quantity: 'stress', factor: 1e-3 },
  { id: 'Pa', name: 'pascal', quantity: 'stress', factor: 1 },
  { id: 'kPa', name: 'kilopascal', quantity: 'stress', factor: 1e3 },
  { id: 'dyn/cm²', name: 'dynes per square centimetre', quantity: 'stress', factor: 0.1, also: ['dyn/cm2'] },
  { id: 'N/m²', name: 'newtons per square metre', quantity: 'stress', factor: 1, also: ['N/m2'] },

  // ---- length, base millimetre ----
  { id: 'nm', name: 'nanometre', quantity: 'length', factor: 1e-6 },
  { id: 'Å', name: 'angstrom', quantity: 'length', factor: 1e-7, also: ['A', 'angstrom'] },
  { id: 'µm', name: 'micrometre', quantity: 'length', factor: 1e-3, also: ['um', 'micron', 'μm'] },
  { id: 'mm', name: 'millimetre', quantity: 'length', factor: 1 },
  { id: 'cm', name: 'centimetre', quantity: 'length', factor: 10 },
  { id: 'm', name: 'metre', quantity: 'length', factor: 1e3 },

  // ---- area, base square centimetre ----
  { id: 'mm²', name: 'square millimetres', quantity: 'area', factor: 0.01, also: ['mm2'] },
  { id: 'cm²', name: 'square centimetres', quantity: 'area', factor: 1, also: ['cm2'] },
  { id: 'm²', name: 'square metres', quantity: 'area', factor: 1e4, also: ['m2'] },

  // ---- flow, base millilitres per minute ----
  { id: 'µL/min', name: 'microlitres per minute', quantity: 'flow', factor: 1e-3, also: ['uL/min'] },
  { id: 'mL/min', name: 'millilitres per minute', quantity: 'flow', factor: 1, also: ['ml/min'] },
  { id: 'mL/h', name: 'millilitres per hour', quantity: 'flow', factor: 1 / 60, also: ['ml/h', 'mL/hr'] },
  { id: 'L/min', name: 'litres per minute', quantity: 'flow', factor: 1e3, also: ['l/min'] },

  // ---- permeation flux, base micrograms per square centimetre per hour ----
  { id: 'ng/cm²/h', name: 'nanograms per square centimetre per hour', quantity: 'flux', factor: 1e-3, also: ['ng/cm2/h'] },
  { id: 'µg/cm²/h', name: 'micrograms per square centimetre per hour', quantity: 'flux', factor: 1, also: ['ug/cm2/h', 'µg/cm2/h', 'ug/cm²/h'] },
  { id: 'mg/cm²/h', name: 'milligrams per square centimetre per hour', quantity: 'flux', factor: 1e3, also: ['mg/cm2/h'] },

  // ---- permeability coefficient, base centimetres per hour ----
  { id: 'cm/s', name: 'centimetres per second', quantity: 'permeability', factor: 3600 },
  { id: 'cm/h', name: 'centimetres per hour', quantity: 'permeability', factor: 1, also: ['cm/hr'] },

  // ---- diffusion coefficient, base square centimetres per second ----
  // Fick's law gives D in cm2/s, and a permeation study that fits one needs
  // somewhere to put it. The SI form is offered too, because instrument
  // software and papers disagree about which to print.
  { id: 'cm\u00b2/s', name: 'square centimetres per second', quantity: 'diffusivity', factor: 1, also: ['cm2/s', 'cm^2/s'] },
  { id: 'cm\u00b2/h', name: 'square centimetres per hour', quantity: 'diffusivity', factor: 1 / 3600, also: ['cm2/h', 'cm2/hr'] },
  { id: 'm\u00b2/s', name: 'square metres per second', quantity: 'diffusivity', factor: 1e4, also: ['m2/s'] },
  { id: 'mm\u00b2/s', name: 'square millimetres per second', quantity: 'diffusivity', factor: 0.01, also: ['mm2/s'] },

  // ---- pressure, base kilopascal ----
  { id: 'kPa (pressure)', name: 'kilopascal', quantity: 'pressure', factor: 1 },
  { id: 'bar', name: 'bar', quantity: 'pressure', factor: 100 },
  { id: 'mbar', name: 'millibar', quantity: 'pressure', factor: 0.1 },
  { id: 'mmHg', name: 'millimetres of mercury', quantity: 'pressure', factor: 0.133322, also: ['torr', 'Torr'] },
  { id: 'psi', name: 'pounds per square inch', quantity: 'pressure', factor: 6.89476 },

  // ---- osmolality ----
  { id: 'mOsm/kg', name: 'milliosmoles per kilogram', quantity: 'osmolality', factor: 1, also: ['mOsmol/kg', 'mosm/kg'] },
  { id: 'Osm/kg', name: 'osmoles per kilogram', quantity: 'osmolality', factor: 1e3 },

  // ---- conductivity ----
  { id: 'µS/cm', name: 'microsiemens per centimetre', quantity: 'conductivity', factor: 1e-3, also: ['uS/cm'] },
  { id: 'mS/cm', name: 'millisiemens per centimetre', quantity: 'conductivity', factor: 1 },

  // ---- potential ----
  { id: 'mV', name: 'millivolt', quantity: 'potential', factor: 1 },
  { id: 'V', name: 'volt', quantity: 'potential', factor: 1e3 },

  // ---- density ----
  { id: 'g/cm³', name: 'grams per cubic centimetre', quantity: 'density', factor: 1, also: ['g/cm3', 'g/mL (density)'] },
  { id: 'kg/m³', name: 'kilograms per cubic metre', quantity: 'density', factor: 1e-3, also: ['kg/m3'] },

  // ---- speed ----
  { id: 'mm/s', name: 'millimetres per second', quantity: 'speed', factor: 1 },
  { id: 'm/s', name: 'metres per second', quantity: 'speed', factor: 1e3 },

  // ---- rotation and frequency ----
  { id: 'rpm', name: 'revolutions per minute', quantity: 'rotation', factor: 1, also: ['RPM'] },
  { id: 'Hz', name: 'hertz', quantity: 'frequency', factor: 1, also: ['hz'] },
  { id: 'rad/s', name: 'radians per second', quantity: 'frequency', factor: 1 / (2 * Math.PI) },

  // ---- angle ----
  { id: '°', name: 'degrees', quantity: 'angle', factor: 1, also: ['deg', 'degree', 'degrees'] },
  { id: 'rad', name: 'radians', quantity: 'angle', factor: 180 / Math.PI },

  // ---- force and energy ----
  { id: 'mN', name: 'millinewton', quantity: 'force', factor: 1 },
  { id: 'N', name: 'newton', quantity: 'force', factor: 1e3 },
  { id: 'g (force)', name: 'gram-force', quantity: 'force', factor: 9.80665 },
  { id: 'mJ', name: 'millijoule', quantity: 'energy', factor: 1 },
  { id: 'J', name: 'joule', quantity: 'energy', factor: 1e3 },
  { id: 'J/g', name: 'joules per gram', quantity: 'energy', factor: 1e3, also: ['J/G'] },

  // ---- plain numbers ----
  { id: 'count', name: 'a plain count', quantity: 'count', factor: 1 },
  { id: 'CFU/mL', name: 'colony-forming units per millilitre', quantity: 'count', factor: 1, also: ['cfu/mL', 'cfu/ml'] },
  { id: 'AU', name: 'absorbance units', quantity: 'count', factor: 1, also: ['a.u.', 'au'] },
  { id: 'pH', name: 'pH units', quantity: 'count', factor: 1, also: ['ph'] },
];

/**
 * Every spelling that lands on a unit.
 *
 * TWO maps, and the reason is nm.
 *
 * Unit symbols are case-sensitive, and in this field the pairs that differ
 * only by case are the ones most worth telling apart: nm is a nanometre and
 * nM is nanomolar; mm is a millimetre and mM is millimolar; m is a metre and
 * M is molar. Matching without regard to case turns a particle size into a
 * concentration, which is exactly the kind of silent wrong answer this file
 * exists to prevent.
 *
 * So an exact match is tried first. Only if that fails is case ignored, and
 * then only for a spelling that is NOT ambiguous - "MG" becomes mg because
 * nothing else is spelled that way, while "NM" is refused because it could
 * honestly be either.
 */
const EXACT = (() => {
  const m = new Map<string, Unit>();
  for (const u of UNITS) {
    m.set(u.id, u);
    for (const a of u.also ?? []) if (!m.has(a)) m.set(a, u);
  }
  return m;
})();

/** Lower-cased spellings, minus the ones that would then mean two things. */
const LOOSE = (() => {
  const counts = new Map<string, Set<string>>();
  for (const [spelling, u] of EXACT) {
    const k = spelling.toLowerCase();
    if (!counts.has(k)) counts.set(k, new Set());
    counts.get(k)!.add(u.id);
  }
  const m = new Map<string, Unit>();
  for (const [spelling, u] of EXACT) {
    const k = spelling.toLowerCase();
    if (counts.get(k)!.size === 1) m.set(k, u);
  }
  return m;
})();

/**
 * Whether a piece of text is a unit the app could read if only the case were
 * right - "NM", which is honestly either a nanometre or nanomolar.
 *
 * Used to tell the student that, rather than leaving them with a unit that
 * silently will not convert and no idea why.
 */
export function ambiguousSpelling(text: string | undefined | null): boolean {
  if (!text) return false;
  if (findUnit(text)) return false;
  const k = String(text).trim().toLowerCase();
  if (!k) return false;
  return [...EXACT.keys()].some((s) => s.toLowerCase() === k);
}

/** The units a wrongly-cased spelling could have meant, for the message. */
export function couldHaveMeant(text: string): Unit[] {
  const k = String(text).trim().toLowerCase();
  const out: Unit[] = [];
  for (const [spelling, u] of EXACT) {
    if (spelling.toLowerCase() === k && !out.includes(u)) out.push(u);
  }
  return out;
}

/**
 * The unit a piece of text means, or undefined if the app does not know it.
 *
 * Undefined is a real answer and is handled everywhere: a unit that is not
 * recognised is still printed beside its number, it is simply never converted.
 */
export function findUnit(text: string | undefined | null): Unit | undefined {
  if (!text) return undefined;
  const t = String(text).trim();
  if (!t) return undefined;
  return EXACT.get(t) ?? LOOSE.get(t.toLowerCase());
}

/** The units of one quantity, in the order they should be offered. */
export function unitsFor(q: Quantity): Unit[] {
  return UNITS.filter((u) => u.quantity === q);
}

/** Whether two units measure the same kind of thing, so a number can move. */
export function sameQuantity(a: string | undefined, b: string | undefined): boolean {
  const ua = findUnit(a);
  const ub = findUnit(b);
  if (!ua || !ub) return false;
  return ua.quantity === ub.quantity;
}

/**
 * Move a value from one unit to another.
 *
 * Returns undefined rather than a wrong number when the two units measure
 * different things, or when either is a unit the app does not know. Every
 * caller has to deal with undefined, which is the point: there is no value
 * that can stand for "this conversion is meaningless".
 */
export function convert(value: number, from: string | undefined, to: string | undefined): number | undefined {
  if (!Number.isFinite(value)) return undefined;
  const a = findUnit(from);
  const b = findUnit(to);
  if (!a || !b || a.quantity !== b.quantity) return undefined;
  if (a.id === b.id) return value;
  const base = value * a.factor + (a.offset ?? 0);
  return (base - (b.offset ?? 0)) / b.factor;
}

/**
 * The conversions that need something the field does not know.
 *
 * % w/v to mg/mL is exact and is offered. % w/w and % v/v are not, because
 * they need a density; molar and mass concentration need a molar mass. These
 * are named so the app can say WHY it will not convert, instead of leaving
 * the student wondering whether it is broken.
 */
export function whyNotConvertible(from: string | undefined, to: string | undefined): string | undefined {
  const a = findUnit(from);
  const b = findUnit(to);
  if (!a || !b) {
    const unknown = !a ? from : to;
    return `The app does not know the unit \u201c${unknown}\u201d, so it will print it but never convert it.`;
  }
  if (a.quantity === b.quantity) return undefined;
  const pair = [a.quantity, b.quantity].sort().join('|');
  if (pair === 'massConcentration|percentWeightVolume') {
    return 'A % w/v is a mass in a volume, so this one is exact: 1 % w/v is 10 mg/mL.';
  }
  if (pair === 'massConcentration|percentWeightWeight' || pair === 'percentWeightWeight|percentWeightVolume') {
    return 'Going between % w/w and a concentration needs the density of the solution, which belongs to the formulation rather than to this field.';
  }
  if (pair === 'percentVolumeVolume|percentWeightVolume' || pair === 'massConcentration|percentVolumeVolume') {
    return 'Going between % v/v and a concentration needs the density of the substance, which belongs to the material rather than to this field.';
  }
  if (pair === 'massConcentration|molarity' || pair === 'molarity|percentWeightVolume') {
    return 'Going between a molar and a mass concentration needs the molar mass of the substance \u2014 record it on the material and the app can do it there.';
  }
  return `${a.name} and ${b.name} measure different things, so one cannot be turned into the other.`;
}

/**
 * The one cross-quantity conversion that is exact: % w/v to mg/mL.
 *
 * By definition a 1 % w/v solution is 1 g in 100 mL, which is 10 mg/mL. No
 * density and no molar mass are involved, so it is safe where the others are
 * not.
 */
export function convertAllowingPercentWeightVolume(
  value: number,
  from: string | undefined,
  to: string | undefined,
): number | undefined {
  const direct = convert(value, from, to);
  if (direct !== undefined) return direct;
  const a = findUnit(from);
  const b = findUnit(to);
  if (!a || !b) return undefined;
  if (a.quantity === 'percentWeightVolume' && b.quantity === 'massConcentration') {
    return convert(value * 10, 'mg/mL', b.id);
  }
  if (a.quantity === 'massConcentration' && b.quantity === 'percentWeightVolume') {
    const mgPerMl = convert(value, a.id, 'mg/mL');
    return mgPerMl === undefined ? undefined : mgPerMl / 10;
  }
  return undefined;
}

/** A number with its unit, written the way it should be read. */
export function withUnit(value: number | string, unit: string | undefined): string {
  if (!unit) return String(value);
  // A degree sign and a percent sign sit against the number; words do not.
  const tight = unit.startsWith('°') || unit === '%' || unit === 'pH';
  return tight ? `${value}${unit === 'pH' ? ' ' : ''}${unit}` : `${value} ${unit}`;
}

/** Everything the picker needs, grouped the way it is shown. */
export function unitGroups(): { quantity: Quantity; name: string; units: Unit[] }[] {
  return QUANTITIES.map((q) => ({ quantity: q.id, name: q.name, units: unitsFor(q.id) })).filter(
    (g) => g.units.length > 0,
  );
}
