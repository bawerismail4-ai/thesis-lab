// The sums an intranasal in situ gel needs that a general calculator does
// not cover: tonicity, the dose a spray actually delivers, entrapment in
// nanoparticles, mucoadhesion, reading a release study back from absorbance,
// and the diffusion cell.

export const G = 9.80665; // m/s², for turning a weight in grams into a force

// ---------------- tonicity ----------------

/** Freezing point of blood and tears, the target for an isotonic solution. */
export const ISOTONIC_DEPRESSION = 0.52; // °C
/** Freezing point depression of a 1 % w/v sodium chloride solution. */
export const NACL_1_PERCENT_DEPRESSION = 0.58; // °C
/** Sodium chloride that makes a solution isotonic. */
export const ISOTONIC_NACL = 0.9; // % w/v

export interface TonicityIngredient {
  name: string;
  /** Amount in the batch, % w/v. */
  percent: number;
  /** Sodium chloride equivalent (g of NaCl with the same effect as 1 g of this). */
  eValue: number;
}

export interface TonicityResult {
  /** Total sodium chloride the dissolved substances already stand in for, in g. */
  equivalentNacl: number;
  /** Sodium chloride a solution of this volume would need if it held nothing else, in g. */
  neededNacl: number;
  /** What must still be added, in g. Negative means the solution is already hypertonic. */
  addNacl: number;
  /** The same as a percentage of the batch. */
  addPercent: number;
  /** Tonicity as a fraction of isotonic: 1.00 is isotonic. */
  tonicity: number;
  volume: number;
  note: string;
}

/** The sodium chloride equivalent method, as a pharmacopoeia sets it out. */
export function tonicityByEValue(ingredients: TonicityIngredient[], volumeMl: number): TonicityResult | null {
  if (!(volumeMl > 0)) return null;
  const equivalentNacl = ingredients.reduce((s, i) => s + ((i.percent * volumeMl) / 100) * i.eValue, 0);
  const neededNacl = (ISOTONIC_NACL * volumeMl) / 100;
  const addNacl = neededNacl - equivalentNacl;
  const tonicity = neededNacl > 0 ? equivalentNacl / neededNacl : NaN;
  return {
    equivalentNacl,
    neededNacl,
    addNacl,
    addPercent: (addNacl / volumeMl) * 100,
    tonicity,
    volume: volumeMl,
    note:
      addNacl > 0.0005
        ? `Hypotonic as it stands. Add ${addNacl.toPrecision(4)} g of sodium chloride to ${volumeMl} mL (${((addNacl / volumeMl) * 100).toPrecision(3)} % w/v) to bring it to isotonic.`
        : addNacl < -0.0005
          ? `Already hypertonic by the equivalent of ${Math.abs(addNacl).toPrecision(4)} g of sodium chloride. Nasal mucosa tolerates roughly 0.8 to 1.5 times isotonic; this is ${tonicity.toPrecision(3)} times.`
          : 'Isotonic as it stands — no sodium chloride needs to be added.',
  };
}

/**
 * The freezing-point method: the adjusting substance is worked out from how
 * far the solution already depresses the freezing point.
 */
export function tonicityByFreezingPoint(
  depressions: number[],
  volumeMl: number,
  adjusting1PercentDepression = NACL_1_PERCENT_DEPRESSION,
): { percent: number; grams: number; alreadyDepressed: number; note: string } | null {
  if (!(volumeMl > 0) || !(adjusting1PercentDepression > 0)) return null;
  const alreadyDepressed = depressions.reduce((s, d) => s + d, 0);
  const percent = (ISOTONIC_DEPRESSION - alreadyDepressed) / adjusting1PercentDepression;
  const grams = (percent * volumeMl) / 100;
  return {
    percent,
    grams,
    alreadyDepressed,
    note:
      percent > 0
        ? `The solution already depresses the freezing point by ${alreadyDepressed.toPrecision(3)} °C. Add ${percent.toPrecision(4)} % w/v (${grams.toPrecision(4)} g in ${volumeMl} mL) of the adjusting substance to reach 0.52 °C.`
        : `The solution already depresses the freezing point by ${alreadyDepressed.toPrecision(3)} °C, past the 0.52 °C of blood — it is hypertonic and nothing should be added.`,
  };
}

