// Written experimental procedures for an intranasal in situ gel of sumatriptan.
//
// THE FORMULATION THESE ARE WRITTEN FOR
//   Sumatriptan succinate   the drug
//   Low-acyl (deacetylated) gellan gum   the ion-activated gelling polymer
//   n-Dodecyl-beta-D-maltopyranoside (DDM)   the permeation enhancer
//   Mannitol   tonicity, where it is needed
//   Purified water
//   No poloxamer, no thermosensitive polymer, no cationic preservative.
//
// WHY THAT SET, IN ONE PARAGRAPH YOU CAN USE
// Sumatriptan is hydrophilic and poorly permeable, so it needs an enhancer;
// DDM is the enhancer used in the marketed DFN-02 sumatriptan nasal spray and
// is non-ionic, so it does not precipitate an anionic polymer. Low-acyl gellan
// is anionic and gels on the calcium already present in nasal fluid, so the
// product sprays as a liquid and sets where it lands. Mannitol brings the
// solution to tonicity without adding the cations that would gel it in the
// bottle. Nothing else is needed, and a cationic preservative such as
// benzalkonium chloride is deliberately left out: it both complexes the gellan
// and is ciliotoxic.
//
// WHAT THESE ARE
// Full working drafts: what you need, what to do, the settings that matter,
// where it goes wrong and what a good result looks like. Each procedure names
// the references it is built on, and individual steps name the paper that
// gives that particular number.
//
// WHAT THESE ARE NOT
// They are not transcribed from any one paper, and they are not validated for
// your drug batch, your gellan grade or your equipment. Open the references,
// check the numbers, change what your equipment requires, and have your
// supervisor read the procedure before the first run. Every field is editable
// once a procedure is in your Experimental steps section.

import type { Step, StepCapture } from '../calc/steps';
import {
  APPEARANCE,
  CATION_THRESHOLD,
  CILIA,
  CONTENT,
  DEPOSITION,
  DOSE_CHECK,
  DROPLETS,
  GELLAN_FLOW,
  GELLAN_HYDRATION,
  GELLAN_SETS,
  GEL_GRADE,
  GEL_TIME,
  INCORPORATION,
  LOADING_TRIAL,
  MUCOADHESION,
  NEXT_DAY,
  OSMOLALITY,
  PH,
  RHEOLOGY,
  SHOT_WEIGHT,
  STABILITY_POINT,
  STILL_GELS,
  VISCOSITY,
} from './captures';
import { newId } from '../core/id';
import type { Rec } from '../core/types';
import { PROCEDURE_SECTION } from './library';

export type ProcedureStage =
  | 'Preformulation'
  | 'Formulation'
  | 'Evaluation'
  | 'Stability'
  | 'Quality by Design';

export interface ProcedureTemplate {
  id: string;
  name: string;
  stage: ProcedureStage;
  /** One line for the browse list. */
  summary: string;
  /** The references this method is built on, shown beside the method itself. */
  basedOn: string;
  /** Roughly how long one run takes, bench time included. */
  duration: string;
  objective: string;
  scope: string;
  materials: string;
  equipment: string;
  critical: string;
  steps: Step[];
  acceptance: string;
  calculations: string;
  safety: string;
  troubleshooting: string;
  otherRefs: string;
  notes: string;
}

/** The warning that goes on every procedure brought in from here. */
export const DRAFT_NOTE =
  'Draft brought in from the written procedures. Built on the references listed under "Based on", ' +
  'but not transcribed from any one of them. Check every amount, time and temperature against those ' +
  'papers and against your own equipment before you run it, and have your supervisor read it. Then ' +
  'change the status to "In use".';

const s = (text: string, detail?: string, gate?: string, critical?: boolean): Step => ({
  text,
  ...(detail ? { detail } : {}),
  ...(gate ? { gate } : {}),
  ...(critical ? { critical: true } : {}),
});

/** Put result boxes under a step, so the reading is written down where it is made. */
const logs = (step: Step, capture: StepCapture): Step => ({ ...step, capture });

/**
 * A short form of the reference list, for the line beside the method in the
 * browse list: the first author or the body, and the year.
 */
export function basedOnShort(basedOn: string): string {
  const names = basedOn
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const year = line.match(/\((?:19|20)\d{2}[a-z]?\)/);
      // Everything before the year, or before the dash that says what the
      // paper supplies, then the first name in it.
      const head = (year ? line.slice(0, year.index) : line.split(/\s[\u2014-]\s/)[0]).split(',')[0].trim();
      const name = head.length > 34 ? `${head.slice(0, 32).trimEnd()}\u2026` : head;
      return year ? `${name} ${year[0].slice(1, -1)}` : name;
    })
    .filter(Boolean);
  // Two monographs from the same body read as a repeat; say it once.
  const unique = [...new Set(names)];
  const shown = unique.slice(0, 3).join('; ');
  return unique.length > 3 ? `${shown}; and ${unique.length - 3} more` : shown;
}

