// Worked examples: one for every calculator a nasal in situ gel needs.
//
// Each example carries the numbers that went in, the arithmetic line by line,
// the answer, a check that the units cancel to what the answer claims, and
// the source the method comes from. The automated tests feed each example's
// inputs to the real calculator and compare the result with the answer
// published here, so an example can never drift away from the code.

import {
  BUFFER_RECIPES,
  dilution,
  massForPercent,
  percentToMgPerMl,
  saltAcidRatio,
  scaleRecipe,
  stockDilution,
} from './calculators';
import {
  eValueFromLiso,
  osmolarity,
  permeation,
  shotWeight,
  sprayDose,
  tonicityByEValue,
} from './nasal';

export interface WorkedCheck {
  /** What this number is. */
  label: string;
  /** What the real calculator in this app returns. */
  got: number;
  /** The answer worked out by hand and published below. */
  expected: number;
  /** How far apart the two may be and still agree. */
  tolerance: number;
}

export interface WorkedExample {
  id: string;
  /** Which calculator screen it belongs beside. */
  calculator: string;
  title: string;
  /** Why anyone would run this sum. */
  purpose: string;
  inputs: { label: string; value: string }[];
  /** The arithmetic, one line at a time. */
  steps: string[];
  answer: string;
  /** The units, cancelled out, ending in the unit the answer claims. */
  unitCheck: string;
  /** Where the method comes from. */
  source: string;
  /** What to be careful of before trusting the number in a thesis. */
  caution?: string;
  /** Runs the example through the real calculator. */
  run: () => WorkedCheck[];
}

const SUMATRIPTAN_MW = 413.49; // g/mol, sumatriptan succinate
const MANNITOL_MW = 182.17; // g/mol