/** The sodium chloride equivalent from the freezing point of a 1 % solution. */
export function eValueFromFreezingPoint(depression1Percent: number): number {
  return depression1Percent / NACL_1_PERCENT_DEPRESSION;
}

/** The sodium chloride equivalent from molecular weight and the Liso value. */
export function eValueFromLiso(molecularWeight: number, liso: number): number {
  return molecularWeight > 0 ? (17 * liso) / molecularWeight : NaN;
}

/** Liso values for the usual kinds of substance (Martin's table). */
export const LISO_VALUES: { kind: string; liso: number; example: string }[] = [
  { kind: 'Non-electrolyte', liso: 1.9, example: 'sucrose, glycerin, urea' },
  { kind: 'Weak electrolyte', liso: 2.0, example: 'boric acid, many unionised drugs' },
  { kind: 'Di-divalent electrolyte', liso: 2.0, example: 'magnesium sulfate, zinc sulfate' },
  { kind: 'Uni-univalent electrolyte', liso: 3.4, example: 'sodium chloride, ephedrine hydrochloride' },
  { kind: 'Uni-divalent electrolyte', liso: 4.3, example: 'sodium sulfate, atropine sulfate' },
  { kind: 'Di-univalent electrolyte', liso: 4.8, example: 'calcium chloride, zinc chloride' },
  { kind: 'Uni-trivalent electrolyte', liso: 5.2, example: 'sodium citrate' },
  { kind: 'Tri-univalent electrolyte', liso: 6.0, example: 'aluminium chloride' },
  { kind: 'Tetraborate electrolyte', liso: 7.6, example: 'sodium borate' },
];

/**
 * A few sodium chloride equivalents that appear in almost every table.
 * Check any value against your own reference before quoting it: published
 * tables differ slightly, and E depends on the concentration.
 */
export const COMMON_E_VALUES: { name: string; eValue: number }[] = [
  { name: 'Sodium chloride', eValue: 1.0 },
  { name: 'Potassium chloride', eValue: 0.76 },
  { name: 'Boric acid', eValue: 0.5 },
  { name: 'Glycerin', eValue: 0.34 },
  { name: 'Dextrose (anhydrous)', eValue: 0.18 },
  { name: 'Mannitol', eValue: 0.17 },
  { name: 'Benzalkonium chloride', eValue: 0.16 },
];

export interface OsmolarityPart {
  name: string;
  /** Concentration in g/L (the same number as mg/mL). */
  gramsPerLitre: number;
  molecularWeight: number;
  /** Particles each molecule breaks into (1 for glucose, 2 for NaCl). */
  particles: number;
}

/** Theoretical osmolarity of a mixture, in mOsm/L. */
export function osmolarity(parts: OsmolarityPart[]): { total: number; each: { name: string; mOsm: number }[]; note: string } {
  const each = parts.map((p) => ({
    name: p.name,
    mOsm: p.molecularWeight > 0 ? (p.gramsPerLitre / p.molecularWeight) * p.particles * 1000 : NaN,
  }));
  const total = each.reduce((s, e) => s + (Number.isFinite(e.mOsm) ? e.mOsm : 0), 0);
  return {
    total,
    each,
    note:
      total >= 270 && total <= 330
        ? `${total.toFixed(1)} mOsm/L — isotonic (blood is about 290 mOsm/L).`
        : total < 270
          ? `${total.toFixed(1)} mOsm/L — hypotonic against blood (about 290 mOsm/L). Nasal mucosa generally tolerates 250 to 450 mOsm/L.`
          : `${total.toFixed(1)} mOsm/L — hypertonic against blood (about 290 mOsm/L). Above roughly 450 mOsm/L, nasal irritation and reduced ciliary beating are reported.`,
  };
}