export const PREFORMULATION: ProcedureTemplate[] = [
  {
    id: 'uv-assay',
    name: 'UV assay for routine work: calibration and ICH Q2(R2) validation',
    stage: 'Preformulation',
    summary: 'The quick measuring stick for release, permeation and content. Build it once, properly.',
    basedOn:
      'ICH Q2(R2) (2023), Validation of analytical procedures — the design and the acceptance criteria below come from it (your library dates this 1994, which is the original Q2A; use the 2023 R2 text)\nZhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the medium the curve is built in\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — for the wavelength and the expected concentration range',
    duration: 'Three days: one to build the curve, two for the validation runs',
    objective:
      'To develop and validate an ultraviolet spectrophotometric method for sumatriptan in the media used throughout the work, so that routine content, release and permeation results are defensible and quick to obtain.',
    scope:
      'The media you will actually measure in: simulated nasal fluid pH 6.4, phosphate buffer pH 7.4 for the receptor compartment, and water or 0.1 M HCl where needed.\n\nValidate in each medium separately. A curve built in water does not justify a measurement made in simulated nasal fluid. Use this method for routine work and the HPLC method for anything where a degradation product could be mistaken for drug.',
    materials:
      'Sumatriptan succinate, dried and characterised\nSodium chloride, potassium chloride, calcium chloride dihydrate, for simulated nasal fluid\nPhosphate buffer salts\nWater, 18.2 MΩ\nPlacebo gel — gellan, DDM and mannitol at formulation level, no drug\nSyringe filters 0.45 µm, nylon and PVDF, to compare',
    equipment:
      'UV-visible double-beam spectrophotometer, matched 1 cm quartz cells\nAnalytical balance 0.1 mg\nClass A volumetric flasks 10, 25, 50, 100 mL and class A pipettes\npH meter, calibrated that day with two buffers\nMagnetic stirrer, vortex mixer, ultrasonic bath',
    critical:
      'The medium. Make it fresh, check its pH with a calibrated meter, and blank with the same medium from the same bottle. Sumatriptan is ionisable and its absorbance moves with pH.\nThe absorbance window. Keep every reading between 0.2 and 0.8.\nDDM in the placebo. A surfactant can scatter and can change the apparent absorbance; the specificity test is not optional here.\nFilter adsorption. Discard the first 1 mL of every filtrate and prove it does not matter.\nFresh stock each validation day.',
    steps: [
      s(
        'Make the media and check their pH',
        'Simulated nasal fluid as in the dedicated procedure: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate, pH 6.4 (Zhao, Le et al. 2025 for the physiologically relevant version). Phosphate buffer pH 7.4 for the receptor side.',
        'Measure the pH with a meter calibrated that day. Label every bottle with contents, pH and date.',
        true,
      ),
      s(
        'Make the stock solution',
        'Weigh 25.0 mg of dried sumatriptan succinate accurately into a 25 mL flask. Add about 15 mL of medium, sonicate 5 min, cool, make to volume. That is 1000 µg/mL of the salt — state whether your figures are as salt or as base and keep to it.',
        'Completely clear. Any haze means undissolved drug and the concentration is wrong. Start again.',
        true,
      ),
      s(
        'Make an intermediate dilution and confirm λmax',
        '2.5 mL of stock to 25 mL gives 100 µg/mL. Dilute to about 10 µg/mL and scan 200–400 nm against the medium.',
        'Use the λmax you measure. Sumatriptan has a strong band near 227 nm; the 282 nm band is less sensitive but sits away from most excipient absorbance and is the fallback if the placebo interferes.',
        true,
      ),
      s(
        'Build the calibration curve',
        'At least six concentrations across 50–150 % of what you will measure — for release work, 2, 4, 6, 8, 10, 12, 15 and 20 µg/mL is a sensible spread. Prepare each independently from the intermediate dilution, not by serial dilution down a row. Triplicate preparations, not triplicate readings.',
        'R² at least 0.999, intercept small against the measured absorbances, residuals scattered with no curve. Analysis → Statistics bench → Calibration gives slope, intercept, R², LOD and LOQ with confidence limits.',
        true,
      ),
      s(
        'Accuracy by recovery from the real placebo',
        'Spike the gellan/DDM/mannitol placebo at 80, 100 and 120 % of label claim, three preparations each, through the whole sample preparation.',
        'Mean recovery 98.0–102.0 % at each level, relative standard deviation ≤ 2.0 %. Low recovery at every level means drug is being lost: suspect the filter first, then incomplete extraction from the gel.',
        true,
      ),
      s(
        'Precision',
        'Repeatability: six determinations at 100 %, same day, same analyst. Intermediate precision: a different day, and a different analyst or instrument if possible.',
        'Relative standard deviation ≤ 2.0 % within a day, ≤ 3.0 % between days.',
        true,
      ),
      s(
        'Specificity against the placebo, with DDM in it',
        'Run the full placebo through the complete sample preparation and scan 200–400 nm.',
        'No meaningful absorbance at λmax. Gellan can scatter and DDM is a surfactant that may raise the baseline; if either does, move to the 282 nm band, to first-derivative spectrophotometry where a broad background flattens and a sharp peak survives, or to the HPLC method. Say which and why — do not simply subtract the placebo and hope.',
        true,
      ),
      s(
        'Prove the filter does not take the drug',
        'Read a standard unfiltered, then filtered with the first 1 mL discarded, using the exact filter you will use for real samples. Compare nylon and PVDF.',
        'Filtered and unfiltered must agree within 2 %. DDM can also adsorb and can change how the drug behaves at the membrane, so do this on a DDM-containing sample too, not only on a plain standard.',
        true,
      ),
      s(
        'Detection and quantitation limits',
        'LOD = 3.3 σ / S, LOQ = 10 σ / S from the calibration data. Confirm by measuring at the calculated LOQ.',
        'At the LOQ the reading should be within 20 % with a relative standard deviation under 10 %. The permeation study is where this matters: if the LOQ is above what crosses the mucosa, the UV method cannot be used there and you need HPLC.',
        true,
      ),
      s(
        'Robustness and solution stability',
        'Wavelength ±2 nm, medium pH ±0.2, a different batch of medium, reading immediately against 2 h later. Then keep a standard and a sample at room temperature and refrigerated and read at 0, 2, 4, 8 and 24 h.',
        'The assay should not shift by more than 2 %. The stability result tells you how long samples may wait before reading, which decides how you plan a release day.',
      ),
      s(
        'Write the validation report',
        'One table: linearity range and regression, R², LOD, LOQ, accuracy at three levels, repeatability, intermediate precision, specificity, robustness, solution stability. Attach the calibration plot and the placebo scan. Save in Methods & protocols with status Validated.',
      ),
    ],
    acceptance:
      'Linearity R² ≥ 0.999 over 50–150 % of the working range.\nAccuracy 98.0–102.0 % at 80, 100 and 120 %, relative standard deviation ≤ 2.0 %.\nRepeatability ≤ 2.0 % (n = 6); intermediate precision ≤ 3.0 %.\nPlacebo absorbance at λmax negligible against the sample absorbance.\nFilter recovery within 2 % of unfiltered, tested with DDM present.\nLOQ demonstrated and below the lowest concentration you need to measure.',
    calculations:
      'Concentration from the curve: C = (A − b) / m.\n\nRecovery (%) = amount found / amount added × 100.\n\nRelative standard deviation (%) = standard deviation / mean × 100.\n\nLOD = 3.3 σ / S; LOQ = 10 σ / S.\n\nRemember the dilution factor. If you took 1 mL to 50 mL, multiply by 50 before you report anything. Calculators → Drug content handles the factors.',
    safety:
      'Standard laboratory personal protective equipment.\nNever look into the ultraviolet beam with the lid open.\nQuartz cells: hold by the frosted faces, never scrub the optical windows.\nDrug solutions to pharmaceutical waste.',
    troubleshooting:
      'R² below 0.999 — look at the residual plot first. A curve means you are above the linear range: drop the top point. Random scatter means preparation error: class A glassware, independent preparations.\n\nIntercept large and positive — the blank is wrong. Blank with the same medium from the same bottle in a matched cell.\n\nPlacebo absorbs at λmax — most likely the DDM or light scattering from the gellan. Try 282 nm, then first-derivative, then HPLC.\n\nRecovery around 90 % — the filter, incomplete release of drug from the gel, or adsorption to plastic, in that order. Test each separately.\n\nRecovery above 105 % — an excipient absorbing, or the gel not fully dispersed so you read a concentrated pocket.\n\nReadings drift while you measure — temperature, or the solution is unstable. Equilibrate to room temperature and check the stability result.\n\nFine in buffer, poor in simulated nasal fluid — calcium and phosphate can precipitate. Make the fluid fresh, filter it, and confirm it is clear before use.\n\nTwo analysts differ — almost always sample preparation, not reading. Write the preparation out step by step with times and volumes and have both follow the same text.',
    otherRefs:
      'ICH Q14, Analytical procedure development\nJug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — for what the method has to serve',
    notes:
      'Do this before you make a single gel. Every number in the thesis rests on it.\n\nKeep the HPLC method for the stability study and for anything near the limit of quantitation; use this one for the hundreds of routine samples a release study generates.',
  },
  {
    id: 'ph-solubility',
    name: 'pH–solubility profile of sumatriptan succinate',
    stage: 'Preformulation',
    summary: 'Find the pH where the dose dissolves and the nose still tolerates it.',
    basedOn:
      'Hernandez, A.K. et al. (2025), Intranasal pH and olfactory function among healthy adults — the pH range the nasal surface actually sits at, and therefore the window you must formulate in\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges — what the nose tolerates\nUSP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — the reported solubility and the pH of a standard solution',
    duration: 'Three days, mostly waiting for equilibrium',
    objective:
      'To measure how much sumatriptan succinate dissolves at each pH across the range a nasal formulation may use, so the vehicle pH is chosen on evidence rather than copied from a paper.',
    scope:
      'pH 3.0 to 8.0 in half-unit steps, at 25 °C and at 34 °C (nasal surface temperature).\n\nSumatriptan is a base with a pKa near 9.6, so it is almost fully protonated across the whole nasal range and should stay soluble. That is good news, and this experiment is how you show it rather than assert it. It also tells you how close you are to the limit if you aim at a 20 mg dose in 100 µL.',
    materials:
      'Sumatriptan succinate in excess\nBuffers pH 3–8 at constant ionic strength: citrate or acetate at the acid end, phosphate in the middle and top\nSodium chloride to hold ionic strength constant\n0.45 µm syringe filters\nDrug-free buffer for the blanks',
    equipment:
      'Shaking water bath or orbital incubator controlling to ±0.5 °C\nScrew-capped glass vials 20 mL with inert liners\npH meter suitable for small volumes, calibrated that day\nCentrifuge\nUV spectrophotometer with the validated method\nAnalytical balance',
    critical:
      'Equilibrium. 48 h of shaking at constant temperature; sample at 24 and 48 h and compare.\nExcess solid must remain at the end. If everything dissolved you have a lower bound, not a solubility.\nTemperature held and recorded.\npH measured on the supernatant at the end, not on the buffer at the start. Dissolving a basic drug shifts a weak buffer.',
    steps: [
      s(
        'Prepare the buffer series at constant ionic strength',
        'Each buffer at the same ionic strength, typically 0.15 M adjusted with sodium chloride, so pH is the only variable. Record every measured pH.',
        undefined,
        true,
      ),
      s(
        'Add excess drug',
        '10 mL of buffer per vial with enough sumatriptan succinate that solid is clearly still present after shaking — start with twice what you expect to dissolve. Cap tightly.',
        'Look at every vial. Any with no visible solid must be redone with more drug.',
        true,
      ),
      s(
        'Equilibrate',
        '100–150 rpm at the set temperature for 48 h. A duplicate set at the second temperature.',
        'Sample at 24 h and 48 h. More than 5 % difference means equilibrium is not reached; carry on to 72 h.',
        true,
      ),
      s(
        'Separate the solid at temperature',
        'Centrifuge about 5000 rpm for 10 min at the equilibration temperature if possible, then filter through 0.45 µm discarding the first 1 mL, with a pre-warmed syringe.',
        'Work fast. A warm saturated solution cooling in a cold syringe precipitates, and you under-report the solubility.',
        true,
      ),
      s(
        'Measure the pH of the supernatant',
        'On a fresh portion, not the one you will assay. Record this as the equilibrium pH.',
        'More than 0.3 units from nominal means the buffer capacity is too low. Remake that point stronger.',
      ),
      s(
        'Dilute and assay',
        'Dilute the filtrate with the same buffer into the validated working range and read against that buffer. Three independent vials at each pH.',
        undefined,
        true,
      ),
      s(
        'Plot and read the formulation window',
        'Solubility in mg/mL against equilibrium pH, with error bars. Mark on the plot the pH the nose tolerates — roughly 4.5 to 6.5, with the healthy nasal surface around 5.5 to 6.5 (Hernandez et al. 2025) — and the concentration your dose needs.',
        'Where the two meet is your formulation window. For sumatriptan it should be comfortable; confirm it rather than assume it, and record the margin, because a comfortable margin is what lets you later raise the dose or lower the volume.',
        true,
      ),
      s(
        'Check the solid left behind',
        'Dry a little residue from the highest and lowest pH vials and run FTIR or DSC against the starting material.',
        'If the residue is no longer the succinate salt — for instance the free base has come out at high pH — that changes everything downstream and must be reported.',
      ),
    ],
    acceptance:
      'Excess solid present in every vial at the end.\n24 h and 48 h agree within 5 %.\nRelative standard deviation between the three vials at each pH ≤ 5 %.\nEquilibrium pH within 0.3 units of nominal.\nA clear profile, not a scatter of points.\nSolubility at the chosen formulation pH at least twice the concentration the dose requires.',
    calculations:
      'Solubility (mg/mL) = concentration from the curve × dilution factor.\n\nFor a weak base: S = S₀ × (1 + 10^(pKa − pH)). Fit your data to this and you get a solubility-derived pKa — a good cross-check against the literature value near 9.6, and a neat figure for the thesis.\n\nDose that must dissolve = target dose / spray volume. 10 mg in 100 µL is 100 mg/mL as base, about 140 mg/mL as the succinate salt. Check which your figure refers to.',
    safety:
      'Concentrated sumatriptan solutions are pharmacologically active — handle as the powder.\nThe shaking bath holds a lot of hot water; do not reach over it.\nAll drug solutions to pharmaceutical waste.',
    troubleshooting:
      'Solubility scatters between replicates — equilibrium not reached, or precipitation during filtration. Extend the shaking and filter at temperature.\n\nEverything dissolved at low pH — not enough drug. Double it and repeat those points.\n\nMeasured pH drifts far during equilibration — buffer capacity too low. Increase buffer concentration, keeping ionic strength constant.\n\nCloudy filtrate — fine particles through the filter, or precipitation on cooling. Re-filter at 0.22 µm at temperature.\n\nSolubility higher at 25 °C than at 34 °C — repeat before reporting; usually a bath control problem.\n\nThe margin is thinner than expected for a 20 mg dose — options in order of defensibility: keep the dose at 10 mg as the marketed enhancer-containing spray does, raise the delivered volume towards 140 µL per nostril, or split the dose between nostrils. Do not reach for a cosolvent the nose will not tolerate.',
    otherRefs:
      'Forbes, B. et al. (2025), Advances in nasal biopharmaceutics to support product development\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience — for what dose volume a patient will accept',
    notes:
      'Run this alongside the assay validation. Neither needs a formulation, and together they tell you whether the project as planned is possible.\n\nThe fitted pKa is worth reporting beside the literature value. If they disagree badly, check which salt form the literature value refers to.',
  },
  {
    id: 'compatibility',
    name: 'Compatibility of sumatriptan with gellan, DDM and mannitol',
    stage: 'Preformulation',
    summary: 'Show the drug and the three excipients do not react, before you build six months of work on them.',
    basedOn:
      'ICH Q8(R2) (2009), Pharmaceutical development — how excipient choice is justified and what a compatibility study has to establish\nICH Q1A(R2) (2003), Stability testing — the 40 °C / 75 % RH stress condition used here\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — gellan impurities differ between grades, which is why the grade and batch are recorded\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the behaviour of the surfactant class DDM belongs to',
    duration: 'Two days of preparation, four weeks of storage, two days of analysis',
    objective:
      'To show that sumatriptan succinate does not interact chemically with low-acyl gellan gum, dodecyl maltoside or mannitol, either on mixing or after four weeks of stress.',
    scope:
      'Binary mixtures of drug with each of the three excipients at 1:1 by mass, plus the complete placebo and the complete formulation blend.\n\n1:1 is not the formulation ratio. It is deliberately exaggerated so any interaction shows clearly. Say that in the thesis; examiners ask.\n\nWith only three excipients this is a small, quick study — one of the advantages of a short ingredient list, and worth saying so in the discussion.',
    materials:
      'Sumatriptan succinate, dried\nLow-acyl gellan gum — record grade, supplier and batch\nDodecyl maltoside (n-dodecyl-β-D-maltopyranoside)\nMannitol\nKBr, spectroscopy grade, dried\nGlass vials with inert closures',
    equipment:
      'FTIR spectrometer with KBr press or ATR\nDifferential scanning calorimeter\nStability chamber at 40 °C / 75 % relative humidity, or a desiccator over saturated sodium chloride in a 40 °C oven\nAgate mortar and pestle\nAnalytical balance\nHPLC, for the follow-up assay if anything looks wrong',
    critical:
      'Mix without grinding hard. Grinding can itself cause a solid-state change you would then wrongly report as incompatibility. Fold gently with a spatula.\nIdentical instrument conditions for every sample, and run the single components as controls on the same day.\nSealed vials. Open vials measure moisture uptake, not chemical interaction. Mannitol and gellan are both hygroscopic and DDM is markedly so.\nDDM is waxy and low melting. Expect it to soften; that is physical, and the controls are what let you say so.',
    steps: [
      s(
        'Plan the sample set and write it down first',
        'For each of gellan, DDM and mannitol: drug alone, excipient alone, 1:1 mixture. Plus the complete placebo and the complete formulation blend. Two sets of every mixture: one analysed at time zero, one stored. About fourteen samples — label them before you start.',
        undefined,
        true,
      ),
      s(
        'Prepare the binary mixtures',
        'Equal masses, typically 100 mg of each, folded together with a spatula for about 2 min until uniform. Do not triturate.',
        'Stop if a mixture changes colour, becomes sticky or liquefies while you mix. That is an immediate incompatibility — photograph it; it is a finding in itself. DDM mixtures may become slightly tacky from moisture, which is not the same thing; the stored controls will tell you which it is.',
        true,
      ),
      s(
        'Analyse at time zero',
        'FTIR and DSC on every sample including the single components. FTIR 4000–400 cm⁻¹, 4 cm⁻¹, 32 scans. DSC 3–5 mg, 10 °C/min under nitrogen, over a range covering the sumatriptan melting range, the mannitol melt near 165 °C and any DDM transition.',
        undefined,
        true,
      ),
      s(
        'Store the second set under stress',
        'Sealed, 40 °C / 75 % relative humidity, four weeks. Add a 25 °C / 60 % set as control if you have the chamber space.',
        'Inspect weekly: colour, caking, liquefaction, smell. Photograph anything that changes.',
        true,
      ),
      s(
        'Analyse the stored set',
        'Identical FTIR and DSC settings, on the same instrument if possible, with a fresh pure-drug control run on the same day.',
        undefined,
        true,
      ),
      s(
        'Compare the FTIR spectra properly',
        'Overlay drug, excipient and mixture. Look at the sumatriptan bands identified in the characterisation procedure: the sulfonamide S=O, the indole N-H, the succinate carbonyl.',
        'A compatible mixture shows the drug spectrum superimposed on the excipient spectrum — every band of both, nothing new. A shift of more than about 10 cm⁻¹ in a drug band, a band disappearing, or a new band, is a possible interaction. Hydrogen bonding commonly shifts N-H and O-H a little; that is physical and usually reversible, but it must be reported and discussed, not hidden.',
        true,
      ),
      s(
        'Compare the DSC thermograms properly',
        'Overlay the same three traces and look at the sumatriptan endotherm.',
        'Unchanged onset and enthalpy: compatible. Slight broadening or a few degrees of shift: usually the drug dissolving in a molten or softened excipient, which is physical. Complete loss of the melting peak, a large shift, or a new exotherm: a real interaction or the drug has gone amorphous. Investigate before using that excipient. Mannitol\u2019s own sharp melt near 165 °C is a useful internal check that the instrument is behaving.',
        true,
      ),
      s(
        'Follow up anything suspicious by assay',
        'Assay the stored mixture against the time-zero sample by the HPLC method, and look for new peaks.',
        'Chemical loss is what matters. A shifted band with no loss of drug and no new peak is a physical interaction, and you can say so with confidence because you looked.',
        true,
      ),
      s(
        'Pay particular attention to gellan and the drug',
        'Sumatriptan is a protonated base; gellan is anionic. An electrostatic association between them is expected and is not a fault — it is part of how the gel holds the drug.',
        'What you are looking for is covalent change, not association. Distinguish them: association shifts bands and may slow release, but leaves the assay and the chromatogram unchanged. Say this explicitly in the discussion; it is the most likely question on this chapter.',
        true,
      ),
      s(
        'Write it up as one table',
        'Rows: each excipient. Columns: appearance at 0 and 4 weeks, principal FTIR bands at both times, DSC onset and enthalpy at both times, assay if done, conclusion. Attach the overlaid spectra.',
      ),
    ],
    acceptance:
      'No visible change at four weeks: colour, texture and smell unchanged, allowing for moisture-driven softening in the DDM mixtures.\nFTIR: all principal sumatriptan bands present, none shifted more than about 10 cm⁻¹, no new bands.\nDSC: sumatriptan endotherm onset within about 3 °C of the drug alone, enthalpy not reduced by more than about 20 % after allowing for dilution.\nAssay, where done, 95–105 % of time zero with no new chromatographic peak above the reporting threshold.',
    calculations:
      'Expected enthalpy in a 1:1 mixture = enthalpy of the pure drug × 0.5. Compare against that, not against the pure drug, or every mixture looks as if it has lost half its crystallinity.\n\nBand shift (cm⁻¹) = wavenumber in the mixture − wavenumber in the pure drug.',
    safety:
      'Standard personal protective equipment.\nGellan dust is a fine powder — weigh it in the hood.\nDDM is a surfactant; avoid skin and eye contact and do not raise dust.\nThe stability chamber is hot and humid; do not leave the door open longer than needed.',
    troubleshooting:
      'Gellan bands swamp the drug bands — the polymer absorbs much more strongly. Reduce the polymer proportion for spectroscopy only (1:5 drug to excipient still shows interactions) and say that you did.\n\nDSC of the gellan mixture is a broad featureless trace — gellan has a wide dehydration endotherm below 120 °C that hides everything. Run a heat-cool-reheat cycle so the dehydration is removed before the melting range is examined, or use modulated DSC.\n\nThe DDM mixture liquefies in the chamber — DDM is hygroscopic and low melting. Check the vial seal and compare against DDM stored alone. If DDM alone does the same, it is the excipient and the humidity, not an interaction.\n\nDrug peak gone in the mixture but assay unchanged — the drug has dispersed amorphously in the excipient. Physical, not chemical. Say exactly that, supported by the unchanged assay.\n\nEverything caked solid after storage — moisture. Check the closures and repeat with better ones before concluding anything.\n\nTime-zero and four-week results differ for the pure drug too — the instrument has drifted or been recalibrated. That is why a fresh pure-drug control is run on the same day as the stored samples.',
    otherRefs:
      'Handbook of Pharmaceutical Excipients, for the known incompatibilities of gellan gum, mannitol and alkyl glycoside surfactants\nGadziński, P. et al. (2022), Ionotropic gelation and chemical crosslinking of gellan gum — for how gellan behaves with charged molecules',
    notes:
      'Four weeks is a long wait, so start this as soon as you have the excipients, in parallel with the assay validation and the solubility work.\n\nA negative result here is one of the easiest chapters to write and one of the most reassuring to an examiner. A positive result found now is a problem; found after the stability study it is a disaster.',
  },
  {
    id: 'identity',
    name: 'Identity and characterisation of sumatriptan succinate',
    stage: 'Preformulation',
    summary: 'Prove the powder in the jar is what the label says before anything else is built on it.',
    basedOn:
      'USP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — identity, description and limits. Your library entry for this monograph carries no year; add the revision you consulted before citing it\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the dosage-form requirements this material has to meet\nICH Q2(R2) (2023), Validation of analytical procedures — the standard the identity and assay methods are judged against\nNanaware, S., Nayak, A. and Jain, A.P. (2021), Development and characterization of nasal in situ gel of sumatriptan — characterisation of the same drug in the same dosage form',
    duration: 'One day of bench work, plus a DSC run',
    objective:
      'To confirm the identity, appearance, thermal behaviour and solubility of the sumatriptan succinate batch received, so that every later result can be traced to a characterised starting material.',
    scope:
      'One batch of sumatriptan succinate as received. Repeat whenever a new batch arrives, and whenever a result cannot be explained by the formulation.\n\nSumatriptan succinate is the salt of a strongly basic secondary amine (pKa about 9.6) with a sulfonamide-bearing indole. It is hydrophilic — log P below about 1 — which is exactly why the formulation needs a permeation enhancer. Establish that character here, on your own material, and the rest of the thesis follows from it.',
    materials:
      'Sumatriptan succinate, with its certificate of analysis\nA pharmacopoeial reference standard if you can obtain one\nPotassium bromide, spectroscopy grade, dried at 105 °C\nWater, freshly distilled; methanol, HPLC grade\nSilica gel desiccant',
    equipment:
      'Analytical balance, 0.1 mg readability, calibrated, on a stable bench\nFTIR spectrometer with KBr press, or an ATR accessory\nDifferential scanning calorimeter, aluminium pans and lids, nitrogen purge\nUV-visible spectrophotometer, 1 cm quartz cells\nMelting point apparatus\npH meter\nDesiccator',
    critical:
      'Moisture. Sumatriptan succinate is hygroscopic; a wet sample shifts the FTIR O-H region, broadens the DSC melting peak and throws the weighing off. Dry it and keep it dry.\nKBr must be dry. A damp disc gives a broad band near 3400 cm⁻¹ that is not from your drug.\nDSC heating rate 10 °C/min and sample mass 3–5 mg. Faster or heavier broadens the peak and the onset is no longer clean.\nWhich salt you have. Sumatriptan base and sumatriptan succinate are different materials with different masses. All your dose calculations must say which one the figure refers to.',
    steps: [
      s(
        'Record everything about the container before you open it',
        'Supplier, batch or lot number, manufacturing date, retest or expiry date, stated purity and whether it is expressed as the base or the succinate salt, storage conditions on the label. Photograph the label. Enter the batch in Materials & inventory with its expiry so the app warns you.',
        'If there is no batch number or no certificate of analysis, stop and ask your supervisor. An uncharacterised material is not usable for a thesis.',
        true,
      ),
      s(
        'Describe the appearance',
        'The USP monograph describes sumatriptan succinate as a white to off-white powder. Spread a small amount on white paper under good light. Record colour, form, odour, whether it flows or cakes. Photograph it against a scale.',
        'Discolouration, lumps or an unexpected smell: do not use it. Record it and ask for another container.',
      ),
      s(
        'Dry a sub-sample and keep it over desiccant',
        'About 2 g into a weighing bottle. Dry at the temperature the monograph gives for loss on drying. Cool in a desiccator over silica gel for at least 30 min before weighing.',
        'Constant weight means two weighings 30 min apart agree within 0.5 mg. If not, dry longer. Record the loss on drying — every later weighing is corrected for it.',
        true,
      ),
      s(
        'Determine the melting point',
        'Pack a capillary 2–3 mm deep, heat at 1 °C/min through the expected range. Record first liquid and complete melt. Sumatriptan succinate melts with decomposition, so expect a range rather than a sharp point.',
        'Compare with the certificate of analysis. A range more than 2 °C away from the stated value, or much wider than stated, suggests impurity or a different form. Report it.',
      ),
      s(
        'Run the FTIR spectrum',
        'KBr disc: grind 1–2 mg with about 200 mg of dried KBr, press at 8–10 tonnes. Or ATR: clean the crystal with isopropanol, run a background, press the powder down firmly. Scan 4000–400 cm⁻¹, 16–32 scans, 4 cm⁻¹ resolution.',
        'Identify and write down the principal bands with their assignment: N-H and O-H stretching 3200–3500, aliphatic C-H 2850–3000, the succinate carboxyl C=O near 1700, aromatic C=C 1450–1600, sulfonamide S=O near 1140–1180 and 1320–1350, C-N 1020–1250. The spectrum must match the reference standard or the published spectrum band for band. The USP identification test is an infrared comparison against the reference standard — follow it if you have the standard.',
        true,
      ),
      s(
        'Run the DSC thermogram',
        'Weigh 3–5 mg into an aluminium pan, crimp the lid, empty crimped pan as reference. Heat 25 °C to about 30 °C above the expected melting point at 10 °C/min under nitrogen at 50 mL/min.',
        'Record onset, peak and enthalpy of fusion. A single sharp endotherm means pure crystalline material. Extra peaks mean a solvate, a second polymorph or an impurity — investigate before going on. This thermogram is also the control for the excipient compatibility work.',
        true,
      ),
      s(
        'Record the UV spectrum and fix the analytical wavelength',
        'Make about 10 µg/mL in the medium you will actually use later — simulated nasal fluid, not methanol. Scan 200–400 nm against the same medium as blank. Sumatriptan shows a strong band near 227 nm and a weaker one near 282 nm.',
        'Use the λmax you measure, in your medium, at your pH. Record the whole scan as a figure. The 227 nm band is the sensitive one; the 282 nm band is less sensitive but sits further from excipient absorbance, which can matter later.',
        true,
      ),
      s(
        'Measure the solubility in the vehicle you will use',
        'Add drug in small portions to 1 mL of each medium at 25 °C, shaking between additions, until no more dissolves: water, simulated nasal fluid pH 6.4, phosphate buffer pH 5.5 and 6.4, and 0.1 M HCl.',
        'Work out at once whether your target dose will dissolve. A 10 mg dose in 100 µL needs 100 mg/mL, expressed as the base — more if you are aiming at 20 mg. Sumatriptan succinate is freely soluble in water, so this should be achievable, but confirm it on your own batch before planning anything else.',
        true,
      ),
      s(
        'Check the pH of a concentrated solution',
        'Make the solution at the concentration you intend to formulate and measure its pH before any adjustment.',
        'The succinate salt gives a mildly acidic solution. Knowing where it sits unadjusted tells you how much you will have to move it to reach the 5.5–6.5 the nose tolerates, and how much buffering capacity you will need.',
        true,
      ),
      s(
        'Store the material properly and write the record',
        'Tightly closed, protected from light, at the labelled temperature, opening date on the container. Record appearance, loss on drying, melting range, FTIR bands, DSC onset and enthalpy, λmax and solubilities in the Preformulation section, with the spectra attached as files.',
      ),
    ],
    acceptance:
      'Appearance matches the monograph description and the certificate of analysis.\nFTIR matches the reference standard or published spectrum: every principal band present, none unexplained.\nDSC shows a single endotherm consistent with the certificate.\nλmax within 2 nm of the published value for that medium.\nSolubility in the intended vehicle high enough to deliver the target dose in 100–140 µL.\nLoss on drying within the monograph limit.',
    calculations:
      'Loss on drying (%) = (mass before − mass after) / mass before × 100\n\nSalt-to-base conversion. Sumatriptan succinate has a relative molecular mass of about 413.5; sumatriptan base about 295.4. So 1 mg of base corresponds to roughly 1.40 mg of the succinate salt. Decide once whether your doses are expressed as base or as salt, write it at the top of the batch record, and never mix the two.\n\nApproximate solubility (mg/mL) = mass dissolved (mg) / volume of solvent (mL)\n\nDose that must dissolve = target dose (mg) / spray volume (mL).',
    safety:
      'Read the safety data sheet before opening the container and keep a copy in the laboratory file.\nSumatriptan is a pharmacologically active serotonin receptor agonist. Weigh the powder in a fume hood or balance enclosure; do not raise dust.\nGloves, laboratory coat and safety glasses throughout.\nKBr is hygroscopic and irritant; handle in the hood.\nDSC and melting point apparatus run hot — let them cool before touching.\nSolvent waste collected separately.',
    troubleshooting:
      'FTIR bands broad and ill-defined with a large band near 3400 cm⁻¹ — the KBr or the sample is damp. Dry both and press a fresh disc.\n\nFTIR disc opaque or cracked — too much sample, not enough grinding, or too little pressure. Grind to an impalpable powder; the disc should be nearly transparent.\n\nDSC peak broad or doubled — sample mass too large, heating rate too high, or the pan not sealed so moisture escaped. Repeat with 3 mg at 10 °C/min in a freshly crimped pan.\n\nMelting range far below the certificate — the sample has taken up moisture. Dry it and repeat; if still low, the identity is in doubt.\n\nUV absorbance above 1.0 or the peak is flat-topped — too concentrated. Dilute to bring the peak into 0.2–0.8.\n\nλmax shifts between runs — the pH of the medium is not controlled. Sumatriptan is ionisable; use a properly made buffer and check its pH with a calibrated meter.\n\nThe powder will not go into solution at 100 mg/mL — warm gently to 30–35 °C with stirring and allow more time; if it still will not, check you have the succinate salt and not the base, which is far less soluble.\n\nThe concentrated solution is noticeably acidic — expected for a succinate salt. Note it and plan the pH adjustment; do not be tempted to use a strong buffer, which adds ions that will gel the gellan prematurely.',
    otherRefs:
      'ICH Q6A, specifications and the decision trees on polymorphism and particle size\nThe certificate of analysis supplied with the batch\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics — for why the physicochemistry of the drug drives the formulation choice',
    notes:
      'Keep the original FTIR and DSC data files, not only the pictures. An examiner may ask to see the raw thermogram.\n\nIf no reference standard is available, say so plainly and rely on the certificate of analysis plus your own FTIR, DSC and UV taken together. Three independent techniques agreeing is a reasonable identity argument at master\u2019s level.',
  },
  {
    id: 'hplc-assay',
    name: 'Stability-indicating HPLC assay for sumatriptan',
    stage: 'Preformulation',
    summary: 'The method that can tell intact drug from its degradation products. Needed for the stability study.',
    basedOn:
      'USP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the compendial assay and related-substances conditions; start from these, not from a random paper\nICH Q2(R2) (2023), Validation of analytical procedures — note your library dates this 1994, which is the original Q2A; the R2 revision is 2023\nICH Q14 (2023), Analytical procedure development — for the systematic development and the reporting format',
    duration: 'A week: two days of development, two of forced degradation, two of validation',
    objective:
      'To develop and validate a reversed-phase HPLC method that separates sumatriptan from its degradation products and from the formulation excipients, so that assay and related-substances results in the stability study are defensible.',
    scope:
      'Sumatriptan in the bulk drug, in the gel formulation, in release and permeation samples, and in stressed samples.\n\nYou need this even if UV spectrophotometry is good enough for routine release work. Ultraviolet absorbance cannot tell intact sumatriptan from a degradation product that also absorbs at 227 nm. A stability study assayed only by UV is not stability-indicating and an examiner will say so.',
    materials:
      'Sumatriptan succinate, dried\nAcetonitrile and methanol, HPLC grade\nPotassium dihydrogen phosphate, orthophosphoric acid, triethylamine or 1-octanesulfonate as the monograph requires\nWater, 18.2 MΩ\n0.45 µm and 0.22 µm membrane filters, for mobile phase and samples\nPlacebo gel: gellan, DDM and mannitol at formulation level, no drug\nHydrochloric acid, sodium hydroxide, hydrogen peroxide, for forced degradation',
    equipment:
      'HPLC with a UV or photodiode-array detector and an autosampler\nC18 column, commonly 250 × 4.6 mm, 5 µm — use the column the monograph specifies if it names one\nColumn oven\nDegasser, or an ultrasonic bath for off-line degassing\npH meter, calibrated\nAnalytical balance 0.1 mg\nStability chamber or oven at 60–80 °C, for thermal stress\nPhotostability cabinet, for light stress',
    critical:
      'Follow the monograph first. Develop your own conditions only if the compendial ones do not separate your degradation products or your excipients. Say which you did.\nMobile phase preparation. Make it by weight or by volume consistently, filter through 0.45 µm, degas, and record the exact composition and pH. A 0.1 unit shift in buffer pH moves a basic analyte\u2019s retention noticeably.\nPeak purity. Use the photodiode-array detector to show the sumatriptan peak is spectrally pure in every stressed sample. Resolution alone is not proof.\nColumn equilibration. At least ten column volumes before the first injection, and a system-suitability run before every sequence.\nSample filtration. Prove the filter does not take drug, with the filter you will actually use.',
    steps: [
      s(
        'Start from the compendial conditions',
        'Read the USP Sumatriptan Nasal Spray monograph and set up its mobile phase, column, flow rate, column temperature, injection volume and detection wavelength exactly as written. Detection for sumatriptan is normally near 228 nm.',
        'Run the system-suitability solution the monograph specifies and confirm it passes before you change anything. If it does not pass, the problem is your system, not the method.',
        true,
      ),
      s(
        'Establish system suitability',
        'Six replicate injections of a standard at the working concentration. Record retention time, peak area, tailing factor, theoretical plates and the relative standard deviation of area.',
        'Typical limits: relative standard deviation of area ≤ 2.0 %, tailing factor ≤ 2.0, theoretical plates not less than the monograph figure. Run this before every analytical sequence and keep the printout.',
        true,
      ),
      s(
        'Prepare standards and the sample solution',
        'Stock at 1000 µg/mL in mobile phase or water. Working standards spanning 50–150 % of the test concentration. For the gel, weigh about 1 g, disperse in about 60 mL of diluent, vortex 2 min, sonicate 15 min, cool, make to 100 mL, filter 0.45 µm discarding the first 1 mL.',
        'Confirm the extraction is complete with a placebo spiked at the label concentration, taken through the whole procedure. Recovery below 98 % means the gel is holding drug: extend the sonication or warm gently.',
        true,
      ),
      s(
        'Force the degradation — acid',
        '1 mL of 1000 µg/mL stock plus 1 mL of 0.1 M hydrochloric acid, 60 °C for 1 h. Cool, neutralise with 0.1 M sodium hydroxide, dilute to the working concentration.',
        'Aim for 5–20 % degradation. Less and you have not stressed it; much more and you are looking at secondary products that would never form in a real sample. Adjust strength, temperature or time and repeat until you land in that band.',
        true,
      ),
      s(
        'Force the degradation — alkali, oxidation, heat and light',
        'Alkali: 0.1 M sodium hydroxide, 60 °C, 1 h, then neutralise. Oxidation: 3 % hydrogen peroxide at room temperature, 1–6 h, in the dark. Dry heat: solid drug at 80 °C for 24–48 h. Light: solid and solution exposed to not less than 1.2 million lux hours and 200 W·h/m² near-ultraviolet, with a foil-wrapped dark control alongside.',
        'The dark control is what makes the light arm a photostability test rather than a heat test. Run every arm with an unstressed control carried through the same handling.',
        true,
      ),
      s(
        'Show the method is stability-indicating',
        'Inject every stressed sample. The sumatriptan peak must be resolved from every degradation peak, resolution not less than 2.0 from the nearest one. Check peak purity with the photodiode-array detector across the whole peak.',
        'If a degradation peak co-elutes, change the method — a shallower gradient, a different organic modifier, a different buffer pH, or a longer column — and repeat the whole stress set. Do not proceed with a method that cannot see a degradation product.',
        true,
      ),
      s(
        'Check the mass balance of each stress arm',
        'Assay of remaining sumatriptan plus the total of the degradation peaks, as a percentage of the unstressed control.',
        'Between 95 and 105 % means you are seeing everything. Well below 95 % means a product is not eluting, not absorbing at your wavelength, or is being retained on the column. Extend the run time and look at a second wavelength before you conclude anything.',
        true,
      ),
      s(
        'Specificity against the formulation',
        'Inject the placebo — gellan, DDM and mannitol at formulation concentration, no drug — through the full sample preparation.',
        'No placebo peak at the sumatriptan retention time. DDM is a sugar-based non-ionic surfactant with little absorbance near 228 nm, and mannitol has none, but gellan can give an early unretained peak; confirm it does not interfere.',
        true,
      ),
      s(
        'Linearity',
        'At least six concentrations, 50–150 % of the test concentration, each prepared independently, injected in triplicate.',
        'R² ≥ 0.999, residuals scattered with no curve, intercept small against the test-concentration response. Use Analysis → Statistics bench → Calibration for the regression, LOD and LOQ with their limits.',
        true,
      ),
      s(
        'Accuracy by recovery',
        'Placebo spiked at 80, 100 and 120 % of label claim, three preparations at each level, taken through the complete sample preparation.',
        'Mean recovery 98.0–102.0 % at each level, relative standard deviation ≤ 2.0 %.',
        true,
      ),
      s(
        'Precision',
        'Repeatability: six determinations at 100 %. Intermediate precision: a different day, and if possible a different analyst, column or instrument.',
        'Relative standard deviation ≤ 2.0 % within a day, ≤ 3.0 % between days.',
        true,
      ),
      s(
        'Detection and quantitation limits for the related substances',
        'LOD = 3.3 σ / S, LOQ = 10 σ / S from the calibration data. Confirm the LOQ by injecting at that level six times.',
        'At the LOQ the relative standard deviation should be ≤ 10 % and recovery within 80–120 %. Report the limits as a percentage of the test concentration, which is how the related-substances specification is written.',
      ),
      s(
        'Robustness',
        'Change one thing at a time: flow rate ±10 %, column temperature ±5 °C, mobile phase organic ±2 % absolute, buffer pH ±0.2, a second column of the same type from a different lot.',
        'System suitability must still pass and the assay must not move by more than 2 %. Anything that does move it is a condition to control and to state in the method.',
      ),
      s(
        'Solution stability',
        'Standard and sample held on the autosampler at ambient and in the refrigerator; inject at 0, 8, 24 and 48 h.',
        'This fixes how long a sequence may run. A long release study generates many samples; knowing they hold for 24 h on the autosampler changes how you plan the day.',
      ),
      s(
        'Write the validation report',
        'One table: specificity with the stress results, linearity range and regression, LOD and LOQ, accuracy, repeatability, intermediate precision, robustness, solution stability, system suitability limits. Attach the stressed chromatograms and the peak purity plots.',
        'Save it in Methods & protocols with status Validated. This table goes straight into the methods chapter.',
      ),
    ],
    acceptance:
      'System suitability: relative standard deviation of area ≤ 2.0 % (n = 6), tailing ≤ 2.0, resolution ≥ 2.0 from the nearest degradation peak.\nSpecificity: sumatriptan peak spectrally pure in every stressed sample; no placebo interference.\nForced degradation 5–20 % in each arm, mass balance 95–105 %.\nLinearity R² ≥ 0.999 over 50–150 %.\nAccuracy 98.0–102.0 % at three levels, relative standard deviation ≤ 2.0 %.\nRepeatability ≤ 2.0 %, intermediate precision ≤ 3.0 %.\nLOQ demonstrated, not only calculated.',
    calculations:
      'Assay (%) = (area of sample / area of standard) × (concentration of standard / nominal concentration of sample) × purity of standard × 100\n\nRelated substance (%) = area of the impurity peak / total area of all peaks × 100, or against a diluted standard if the monograph requires that.\n\nMass balance (%) = (assay of remaining drug + total degradation products) / assay of the unstressed control × 100\n\nResolution R = 2(t₂ − t₁) / (w₁ + w₂), with peak widths at the base.\n\nLOD = 3.3 σ / S, LOQ = 10 σ / S.',
    safety:
      'Acetonitrile is flammable, toxic and a serious inhalation hazard. Use it in a ventilated area, never heat it in an open vessel, and collect the waste as halogen-free organic solvent.\nHydrogen peroxide 3 % is an irritant and an oxidiser; keep it away from organics and do not return unused solution to the bottle.\nConcentrated acid and alkali for the stress work: hood, goggles, gloves, and always add acid to water.\nThe photostability cabinet emits ultraviolet — do not look into it.\nNever let a phosphate-buffered mobile phase dry in the system; flush with water then with methanol or acetonitrile and water before shutting down, or the pump seals and the column are ruined.',
    troubleshooting:
      'Peak tailing badly — the basic amine is interacting with residual silanols. Use an end-capped or base-deactivated C18, lower the buffer pH to about 3 where the silanols are protonated, or add an ion-pairing or competing amine as the monograph directs. Tailing on a basic drug is normal and is solved by the mobile phase, not by integration.\n\nRetention time drifts between injections — the column is not equilibrated, the mobile phase is not mixing consistently, or the oven is off. Pre-mix the mobile phase rather than letting the pump proportion it, and give ten column volumes of equilibration.\n\nRetention falls steadily over a week — the buffer is growing microorganisms, or the column is losing bonded phase at low pH. Make the mobile phase fresh every two days and keep the aqueous portion refrigerated.\n\nGhost peaks in the blank — contaminated water, a dirty injector, or carry-over from a concentrated standard. Run a needle wash, inject a blank after the highest standard, and use fresh water.\n\nBaseline noisy at 228 nm — the lamp is aged, the mobile phase has dissolved air, or the acetonitrile is not HPLC grade. Degas properly and check the lamp hours.\n\nForced degradation gives nothing even at 24 h — sumatriptan is reasonably robust. Increase the acid or alkali strength to 1 M, or the temperature to 80 °C, in steps, until you land in the 5–20 % band. Report what it took; a drug that is hard to degrade is itself a result.\n\nOxidative stress destroys everything at once — hydrogen peroxide is aggressive. Drop to 0.3 % and shorten the time.\n\nA degradation peak co-elutes with the drug and peak purity fails — this is the one failure you must not work around. Change the separation and repeat the whole stress set.\n\nMass balance below 90 % in the alkali arm — a product that does not absorb at 228 nm. Look at 210 nm and at the photodiode-array contour plot, and extend the run time; something is eluting late.\n\nThe gel blocks the column — incomplete filtration. Filter through 0.45 µm and then 0.22 µm, use a guard column, and replace the guard regularly. Gellan will shorten column life; budget for it.',
    otherRefs:
      'USP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — for the drug substance\nICH Q1A (R2), Stability testing — for the stress conditions the method has to cover\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S.',
    notes:
      'Do the forced degradation before the validation, not after. There is no point validating a method that turns out not to separate a degradation product.\n\nIf you have no HPLC, say so plainly and use the validated UV method for assay, with the limitation stated: the stability data are then total-chromophore data, not stability-indicating. That is an honest limitation; a silent one is not.',
  },
  {
    id: 'gellan-only',
    name: 'Low-acyl gellan on its own: hydration, clarity, flow and whether it sets',
    stage: 'Preformulation',
    summary: 'The polymer before any drug is near it. Every later result is read against these numbers.',
    basedOn:
      'Kirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — the hot hydration step, and why an under-heated solution never gels properly\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — why a fresh solution keeps changing for hours and must stand overnight\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — the concentration range worth looking at for a nasal spray\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — what "sprayable" means in numbers\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH window the solutions are held in',
    duration: 'Two days per ladder: one to make the solutions, one to read them after standing',
    objective:
      'To find out what low-acyl gellan gum does on its own, across a ladder of concentrations, before any drug or enhancer is added: how it hydrates, what it looks like, how it pours, whether it will leave a spray pump, and whether it sets when simulated nasal fluid is added. These are the baseline observations every later formulation result is compared against.',
    scope:
      'Low-acyl (deacetylated) gellan gum in distilled water, usually 0.1 to 0.8 % w/v, with no drug, no enhancer, no mannitol and no buffer. One lot of polymer at a time.\n\nDo this before the first real formulation batch. If the polymer behaves differently from what is written here, every formulation built on it will behave differently too, and you will not know why unless you have this baseline. It also tells you which concentrations are worth putting into the design of experiments, which saves a whole round of batches.',
    materials:
      'Low-acyl (deacetylated) gellan gum — supplier, grade, lot number and certificate of analysis recorded\nWater, freshly distilled or 18.2 MΩ — never tap water, which carries calcium and will gel the solution as you make it\nSimulated nasal fluid, freshly made, for the setting check\nCalcium chloride dihydrate, for the calcium ladder if you run one\nDilute hydrochloric acid and sodium hydroxide, for the pH check only\n\nDeliberately not present: any divalent cation, any buffer salt, any preservative. The point of this procedure is the polymer and nothing else.',
    equipment:
      'Hot plate stirrer with a thermometer or thermocouple in the liquid itself\nWater bath at 90 °C as a gentler alternative\nBeakers 100–250 mL, watch glasses to cover them\nAnalytical balance 0.1 mg\npH meter, calibrated that day\nViscometer or rheometer with a small-sample adapter\nGlass test tubes with caps, water bath at 34 °C, stopwatch\nThe spray device you intend to use, or a syringe with a needle of comparable bore\nCamera or phone, for the photographs',
    critical:
      'Hydration temperature. Low-acyl gellan needs about 90 °C held for 30–45 min (Kirchmajer et al. 2014). The hot plate setting is not the liquid temperature; put the thermometer in the liquid.\nHow the powder goes in. Sprinkled slowly onto the shoulder of a vortex, never tipped in. A lump with a gelled skin and a dry centre never dissolves.\nWater quality. Distilled water only. Tap water has enough calcium to start gelling the solution in the beaker.\nStanding overnight. Gellan keeps ordering for hours after it is made (Tavagnacco et al. 2023). A viscosity read on a fresh solution will not reproduce tomorrow.\nEvaporation. Keep the beaker covered and make up to volume at the end, or your concentrations are wrong.\nOne lot at a time, named in every record. Two lots of "0.4 % gellan" are not the same solution.',
    steps: [
      s(
        'Write down exactly what polymer you have',
        'Supplier, product name, grade (low-acyl / deacetylated), lot number, the certificate of analysis figures, and the loss on drying if you can measure it. Put it in Materials so every batch can point back to it.',
        'If the label does not say low-acyl or deacetylated, stop and find out. High-acyl gellan makes soft, elastic gels and behaves completely differently; nothing in this project is written for it.',
        true,
      ),
      s(
        'Decide the ladder of concentrations',
        'A sensible start is 0.1, 0.2, 0.3, 0.4, 0.5, 0.6 and 0.8 % w/v, 50 mL of each. Robinson et al. (2021) and Mahdi et al. (2015) work around the low end of this range for sprayable systems.',
        'Seven solutions is a long day. If time is short, run 0.2, 0.4 and 0.6 first and fill the gaps once you know roughly where the change happens.',
      ),
      s(
        'Hydrate each concentration at 90 °C',
        'Distilled water to about 80 % of final volume, covered, heated to 90 ± 2 °C. Sprinkle the weighed gellan onto the shoulder of the vortex over two to three minutes, then hold at 90 °C for 30–45 min with stirring.',
        'Hold a sample to the light before you take it off the heat: clear, with no fibres and no fish-eyes. Still hazy after 45 min, give it another 15. Persistent haze after an hour means either the temperature never reached 90 °C or the grade is not what the label says.',
        true,
      ),
      s(
        'Cool, make to volume, and let it stand overnight',
        'Cool with gentle stirring to room temperature, make up to the final volume with distilled water, transfer to a capped container, and leave it undisturbed overnight at room temperature out of the light.',
        'Nothing is measured today. A solution read on the day it was made gives a number you cannot reproduce (Tavagnacco et al. 2023).',
        true,
      ),
      logs(
        s(
          'Look at each solution and write down what you see',
          'The next morning, before touching anything: colour, clarity against a black and a white background, bubbles, anything floating or settled, and whether it looks the same as it did last night. Photograph each one against the same background with the same lighting. Then measure the pH.',
          'A clear, faintly straw-coloured solution with no visible fibres. Haze, specks or a skin means the hydration step failed and that concentration has to be remade. A gel in the bottle means a cation got in: check your water.',
        ),
        GELLAN_HYDRATION,
      ),
      logs(
        s(
          'Measure how it pours and how thick it is',
          'Viscosity at 25 °C, three readings per solution, same spindle and speed throughout so the ladder is comparable. Record the spindle and the speed. Then pour each solution from one beaker to another and write down in plain words what it looked like — thin like water, syrupy, stringy, stays as a lump.',
          'Report the ladder as a curve of viscosity against concentration. The curve usually turns sharply upward somewhere in the middle; that bend is the most useful single thing this procedure produces, because the concentration just below it is where a sprayable formulation lives.',
          true,
        ),
        GELLAN_FLOW,
      ),
      s(
        'Put each one through the actual device',
        'Load the spray pump you intend to use, prime it, and fire several actuations. Note whether it sprays as a plume, comes out as a stream, or does not come out at all. If you do not have the device yet, use a syringe with a needle of similar bore and say so in the record.',
        'A solution that will not leave the pump is not a candidate, however good its gelation looks. Mark it as out and say why. Keep the record anyway: the upper limit of the usable range is a result in its own right.',
      ),
      logs(
        s(
          'See whether it sets when nasal fluid is added',
          'In a test tube at 34 °C, add simulated nasal fluid to the solution at the ratio you intend to test — start at 1 part solution to 0.2 parts fluid, which is nearer what the nose can actually supply than the 1:1 used in much of the literature. Mix once, gently, then leave it. Turn the tube over after 30 s and again after 2 min.',
          'Grade what you see: no change, thickened, soft gel, firm gel that holds when inverted. Photograph the inverted tube. A concentration that will not set at a realistic ratio is not usable, no matter how well it sets at 1:1.',
          true,
        ),
        GELLAN_SETS,
      ),
      s(
        'Repeat the key concentrations on a second lot',
        'Take the two or three concentrations you are interested in and make them again from a different lot of polymer, or at least on a different day from a fresh weighing.',
        'If the two runs disagree by more than a little, you have a polymer or a technique problem, and you must find out which before any formulation work starts. Lot-to-lot variation in a natural polysaccharide is normal and is worth a paragraph in the thesis.',
      ),
      s(
        'Choose the working range and write down why',
        'From the viscosity curve, the spray test and the setting test, state the range of gellan concentrations that both sprays and sets, and name the concentration you will take forward as the centre point of the design of experiments.',
        'Write the reasoning in the notes while it is fresh: which concentration failed on which test, and what the deciding observation was. This paragraph goes almost unchanged into the thesis.',
      ),
    ],
    acceptance:
      'Every concentration made is clear, with no fibres and no fish-eyes, or is recorded as a failed preparation and remade.\nViscosity measured after overnight standing, three readings each, relative SD under 10 %.\nA viscosity-against-concentration curve with an identifiable bend.\nAt least one concentration that both leaves the spray device and forms a gel at a realistic formulation-to-fluid ratio.\npH of every solution recorded, and all within about half a unit of each other.\nPhotographs of every solution and of every inverted tube, taken the same way.\nA stated working range with the reasoning written down.',
    calculations:
      'Concentration: % w/v = grams of gellan per 100 mL of final solution. Weigh the polymer, make to volume; do not weigh the water.\n\nMean and SD of the viscosity readings are worked out for you in the Gellan solutions section.\n\nIf you run a calcium ladder, the critical cation concentration is the lowest calcium concentration at which the tube holds when inverted. Report it in mM, and compare it with the roughly 2 mM calcium of nasal fluid: the formulation must set below that figure.\n\nCorrect the weighed mass for loss on drying if it is more than about 1 %: mass to weigh = target mass ÷ (1 − loss on drying as a fraction).',
    safety:
      'Hot liquid at 90 °C on a stirrer: heat-resistant gloves, and never carry an uncovered beaker across the laboratory.\nGellan powder is a fine dust that is slippery when wet. Clean spills immediately; a gellan film on a floor is genuinely dangerous.\nCalcium chloride is an irritant and gives off heat when it dissolves.\nGellan solutions go down the drain with plenty of water. Do not pour a thick solution into a sink without flushing: it sets in the trap.',
    troubleshooting:
      'Lumps with a dry centre (fish-eyes) — the powder went in too fast or the vortex was too slow. They never dissolve. Discard and remake, sprinkling over three minutes.\n\nThe solution is hazy after an hour at 90 °C — check the thermometer is in the liquid, not the hot plate display. If the temperature was right, the grade may be partly acylated; check the certificate of analysis and the lot.\n\nIt gelled in the beaker while cooling — a divalent cation got in. Distilled water only, clean glassware rinsed with distilled water, no calcium-containing anything on the bench.\n\nThe viscosity drifts while you measure — the solution is still ordering, or the spindle is shearing it. Let the reading settle, use the same spindle and speed for everything, and if the numbers keep falling, say so: gellan solutions are shear-thinning and partly thixotropic.\n\nToday’s numbers do not match yesterday’s on the same solution — the first set was measured too soon after preparation, or the sample has lost water. Cover everything and read at a fixed time after making.\n\nIt sets at 1:1 with nasal fluid but not at 1:0.2 — that is the real answer, and it means this concentration is too low. Go up the ladder rather than changing the ratio to something flattering.\n\nThe pH of the solutions drifts upward over days — gellan solutions are weakly acidic and unbuffered. Record it, and remember that the formulation will be pH-adjusted anyway.',
    otherRefs:
      'Diryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), Rheological characterisation of in situ gelling systems\nBakhrushina, E.O. et al. (2024), In situ gels as nasal drug delivery systems',
    notes:
      'This is the cheapest procedure in the whole project and the one that saves the most time later. Two days of work here removes a round of failed formulation batches.\n\nThe figure to aim for: viscosity against gellan concentration, with the points that sprayed marked one way and the points that did not marked another, and the setting result beside each. One graph that answers "which concentrations are even possible".\n\nKeep every photograph. A reader who has never seen a gellan solution will understand the sol-to-gel change from one picture of an inverted tube far better than from a paragraph.',
  },
];