export const WORKED_EXAMPLES: WorkedExample[] = [
  {
    id: 'osmolarity',
    calculator: 'Osmolarity',
    title: 'Osmolarity of a sumatriptan gel made isotonic with mannitol',
    purpose:
      'A nasal formulation that is far from isotonic stings and slows the cilia. This works out the osmolarity of the batch from what is dissolved in it, before any instrument is involved.',
    inputs: [
      { label: 'Sumatriptan succinate', value: '20 g/L (2 % w/v), M = 413.49 g/mol, 2 particles' },
      { label: 'Mannitol', value: '35.2 g/L (3.52 % w/v), M = 182.17 g/mol, 1 particle' },
      { label: 'Target', value: 'blood is about 290 mOsm/L' },
    ],
    steps: [
      'Sumatriptan succinate: 20 g/L \u00f7 413.49 g/mol = 0.048369 mol/L.',
      'It is a salt and splits in two, so 0.048369 \u00d7 2 = 0.096737 osmol/L = 96.74 mOsm/L.',
      'Mannitol: 35.2 g/L \u00f7 182.17 g/mol = 0.193226 mol/L.',
      'Mannitol does not split, so 0.193226 \u00d7 1 = 0.193226 osmol/L = 193.23 mOsm/L.',
      'Add them: 96.74 + 193.23 = 289.96 mOsm/L.',
    ],
    answer: '290 mOsm/L \u2014 isotonic, inside the 270\u2013330 mOsm/L band.',
    unitCheck: '(g/L) \u00f7 (g/mol) = mol/L; \u00d7 particles = osmol/L; \u00d7 1000 = mOsm/L. \u2714',
    source:
      'Osmolarity from molar concentration and the number of particles, as set out in Martin\u2019s Physical Pharmacy and Pharmaceutical Sciences, in the chapter on solutions and tonicity. The nasal tolerance band of roughly 250\u2013450 mOsm/L is the range usually quoted in reviews of nasal delivery.',
    caution:
      'This is osmolarity worked out on paper, not osmolality measured on an osmometer. Real solutions fall a little short of the calculated figure because the particles interact; if the number matters for your thesis, measure it and report the measured value.',
    run: () => {
      const r = osmolarity([
        { name: 'Sumatriptan succinate', gramsPerLitre: 20, molecularWeight: SUMATRIPTAN_MW, particles: 2 },
        { name: 'Mannitol', gramsPerLitre: 35.2, molecularWeight: MANNITOL_MW, particles: 1 },
      ]);
      return [
        { label: 'Sumatriptan succinate, mOsm/L', got: r.each[0].mOsm, expected: 96.74, tolerance: 0.01 },
        { label: 'Mannitol, mOsm/L', got: r.each[1].mOsm, expected: 193.23, tolerance: 0.01 },
        { label: 'Total, mOsm/L', got: r.total, expected: 289.96, tolerance: 0.01 },
      ];
    },
  },
  {
    id: 'tonicity-evalue',
    calculator: 'Tonicity',
    title: 'Sodium chloride needed for 100 mL of a 5 % mannitol vehicle',
    purpose:
      'The sodium chloride equivalent method: how much salt a batch still needs once the other ingredients are counted for what they already do.',
    inputs: [
      { label: 'Batch', value: '100 mL' },
      { label: 'Mannitol', value: '5 % w/v, E = 0.17' },
      { label: 'Isotonic sodium chloride', value: '0.9 % w/v' },
    ],
    steps: [
      'Mannitol in the batch: 5 % of 100 mL = 5.0 g.',
      'What that mannitol stands in for: 5.0 g \u00d7 0.17 = 0.85 g of sodium chloride.',
      'What 100 mL would need on its own: 0.9 % of 100 mL = 0.90 g of sodium chloride.',
      'Still to add: 0.90 \u2212 0.85 = 0.05 g, which is 0.05 % w/v.',
      'Tonicity as it stands: 0.85 \u00f7 0.90 = 0.944 of isotonic.',
    ],
    answer: 'Add 0.05 g of sodium chloride (0.05 % w/v). Without it the vehicle sits at 0.94 times isotonic.',
    unitCheck:
      'g of substance \u00d7 (g NaCl per g of substance) = g NaCl; g NaCl \u2212 g NaCl = g NaCl. \u2714 The tonicity ratio is g \u00f7 g, so it has no unit. \u2714',
    source:
      'The sodium chloride equivalent (E value) method as the pharmacopoeias and Martin\u2019s Physical Pharmacy set it out. E = 0.17 for mannitol is the value in the standard E value tables.',
    caution:
      'E values shift a little with concentration, and tables disagree in the third decimal. Quote the table you used.',
    run: () => {
      const r = tonicityByEValue([{ name: 'Mannitol', percent: 5, eValue: 0.17 }], 100)!;
      return [
        { label: 'Sodium chloride already stood in for, g', got: r.equivalentNacl, expected: 0.85, tolerance: 1e-9 },
        { label: 'Sodium chloride a plain 100 mL needs, g', got: r.neededNacl, expected: 0.9, tolerance: 1e-9 },
        { label: 'Still to add, g', got: r.addNacl, expected: 0.05, tolerance: 1e-9 },
        { label: 'Still to add, % w/v', got: r.addPercent, expected: 0.05, tolerance: 1e-9 },
        { label: 'Tonicity, fraction of isotonic', got: r.tonicity, expected: 0.9444, tolerance: 0.0001 },
      ];
    },
  },
  {
    id: 'evalue-from-liso',
    calculator: 'Tonicity',
    title: 'Estimating the E value of sumatriptan succinate from its Liso',
    purpose:
      'Sumatriptan succinate is not in the standard E value tables. The Liso method gives a usable estimate from the molecular weight alone.',
    inputs: [
      { label: 'Molecular weight', value: '413.49 g/mol' },
      { label: 'Liso', value: '3.4 (the value for a uni-univalent electrolyte)' },
    ],
    steps: [
      'E = 17 \u00d7 Liso \u00f7 M.',
      'E = 17 \u00d7 3.4 \u00f7 413.49.',
      '17 \u00d7 3.4 = 57.8.',
      '57.8 \u00f7 413.49 = 0.1398.',
    ],
    answer: 'E \u2248 0.14, so 1 g of sumatriptan succinate acts like about 0.14 g of sodium chloride.',
    unitCheck:
      'The constant 17 carries g/mol, so (g/mol \u00d7 dimensionless) \u00f7 (g/mol) leaves a plain number, which is what an E value is. \u2714',
    source:
      'The Liso method and the table of Liso values by class of electrolyte, from Martin\u2019s Physical Pharmacy and Pharmaceutical Sciences, chapter on tonicity.',
    caution:
      'This is an estimate. Sumatriptan succinate is a salt of a base with a diacid, so the choice of Liso class is a judgement; if tonicity is a claim in your thesis, measure the freezing point of your own solution instead of quoting this.',
    run: () => [
      { label: 'E value', got: eValueFromLiso(SUMATRIPTAN_MW, 3.4), expected: 0.1398, tolerance: 0.0001 },
    ],
  },
  {
    id: 'buffer',
    calculator: 'Buffers',
    title: 'Making 250 mL of simulated nasal fluid, pH 6.4',
    purpose: 'Scaling a recipe written per litre down to the volume actually being made, and checking the salt-to-acid ratio the pH implies.',
    inputs: [
      { label: 'Recipe', value: 'Simulated nasal fluid (SNF), pH 6.4, per litre' },
      { label: 'Volume wanted', value: '250 mL' },
      { label: 'Phosphate pKa used for the ratio', value: '7.20' },
    ],
    steps: [
      'Scaling factor: 250 mL \u00f7 1000 mL = 0.25.',
      'Sodium chloride: 8.77 g/L \u00d7 0.25 = 2.1925 g.',
      'Potassium chloride: 2.98 g/L \u00d7 0.25 = 0.745 g.',
      'Calcium chloride dihydrate: 0.59 g/L \u00d7 0.25 = 0.1475 g.',
      'Henderson\u2013Hasselbalch for the buffering pair: ratio = 10^(pH \u2212 pKa) = 10^(6.4 \u2212 7.20) = 10^\u22120.80 = 0.158.',
    ],
    answer:
      'Weigh 2.1925 g NaCl, 0.745 g KCl and 0.1475 g CaCl\u2082\u00b72H\u2082O, dissolve in about 225 mL of water, adjust to pH 6.4 and make up to 250 mL. At that pH there is about 0.16 g of the basic form for every 1 of the acidic form.',
    unitCheck: '(g/L) \u00d7 (L) = g. \u2714 The Henderson\u2013Hasselbalch ratio is a concentration divided by a concentration, so it has no unit. \u2714',
    source:
      'The simulated nasal fluid composition in common use for nasal release and permeation work, and the Henderson\u2013Hasselbalch equation as given in any physical pharmacy text.',
    caution:
      'The scaled weights are the target, not the truth: record what you actually weighed, and adjust the pH with the meter rather than trusting the recipe.',
    run: () => {
      const snf = BUFFER_RECIPES.find((b) => b.id === 'snf')!;
      const parts = scaleRecipe(snf, 250);
      return [
        { label: 'Sodium chloride, g', got: parts[0].grams, expected: 2.1925, tolerance: 1e-9 },
        { label: 'Potassium chloride, g', got: parts[1].grams, expected: 0.745, tolerance: 1e-9 },
        { label: 'Calcium chloride dihydrate, g', got: parts[2].grams, expected: 0.1475, tolerance: 1e-9 },
        { label: 'Salt to acid ratio', got: saltAcidRatio(6.4, 7.2), expected: 0.1585, tolerance: 0.0001 },
      ];
    },
  },
  {
    id: 'dilution',
    calculator: 'Dilution',
    title: 'Making a 50 \u00b5g/mL standard from a 1 mg/mL stock',
    purpose: 'The everyday C\u2081V\u2081 = C\u2082V\u2082 sum, for a calibration standard.',
    inputs: [
      { label: 'Stock', value: '1 mg/mL = 1000 \u00b5g/mL' },
      { label: 'Wanted', value: '50 \u00b5g/mL' },
      { label: 'Final volume', value: '10 mL' },
    ],
    steps: [
      'C\u2081V\u2081 = C\u2082V\u2082, so V\u2081 = C\u2082V\u2082 \u00f7 C\u2081.',
      'V\u2081 = (50 \u00b5g/mL \u00d7 10 mL) \u00f7 1000 \u00b5g/mL.',
      '50 \u00d7 10 = 500 \u00b5g.',
      '500 \u00b5g \u00f7 1000 \u00b5g/mL = 0.5 mL.',
      'Diluent: 10 mL \u2212 0.5 mL = 9.5 mL.',
    ],
    answer: 'Take 0.5 mL of stock and make up to 10 mL with mobile phase (9.5 mL of diluent).',
    unitCheck: '(\u00b5g/mL \u00d7 mL) \u00f7 (\u00b5g/mL) = mL. \u2714',
    source: 'The dilution equation, in every analytical chemistry text.',
    caution:
      'Make up to the mark rather than adding 9.5 mL, unless the volumes are truly additive. For 0.5 mL use a volumetric pipette or an accurate micropipette, not a syringe.',
    run: () => {
      const v1 = dilution({ c1: 1000, c2: 50, v2: 10 })!;
      const sd = stockDilution(1000, 50, 10)!;
      return [
        { label: 'Stock to take, mL', got: v1, expected: 0.5, tolerance: 1e-12 },
        { label: 'Stock to take, mL (the other route)', got: sd.stock, expected: 0.5, tolerance: 1e-12 },
        { label: 'Diluent, mL', got: sd.diluent, expected: 9.5, tolerance: 1e-12 },
      ];
    },
  },
  {
    id: 'percent-to-mg',
    calculator: 'Percent and concentration',
    title: 'Weighing out 0.5 % w/v gellan gum for a 50 mL batch',
    purpose: 'Turning the percentage a formula is written in into the number on the balance, and into mg/mL.',
    inputs: [
      { label: 'Low-acyl gellan gum', value: '0.5 % w/v' },
      { label: 'Batch', value: '50 mL' },
    ],
    steps: [
      '% w/v means grams in 100 mL, so 0.5 % w/v = 0.5 g in 100 mL.',
      '0.5 g in 100 mL = 500 mg in 100 mL = 5 mg/mL.',
      'For 50 mL: 0.5 \u00f7 100 \u00d7 50 = 0.25 g = 250 mg.',
    ],
    answer: '0.5 % w/v is 5 mg/mL. For a 50 mL batch, weigh 0.25 g (250 mg) of gellan gum.',
    unitCheck: '(g per 100 mL) \u00d7 (mL \u00f7 100 mL) = g. \u2714 And g per 100 mL \u00d7 1000 mg/g \u00f7 100 mL = mg/mL. \u2714',
    source: 'The definition of per cent weight in volume, as the pharmacopoeias give it.',
    caution:
      'Gellan gum takes up water slowly. Sprinkle it onto water that is already hot and stirring, or it will clump and the batch will be short.',
    run: () => [
      { label: 'Concentration, mg/mL', got: percentToMgPerMl(0.5), expected: 5, tolerance: 1e-12 },
      { label: 'Mass for 50 mL, g', got: massForPercent(0.5, 50), expected: 0.25, tolerance: 1e-12 },
    ],
  },
  {
    id: 'spray-dose',
    calculator: 'Spray dose',
    title: 'A 20 mg dose from a 100 \u00b5L metered nasal actuator',
    purpose: 'Checking that the concentration, the actuator and the dose fit each other before a bottle is filled.',
    inputs: [
      { label: 'Concentration', value: '200 mg/mL' },
      { label: 'Metered volume', value: '100 \u00b5L per actuation' },
      { label: 'Dose wanted', value: '20 mg' },
      { label: 'Fill volume', value: '1.0 mL, with 3 actuations lost to priming' },
    ],
    steps: [
      'One actuation carries 200 mg/mL \u00d7 100 \u00b5L = 200 \u00d7 0.1 = 20 mg.',
      'Actuations for a 20 mg dose: 20 \u00f7 20 = 1.',
      'Actuations in the bottle: 1.0 mL = 1000 \u00b5L, \u00f7 100 \u00b5L = 10, minus 3 for priming = 7.',
      'Doses in the bottle: 7 \u00f7 1 = 7.',
    ],
    answer: 'One spray of 100 \u00b5L into one nostril gives the whole 20 mg dose, and the 1 mL bottle holds 7 doses after priming.',
    unitCheck: '(mg/mL) \u00d7 (\u00b5L \u00f7 1000 \u00b5L/mL) = mg. \u2714 mL \u00f7 \u00b5L needs the same 1000, giving a plain count of actuations. \u2714',
    source:
      'The metered volumes quoted for nasal spray pumps (50, 100 and 140 \u00b5L) and the labelled strength of the marketed sumatriptan nasal spray, which delivers 20 mg in a single 100 \u00b5L actuation.',
    caution:
      'This is the dose the pump is meant to deliver. What it really delivers is the shot weight test below, and it is always a little less than the metered volume suggests.',
    run: () => {
      const r = sprayDose({
        concentrationMgPerMl: 200,
        volumePerActuationUl: 100,
        wantedDoseMg: 20,
        fillVolumeMl: 1,
        primingActuations: 3,
        nostrils: 1,
      })!;
      return [
        { label: 'Delivered per actuation, mg', got: r.perActuation, expected: 20, tolerance: 1e-12 },
        { label: 'Actuations for the dose', got: r.actuationsNeeded!, expected: 1, tolerance: 1e-12 },
        { label: 'Actuations in the bottle', got: r.actuationsPerBottle, expected: 7, tolerance: 1e-12 },
        { label: 'Doses in the bottle', got: r.dosesPerBottle!, expected: 7, tolerance: 1e-12 },
      ];
    },
  },
  {
    id: 'shot-weight',
    calculator: 'Shot weight',
    title: 'Shot weight uniformity of six actuations',
    purpose:
      'Weighing what the pump actually delivers, shot after shot. This is the gravimetric check behind every claim that the device gives a reproducible dose.',
    inputs: [
      { label: 'Weights', value: '101.2, 99.4, 100.1, 98.7, 102.3, 99.8 mg' },
      { label: 'Density', value: '1.00 mg/\u00b5L' },
      { label: 'Concentration', value: '200 mg/mL' },
      { label: 'Acceptance', value: 'every shot within \u00b115 % of the mean, RSD not above 6 %' },
    ],
    steps: [
      'Total: 101.2 + 99.4 + 100.1 + 98.7 + 102.3 + 99.8 = 601.5 mg.',
      'Mean: 601.5 \u00f7 6 = 100.25 mg.',
      'Differences from the mean: +0.95, \u22120.85, \u22120.15, \u22121.55, +2.05, \u22120.45 mg.',
      'Squares added up: 0.9025 + 0.7225 + 0.0225 + 2.4025 + 4.2025 + 0.2025 = 8.455 mg\u00b2.',
      'Divide by n \u2212 1 = 5: 8.455 \u00f7 5 = 1.691 mg\u00b2. Square root: SD = 1.300 mg.',
      'RSD: 1.300 \u00f7 100.25 \u00d7 100 = 1.30 %.',
      'Volume delivered: 100.25 mg \u00f7 1.00 mg/\u00b5L = 100.25 \u00b5L.',
      'Drug per actuation: 200 mg/mL \u00d7 100.25 \u00b5L \u00f7 1000 = 20.05 mg.',
      'Widest shot: 102.3 is 102.0 % of the mean, well inside \u00b115 %.',
    ],
    answer:
      'Mean 100.25 mg, SD 1.300 mg, RSD 1.30 %, 100.25 \u00b5L delivered, carrying 20.05 mg of drug. Every shot is inside \u00b115 % and the RSD is below 6 %: uniform.',
    unitCheck:
      'SD is a square root of mg\u00b2, so it is mg. \u2714 RSD is mg \u00f7 mg \u00d7 100, a percentage. \u2714 mg \u00f7 (mg/\u00b5L) = \u00b5L. \u2714 (mg/mL) \u00d7 \u00b5L \u00f7 1000 = mg. \u2714',
    source:
      'The gravimetric delivered-dose check used for nasal sprays, with the sample standard deviation (n \u2212 1) as any statistics text defines it. The \u00b115 % band follows the pharmacopoeial tests for uniformity of delivered dose; set your own limits if your protocol differs.',
    caution:
      'Prime the pump first, hold it upright, actuate fully and weigh straight away: evaporation between the shot and the balance is the usual reason a set fails.',
    run: () => {
      const r = shotWeight({
        weightsMg: [101.2, 99.4, 100.1, 98.7, 102.3, 99.8],
        densityMgPerUl: 1,
        concentrationMgPerMl: 200,
      })!;
      return [
        { label: 'Mean, mg', got: r.mean, expected: 100.25, tolerance: 1e-9 },
        { label: 'SD, mg', got: r.sd, expected: 1.3004, tolerance: 0.0005 },
        { label: 'RSD, %', got: r.rsd, expected: 1.2972, tolerance: 0.0005 },
        { label: 'Volume delivered, \u00b5L', got: r.volumeUl!, expected: 100.25, tolerance: 1e-9 },
        { label: 'Drug per actuation, mg', got: r.drugPerActuationMg!, expected: 20.05, tolerance: 1e-9 },
        { label: 'Uniform (1 for yes)', got: r.uniform ? 1 : 0, expected: 1, tolerance: 0 },
      ];
    },
  },
  {
    id: 'flux-papp',
    calculator: 'Permeation',
    title: 'Flux, lag time and Papp from a Franz cell run',
    purpose:
      'Reading a permeation study off the straight part of the cumulative plot: how fast drug crosses, how long it takes to get going, and the permeability that lets one membrane be compared with another.',
    inputs: [
      { label: 'Diffusion area', value: '0.7854 cm\u00b2 (a 1.0 cm orifice)' },
      { label: 'Donor concentration', value: '2000 \u00b5g/mL' },
      { label: 'Cumulative amount at 1\u20136 h', value: '15.708, 47.124, 78.540, 109.956, 141.372, 172.788 \u00b5g' },
      { label: 'Membrane thickness', value: '0.08 cm' },
      { label: 'Control flux, no enhancer', value: '16 \u00b5g/cm\u00b2/h' },
    ],
    steps: [
      'Divide each amount by the area to get amount per cm\u00b2: 20, 60, 100, 140, 180, 220 \u00b5g/cm\u00b2.',
      'Those points rise by 40 \u00b5g/cm\u00b2 for every hour, so the slope \u2014 the steady-state flux \u2014 is 40 \u00b5g/cm\u00b2/h, and they sit exactly on the line (R\u00b2 = 1.000).',
      'Extend the line back to zero: it crosses the time axis at 0.5 h, so the lag time is 0.5 h.',
      'Papp = flux \u00f7 donor concentration = 40 \u00b5g/cm\u00b2/h \u00f7 2000 \u00b5g/mL = 0.02 cm/h.',
      'In seconds: 0.02 \u00f7 3600 = 5.56 \u00d7 10\u207b\u2076 cm/s.',
      'Diffusion coefficient from the lag time: D = h\u00b2 \u00f7 (6 \u00d7 lag) = 0.08\u00b2 \u00f7 (6 \u00d7 0.5) = 0.0064 \u00f7 3 = 0.002133 cm\u00b2/h.',
      'Enhancement ratio against the control: 40 \u00f7 16 = 2.5.',
    ],
    answer:
      'Flux 40 \u00b5g/cm\u00b2/h, lag time 0.5 h, Papp 0.02 cm/h (5.56 \u00d7 10\u207b\u2076 cm/s), D 2.13 \u00d7 10\u207b\u00b3 cm\u00b2/h, enhancement ratio 2.5 against the run without enhancer.',
    unitCheck:
      '\u00b5g \u00f7 cm\u00b2 = \u00b5g/cm\u00b2; \u00f7 h = \u00b5g\u00b7cm\u207b\u00b2\u00b7h\u207b\u00b9. \u2714 Papp: (\u00b5g\u00b7cm\u207b\u00b2\u00b7h\u207b\u00b9) \u00f7 (\u00b5g\u00b7mL\u207b\u00b9) = mL\u00b7cm\u207b\u00b2\u00b7h\u207b\u00b9, and mL is cm\u00b3, so cm\u00b3\u00b7cm\u207b\u00b2\u00b7h\u207b\u00b9 = cm/h. \u2714 D: cm\u00b2 \u00f7 h = cm\u00b2/h. \u2714 The enhancement ratio is flux \u00f7 flux, so it has no unit. \u2714',
    source:
      'Fick\u2019s first law applied to a diffusion cell, with the lag-time relationship D = h\u00b2/6\u03c4, as set out in Martin\u2019s Physical Pharmacy and in the standard treatments of Franz cell data.',
    caution:
      'Only use the points that are genuinely on the straight part of the plot: this example starts at 1 h for that reason. If R\u00b2 is below about 0.98 the run has not reached steady state, and the flux quoted from it means little. D from the lag time assumes a uniform membrane of known thickness; excised mucosa is neither, so report it as an estimate.',
    run: () => {
      const r = permeation({
        times: [0, 1, 2, 3, 4, 5, 6],
        cumulativeAmount: [0, 15.708, 47.124, 78.54, 109.956, 141.372, 172.788],
        areaCm2: 0.7854,
        donorConcentration: 2000,
        membraneThicknessCm: 0.08,
        controlFlux: 16,
        fromTime: 1,
      })!;
      return [
        { label: 'Flux, \u00b5g/cm\u00b2/h', got: r.flux, expected: 40, tolerance: 0.001 },
        { label: 'Lag time, h', got: r.lagTime!, expected: 0.5, tolerance: 0.001 },
        { label: 'R\u00b2', got: r.r2, expected: 1, tolerance: 1e-9 },
        { label: 'Papp, cm/h', got: r.permeability!, expected: 0.02, tolerance: 1e-6 },
        { label: 'D, cm\u00b2/h', got: r.diffusionCoefficient!, expected: 0.0021333, tolerance: 1e-6 },
        { label: 'Enhancement ratio', got: r.enhancementRatio!, expected: 2.5, tolerance: 1e-6 },
      ];
    },
  },
];

export function workedExample(id: string): WorkedExample | undefined {
  return WORKED_EXAMPLES.find((e) => e.id === id);
}

export function workedExamplesFor(calculator: string): WorkedExample[] {
  return WORKED_EXAMPLES.filter((e) => e.calculator.toLowerCase() === calculator.toLowerCase());
}

/** The whole example as plain text, for a report or the clipboard. */
export function workedExampleText(e: WorkedExample): string {
  const lines: string[] = [e.title, '', e.purpose, '', 'What goes in:'];
  for (const i of e.inputs) lines.push(`  ${i.label}: ${i.value}`);
  lines.push('', 'Working:');
  e.steps.forEach((s, n) => lines.push(`  ${n + 1}. ${s}`));
  lines.push('', `Answer: ${e.answer}`, '', `Unit check: ${e.unitCheck}`, '', `Source: ${e.source}`);
  if (e.caution) lines.push('', `Watch out: ${e.caution}`);
  return lines.join('\n');
}