// ---------------- spray dosing ----------------

export interface SprayDose {
  /** Drug delivered by one actuation, in mg. */
  perActuation: number;
  /** Actuations needed for the dose wanted. */
  actuationsNeeded: number | null;
  /** Actuations the fill volume holds, after priming. */
  actuationsPerBottle: number;
  /** Doses the bottle holds. */
  dosesPerBottle: number | null;
  /** What the concentration would have to be for a whole number of sprays. */
  concentrationForWholeSprays: number | null;
  note: string;
}

/**
 * What a metered nasal spray actually delivers. Nasal actuators are usually
 * 50, 100 or 140 µL, and a nostril holds about 150 µL comfortably.
 */
export function sprayDose(args: {
  concentrationMgPerMl: number;
  volumePerActuationUl: number;
  wantedDoseMg?: number;
  fillVolumeMl?: number;
  primingActuations?: number;
  nostrils?: number;
}): SprayDose | null {
  const { concentrationMgPerMl, volumePerActuationUl } = args;
  if (!(concentrationMgPerMl > 0) || !(volumePerActuationUl > 0)) return null;
  const perActuation = (concentrationMgPerMl * volumePerActuationUl) / 1000;
  const wanted = args.wantedDoseMg;
  const actuationsNeeded = wanted && wanted > 0 ? wanted / perActuation : null;
  const fill = args.fillVolumeMl ?? 0;
  const priming = args.primingActuations ?? 0;
  const actuationsPerBottle = Math.max(0, (fill * 1000) / volumePerActuationUl - priming);
  const nostrils = args.nostrils ?? 2;
  const dosesPerBottle =
    actuationsNeeded && actuationsNeeded > 0 ? Math.floor(actuationsPerBottle / Math.ceil(actuationsNeeded)) : null;
  const concentrationForWholeSprays =
    wanted && wanted > 0 ? (wanted / (Math.max(1, Math.round(actuationsNeeded ?? 1)) * volumePerActuationUl)) * 1000 : null;
  const perNostril = volumePerActuationUl * (actuationsNeeded ? Math.ceil(actuationsNeeded) / nostrils : 0);
  return {
    perActuation,
    actuationsNeeded,
    actuationsPerBottle,
    dosesPerBottle,
    concentrationForWholeSprays,
    note:
      `One actuation of ${volumePerActuationUl} µL delivers ${perActuation.toPrecision(4)} mg.` +
      (actuationsNeeded
        ? ` A ${wanted} mg dose needs ${actuationsNeeded.toPrecision(3)} actuations — in practice ${Math.ceil(actuationsNeeded)}, which is ${(Math.ceil(actuationsNeeded) * perActuation).toPrecision(4)} mg.` +
          (perNostril > 150
            ? ` That is ${perNostril.toPrecision(3)} µL per nostril, above the roughly 150 µL a nostril holds; raise the concentration instead.`
            : ` That is ${perNostril.toPrecision(3)} µL per nostril, within what a nostril holds.`)
        : ''),
  };
}

// ---------------- nanoparticles ----------------

export interface Entrapment {
  entrapmentEfficiency: number;
  drugLoading: number | null;
  yieldPercent: number | null;
  entrappedDrug: number;
  note: string;
}

/**
 * Entrapment efficiency and drug loading, from the free drug found in the
 * supernatant (the indirect method) or the drug recovered from the pellet.
 */