export const FORMULATION: ProcedureTemplate[] = [
  {
    id: 'snf',
    name: 'Simulated nasal fluid: preparation and use',
    stage: 'Formulation',
    summary: 'The fluid that triggers your gel. Make it right or every gelation result is meaningless.',
    basedOn:
      'Zhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the composition, and the case for adding the proteins\nJug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — where the fluid is used and what it has to represent\nHernandez, A.K. et al. (2025), Intranasal pH and olfactory function among healthy adults — the pH to set it to',
    duration: 'One hour, but make it the day you use it',
    objective:
      'To prepare a simulated nasal fluid of defined composition and pH, used to trigger gelation, as the release medium, and as the donor medium in permeation work.',
    scope:
      'Every experiment where the formulation meets nasal fluid.\n\nThis is the single most under-reported method in the in situ gel literature and it is the one that decides your results. Low-acyl gellan gels because of the cations in this fluid. Change the calcium and the gel strength changes with it. Write down exactly what you used.',
    materials:
      'Sodium chloride, potassium chloride, calcium chloride dihydrate, analytical grade\nWater, freshly distilled or 18.2 MΩ\nFor the fuller fluid: mucin (porcine gastric, type II), bovine serum albumin, lysozyme\nDilute hydrochloric acid and sodium hydroxide',
    equipment:
      'Analytical balance 0.1 mg\nClass A volumetric flasks\npH meter calibrated that day with buffers bracketing pH 6.4\nMagnetic stirrer\n0.45 µm filtration setup\nAmber bottles',
    critical:
      'Calcium is the trigger. Weigh calcium chloride dihydrate accurately; it is deliquescent, so a bottle left open absorbs water and the real calcium content falls. Keep it closed and in a desiccator.\nOrder of addition: calcium last, into a large volume, with stirring.\npH. Nasal surface pH in healthy adults sits around 5.5 to 6.5 (Hernandez et al. 2025). Choose one value, cite it, and keep it.\nFreshness. Make it the day you use it unless preserved.',
    steps: [
      s(
        'Decide which fluid you are making and record it',
        'Simple ionic fluid: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate. Physiologically relevant fluid: the same ions plus mucin, albumin and lysozyme, following Zhao, Le et al. (2025).',
        'Use the simple fluid for routine gelation and release work. Use the fuller fluid at least once, for the key release or permeation experiment, and compare — a difference between the two is a genuine finding and shows you thought about it.',
        true,
      ),
      s(
        'Weigh the salts',
        'For 1 L: 7.45 g sodium chloride, 1.29 g potassium chloride, 0.32 g calcium chloride dihydrate. Record the exact masses.',
        'Check the hydration state on the bottle. Calcium chloride comes anhydrous, dihydrate and hexahydrate, and using the wrong one changes the calcium concentration by up to a factor of two — which, for an ion-activated gel, changes the whole result.',
        true,
      ),
      s(
        'Dissolve in order',
        'Into about 800 mL of water, sodium chloride and potassium chloride, stirred until clear. Then the calcium chloride slowly, in portions, with the stirrer running.',
        'The solution must stay completely clear. Cloudiness means precipitation — start again, adding the calcium more slowly into a larger volume.',
        true,
      ),
      s(
        'Adjust the pH',
        'To your chosen value, commonly 6.4, with dilute hydrochloric acid or sodium hydroxide added dropwise. Record how much you added.',
        'Let the reading settle for a full minute before adjusting again.',
        true,
      ),
      s(
        'Make to volume, filter and label',
        'To 1 L. Filter through 0.45 µm for release and permeation work. Label with composition, pH, date and initials.',
        'Never use an unlabelled bottle of clear liquid for a gelation experiment. It is the commonest avoidable mistake in this field.',
      ),
      s(
        'For the fuller fluid, add the proteins now',
        'Typically mucin 2 mg/mL, albumin 0.76 mg/mL, lysozyme 0.26 mg/mL. Sprinkle the mucin onto the surface of the stirred fluid and leave it to hydrate at least 2 h.',
        'Do not tip the mucin in; it clumps into lumps that never disperse. Protein fluid cannot be filtered at 0.45 µm without losing the protein — make it fresh, use it the same day, keep it refrigerated between uses.',
      ),
      s(
        'Equilibrate before use',
        'Bring to the experiment temperature — 34 °C for the nasal cavity — before adding it to the formulation.',
        'Cold fluid chills the formulation and slows the gelation you are trying to measure. Check with a thermometer in a dummy vial.',
        true,
      ),
      s(
        'Record a certificate for each batch',
        'Composition, exact masses, measured pH, volume, date, operator. Keep it in Methods & protocols and reference the batch in every experiment that uses it.',
      ),
    ],
    acceptance:
      'Clear, colourless, no precipitate after standing 1 h.\npH within 0.1 units of target.\nNo cloudiness or growth on the day of use.\nProtein fluid uniformly dispersed, no visible mucin lumps.\nCalculated calcium concentration about 2.2 mmol/L.',
    calculations:
      'Ion concentrations for the thesis table:\nSodium chloride 7.45 g/L → Na⁺ ≈ 127 mmol/L\nPotassium chloride 1.29 g/L → K⁺ ≈ 17 mmol/L\nCalcium chloride dihydrate 0.32 g/L (M = 147.0) → Ca²⁺ ≈ 2.2 mmol/L\n\nOsmolality ≈ the sum of the ion concentrations, roughly 290 mOsm/kg — close to isotonic, as it should be. Calculators → Tonicity checks your own figures.\n\nThe calcium figure is the one that matters: it is what crosslinks the gellan, and it is what you would vary if you wanted to test the sensitivity of your gel to a patient with drier or wetter mucosa.',
    safety:
      'Calcium chloride releases heat as it dissolves — add it slowly and do not hold the flask.\nMucin is a fine protein powder; weigh it in the hood.\nIf you use sodium azide as preservative, note it is highly toxic and forms explosive azides in drains — better to make the fluid fresh and leave it out.',
    troubleshooting:
      'Cloudy on adding calcium — added too fast, or into too small a volume. Add it last, slowly, into at least 80 % of the final volume.\n\npH drifts up overnight — carbon dioxide loss or a poor seal. Make it fresh and check the pH immediately before use.\n\nMucin sits in lumps — added too fast. Sprinkle onto a stirred surface, leave 2 h, refrigerate overnight. Never heat it; mucin denatures.\n\nThe gel forms well in one batch of fluid and poorly in the next — the calcium chloride has absorbed moisture, so you are weighing water. Dry the reagent or use a fresh bottle, then run the gelation test on both batches side by side to show the difference. That comparison is worth keeping as a figure.\n\nCloudy after a day in the refrigerator — microbial growth, or calcium carbonate from absorbed carbon dioxide. Make it fresh.',
    otherRefs:
      'Zhao, S., Zhao, Y. et al. (2025), Evaluation of drug permeability across ex vivo nasal mucosa\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on mucociliary clearance — for how much fluid is really there and how fast it moves',
    notes:
      'Make a large batch of the simple fluid and use it for everything routine, so results are comparable across months of work.\n\nState the exact composition in the thesis methods. "Simulated nasal fluid" with no composition given is not a method.',
  },
  {
    id: 'ddm',
    name: 'Dodecyl maltoside: handling, concentration and the micelle check',
    stage: 'Formulation',
    summary: 'The enhancer that makes a hydrophilic drug cross the mucosa. Get the concentration right and justify it.',
    basedOn:
      'Krieter, P. et al. (2019), Enhanced intranasal absorption of naltrexone by dodecyl maltopyranoside — the enhancer concentration and the size of effect to expect\nLipton, R.B. et al. (2019), DFN-02, sumatriptan 10 mg nasal spray with permeation enhancer, for the acute treatment of migraine — the marketed sumatriptan-plus-DDM product your formulation is modelled on\nMunjal, S. et al. (2017), Long-term safety and tolerability of DFN-02 — the evidence that repeated DDM exposure in the nose is tolerated\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers: in vitro and in vivo characterization — the mechanism and the concentration dependence',
    duration: 'Half a day, plus the surface tension measurements',
    objective:
      'To fix and justify the concentration of dodecyl maltoside in the formulation, to confirm it is above its critical micelle concentration in the actual vehicle, and to establish that it is compatible with low-acyl gellan.',
    scope:
      'The enhancer alone, the enhancer in the vehicle, and the enhancer with gellan.\n\nWhy this deserves its own procedure: DDM is the component that makes the formulation work. Sumatriptan is hydrophilic with a log P below about 1, and its nasal bioavailability without an enhancer is modest. DDM is the enhancer in the marketed DFN-02 product, where 10 mg of sumatriptan is delivered in 100 µL with DDM. It is non-ionic, so unlike a cationic preservative it does not precipitate the anionic gellan — that compatibility is one of the main reasons this excipient set works together, and it is worth proving rather than assuming.',
    materials:
      'n-Dodecyl-β-D-maltopyranoside (DDM), record supplier, purity and batch\nLow-acyl gellan gum\nSumatriptan succinate\nMannitol\nWater, 18.2 MΩ\nSimulated nasal fluid',
    equipment:
      'Tensiometer (Du Noüy ring or Wilhelmy plate), or a drop-shape analyser; a stalagmometer will do at a push\nAnalytical balance 0.1 mg\nConductivity meter, as an alternative route to the micelle concentration\nUV spectrophotometer\nMagnetic stirrer, volumetric glassware\nDynamic light scattering instrument, if available, for micelle size',
    critical:
      'DDM is hygroscopic and waxy. Keep it dry and closed; weigh it quickly. A damp sample weighs water.\nConcentration above the critical micelle concentration, but no higher than it needs to be. The enhancing effect and the irritation both rise with concentration, so the concentration is a safety decision as much as an efficacy one.\nClean glassware for surface tension work. A trace of detergent from washing-up ruins every reading. Rinse with chromic-free cleaner, then copiously with distilled water, and never with soap.\nTemperature. Surface tension and the micelle concentration both move with it; hold 25 °C and state it.\nMeasure in the real vehicle. The micelle concentration in water is not the micelle concentration in a salty, polymer-containing vehicle.',
    steps: [
      s(
        'Fix the concentration range to test, with its justification',
        'The marketed sumatriptan product uses DDM at around 0.2 % w/v with a 10 mg dose in 100 µL (Lipton et al. 2019; Munjal et al. 2017). Krieter et al. (2019) used a comparable level with naltrexone. Test a range around that — for example 0.05, 0.1, 0.2 and 0.5 % w/v — rather than fixing one value by copying.',
        'Write the justification into the batch record now, with the references. "0.2 % was used" is not a justification; "0.2 % is the level in the marketed DDM-containing sumatriptan spray, and was confirmed above the micelle concentration in our vehicle" is.',
        true,
      ),
      s(
        'Measure the critical micelle concentration in water',
        'A dilution series spanning roughly 0.001 to 0.1 % w/v. Measure surface tension at 25 °C, three readings each, allowing the surface to age for the time your instrument specifies.',
        'Plot surface tension against log concentration. Two straight lines meeting: the break is the critical micelle concentration. For DDM in water this is a low figure — of the order of 0.01 % w/v — so any formulation level around 0.2 % is comfortably above it. Confirm that on your own material rather than quoting it.',
        true,
      ),
      s(
        'Repeat in the actual vehicle',
        'The same series made up in the vehicle: mannitol at formulation level, at formulation pH, with and without gellan.',
        'Salts and polymers lower the micelle concentration. The number that matters is the one in your vehicle, not in water. Report both and discuss the shift.',
        true,
      ),
      s(
        'Check DDM against gellan for incompatibility',
        'Add DDM solution slowly to a stirred 0.3 % w/v gellan solution at room temperature and look for haze, stringiness or precipitate. Leave overnight and look again.',
        'DDM is non-ionic, so no electrostatic complexation is expected — this is exactly the advantage it has over a cationic preservative such as benzalkonium chloride, which does complex gellan. Confirm it rather than assume it, and keep the result; it is a strong justification for the excipient choice.',
        true,
      ),
      s(
        'Check the effect of DDM on the gellan sol–gel behaviour',
        'Measure viscosity at 25 °C and the gel formed on contact with simulated nasal fluid, with and without DDM at each test concentration.',
        'A surfactant can soften a polymer network. If viscosity or gel strength falls noticeably with DDM in, you have a formulation interaction to design around — raise the gellan to compensate, and report the trade-off. This is exactly the kind of interaction a Box-Behnken design is for.',
        true,
      ),
      s(
        'Check DDM does not interfere with the assay',
        'Scan a DDM solution at formulation concentration 200–400 nm, and inject it on the HPLC.',
        'DDM is a sugar-based surfactant with little absorbance near 227 nm, but it can raise the baseline and can affect filtration recovery. Confirm both here rather than discovering it mid-study.',
        true,
      ),
      s(
        'Measure micelle size, if you have light scattering',
        'DDM at formulation concentration in the vehicle, filtered through 0.22 µm, at 25 °C.',
        'Useful supporting data and quick to obtain if the instrument is there. Not essential; say so if you do not have it.',
      ),
      s(
        'Record the handling rules for the laboratory',
        'Store DDM dry and closed, ideally refrigerated. Weigh quickly. Make stock solutions fresh weekly and keep them refrigerated. Do not shake solutions harder than necessary — a surfactant solution foams and the foam carries drug.',
        'Write these on the batch record. The foaming point in particular catches people out when making the final formulation.',
        true,
      ),
      s(
        'Fix the concentration and write the justification into the formula',
        'One concentration, with the micelle result, the gellan compatibility result, the effect on gel strength and the references that support the level.',
        'Everything downstream — permeation, in vivo, safety — is about this number. It should be defensible in one paragraph.',
        true,
      ),
    ],
    acceptance:
      'A clear break in the surface tension plot giving a critical micelle concentration, with the formulation level comfortably above it.\nNo haze, stringiness or precipitate when DDM is added to gellan, at time zero or after 24 h.\nGel strength and gelation behaviour with DDM present still meeting the formulation targets.\nNo assay interference at the chosen concentration.\nThe chosen concentration justified in writing against the published levels for nasal DDM products.',
    calculations:
      'Critical micelle concentration: the intersection of the two straight lines on a plot of surface tension against log concentration. Fit each limb by least squares and solve for the intersection rather than reading it off by eye — Analysis → Statistics bench → Correlation will give you both fits.\n\nPercentage w/v = mass (g) / volume (mL) × 100. DDM has a relative molecular mass of about 511, so 0.2 % w/v is roughly 3.9 mmol/L.\n\nSurface excess and area per molecule, if you want them, from the Gibbs adsorption equation using the slope of the pre-micellar limb. Optional, but it makes the surface tension work into a proper physical chemistry section rather than a single number.',
    safety:
      'DDM is a surfactant: avoid skin and eye contact, and do not raise the dust when weighing.\nSurfactant solutions foam; spills are slippery and spread. Wipe immediately.\nThe tensiometer ring or plate is platinum and delicate — flame it as the instrument requires and do not bend it.\nDispose of surfactant solutions as chemical waste; they are not harmless down the sink in quantity.',
    troubleshooting:
      'Surface tension readings scatter and there is no clear break — almost always contaminated glassware. Wash without detergent, rinse many times with distilled water, and repeat. This is the single commonest failure in this measurement.\n\nSurface tension of pure water does not read about 72 mN/m at 25 °C — the instrument is out of calibration or the ring is dirty. Fix that before measuring anything else.\n\nReadings drift downwards with time — the surface is still ageing, or something is leaching from the vessel. Allow the ageing time the instrument specifies and use glass, not plastic.\n\nThe micelle concentration in the vehicle comes out far below the water value — expected; salt screens the head groups. Report both and explain.\n\nGellan plus DDM goes slightly hazy — check whether the gellan alone is hazy at that concentration first. If it is only hazy together, lower the DDM and look again; if it persists, you have a real interaction and should report it.\n\nThe formulation foams badly while being made — stir slowly and avoid splashing, and let it stand to clear. Foam carries drug to the surface, so a foamy batch may be inhomogeneous: check the content at top and bottom before using it.\n\nGel strength falls when DDM goes in — raise the gellan concentration and re-test, and report the compensation. This is a genuine formulation finding, not a failure.\n\nDDM has gone sticky in the jar — moisture. Dry it in a desiccator and weigh quickly; if it has deliquesced, use a fresh container.',
    otherRefs:
      'Keller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges — enhancers and what they cost in tolerability\nTratnjek, L. et al. (2021), In vitro ciliotoxicity and cytotoxicity testing of repeated chronic exposure — the safety work that must accompany an enhancer\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics — on enhancer-containing nasal products',
    notes:
      'The concentration you fix here should be a factor in the design of experiments, not a constant, unless you have a reason to fix it. Gellan concentration, DDM concentration and pH are a natural three-factor design, with gel strength, viscosity, permeation flux and ciliary beat frequency as the responses — efficacy and safety together, which is a stronger design than efficacy alone.\n\nThe tolerability evidence from Munjal et al. (2017) is the reason an enhancer is acceptable here at all. Cite it when you justify including one; an enhancer with no safety argument is the weakest part of many formulation theses.',
  },
  {
    id: 'gel-screening',
    name: 'Gelation screening: which gellan concentration sets on nasal fluid, and how fast',
    stage: 'Formulation',
    summary: 'A grid of concentrations against realistic amounts of nasal fluid, graded, timed and photographed.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the sol-to-gel screening approach\nDiryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics — the timing of the transition and what counts as fast\nZhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the triggering fluid and its calcium content\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — the balance between spraying and setting\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — holding the pH constant across the grid',
    duration: 'One long day for the grid, plus a second day if you add the calcium ladder',
    objective:
      'To find, for each gellan concentration, whether the solution gels when it meets simulated nasal fluid, at what ratio of formulation to fluid, how quickly, how firm the gel is, and the lowest cation concentration that will trigger it — so that the formulation can be designed to stay liquid in the bottle and set where it lands.',
    scope:
      'Gellan solutions from the concentration ladder, with no drug and no enhancer, tested against freshly made simulated nasal fluid and against a calcium chloride ladder, at 34 °C.\n\nThe whole point is the pair of opposite requirements: it must not gel in the container, and it must gel on the mucosa. A screening grid answers both at once, which a single 1:1 gelation test does not. Much of the published work mixes formulation and fluid 1:1; the nose cannot supply that much liquid, so the useful column of the grid is the one with far less fluid.',
    materials:
      'Gellan solutions across the concentration ladder, made and stood overnight as in the polymer procedure\nSimulated nasal fluid, made that morning: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate, pH 6.4 (Zhao, Le et al. 2025)\nCalcium chloride dihydrate, for a separate ladder of 0.5 to 10 mM\nDistilled water\nDye for photography, only if it does not interfere — note it if you use one',
    equipment:
      'Water bath or incubator at 34 ± 1 °C, with a thermometer in it\nGlass test tubes with caps, in a rack that fits the bath\nStopwatch, and a second one if you are timing more than one tube\nPositive-displacement pipettes for the viscous solutions\npH meter, calibrated that day\nRheometer with a temperature-controlled plate, if you have access to one\nCamera on a stand, with a fixed background and fixed lighting',
    critical:
      'The ratio of formulation to fluid. This is the variable most often got wrong. Test a realistic one, not only the convenient 1:1.\nTemperature. 34 °C is nasal mucosal temperature, not 37 °C. Equilibrate the tubes before mixing, not after.\nFresh simulated nasal fluid. Calcium comes out of solution on standing; fluid made last week has less calcium than the label says and will under-trigger the gel.\nMixing. One gentle inversion. Vigorous mixing breaks the forming network and the timing becomes meaningless.\nWhen the stopwatch starts. At the moment the fluid touches the solution, not when mixing stops. Say in the record which you did.\nThe same grader for the whole grid. Visual grading is subjective; one person grading everything is more consistent than three people with a written scale.',
    steps: [
      s(
        'Make the simulated nasal fluid fresh and check it',
        'Dissolve the salts in distilled water in the order given, make to volume, adjust to pH 6.4 and record the figure. Label it with the time it was made.',
        'Any haze or precipitate means the calcium has come out and the fluid will not trigger properly. Remake it. Do not filter it clear and use it anyway: the calcium is the active ingredient here.',
        true,
      ),
      s(
        'Lay the grid out on paper first',
        'Concentrations down the side (0.2, 0.3, 0.4, 0.5, 0.6 % w/v), ratios across the top (1:1, 1:0.5, 1:0.2 formulation to fluid). Decide how many tubes that is, label every tube before you start, and plan the order so the tubes you most care about are not the last ones done.',
        'Fifteen tubes is a long session. If that is too many, cut the ratios rather than the concentrations: the concentration ladder is what you need for the design of experiments.',
      ),
      s(
        'Equilibrate everything at 34 °C',
        'Tubes of gellan solution and the bottle of nasal fluid both in the bath for 20 min before the first mixing, with a thermometer in the bath, not the room.',
        'Check with the thermometer that the bath is at 34 ± 1 °C and that the liquid inside a tube has reached it. A cold tube gels differently and will spoil the whole column.',
        true,
      ),
      logs(
        s(
          'Time the transition by tube inversion',
          'Add the fluid down the side of the tube, start the stopwatch as it touches, invert the tube once gently, then stand it up. From then on, turn the tube over briefly every 10 s and record the time at which the contents no longer flow.',
          'Under 30 s is the target for a nasal spray (Diryak et al. 2018 for why fast matters). Anything over about two minutes will have been cleared from the nose before it sets. Three tubes per cell of the grid; one tube is an anecdote.',
          true,
        ),
        GEL_TIME,
      ),
      logs(
        s(
          'Grade how strong the gel is, and photograph it',
          'With the same person grading throughout: no gel / thickened / soft gel / firm gel that holds when inverted / very firm and brittle. Photograph every tube inverted, against the same background, with the tube label in shot.',
          'A very firm, brittle gel is not a better result than a firm one. A gel that cracks will not stay spread over the mucosa. Note anything brittle or crumbly as a warning rather than a success.',
        ),
        GEL_GRADE,
      ),
      logs(
        s(
          'Find the lowest calcium concentration that triggers it',
          'A separate ladder: calcium chloride solutions from 0.5 to 10 mM, added to each gellan concentration at a fixed ratio at 34 °C. The lowest concentration at which the tube holds when inverted is the critical cation concentration.',
          'Compare it with the roughly 2 mM calcium of nasal fluid. The formulation must set below that figure, with a margin. A concentration that needs 6 mM will not set reliably in a nose, whatever the 1:1 test with nasal fluid suggested.',
          true,
        ),
        CATION_THRESHOLD,
      ),
      s(
        'Check the solutions do not set on their own',
        'Keep one capped tube of each concentration at 25 °C and one at 40 °C, with no fluid added, and look at them at 24 h and at 7 days.',
        'Any thickening or gelling with no trigger means the solution will thicken in the bottle. That concentration is not usable as it stands, and you should find out whether it is the water, the glassware or the polymer before going on.',
        true,
      ),
      s(
        'Repeat the two most promising cells on the real device',
        'Spray onto a glass slide or a membrane held at 34 °C, then drop nasal fluid onto the sprayed film and watch. A tube is not a nose, and a sprayed film has a much larger surface for the fluid to reach.',
        'The sprayed film should set visibly within seconds. If it sets in the tube but not as a film, say so: it means the test geometry was flattering the formulation.',
      ),
      s(
        'Plot the grid and choose the concentration to take forward',
        'Gelation time against gellan concentration, one line per ratio. Mark the cells that did not gel and the cells that gelled in the bottle. The usable window is between the two.',
        'State the chosen concentration and the two either side of it: those three become the low, centre and high levels of the gellan factor in the design of experiments. Write the reasoning down now, while the tubes are still in front of you.',
      ),
    ],
    acceptance:
      'Simulated nasal fluid made that morning, clear, at pH 6.4 ± 0.1.\nEvery cell of the grid run in triplicate, with the relative SD of the gelation time under 20 %.\nAt least one gellan concentration that gels within 30 s at a realistic formulation-to-fluid ratio.\nNo concentration taken forward that thickened on its own at 25 or 40 °C over 7 days.\nA critical cation concentration below the calcium of nasal fluid, with a margin.\nEvery tube photographed inverted, with its label in shot.\nA plotted grid and a stated choice of concentration with the reasoning recorded.',
    calculations:
      'Gelation time: mean and SD of the three tubes per cell, worked out for you in the Gelation time section.\n\nCritical cation concentration: the lowest calcium concentration at which the tube holds when inverted. Report in mM. If you want it as a percentage, 1 mM calcium chloride dihydrate is 0.0147 % w/v.\n\nRatio: write it as parts, e.g. 1:0.2, and give the actual volumes beside it, e.g. 1.0 mL of formulation and 0.2 mL of fluid. "A few drops" is not a ratio.\n\nIf you run the rheometer, the gelation point is the crossover of G′ and G″, which is a less arguable figure than tube inversion and worth quoting beside it.\n\nUse DoE → Screening designs if you want to vary more than two things at once; a full grid becomes unaffordable quickly.',
    safety:
      'Calcium chloride is an irritant and warms as it dissolves. Add it to water, not water to it.\nA water bath at 34 °C is not hot, but the glass tubes are slippery. Use a rack and carry the rack.\nGellan gels block drains. Collect set gels in a waste container rather than washing them down the sink.\nIf you add a dye for photography, record it and check it does not change the gelation before you rely on those tubes.',
    troubleshooting:
      'Nothing gels, at any concentration — the nasal fluid has lost its calcium, or the gellan was never properly hydrated. Make fresh fluid, and check a solution from the ladder against a straight calcium chloride solution to tell the two causes apart.\n\nEverything gels instantly, even the lowest concentration — your fluid is stronger than you think, or the glassware carries calcium residue. Check the fluid against a fresh preparation and rinse the glassware with distilled water.\n\nThe triplicates disagree wildly — mixing is inconsistent. One gentle inversion, the same way, every time, and start the stopwatch at the same moment.\n\nIt gels at 1:1 but not at 1:0.2 — the concentration is too low. That is the result; go up the ladder rather than redefining the ratio.\n\nThe gel is firm but cracks — too much polymer or too much calcium. Drop the concentration a step and note the brittleness, because a cracked gel will not stay on the mucosa.\n\nThe tubes gel at the top but not the bottom — the fluid was added too fast and never reached the lower part. Add it down the side of the tube and invert once.\n\nThe solution thickened in the bottle overnight — a cation is getting in somewhere. Check the water, the glassware and whether anyone has stored calcium salts in the same cupboard.',
    otherRefs:
      'Qian, L., Cook, M.T. and Dreiss, C.A. (2025), Rheological characterisation of in situ gelling systems\nBakhrushina, E.O. et al. (2024), In situ gels as nasal drug delivery systems\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum',
    notes:
      'This is the procedure that decides the formulation. Do it carefully once and the design of experiments has sensible levels; do it carelessly and you will run the whole design in the wrong range.\n\nThe figure to aim for: gelation time against gellan concentration, one line per formulation-to-fluid ratio, with the "gelled in the bottle" and "did not gel" cells marked. It is the clearest single picture of the formulation window in the whole thesis.\n\nA note on the ratio: if you quote a 1:1 gelation result, say so plainly and explain why you also tested a lower one. An examiner who knows nasal delivery will ask.',
  },
  {
    id: 'incorporation',
    name: 'Incorporation feasibility: drug, enhancer and mannitol into the gellan solution',
    stage: 'Formulation',
    summary: 'One component at a time, then all together, then again the next morning. What dissolves, what clouds, what falls out.',
    basedOn:
      'Lipton, R.B. et al. (2019), Efficacy and safety of DFN-02, an intranasal sumatriptan spray with a permeation enhancer — the enhancer and the level it is used at in a marketed product\nKrieter, P. et al. (2019), Pharmacokinetics of DFN-02, an intranasal sumatriptan with dodecyl maltoside — the composition the enhancer sits in\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — why the pH at which things are added matters\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — what the polymer tolerates\nBassi da Silva, J. et al. (2018), A critical review about methodologies for the analysis of mucoadhesive properties — for the comparisons made after incorporation',
    duration: 'Two days of bench work, then checks at 24 h, 7 days and 14 days',
    objective:
      'To establish whether sumatriptan succinate, dodecyl maltoside and mannitol can be put into a low-acyl gellan solution at the intended concentrations without clouding it, precipitating anything, gelling it in the vessel or destroying its ability to set on nasal fluid — and to find the order of addition that works.',
    scope:
      'The gellan concentration chosen from the screening grid, with each component added alone and then all three together, at the concentrations intended for the formulation. Observations at the bench, at 24 h, and at 7 and 14 days, at 4, 25 and 40 °C.\n\nThis sits between the screening work and the first real batch. It is cheap, it is fast, and it catches the problems that would otherwise appear in the middle of a design of experiments, where they cost a whole block of batches. Anything that goes wrong here is a formulation finding, not a failure: record it and say what you changed.',
    materials:
      'Gellan solution at the chosen concentration, made and stood overnight, no additives\nSumatriptan succinate, characterised, loss on drying known\nDodecyl maltoside\nMannitol\nDistilled water\nDilute hydrochloric acid and sodium hydroxide for pH adjustment\nSimulated nasal fluid, fresh, for the gelation check afterwards\n\nDeliberately not used: sodium chloride for tonicity (it adds cations), citrate or phosphate buffers (one sequesters the trigger, the other can precipitate with it), any cationic preservative.',
    equipment:
      'Magnetic stirrer with a small flea, and the patience to run it slowly\nAnalytical balance 0.1 mg\npH meter, calibrated that day\nStability cabinets or a fridge and an oven at 4, 25 and 40 °C\nGlass vials, type I, with inert closures\nViscometer\nCamera with a fixed background\nUV spectrophotometer or HPLC for the recovery check',
    critical:
      'Order of addition. Fix it, write it down, and keep to it. Adding the enhancer before or after the drug can give different results, and if you change the order halfway through you will not know which change caused what.\nTemperature when things go in. Below about 45 °C. There is no reason to cook the drug, and the enhancer foams less when cool.\nStirring speed once the enhancer is in. Slow. A surfactant solution foams, and foam carries drug to the surface.\nLooking again the next morning. Most incompatibilities in this system appear on standing, not at the bench.\nOne component at a time first. If you add all three at once and it clouds, you have learnt nothing about which one did it.\nThe gelation check afterwards. A solution that no longer sets is a failure even if it looks perfect.',
    steps: [
      s(
        'Write the order of addition down before you start',
        'The order this work assumes: mannitol first, then the enhancer, then the drug, all below 45 °C, with the pH adjusted last. Write it in the record with the concentration of each component and the batch size.',
        'If you have a reason to use a different order, say what it is. The order is a process parameter and belongs in the quality-by-design risk assessment, not in your memory.',
        true,
      ),
      logs(
        s(
          'Add the mannitol alone and watch',
          'Dissolve the weighed mannitol in a small volume of distilled water and add it slowly to the stirred gellan solution below 45 °C. Watch as it goes in, then look again after 30 min.',
          'The solution should stay exactly as clear as it was. Mannitol is there precisely because it raises osmolality without adding the cations that sodium chloride would; if it clouds the solution, something else is wrong.',
        ),
        INCORPORATION,
      ),
      logs(
        s(
          'Add the enhancer alone and watch',
          'Dodecyl maltoside dissolved in a small volume of water, added slowly to a separate portion of the stirred gellan solution below 45 °C, at the concentration fixed in the enhancer procedure. Stir slowly from the moment it goes in.',
          'No haze, no stringiness and as little foam as you can manage. Dodecyl maltoside is non-ionic, so it should not complex the anionic polymer (Lipton et al. 2019; Krieter et al. 2019 for the composition it is used in). Haze here means the polymer lot or the enhancer is not what you think it is.',
          true,
        ),
        INCORPORATION,
      ),
      logs(
        s(
          'Add the drug alone and watch',
          'Sumatriptan succinate dissolved in a small volume of water, added to a third portion below 45 °C, at the intended loading, with the weighed mass corrected for loss on drying. Rinse the vessel and add the rinsings.',
          'It must stay clear. Cloudiness or crystals mean the drug is above its solubility at this pH — go back to the pH–solubility profile before changing anything else. Note the pH before and after: sumatriptan succinate is acidic and will move it.',
          true,
        ),
        INCORPORATION,
      ),
      logs(
        s(
          'Now put all three in together',
          'A fresh portion of gellan solution, all three components in the agreed order, below 45 °C, slow stirring, then the pH adjusted to the target with dilute acid or alkali, then made to volume.',
          'Clear, uniform, no foam layer carrying drug on top, pH on target. If the combination clouds when none of the single additions did, you have an interaction — that is a real finding and belongs in the thesis.',
          true,
        ),
        INCORPORATION,
      ),
      logs(
        s(
          'Look again after standing, at three temperatures',
          'Split each solution between vials at 4, 25 and 40 °C. Look at 24 h, 7 days and 14 days, against the same background with the same lighting, and photograph anything that has changed.',
          'Cold is the hard test: a solution that is clear on the bench often throws crystals in a fridge. Anything that changes at 4 °C needs a decision about the storage statement, and anything that changes at 25 °C needs a formulation change.',
          true,
        ),
        NEXT_DAY,
      ),
      logs(
        s(
          'Check it still sets on nasal fluid',
          'Take the complete formulation and repeat the tube-inversion test at 34 °C at the same ratio used in the screening grid, alongside a tube of the plain gellan solution as the comparison.',
          'It must still set, and it should set at a similar speed to the plain polymer. Appreciably slower means something in the formulation is interfering with the calcium, and the formulation has to change, not the test.',
          true,
        ),
        STILL_GELS,
      ),
      logs(
        s(
          'Measure what the additions did to the viscosity and the pH',
          'Viscosity at 25 °C of the plain solution and of the complete formulation, same spindle and speed, three readings each. pH of both.',
          'A large rise in viscosity means it may no longer spray; a large fall means the polymer network has been disrupted. Either way, run the spray device before you accept it.',
        ),
        VISCOSITY,
      ),
      logs(
        s(
          'Assay the drug to see how much is really there',
          'Assay the complete formulation against the validated method, in triplicate, and work out the recovery as a percentage of what was weighed in.',
          'Between 98 and 102 % of what went in. Lower means drug is bound, adsorbed to the vessel or sitting in foam. Investigate before accepting the formulation: a loading figure you cannot recover is not a loading figure.',
          true,
        ),
        CONTENT,
      ),
      s(
        'Write down what was decided and why',
        'One paragraph: what went in, in what order, what happened, what changed, and what the formulation will be as a result.',
        'This paragraph is the bridge between the screening work and the batch records. Write it now; a fortnight later you will remember the conclusion but not the observation that led to it.',
      ),
    ],
    acceptance:
      'Each component added alone leaves the solution as clear as it was.\nThe complete formulation is clear and uniform, with no foam layer and no sediment.\nNo change after 14 days at 4, 25 and 40 °C, or any change recorded, photographed and explained.\nThe complete formulation still gels on simulated nasal fluid at the screening ratio, at a comparable speed to the plain polymer.\nDrug recovery between 98 and 102 % of the amount weighed in, relative SD under 2 %.\npH within 0.2 units of the target.\nThe order of addition fixed in writing and followed throughout.',
    calculations:
      'Recovery (%) = measured concentration ÷ concentration weighed in × 100. Correct the weighed mass for loss on drying first.\n\nState clearly whether every figure is as sumatriptan base or as the succinate salt, and keep to it. The conversion is the ratio of the molar masses; do it once, write it in the notes and refer back to it.\n\nOsmolality is measured, not calculated, but as a check: each mmol/L of a non-dissociating solute such as mannitol contributes about 1 mOsm/kg. Nasal → Tonicity in the calculators works out the mannitol needed.\n\nViscosity: mean and SD of three readings, worked out for you in the Viscosity section. Quote the spindle and the speed with every figure.',
    safety:
      'Dodecyl maltoside is a surfactant: avoid raising dust, and wash spills off the skin with water.\nSumatriptan succinate is a potent drug substance. Weigh it in a draught-free enclosure, wear gloves, and clean the balance afterwards.\nSolutions containing drug go into the labelled pharmaceutical waste container, not the sink.\nLabel every vial fully, including the three temperature arms. An unlabelled vial of clear liquid is worthless and has to be discarded.',
    troubleshooting:
      'It clouds when the drug goes in — the drug is over its solubility at this pH. Check the pH–solubility profile, and consider adjusting the vehicle pH within the nasal range before changing the loading.\n\nIt clouds only when all three are present — a genuine interaction. Repeat with pairs to find which two, and report it. This is a result worth a figure.\n\nIt gels in the beaker during the additions — a cation has come in with one of the components, or the mannitol was added too fast as a concentrated slug. Add everything slowly and dilute, and check the components for calcium.\n\nFoam that will not go down — the stirring is too fast with the enhancer present. Slow it right down, and let the solution stand covered until the foam breaks before making to volume.\n\nRecovery is low, around 90 % — drug in the foam, adsorbed on the vessel, or lost in a transfer. Rinse everything and add the rinsings, and assay a sample taken from mid-depth rather than the surface.\n\nIt no longer gels on nasal fluid — something is sequestering the calcium, or the polymer has been diluted more than you think. Check the final volume, then test the plain polymer from the same lot side by side.\n\nCrystals in the fridge only — record it and either state refrigerated storage is unsuitable or lower the loading. Do not resuspend them and carry on.\n\nThe pH will not hold at the target — gellan solutions are poorly buffered on purpose. Adjust slowly, let it equilibrate for ten minutes, and accept a small drift rather than adding a buffer that would add ions.',
    otherRefs:
      'Munjal, S. et al. (2017), Safety and tolerability of DFN-02, an intranasal sumatriptan with permeation enhancer\nLi, Y. et al. (2016), Intranasal drug delivery with permeation enhancers\nMikhel, I.B. et al. (2024), Development of nasal in situ gel formulations',
    notes:
      'Two days here can save a month. Every incompatibility this procedure finds would otherwise have appeared halfway through the design of experiments, where you would have had to throw a block of batches away.\n\nThe table to aim for: component added down the side, observation at the bench, at 24 h and at 14 days across the top, with photographs beside it. Examiners read that table closely, because it shows you tested the formulation rather than assuming it.\n\nIf nothing goes wrong at all, say so plainly and move on. A clean compatibility table is a result.',
  },
  {
    id: 'drug-loading',
    name: 'Deciding the drug loading',
    stage: 'Formulation',
    summary: 'Work back from the dose and the volume the nose will take, then prove the solution can carry it.',
    basedOn:
      'USP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the concentrations and the delivered-dose expectations of a marketed nasal spray\nMunjal, S. et al. (2017), Safety and tolerability of DFN-02, an intranasal sumatriptan with permeation enhancer — the dose that has been given intranasally with an enhancer\nLipton, R.B. et al. (2019), Efficacy and safety of DFN-02 — the clinical dose the formulation has to deliver\nMardikasari, S.A. et al. (2024), Nasal in situ gel formulations for systemic delivery — loading and volume in comparable systems\nICH Q8(R2) (2009), Pharmaceutical development — the drug loading is a formulation variable that needs a justification, not a guess',
    duration: 'Half a day of arithmetic and solubility checks, then two days of loading trials',
    objective:
      'To decide, and to justify in writing, how much sumatriptan the formulation will carry per millilitre: worked back from the dose to be delivered, the volume a nostril will accept and the number of actuations, then checked against the drug’s solubility at the formulation pH, against what the polymer tolerates, and against the osmolality the nose will put up with.',
    scope:
      'The loading decision for the intranasal in situ gel, taken before the design of experiments and recorded as a fixed formulation attribute with its justification. Covers the arithmetic, the solubility check, a ladder of trial loadings, the assay recovery at each, and the effect of loading on gelation and osmolality.\n\nThe loading is not a free variable to be optimised later. It follows from the dose, and the dose follows from the clinical literature. What this procedure establishes is whether the formulation can carry that loading at all, and with how much margin.',
    materials:
      'Sumatriptan succinate, characterised, loss on drying known\nGellan solution at the chosen concentration\nDodecyl maltoside and mannitol at the intended levels\nDistilled water\nSimulated nasal fluid, fresh\nThe pH–solubility data from the preformulation work\nThe validated assay and its calibration curve',
    equipment:
      'Analytical balance 0.1 mg\nOsmometer, freezing-point depression\npH meter, calibrated\nUV spectrophotometer or HPLC\nThe spray device, with the metered volume stated by the manufacturer\nWater bath at 34 °C, test tubes, stopwatch\nVolumetric glassware, class A',
    critical:
      'Salt or base. Decide at the start whether every figure is as sumatriptan base or as the succinate salt, write it in the notes, and never mix the two. This is the most common arithmetic error in the whole project.\nThe volume the nose will take. 100–140 µL per nostril is the usual working figure; more than that runs out of the nose or down the throat. Use the device’s metered volume, not a round number.\nSolubility at the formulation pH, not in water. The drug is ionisable and the vehicle is held between about pH 5.5 and 6.5.\nA margin below saturation. A solution at 90 % of saturation will crystallise in a cold car. Aim well below it.\nOsmolality. Every milligram of drug contributes, so the mannitol has to be recalculated for each trial loading.\nThe gelation check at the top of the ladder. High loading can interfere with the trigger, and a formulation that no longer sets is no use however much drug it carries.',
    steps: [
      logs(
        s(
          'Work back from the dose',
          'Start from the dose to be delivered, the metered volume of the device, and how many actuations per administration. Concentration needed = dose ÷ (volume per actuation × number of actuations). Nasal → Dose per actuation in the calculators does this for you; do it by hand once as well and compare.',
          'Write the figure down with its units and with "as base" or "as the succinate salt" beside it. If the number comes out above about 40 mg/mL you should expect trouble and check the solubility before going any further.',
          true,
        ),
        DOSE_CHECK,
      ),
      s(
        'Check it against the solubility at the formulation pH',
        'Take the solubility at pH 5.5–6.5 from the pH–solubility profile. Express the required loading as a percentage of that solubility.',
        'Aim for no more than about half of the saturation solubility at the lowest temperature the product will see. Above 70 % you are relying on luck, and a refrigerated sample will crystallise. If the required loading is above that, the dose has to be delivered in more actuations or the pH reconsidered.',
        true,
      ),
      s(
        'Set out a ladder of trial loadings',
        'The required loading, one step below it and one or two steps above: for example 10, 20, 30 and 40 mg/mL if the target is 20. Make 20 mL of each in the complete vehicle, with the mannitol recalculated for each so they are all at tonicity.',
        'Four loadings is enough. The point is not to optimise but to see where the system breaks, so include at least one you expect to fail.',
      ),
      logs(
        s(
          'Assay each loading to see how much is actually in solution',
          'Filter a sample, discarding the first millilitre, and assay in triplicate against the validated method. Work out the recovery against the amount weighed in.',
          'Between 98 and 102 % at every loading you intend to use. A recovery that falls away as the loading rises is the clearest sign you have reached the limit of the system, whatever the solution looks like.',
          true,
        ),
        LOADING_TRIAL,
      ),
      logs(
        s(
          'Check the gelation has not been lost at the top of the ladder',
          'Tube inversion at 34 °C with fresh simulated nasal fluid, at the screening ratio, for every loading, with the drug-free vehicle alongside as the comparison.',
          'The gelation time should be close to the drug-free vehicle. If the highest loading sets appreciably more slowly, or not at all, that loading is out — the drug or its counter-ion is interfering with the trigger.',
          true,
        ),
        GEL_TIME,
      ),
      logs(
        s(
          'Measure the osmolality at each loading',
          'Freezing-point osmometer, each trial loading with its recalculated mannitol. Record what mannitol was needed in each case.',
          '280–320 mOsm/kg. Outside that range the formulation stings and clears faster. If the high loading cannot be brought into range with mannitol alone, it is not usable: do not reach for sodium chloride, which would gel the formulation in the bottle.',
          true,
        ),
        OSMOLALITY,
      ),
      logs(
        s(
          'Stand the ladder for a week and look again',
          'Vials of each loading at 4, 25 and 40 °C, examined at 24 h, 7 days and 14 days, with photographs of anything that changes, and the assay repeated at 14 days.',
          'The cold arm decides this. Crystals at 4 °C at the required loading means either the loading comes down or the product carries a "do not refrigerate" statement — and the second of those needs evidence, not a hope.',
          true,
        ),
        NEXT_DAY,
      ),
      s(
        'Check what the device actually delivers at the chosen loading',
        'Prime the pump, then weigh ten actuations individually and assay the collected spray to find the delivered dose per actuation, rather than the dose you calculated.',
        'The delivered dose should be within 10 % of the calculation. A viscous solution often delivers less than the nominal metered volume, and the loading has to be corrected upward for that, with the correction recorded.',
        true,
      ),
      logs(
        s(
          'State the loading and write the justification',
          'One short paragraph: the dose, the volume, the actuations, the resulting concentration, the solubility margin, the recovery, the osmolality, the gelation result and the final decision.',
          'This paragraph is what an examiner reads when they ask why the formulation contains what it contains. It belongs in the development section of the thesis and in the quality-by-design documentation, and it must be dated before the design of experiments was run.',
        ),
        LOADING_TRIAL,
      ),
    ],
    acceptance:
      'The required concentration calculated from dose, volume and actuations, with the salt-or-base basis stated.\nThe loading no more than about half the saturation solubility at the formulation pH and the lowest storage temperature.\nAssay recovery between 98 and 102 % at the chosen loading, relative SD under 2 %.\nGelation time at the chosen loading within about 20 % of the drug-free vehicle.\nOsmolality 280–320 mOsm/kg, reached with mannitol alone.\nNo crystallisation at 4, 25 or 40 °C over 14 days.\nDelivered dose per actuation within 10 % of the calculated figure.\nA dated written justification of the loading, before the design of experiments.',
    calculations:
      'Concentration needed (mg/mL) = dose (mg) ÷ [volume per actuation (mL) × actuations]. For a 10 mg dose in two 100 µL actuations: 10 ÷ 0.2 = 50 mg/mL.\n\nSalt to base: mass of salt = mass of base × (molar mass of the salt ÷ molar mass of the base). Do this once, write both numbers down, and quote which one every figure refers to.\n\nSolubility margin (%) = required loading ÷ solubility at the formulation pH × 100.\n\nRecovery (%) = measured ÷ weighed in × 100, after correcting the weighed mass for loss on drying.\n\nDelivered dose = concentration × the mass of one actuation ÷ the density. Weigh the actuations; do not assume the metered volume.\n\nMannitol for tonicity: Nasal → Tonicity in the calculators, recalculated for each loading because the drug itself contributes.',
    safety:
      'Sumatriptan succinate is a potent drug substance: weigh it in a draught-free enclosure, wear gloves, clean the balance and the bench afterwards.\nNever test a spray device by firing it into the air near a face, your own included. Fire into a collection vessel or a sealed bag.\nAll drug-containing solutions and rinsings go into the labelled pharmaceutical waste.\nThe trial loadings above the intended one are not for anything but the bench. Label them clearly so they cannot be mistaken for the formulation.',
    troubleshooting:
      'The required concentration comes out impossibly high — the dose, the volume or the number of actuations is wrong. Check the metered volume of the actual device, and whether the dose is per nostril or in total.\n\nRecovery falls as the loading rises — you have passed the limit of the system. Drop to the loading where recovery is still full and report the ladder; it is good evidence.\n\nIt is clear at the bench but crystallises in the fridge — too close to saturation. Lower the loading, or reconsider the vehicle pH within the nasal range to raise the solubility.\n\nThe osmolality will not come down to range — the drug itself is contributing most of it. The loading is too high for an isotonic product; say so rather than accepting a hypertonic formulation that stings.\n\nThe gelation slows at high loading — the counter-ion is competing for the polymer. Test the free base if you can obtain it, and in any case cap the loading below the point where gelation changes.\n\nThe device delivers less than the metered volume — normal for a viscous solution. Weigh the actuations, correct the loading, and record the correction; do not quote the nominal volume.\n\nThe figures mix salt and base halfway through — start again with one basis, restate every number, and put the conversion in the notes where anyone can find it.',
    otherRefs:
      'Galgatte, U.C., Kumbhar, A.B. and Chaudhari, P.D. (2014), Development of in situ gel for nasal delivery\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products',
    notes:
      'Do the arithmetic before the laboratory work, and have someone else check it. A tenfold error here is invisible until the in vivo study.\n\nThe table to aim for: trial loading down the side; recovery, osmolality, gelation time and the 14-day appearance across the top. One table that justifies the loading completely.\n\nState the loading as a fixed formulation attribute in the quality-by-design section, with this justification attached and dated. It is not one of the factors in the design of experiments, and an examiner will want to see that you knew the difference.',
  },
  {
    id: 'gellan-gel',
    name: 'Preparation of the sumatriptan / gellan / DDM in situ gel',
    stage: 'Formulation',
    summary: 'The formulation itself: a sprayable liquid that gels on the calcium in nasal fluid.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the preparation route and the sprayability argument\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — why low-acyl gellan specifically\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — the hot hydration step and why the grade matters\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH window\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — the physical explanation for the cooling and standing steps\nLipton, R.B. et al. (2019) and Krieter, P. et al. (2019) — the DDM level and when it is added',
    duration: 'Half a day per batch, plus overnight standing',
    objective:
      'To prepare a drug-loaded, ion-activated in situ gelling solution of sumatriptan succinate in low-acyl gellan gum with dodecyl maltoside as permeation enhancer and mannitol for tonicity, which stays a sprayable liquid in the container and gels on contact with nasal fluid.',
    scope:
      'Batch size 50–100 mL. Low-acyl gellan typically 0.2–0.6 % w/v for a sprayable nasal system; DDM at the concentration fixed in its own procedure; mannitol to bring the solution to 280–320 mOsm/kg; sumatriptan succinate at the concentration that delivers the target dose in 100–140 µL.\n\nWhy this works, in one paragraph for the thesis: low-acyl gellan is an anionic polysaccharide whose double helices are crosslinked by divalent cations. The calcium in nasal fluid, about 2 mmol/L, is enough to trigger it. Below the critical cation concentration the solution sprays; above it, it gels. Mannitol raises the osmolality without adding the cations that would gel it in the bottle, which is exactly why sodium chloride is not used. DDM, being non-ionic, enhances permeation without precipitating the polymer. There is no preservative: a cationic one would complex the gellan and is ciliotoxic, so the product is made preservative-free and filled into a single-dose or preservative-free multi-dose device.',
    materials:
      'Sumatriptan succinate, characterised, with its loss on drying known\nLow-acyl (deacetylated) gellan gum — record supplier, grade and batch\nDodecyl maltoside\nMannitol\nWater, freshly distilled — never tap water\nDilute hydrochloric acid and sodium hydroxide\nSimulated nasal fluid, for the gelation check\n\nDeliberately NOT used: sodium chloride (adds cations), any calcium or magnesium salt, benzalkonium chloride or any cationic preservative, citrate (sequesters the calcium that triggers the gel).',
    equipment:
      'Hot plate stirrer with a thermometer or thermocouple in the liquid, not the hot plate display\nWater bath at 90 °C as a gentler alternative\nBeakers 100–250 mL with watch glasses to limit evaporation\nAnalytical balance 0.1 mg\npH meter, calibrated\nType I glass vials with inert closures\nViscometer, for the in-process check',
    critical:
      'Dissolution temperature. Low-acyl gellan needs about 90 °C to hydrate fully (Kirchmajer et al. 2014). Under-heated gellan leaves undissolved fibres that never gel properly and block a spray actuator.\nNo divalent cations during preparation. Distilled water only, mannitol not sodium chloride for tonicity, no calcium-containing buffer. Any divalent cation causes gelation in the bottle.\nWhen the drug and the DDM go in: after cooling below about 45 °C. Sumatriptan is reasonably stable but there is no reason to cook it, and DDM foams and degrades less if added cool.\nStirring once DDM is in. Slow. A surfactant solution foams, and foam carries drug.\nStanding overnight. Gellan solutions keep ordering for hours after preparation (Tavagnacco et al. 2023). Measure nothing on a fresh batch.\nEvaporation. A covered beaker, and make up to volume at the end.',
    steps: [
      s(
        'Write the batch formula out first',
        'Each component, its function, the amount per 100 mL and the amount for your batch size. Enter it in Formulation batches so the app works out the percentages and keeps the version. State whether the sumatriptan figure is as base or as succinate salt.',
        'Check the arithmetic twice. A tenfold error in a 0.3 % polymer is easy to make and you will not see it until the gelation test fails.',
        true,
      ),
      s(
        'Heat the water',
        'About 80 % of the final volume of distilled water into the beaker, covered with a watch glass, heated on the stirrer to 90 °C with the thermometer in the liquid.',
        'Hold 90 ± 2 °C. The hot plate setting is not the liquid temperature; they can differ by 20 °C.',
        true,
      ),
      s(
        'Disperse the gellan gum',
        'With the stirrer fast enough to make a vortex, sprinkle the weighed gellan slowly onto the shoulder of the vortex over two or three minutes. Never tip it in as a lump.',
        'Watch for fish-eyes — lumps with a dry centre and a gelled skin. If any form they will not dissolve however long you stir. Stop, discard, and start again with slower addition.',
        true,
      ),
      s(
        'Hydrate at 90 °C',
        '30–45 min, covered, stirring. The solution goes from cloudy to clear and noticeably more viscous. This is the step Kirchmajer et al. (2014) show is necessary for full gelation capability.',
        'Hold a sample to the light: clear, no suspended fibres. Still hazy after 45 min, extend to 60 min. Persistent haze after an hour means the grade is not fully deacetylated or the temperature never reached 90 °C.',
        true,
      ),
      s(
        'Cool with gentle stirring',
        'To 45 °C over 20–30 min. Do not plunge it into cold water, which sets up local gelation.',
        'Below about 40 °C a gellan solution thickens sharply even without calcium, so add the rest before it gets there.',
        true,
      ),
      s(
        'Add the mannitol',
        'Dissolved in a little water first, added slowly with stirring. The amount comes from the tonicity calculation, not from a paper.',
        'Mannitol, not sodium chloride. This is the point of the whole formulation design: tonicity without cations. Write that in the batch record so nobody later "helpfully" substitutes saline.',
        true,
      ),
      s(
        'Add the DDM',
        'Dissolved in a small volume of water, added slowly to the stirred bulk below 45 °C, at the concentration fixed in the DDM procedure.',
        'Stir slowly from here on. The solution will foam if you stir hard, and foam carries drug to the surface. Watch for any haze or stringiness as the DDM goes in — there should be none, because DDM is non-ionic; if there is, stop and check the gellan batch.',
        true,
      ),
      s(
        'Add the sumatriptan',
        'Dissolved in a small volume of water, added to the stirred solution below 45 °C. Rinse the vessel and add the rinsings. Correct the weighed mass for the loss on drying measured in the characterisation procedure.',
        'The solution must stay clear. Cloudiness or a precipitate means the drug is above its solubility at this pH — go back to the pH–solubility profile and reconsider the vehicle pH.',
        true,
      ),
      s(
        'Adjust the pH',
        'To the target, in the range 5.5–6.5, with dilute hydrochloric acid or sodium hydroxide dropwise. Record the final pH and what you added.',
        'Do not reach for a buffer. A phosphate or citrate buffer at any useful concentration adds ions: citrate sequesters the calcium that triggers the gel and can stop it forming at all, and phosphate can precipitate with calcium when nasal fluid arrives. If you must buffer, test the gelation afterwards and report it. Picone and Cunha (2011) show how much gellan gel properties move with pH, so hold it tightly.',
        true,
      ),
      s(
        'Make to volume and homogenise',
        'To final volume with water, stirred slowly for 10 min, then filled into clean type I glass vials with minimal headspace. Label fully: formulation code, batch number, date, initials.',
      ),
      s(
        'Let it stand overnight',
        'At room temperature, protected from light, undisturbed. Entrapped air escapes and the polymer network reaches equilibrium (Tavagnacco et al. 2023 for why this is not optional).',
        'Do not measure viscosity or gelation on a freshly made batch. The result will be wrong and it will not reproduce tomorrow.',
        true,
      ),
      logs(
        s(
          'Check the batch before accepting it',
          'Appearance and clarity, pH, osmolality, viscosity at 25 °C, drug content, and a gelation check: 1 mL of formulation into 1 mL of simulated nasal fluid at 34 °C.',
          'The formulation must flow freely from a pipette at 25 °C and form a visible gel within seconds of meeting the fluid. Already thick in the vial: gellan too high, or a cation has got in. Will not gel: gellan too low, or something is sequestering the calcium. Record the batch as released or rejected, and why.',
          true,
        ),
        APPEARANCE,
      ),
    ],
    acceptance:
      'Clear to slightly opalescent, free from fibres, lumps and visible particles.\nFlows freely from a 1 mL pipette at 25 °C; low-shear viscosity low enough to spray through the chosen device.\npH within 0.2 units of target, in the range 5.5–6.5.\nOsmolality 280–320 mOsm/kg.\nForms a coherent gel within about 30 s of contact with simulated nasal fluid at 34 °C, holding its shape when the vial is tilted.\nDrug content 95–105 % of label claim.\nNo gelation in the container after 24 h at 25 °C, or after a week.',
    calculations:
      'Percentage w/v = mass of component (g) / final volume (mL) × 100.\n\nSumatriptan: decide once whether the label claim is as base or as succinate. 1 mg of base ≈ 1.40 mg of the succinate salt. Write it at the top of the batch record.\n\nDose per actuation (mg) = concentration (mg/mL) × delivered volume (mL). Use the measured shot weight from the spray procedure, not the nominal volume — a viscous formulation usually delivers less than nominal.\n\nMannitol for tonicity: Calculators → Tonicity. Aim for 280–320 mOsm/kg. Mannitol contributes to osmolality but not to cation-triggered gelation, which is the whole reason it is there.\n\nBatch scaling: Formulation batches in the app; enter the formula once as % w/v and it works out the masses for any batch size.',
    safety:
      'A beaker of water at 90 °C on a magnetic stirrer is the most likely thing here to hurt you. Use tongs, keep the handle from the bench edge, never carry an uncovered hot beaker across the laboratory.\nGellan dust is a fine powder — weigh in the hood.\nDDM is a surfactant — avoid skin and eye contact, do not raise dust, wipe spills at once because they are slippery.\nSumatriptan is pharmacologically active — handle the powder in a hood.\nDrug-containing waste to pharmaceutical waste.',
    troubleshooting:
      'Fish-eyes that will not dissolve — gellan added too fast or onto still water. Always sprinkle onto a vigorous vortex. If you have them the batch is lost; do not strain and continue.\n\nThe solution gels in the beaker while cooling — a divalent cation has got in. Suspects in order: tap water instead of distilled, sodium chloride used for tonicity, a calcium-containing buffer, a beaker dirty from a previous calcium experiment. Distilled water and mannitol, and rinse glassware with distilled water last.\n\nA thick gel in the vial next morning — gellan too high for your water quality, or the room cooled. Lower the gellan in 0.05 % steps and retest. This is exactly the trade-off the design of experiments balances: sprayability against gel strength.\n\nIt will not gel with simulated nasal fluid — three possibilities. Gellan too low: raise it. A sequestrant in the formula, usually citrate: remove it. The fluid is wrong: check the calcium chloride is the dihydrate and has not absorbed moisture, and test against a known-good formulation batch.\n\nHaze or stringiness when the DDM goes in — unexpected, because DDM is non-ionic. Check you have DDM and not a cationic surfactant, and check the gellan batch. Record whatever you find; it belongs in the thesis.\n\nThe batch is full of foam — stirred too hard after the DDM went in. Stir slowly and let it stand; foam that will not clear means the batch may be inhomogeneous, so check content at the top and bottom before use.\n\nThe drug precipitates on standing overnight — near its solubility limit at that pH. Lower the pH within what the nose tolerates, or lower the concentration and raise the dose volume.\n\nViscosity differs between batches made the same way — hydration temperature not actually reaching 90 °C, a different gellan batch, or not standing overnight. Fix all three before blaming the formula.\n\nOsmolality too low even with mannitol — you need more mannitol than you think, because it is a non-electrolyte and contributes one particle per molecule where a salt contributes two or three. Use the tonicity calculator rather than guessing.\n\nThe formulation is clear but will not spray — too viscous for the pump. See the spray procedure; this is a device problem as much as a formulation one.',
    otherRefs:
      'Garg, A. and Lavania, K. (2024), Gellan gum based drug delivery for the intranasal route\nSipos, B. et al. (2025), Gellan gum-based in situ hydrogels for nasal delivery\nFiorica, C. et al. (2021), Physicochemical and rheological characterization of low molecular weight gellan gums\nHe, J. et al. (2026), Stimuli-responsive nasal in situ gel drug delivery systems\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery\nBakhrushina, E.O. et al. (2024), Intranasal ion-triggered in situ delivery system developed using Quality by Design',
    notes:
      'Make a placebo batch at the same time as every drug batch, from the same gellan solution. You need it for assay specificity, the rheology baseline and the ciliotoxicity control, and making it later from a different gellan batch introduces a difference you cannot explain.\n\nKeep 5 mL of every batch refrigerated until the study that used it is written up. When a result looks odd three months later, having the actual batch to re-test is worth a great deal.\n\nThis is the formulation the design of experiments should optimise. Gellan concentration, DDM concentration and pH are the three natural factors; gel strength, low-shear and high-shear viscosity, mucoadhesive force, release and permeation flux are the responses. Use Experimental design → Box-Behnken to generate the run table, and make all the design batches in one block if you can.',
  },
];

export const EVALUATION: ProcedureTemplate[] = [
  {
    id: 'invivo',
    name: 'In vivo study in rats: pharmacokinetics and nose-to-brain delivery',
    stage: 'Evaluation',
    summary:
      'Plasma and brain after intranasal and intravenous dosing. This is where DTE and DTP come from.',
    basedOn:
      'Galgatte, U.C. et al. (2014), Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation — the rat intranasal design this procedure follows\nMikhel, I.B. et al. (2024), Development and in vivo evaluation of an intranasal in situ gel — dosing, sampling and the comparison arms\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems — tissue deposition alongside pharmacokinetics\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the expected size of the enhancer effect in vivo\nKrieter, P. et al. (2019), Enhanced intranasal absorption with dodecyl maltopyranoside — the DDM in vivo comparison, intranasal against intravenous\nWang, C. et al. (2022) and Zhu, Y. et al. (2024) — nose-to-brain pathways and how DTE and DTP are interpreted',
    duration: 'Several weeks: ethics first, then a dosing day per group',
    objective:
      'To measure the plasma and brain concentration-time profiles of sumatriptan after intranasal administration of the in situ gel, compared with an intranasal solution and an intravenous dose, and from them to calculate absolute bioavailability, drug targeting efficiency and direct transport percentage.',
    scope:
      'Male Wistar or Sprague-Dawley rats. Four groups at minimum: intravenous solution, intranasal plain solution, intranasal gel without DDM, intranasal gel with DDM. Serial plasma sampling, and satellite animals for brain at each time point.\n\nDo not start any of this without approval from your institutional animal ethics committee. Nothing in this procedure is a substitute for that approval or for the protocol it is granted against; where the committee\u2019s conditions differ from what is written here, the committee wins.\n\nBe realistic about scale. A full plasma-plus-brain profile across four groups is a large animal study. Discuss with your supervisor whether a reduced design — intravenous, intranasal solution and the final gel only — answers the thesis question with fewer animals. Reducing animal numbers is a scientific virtue, not a compromise.',
    materials:
      'Sumatriptan succinate solution for intravenous dosing, filtered through 0.22 µm, isotonic, pH adjusted\nIntranasal plain solution at the same concentration as the gel\nFinal gel, and the gel without DDM\nAnaesthetic and analgesic as approved by the committee\nHeparinised tubes, or tubes with the approved anticoagulant\nSaline for perfusion, if brains are to be perfused\nInternal standard and extraction solvents for the bioanalytical method',
    equipment:
      'Approved animal facility, with trained and licensed personnel\nMicropipettes with fine gel-loading or polyethylene tips for nasal dosing\nRefrigerated centrifuge\nFreezer at −80 °C\nHPLC with fluorescence detection, or LC-MS/MS — plasma sumatriptan concentrations after a rat nasal dose are low and the method must be validated at those levels\nTissue homogeniser',
    critical:
      'Ethics approval in hand, by number, before a single animal is used. Record the approval number in the thesis.\nA validated bioanalytical method before the study starts, not after. Build and validate the plasma and brain assay first, on spiked blank matrix, down to the concentrations you expect. A study with no assay to read it is animals wasted.\nDose volume. The rat nostril holds very little; 10–20 µL per nostril is the usual maximum. More runs down the throat and is swallowed, which destroys the whole argument.\nAnaesthesia changes absorption and clearance. Keep the regimen identical in every group, and record it.\nThe intravenous arm is not optional: without it there is no bioavailability and no DTE.\nSampling times chosen to catch an early peak. Intranasal sumatriptan peaks fast; if your first sample is at 30 min you will miss Tmax entirely and the whole onset argument with it.',
    steps: [
      s(
        'Write and submit the ethics protocol',
        'Species, strain, sex, weight range, numbers per group with a power justification, dosing route and volume, anaesthesia, sampling schedule and volumes, humane endpoints, and the method of euthanasia.',
        'Expect revisions and allow months, not weeks. Nothing below may begin before approval.',
        true,
      ),
      s(
        'Validate the bioanalytical method first',
        'Linearity, accuracy, precision, recovery, matrix effect and stability in blank rat plasma and brain homogenate, to ICH Q2(R2). Establish the lower limit of quantification and check it is well below the concentrations you expect.',
        'Run the validation before the animals. If the method cannot reach the expected plasma levels, redesign — a higher dose, a more sensitive detector, or LC-MS/MS — before anything is dosed.',
        true,
      ),
      s(
        'Acclimatise and randomise',
        'At least a week of acclimatisation, standard housing, free access to food and water, fasted overnight before dosing if the protocol requires it. Randomise to groups and weigh each animal.',
        'Dose by body weight, and record each animal\u2019s weight with its data.',
        true,
      ),
      s(
        'Prepare and check the dosing solutions on the day',
        'Assay each dosing preparation on the day of use so the administered dose is known rather than assumed.',
        'Keep a retained sample of every dosing preparation. If a result is strange later, the first question is always what was actually given.',
        true,
      ),
      s(
        'Dose intranasally',
        'Under light anaesthesia, animal supine with the head tilted back. 10–20 µL per nostril from a fine polyethylene tip inserted a few millimetres, delivered slowly, alternating nostrils with a pause between.',
        'Watch for any liquid at the nostril or any swallowing. If the dose is visibly lost, record that animal and exclude it rather than keeping it quietly in the data set.',
        true,
      ),
      s(
        'Dose intravenously, in parallel',
        'Tail vein, the approved volume, delivered slowly. The same nominal dose per kilogram as the intranasal arms, or a stated lower dose with the calculations adjusted.',
        undefined,
        true,
      ),
      s(
        'Sample plasma serially',
        'Approximately 5, 10, 15, 30, 45, 60, 90, 120, 180, 240 and 360 min. Collect into heparinised tubes, centrifuge cold, separate plasma, freeze at −80 °C.',
        'Keep total blood withdrawal within the approved limit for the body weight — usually no more than about 10 % of blood volume over the study. If the schedule exceeds it, use sparse sampling across more animals and analyse with a population approach.',
        true,
      ),
      s(
        'Take brains from satellite animals',
        'At each of a few selected times, euthanise satellite animals by the approved method, perfuse with saline if the protocol allows, remove the brain, rinse, blot, weigh and freeze at −80 °C.',
        'Perfusion matters. An unperfused brain carries residual blood, and brain concentration then partly reflects plasma. If you cannot perfuse, say so and interpret the brain data cautiously.',
        true,
      ),
      s(
        'Take nasal mucosa too',
        'From the satellite animals, dissect the nasal mucosa, weigh and freeze, for the tissue deposition measurement described by Pandey et al. (2019).',
        'This closes the loop with the ex vivo retention work and costs nothing extra once the animal is already being taken.',
      ),
      s(
        'Assay plasma and tissue',
        'Extract with the validated method, with calibration standards and quality controls in the same matrix on every run.',
        'Quality controls within 15 % of nominal, 20 % at the lower limit of quantification. Reject and repeat any run that fails.',
        true,
      ),
      s(
        'Analyse the pharmacokinetics',
        'Non-compartmental analysis for Cmax, Tmax, AUC0–t, AUC0–∞, half-life, mean residence time; then absolute bioavailability against the intravenous arm.',
        'Use In silico → Pharmacokinetics in the app. Check that the extrapolated portion of AUC0–∞ is under 20 % of the total, otherwise the terminal phase is not well enough defined to extrapolate.',
        true,
      ),
      s(
        'Calculate the nose-to-brain indices',
        'Drug targeting efficiency and direct transport percentage from the brain and plasma areas under the curve for the intranasal and intravenous routes.',
        'A DTE above 100 % and a positive DTP indicate some direct nose-to-brain transport. Interpret conservatively: these indices are sensitive to how well the brain was perfused and to the sampling schedule, and a modest DTE should not be presented as proof of a direct pathway.',
        true,
      ),
      s(
        'Compare the groups statistically',
        'One-way ANOVA with Tukey on AUC and Cmax; a non-parametric test on Tmax, which is not normally distributed.',
        'Analysis → Statistics bench. State the number of animals per group with every result.',
        true,
      ),
      s(
        'Record the welfare observations',
        'Body weight, behaviour, nasal discharge, sneezing, any sign of irritation, through to the end of the study.',
        'This is part of the safety argument and connects directly to the ciliotoxicity work. Report it even when there is nothing to report.',
      ),
    ],
    acceptance:
      'Ethics approval number recorded.\nBioanalytical method validated to ICH Q2(R2) before dosing, with the lower limit of quantification stated.\nEvery dosing preparation assayed on the day.\nExtrapolated AUC under 20 % of AUC0–∞.\nQuality controls within 15 % of nominal on every analytical run.\nAt least six animals per group, or a justified number from a power calculation.\nAny animal with visible dose loss excluded and reported.\nIntravenous arm complete, so that bioavailability and DTE can be calculated.',
    calculations:
      'Absolute bioavailability F (%) = (AUC intranasal / dose intranasal) / (AUC intravenous / dose intravenous) × 100.\n\nDrug targeting efficiency DTE (%) = [(AUC brain / AUC plasma) intranasal] / [(AUC brain / AUC plasma) intravenous] × 100.\n\nDirect transport percentage DTP (%) = [(AUC brain intranasal − Bx) / AUC brain intranasal] × 100, where Bx = (AUC brain intravenous / AUC plasma intravenous) × AUC plasma intranasal, which is the part of the brain exposure explained by the systemic route alone.\n\nEnhancement from DDM = AUC of the gel with DDM / AUC of the gel without DDM.\n\nIn silico → Pharmacokinetics computes the non-compartmental parameters, bioavailability, DTE and DTP from pasted concentration-time data.',
    safety:
      'Animal work only by trained, licensed personnel under the approved protocol. Humane endpoints defined in advance and honoured.\nAnaesthetic agents are controlled substances in most countries — logged, stored and used as the law requires.\nSharps and biological waste through the facility\u2019s routes.\nScavenge volatile anaesthetic.\nBiological samples: universal precautions, and −80 °C storage logged.',
    troubleshooting:
      'Plasma concentrations below the limit of quantification — the commonest failure of a rat nasal study. The dose per kilogram may look large but the absolute amount in 20 µL is small. Fix it before the study by validating a more sensitive method, not after.\n\nEnormous variability within a group — dose loss down the throat. Reduce the volume per nostril, dose more slowly, and watch each animal. Variability here is almost always administration, not biology.\n\nNo difference between the gel and the solution — possible and worth reporting. A gel\u2019s advantage is residence time, which may show as a longer mean residence time and a sustained tail rather than a higher Cmax. Look at the shape of the curve, not only the peak.\n\nTmax at the first sampling point — you missed the peak. Add samples at 2 and 5 min in a repeat, or say clearly that Tmax is at or before the first sample.\n\nBrain concentrations track plasma exactly — most likely residual blood in an unperfused brain. Perfuse, or treat the brain data as indicative only.\n\nDTE below 100 % — no evidence of direct transport by this measure. Report it as it is. A negative result honestly reported is a legitimate contribution; a DTE calculated from a weak design and presented as proof is not.\n\nAn animal dies or must be euthanised early — follow the protocol, report it, and do not substitute an animal without an amendment if the protocol does not allow it.\n\nThe committee will not approve the brain arm — then run the plasma study alone and present bioavailability and the enhancer effect, and discuss nose-to-brain delivery from the literature instead of claiming it from your data.\n\nAssay runs keep failing quality control — stop dosing animals. Fix the method on spiked matrix first. Samples at −80 °C will wait; animals used for an unreadable study will not come back.',
    otherRefs:
      'ICH Q2(R2) (2023), Validation of analytical procedures — the bioanalytical method standard\nWang, C. et al. (2022), Nose-to-brain delivery\nZhu, Y. et al. (2024), Nose-to-brain delivery: an alternative approach for central nervous system drug delivery\nLipton, R.B. et al. (2019) and Munjal, S. et al. (2017) — the human data for a DDM-containing intranasal sumatriptan product, as the clinical reference point for what you find in rats',
    notes:
      'Start the ethics application and the bioanalytical validation at the beginning of the project, not at the end. They are the two things that take longest and they can both be done while the formulation work continues.\n\nIf an animal study is not possible within the time or resources you have, say so plainly in the thesis and present the ex vivo permeation, the nasal cast deposition and the mucosal safety work as what they are: a strong bench package with the in vivo step identified as the next piece of work. That is an entirely respectable master\u2019s thesis.',
  },
  {
    id: 'permeation',
    name: 'Ex vivo permeation across excised nasal mucosa, with thickness correction',
    stage: 'Evaluation',
    summary: 'The closest you get to the nose on a bench, and the experiment that shows DDM working.',
    basedOn:
      'Lobo, S. et al. (2025), Improving ex vivo nasal mucosa experimental design for drug permeability assessments: correcting mucosal thickness interference — the thickness problem and how to handle it\nZhao, S., Zhao, Y. et al. (2025), Evaluation of drug permeability across ex vivo nasal mucosa: a simulation-based approach to minimize thickness-related variability\nBartos, C. et al. (2021), Comparison of modern in vitro permeability methods with the aim of investigating nasal dosage forms — how to choose between the available methods\nSong, J. et al. (2025), Recent advances in studying in vitro drug permeation across mucosal membranes\nKrieter, P. et al. (2019) and Li, Y. et al. (2016) — what size of enhancement a DDM-type enhancer should produce\nMardikasari, S.A. et al. (2024) — ex vivo permeation and retention for a nasal in situ gel',
    duration: 'A long day: tissue in the morning, sampling until evening',
    objective:
      'To measure the rate at which sumatriptan crosses excised nasal mucosa from the formulation, and to quantify the enhancement produced by dodecyl maltoside against a plain drug solution.',
    scope:
      'The lead formulations only — this is expensive in tissue and time. Six replicates each, against a plain sumatriptan solution and against the same formulation without DDM.\n\nThe honest framing: this measures permeation across a piece of dead tissue with no blood flow, no mucociliary clearance and no enzymatic turnover. It is the best available bench model and it is genuinely informative about the barrier, but it over-estimates what reaches the circulation. Say so.\n\nThe formulation-without-DDM arm is the one that matters most. It is the experiment that isolates the enhancer\u2019s contribution from the gel\u2019s, and without it you cannot claim the enhancer does anything.',
    materials:
      'Excised nasal mucosa, sheep or porcine, in cold Krebs-Ringer or phosphate-buffered saline on ice, used within 2–3 h\nKrebs-Ringer bicarbonate or phosphate buffer pH 7.4 as receptor\nSimulated nasal fluid for the donor side\nFormulation; formulation without DDM; plain sumatriptan solution\nSodium fluorescein, as the membrane-integrity marker',
    equipment:
      'Franz diffusion cells, water jacketed, with a known diffusion area\nCirculating bath at 34 °C\nDigital micrometer or calipers for tissue thickness\nSurgical instruments, glass plate, filter paper\nUV spectrophotometer or, preferably, HPLC — the concentrations here are low\nOptional: Ussing chamber, which keeps tissue viable far better',
    critical:
      'Thickness. This is the biggest source of variability in ex vivo nasal permeation, and two of your own references are specifically about it. Measure every piece and either select within a narrow band or correct the flux. Do not ignore it.\nTissue viability. Use within 2–3 h, keep cold and wet until mounting, and run an integrity check on every piece before dosing.\nOrientation: mucosal surface towards the donor. Upside down gives nonsense that is hard to spot.\nThe underlying tissue. Remove connective tissue and cartilage carefully; leaving it adds an unstirred layer of unknown thickness, removing it too aggressively tears the epithelium. Practise before the real run.\nEthics and paperwork obtained before any tissue is collected.\nThe enhancer may itself affect integrity. Run the integrity marker before AND after dosing on the DDM arms, so you can tell enhancement from damage.',
    steps: [
      s(
        'Arrange the tissue and the approvals first',
        'Institutional clearance, the abattoir contact, a cold box, and the laboratory booked for the whole day.',
        'Do not collect tissue without the paperwork. The thesis will need it.',
        true,
      ),
      s(
        'Collect and transport',
        'Septal or turbinate mucosa within minutes of slaughter. Rinse gently in cold buffer. Transport in cold oxygenated Krebs-Ringer on ice.',
        'Record the time of slaughter and the time of mounting for every experiment, and report the interval.',
        true,
      ),
      s(
        'Dissect carefully',
        'On a cold glass plate, blunt dissection from bone and cartilage, flooded with buffer throughout. Cut pieces to fit the cells.',
        'Reject any piece with tears, bleeding or discoloured areas. Better to lose a piece than include a leaking one.',
        true,
      ),
      s(
        'Measure the thickness of every piece',
        'Digital micrometer, gently, at three points, without compressing. Record the mean for each piece with that cell\u2019s data. Following Lobo et al. (2025) and Zhao, Zhao et al. (2025), either select pieces within a narrow band — for example 0.6–1.0 mm — or keep all and correct the flux afterwards.',
        'Decide which before you start and state it in the methods. This single step is what separates a defensible permeation chapter from an indefensible one.',
        true,
      ),
      s(
        'Mount, and check integrity before dosing',
        'Mucosal side up, clamped without stretching, no bubbles below. Add sodium fluorescein to the donor and assay the receptor after 30 min, or measure transepithelial electrical resistance if available.',
        'Reject any cell exceeding your agreed threshold, before the drug goes on, so a leaking cell is not wasted on a real sample.',
        true,
      ),
      s(
        'Equilibrate',
        'Receptor filled with pre-warmed buffer, stirring at a fixed speed, 34 °C, 30 min.',
        undefined,
        true,
      ),
      s(
        'Dose the three arms',
        '0.5 mL weighed into the donor: the full formulation, the formulation without DDM, and a plain sumatriptan solution at the same concentration. For the gel arms, add 100 µL of simulated nasal fluid and wait 2 min. Cover the donor.',
        'An uncovered donor on a warm cell dries within an hour and the driving concentration rises — a slow, invisible error.',
        true,
      ),
      s(
        'Sample',
        '0.5 mL at 15, 30, 60, 90, 120, 180, 240, 300 and 360 min, replacing with pre-warmed buffer.',
        undefined,
        true,
      ),
      s(
        'Assay and plot',
        'Cumulative amount permeated per unit area against time. The steady-state portion gives the flux.',
        'Expect a lag phase then a straight line. No straight portion means the tissue is failing or the donor is depleting. Check your assay LOQ against what you are measuring — this is where a UV method often fails and HPLC becomes necessary.',
        true,
      ),
      s(
        'Repeat the integrity check after the run',
        'The fluorescein marker again, on the same cells, at the end.',
        'If integrity has fallen much more in the DDM arms than the others, part of what you measured is damage rather than reversible enhancement. That is a real and important finding, and it links straight to the ciliotoxicity work. Report it either way.',
        true,
      ),
      s(
        'Account for all the drug at the end',
        'Assay the donor residue, rinse and assay the tissue surface, and extract the tissue to measure what is retained inside it.',
        'Tissue retention is a result in its own right for a mucoadhesive formulation — drug held in the mucosa is drug not yet cleared. Mardikasari et al. (2024) report retention alongside permeation; do the same.',
        true,
      ),
      s(
        'Fix tissue for histology',
        'A piece from a dosed cell in each arm and an undosed control, into 10 % neutral buffered formalin.',
        'This supports the safety argument and costs almost nothing once the tissue is in hand. See the mucosal safety procedure.',
      ),
    ],
    acceptance:
      'Every cell passes the integrity check before dosing.\nThickness recorded for every cell, within the selected band or corrected for.\nA clear steady-state portion of at least four points, R² ≥ 0.98.\nSix replicates with a relative standard deviation not more than 25 % on flux.\nMass balance (permeated + donor residue + tissue retained + surface rinse) 85–115 % of the dose.\nEnhancement ratio of the DDM-containing formulation over the DDM-free formulation significantly above 1, by t-test.\nPost-run integrity not materially worse in the DDM arms than the others.',
    calculations:
      'Steady-state flux Jss (µg/cm²/h) = slope of cumulative amount per unit area against time.\n\nPermeability coefficient Kp (cm/h) = Jss / C₀.\n\nLag time (h) = x-intercept of the extrapolated steady-state line.\n\nEnhancement ratio = Jss with DDM / Jss without DDM. This is the number the chapter turns on, and it is the direct bench analogue of what Krieter et al. (2019) showed in vivo.\n\nThickness correction: for simple diffusion Jss is inversely proportional to path length, so normalise to a reference thickness. Report both raw and corrected flux and say what you did.\n\nCalculators → Diffusion cell gives flux, Kp and lag time from a pasted table.',
    safety:
      'Animal tissue: biological hazard. Gloves, coat, dedicated instruments, clinical waste, bench disinfected.\nFormalin is a sensitiser and suspected carcinogen — fume hood only, closed container, local disposal route.\nSharp instruments: cut away from yourself, blades to a sharps bin.',
    troubleshooting:
      'Enormous scatter in flux — thickness variation first, then tissue quality. Measure, select or correct, and report the range.\n\nNo drug in the receptor at all — the tissue is intact and sumatriptan simply crosses poorly, which is the whole reason for the enhancer, or your assay is not sensitive enough. Check the LOQ before concluding anything.\n\nDrug appears immediately with no lag — tissue torn or mounted upside down. The integrity check should have caught it.\n\nFlux falls after 3–4 h — the tissue is dying, or the donor is depleting. Shorten to 4 h and say why, or use an Ussing chamber with oxygenated buffer.\n\nMass balance below 85 % — drug bound to the cell, tissue or clamp. Rinse everything and assay the rinsings; add a tissue extraction step.\n\nThe formulation gives lower flux than a plain solution — entirely possible and not a failure. A gel slows release, so flux may fall while residence rises. The relevant comparison is the amount permeated over the realistic nasal residence time, not flux alone. Make that argument explicitly, and note that this is precisely why the in vivo study is needed.\n\nThe enhancement ratio is close to 1 — check the DDM concentration is above its critical micelle concentration in the vehicle, check the DDM batch, and check the contact time. If it is genuinely close to 1, that is a result: report it and discuss why, rather than quietly raising the concentration until it looks better.\n\nTissue arrives later than planned — run the integrity check and, if it fails, do not use it. A day lost is better than a chapter built on leaking tissue.',
    otherRefs:
      'Lobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics\n\nNote: two entries in your library — Lobo (2025a) and one of the Zhao (2025) entries on the same subject — appear to share a DOI. Check which is which before citing.',
    notes:
      'Do a full practice run with tissue before the real experiment: dissection, mounting and the integrity check, with no drug. The first time is always slow and clumsy, and tissue is too valuable to learn on.\n\nThe thickness problem is what your examiners will probe, because two of your own references are about it. Have the answer ready: how you measured it, what range you accepted, and whether you corrected.',
  },
  {
    id: 'ciliotoxicity',
    name: 'Nasal mucosal safety: ciliary beat frequency, histology and cell viability',
    stage: 'Evaluation',
    summary: 'Proof the enhancer does not damage the nose. With DDM in the formula this is not optional.',
    basedOn:
      'Tratnjek, L. et al. (2021), In vitro ciliotoxicity and cytotoxicity testing of repeated chronic exposure to topical nasal formulations for safety studies — the design of this procedure, including the repeated-exposure arm\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on human nasal mucociliary clearance and ciliary beat frequency — the endpoint and what normal looks like\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems — the histology arm\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges during drug development\nMunjal, S. et al. (2017), Long-term safety and tolerability of DFN-02 — the clinical tolerability evidence for repeated nasal DDM that your bench work has to be consistent with',
    duration: 'A day for the ciliary work, a week for histology to come back',
    objective:
      'To show that the formulation, at the DDM concentration and exposure the nose would see, does not stop ciliary beating, damage the epithelium, or kill nasal epithelial cells — and that any effect is reversible.',
    scope:
      'The final formulation, the formulation without DDM, and the placebo, against a negative control (saline) and a positive control (benzalkonium chloride 0.1 %).\n\nThis is the chapter that justifies everything else. A gel that releases beautifully and flattens the cilia is not a nasal formulation. Because your formulation contains a permeation enhancer, this work is not a formality — it is the counterweight to the permeation chapter, and the two must be read together.',
    materials:
      'Excised nasal mucosa with intact ciliated epithelium, or RPMI 2650 cells or a reconstituted nasal epithelium\nLocke-Ringer or Krebs solution, oxygenated\nFormulation; formulation without DDM; placebo; saline; benzalkonium chloride 0.1 %\n10 % neutral buffered formalin\nMTT or comparable viability reagent',
    equipment:
      'Light microscope with a high-speed camera, or a stroboscopic source\nTemperature-controlled stage at 34 °C\nDissecting microscope and fine instruments\nHistology service for sectioning and staining\nPlate reader and carbon dioxide incubator, for cell work',
    critical:
      'Realistic exposure. The undiluted formulation for the contact time it would really have. If you dilute, justify it.\nTemperature. Ciliary beat frequency roughly doubles over 10 °C. Hold 34 °C and state it; comparing a room-temperature measurement with a literature value at 37 °C is meaningless.\nControls on the same tissue, the same day. Between-animal variation in beat frequency is large.\nBaseline before exposure, for every piece, reported as change from its own baseline.\nRecovery after washing. A temporary slowing that recovers is a very different finding from permanent arrest — and for a surfactant enhancer, reversibility is the whole argument.',
    steps: [
      s(
        'Prepare tissue with visibly beating cilia',
        'Fresh mucosa within 1–2 h of slaughter. Small pieces epithelium-up in a shallow dish of oxygenated Locke-Ringer at 34 °C.',
        'Look down the microscope first. If nothing is beating, the tissue is no good and nothing after this point is worth doing. Beating shows at the cut edges as a shimmer.',
        true,
      ),
      logs(
        s(
          'Record the baseline beat frequency',
          'Film at least 200 frames per second for a few seconds at three fields per piece. Count beats per second by frame counting or by the frequency analysis in your software.',
          'Record a baseline for every piece. Values near 8–15 Hz at 34 °C are typical (Jiao and Zhang 2019), but use your own untreated controls as the reference, not a literature number.',
          true,
        ),
        CILIA,
      ),
      s(
        'Expose, with all arms in parallel on tissue from the same animal',
        'Formulation, formulation without DDM, placebo, saline and the positive control. Contact times of 15, 30 and 60 min, everything at 34 °C.',
        'The formulation-without-DDM arm is what tells you whether any effect is the enhancer or the polymer. Without it you cannot attribute the result.',
        true,
      ),
      s(
        'Measure during exposure',
        'Beat frequency at 5, 15, 30 and 60 min, at the same fields.',
        'Compare each piece with its own baseline and report as percentage of baseline.',
        true,
      ),
      s(
        'Wash and test recovery',
        'Remove the formulation, rinse gently three times with warm Locke-Ringer, measure at 15, 30 and 60 min after washing.',
        'Recovery above 80 % of baseline within an hour is reassuring and is the result you need for a surfactant enhancer. No recovery after an hour is a serious finding and must be reported, not buried.',
        true,
      ),
      s(
        'Fix tissue for histology',
        'Pieces from each group into 10 % neutral buffered formalin, labelled, for paraffin embedding and haematoxylin and eosin staining.',
        'Ask the histologist to report blind, without knowing which group is which. It makes the conclusion far more credible.',
        true,
      ),
      s(
        'Score the sections',
        'Against the untreated control: loss of cilia, epithelial thinning or detachment, vacuolation, inflammatory infiltrate, goblet cell changes, submucosal oedema. Score each 0 = normal to 3 = severe, following the approach of Pandey et al. (2019).',
        'Have a pathologist or experienced supervisor confirm the scoring. Photograph representative fields at the same magnification with a scale bar.',
        true,
      ),
      s(
        'Cell viability, if you have cell culture',
        'RPMI 2650 or a reconstituted nasal epithelium, exposed to the formulation diluted in culture medium for 24 h, then MTT, expressed as a percentage of untreated controls.',
        'Above 80 % is the usual threshold for non-cytotoxic. Include the positive control so the assay is shown to work.',
      ),
      s(
        'Repeated exposure',
        'Follow Tratnjek et al. (2021): repeated exposures over several days rather than one, because a migraine patient may dose more than once and the marketed DDM product is used repeatedly.',
        'A single 30-minute exposure does not support a claim of safety for repeated use. This arm is what connects your bench data to the clinical tolerability evidence of Munjal et al. (2017).',
        true,
      ),
      s(
        'Write it up with all the controls visible',
        'A table of beat frequency as percentage of baseline for each group at each time, the recovery data, histology scores, and representative photomicrographs.',
      ),
    ],
    acceptance:
      'Saline control retains at least 90 % of baseline beat frequency throughout — if not, the tissue or conditions are at fault and the run is void.\nPositive control shows a clear, large reduction, otherwise the test is not sensitive enough to detect harm.\nFormulation retains at least 70–80 % of baseline during exposure and recovers above 80 % within an hour of washing. Set your threshold in advance with a reference.\nHistology scores for the formulation not significantly worse than the negative control.\nCell viability above 80 % of untreated, where measured.\nAny difference between the DDM and DDM-free arms quantified and discussed.',
    calculations:
      'Beat frequency as a percentage of each piece\u2019s own baseline = frequency at time t / baseline × 100.\n\nCompare groups with repeated-measures analysis, or one-way ANOVA on the percentage-of-baseline values at each time with Tukey. Histology scores are ordinal — use a non-parametric test.\n\nViability (%) = (absorbance treated − blank) / (absorbance untreated − blank) × 100.',
    safety:
      'Animal tissue and cell culture: biological hazard, appropriate containment, clinical waste.\nFormalin in the fume hood only.\nBenzalkonium chloride 0.1 % as positive control is deliberately damaging — goggles and gloves, clearly labelled so it is never confused with anything else. Note that your own formulation deliberately contains no benzalkonium chloride.\nMTT reagent is harmful; follow the kit instructions.',
    troubleshooting:
      'No beating in any piece — tissue too old, too cold, or damaged in dissection. Collect fresh, keep at 34 °C in oxygenated buffer, dissect more gently. This is the commonest reason the experiment fails entirely.\n\nBaselines vary hugely between pieces — normal, and exactly why each piece is compared with its own baseline.\n\nThe gel is too viscous to see through — a real practical problem. Use a thinner layer, an inverted microscope viewing from below, or measure immediately after washing the gel off rather than through it. Say which you did.\n\nThe positive control shows little effect — exposure too short or too dilute, or the tissue is already compromised. Fix the positive control before trusting any negative result.\n\nBeat frequency falls in the saline control too — the tissue is drying or cooling. Keep it covered with buffer and check the stage temperature.\n\nHistology comes back "autolytic changes throughout" — fixed too late. Fix within minutes of the end of exposure, in at least ten times the tissue volume of formalin.\n\nViability fine but cilia stop — not a contradiction. MTT measures metabolic activity in a cell line without cilia; ciliary arrest is a more sensitive endpoint for a nasal product. Report both and let the more sensitive one lead the conclusion.\n\nThe DDM arm slows the cilia and does not fully recover — this is the result that would change the formulation. Lower the DDM concentration, repeat, and find the concentration at which permeation is still enhanced and the cilia still recover. That trade-off curve is the single most valuable figure you could produce in this project.',
    otherRefs:
      'Li, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the enhancer class and its tolerability\nLipton, R.B. et al. (2019), DFN-02 randomised controlled trial — the clinical counterpart\nHernandez, A.K. et al. (2025), Intranasal pH and olfactory function — another reason to keep the vehicle within the tolerated pH range',
    notes:
      'Plan this for the same day as the permeation study. The tissue is already in hand, the dissection is done, and both chapters are served by one trip to the abattoir.\n\nMake the DDM concentration one of the groups rather than testing only the final formulation. The concentration at which enhancement is gained and ciliary function is still preserved is the real answer to the question this project asks.',
  },
  {
    id: 'spray',
    name: 'Spray performance: shot weight, droplet size, spray pattern and plume',
    stage: 'Evaluation',
    summary: 'The device is part of the formulation. A gel that will not spray properly is not a nasal product.',
    basedOn:
      'Doub, W.H. et al. (2023), Laboratory performance testing of aqueous nasal inhalation products for droplet/particle size distribution — the measurement conditions used below\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S. — what has to be measured and why\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products: CMC documentation\nEMA guideline (2006), Pharmaceutical quality of inhalation and nasal products\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices\nMahdi, M.H. et al. (2015) and Robinson, T.E. et al. (2021) — sprayability of gellan systems specifically',
    duration: 'Two days, more if droplet sizing has to be booked externally',
    objective:
      'To characterise how the formulation behaves through the intended nasal spray device: mass delivered per actuation, droplet size distribution, spray pattern and plume geometry.',
    scope:
      'The final formulation, the placebo and water, through the actual device.\n\nThis is the part of nasal formulation work most often left out of a thesis and the part regulators care about most. Droplets below about 10 µm can reach the lung; droplets above about 120 µm tend to drip out. The useful window is roughly 20–120 µm, and a gellan solution sits right at the edge of what a conventional pump can do — which is exactly the problem Mahdi et al. (2015) and Robinson et al. (2021) address.',
    materials:
      'Formulation, placebo and water\nThe intended spray device: pump, actuator and container, with its specification sheet\nThin-layer chromatography plates or dyed filter paper for the spray pattern',
    equipment:
      'Analytical balance 0.1 mg\nActuation station if available; otherwise a consistent hand technique with a written protocol\nLaser diffraction droplet sizer, or access to one\nHigh-speed camera or laser-sheet imaging, for plume geometry\nRuler and camera on a stand\nVernier calipers',
    critical:
      'Priming. Fix and state the number of priming actuations.\nActuation force and speed. A hand actuation varies; a station does not. If you must do it by hand, use the same person and a written technique, and say so.\nDistance and angle, typically 3 cm and 6 cm from the actuator tip. Fix them.\nTemperature controlled and stated, because viscosity moves with it.\nThe device is part of the result: record manufacturer, pump model, metered volume and actuator orifice.',
    steps: [
      s(
        'Record the device fully',
        'Manufacturer, pump reference, nominal metered volume, actuator orifice diameter, closure. Photograph it.',
        'A thesis that says "a nasal spray pump was used" is not reproducible. Give the part number.',
        true,
      ),
      s(
        'Prime and fix the protocol',
        'Actuate until the spray is consistent, usually five to ten times, and record the number. Fix the actuation force and speed, or the station settings.',
        undefined,
        true,
      ),
      logs(
        s(
          'Shot weight uniformity',
          'Weigh the device, actuate once into a tissue, reweigh. Ten actuations at the beginning, ten in the middle and ten at the end of the container.',
          'Relative standard deviation under 5 % within a group, and beginning, middle and end in agreement. A viscous formulation often delivers less than nominal — a real finding that changes your dose.',
          true,
        ),
        SHOT_WEIGHT,
      ),
      s(
        'Spray pattern',
        'Actuate onto a thin-layer plate or dyed filter paper at fixed distances, typically 3 cm and 6 cm, five actuations at each onto fresh targets.',
        'Measure the longest and shortest diameters and calculate the ovality ratio Dmax/Dmin. Near 1 means a symmetrical round pattern. Above about 1.3 the plume is lopsided and deposition will be uneven.',
        true,
      ),
      s(
        'Plume geometry',
        'Photograph or film from the side against a dark background with a scale in frame. Measure plume angle and width at a fixed distance.',
        'A wide plume (typically 30–70°) deposits at the front of the nose; a narrow one travels further back. Which you want depends on where you are targeting — see the nasal cast procedure and Martin et al. (2021) on the upper versus lower nasal space.',
        true,
      ),
      logs(
        s(
          'Droplet size distribution',
          'Laser diffraction at 3 cm and 6 cm, five actuations at each, reporting Dv10, Dv50, Dv90, span and the volume fraction below 10 µm, following Doub et al. (2023).',
          'Dv50 in the 30–70 µm range is a typical nasal target. The fraction below 10 µm must be small — this is what could reach the lung and regulators look at it specifically. If your laboratory has no sizer, ask a contract laboratory or a device supplier; this measurement is worth paying for.',
          true,
        ),
        DROPLETS,
      ),
      s(
        'Compare with water and placebo',
        'Water through the same device as the device\u2019s best case; placebo as the viscosity-matched control.',
        'The difference between water and your formulation is the cost of the viscosity, and it quantifies the sprayability trade-off the design of experiments is balancing.',
        true,
      ),
      s(
        'Test at the storage temperature extremes',
        'Shot weight, and droplet size if possible, at 5 °C, 25 °C and 30 °C.',
        'A gellan solution is more viscous when cold. If it will not spray straight from a refrigerator, that is a storage instruction, and it should come from data rather than from assumption.',
      ),
      s(
        'Check for clogging',
        'Leave a primed device for 24 h, 72 h and one week without actuating, then actuate and compare the first shot with a freshly primed one.',
        'An in situ gel is exactly the kind of product that dries in the actuator orifice between uses, and gellan dries to a tough film. If the first shot after a week is light or sprays as a jet, say so; it is a genuine limitation of this dosage form and discussing it honestly is better than ignoring it. Kopongpanich et al. (2025) looked at exactly this kind of in-use device behaviour.',
        true,
      ),
    ],
    acceptance:
      'Shot weight relative standard deviation ≤ 5 % within a group; beginning, middle and end means within 10 % of each other.\nOvality ratio ≤ 1.3 at both distances.\nDv50 within the target range chosen and justified, commonly 30–70 µm.\nVolume fraction below 10 µm small and consistent; state your limit with its reference.\nSprays as a plume, not a jet, at all three temperatures.\nFirst shot after a week of standing within 20 % of a freshly primed shot.',
    calculations:
      'Shot weight (mg) = mass before − mass after, per actuation.\n\nDose per actuation (mg) = shot weight (g) × drug concentration (mg/g). Use the measured shot weight, not the nominal volume.\n\nOvality ratio = Dmax / Dmin.\n\nSpan = (Dv90 − Dv10) / Dv50. A smaller span means a more uniform spray.\n\nCalculators → Spray dosing gives dose per actuation, doses per container and the overfill needed.',
    safety:
      'Spray into a fume hood or a contained booth. You are aerosolising an active drug.\nLaser diffraction instruments use class 3B lasers — follow local rules and never look into the beam.\nEye protection when actuating towards a target.',
    troubleshooting:
      'The device delivers a jet, not a spray — too viscous for that pump. Reduce the gellan, or change to an actuator with a larger orifice and a swirl chamber designed for viscous products. Device suppliers make pumps specifically for gels and will advise.\n\nShot weight well below nominal — the pump cannot draw a viscous liquid fast enough. Check whether slower actuation helps; if so, state the actuation technique as part of the method.\n\nShot weight falls towards the end of the container — the dip tube is not reaching the liquid, or the formulation has thickened at the bottom.\n\nSpray pattern is a crescent — partially blocked orifice, or off-axis actuation. Clean and repeat with the station.\n\nDroplet size much larger than expected — viscosity again. Plot Dv50 against low-shear viscosity across your formulations; it makes an excellent figure and directly supports the optimisation.\n\nA large fine fraction below 10 µm — unusual for a viscous formulation. Check the measurement distance and that the instrument sees the fully developed plume.\n\nThe device clogs between uses — a known limitation of in situ gelling sprays, and gellan is particularly prone to it because it dries to a film. Try a lower gellan concentration, a humectant such as the mannitol already present at a higher level, or a device with a tip seal. Whatever you find, report it.\n\nThe formulation foams in the container — the DDM. Fill with minimal headspace and do not shake before use; add that to the in-use instructions.',
    otherRefs:
      'Martin, V. et al. (2021), Nasal delivery of acute medications for migraine: the upper versus lower nasal space\nWilliams, G. and Suman, J.D. (2022), In vitro anatomical models for nasal drug delivery\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'If your laboratory has no droplet sizer, do everything else well — shot weight, pattern, plume, clogging — and be explicit about what you could not measure.\n\nTalk to a device supplier early. They give pump and actuator samples to students and know which of their products handle viscous formulations. Choosing the device before optimising the formulation saves a great deal of trouble.',
  },
  {
    id: 'cast',
    name: 'Deposition in a 3D nasal cast: where the spray actually lands',
    stage: 'Evaluation',
    summary: 'Upper nasal space or lower? For a migraine drug this is the question that decides onset.',
    basedOn:
      'Williams, G. and Suman, J.D. (2022), In vitro anatomical models for nasal drug delivery — the model types, their limits and how to run them\nMartin, V. et al. (2021), Nasal delivery of acute medications for migraine: the upper versus lower nasal space — why the target region matters for a triptan specifically\nPerkušić, M. et al. (2023), Chitosan-based thermogelling system for nose-to-brain delivery: optimising formulation properties and nasal deposition profile — a worked deposition study on an in situ gel\nDoub, W.H. et al. (2023), Laboratory performance testing of aqueous nasal products — the spray characterisation that feeds into deposition\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices',
    duration: 'Two days once the cast is available',
    objective:
      'To measure how the sprayed formulation distributes within an anatomically realistic nasal cavity model, and how that distribution changes with administration angle, inspiratory flow and formulation viscosity.',
    scope:
      'The final formulation and, for comparison, water and the placebo, in a sectioned nasal cast at defined head and device angles.\n\nWhy this matters for a triptan. The upper nasal space is richly innervated by the trigeminal and olfactory nerves and is drained by the richer vasculature; the lower space clears quickly towards the throat. Martin et al. (2021) argue specifically that for acute migraine medication the upper nasal space is the target. A spray that deposits at the nasal valve and runs out of the nostril, or runs down the throat, has not delivered the dose where it is wanted — however good the gel is.',
    materials:
      'Formulation, placebo and water\nA sectioned 3D nasal cast — printed from a CT or MRI dataset, or a commercial model\nA water-soluble dye compatible with your assay, or the drug itself assayed directly\nExtraction solvent for recovery from each section\nCoating fluid, if your protocol wets the cast surface first',
    equipment:
      '3D-printed sectioned nasal cast, ideally separable into nostril/vestibule, nasal valve, lower turbinate, middle and upper turbinate, olfactory region and nasopharynx\nA stand that holds the cast at a defined head angle\nVacuum pump or flow generator for simulated inspiration\nFlow meter\nThe intended spray device\nUV spectrophotometer or HPLC\nCamera, for photographing the wetted surfaces',
    critical:
      'The cast is a model, not a nose. It has no cilia, no mucus flow, rigid walls and no breathing cycle except the one you impose. State its limitations plainly; Williams and Suman (2022) set out exactly what these models do and do not represent.\nAngles, fixed and reported. Head angle, device insertion depth and device angle all change the answer substantially, and they are the variables a patient varies in practice.\nInspiratory flow. Fix it and state it; 0, 15 and 30 L/min are common choices.\nSurface condition. A dry plastic surface does not behave like wet mucosa. If your protocol coats the cast, coat it the same way every time and say so.\nRecovery from every section, with a demonstrated extraction method, and a mass balance.',
    steps: [
      s(
        'Describe and photograph the cast',
        'Source of the anatomy, how it was produced, the sections it separates into and their anatomical names, the material, and the internal surface finish. Photograph it assembled and separated.',
        'This description is a methods paragraph in itself. A deposition result is meaningless without knowing whose nose the cast represents.',
        true,
      ),
      s(
        'Fix and record the administration geometry',
        'Head angle (for example upright, or tilted back 20–45°), insertion depth of the actuator tip into the nostril, and the device angle relative to the sagittal and coronal planes. Mark the device so the depth is reproducible.',
        'Choose at least two geometries: one that represents the instruction on a typical patient leaflet, and one aimed at the upper nasal space following Martin et al. (2021). The comparison between them is the point of the experiment.',
        true,
      ),
      s(
        'Set the inspiratory flow',
        'Connect the flow generator to the nasopharyngeal outlet and set the flow — commonly 0 (breath-hold), 15 and 30 L/min. Verify with the flow meter.',
        'Report the flow with every result. A spray tested without flow and one tested at 30 L/min can deposit quite differently.',
        true,
      ),
      s(
        'Prepare the cast surface',
        'Assemble, seal the joints, and if your protocol uses a coating, apply it uniformly and let it equilibrate.',
        'Check for leaks at the joints before you spray. A leak at a section boundary moves drug between compartments and invalidates the regional result.',
        true,
      ),
      s(
        'Actuate',
        'Prime the device as in the spray procedure, then deliver the stated number of actuations into the nostril at the fixed geometry, with the flow running.',
        'One operator for a whole series. Record the actual actuation each time; if one misfires, discard that run rather than keeping it.',
        true,
      ),
      s(
        'Photograph the deposition before you take it apart',
        'If you used a dye, photograph each region through the transparent sections, or photograph each section immediately on opening, from a fixed position with a scale.',
        'These photographs are often the most persuasive figure in the chapter. Take them before any washing.',
        true,
      ),
      s(
        'Disassemble and recover drug from every section',
        'Separate the sections carefully, and wash each with a measured volume of extraction solvent, repeating until recovery is complete. Include the actuator tip, the nostril seal and anything that ran out of the nostril.',
        'Prove the extraction is complete: spike a known amount onto a clean section and recover it. Recovery below 95 % per section means you are losing drug somewhere and the regional percentages are wrong.',
        true,
      ),
      logs(
        s(
          'Assay and compute the regional distribution',
          'Assay each wash. Express each region as a percentage of the total recovered, and separately as a percentage of the dose delivered.',
          'Report both. Percentage of recovered tells you the distribution; percentage of dose delivered tells you how much was lost before it got in.',
          true,
        ),
        DEPOSITION,
      ),
      s(
        'Check the mass balance',
        'Total recovered across all sections plus device plus run-out, against the measured shot weight × concentration.',
        'Between 90 and 110 % is a reasonable target for a cast study. Below that, something is adsorbing to the cast material or draining into a joint; find it before reporting regional percentages.',
        true,
      ),
      s(
        'Compare formulation, placebo and water',
        'The same geometry and flow for all three.',
        'Water shows what the device alone does. The difference is the effect of your viscosity — the direct link between the rheology chapter and where the dose lands, and a genuinely interesting result either way.',
        true,
      ),
      s(
        'Replicate and analyse',
        'At least three runs per condition, five if the variability is high.',
        'Compare regional percentages between conditions with one-way ANOVA and Tukey, or with a two-way analysis if you are crossing angle with flow. Analysis → Statistics bench.',
        true,
      ),
    ],
    acceptance:
      'Mass balance 90–110 % of the delivered dose.\nSection extraction recovery demonstrated above 95 %.\nThree replicates with a relative standard deviation under about 20 % in the major depositing regions.\nA measurable fraction reaching the target region, with the target region named and justified in advance.\nLittle or no formulation recovered from the nasopharyngeal outlet under breath-hold conditions.\nThe difference between the two administration geometries quantified.',
    calculations:
      'Regional deposition (% of recovered) = drug in that section / total recovered × 100.\n\nRegional deposition (% of delivered dose) = drug in that section / (shot weight × concentration × number of actuations) × 100.\n\nUpper-to-lower ratio = drug in the upper turbinate and olfactory sections / drug in the lower turbinate and vestibule sections. A single number that captures the targeting argument, and an excellent response variable for the design of experiments.\n\nMass balance (%) = total recovered everywhere / dose delivered × 100.',
    safety:
      'Spray into a hood or booth; you are aerosolising an active drug.\nThe flow generator moves air through the cast and out — vent it into the hood.\nExtraction solvents as their safety data sheets require.\nThe cast is usually a printed polymer; do not use a solvent that attacks it. Test the solvent on an offcut first, or you will dissolve the model.',
    troubleshooting:
      'Everything deposits in the vestibule and nothing goes further — the plume is too wide, the insertion is too shallow, or the actuation is too slow. Check the plume angle from the spray procedure and try a deeper insertion and a steeper angle.\n\nA large fraction reaches the nasopharyngeal outlet — the plume is too narrow or the inspiratory flow is too high, and in a patient this would be swallowed. Report it; it is a real limitation of that geometry.\n\nMass balance well below 90 % — drug adsorbed to the cast material, or liquid trapped in a joint. Wash the joints separately and include them, and test adsorption by spiking a clean section.\n\nHuge variability between runs — the geometry is not actually being reproduced. Mark the device for insertion depth and use a jig for the angle. Variability in a cast study is almost always the operator, not the formulation.\n\nThe formulation gels in the cast and will not wash out — expected to some degree, and a sign the gel works. Use a larger volume of extraction solvent with longer soaking, and demonstrate the recovery by spiking. If it still will not recover, assay the gel in place by dissolving the whole section wash with a sequestrant such as citrate, which breaks the calcium crosslinks.\n\nNo cast available — say so and do not invent the data. The spray pattern, plume geometry and droplet size from the spray procedure still support an argument about likely deposition, and Williams and Suman (2022) can be cited for what such a study would add. An honest gap is far better than a weak surrogate presented as deposition.',
    otherRefs:
      'Forbes, B. et al. (2025), Advances in nasal biopharmaceutics to support product development\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products\nLi, G. et al. (2023), Efficacy and safety of intranasal agents for the acute treatment of migraine — for why onset, and therefore deposition, matters clinically',
    notes:
      'If your institution has a 3D printer and access to an anonymised CT dataset, a sectioned cast is a realistic student project in its own right and makes the chapter much stronger. Allow time for several printing attempts; the first cast rarely seals properly.\n\nThe upper-to-lower deposition ratio is the response that ties this chapter to the clinical argument in Martin et al. (2021). If you report one number from this work, report that one.',
  },
  {
    id: 'rheology',
    name: 'Rheology: flow curves, shear thinning and structure recovery',
    stage: 'Evaluation',
    summary: 'Whether it sprays, whether it stays, and whether the gel comes back after the actuator shears it.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the sprayability-versus-structure argument this whole procedure serves\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion\nFiorica, C. et al. (2021), Physicochemical and rheological characterization of different low molecular weight gellan gum products and derived ionotropic crosslinked hydrogels — the measurement set\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery: formulation, characterization and applications\nDayal, P. et al. (2005), Box-Behnken design in the development of a nasal drug delivery system: characterization of viscosity — viscosity as a design response',
    duration: 'A full day on a rheometer; half a day with a Brookfield viscometer',
    objective:
      'To characterise the flow behaviour of the formulation before and after gelation: viscosity at the shear rates of spraying and of residence, the shear-thinning index, and how much structure returns after the shear of an actuation.',
    scope:
      'All formulations in the design, at 25 °C (storage and spraying) and 34 °C (nasal mucosa), before and after contact with simulated nasal fluid.\n\nThe physical argument you are building: the formulation must be thin at the high shear of an actuator, roughly 1000–10 000 s⁻¹, so that it sprays, and thick at the low shear it experiences sitting on the mucosa, roughly 0.01–10 s⁻¹, so that it stays. A strongly shear-thinning fluid does both. Demonstrating that is the single best argument that your formulation will work as a nasal spray, and it is exactly the case Mahdi et al. (2015) and Robinson et al. (2021) make for gellan fluid gels.',
    materials:
      'Formulation samples, bubble-free, at least 20 mL per full run\nSimulated nasal fluid at 34 °C\nLow-viscosity silicone oil for the solvent trap\nCertified viscosity standards',
    equipment:
      'Rotational rheometer with Peltier control; cone-and-plate (40 mm, 1–2°) for the liquid, parallel plate (20–40 mm, 0.5–1 mm gap) for the gel\nSolvent trap or evaporation cover\nOR a Brookfield-type viscometer with small-sample adapter and thermostatted jacket\nCalibrated thermometer',
    critical:
      'Load the sample as a liquid, before gelation. Loading a formed gel shears it apart.\nRest 5 min at the measurement temperature after loading, so the structure recovers from loading.\nEvaporation. A thin film at 34 °C dries at the edge within minutes and viscosity climbs for the wrong reason.\nThe linear viscoelastic region, established first for any oscillatory work.\nGap zeroed at the measurement temperature, because the instrument expands as it warms.\nTrim the edge cleanly. An over-filled edge adds an unknown amount of sample and inflates every reading.',
    steps: [
      s(
        'Calibrate and check the instrument',
        'Run a certified viscosity standard at 25 °C. It must read within its stated tolerance.',
        'Do this at the start of every measurement day and record it. An uncalibrated rheometer produces beautiful, confident, wrong numbers.',
        true,
      ),
      s(
        'Load, equilibrate and rest',
        'Pipette the liquid formulation onto the lower plate, lower the geometry to the measuring gap, trim the edge, bring to 25 °C, fit the solvent trap, wait 5 min without shearing.',
        undefined,
        true,
      ),
      s(
        'Flow curve at 25 °C',
        'Shear rate sweep 0.01 to 1000 s⁻¹, logarithmic, 10 points per decade, 10 s per point or until steady.',
        'Plot viscosity against shear rate on log-log axes. Read off the viscosity at 10 s⁻¹ (residence) and at 1000 s⁻¹ (spraying) and report both. A single "viscosity" figure for a shear-thinning fluid is meaningless, and quoting one is a common weakness in this literature.',
        true,
      ),
      s(
        'Fit a flow model',
        'Power law (η = K·γ̇ⁿ⁻¹), and Herschel-Bulkley if there is a yield stress. Report K, n and the yield stress with the fit quality. Analysis → Rheology in the app fits Power law, Herschel-Bulkley, Bingham and Casson and ranks them.',
        'n well below 1 means strongly shear-thinning, which is what you want. n near 1 is Newtonian and will neither spray well nor stay. A yield stress means it will not flow until pushed — excellent for residence, poor for spraying. The balance is the point.',
        true,
      ),
      s(
        'Repeat at 34 °C and after contact with nasal fluid',
        'The same flow curve at 34 °C on fresh sample, and again on sample mixed with simulated nasal fluid at 34 °C.',
        'The jump in low-shear viscosity between these conditions is the quantitative statement of in situ gelation, and it is a better figure than any photograph. Report the ratio.',
        true,
      ),
      s(
        'Amplitude and frequency sweeps',
        'Amplitude sweep at 1 Hz, 0.01–100 % strain, both temperatures, to find the linear region and the critical strain at which the structure breaks. Then a frequency sweep at a strain inside that region, 0.1–100 rad/s.',
        'In the gelled state, G′ above G″ with both nearly frequency independent is a true gel. G″ above G′ at low frequency with a crossover is a concentrated solution. Which you have is a real conclusion.',
        true,
      ),
      s(
        'Thixotropy: the three-interval test',
        'Low shear (0.1 s⁻¹, 60 s) to establish the structure, high shear (1000 s⁻¹, 10 s) to mimic the actuator, then low shear again (0.1 s⁻¹, 300 s) while the viscosity recovers.',
        'Report the percentage of the original viscosity recovered at 10, 60 and 300 s. A formulation that recovers most of its structure within a minute will re-form its gel after spraying; one that does not will run down the nasal cavity. This is the experiment that connects sprayability to residence, and it is often missing from the literature. Analysis → Rheology computes the recovery percentages from a pasted table.',
        true,
      ),
      s(
        'Hysteresis loop, optional',
        'Ramp 0 to 1000 s⁻¹ over 2 min, hold 10 s, ramp down over 2 min. The area between the curves is the thixotropic area.',
        'A useful single comparative number across formulations, but less informative than the three-interval test. Report it alongside, not instead.',
      ),
      s(
        'Check the effect of DDM',
        'Run the flow curve with and without DDM at the formulation concentration, everything else identical.',
        'A surfactant can soften a polymer network. If the low-shear viscosity falls with DDM in, you have a real interaction to design around — raise the gellan and report the compensation.',
        true,
      ),
      logs(
        s(
          'Record everything with its conditions',
          'Geometry, gap, temperature, strain, frequency, rest time, solvent trap, and the model fits with their parameters. Attach the raw data files.',
          'Rheology results without their conditions cannot be compared with anything. State them in the thesis table, not only in the text.',
        ),
        RHEOLOGY,
      ),
    ],
    acceptance:
      'Viscosity at 1000 s⁻¹ and 25 °C low enough to spray through the chosen device — confirm by actually spraying it, not by the number alone.\nLow-shear viscosity at 34 °C after contact with nasal fluid at least an order of magnitude above the undiluted liquid at 25 °C.\nPower-law index n below about 0.7, confirming shear thinning.\nG′ above G″ in the gelled state, both nearly frequency independent.\nStructure recovery at least 70 % within 60 s in the three-interval test.\nReplicates within 10 % at the reported shear rates.',
    calculations:
      'Power law: η = K·γ̇^(n−1), so log-log viscosity against shear rate is a straight line of slope n−1.\n\nHerschel-Bulkley: τ = τ₀ + K·γ̇ⁿ. Bingham: τ = τ₀ + ηp·γ̇. Casson: √τ = √τ₀ + √(ηc·γ̇).\n\nStructure recovery (%) = viscosity at time t in the third interval / viscosity in the first interval × 100.\n\nThe app fits all four models, ranks them by adjusted R² and AIC, and gives the recovery percentages: Analysis → Rheology.',
    safety:
      'The rheometer geometry can trap fingers as it lowers — use the jog control.\nThe Peltier plate gets hot; let it cool before cleaning.\nSilicone oil is slippery — wipe spills immediately.',
    troubleshooting:
      'Viscosity climbs steadily through a long measurement — evaporation at the edge. Fit the solvent trap or seal with silicone oil and repeat.\n\nNoisy at low shear rates — torque below the instrument resolution. Use a larger geometry, or accept a higher minimum shear rate and say so.\n\nViscosity falls sharply and does not recover — sample ejected from the gap, or the gel fractured. Look at the edge; if sample has crept out, reload with a smaller gap and a cleaner trim.\n\nCone-and-plate and parallel plate disagree — expected for a structured sample. Cone-and-plate gives a uniform shear rate and suits the liquid; parallel plate suits the gel and lets you vary the gap. Choose one, state it, and keep it.\n\nG′ and G″ cross twice — usually an artefact of leaving the linear region at one end of the sweep. Re-run the amplitude sweep and use a lower strain.\n\nBrookfield readings depend on spindle and speed — they will, because the fluid is shear-thinning. Report spindle, speed and the shear rate if the instrument gives one, keep them identical across formulations, and say plainly that these are apparent viscosities.\n\nIt sprays in practice but the rheology says it should not — actuator shear rates exceed 1000 s⁻¹ and extensional flow matters too. Trust the spray test and discuss the limitation.\n\nRecovery is poor after the high-shear interval — the gellan network is breaking irreversibly. This matters: it means the gel will not re-form after the actuator. Lower the shear in the test to check it is not an artefact, then consider a lower gellan concentration or a different device.',
    otherRefs:
      'Tavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation\nDiryak, R. et al. (2018), Rapid gelation kinetics on contact with physiological fluids\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum',
    notes:
      'If you have only a Brookfield viscometer you can still do good work: measure at several speeds, report the apparent viscosity at each, and show the shear thinning by the fall in viscosity with speed. Be explicit about what the instrument can and cannot tell you.\n\nThe three-interval thixotropy test is the one to fight for if rheometer time is short. It answers the question a reviewer will ask: once you have sprayed it, does the gel come back?',
  },
  {
    id: 'mucoadhesion',
    name: 'Mucoadhesive strength: detachment force and work of adhesion',
    stage: 'Evaluation',
    summary: 'How hard the gel holds onto mucosa. The number that predicts how long it stays in the nose.',
    basedOn:
      'Bassi da Silva, J. et al. (2018), Assessing mucoadhesion in polymer gels: the effect of method type and instrument variables — read this before designing the experiment; the contact force, contact time and withdrawal speed below are chosen because of it\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan to improve the sprayability and mucoadhesion of a nasal spray\nMardikasari, S.A. et al. (2024), Mucoadhesive in situ nasal gel: ex vivo mucosal permeation and retention studies',
    duration: 'A day, including tissue preparation',
    objective:
      'To measure the force and the work required to detach the formulation from a mucosal surface, as a measure of how well it will resist mucociliary clearance.',
    scope:
      'All formulations, against excised nasal mucosa, or against a mucin surface where tissue is not available.\n\nBe honest about the method. A texture analyser against fresh mucosa is the strongest measurement; a modified balance against mucin is a reasonable and widely published substitute; rheological synergism with mucin measures something related but different. Say which you did and what it does and does not show — this is precisely the point Bassi da Silva et al. (2018) make.',
    materials:
      'Excised nasal mucosa (sheep, goat or porcine) from a licensed abattoir, used within 2–3 h, transported cold in phosphate-buffered saline or Krebs solution\nOR porcine gastric mucin type II, for a disc or dispersion\nSimulated nasal fluid\nPhosphate-buffered saline pH 6.8\nCyanoacrylate adhesive',
    equipment:
      'Texture analyser with a mucoadhesion rig, 10 mm cylindrical probe, temperature-controlled stage\nOR a modified two-pan balance with a platform and weight addition\nSurgical instruments, glass slides, filter paper\nThermostatted chamber or water jacket at 34 °C\nAnalytical balance',
    critical:
      'Tissue freshness. Collect cold, use within 2–3 h, keep wet at all times, never let it dry even briefly.\nContact force, contact time and withdrawal speed all change the answer (Bassi da Silva et al. 2018). Fix them, write them down, never change them mid-study. Typical: 0.5 N, 60 s, 1 mm/s.\nHydration of the tissue surface. Blot to a defined degree — "blotted once with filter paper" — and do exactly that every time.\n34 °C, so the gel is in the state it would be in the nose.\nAllow the gel to form before the probe comes down. Measuring the ungelled liquid tells you nothing.\nFresh tissue for every replicate.',
    steps: [
      s(
        'Obtain the tissue and the approvals',
        'Institutional clearance for abattoir tissue first. Take septal or turbinate mucosa, rinse in cold saline, transport in cold buffer on ice. Record species, site, and the interval between slaughter and use.',
        'Do not collect tissue without the paperwork. The thesis will need it.',
        true,
      ),
      s(
        'Prepare the tissue pieces',
        'Uniform pieces about 2 × 2 cm, mucosal surface identified. Remove underlying connective tissue carefully, keeping the epithelium intact. Keep every piece in buffer until used.',
        'Discard any piece with visible damage, bleeding or a torn surface.',
        true,
      ),
      s(
        'Mount the tissue',
        'One piece on the stage, one on the probe, mucosal surfaces facing, fixed with a thin ring of cyanoacrylate at the edges only. Let the adhesive set fully.',
        'Never let adhesive touch the contact area. Mount flat and unstretched.',
        true,
      ),
      s(
        'Equilibrate and wet',
        'Stage at 34 °C. Moisten both surfaces with 50 µL of simulated nasal fluid and blot once with filter paper, the same way every time.',
        undefined,
        true,
      ),
      s(
        'Apply the formulation and let it gel',
        '50 µL onto the lower tissue. Allow 2 min at 34 °C for the gel to form before the probe descends.',
        'This waiting step is essential for an in situ gel and is the step most often omitted. Without it you are measuring the adhesion of a liquid.',
        true,
      ),
      s(
        'Run the measurement',
        'Probe down at 0.5 mm/s to the set contact force, hold for the contact time, withdraw at 1 mm/s to 10 mm, recording force against distance throughout.',
        'The trace should rise as the probe descends, plateau during contact, then show a negative peak on withdrawal. No negative peak means no adhesion — check the formulation actually gelled.',
        true,
      ),
      logs(
        s(
          'Read both numbers off the trace',
          'Maximum detachment force (the depth of the negative peak) and work of adhesion (the area under the negative part of the curve).',
          'Report both. Peak force is what most papers quote; work of adhesion is the better measure because it accounts for how far the gel stretches before letting go.',
          true,
        ),
        MUCOADHESION,
      ),
      s(
        'Replicate properly',
        'Six determinations per formulation, each on fresh tissue, ideally from more than one animal.',
        'Mucoadhesion data are variable. Report the mean, the standard deviation and the number of animals.',
        true,
      ),
      s(
        'Run the controls',
        'Blank buffer, the placebo formulation, and a reference mucoadhesive such as 1 % carbomer or 2 % HPMC.',
        'The reference control lets your numbers be compared with other laboratories, whose absolute values will differ because their rigs do.',
        true,
      ),
      s(
        'If no tissue is available: the mucin alternative',
        '5 % w/v mucin dispersion in simulated nasal fluid, or mucin compressed into discs. Same rig, same settings.',
        'State clearly that this is a mucin model, not tissue, and that absolute values are not comparable with tissue results. Relative ranking between formulations is still valid and is what the optimisation needs.',
      ),
      s(
        'Record against the formulation',
        'Force, work of adhesion, every setting, tissue species and site, time since slaughter, number of replicates.',
      ),
    ],
    acceptance:
      'A clear negative peak on every trace.\nSix replicates with a relative standard deviation not more than 20 % — mucoadhesion is inherently variable and 20 % is realistic, not lax.\nFormulation significantly above placebo and buffer by one-way ANOVA with Tukey.\nThe reference mucoadhesive falls where the literature puts it relative to your formulations.',
    calculations:
      'Maximum detachment force (mN) read from the trace.\n\nWork of adhesion (µJ) = area under the force–distance curve during withdrawal. Calculators → Mucoadhesion integrates it from a pasted force–distance table.\n\nAdhesion per unit area (mN/cm²) = force / contact area. Report this if your probe area differs from the literature\u2019s, which it probably does.\n\nCompare with one-way ANOVA and Tukey in Analysis → Statistics bench.',
    safety:
      'Animal tissue is a biological hazard: gloves, coat, dedicated instruments, a designated bench, clinical waste disposal.\nFollow institutional rules for abattoir material and keep the paperwork.\nCyanoacrylate bonds skin instantly — use sparingly, with gloves, and keep acetone and the first-aid instructions to hand.\nDisinfect the rig and bench after every session.',
    troubleshooting:
      'No negative peak — the formulation did not gel, the tissue was too wet, or the contact force was too low. Check gelation first.\n\nResults fall steadily through a session — the tissue is drying or degrading. Re-moisten between runs, use fresh tissue each replicate, finish within 3 h.\n\nEnormous scatter — tissue variability between animals and sites. Use the same site, record it, increase replicates, and report the variability honestly; it is a property of the method.\n\nThe tissue tears instead of the gel detaching — adhesive has crept into the contact area, or withdrawal is too fast. Less adhesive, at the edges only, and slow the withdrawal.\n\nThe gel stays entirely on one side — cohesive failure within the gel rather than adhesive failure at the interface. Note which happened on every trace; it changes the interpretation.\n\nValues far from published figures — different probe area, contact force or tissue. Normal, and why the reference control matters. Compare within your own study.\n\nAdhesion falls when DDM is included — a surfactant at the interface can reduce adhesion. Measure with and without, report it, and weigh it against the permeation benefit. That trade-off is a genuine formulation finding and belongs in the discussion.\n\nNo tissue at all and the mucin discs crumble — use a mucin dispersion on filter paper, or measure rheological synergism between the formulation and a mucin dispersion, which needs only a rheometer.',
    otherRefs:
      'Bassi da Silva, J. et al. (2018) — again, for the instrument variables\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems\nJiao, J. and Zhang, L. (2019), Mucociliary clearance — what the adhesion has to resist',
    notes:
      'Book the texture analyser and arrange the tissue for the same morning. Tissue that arrives with no instrument free is wasted, and so is the trip.\n\nCite Bassi da Silva et al. (2018) when you justify your contact force, contact time and withdrawal speed, rather than copying numbers from a paper that never justified them either.',
  },
  {
    id: 'release',
    name: 'In vitro drug release through a dialysis membrane or Franz cell',
    stage: 'Evaluation',
    summary: 'How fast sumatriptan comes out of the gel. The core release chapter.',
    basedOn:
      'Jug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — the method-choice reference and the limitations stated below\nZhao, S., Le, T.S. et al. (2025), Physiologically relevant simulated nasal fluid for in vitro dissolution studies — the medium\nDayal, P. et al. (2005), Box-Behnken design in the development of a nasal drug delivery system: in vitro release — release as a design response\nGalgatte, U.C. et al. (2014), Development of in situ gel for nasal delivery — a worked nasal in situ gel release study',
    duration: 'A full day per run, plus the assay',
    objective:
      'To measure the rate and extent of sumatriptan release from the in situ gel under conditions approximating the nasal cavity, and to identify the release mechanism by fitting kinetic models.',
    scope:
      'All formulations, in triplicate, over 6–8 h, against a drug solution control.\n\nUnderstand what this test is and is not. It is a quality-control and comparison test: it ranks formulations and shows the effect of your factors. It is not a prediction of what happens in a nose, where there is barely any fluid, the residence time is short and the surface area is small — Jug et al. (2017) are explicit about this. Say so in the thesis and do not over-claim.',
    materials:
      'Formulation samples\nDialysis membrane, molecular weight cut-off 12 000–14 000, soaked overnight in release medium\nSimulated nasal fluid or phosphate buffer pH 6.4 as receptor medium\nSumatriptan solution at the same concentration, as control\nValidated assay medium',
    equipment:
      'Franz diffusion cells, water jacketed, receptor 5–12 mL, diffusion area 0.6–1.8 cm², magnetic stirrers\nOR dialysis bags in a shaking water bath\nCirculating bath at 34 ± 0.5 °C\nMicropipettes, timer\nUV spectrophotometer or HPLC',
    critical:
      'Sink conditions. The receptor must never exceed about 10 % of sumatriptan saturation solubility. Calculate it before you start.\nNo air bubble under the membrane. Check by tilting and looking from the side, and check again after 10 min as the medium warms.\n34 °C, not 37 °C. The nasal surface is cooler than core body temperature, and a careful examiner notices.\nReplace what you remove, with pre-warmed medium, and correct for it in the calculation.\nMembrane pre-soaking overnight. A dry membrane is a different barrier.\nDDM may change the membrane. Run a DDM-containing control through a blank membrane to be sure the enhancer is not altering the dialysis barrier itself.',
    steps: [
      s(
        'Check sink conditions on paper first',
        'Receptor volume × 10 % of saturation solubility must exceed the total drug in the donor. Sumatriptan is freely soluble, so this is usually comfortable — show the arithmetic rather than asserting it.',
        'Write the calculation into the method. "Sink conditions were maintained" without the arithmetic is not evidence.',
        true,
      ),
      s(
        'Prepare the membranes',
        'Cut discs slightly larger than the orifice, soak overnight in release medium at room temperature, handle wet with forceps.',
        undefined,
        true,
      ),
      s(
        'Assemble the cells and check for bubbles',
        'Receptor filled with pre-warmed medium, stirrer bar in, membrane mounted, donor clamped on top. Tilt and tap until no bubble is visible under the membrane.',
        'Repeat the check after 10 min; bubbles appear as the medium warms.',
        true,
      ),
      s(
        'Equilibrate',
        '34 °C for 30 min with stirrers at a fixed speed, typically 400–600 rpm.',
        'The same stirring speed for every cell and every run; stirring sets the diffusion layer and therefore the result.',
        true,
      ),
      s(
        'Apply the dose, gelled',
        '0.5–1.0 mL of formulation into the donor, accurately weighed, then 100 µL of simulated nasal fluid and 2 min to gel before starting.',
        'Record whether the donor was gelled or not. Both experiments are worth doing; the gelled one is the physiologically relevant one and should be your primary.',
        true,
      ),
      s(
        'Sample on a fixed schedule',
        '0.5 mL at 5, 10, 15, 30, 45 min and 1, 2, 3, 4, 6 and 8 h, replacing each immediately with 0.5 mL of fresh pre-warmed medium.',
        'Pipette from the same place each time, mid-depth, away from the stirrer. Note the actual clock time of every sample, not only the nominal one.',
        true,
      ),
      s(
        'Assay the samples',
        'Dilute into the validated range and read. If the solution stability work showed 8 h stability you may read them all at the end; otherwise read as you go.',
        undefined,
        true,
      ),
      s(
        'Run the controls',
        'Sumatriptan solution at the same concentration through the same membrane; placebo formulation; and a DDM-only control through a blank membrane.',
        'The solution control tells you how much of the profile is the membrane rather than the gel. If the solution itself takes 2 h to cross, your "sustained release" is mostly the dialysis membrane — report that honestly. The DDM control tells you whether the enhancer is changing the membrane, which would confound everything.',
        true,
      ),
      s(
        'Correct for sampling and build the profile',
        'Apply the replacement correction to every point. Plot cumulative percentage released against time with error bars from three cells.',
        'Calculators → Release correction applies the correction properly. Doing it by hand is where most people make an arithmetic error that quietly inflates the late points.',
        true,
      ),
      s(
        'Fit the kinetic models',
        'Zero order, first order, Higuchi, Korsmeyer-Peppas and Hixson-Crowell. Fit Korsmeyer-Peppas only to the first 60 % released, as the model requires.',
        'Analysis → Release kinetics fits all five, ranks them by R² and AIC, and reports the release exponent n. For a cylindrical gel: n ≈ 0.45 Fickian diffusion, 0.45 < n < 0.89 anomalous transport, n ≈ 0.89 erosion controlled. Interpret n against a mechanism; do not just quote it.',
        true,
      ),
      s(
        'Compare formulations with f1 and f2',
        'Against your reference formulation, using Calculators → f1 and f2.',
        'f2 above 50 means similar profiles. Note the rules: at least 12 units for a regulatory comparison, no more than one point above 85 % released, coefficient of variation below 20 % early and 10 % later. If your data do not meet them, say so rather than quoting f2 regardless.',
      ),
    ],
    acceptance:
      'Three cells with a relative standard deviation ≤ 10 % at each point after the first 15 min.\nCumulative release reaching the target set in the Quality by Design section.\nMass balance (released + donor residue + membrane) 95–105 % of the dose applied.\nThe solution control releases substantially faster than the formulation, confirming the gel and not the membrane controls the rate.\nThe DDM control shows no change in the blank membrane.',
    calculations:
      'Cumulative amount released, corrected for sampling:\nMₙ = Cₙ·V + Σ(Cᵢ·Vₛ) over all previous samples, with V the receptor volume and Vₛ the sample volume.\n\nPercentage released = Mₙ / dose applied × 100.\n\nFlux (µg/cm²/h) = slope of the steady-state portion of cumulative amount per unit area against time.\n\nKorsmeyer-Peppas: Mt/M∞ = k·tⁿ, fitted to points up to 60 % release.\n\nf2 = 50 × log{[1 + (1/n)Σ(Rt − Tt)²]^(−0.5) × 100}.\n\nAll of these are in the app: Calculators → Release correction and Flux, Analysis → Release kinetics, Calculators → f1 and f2.',
    safety:
      'The circulating bath holds hot water under pressure in the jackets; check the tubing before switching on.\nFranz cells are ground glass and break easily — clamp properly, do not over-tighten.\nDrug solutions to pharmaceutical waste.',
    troubleshooting:
      'Release plateaus well below 100 % — sink conditions not maintained, drug binding to the membrane, or drug trapped in the gel. Test each: larger receptor volume; assay a soaked membrane; assay the donor residue for the mass balance.\n\nHigh scatter between cells — bubbles under the membrane first, then inconsistent stirring, then uneven donor application.\n\nRelease complete within 30 min and all formulations alike — the test is not discriminating; the membrane is the only barrier. Consider a Franz cell with no membrane, with the gel on a mesh support, which tests the gel itself.\n\nThe first point is already high — the donor leaked around the membrane. Re-assemble with a fresh membrane and check the clamp.\n\nMass balance below 95 % — drug adsorbed to the cell or membrane, or degraded. Rinse the cell at the end and assay the rinsings; run a membrane-binding control.\n\nGelled and ungelled donors differ by a factor of two — expected, and a good result. Report both, use the gelled one as primary.\n\nA single point out of line — keep the raw sheet. Grubbs\u2019 test in Analysis → Statistics bench can identify an outlier, but only exclude it if you can say what went wrong.\n\nRelease is faster with DDM than without — possible, because a surfactant can solubilise and can loosen the polymer network. Report it; it is part of the enhancer\u2019s effect and separates it from the pure permeation effect you measure ex vivo.',
    otherRefs:
      'Song, J. et al. (2025), Recent advances in studying in vitro drug permeation across mucosal membranes\nBartos, C. et al. (2021), Comparison of modern in vitro permeability methods for nasal dosage forms',
    notes:
      'Run all the formulations of a design in one session if the cells allow, so the day is not a hidden variable. If you need two sessions, mix the formulations across both and include the same control in each.\n\nDecide before the run which model you expect and why. Fitting five models and reporting whichever gives the highest R² is curve-fitting; fitting them and interpreting the exponent against a mechanism is science.',
  },
  {
    id: 'physical-checks',
    name: 'Routine batch checks: appearance, clarity, pH, osmolality, drug content',
    stage: 'Evaluation',
    summary: 'The five quick tests every batch gets before it is allowed into a study.',
    basedOn:
      'EMA guideline on the pharmaceutical quality of inhalation and nasal products (2006) — the quality attributes a nasal preparation must control\nFDA guidance, Nasal spray and inhalation solution, suspension and spray drug products: CMC documentation (2020) — the same, for the United States\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the dosage-form limits\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S.',
    duration: 'Two hours per batch',
    objective:
      'To confirm that a prepared batch meets its basic specification before it is used in any other experiment.',
    scope:
      'Every batch, every time, drug-loaded and placebo.\n\nThe discipline matters more than the tests. A batch that was never checked is a batch you cannot defend when a release result looks strange three months later.',
    materials:
      'Formulation batch, stood overnight\nSimulated nasal fluid and the validated assay medium\n0.45 µm syringe filters\nOsmolality standards 290 and 1000 mOsm/kg',
    equipment:
      'Black and white background board with a bright diffuse light\npH meter calibrated that day with two buffers bracketing the sample pH\nOsmometer, freezing-point depression type\nUV spectrophotometer with the validated method\nAnalytical balance 0.1 mg\nVortex mixer, ultrasonic bath, centrifuge',
    critical:
      'Calibrate the pH meter the same day with buffers that bracket your sample.\nA viscous sample takes time to give a stable pH reading — wait, up to two minutes, rather than taking the first number.\nComplete extraction for the content assay. A gel holds the drug; incomplete dispersion gives a low result that looks like a formulation failure.\nSample from top, middle and bottom. If they differ, the batch is not homogeneous and nothing measured on it means anything.\nDDM foams. Vortex gently and let the foam settle before taking a volume.',
    steps: [
      logs(
        s(
          'Appearance and clarity',
          'Hold the vial against a black background and then a white one under a bright diffuse light, rotating slowly. Record colour, clarity and any particles, fibres or bubbles.',
          'Fibres mean the gellan did not hydrate. Particles mean undissolved drug or polymer. Either rejects the batch.',
          true,
        ),
        APPEARANCE,
      ),
      logs(
        s(
          'pH',
          'Calibrate with two buffers. Rinse the electrode with water then with a little sample. Immerse in about 10 mL of undiluted formulation at 25 °C, stir gently, wait for a stable reading.',
          'Record the temperature with the pH. Three readings on separate portions agreeing within 0.05 units. Must be 5.5–6.5 — outside that the nose will not tolerate it (Hernandez et al. 2025; Keller et al. 2022).',
          true,
        ),
        PH,
      ),
      s(
        'Osmolality',
        'Calibrate the osmometer. Measure 250 µL of undiluted formulation in triplicate.',
        'Target 280–320 mOsm/kg. Outside roughly 200–400 the formulation will sting and will interfere with ciliary function. If the osmometer cannot take a viscous sample, dilute a known amount and correct, and say so.',
        true,
      ),
      s(
        'Take the content samples properly',
        'Weigh accurately about 1 g from the top, 1 g from the middle and 1 g from the bottom of the batch, into three separate 100 mL volumetric flasks.',
        'Weigh, do not pipette. A viscous formulation does not deliver its nominal volume from a pipette.',
        true,
      ),
      s(
        'Extract the drug completely',
        'About 60 mL of assay medium, vortex 2 min, sonicate 15 min, cool, make to volume, mix, then filter through 0.45 µm discarding the first 1 mL.',
        'Prove this is complete: spike a placebo with a known amount and take it through the same procedure. Below 98 % recovery, extend the sonication or warm gently, and revalidate. DDM helps the gel disperse, which is convenient, but confirm it rather than assume it.',
        true,
      ),
      logs(
        s(
          'Assay',
          'Dilute into the validated working range and read against the medium. Each of the three samples in duplicate.',
          'Content 95–105 % of label claim, relative standard deviation across the three positions not more than 3 %.',
          true,
        ),
        CONTENT,
      ),
      s(
        'Record and release or reject the batch',
        'All five results in the Formulation batches entry with the batch number. Mark it released or rejected; if rejected, write why.',
        'A rejected batch is a result, not a waste. The pattern across rejected batches usually reveals the real problem with the process.',
      ),
    ],
    acceptance:
      'Clear to slightly opalescent, free of particles and fibres.\npH 5.5–6.5, within 0.2 units of target, three readings within 0.05 of each other.\nOsmolality 280–320 mOsm/kg.\nDrug content 95.0–105.0 % of label claim.\nRelative standard deviation of content across top, middle and bottom ≤ 3.0 %.',
    calculations:
      'Drug content (% of label claim) = (measured concentration × dilution factor × final volume) / (mass of sample × label concentration) × 100.\n\nWork in mass, not volume, for a viscous formulation, and state the density if you convert.\n\nCalculators → Drug content handles the dilution factors, which is where most arithmetic mistakes happen.',
    safety: 'Standard precautions. The osmometer uses a cooled bath; follow its instructions and do not force the probe.',
    troubleshooting:
      'Content around 90 % — incomplete extraction, before you suspect the formulation. Run the placebo spike recovery; if that is also low, the method is the problem.\n\nContent above 105 % — evaporation during preparation from an uncovered beaker at 90 °C, or a weighing error. Check the batch record.\n\nTop and bottom differ by more than 5 % — not homogenised, or foam from the DDM has carried drug upward. Stir longer, let the foam clear, and resample.\n\npH will not settle — the electrode is coated with polymer. Soak it in the manufacturer\u2019s cleaning solution or dilute pepsin, then recalibrate.\n\nOsmometer errors on a viscous sample — dilute 1:1 with water, measure, double the result, and state the dilution.\n\nClarity poor but no particles visible — fine air bubbles. Leave at the storage temperature overnight and look again.',
    otherRefs:
      'Kopongpanich, P. et al. (2025), Evaluation of physical properties and stability of nasal spray devices\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'Build this into a one-page checklist, print it, fill one in for every batch and scan it into the app attached to that batch.\n\nThese five numbers are also the backbone of the stability study, so the method you fix here is the one you will use for months.',
  },
  {
    id: 'sol-gel',
    name: 'Ion-triggered sol–gel transition: critical cation concentration and rheological crossover',
    stage: 'Evaluation',
    summary: 'How much calcium it takes to set the gel, measured properly rather than judged by eye.',
    basedOn:
      'Diryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics on contact with physiological fluids — the experiment this procedure is modelled on\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — what is physically happening at the transition\nFiorica, C. et al. (2021), Rheological characterization of low molecular weight gellan gums and ionotropic crosslinked hydrogels — the rheological method\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH dependence you must control for\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery: formulation, characterization and applications',
    duration: 'A day on a rheometer; half a day by tube inversion alone',
    objective:
      'To determine the cation concentration at which the formulation changes from a sprayable liquid to a gel, and to show by rheology that the transition is a true sol-to-gel transition rather than simple thickening.',
    scope:
      'All formulations in the design, titrated with calcium, and tested against whole simulated nasal fluid.\n\nThis replaces the gelation-temperature measurement that a thermosensitive formulation would need. Your gel is triggered by ions, not by heat, so the number that matters is the critical cation concentration — and whether the 2.2 mmol/L of calcium in nasal fluid is comfortably above it.',
    materials:
      'Formulation samples, stood overnight, bubble-free\nCalcium chloride dihydrate solution, accurately made, as the titrant\nSimulated nasal fluid at 34 °C\nLow-viscosity silicone oil for the solvent trap',
    equipment:
      'Rotational rheometer with Peltier control and a cone-and-plate or parallel-plate geometry, if available\nWater bath at 34 ± 0.5 °C\nIdentical flat-bottomed glass vials, 10 mL, with 8 mm stirrer bars\nCalibrated thermometer reading to 0.1 °C\nMicropipettes, timer',
    critical:
      'Temperature at 34 °C, the nasal surface temperature, not 37 °C. State it.\nThe titrant must be added slowly and mixed completely at each step; a local excess of calcium makes a lump of gel that is not the same as a uniformly gelled sample.\nLoad the rheometer with the liquid, not the gel. Loading a formed gel shears it apart and you measure a broken network.\nThe linear viscoelastic region, established first, every time.\nEvaporation. A thin film at 34 °C dries at the edge within minutes and the moduli climb for the wrong reason.\npH held constant through the titration — gellan gel strength depends on it (Picone and Cunha 2011).',
    steps: [
      s(
        'Write down the end point before you start',
        'For tube inversion: the cation concentration at which the meniscus no longer moves when the vial is tilted to horizontal and held 30 s. For rheology: the concentration at which G′ rises through G″.',
        'Use the same criterion every time and have one person do a whole series.',
        true,
      ),
      logs(
        s(
          'Titrate with calcium, by tube inversion',
          '2 mL of formulation at 34 °C with a stirrer bar. Add calcium chloride solution in small increments — steps of about 0.2 mmol/L of final calcium — mixing fully and allowing 2 min between additions. Test by inversion after each.',
          'Record the first calcium concentration at which the sample does not flow. The stirrer bar slowing and stopping is a useful objective second signal. Triplicate, from independent samples.',
          true,
        ),
        CATION_THRESHOLD,
      ),
      s(
        'Compare against whole simulated nasal fluid',
        'A separate set titrated with simulated nasal fluid rather than calcium solution, so sodium and potassium are present too.',
        'Monovalent ions compete with calcium for the gellan and shift the critical concentration. The fluid result is the physiologically relevant one; the pure calcium titration is the clean physical measurement. Report both and discuss the difference.',
        true,
      ),
      s(
        'Find the linear viscoelastic region',
        'Amplitude sweep at 1 Hz, strain 0.01 % to 100 %, at 34 °C, on the liquid and on a fully gelled sample. Choose a strain inside the plateau of both — typically 0.1–1 %.',
        'Do not skip this. A sweep run outside the linear region breaks the gel as it forms and the crossover you measure is an artefact.',
        true,
      ),
      s(
        'Rheological titration',
        'Load the liquid formulation, fit the solvent trap, equilibrate at 34 °C, and run a time sweep at the chosen strain and 1 Hz while adding calcium in steps — or, more practically, run a separate sample at each calcium level and plot the moduli against concentration.',
        'Plot G′ and G″ against calcium concentration on log axes. Below the critical concentration G″ exceeds G′ — a liquid. Above it G′ exceeds G″ — a gel. The crossover is the critical cation concentration.',
        true,
      ),
      s(
        'Frequency sweep on either side of the transition',
        'At a strain inside the linear region, 0.1–100 rad/s, on a sub-critical sample and a fully gelled one.',
        'A true gel shows G′ above G″ with both nearly independent of frequency. A concentrated solution shows G″ above G′ at low frequency with a crossover as frequency rises. Which you have is a real structural conclusion and belongs in the discussion — it is the difference between a gel and a thick liquid, and examiners ask.',
        true,
      ),
      logs(
        s(
          'Measure the gel strength at nasal calcium',
          'G′ at 1 Hz of a sample mixed with simulated nasal fluid in the ratio the nose would give.',
          'This is the number to quote as "the gel strength in use". Compare it across formulations; it is a response for the design of experiments.',
          true,
        ),
        GEL_GRADE,
      ),
      s(
        'Check the margin',
        'Compare the critical cation concentration with the 2.2 mmol/L of calcium in nasal fluid.',
        'The critical concentration must be comfortably below the nasal figure, or the gel will not form reliably in a patient whose mucosa is drier or whose fluid is more dilute. If the margin is thin, raise the gellan. This margin is one of the most useful things you can report about an ion-activated system, and it is rarely reported.',
        true,
      ),
      s(
        'Record everything with its conditions',
        'Geometry, gap, temperature, strain, frequency, rest time, solvent trap, titration step size, pH. Attach the raw data.',
      ),
    ],
    acceptance:
      'A clear crossover of G′ and G″, or a clear inversion end point, reproducible across three independent samples within 10 %.\nCritical cation concentration at least a factor of two below the 2.2 mmol/L calcium of nasal fluid.\nG′ above G″ and both nearly frequency independent in the gelled state.\nTube inversion and rheological crossover in the same rank order across formulations.\npH unchanged through the titration.',
    calculations:
      'Final calcium concentration (mmol/L) = (volume of titrant × its concentration) / total volume, accumulated over the additions. Keep a running table; it is easy to lose track.\n\nGel strength is reported as G′ at a stated frequency and strain, with both stated.\n\nTo compare formulations, use Analysis → Statistics bench → one-way ANOVA with Tukey, not a series of t-tests.\n\nTo model the critical cation concentration against gellan and DDM concentration, use Analysis → Response surface; the fitted equation and the contour plot are what the optimisation chapter is built on.',
    safety:
      'The water bath is hot and the vials are hotter than they look.\nSilicone oil makes benches slippery — wipe spills at once.\nThe rheometer geometry is precision-machined; follow the gap-setting procedure and never force it into a gelled sample.',
    troubleshooting:
      'No crossover; G′ is above G″ from the start — the sample was already gelled when loaded. Load it cold and clean, and check the formulation is not picking up calcium from dirty glassware.\n\nBoth moduli rise steadily with time and no titrant added — evaporation at the edge. Fit the solvent trap.\n\nThe inversion end point is much higher than the rheological crossover — expected: the gel must be strong enough to hold its own weight before the eye calls it a gel. A systematic difference is worth a sentence in the discussion; a random one means one measurement is not under control.\n\nThe titration gives lumps rather than a uniform gel — calcium added too fast or not mixed in. Smaller steps, longer mixing, and add into the vortex.\n\nCritical concentration differs between batches of formulation — the gellan hydration step, or a different gellan grade. Both are recorded in the batch record; check there first.\n\nAdding simulated nasal fluid gels it instantly at a calcium concentration below the pure-calcium critical value — unlikely, and usually a dilution arithmetic error. Recheck the running total.\n\nThe margin against nasal calcium is thin — raise the gellan concentration in 0.05 % steps and retest, accepting the viscosity cost. Report the trade-off rather than choosing silently.',
    otherRefs:
      'Gadziński, P. et al. (2022), Ionotropic gelation and chemical crosslinking as methods for gellan gum-based systems\nPaganini, V. et al. (2025), Optimized ion-sensitive hydrogels based on gellan gum\nÖzkan, B. et al. (2023), Development of an antiviral ion-activated in situ gel\nMikhel, I.B. et al. (2024), Development of an intranasal in situ system: in vitro and in vivo evaluation',
    notes:
      'If you can borrow a rheometer for one day, spend it here and on the thixotropy test. These are the strongest physical data in the whole project, and the critical cation concentration is the measurement that makes an ion-activated system a designed product rather than a hopeful one.\n\nUse Analysis → Rheology in the app to fit the data and find the crossover from a pasted table, so the numbers in the thesis come from a fit rather than from reading a graph by eye.',
  },
  {
    id: 'gelling-capacity',
    name: 'Gelation time and in situ gelling capacity',
    stage: 'Evaluation',
    summary: 'How fast it gels when it meets nasal fluid, and whether the gel survives being diluted.',
    basedOn:
      'Diryak, R. et al. (2018), Rapid gelation kinetics on contact with physiological fluids — the timescale this test has to resolve\nGalgatte, U.C., Kumbhar, A.B. and Chaudhari, P.D. (2014), Development of in situ gel for nasal delivery — the gelling-capacity grading approach\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on human nasal mucociliary clearance and ciliary beat frequency — why seconds matter\nÖzkan, B. et al. (2023) and Mikhel, I.B. et al. (2024) — worked examples of the whole characterisation set',
    duration: 'An hour per formulation set, then observations through the day',
    objective:
      'To measure how quickly the formulation forms a gel on contact with simulated nasal fluid at nasal temperature, and how long that gel lasts before it erodes or redissolves.',
    scope:
      'All formulations, drug-loaded, in triplicate.\n\nThis is the test that matters clinically. In the nose the formulation has only seconds before mucociliary clearance begins carrying it towards the throat — the mucus blanket turns over in roughly 15–20 minutes (Jiao and Zhang 2019). A gel that takes two minutes to form has already been moved.',
    materials:
      'Formulation samples\nSimulated nasal fluid, fresh, at 34 °C\nA visible dye, optional, for photography — check first that it does not absorb at your analytical wavelength',
    equipment:
      'Water bath or heating block at 34 ± 0.5 °C\nIdentical 10 mL glass vials\nMicropipettes\nStopwatch\nCamera on a stand for photographs at fixed times',
    critical:
      'Both liquids at 34 °C before they meet.\nThe ratio: pick one, justify it, keep it. 1:1 and 2:1 formulation to fluid are both used. The nose is closer to a thin film meeting a thin film, so a lower fluid volume is arguably more realistic — say which you chose and why.\nThe grading scale written down before you start.\nThe same observer for a whole series.',
    steps: [
      s(
        'Write the grading scale into the method',
        'A workable five-point scale following Galgatte et al. (2014): 0 = no gelation. 1 = gels after several minutes, dissolves rapidly. 2 = gels within 1 min, dissolves within 1 h. 3 = gels within 30 s, remains 1–3 h. 4 = gels immediately, remains more than 3 h. 5 = gels immediately, remains more than 6 h and is stiff.',
        'Grade 3 or 4 is the target. Grade 5 may be too stiff to spread over the mucosa; grade 2 or below will be cleared before it acts.',
        true,
      ),
      s(
        'Equilibrate everything at 34 °C',
        'Vials, formulation and simulated nasal fluid in the bath at least 20 min.',
        'Check with a thermometer in a dummy vial. Do not trust the bath display.',
        true,
      ),
      s(
        'Add the fluid and start the clock',
        '1 mL of formulation, then 1 mL of simulated nasal fluid added down the wall of the vial, not squirted in. Start the stopwatch as the fluid touches the formulation.',
        undefined,
        true,
      ),
      logs(
        s(
          'Record the gelation time',
          'Tilt gently every 5 s. Gelation time is when the contents no longer flow at 45°. Record to the nearest second for the first minute, then every 15 s. Photograph at 10, 30 and 60 s.',
          'Under 30 s is the target. Diryak et al. (2018) show a well-designed ion-triggered system sets in seconds, so a slow result points at the formulation, not at the method.',
          true,
        ),
        GEL_TIME,
      ),
      s(
        'Watch what the gel does over time',
        'Leave at 34 °C. Observe at 15 and 30 min, then 1, 2, 3, 4 and 6 h. Record intact, softening, eroding at the surface, or redissolved. Photograph from the same angle each time.',
        'This is the part most people skip, and it is the part that distinguishes a formulation that stays on the mucosa from one that does not.',
        true,
      ),
      s(
        'Test what happens with continued secretion',
        'Into a second set, add a further 1 mL of simulated nasal fluid at 1 h.',
        'A good formulation softens but is not washed away. One that dissolves at once will not survive a nose that produces fluid continuously.',
      ),
      s(
        'Run the controls that separate the mechanisms',
        'Placebo with fluid; formulation with water instead of simulated nasal fluid; formulation alone at 34 °C.',
        'Formulation with water is the key control. Your gel is ion-triggered, so with water it should barely gel at all. If it gels as readily with water as with nasal fluid, the gellan is not doing what you think and something else is thickening the sample. This control will be asked about in the viva if you leave it out.',
        true,
      ),
      logs(
        s(
          'Grade, record and attach the photographs',
          'Grade, gelation time in seconds, duration the gel held, and the photographs.',
        ),
        GEL_GRADE,
      ),
    ],
    acceptance:
      'Gelation within 30 s of contact at 34 °C.\nGrade 3 or 4 on the written scale.\nGel intact at 3 h and still present, though softened, at 6 h.\nTriplicates give the same grade and gelation times within 5 s.\nFormulation with water clearly does not gel, confirming the ionic mechanism.\nPlacebo behaves as the drug-loaded formulation, or the difference is explained.',
    calculations:
      'Gelation time: mean and standard deviation of three determinations, in seconds.\n\nGel residence time: the time at which the gel first fails the tilt test.\n\nFor an ordinal grade, use a non-parametric test — Kruskal-Wallis — or simply tabulate and discuss. Running ANOVA on a 0–5 grade as if it were continuous is a statistical error examiners notice.',
    safety: 'Standard precautions; the bath is hot. If you use a dye, check it is not a sensitiser and does not absorb at your analytical wavelength.',
    troubleshooting:
      'No gelation at all — check the fluid first. Weigh fresh calcium chloride dihydrate and make new fluid; deliquesced reagent is the usual cause. Then check the gellan concentration in the batch record.\n\nGelation is instant but the gel breaks into pieces — too concentrated, or the formulation was added to the fluid rather than the fluid to it. Add the fluid gently down the wall.\n\nThe gel dissolves within minutes — gellan too low. Raise it in small steps and retest. Also confirm the simulated fluid is not more dilute than intended.\n\nTwo observers grade differently — the scale is not written clearly enough. Rewrite it with your own photographs as the references, and have one person grade a whole series.\n\nIt gels with water as readily as with nasal fluid — see step 7. Something other than ionic crosslinking is thickening it. Check the gellan hydration and whether anything cationic has contaminated the batch.\n\nGelation is slower with DDM in the formulation — possible; a surfactant can interfere with helix association. Compare with and without, report it, and raise the gellan to compensate if needed.',
    otherRefs:
      'Robinson, T.E. et al. (2021), Low acyl gellan to improve sprayability and mucoadhesion\nMahdi, M.H. et al. (2015), Mucoadhesive sprayable gellan gum fluid gels',
    notes:
      'Photograph everything. A row of photographs at 0, 10, 30 and 60 s across four formulations makes a figure that explains the whole formulation argument at a glance, and costs nothing but discipline.',
  },
];