export function entrapment(args: {
  totalDrug: number;
  freeDrug?: number;
  measuredEntrappedDrug?: number;
  carrierMass?: number;
  recoveredParticleMass?: number;
  theoreticalParticleMass?: number;
}): Entrapment | null {
  const { totalDrug } = args;
  if (!(totalDrug > 0)) return null;
  const entrapped =
    args.measuredEntrappedDrug !== undefined && args.measuredEntrappedDrug >= 0
      ? args.measuredEntrappedDrug
      : args.freeDrug !== undefined
        ? totalDrug - args.freeDrug
        : NaN;
  if (!Number.isFinite(entrapped)) return null;
  const ee = (entrapped / totalDrug) * 100;
  const particleMass =
    args.recoveredParticleMass ?? (args.carrierMass !== undefined ? args.carrierMass + entrapped : undefined);
  const dl = particleMass && particleMass > 0 ? (entrapped / particleMass) * 100 : null;
  const yieldPercent =
    args.recoveredParticleMass && args.theoreticalParticleMass && args.theoreticalParticleMass > 0
      ? (args.recoveredParticleMass / args.theoreticalParticleMass) * 100
      : null;
  return {
    entrapmentEfficiency: ee,
    drugLoading: dl,
    yieldPercent,
    entrappedDrug: entrapped,
    note:
      `${entrapped.toPrecision(4)} of ${totalDrug.toPrecision(4)} is entrapped: EE = ${ee.toFixed(2)} %.` +
      (dl === null ? '' : ` Drug loading = ${dl.toFixed(2)} % of the particle mass.`) +
      (ee > 100 ? ' Above 100 % means the free drug was under-measured — check the separation step.' : ''),
  };
}

// ---------------- mucoadhesion ----------------

export interface Mucoadhesion {
  forceN: number;
  stressPa: number;
  stressNPerCm2: number;
  workMilliJoule: number | null;
  workPerArea: number | null;
  note: string;
}

/**
 * Turns the weight read off a modified balance into a detachment force, the
 * stress it works out to, and the work of adhesion when the travel is known.
 */
export function mucoadhesion(args: {
  weightGrams: number;
  contactAreaCm2: number;
  travelMm?: number;
}): Mucoadhesion | null {
  const { weightGrams, contactAreaCm2 } = args;
  if (!(weightGrams >= 0) || !(contactAreaCm2 > 0)) return null;
  const forceN = (weightGrams / 1000) * G;
  const areaM2 = contactAreaCm2 / 10_000;
  const stressPa = forceN / areaM2;
  // the force rises to the peak and falls away, so the area under the curve is
  // about half the rectangle — the usual assumption when only the peak is known
  const workMilliJoule = args.travelMm && args.travelMm > 0 ? (forceN * (args.travelMm / 1000) * 1000) / 2 : null;
  return {
    forceN,
    stressPa,
    stressNPerCm2: forceN / contactAreaCm2,
    workMilliJoule,
    workPerArea: workMilliJoule === null ? null : workMilliJoule / contactAreaCm2,
    note:
      `A detachment weight of ${weightGrams} g is a force of ${forceN.toPrecision(4)} N, which over ${contactAreaCm2} cm² is ${(stressPa / 1000).toPrecision(4)} kPa.` +
      (workMilliJoule === null
        ? ' Give the travel to the point of detachment to get the work of adhesion too.'
        : ` Work of adhesion about ${workMilliJoule.toPrecision(4)} mJ (${(workMilliJoule / contactAreaCm2).toPrecision(4)} mJ/cm²), taking the force–distance curve as roughly triangular.`),
  };
}

// ---------------- release studies ----------------

export interface ReleasePoint {
  time: number;
  /** What the spectrophotometer read. */
  absorbance: number;
  /** How much the sample was diluted before reading (1 = not diluted). */
  dilution?: number;
}

export interface ReleaseRow {
  time: number;
  concentration: number;
  amountInVessel: number;
  cumulativeAmount: number;
  cumulativePercent: number;
}

/**
 * Turns absorbance readings into cumulative release, putting back the drug
 * carried away in every sample taken — the correction a release study needs
 * when the medium is replaced each time.
 */