export const STABILITY: ProcedureTemplate[] = [
  {
    id: 'stability',
    name: 'Stability study under ICH conditions',
    stage: 'Stability',
    summary: 'Six months of storage, a stability-indicating assay, and the shelf life that comes out of it.',
    basedOn:
      'ICH Q1A(R2) (2003), Stability testing of new drug substances and products — the storage conditions, time points and the definition of significant change\nICH Q2(R2) (2023), Validation of analytical procedures — the stability-indicating assay has to be validated before this starts\nICH Q14 (2023), Analytical procedure development\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the compendial limits the product is judged against\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices — the in-use and device-related part\nGadziński, P. et al. (2022) and Sipos, B. et al. (2025) — stability behaviour reported for gellan in situ gels',
    duration: 'Six months of real time, a day of testing at each point',
    objective:
      'To establish whether the formulation holds its drug content, pH, viscosity, gelling behaviour, appearance and microbiological quality over six months at long-term and accelerated conditions, and from that to propose a shelf life and storage statement.',
    scope:
      'The final optimised formulation, in the final container and closure, at 25 °C/60 % relative humidity and 40 °C/75 % relative humidity, with 5 °C as a supporting condition. Three batches if you can make them; one, clearly stated, if you cannot.\n\nStart this as early as you possibly can. Six months of real time cannot be compressed, and a thesis submitted before the six-month point can only report what has accrued. If the timetable allows only three months, start three batches at month zero anyway and report three months with the rest to follow.',
    materials:
      'Three batches of the final formulation, in the final container and closure\nSimulated nasal fluid, buffers, reagents for the assay\nRelated-substance standards, if available, for the stability-indicating method',
    equipment:
      'Stability chambers at 25 °C/60 % RH and 40 °C/75 % RH, calibrated and monitored, with alarms\nRefrigerator at 5 °C, monitored\nHPLC with the validated stability-indicating method\npH meter, viscometer or rheometer, the spray device, balance\nMicrobiological facilities for total aerobic count and absence of specified organisms',
    critical:
      'A stability-indicating assay. A plain ultraviolet method cannot distinguish sumatriptan from its degradation products, so an assay that stays at 100 % proves nothing. Validate the HPLC method with forced degradation first; see the assay procedure.\nThe final container. Stability in a glass vial does not predict stability in the plastic spray bottle that is the real product.\nChambers monitored and the records kept. A chamber excursion that is only discovered at month six invalidates the study.\nEnough sample at each point for every test, with retains. Work out the volume per time point before filling, and add a margin.\nTime zero measured properly. Everything is compared with it.',
    steps: [
      s(
        'Validate the stability-indicating method first',
        'Forced degradation under acid, alkali, oxidation, heat and light, with proof that the degradation peaks separate from the drug peak and that the peak is pure. To ICH Q2(R2).',
        'No forced degradation, no stability study. This is the step students skip and examiners ask about.',
        true,
      ),
      s(
        'Plan the sample inventory',
        'Count the time points, multiply by the tests per point, by the replicates, by the conditions, and add retains. Fill that many units plus a margin.',
        'Running out of sample at month six is unrecoverable: there is no way to go back and make a six-month-old batch.',
        true,
      ),
      s(
        'Manufacture and fill',
        'Three batches by the established procedure, filled into the final container and closure, labelled with batch, condition and fill date.',
        'Record the batch numbers of every ingredient. A stability result traces back to a batch record or it means nothing.',
        true,
      ),
      s(
        'Test at time zero, in full',
        'Appearance and colour; clarity; pH; osmolality; drug content; related substances; viscosity at the low-shear reference rate; gelation on simulated nasal fluid; shot weight; microbiological quality.',
        'Time zero is the reference for every later comparison. Do it carefully and in triplicate, not in a hurry on filling day.',
        true,
      ),
      s(
        'Place into the chambers',
        '25 °C/60 % RH and 40 °C/75 % RH, with a 5 °C set alongside. Upright and inverted, so closure contact is covered.',
        'Record the date and time of placement for every unit. Note the orientation; an inverted unit is the one that reveals a leaching or leaking closure.',
        true,
      ),
      logs(
        s(
          'Pull and test on schedule',
          'Accelerated at 0, 1, 2, 3 and 6 months; long term at 0, 3, 6, 9 and 12 months, continuing beyond the thesis if the project allows.',
          'Pull within a few days of the nominal date and record the actual date. A point tested a month late is not that point.',
          true,
        ),
        STABILITY_POINT,
      ),
      s(
        'Watch the gelling behaviour, not only the assay',
        'Gelation time and strength on simulated nasal fluid, and low-shear viscosity, at every point.',
        'This is where an in situ gel usually fails first. Gellan chains hydrolyse slowly and viscosity drifts down long before the assay moves; a product that no longer gels has failed even at 100 % of label content. Compare with Gadziński et al. (2022) and Sipos et al. (2025).',
        true,
      ),
      s(
        'Check the device too',
        'Shot weight and spray pattern at each point, and the first-shot behaviour after standing, following Kopongpanich et al. (2025).',
        'A formulation that is chemically perfect and no longer sprays is not a stable product.',
        true,
      ),
      s(
        'Run a photostability study',
        'ICH Q1B exposure of the product in its container and, separately, outside it, against a protected control wrapped in foil.',
        'If there is degradation only outside the container, the container protects it and the label says so. If there is degradation inside it too, the product needs a carton. Either way it is a labelling conclusion drawn from data.',
      ),
      s(
        'Run an in-use study',
        'Open a unit, actuate the daily dose for the intended in-use period, store as a patient would, and test content, microbiological quality and spray performance at the end.',
        'The formulation is preservative-free by design, so the in-use period and the discard-after instruction have to come from this study, not from convention. This is one of the most important experiments in the whole stability package.',
        true,
      ),
      s(
        'Plot and judge',
        'Each attribute against time for each condition. Apply the ICH Q1A(R2) significant-change criteria: a 5 % change in assay from time zero, any degradation product beyond its limit, failure to meet appearance, pH or functional limits.',
        'Significant change at the accelerated condition within six months means the accelerated data cannot be used to extrapolate, and the shelf life must rest on the long-term data. Say that plainly rather than averaging it away.',
        true,
      ),
      s(
        'Propose a shelf life and a storage statement',
        'From the long-term data, by regression to the limit where the trend allows, with the 95 % confidence bound, as ICH Q1E describes.',
        'State the shelf life, the storage condition, whether to protect from light, and the in-use discard time, each tied to the data that supports it. Note how much is extrapolation.',
        true,
      ),
    ],
    acceptance:
      'Assay within 90–110 % of label at every point, or within the compendial limits for the sumatriptan nasal spray monograph.\nNo single degradation product above its identification or qualification limit; total degradation products within the stated limit.\npH within ±0.5 units of time zero and inside the nasal tolerance range.\nLow-shear viscosity within ±20 % of time zero.\nGelation still occurs on contact with simulated nasal fluid, with gel strength within the agreed band.\nShot weight within ±10 % of time zero.\nAppearance unchanged: clear, colourless, free of particles.\nMicrobiological quality within the limits for a nasal preparation throughout, in-use period included.',
    calculations:
      'Change from time zero (%) = (value at t − value at 0) / value at 0 × 100.\n\nDegradation rate: fit ln(assay) against time for first-order loss, or assay against time for zero-order, and take whichever fits better.\n\nActivation energy from the Arrhenius relationship across the 5 °C, 25 °C and 40 °C sets, where enough degradation occurs to fit one.\n\nShelf life: the time at which the lower one-sided 95 % confidence bound on the regression of assay against time meets the 90 % limit (ICH Q1E).\n\nAnalysis → Statistics bench does the regression and the confidence bound.',
    safety:
      'Stability chambers run hot and humid: care when opening, and never leave the door open.\nForced degradation uses concentrated acid, alkali and hydrogen peroxide — fume hood, goggles, gloves.\nMicrobiological work in the appropriate containment, cultures autoclaved before disposal.\nLabel every unit unambiguously. A mislabelled stability sample is worse than no sample.',
    troubleshooting:
      'The assay does not move at all over six months at 40 °C — suspicious rather than reassuring. Either the drug really is very stable, which sumatriptan largely is, or the method is not stability indicating. Go back to the forced degradation results and check that it separates the degradation products.\n\nViscosity falls steadily while the assay holds — gellan hydrolysis, the characteristic failure of this dosage form. Check whether gelation on simulated nasal fluid still passes. Consider pH, which drives the rate, and whether a lower storage temperature is needed.\n\nThe product gels in the bottle during storage — cation ingress from the container, or the mannitol or water not being as cation-free as assumed. Assay the water and excipients for calcium, and test the container by storing in glass alongside.\n\nParticles appear — microbial growth in a preservative-free product, or drug or polymer coming out of solution. Look under a microscope and plate it before guessing.\n\npH drifts down — gellan hydrolysis releasing acidic groups, or dissolved carbon dioxide. Consider a low-level non-ionic buffer, and check headspace.\n\nMicrobiological failure in the in-use study — expected risk for a preservative-free multi-dose product. The answers are a shorter in-use period, a single-dose device, or a preservative-free tip-seal device. Do not reach for benzalkonium chloride; it would gel the gellan and harm the cilia, which is why it was excluded in the first place.\n\nA chamber failed and no one noticed — report the excursion with its duration and magnitude. Hidden excursions found later are far more damaging than reported ones.\n\nThe thesis is due before six months — present what you have with the elapsed time stated, and say the study continues. Three honest months beat six invented ones.',
    otherRefs:
      'ICH Q1B (1996), Photostability testing\nICH Q1E (2003), Evaluation of stability data\nICH Q8(R2) (2009), Pharmaceutical development\nUSP, Sumatriptan Succinate monograph (USPNF_M80104)',
    notes:
      'Fill the stability batches as soon as the formulation is fixed, even before the evaluation work is finished. Every week of delay is a week off the end of the study, and this is the one experiment that cannot be rushed at the end.',
  },
];

export const QUALITY: ProcedureTemplate[] = [
  {
    id: 'qbd-risk',
    name: 'Quality by Design: QTPP, critical quality attributes and risk assessment',
    stage: 'Quality by Design',
    summary: 'The framework that ties every experiment above to a quality target. Do this first, not last.',
    basedOn:
      'ICH Q8(R2) (2009), Pharmaceutical development — QTPP, critical quality attributes, design space and control strategy\nICH Q9(R1) (2023), Quality risk management — the Ishikawa and failure mode and effects analysis methods used below\nYu, L.X. et al. (2014), Understanding pharmaceutical quality by design — the worked logic from QTPP through to control strategy\nBakhrushina, E.O. et al. (2024), Implementation of the quality by design approach in the development of in situ systems — QbD applied to this exact dosage form\nICH Q14 (2023), Analytical procedure development — the analytical side of the same framework\nGarg, A. and Lavania, K. (2024) and Sipos, B. et al. (2025) — design-of-experiments optimisation of gellan in situ gels',
    duration: 'Two or three working sessions, revisited throughout the project',
    objective:
      'To define the quality target product profile for the intranasal sumatriptan in situ gel, identify its critical quality attributes, rank the material attributes and process parameters by risk, and from that ranking decide which factors enter the design of experiments and which are fixed.',
    scope:
      'The whole project. This procedure produces the document that explains why the design of experiments studies the factors it studies, and it is what turns a collection of experiments into a development programme.\n\nThe order matters. Do this before the design of experiments, not as a retrospective justification afterwards. A risk assessment written after the results are known fools nobody, least of all an examiner.',
    materials:
      'Your reference library\nThe USP sumatriptan nasal spray monograph, for the compendial attributes\nAny preliminary or literature data on the formulation',
    equipment: 'The QbD section of this app, and the Risk tools inside it. Paper and a wall are also entirely adequate for the first pass.',
    critical:
      'Write the QTPP in measurable terms. "Good bioavailability" is not a target; "absolute bioavailability of at least 15 % in the rat model" is.\nSeparate attributes of the product (critical quality attributes) from things you control (material attributes and process parameters). Confusing the two is the commonest error in a student QbD chapter.\nScore risk against evidence, with the reference recorded for each score. An unreferenced score is an opinion.\nRe-score after the experiments. The whole point is that risk falls as knowledge grows; show the before and after.\nKeep it honest. A risk assessment in which everything conveniently comes out low is not a risk assessment.',
    steps: [
      s(
        'Write the quality target product profile',
        'Dosage form, route, dose and strength, container, the target onset, the target bioavailability, pH, tonicity, gelation behaviour, sprayability, stability and shelf life, and microbiological quality. One row each, with a measurable target and the reference it comes from.',
        'Every row must be measurable and referenced. Save it in the QbD section as the QTPP element.',
        true,
      ),
      s(
        'List the candidate quality attributes',
        'Drug content and uniformity; related substances; pH; osmolality; viscosity at low and high shear; gelation time and gel strength on simulated nasal fluid; mucoadhesive strength; in vitro release; permeation flux; droplet size distribution; spray pattern and plume; shot weight; deposition in the target nasal region; ciliary beat frequency retained; appearance; microbiological quality.',
        undefined,
        true,
      ),
      s(
        'Decide which of them are critical',
        'For each, ask whether a change outside its range would affect safety or efficacy. Score severity and the likelihood of being out of range, and record the justification and the reference.',
        'Expect gelation behaviour, viscosity, droplet size, drug content, pH and ciliary tolerability to come out critical. Attributes that are not critical are still measured; they are simply not what the design space controls. Save each as a row in the QbD section criteria.',
        true,
      ),
      s(
        'Build the Ishikawa diagram',
        'Group every plausible cause of variation in the critical quality attributes under materials, method, equipment, measurement, environment and people. Be exhaustive before being selective.',
        'Do this with your supervisor and, if possible, a technician. The person who runs the autoclave knows failure modes that are not in any paper. Use QbD → Risk tools → Ishikawa.',
        true,
      ),
      s(
        'Run the failure mode and effects analysis',
        'For each cause, score severity, occurrence and detectability from 1 to 5 or 1 to 10 with your scale defined in writing, and multiply to the risk priority number. Record the evidence for every score.',
        'Rank by risk priority number. The top of the list is what the design of experiments must study; the bottom is what gets fixed by a written instruction. Use QbD → Risk tools → FMEA, which ranks them and keeps the before-and-after. State the scale you used and define each level.',
        true,
      ),
      s(
        'Decide factors, levels and fixed conditions',
        'Carry the highest-risk controllable factors into the design of experiments — typically gellan concentration, DDM concentration and mannitol level. Fix the rest with a documented rationale: hydration temperature, mixing speed, cooling profile, fill volume, container.',
        'The sentence "these three factors were selected because they carried the highest risk priority numbers in the assessment at Table X" is precisely what the design-of-experiments chapter needs to open with. See Garg and Lavania (2024) and Sipos et al. (2025) for how others chose.',
        true,
      ),
      s(
        'Set the acceptance criteria before you run anything',
        'A numeric target and range for each critical quality attribute, each with its reference, entered in the QbD section so results are judged against criteria rather than criteria being adjusted to results.',
        'Agree these with your supervisor and date them. The app records the date; that record is worth having.',
        true,
      ),
      s(
        'Run the experiments, then re-score',
        'After the design of experiments and the evaluation work, score occurrence and detectability again in the light of what you now know, and record the control that reduced each risk.',
        'The before-and-after risk priority numbers, side by side with the control introduced for each, is the single most convincing table in a QbD chapter. QbD → Risk tools keeps both scores.',
        true,
      ),
      s(
        'Define the design space and the control strategy',
        'From the response surfaces, state the ranges of the studied factors within which all critical quality attributes are met, with the overlay plot that shows it. Then write the control strategy: in-process controls, release specification, and the storage and in-use instructions.',
        'A design space is a region in which the attributes are met, with a stated confidence. State the confidence and do not present a single optimum point as a design space.',
        true,
      ),
      s(
        'Keep it alive',
        'Revisit the risk assessment whenever something surprises you, and record the change with its date.',
        'A QbD chapter that shows the assessment changing as evidence arrived reads as real development work. One written once at the end reads as paperwork.',
      ),
    ],
    acceptance:
      'Every QTPP row measurable and referenced.\nEvery critical quality attribute has a numeric target and range, with a reference, agreed before the experiments.\nThe Ishikawa diagram covers all six cause groups.\nEvery failure mode and effects analysis score has a recorded justification, and the scale is defined in writing.\nThe design-of-experiments factors are the highest-ranked controllable risks, demonstrably so.\nRisk re-scored after the experiments, with the controls that lowered it named.\nA design space stated with the confidence level, not a single optimum point.',
    calculations:
      'Risk priority number = severity × occurrence × detectability. Define each scale in writing; a number from an undefined scale means nothing.\n\nRisk reduction (%) = (initial RPN − final RPN) / initial RPN × 100.\n\nDesign space: the overlaid region of the response surfaces in which every critical quality attribute meets its criterion. Use DoE → Response surface and the overlay plot; quote the confidence level.\n\nQbD → Risk tools does the ranking, the before-and-after comparison and the risk-reduction percentages.',
    safety:
      'No laboratory hazard. The hazard here is a different one: an assessment written to justify decisions already taken. Date the assessment, record the evidence for every score, and do not revise history.',
    troubleshooting:
      'Everything scores as high risk — the scale is too coarse or the scoring is too cautious. Define each level with a concrete description and re-score relative to each other rather than in absolute terms.\n\nEverything scores as low risk — the assessment has been written backwards from the results. Involve someone who did not do the experiments.\n\nThe QTPP is a list of adjectives — rewrite each row with a number, a unit and a reference. If a target cannot be measured, it cannot be a target.\n\nThe factors in the design of experiments do not match the top of the risk ranking — either the ranking is wrong or the factor choice is. Resolve it in writing and date the resolution; do not leave the contradiction in the thesis.\n\nThe critical quality attributes and the process parameters are muddled together — go back and sort them. An attribute is something you measure on the product; a parameter is something you set. Gel strength is an attribute; gellan concentration is a material attribute you control.\n\nThe design space turns out to be a single point — then there is no design space, only an optimum. Say so, and report the ranges you explored and the confidence interval around the optimum.\n\nNo time to do this properly — do the QTPP and the critical quality attributes at minimum. Those two tables alone lift a thesis from data collection to development, and they take an afternoon.',
    otherRefs:
      'ICH Q10 (2008), Pharmaceutical quality system\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products\nEMA guideline (2006), Pharmaceutical quality of inhalation and nasal products\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products',
    notes:
      'Do this in the first month of the project. It takes two sessions, it decides what every later experiment is for, and it is the part of the thesis most likely to impress an examiner from industry.\n\nThe before-and-after risk table and the overlay plot of the design space are the two figures to aim for. Everything in this procedure exists to produce those two.',
  },
];