export function cumulativeRelease(args: {
  points: ReleasePoint[];
  slope: number;
  intercept?: number;
  vesselVolumeMl: number;
  sampleVolumeMl: number;
  doseMg: number;
  /** The concentration unit the calibration gives, per mL. Default µg/mL. */
  perMlToMg?: number;
}): { rows: ReleaseRow[]; note: string } | null {
  const { points, slope, vesselVolumeMl, sampleVolumeMl, doseMg } = args;
  if (!points.length || !(slope !== 0) || !(vesselVolumeMl > 0) || !(doseMg > 0)) return null;
  const intercept = args.intercept ?? 0;
  const toMg = args.perMlToMg ?? 0.001; // µg -> mg
  const rows: ReleaseRow[] = [];
  let carriedAway = 0;
  for (const p of [...points].sort((a, b) => a.time - b.time)) {
    const concentration = ((p.absorbance - intercept) / slope) * (p.dilution ?? 1);
    const amountInVessel = concentration * vesselVolumeMl * toMg;
    const cumulativeAmount = amountInVessel + carriedAway;
    rows.push({
      time: p.time,
      concentration,
      amountInVessel,
      cumulativeAmount,
      cumulativePercent: (cumulativeAmount / doseMg) * 100,
    });
    carriedAway += concentration * sampleVolumeMl * toMg;
  }
  const last = rows[rows.length - 1];
  return {
    rows,
    note:
      `${rows.length} points. Each reading is corrected for the drug already taken away in earlier samples` +
      ` (${sampleVolumeMl} mL out of ${vesselVolumeMl} mL each time).` +
      ` Final cumulative release ${last.cumulativePercent.toFixed(2)} % of the ${doseMg} mg dose.` +
      (last.cumulativePercent > 105 ? ' Above 105 % — check the calibration slope and the dilution factors.' : ''),
  };
}

// ---------------- diffusion cell ----------------

/** The open area of a Franz cell from the bore diameter, in cm². */
export function cellArea(diameterCm: number): number {
  return diameterCm > 0 ? (Math.PI * diameterCm * diameterCm) / 4 : NaN;
}

export interface Permeation {
  flux: number;
  permeability: number | null;
  lagTime: number | null;
  diffusionCoefficient: number | null;
  r2: number;
  enhancementRatio: number | null;
  note: string;
}

/**
 * Steady-state flux, permeability and lag time from the straight part of a
 * cumulative-amount-against-time plot.
 */
export function permeation(args: {
  times: number[];
  cumulativeAmount: number[];
  areaCm2: number;
  donorConcentration?: number;
  membraneThicknessCm?: number;
  controlFlux?: number;
  /** Use only the points from this time onward, where the plot is straight. */
  fromTime?: number;
}): Permeation | null {
  const { times, cumulativeAmount, areaCm2 } = args;
  if (!(areaCm2 > 0)) return null;
  const from = args.fromTime ?? -Infinity;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < Math.min(times.length, cumulativeAmount.length); i++) {
    if (times[i] >= from && Number.isFinite(times[i]) && Number.isFinite(cumulativeAmount[i])) {
      xs.push(times[i]);
      ys.push(cumulativeAmount[i] / areaCm2); // amount per unit area
    }
  }
  if (xs.length < 2) return null;
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy > 0 ? (sxy * sxy) / (sxx * syy) : 1;
  const lagTime = slope !== 0 ? -intercept / slope : null;
  const permeability = args.donorConcentration && args.donorConcentration > 0 ? slope / args.donorConcentration : null;
  const h = args.membraneThicknessCm;
  const diffusionCoefficient = h && h > 0 && lagTime && lagTime > 0 ? (h * h) / (6 * lagTime) : null;
  return {
    flux: slope,
    permeability,
    lagTime,
    diffusionCoefficient,
    r2,
    enhancementRatio: args.controlFlux && args.controlFlux > 0 ? slope / args.controlFlux : null,
    note:
      `Steady-state flux ${slope.toPrecision(4)} per cm² per unit time (R² = ${r2.toPrecision(4)}, ${n} points).` +
      (lagTime === null ? '' : ` Lag time ${lagTime.toPrecision(4)}.`) +
      (permeability === null ? '' : ` Permeability coefficient ${permeability.toPrecision(4)} (same length and time units).`) +
      (r2 < 0.98 ? ' R² below 0.98 — the points chosen may not be on the straight part of the plot yet.' : ''),
  };
}

// ---------------- serial dilution ----------------

export interface DilutionStep {
  step: number;
  fromConcentration: number;
  toConcentration: number;
  takeMl: number;
  diluentMl: number;
  finalVolumeMl: number;
}

/**
 * A plan for making a set of standards from one stock, each by diluting the
 * one before, so the volumes stay easy to pipette.
 */
export function serialDilution(args: {
  stock: number;
  targets: number[];
  volumeMl: number;
  fromStockEachTime?: boolean;
}): { steps: DilutionStep[]; note: string } | null {
  const { stock, volumeMl } = args;
  if (!(stock > 0) || !(volumeMl > 0)) return null;
  const targets = args.targets.filter((t) => t > 0).sort((a, b) => b - a);
  if (!targets.length) return null;
  const steps: DilutionStep[] = [];
  let source = stock;
  targets.forEach((t, i) => {
    const from = args.fromStockEachTime ? stock : source;
    if (t >= from) return;
    const take = (t * volumeMl) / from;
    steps.push({
      step: i + 1,
      fromConcentration: from,
      toConcentration: t,
      takeMl: take,
      diluentMl: volumeMl - take,
      finalVolumeMl: volumeMl,
    });
    source = t;
  });
  const tiny = steps.filter((s) => s.takeMl < 0.05);
  return {
    steps,
    note:
      steps.length === 0
        ? 'Every target is at or above the stock concentration — nothing can be made by dilution.'
        : `${steps.length} steps, each made up to ${volumeMl} mL.` +
          (args.fromStockEachTime ? ' Each standard is made straight from the stock.' : ' Each standard is made from the one above it, so an error carries down the series.') +
          (tiny.length ? ` ${tiny.length} step(s) need under 50 µL — make an intermediate stock instead, or use a larger final volume.` : ''),
  };
}

// ---------------- unit conversions ----------------

export const CONVERSIONS: { group: string; from: string; to: string; factor: number }[] = [
  { group: 'Concentration', from: '% w/v', to: 'mg/mL', factor: 10 },
  { group: 'Concentration', from: 'mg/mL', to: 'µg/mL', factor: 1000 },
  { group: 'Concentration', from: 'ppm', to: 'µg/mL', factor: 1 },
  { group: 'Viscosity', from: 'cP (centipoise)', to: 'mPa·s', factor: 1 },
  { group: 'Viscosity', from: 'Pa·s', to: 'cP (centipoise)', factor: 1000 },
  { group: 'Viscosity', from: 'P (poise)', to: 'Pa·s', factor: 0.1 },
  { group: 'Force', from: 'g (weight)', to: 'N', factor: G / 1000 },
  { group: 'Force', from: 'N', to: 'dyne', factor: 100_000 },
  { group: 'Pressure', from: 'mmHg', to: 'Pa', factor: 133.322387415 },
  { group: 'Pressure', from: 'kPa', to: 'Pa', factor: 1000 },
  { group: 'Volume', from: 'µL', to: 'mL', factor: 0.001 },
  { group: 'Energy', from: 'mJ', to: 'erg', factor: 10_000 },
  { group: 'Energy', from: 'kJ/mol', to: 'kcal/mol', factor: 1 / 4.184 },
  { group: 'Surface tension', from: 'mN/m', to: 'dyne/cm', factor: 1 },
];

/** µg/mL to µmol/L, which needs the molecular weight. */
export function microgramsPerMlToMicromolar(ugPerMl: number, molecularWeight: number): number {
  return molecularWeight > 0 ? (ugPerMl * 1000) / molecularWeight : NaN;
}

/** µmol/L back to µg/mL. */
export function micromolarToMicrogramsPerMl(micromolar: number, molecularWeight: number): number {
  return (micromolar * molecularWeight) / 1000;
}