/** The order procedures appear in, which follows the order you would run them. */
const ORDER = [
  'identity',
  'uv-assay',
  'hplc-assay',
  'ph-solubility',
  'compatibility',
  'snf',
  'ddm',
  'gellan-only',
  'gel-screening',
  'incorporation',
  'drug-loading',
  'gellan-gel',
  'physical-checks',
  'sol-gel',
  'gelling-capacity',
  'rheology',
  'mucoadhesion',
  'release',
  'permeation',
  'ciliotoxicity',
  'spray',
  'cast',
  'invivo',
  'stability',
  'qbd-risk',
];

export function allProcedures(): ProcedureTemplate[] {
  const all = [...PREFORMULATION, ...FORMULATION, ...EVALUATION, ...STABILITY, ...QUALITY];
  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i === -1 ? ORDER.length : i;
  };
  return [...all].sort((a, b) => rank(a.id) - rank(b.id));
}

export const STAGE_ORDER: ProcedureStage[] = [
  'Preformulation',
  'Formulation',
  'Evaluation',
  'Stability',
  'Quality by Design',
];

const today = () => new Date().toISOString().slice(0, 10);

/** Turn a written procedure into a record the Experimental steps section can hold. */
export function procedureRecord(t: ProcedureTemplate): Rec {
  const now = Date.now();
  return {
    id: newId(),
    col: PROCEDURE_SECTION.id,
    createdAt: now,
    updatedAt: now,
    data: {
      name: t.name,
      stage: t.stage,
      version: 'v1.0 draft',
      date: today(),
      status: 'Draft',
      basedOn: t.basedOn,
      otherRefs: t.otherRefs,
      objective: t.objective,
      scope: t.scope,
      materials: t.materials,
      equipment: t.equipment,
      critical: t.critical,
      steps: { type: 'steps', rows: t.steps.map((x) => ({ ...x })) },
      acceptance: t.acceptance,
      calculations: t.calculations,
      safety: t.safety,
      troubleshooting: t.troubleshooting,
      notes: `${t.notes}\n\n---\n${DRAFT_NOTE}`,
    },
  };
}