// ---------------- shot weight ----------------

export interface ShotWeight {
  /** How many actuations were weighed. */
  n: number;
  /** Mean delivered mass, mg. */
  mean: number;
  /** Sample standard deviation (n \u2212 1), mg. */
  sd: number;
  /** Relative standard deviation, %. */
  rsd: number;
  /** Smallest and largest, mg. */
  min: number;
  max: number;
  /** Each shot as a percentage of the mean. */
  percentOfMean: number[];
  /** Delivered volume from the mass, \u00b5L, when a density is given. */
  volumeUl: number | null;
  /** Drug delivered per actuation, mg, when a concentration is given. */
  drugPerActuationMg: number | null;
  /** True when every shot is inside the band and the RSD is inside its limit. */
  uniform: boolean;
  /** The band used, as a percentage either side of the mean. */
  bandPercent: number;
  rsdLimit: number;
  note: string;
}

/**
 * Shot weight uniformity: the gravimetric check that a nasal pump really
 * delivers the same amount every time.
 *
 * Each actuation is fired into a tared weighing boat and weighed. The usual
 * acceptance, taken from the pharmacopoeial tests for delivered dose
 * uniformity of nasal sprays, is that every shot sits within \u00b115 % of the
 * mean and that the relative standard deviation is small; both limits are
 * arguments here, because a laboratory may set its own.
 *
 * `densityMgPerUl` turns a mass into a volume (water is 1.00 mg/\u00b5L; a gellan
 * solution is near enough 1.00\u20131.02). `concentrationMgPerMl` turns it into the
 * drug actually delivered.
 */
export function shotWeight(args: {
  weightsMg: number[];
  densityMgPerUl?: number;
  concentrationMgPerMl?: number;
  bandPercent?: number;
  rsdLimit?: number;
}): ShotWeight | null {
  const w = args.weightsMg.filter((x) => Number.isFinite(x) && x > 0);
  if (w.length < 2) return null;
  const n = w.length;
  const mean = w.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(w.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const rsd = (sd / mean) * 100;
  const band = args.bandPercent ?? 15;
  const rsdLimit = args.rsdLimit ?? 6;
  const percentOfMean = w.map((x) => (x / mean) * 100);
  const outside = percentOfMean.filter((p) => Math.abs(p - 100) > band).length;
  const volumeUl = args.densityMgPerUl && args.densityMgPerUl > 0 ? mean / args.densityMgPerUl : null;
  const drugPerActuationMg =
    volumeUl !== null && args.concentrationMgPerMl && args.concentrationMgPerMl > 0
      ? (args.concentrationMgPerMl * volumeUl) / 1000
      : null;
  const uniform = outside === 0 && rsd <= rsdLimit;
  return {
    n,
    mean,
    sd,
    rsd,
    min: Math.min(...w),
    max: Math.max(...w),
    percentOfMean,
    volumeUl,
    drugPerActuationMg,
    uniform,
    bandPercent: band,
    rsdLimit,
    note:
      `${n} actuations, mean ${mean.toPrecision(4)} mg, SD ${sd.toPrecision(3)} mg, RSD ${rsd.toPrecision(3)} %.` +
      (volumeUl === null ? '' : ` That is ${volumeUl.toPrecision(4)} \u00b5L delivered.`) +
      (drugPerActuationMg === null ? '' : ` Each actuation carries ${drugPerActuationMg.toPrecision(4)} mg of drug.`) +
      (uniform
        ? ` Every shot is within \u00b1${band} % of the mean and the RSD is at or below ${rsdLimit} %: uniform.`
        : ` ${outside} shot${outside === 1 ? '' : 's'} outside \u00b1${band} % of the mean` +
          (rsd > rsdLimit ? `, and the RSD is above ${rsdLimit} %` : '') +
          '. Re-prime the pump, check it is held upright and fully actuated, and weigh another set before changing the formulation.'),
  };
}
