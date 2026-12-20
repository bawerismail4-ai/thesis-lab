// Ready-made experimental procedures for an intranasal in situ gel.
//
// WHAT THESE ARE
// Each one is a full working draft of a laboratory procedure: what you need,
// what to do, the settings that matter, where it usually goes wrong and what a
// good result looks like. They are written from the general method literature
// for nasal in situ gels, and each names the papers it follows.
//
// WHAT THESE ARE NOT
// They are not copied out of any one paper, and they are not validated for your
// drug, your polymer batch or your equipment. Before you run one: open the
// reference it names, check the numbers against it, and change anything your
// supervisor or your own equipment requires. Every field is editable once the
// procedure is in your Experimental steps section, and the version history
// keeps whatever you change.
//
// Amounts, times and temperatures are starting points taken from the usual
// ranges in that literature. They are a place to begin, not a specification.

import type { Step } from '../calc/steps';
import { newId } from '../core/id';
import type { Rec } from '../core/types';
import { PROCEDURE_SECTION } from './library';

export type ProcedureStage = 'Preformulation' | 'Formulation' | 'Evaluation' | 'Stability';

export interface ProcedureTemplate {
  id: string;
  name: string;
  stage: ProcedureStage;
  /** One line for the browse list. */
  summary: string;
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
  'Draft brought in from the ready-made procedures. Written from the general method literature ' +
  'for nasal in situ gels, not copied from one paper. Check every amount, time and temperature ' +
  'against the references named above and against your own equipment before you run it, and have ' +
  'your supervisor read it. Then change the status to "In use".';

const s = (text: string, detail?: string, gate?: string, critical?: boolean): Step => ({
  text,
  ...(detail ? { detail } : {}),
  ...(gate ? { gate } : {}),
  ...(critical ? { critical: true } : {}),
});

export const PREFORMULATION: ProcedureTemplate[] = [
  {
    id: 'uv-assay',
    name: 'UV assay: calibration curve and ICH Q2(R2) validation',
    stage: 'Preformulation',
    summary: 'The measuring stick for every result in the thesis. Build it properly and validate it once.',
    duration: 'Three days: one to build the curve, two for the validation runs',
    objective:
      'To develop and validate a simple ultraviolet spectrophotometric method for the drug in the media used throughout the work, so that content, release and permeation results are defensible.',
    scope:
      'The media you will actually measure in: simulated nasal fluid pH 6.4 (or 5.5–6.5 as you choose), phosphate buffer pH 6.8 or 7.4 for the receptor compartment, and 0.1 M HCl if you need it.\n\nValidate in each medium separately. A curve built in water does not justify a measurement made in simulated nasal fluid, and an examiner will say so.',
    materials:
      'Drug substance, dried and characterised\nSodium chloride, potassium chloride, calcium chloride dihydrate — analytical grade, for simulated nasal fluid\nPotassium dihydrogen phosphate and disodium hydrogen phosphate, or sodium hydroxide, for buffers\nWater, freshly distilled or 18.2 MΩ\nPlacebo gel (the full formulation with no drug), for the specificity test\nSyringe filters 0.45 µm, nylon or PVDF — check the drug does not stick to them',
    equipment:
      'UV-visible double-beam spectrophotometer, matched 1 cm quartz cells\nAnalytical balance 0.1 mg\nClass A volumetric flasks: 10, 25, 50 and 100 mL\nClass A pipettes or calibrated micropipettes\npH meter, calibrated that day with at least two buffers\nMagnetic stirrer, vortex mixer, ultrasonic bath',
    critical:
      'The medium. Make it fresh, check its pH with a calibrated meter, and use the same medium as the blank. Triptans are ionisable, so absorbance moves with pH.\nThe absorbance window. Keep every reading between 0.2 and 0.8. Outside that the instrument is not linear and no amount of statistics will rescue it.\nThe stock solution. Weigh accurately, dissolve completely, and make it fresh each validation day. One bad stock ruins a whole day of work.\nFilter adsorption. Some drugs stick to syringe filters. Discard the first 1 mL of every filtrate, and prove it does not matter (step 9).',
    steps: [
      s(
        'Make the media and check their pH',
        'Simulated nasal fluid, one common composition: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate in water, adjusted to pH 6.4. Phosphate buffer pH 6.8 or 7.4 as your pharmacopoeia gives it. Make at least 2 L of each; you will use more than you expect.',
        'Measure the pH with a meter calibrated that day. If it is more than 0.05 units off, adjust it with dilute acid or alkali and record what you added. Label every bottle with the contents, pH and date.',
        true,
      ),
      s(
        'Make the stock solution',
        'Weigh 25.0 mg of dried drug accurately into a 25 mL volumetric flask. Add about 15 mL of medium, sonicate 5 min to dissolve, cool to room temperature, make to volume. This is 1000 µg/mL. Record the exact mass weighed — the one you use in the calculation, not the one you aimed for.',
        'The solution must be completely clear. Any haze means undissolved drug and the concentration is wrong. Start again.',
        true,
      ),
      s(
        'Make an intermediate dilution',
        '2.5 mL of stock to 25 mL with medium gives 100 µg/mL. Work from this for the low concentrations rather than diluting the stock enormously in one step — a single large dilution multiplies the error.',
      ),
      s(
        'Confirm λmax in this medium',
        'Dilute to about 10 µg/mL, scan 200–400 nm against the medium as blank.',
        'Use the λmax you measure, not the one in a paper that used a different medium. Record the whole scan as a figure for the thesis.',
      ),
      s(
        'Build the calibration curve',
        'At least six concentrations spanning 50–150 % of the concentrations you will actually measure. For a nasal gel, 2, 4, 6, 8, 10, 12, 15 and 20 µg/mL is a sensible spread. Prepare each in its own volumetric flask from the intermediate dilution — not by serial dilution down a row, which carries any error forward. Measure each in triplicate from three separate preparations, not three readings of the same cell.',
        'Plot absorbance against concentration. The correlation coefficient should be at least 0.999 and the intercept should be small compared with the absorbances you are measuring. Use the app: Analysis → Statistics bench → Calibration, which gives you slope, intercept, R², LOD and LOQ with their confidence limits.',
        true,
      ),
      s(
        'Accuracy by recovery',
        'Spike a known amount of drug into placebo gel at 80 %, 100 % and 120 % of the label claim, three preparations at each level — nine samples. Take each through the whole sample preparation you will use for real samples: disperse, dilute, filter, read.',
        'Mean recovery 98.0–102.0 % at each level, relative standard deviation not more than 2.0 %. If recovery is low at every level, something in the method is losing drug: suspect the filter or incomplete extraction from the gel.',
        true,
      ),
      s(
        'Precision: repeatability and intermediate precision',
        'Repeatability: six determinations at 100 % of the test concentration, same analyst, same day, same instrument. Intermediate precision: repeat on a different day, and if possible with a different analyst or a second spectrophotometer.',
        'Relative standard deviation not more than 2.0 % within a day, not more than 3.0 % between days. If the between-day figure is much worse, your medium or your stock preparation is not reproducible.',
        true,
      ),
      s(
        'Specificity against the placebo',
        'Run the placebo gel — every excipient at the formulation concentration, no drug — through the complete sample preparation and scan it 200–400 nm.',
        'The placebo must show no meaningful absorbance at λmax. Polymers scatter light and some excipients absorb in the ultraviolet; gellan gum and poloxamer are usually quiet above 250 nm but benzalkonium chloride and some preservatives are not. If the placebo absorbs, you cannot use direct ultraviolet measurement — move to HPLC, or to first-derivative spectrophotometry, and say why in the thesis.',
        true,
      ),
      s(
        'Prove the filter does not take your drug',
        'Make a standard at the test concentration. Read it unfiltered. Filter it, discarding the first 1 mL, and read the rest. Do this with the exact filter you will use for real samples.',
        'The filtered and unfiltered readings must agree within 2 %. If not, change filter material (nylon, PVDF, cellulose acetate all behave differently), or pre-saturate by discarding a larger first fraction, and repeat.',
        true,
      ),
      s(
        'Detection and quantitation limits',
        'Calculate from the calibration data: LOD = 3.3 σ / S and LOQ = 10 σ / S, where σ is the standard deviation of the response and S the slope. Use the standard deviation of the y-intercepts of at least three calibration lines, or the residual standard deviation of the regression.',
        'The app does this for you in the Calibration tool. Report both, and confirm by measuring a sample at the calculated LOQ: it should read back within 20 % with a relative standard deviation under 10 %.',
      ),
      s(
        'Robustness',
        'Change one thing at a time and see whether the result moves: wavelength ±2 nm, medium pH ±0.2 units, a different batch of medium, a reading taken 2 h after preparation instead of immediately.',
        'The assay result should not shift by more than 2 %. Anything that does shift it is a condition you must control and state in the method.',
      ),
      s(
        'Solution stability',
        'Keep a standard and a sample at room temperature on the bench and in the refrigerator. Read at 0, 2, 4, 8 and 24 h.',
        'This tells you how long you may leave samples before reading — which matters enormously during a release study where you collect points all day. If the solution is not stable for 8 h, read as you go, and say so in the method.',
      ),
      s(
        'Write the validation report',
        'One table: linearity range, regression equation, R², LOD, LOQ, accuracy at each level, repeatability, intermediate precision, specificity, robustness, solution stability. Attach the calibration plots and the placebo scan. Save it in Methods & protocols with status Validated.',
        'This table goes straight into the thesis methods chapter. Build it once, properly, and you never argue about an assay result again.',
      ),
    ],
    acceptance:
      'Linearity: R² ≥ 0.999 over at least 50–150 % of the working range, residuals scattered randomly about zero with no curve.\nAccuracy: mean recovery 98.0–102.0 % at 80, 100 and 120 %, relative standard deviation ≤ 2.0 %.\nRepeatability: relative standard deviation ≤ 2.0 % (n = 6).\nIntermediate precision: relative standard deviation ≤ 3.0 %.\nSpecificity: placebo absorbance at λmax negligible against the sample absorbance.\nLOQ demonstrated, not only calculated.\nFilter recovery within 2 % of unfiltered.',
    calculations:
      'Concentration from the curve: C = (A − b) / m, with A the absorbance, m the slope and b the intercept.\n\nRecovery (%) = (amount found / amount added) × 100\n\nRelative standard deviation (%) = (standard deviation / mean) × 100\n\nLOD = 3.3 σ / S and LOQ = 10 σ / S, with σ the standard deviation of the response and S the slope of the calibration line.\n\nRemember the dilution factor. If you took 1 mL of sample to 50 mL, multiply the concentration read off the curve by 50 before you report anything.',
    safety:
      'Standard laboratory personal protective equipment.\nThe ultraviolet lamp is intense — never look into the beam with the lid open.\nQuartz cells are expensive and fragile. Hold them by the frosted faces, rinse with medium then water, and never scrub the optical windows.\nDispose of drug solutions as pharmaceutical waste, not down the sink.',
    troubleshooting:
      'R² below 0.999 — look at the residual plot before you blame the instrument. A curve in the residuals means you are above the linear range: drop the top point. Random scatter means preparation error: use volumetric flasks and class A pipettes, and prepare each point independently.\n\nIntercept large and positive — the blank is wrong. Blank with the same medium, from the same bottle, in a matched cell.\n\nAbsorbance drifting while you read — temperature, or the solution is not stable. Let everything reach room temperature and check the solution stability result.\n\nRecovery consistently around 90 % — drug is being lost somewhere. The usual culprits, in order: the syringe filter, incomplete release of drug from the gel matrix during sample preparation, and adsorption onto plastic. Test each: filter recovery (step 9), extend the sonication, and compare glass against plastic tubes.\n\nRecovery above 105 % — an excipient is absorbing at λmax, or the gel has not been fully dispersed so you are reading a concentrated pocket. Check the placebo scan again.\n\nPlacebo absorbs at λmax — try first-derivative spectrophotometry, where a broad polymer background flattens and a sharp drug peak survives, or move to HPLC. Do not simply subtract the placebo and hope; say what you did and show that it works.\n\nTwo analysts get different answers — almost always the sample preparation, not the reading. Write the preparation out step by step, with times and volumes, and have both follow the same written text.\n\nReadings fine in buffer, poor in simulated nasal fluid — calcium chloride can cause precipitation with phosphate. Make the fluid fresh, filter it, and check it is clear before use.',
    otherRefs:
      'ICH Q2(R2), Validation of analytical procedures — the version in your library is dated 1994, which is the original Q2A; the R2 revision is 2023. Use the 2023 text and correct the entry\nICH Q14, Analytical procedure development\nThe pharmacopoeial monograph for the nasal spray dosage form\nZhao, S. et al. (2025) on a physiologically relevant simulated nasal fluid, for the medium composition',
    notes:
      'Do this before you make a single gel. Every number in the thesis — drug content, release, permeation, stability — rests on this method. Time spent here is repaid several times over.\n\nIf the placebo interferes and you have access to HPLC, use it. A validated HPLC method is stronger in the viva, and the validation work you have already done transfers: the same design, the same acceptance criteria.',
  },
  {
    id: 'ph-solubility',
    name: 'pH–solubility profile of the drug substance',
    stage: 'Preformulation',
    summary: 'Find the pH where enough drug dissolves and the nose still tolerates it.',
    duration: 'Three days, mostly waiting for equilibrium',
    objective:
      'To measure how much drug dissolves at each pH across the range a nasal formulation may use, so the vehicle pH can be chosen on evidence rather than on a number copied from a paper.',
    scope:
      'pH 3.0 to 8.0 in roughly half-unit steps, at 25 °C and at 32–34 °C (nasal surface temperature).\n\nThis matters more than it looks. A triptan is a base: it dissolves well when protonated at low pH and comes out of solution as the pH rises. The nose tolerates roughly pH 4.5 to 6.5, and the mucosa prefers to be near 6.0 to 6.5. If your drug needs pH 4 to dissolve at the dose you want, you have a real formulation problem, and you need to know that in week two, not month six.',
    materials:
      'Drug substance in excess\nBuffers across pH 3–8: citrate or acetate for the acid end, phosphate for the middle and top. Keep the ionic strength the same across the series — otherwise you are measuring two things at once\nSodium chloride to adjust ionic strength\n0.45 µm syringe filters\nDrug-free buffer for the blanks',
    equipment:
      'Shaking water bath or orbital incubator with temperature control to ±0.5 °C\nScrew-capped glass vials, 20 mL, with inert liners\npH meter with a probe suitable for small volumes, calibrated that day\nCentrifuge\nUV spectrophotometer, with the validated assay\nAnalytical balance',
    critical:
      'Equilibrium. Saturation takes time. Twenty-four hours of shaking at constant temperature is a minimum; 48 h is safer. Sample at 24 and 48 h and compare — if they differ, keep going.\nExcess solid must remain at the end. If everything dissolved, the result is not a solubility, it is a lower bound. Add more drug and repeat.\nTemperature. Solubility changes with it. Hold it and record it.\npH after equilibration, not before. Dissolving an ionisable drug shifts the pH of a weak buffer. Measure the pH of the supernatant at the end, and report that, not the pH you set.',
    steps: [
      s(
        'Prepare the buffer series',
        'Make each buffer at the same ionic strength, typically 0.15 M adjusted with sodium chloride, so the only variable is pH. Check each with the meter and record the measured value, not the nominal one.',
        undefined,
        true,
      ),
      s(
        'Add excess drug',
        'Into each vial, 10 mL of buffer and enough drug that solid is clearly still present after shaking — start with twice what you expect to dissolve. Cap tightly.',
        'Look at every vial. Any with no visible solid must be redone with more drug.',
        true,
      ),
      s(
        'Equilibrate',
        'Shake at 100–150 rpm in the water bath at the set temperature for 48 h. Run a duplicate set at the second temperature.',
        'Take a sample at 24 h and again at 48 h. If the two concentrations differ by more than 5 %, equilibrium has not been reached: keep shaking and sample again at 72 h.',
        true,
      ),
      s(
        'Separate the solid',
        'Centrifuge at about 5000 rpm for 10 min at the equilibration temperature if your centrifuge allows, then filter the supernatant through 0.45 µm, discarding the first 1 mL.',
        'Work fast and keep everything at temperature. A warm saturated solution cooling in a syringe will precipitate and you will under-report the solubility.',
        true,
      ),
      s(
        'Measure the pH of the supernatant',
        'Use a fresh portion, not the one you are going to assay. Record this as the equilibrium pH.',
        'If it has moved more than 0.3 units from the nominal pH, your buffer capacity is too low. Remake that point at higher buffer concentration.',
      ),
      s(
        'Dilute and assay',
        'Dilute the filtrate with the same buffer into the validated working range, and read against that buffer as blank. Three independent vials at each pH.',
        undefined,
        true,
      ),
      s(
        'Plot and read the profile',
        'Solubility in mg/mL against equilibrium pH, with error bars. Expect a plateau at low pH where the drug is fully ionised, a sharp fall over about two pH units, and a low plateau at high pH where the free base dominates.',
        'Mark on the plot: the pH range the nose tolerates (about 4.5–6.5), and the concentration you need for your dose in 100–140 µL. Where those two meet is your formulation window. If they do not meet, the formulation needs to change — a solubiliser, a different salt, a suspension, or a larger dose volume.',
        true,
      ),
      s(
        'Check the solid left behind',
        'Dry a little of the residue from the highest and lowest pH vials and run FTIR or DSC on it.',
        'If the residue is no longer the same solid form you started with, the drug has converted — to the free base at high pH, or to a hydrate. That changes everything downstream and must be reported.',
      ),
    ],
    acceptance:
      'Excess solid present in every vial at the end.\nAgreement between 24 h and 48 h within 5 %.\nRelative standard deviation between the three vials at each pH not more than 5 %.\nEquilibrium pH within 0.3 units of the nominal pH.\nA clear profile with an identifiable fall, not a scatter of points.',
    calculations:
      'Solubility (mg/mL) = concentration read from the calibration curve × dilution factor\n\nFor a weak base, the Henderson-Hasselbalch relation predicts:\nS = S₀ × (1 + 10^(pKa − pH))\nwhere S₀ is the solubility of the free base. Fit your data to this and you get an estimate of the pKa from solubility alone — a good cross-check against the literature value and a nice figure for the thesis.\n\nDose that must dissolve = target dose (mg) / spray volume (mL). For 10 mg in 100 µL that is 100 mg/mL, which is a lot. Check this number early.',
    safety:
      'Saturated drug solutions are concentrated — handle with the same care as the powder.\nThe shaking bath holds a lot of hot water; do not reach over it.\nDispose of all drug solutions as pharmaceutical waste.',
    troubleshooting:
      'Solubility scatters wildly between replicates — equilibrium not reached, or precipitation during filtration. Extend the shaking and filter at temperature with a pre-warmed syringe.\n\nEverything dissolved in the low-pH vials — not enough drug added. Double the amount and repeat those points.\n\nThe measured pH drifts a long way during equilibration — buffer capacity too low for the amount of drug dissolving. Increase the buffer concentration, keeping ionic strength constant with sodium chloride.\n\nCloudy filtrate — the filter has let fine particles through, or the solution precipitated as it cooled. Re-filter through 0.22 µm at temperature.\n\nSolubility higher at 25 °C than at 34 °C — unusual but possible for some salts. Repeat before you report it; most often it is a temperature control problem in the bath.\n\nThe formulation window does not exist — the dose you need will not dissolve at a pH the nose tolerates. This is a real finding, not a failure. Options, in order of how defensible they are: use the more soluble salt; add a small amount of a tolerated solubiliser and prove it is not ciliotoxic; increase the dose volume towards 140 µL per nostril; or formulate a suspension and characterise the particle size. Discuss it with your supervisor before choosing.',
    otherRefs:
      'Hernandez, A.K. et al. (2025) on intranasal pH among healthy adults, for the pH the nasal surface actually sits at\nKeller, L.-A., Merkel, O. and Popp, A. (2022) on intranasal delivery and its toxicological limits\nThe drug substance monograph for the reported pKa and solubility',
    notes:
      'Run this at the same time as the assay validation. Both are preparation, neither needs a formulation, and together they tell you whether the project as planned is possible.\n\nThe pKa you fit from the solubility curve is worth reporting alongside the literature value. If they disagree badly, check which salt form the literature value refers to.',
  },
  {
    id: 'compatibility',
    name: 'Drug–excipient compatibility by FTIR and DSC',
    stage: 'Preformulation',
    summary: 'Show the drug and the polymers do not react, before you build six months of work on them.',
    duration: 'Two days of preparation, four weeks of storage, two days of analysis',
    objective:
      'To show that the drug does not interact chemically with the polymers, buffer salts and preservative used in the formulation, either on mixing or after storage under stress.',
    scope:
      'Binary mixtures of drug with each excipient at 1:1 by mass, plus the complete placebo mixture with drug.\n\n1:1 is not the formulation ratio. It is deliberately exaggerated so that any interaction shows up clearly. Say that in the thesis; examiners ask.',
    materials:
      'Drug substance, dried\nEach excipient separately: gellan gum, poloxamer 407, the mucoadhesive polymer (HPMC, carbomer or chitosan as you are using), benzalkonium chloride, sodium chloride, buffer salts, any permeation enhancer\nKBr, spectroscopy grade, dried\nGlass vials with rubber-free closures',
    equipment:
      'FTIR spectrometer with KBr press or ATR\nDifferential scanning calorimeter\nStability chamber at 40 °C / 75 % relative humidity, or a desiccator over saturated sodium chloride in an oven at 40 °C if no chamber is available\nMortar and pestle, agate if you have one\nAnalytical balance',
    critical:
      'Mixing without grinding hard. Grinding can itself cause a solid-state change, which you would then wrongly report as an incompatibility. Mix gently with a spatula; do not triturate.\nSame conditions for every sample. All spectra at the same resolution and number of scans, all thermograms at the same heating rate and sample mass. Otherwise differences you see are instrument differences.\nRun the individual components as controls at the same time as the mixtures. A spectrum of the mixture alone proves nothing without them.\nSealed storage. If vials are open, the result is moisture uptake, not chemical interaction.',
    steps: [
      s(
        'Plan the sample set and write it down first',
        'For each excipient: drug alone, excipient alone, 1:1 mixture. Plus the complete placebo and the complete formulation powder blend. Two sets of every mixture: one analysed immediately (time zero), one stored. With six excipients that is about 26 samples — label them before you start, not after.',
        undefined,
        true,
      ),
      s(
        'Prepare the binary mixtures',
        'Weigh equal masses, typically 100 mg of each, into a mortar. Mix with gentle folding movements of the spatula for about 2 min until the colour is uniform. Do not grind.',
        'Stop if the mixture changes colour, becomes sticky or liquefies while you are mixing. That is an immediate incompatibility — record it with a photograph, it is a finding in itself.',
        true,
      ),
      s(
        'Analyse at time zero',
        'FTIR and DSC on every sample, including the single components. Use identical settings throughout: FTIR 4000–400 cm⁻¹, 4 cm⁻¹ resolution, 32 scans; DSC 3–5 mg, 10 °C/min under nitrogen over a range that covers the drug melting point and any polymer transition.',
        undefined,
        true,
      ),
      s(
        'Store the second set under stress',
        'Seal the vials and hold at 40 °C / 75 % relative humidity for four weeks. If you have the chamber space, add a set at 25 °C / 60 % as a control.',
        'Inspect every week: colour, caking, liquefaction, smell. Photograph anything that changes. Four weeks at 40/75 is the usual compatibility screen; longer is better if you have the time.',
        true,
      ),
      s(
        'Analyse the stored set',
        'Same FTIR and DSC settings as at time zero, on the same instrument if you possibly can.',
        undefined,
        true,
      ),
      s(
        'Compare the FTIR spectra properly',
        'Overlay drug, excipient and mixture. Look at the drug\u2019s own characteristic bands: are they all still there, at the same wavenumber, with the same relative intensity?',
        'A compatible mixture shows the spectrum of the drug superimposed on the spectrum of the excipient — every band of both, nothing new. Read a shift of more than about 10 cm⁻¹ in a drug band, the disappearance of a band, or a new band, as a possible interaction. Hydrogen bonding commonly shifts N-H and O-H bands by a little; that is physical, usually reversible and not necessarily a problem, but it must be reported and discussed, not hidden.',
        true,
      ),
      s(
        'Compare the DSC thermograms properly',
        'Overlay the same three traces. Look at the drug melting endotherm.',
        'Unchanged onset and enthalpy: compatible. A small broadening or a shift of a few degrees: usually dissolution of the drug in the molten polymer, which is physical. Complete disappearance of the melting peak, a large shift, or a new exotherm: a real interaction, or the drug has gone amorphous. Either way, investigate before using that excipient.',
        true,
      ),
      s(
        'Follow up anything suspicious',
        'If FTIR or DSC suggests an interaction: assay the stored mixture for drug content against the time-zero sample, and look for degradation products if you have HPLC. Chemical loss is what actually matters; a shifted band with no loss of drug is a physical interaction.',
        'Decide on evidence: keep the excipient, reduce its concentration, or replace it. Record the decision and the reason in the Notes field.',
        true,
      ),
      s(
        'Write it up as one table',
        'Rows: each excipient. Columns: appearance at 0 and 4 weeks, principal FTIR bands at 0 and 4 weeks, DSC onset and enthalpy at 0 and 4 weeks, conclusion. Attach the overlaid spectra as figures.',
      ),
    ],
    acceptance:
      'No visible change: colour, texture or smell the same at four weeks.\nFTIR: all principal drug bands present, none shifted by more than about 10 cm⁻¹, no new bands.\nDSC: drug melting onset within about 3 °C of the drug alone, enthalpy of fusion not reduced by more than about 20 % after allowing for dilution.\nIf assayed: drug content within 95–105 % of time zero.',
    calculations:
      'Expected enthalpy in a 1:1 mixture = enthalpy of the pure drug × its mass fraction (0.5). Compare the measured value with this, not with the pure drug — otherwise every mixture looks like it has lost half its crystallinity.\n\nBand shift (cm⁻¹) = wavenumber in the mixture − wavenumber in the pure drug.',
    safety:
      'Standard personal protective equipment.\nChitosan and some polymer powders are fine dusts and irritate the airways; weigh them in the hood.\nBenzalkonium chloride is corrosive to eyes — goggles, not glasses, when handling the concentrate.\nThe stability chamber is hot and humid; do not leave the door open longer than you need.',
    troubleshooting:
      'Polymer bands swamp the drug bands in the mixture — the polymer absorbs much more strongly. Reduce the polymer proportion for the spectroscopy only (1:5 drug to excipient still shows interactions) and say that you did.\n\nDSC of a polymer mixture gives a broad featureless trace — poloxamer melts around 55 °C and gellan has a broad dehydration endotherm below 120 °C that hides everything. Run a modulated DSC if available, or use a first heating-cooling-second heating cycle so the dehydration is removed before the melting range is examined.\n\nDrug peak gone in the mixture but the drug content is unchanged — the drug has dissolved in or been dispersed amorphously within the polymer. Physical, not chemical. Say exactly that, and support it with the unchanged assay.\n\nEverything caked solid after storage — moisture, not reaction. Poloxamer and gellan are both hygroscopic. Check the vial seals and repeat with better closures before you conclude anything.\n\nResults differ between the time-zero run and the four-week run for the pure drug too — the instrument has drifted or been recalibrated. Re-run a fresh pure drug control on the same day as the stored samples, and compare against that.',
    otherRefs:
      'ICH Q8 (R2), Pharmaceutical development — for how excipient choice is justified\nThe handbook of pharmaceutical excipients for the known incompatibilities of each polymer\nICH Q1A (R2) for the stress conditions',
    notes:
      'Four weeks is a long time to wait, so start this as soon as you have the excipients, in parallel with the assay validation and the solubility work.\n\nA negative result here is one of the easiest chapters in the thesis to write and one of the most reassuring to an examiner. A positive result found now is a problem; found after the stability study it is a disaster.',
  },
  {
    id: 'identity',
    name: 'Identity and basic characterisation of the drug substance',
    stage: 'Preformulation',
    summary: 'Prove the powder in the jar is what the label says before anything else is built on it.',
    duration: 'One day of bench work, plus a DSC run',
    objective:
      'To confirm the identity, appearance and thermal behaviour of the drug substance received, and to record the batch it came from, so that every later result can be traced back to a characterised starting material.',
    scope:
      'One batch of drug substance as received. Repeat whenever a new batch arrives, and whenever a result cannot be explained by the formulation.\n\nThis is the first thing in the laboratory notebook. Examiners ask for it, and a thesis that starts with an uncharacterised powder has a hole in it that cannot be filled later.',
    materials:
      'Drug substance (triptan salt), reference standard if you can get one — a pharmacopoeial reference standard, or a well-characterised batch with a certificate of analysis\nPotassium bromide, spectroscopy grade, dried at 105 °C\nMethanol and water, HPLC grade\nSilica gel desiccant',
    equipment:
      'Analytical balance, 0.1 mg readability, calibrated and on a stable bench\nFTIR spectrometer with KBr press, or an ATR accessory\nDifferential scanning calorimeter, aluminium pans and lids, nitrogen purge\nUV-visible spectrophotometer, 1 cm quartz cells\nMelting point apparatus\nDesiccator',
    critical:
      'Moisture. A triptan salt picks up water; a wet sample shifts the FTIR O-H region, broadens the DSC melting peak and throws the weighing off. Dry and keep dry.\nKBr must be dry. A damp disc gives a broad band near 3400 cm⁻¹ that is not from your drug.\nDSC heating rate. 10 °C/min is standard; faster sharpens and shifts the peak, slower can let the sample decompose before it melts.\nSample mass in the DSC pan: 3–5 mg. More than that broadens the peak and the onset is no longer clean.',
    steps: [
      s(
        'Record everything about the container before you open it',
        'Supplier, batch or lot number, manufacturing date, retest or expiry date, stated purity, storage conditions on the label. Photograph the label and keep it with the record. Enter the batch in Materials & inventory with its expiry date so the app can warn you.',
        'If there is no batch number or no certificate of analysis, stop and ask your supervisor. An uncharacterised material is not usable for a thesis.',
        true,
      ),
      s(
        'Describe the appearance',
        'Colour, form (crystalline powder, granular, amorphous), odour, whether it flows or cakes. Spread a small amount on white paper under good light. Photograph it against a scale.',
        'Discolouration, lumps or an unexpected smell: do not use it. Note it and ask for another container.',
      ),
      s(
        'Dry a sub-sample and keep it over desiccant',
        'Take about 2 g into a weighing bottle, dry at the temperature the monograph gives (commonly 105 °C for 2–3 h, but check — some salts lose water of crystallisation you want to keep). Cool in a desiccator over silica gel for at least 30 min before weighing.',
        'Weigh twice, 30 min apart. Constant weight means the two agree within 0.5 mg. If not, dry longer.',
        true,
      ),
      s(
        'Determine the melting point',
        'Pack a capillary 2–3 mm deep, heat at 1 °C/min through the expected range. Record the temperature at the first sign of liquid and at complete melting.',
        'Compare with the monograph or certificate. A range more than 2 °C wide, or more than 2 °C away from the stated value, suggests impurity or a different salt or polymorph. Report it; do not ignore it.',
      ),
      s(
        'Run the FTIR spectrum',
        'KBr disc: grind 1–2 mg of drug with about 200 mg of dried KBr, press at 8–10 tonnes for 1–2 min under vacuum if you have it. Scan 4000–400 cm⁻¹, 16–32 scans, 4 cm⁻¹ resolution, against a blank KBr disc. If you have ATR, clean the crystal with isopropanol, run a background, then press the powder down firmly with the anvil.',
        'Identify and write down the principal bands and what each one is: N-H and O-H stretching (3200–3500), aliphatic C-H (2850–3000), C=O if present (1650–1750), aromatic C=C (1450–1600), S=O of a sulfonamide or sulfonate (1140–1180 and 1320–1350), C-N (1020–1250). The spectrum must match the reference standard or the published spectrum band for band.',
        true,
      ),
      s(
        'Run the DSC thermogram',
        'Weigh 3–5 mg into an aluminium pan, crimp the lid. Use an empty crimped pan as reference. Heat from 25 °C to about 30 °C above the expected melting point at 10 °C/min under nitrogen at 50 mL/min.',
        'Record the onset temperature, the peak temperature and the enthalpy of fusion. A single sharp endotherm means a pure crystalline material. Extra peaks mean a solvate, a second polymorph, or an impurity — investigate before going on.',
        true,
      ),
      s(
        'Record the UV spectrum and fix the analytical wavelength',
        'Make a solution of about 10 µg/mL in the medium you will actually use later (simulated nasal fluid or phosphate buffer pH 6.4, not methanol, unless methanol is what you will use). Scan 200–400 nm against the same medium as blank.',
        'Pick λmax, the wavelength of maximum absorbance, and note the absorbance there. If λmax differs from the published value by more than 2 nm, check the pH of your medium — triptans are ionisable and λmax moves with ionisation.',
        true,
      ),
      s(
        'Check solubility, roughly, in the solvents you will use',
        'Add drug in small portions to 1 mL of each solvent in a vial at 25 °C, shaking between additions, until no more dissolves. Solvents worth doing: water, simulated nasal fluid, phosphate buffer pH 5.5 and 6.4, 0.1 M HCl, methanol, ethanol.',
        'Describe each as the pharmacopoeia does (very soluble, freely soluble, soluble, sparingly soluble, slightly soluble, very slightly soluble, practically insoluble). This tells you at once whether your target dose will dissolve in 100 µL of gel. If it will not, the whole formulation plan changes, so do this early.',
        true,
      ),
      s(
        'Store the material properly and write the record',
        'Tightly closed, protected from light, at the temperature on the label, with the opening date written on the container. Record the appearance, melting range, FTIR bands, DSC onset and peak, λmax and solubilities in the Preformulation section, and attach the spectra as files.',
      ),
    ],
    acceptance:
      'Appearance matches the description on the certificate of analysis.\nMelting range within 2 °C of the stated value and no wider than 2 °C.\nFTIR spectrum matches the reference standard or published spectrum: every principal band present, no unexplained extra bands.\nDSC shows a single sharp endotherm, onset within a few degrees of the melting point.\nλmax within 2 nm of the published value for that medium.\nThe drug is soluble enough in the intended vehicle to deliver the target dose in 100–140 µL.',
    calculations:
      'Loss on drying (%) = (mass before − mass after) / mass before × 100\n\nApproximate solubility (mg/mL) = mass dissolved (mg) / volume of solvent (mL)\n\nSpecific absorbance A(1 %, 1 cm) = absorbance / (concentration in g per 100 mL × path length in cm). Useful as a quick identity check against the literature.',
    safety:
      'Read the safety data sheet before opening the container, and keep a copy in the laboratory file.\nWeigh powders in a fume hood or a balance enclosure; a triptan is pharmacologically active and the powder is easily raised into the air.\nGloves, laboratory coat and safety glasses throughout.\nKBr is hygroscopic and irritant; handle in the hood and keep it dry.\nThe DSC and melting point apparatus run hot — let them cool before touching.\nCollect solvent waste separately. Do not pour methanol down the sink.',
    troubleshooting:
      'FTIR bands broad and ill-defined, big band near 3400 cm⁻¹ — the KBr or the sample is damp. Dry both and press a fresh disc.\n\nFTIR disc opaque or cracked — too much sample, not enough grinding, or too little pressure. Grind to an impalpable powder and press again; the disc should be nearly transparent.\n\nDSC peak broad or doubled — sample mass too large, heating rate too high, or the pan not properly sealed so solvent escaped during the run. Repeat with 3 mg at 10 °C/min in a freshly crimped pan.\n\nDSC baseline drifting — the purge gas is not flowing or the reference pan is missing. Check both.\n\nMelting point far below the stated value — the sample has absorbed moisture or is a different salt form. Dry it and repeat; if it is still low, the identity is in doubt.\n\nUV absorbance above 1.0 or the spectrum is flat-topped — the solution is too concentrated. Dilute to bring the peak into 0.2–0.8 absorbance, where the instrument is linear.\n\nUV λmax shifts between runs — the pH of the medium is not controlled. Use a properly made buffer and check its pH with a calibrated meter before use.\n\nThe drug will not dissolve at the concentration you need — try the salt rather than the base, lower the pH of the vehicle within what the nose tolerates (about 4.5 to 6.5), or accept a suspension and say so. Do not force it with a cosolvent the nose cannot take.',
    otherRefs:
      'The pharmacopoeial monograph for your drug substance and for the nasal spray dosage form (USP-NF)\nICH Q6A for specifications and decision trees on polymorphism and particle size\nThe certificate of analysis supplied with the batch',
    notes:
      'Keep the original FTIR and DSC data files, not only the pictures. An examiner may ask to see the raw thermogram.\n\nIf a reference standard is not available, say so plainly in the thesis and rely on the certificate of analysis plus your own FTIR, DSC and UV data taken together. Three independent techniques agreeing is a reasonable identity argument at master\u2019s level.',
  },
];

export const FORMULATION: ProcedureTemplate[] = [
  {
    id: 'gellan-gel',
    name: 'Ion-activated in situ gel: gellan gum base (hot dissolution method)',
    stage: 'Formulation',
    summary: 'A liquid in the bottle that gels on the nasal mucosa when it meets calcium. The core of the formulation.',
    duration: 'Half a day per batch, plus overnight standing',
    objective:
      'To prepare a drug-loaded, ion-activated in situ gelling solution based on deacetylated (low-acyl) gellan gum, which stays a free-flowing sprayable liquid in the container and forms a gel on contact with the cations in nasal fluid.',
    scope:
      'Batch size 50–100 mL. Gellan gum typically 0.2–0.6 % w/v for a sprayable nasal system.\n\nWhy gellan, in one paragraph you can use in the thesis: low-acyl gellan is an anionic polysaccharide whose double helices are cross-linked by divalent cations. Calcium in nasal fluid at about 2 mmol/L is enough to trigger it. Below the critical concentration the solution sprays; above it, it gels. That is exactly what a nasal in situ gel needs, and it is why your reference library is full of gellan papers.',
    materials:
      'Low-acyl (deacetylated) gellan gum — the grade matters, record the supplier, grade and batch\nDrug substance, dried and characterised\nMannitol or sorbitol, if you need to adjust tonicity without adding cations\nBenzalkonium chloride 0.01–0.02 % w/v, or another preservative compatible with an anionic polymer\nSodium citrate, optional, as a sequestrant to stop premature gelation\nWater, freshly distilled\nDilute hydrochloric acid and sodium hydroxide\nSimulated nasal fluid, for the gelation check',
    equipment:
      'Hot plate with magnetic stirrer and a thermometer or thermocouple in the liquid — not the hot plate display\nWater bath at 90 °C as a gentler alternative\nBeakers, 100–250 mL, and watch glasses to limit evaporation\nAnalytical balance 0.1 mg\npH meter, calibrated\nAmber glass or type I glass vials with inert closures\nViscometer, for the in-process check',
    critical:
      'Dissolution temperature. Low-acyl gellan needs about 90 °C to hydrate fully. Under-heated gellan leaves undissolved fibres that never gel properly and block a spray actuator.\nAvoid cations during preparation. Do not use tap water, do not use sodium chloride for tonicity, and do not use a calcium-containing buffer. Any divalent cation in the formulation causes gelation in the bottle. Use mannitol for tonicity instead.\nWhen the drug goes in. Add the drug after cooling below about 45 °C unless you have shown it is heat-stable. A triptan is reasonably stable but there is no reason to cook it.\nCooling rate and standing. Gellan solutions keep changing for several hours after preparation. Let every batch stand overnight at room temperature before you measure anything.\nEvaporation. An open beaker at 90 °C for 30 min loses a surprising amount of water and your concentration rises. Cover it and make the volume up at the end.',
    steps: [
      s(
        'Weigh the gellan gum and plan the batch on paper first',
        'Write the full formula as a table: each component, its function, the amount per 100 mL and the amount for your batch size. Enter it in the Formulation batches section so the app works out the percentages and keeps the version.',
        'Check the arithmetic twice. A tenfold error in a 0.3 % polymer is easy to make and you will not see it until the gelation test fails.',
        true,
      ),
      s(
        'Heat the water',
        'Take about 80 % of the final volume of distilled water into the beaker, cover with a watch glass, and heat on the stirrer to 90 °C. Put the thermometer in the liquid.',
        'Hold at 90 ± 2 °C. The hot plate setting is not the liquid temperature; they can differ by 20 °C or more.',
        true,
      ),
      s(
        'Disperse the gellan gum',
        'With the stirrer running fast enough to make a vortex, sprinkle the gellan powder slowly onto the shoulder of the vortex. Take two or three minutes over it. Never tip it in as a lump.',
        'Watch for fish-eyes — lumps with a dry centre and a gelled skin. If any form, they will not dissolve however long you stir. Stop, strain them out, and start the batch again with slower addition.',
        true,
      ),
      s(
        'Hydrate',
        'Stir at 90 °C for 30–45 min, keeping the beaker covered. The solution goes from cloudy to clear and noticeably more viscous.',
        'Hold a sample up to the light. It must be clear with no suspended fibres. If it is still hazy after 45 min, extend to 60 min. Persistent haze after an hour means the grade is not fully deacetylated or the temperature never reached 90 °C.',
        true,
      ),
      s(
        'Cool with stirring',
        'Take the beaker off the heat and let it cool to 45 °C with gentle stirring. This takes 20–30 minutes; do not plunge it into cold water, which sets up local gelation.',
        'Below about 40 °C a gellan solution thickens sharply even without calcium. Add the remaining components before it gets there.',
        true,
      ),
      s(
        'Add the preservative and the tonicity agent',
        'Benzalkonium chloride and mannitol, each dissolved in a little water first, added slowly with stirring.',
        'Benzalkonium chloride is a cationic surfactant and gellan is anionic. Add it dilute, slowly, into the stirred bulk. Added neat it causes a local precipitate that may not redisperse. Watch for stringiness as you add.',
        true,
      ),
      s(
        'Add the drug',
        'Dissolve the weighed drug in a small volume of water, then add it to the stirred solution below 45 °C. Rinse the vessel and add the rinsings.',
        'The solution must stay clear. Cloudiness or a precipitate means the drug is above its solubility at this pH — go back to the pH–solubility profile and reconsider the vehicle pH.',
        true,
      ),
      s(
        'Adjust the pH',
        'Check with the calibrated meter and adjust to the target, commonly 5.5–6.5, with dilute hydrochloric acid or sodium hydroxide added dropwise.',
        'Record the final pH and how much acid or alkali you used; it becomes part of the formula. Do not use a phosphate or citrate buffer at high concentration without checking its effect on gelation first — citrate sequesters calcium and can stop the gel forming at all.',
        true,
      ),
      s(
        'Make to volume and transfer',
        'Make up to the final volume with water, stir for 10 min to homogenise, then fill into clean vials, leaving minimal headspace. Label fully: formulation code, batch number, date, your initials.',
      ),
      s(
        'Let it stand overnight',
        'At room temperature, protected from light, undisturbed. This lets entrapped air escape and the polymer network reach equilibrium.',
        'Do not measure viscosity or gelation on a freshly made batch. The result will be wrong and it will not reproduce tomorrow.',
        true,
      ),
      s(
        'Check it before you accept the batch',
        'Appearance and clarity, pH, viscosity at 25 °C, and a quick gelation check: 1 mL of formulation into 1 mL of simulated nasal fluid at 34 °C.',
        'The formulation must flow freely from a pipette at 25 °C and must form a visible gel within seconds of meeting the fluid. If it is already thick in the vial, the gellan concentration is too high or a cation has got in. If it does not gel, the concentration is too low or citrate has sequestered the calcium. Record the batch as released or rejected, and why.',
        true,
      ),
    ],
    acceptance:
      'Clear to slightly opalescent, free from fibres, lumps and visible particles.\nFlows freely from a 1 mL pipette at 25 °C; viscosity typically 10–100 mPa·s before gelation, low enough to spray.\npH within 0.2 units of target.\nForms a coherent gel within about 30 s of contact with simulated nasal fluid at 34 °C, and the gel holds its shape when the vial is tilted.\nDrug content 95–105 % of label claim.\nNo gelation in the container after 24 h at 25 °C.',
    calculations:
      'Percentage w/v = mass of component (g) / final volume (mL) × 100\n\nDrug per actuation (mg) = concentration (mg/mL) × spray volume (mL). For 100 µL per actuation and 2 actuations per nostril, the dose is 4 × that figure if both nostrils are used — check what your clinical reference actually does before you quote a dose.\n\nBatch scaling: use Formulation batches in the app; enter the formula once as % w/v and it works out the masses for any batch size, which saves the commonest arithmetic mistake in the laboratory.\n\nOsmolality: use Calculators → Tonicity. Aim for 280–320 mOsm/kg. Remember mannitol contributes to osmolality but not to cation-triggered gelation, which is exactly why it is used here.',
    safety:
      'A beaker of water at 90 °C on a magnetic stirrer is the most likely thing in this procedure to hurt you. Use tongs, keep the handle away from the edge of the bench, and never carry an uncovered hot beaker across the laboratory.\nGellan dust is a fine powder; weigh in the hood and avoid breathing it.\nBenzalkonium chloride concentrate is corrosive to eyes and skin. Goggles and gloves.\nActive drug: handle the powder in a hood, as in the characterisation procedure.',
    troubleshooting:
      'Fish-eyes, lumps that will not dissolve — gellan was added too fast or onto still water. Always sprinkle onto a vigorous vortex. If you have them, the batch is lost; do not try to strain them and continue.\n\nThe solution gels in the beaker while cooling — a divalent cation has got in. Suspects, in order: tap water instead of distilled, sodium chloride added for tonicity, a calcium-containing buffer, a dirty beaker from a previous calcium experiment. Use distilled water and mannitol, and wash glassware with distilled water last.\n\nThe formulation is a thick gel in the vial the next morning — gellan concentration too high for your water quality, or the temperature of the room dropped. Lower the concentration in 0.05 % steps and retest. This is exactly the trade-off the design of experiments is for: sprayability against gel strength.\n\nIt will not gel with simulated nasal fluid — three possibilities. Gellan concentration too low: raise it. Citrate or another sequestrant in the formula: remove it or reduce it. The simulated fluid is wrong: check the calcium chloride is the dihydrate and has not absorbed moisture, and test the fluid against a known-good batch of formulation.\n\nStringy white precipitate when benzalkonium chloride goes in — the cationic preservative complexing with the anionic polymer. Add it much more dilute and much more slowly, or change to a non-ionic preservative system. Record the incompatibility; it belongs in the thesis.\n\nThe drug precipitates on standing overnight — it is near its solubility limit at that pH. Lower the pH within what the nose tolerates, or lower the drug concentration and increase the dose volume.\n\nViscosity differs between batches made the same way — the usual causes are the hydration temperature not actually reaching 90 °C, a different gellan batch, and not letting the solution stand overnight. Fix all three before you blame the formula.\n\nSmall bubbles trapped through the whole gel — stirring too fast at the end, or the solution was filled hot. Stir gently after the drug is in, and let it stand.',
    otherRefs:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion\nKirchmajer, D. et al. (2014) on purified gellan and its gelation properties\nPicone, C.S.F. and Cunha, R.L. (2011) on the influence of pH on gellan gel formation\nTavagnacco, L. et al. (2023) on the two-step mechanism of gellan aggregation — the physical explanation for everything above\nGarg, A. and Lavania, K. (2024) on gellan gum for the intranasal route\nSipos, B. et al. (2025) on gellan-based in situ hydrogels for nasal delivery',
    notes:
      'Make a placebo batch at the same time as every drug batch, from the same gellan solution. You will need it for the assay specificity, for the rheology baseline, and for the ciliotoxicity control, and making it later from a different gellan batch introduces a difference you cannot explain.\n\nKeep 5 mL of every batch in the refrigerator until the study that used it is written up. When a result looks odd three months later, having the actual batch to re-test is worth a great deal.',
  },
  {
    id: 'poloxamer-gel',
    name: 'Thermosensitive in situ gel: poloxamer 407 base (cold method)',
    stage: 'Formulation',
    summary: 'Liquid in the fridge, gel at nose temperature. Everything depends on getting it cold enough, long enough.',
    duration: 'One hour of work, 24 h in the refrigerator',
    objective:
      'To prepare a drug-loaded thermosensitive in situ gelling solution based on poloxamer 407, liquid below its gelation temperature and gelling at the temperature of the nasal mucosa, about 32–34 °C.',
    scope:
      'Batch size 50–100 mL. Poloxamer 407 typically 15–21 % w/w, usually with poloxamer 188 and a mucoadhesive polymer to tune the gelation temperature.\n\nThe design problem in one sentence: poloxamer 407 alone gels at roughly 25 °C at 20 % w/w, which is too low — it would gel in the bottle on a warm day. You raise the gelation temperature by adding poloxamer 188, and you lower it by adding a mucoadhesive polymer. Finding the combination that gels at 32–34 °C and not before is what your design of experiments is for.',
    materials:
      'Poloxamer 407 (Pluronic F127) — record supplier, grade and batch; different batches genuinely behave differently\nPoloxamer 188 (Pluronic F68), for raising the gelation temperature\nMucoadhesive polymer: HPMC K4M, carbomer 934P or 974P, or chitosan, as your design requires\nDrug substance\nBenzalkonium chloride 0.01–0.02 % w/v\nSodium chloride or mannitol for tonicity\nWater, freshly distilled, chilled to 4 °C\nDilute hydrochloric acid and sodium hydroxide',
    equipment:
      'Refrigerator at 4 °C with space for a covered beaker\nIce bath\nMagnetic stirrer that will run in a cold room or over an ice bath\nAnalytical balance 0.1 mg\npH meter\nThermometer reading to 0.1 °C\nType I glass vials',
    critical:
      'Cold. Everything is cold. Poloxamer 407 dissolves in cold water and is insoluble in hot — the opposite of most polymers. Water at room temperature will not dissolve it properly.\nTime in the refrigerator. 24 h at 4 °C is the standard. Less and the polymer is not fully hydrated; the gelation temperature then drifts for days afterwards and nothing reproduces.\nStirring speed. Slow. Poloxamer foams readily and trapped air takes days to clear from a viscous cold solution.\nThe final concentration. Poloxamer gelation temperature is extremely sensitive to concentration — roughly 1 °C per 0.2 % w/w near 18 %. Weigh accurately and make to weight, not to volume, since the solution is viscous and volumetric measurement is unreliable.\nWhere the drug goes. A drug that is itself a salt adds ions, and ions lower the gelation temperature. Always measure the gelation temperature of the drug-loaded formulation, never only of the placebo.',
    steps: [
      s(
        'Chill everything the day before',
        'Distilled water, the beaker, the stirrer bar and the spatula, all at 4 °C. Write the batch formula out first and enter it in Formulation batches.',
        undefined,
        true,
      ),
      s(
        'Weigh the water by mass, not volume',
        'Take about 70 % of the final mass of chilled water into the chilled beaker. Working by mass throughout avoids the error that creeps in when you try to measure a viscous solution by volume.',
        undefined,
        true,
      ),
      s(
        'Disperse the poloxamer',
        'With the beaker in an ice bath and the stirrer turning slowly, sprinkle the weighed poloxamer 407 onto the surface. Then the poloxamer 188 if your formula has it. Let each wet out before adding more.',
        'Do not increase the stirrer speed to make it go faster. You will whip in air. The powder will look like it is not dissolving — that is normal; it dissolves overnight in the cold, not on the bench.',
        true,
      ),
      s(
        'Add the mucoadhesive polymer',
        'HPMC: disperse in a little hot water first to wet it, cool, then add. Carbomer: sprinkle onto the cold stirred solution and leave to hydrate; it will need neutralising later. Chitosan: dissolve separately in dilute acetic acid, then add slowly.',
        'Each of these behaves differently. HPMC dissolves in cold water but only wets properly in hot; carbomer needs neutralisation to about pH 6 before it thickens; chitosan needs an acid solution and will precipitate above about pH 6.5. Know which one you are using and treat it accordingly.',
        true,
      ),
      s(
        'Refrigerate for 24 h',
        'Cover the beaker and leave it at 4 °C, undisturbed or with very slow stirring if your refrigerator allows.',
        'The next morning the solution should be clear and free of undissolved particles. If it is still cloudy, give it another 24 h. Do not warm it to help it dissolve — warming is exactly wrong for poloxamer.',
        true,
      ),
      s(
        'Add the drug, the preservative and the tonicity agent, still cold',
        'Each dissolved in a small amount of chilled water and added slowly with gentle stirring. Keep the beaker in the ice bath.',
        'If the solution starts to thicken while you work, it is warming towards its gelation temperature. Put it back in the ice bath and wait.',
        true,
      ),
      s(
        'Adjust the pH cold',
        'Check with the calibrated meter — allow the reading to stabilise, which takes longer in a cold viscous solution — and adjust to 5.5–6.5. If you used carbomer, this is where it thickens.',
        'Measure the pH at a stated temperature and say which. pH readings are temperature dependent and a cold measurement differs from a warm one.',
        true,
      ),
      s(
        'Make up to final mass and homogenise',
        'Add chilled water to the final mass. Stir slowly for 15 min.',
      ),
      s(
        'Let the air out',
        'Return to 4 °C for at least 12 h, or centrifuge gently at 2000 rpm for 10 min if you are in a hurry.',
        'The solution must be free of bubbles before any rheology or gelation measurement. Bubbles ruin a flow curve and make a tube-inversion result look like a gel when it is not.',
        true,
      ),
      s(
        'Fill, label and store cold',
        'Into type I glass vials with minimal headspace. Label with formulation code, batch, date and the storage condition. Store at 2–8 °C unless you are deliberately testing room-temperature storage.',
      ),
      s(
        'Check the batch',
        'Clarity, pH, gelation temperature by tube inversion, viscosity at 25 °C, and drug content.',
        'Gelation temperature must be in the window you designed for, usually 30–34 °C. Below 30 °C it may gel in the device or in a warm pocket; above 35 °C it may never gel in the nose, where the surface is about 32–34 °C and a spray cools as it travels. Accept or reject the batch on this, and record the reason.',
        true,
      ),
    ],
    acceptance:
      'Clear, colourless, free of bubbles and undissolved particles at 4 °C.\nFree-flowing liquid at 25 °C.\nGelation temperature 30–34 °C, repeatable within 1 °C across three determinations.\npH within 0.2 units of target.\nDrug content 95–105 % of label claim, relative standard deviation ≤ 3 % across three samples from the batch.\nNo phase separation or sediment after 24 h at 4 °C.',
    calculations:
      'Percentage w/w = mass of component (g) / total mass of formulation (g) × 100. Use w/w throughout for poloxamer systems; the literature does, and mixing w/v and w/w between batches is a common and invisible source of irreproducibility.\n\nA rough working rule from the literature, for planning only: the gelation temperature of poloxamer 407 falls by roughly 5 °C for each 1 % w/w increase in concentration near 18 %. Poloxamer 188 raises it; most mucoadhesive polymers lower it. Use these only to choose your design space, then measure.\n\nThe app will fit the real relationship for you: put concentration against measured gelation temperature into Analysis → Response surface, and you get the equation and the optimum rather than a rule of thumb.',
    safety:
      'Cold burns are possible from prolonged contact with an ice bath; wear gloves.\nCarbomer dust is very fine and irritating to the airways — weigh it in the hood, and be aware it makes floors slippery when wet.\nAcetic acid for chitosan: use in the hood, and neutralise waste before disposal.\nStandard drug handling precautions.',
    troubleshooting:
      'Poloxamer will not dissolve — the water was not cold enough, or you have not waited long enough. Chill to 4 °C and leave 24 h. Resist every instinct to warm it.\n\nThe solution is full of bubbles — stirred too fast. Leave it at 4 °C overnight, or centrifuge gently. Never measure rheology on a bubbly sample.\n\nGelation temperature too low, gels in the vial at room temperature — poloxamer 407 concentration too high, or too much added salt. Reduce poloxamer 407 by 0.5 % w/w, or add poloxamer 188 at 1–2 % w/w, and retest.\n\nGelation temperature too high, will not gel in the nose — raise poloxamer 407, reduce poloxamer 188, or add a small amount of a mucoadhesive polymer, which usually lowers it.\n\nGelation temperature of the drug-loaded batch is several degrees below the placebo — the drug salt is contributing ions. This is normal and important. Design around the drug-loaded value; never quote a placebo gelation temperature as if it were the formulation\u2019s.\n\nGelation temperature changes between the day of preparation and a week later — the polymer was not fully hydrated. Extend the cold hydration to 48 h and re-measure. If it still drifts, suspect microbial growth or evaporation from a poorly sealed vial.\n\nHazy or separated after storage at room temperature — above its cloud point, or the preservative is incompatible. Store cold and check the preservative in a small-scale compatibility test.\n\nCarbomer formula thin and watery — carbomer has not been neutralised. It needs to reach about pH 6 to develop viscosity. Add sodium hydroxide dropwise with stirring and watch it thicken.\n\nChitosan formula precipitates when the pH is adjusted up — chitosan comes out of solution above about pH 6.5. Either accept a lower formulation pH, which the nose may not like, or change to a different mucoadhesive polymer.',
    otherRefs:
      'Alshraim, A. et al. (2024), In situ thermosensitive mucoadhesive nasal gel containing sumatriptan — the closest published system to this project\nNanaware, S., Nayak, A. and Jain, A.P. (2021) on a nasal in situ gel of sumatriptan and naproxen using a 3² factorial design\nGalgatte, U.C., Kumbhar, A.B. and Chaudhari, P.D. (2014), Development of in situ gel for nasal delivery\nPerkušić, M. et al. (2023) on a chitosan-based thermogelling system for nose-to-brain delivery\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery: formulation, characterization and applications',
    notes:
      'The cold method is the only reliable way to make a poloxamer solution. If a paper describes dissolving poloxamer in warm water, it is either a different poloxamer or a mistake.\n\nPrepare the batches for a design of experiments all in the same week, from the same polymer batch, by the same person. Half the variation people attribute to their factors is actually variation between preparation days.',
  },
  {
    id: 'combined-gel',
    name: 'Combined thermosensitive and ion-activated gel, with drug loading',
    stage: 'Formulation',
    summary: 'Both triggers in one formulation: temperature and ions. Harder to make, much better behaved in the nose.',
    duration: 'Two days including the cold hydration',
    objective:
      'To prepare a dual-responsive in situ gel containing both poloxamer 407, which responds to temperature, and gellan gum, which responds to the cations in nasal fluid, together with a mucoadhesive polymer, at the drug loading required for the target dose.',
    scope:
      'Batch size 50–100 mL. Typical starting point: poloxamer 407 at 14–18 % w/w, gellan gum at 0.2–0.4 % w/v, mucoadhesive polymer at 0.2–1.0 %.\n\nThe argument for doing it this way: a purely thermosensitive gel can be washed away before it sets if the spray cools in transit; a purely ion-activated gel may gel only where it meets enough calcium. Together the formulation gels faster and more completely on the mucosa, and the mucoadhesive polymer holds it there against mucociliary clearance. The cost is a harder preparation, because one polymer wants heat and the other wants cold.',
    materials:
      'Poloxamer 407, and poloxamer 188 if used\nLow-acyl gellan gum\nMucoadhesive polymer (HPMC K4M, carbomer or chitosan)\nDrug substance\nMannitol for tonicity — not sodium chloride, which would gel the gellan\nBenzalkonium chloride or an alternative preservative\nDistilled water, part chilled to 4 °C\nSimulated nasal fluid for the check',
    equipment:
      'As for both the gellan and the poloxamer procedures: hot plate stirrer with thermometer, ice bath, refrigerator, balance, pH meter, viscometer',
    critical:
      'The order of operations. The gellan must be hydrated hot and cooled before the poloxamer can be added cold. Doing it the other way round destroys the poloxamer solution.\nTemperature when the two are combined. Below 25 °C, so the gellan does not re-order around the poloxamer micelles unevenly.\nNo divalent cations anywhere in the formula.\nFinal concentration by mass. Make the whole thing to final mass, and calculate every percentage on that mass.\nThe gelation temperature of the combined system is not the sum of its parts. Gellan lowers the poloxamer gelation temperature. Measure it on the real formulation.',
    steps: [
      s(
        'Prepare the gellan phase hot',
        'Follow the gellan procedure through hydration at 90 °C for 30–45 min, using about 40 % of the final mass of water and all of the gellan.',
        'Must be clear and fibre-free before you go on.',
        true,
      ),
      s(
        'Cool the gellan phase fully',
        'To room temperature, then to 4 °C, with gentle stirring. Allow at least 2 h; overnight is better.',
        'If this phase is still warm when the poloxamer goes in, the poloxamer will not dissolve. Check the temperature with a thermometer, not by touching the beaker.',
        true,
      ),
      s(
        'Prepare the poloxamer phase cold',
        'In a separate chilled beaker, disperse poloxamer 407 and poloxamer 188 in about 40 % of the final mass of water at 4 °C, as in the poloxamer procedure, and refrigerate 24 h.',
        'Clear, bubble-free and fully dissolved before combining.',
        true,
      ),
      s(
        'Combine the two phases cold',
        'Add the cold gellan phase slowly into the cold poloxamer phase with gentle stirring, both at 4 °C, in an ice bath.',
        'Watch as you pour. Stringiness, cloudiness or lumps mean one phase is warmer than the other, or the gellan has picked up a cation. Stop and investigate rather than carrying on with a bad batch.',
        true,
      ),
      s(
        'Add the mucoadhesive polymer',
        'As a separately prepared, fully hydrated, cold dispersion. Add slowly with stirring.',
        undefined,
        true,
      ),
      s(
        'Add the drug, mannitol and preservative',
        'Each dissolved in a small volume of cold water, added slowly to the stirred bulk, still in the ice bath.',
        'The solution must stay clear. Record the appearance before and after.',
        true,
      ),
      s(
        'Adjust the pH and make to final mass',
        'To 5.5–6.5. Add cold water to the final mass and stir slowly for 15 min.',
        'Record the pH and the temperature it was measured at.',
        true,
      ),
      s(
        'Equilibrate at 4 °C for 24 h',
        'Covered, undisturbed, to let the network settle and the air escape.',
        'Do not measure anything before this is done.',
        true,
      ),
      s(
        'Characterise the batch before releasing it',
        'Appearance, pH, viscosity at 25 °C, gelation temperature by tube inversion, gelation time and in situ gelling capacity with simulated nasal fluid at 34 °C, drug content, and sprayability through the actual device.',
        'All of these must pass before the batch goes into a study. Record each in the Formulation batches entry so the batch has a complete record attached to it.',
        true,
      ),
      s(
        'Keep a retained sample',
        '5 mL at 2–8 °C and 5 mL at 25 °C, labelled with the batch number, kept until the work using that batch is written up.',
      ),
    ],
    acceptance:
      'Clear to slightly opalescent, no fibres, no lumps, no bubbles.\nFree-flowing and sprayable at 25 °C through the intended device.\nGelation temperature 30–34 °C on the drug-loaded formulation.\nForms a gel within 30 s of contact with simulated nasal fluid at 34 °C and does not redissolve on dilution with a further 1 mL of fluid.\npH 5.5–6.5.\nDrug content 95–105 % of label claim.\nOsmolality 280–320 mOsm/kg.',
    calculations:
      'Every percentage on the final mass of the batch. Write the formula as a table with a column for % w/w and a column for grams per batch, and have someone else check it.\n\nDose delivered = drug concentration (mg/g) × mass delivered per actuation (g). Weigh ten actuations into a tared vial and divide — do not assume the device delivers its nominal volume with a viscous liquid, because it usually does not.\n\nTotal solids = sum of all non-volatile components as % w/w. Useful when comparing batches, and it is the number that correlates with sprayability.',
    safety:
      'Hot work and cold work in the same procedure — the hazards of both. Do not move a 90 °C beaker near an ice bath.\nAs before for polymer dusts, benzalkonium chloride and the active drug.',
    troubleshooting:
      'The combined solution is far thicker than either phase alone — expected to some degree, but if it is unsprayable, reduce the gellan first, in 0.05 % steps, since gellan contributes most to the low-shear viscosity.\n\nIt gels as soon as the two phases meet — one phase was warm, or there is a cation present. Check both temperatures and the water quality.\n\nThe gelation temperature of the combination is much lower than the poloxamer alone — this is the normal interaction, not a mistake. Compensate with poloxamer 188 and re-measure.\n\nSprays as a jet rather than a plume — too viscous, or the actuator is wrong for the viscosity. Measure the viscosity, then either reduce the polymer or change to an actuator rated for the range. Report the device you used; the literature on nasal sprays is clear that the device is part of the formulation.\n\nDrug content low and variable across the batch — incomplete mixing, which is easy in a viscous cold solution. Stir longer at the end, and take content samples from the top, middle and bottom of the batch to prove homogeneity.\n\nGood batch one week, poor batch the next, same formula — look first at the gellan hydration temperature, second at the cold hydration time, third at the polymer batch numbers. Keep a batch record for every preparation so this question can be answered rather than guessed at.',
    otherRefs:
      'He, J. et al. (2026), Stimuli-responsive nasal in situ gel drug delivery systems — the current overview of dual-responsive systems\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery\nMikhel, I.B. et al. (2024) on an intranasal in situ system, for a worked development example\nBakhrushina, E.O. et al. (2024) on developing an intranasal ion-triggered system using Quality by Design\nÖzkan, B. et al. (2023) on an ion-activated in situ gel, for the characterisation set',
    notes:
      'This is the formulation your design of experiments should optimise. Fix the mucoadhesive polymer and the preservative, and vary poloxamer 407, gellan gum and the mucoadhesive concentration as the three factors, with gelation temperature, viscosity, mucoadhesive force and drug release as the responses. Use Experimental design → Box-Behnken in the app to generate the run table.\n\nMake all the design batches in one block if you can. If you cannot, add the preparation day as a blocking factor and say so in the analysis.',
  },
  {
    id: 'snf',
    name: 'Simulated nasal fluid: preparation and use',
    stage: 'Formulation',
    summary: 'The fluid that triggers your gel. Make it right or every gelation result is meaningless.',
    duration: 'One hour, but make it the day you use it',
    objective:
      'To prepare a simulated nasal fluid of defined composition and pH, used to trigger gelation, as the release medium, and as the donor medium in permeation work.',
    scope:
      'Applies to every experiment where the formulation meets nasal fluid: gelation temperature and time, in situ gelling capacity, viscosity after gelation, drug release and ex vivo permeation.\n\nThis is the single most under-reported method in the in situ gel literature, and it is the one that decides your results. An ion-activated gellan gel gels because of the cations in this fluid. Change the calcium concentration and the gel strength changes with it. Write down exactly what you used.',
    materials:
      'Sodium chloride, analytical grade\nPotassium chloride, analytical grade\nCalcium chloride dihydrate, analytical grade\nWater, freshly distilled or 18.2 MΩ\nOptional, for a more physiological fluid: mucin (porcine gastric, type II), bovine serum albumin, lysozyme, and a phosphate buffer component\nDilute hydrochloric acid and sodium hydroxide for pH adjustment\nSodium azide 0.02 % or another preservative if the fluid is to be kept more than a day',
    equipment:
      'Analytical balance 0.1 mg\nVolumetric flasks, class A\npH meter calibrated that day with at least two buffers that bracket pH 6.4\nMagnetic stirrer\n0.45 µm filtration setup\nAmber bottles for storage',
    critical:
      'Calcium is the trigger. Weigh calcium chloride dihydrate accurately and remember it is deliquescent — a bottle left open absorbs water and the real calcium content drops. Keep it closed and in a desiccator.\nOrder of addition. Add calcium last, into a large volume, with stirring. Adding it to a concentrated phosphate solution makes calcium phosphate precipitate immediately.\npH. Nasal surface pH in healthy adults sits around 5.5 to 6.5. Choose one value, justify it with a reference, and keep it.\nFreshness. Make it the day you use it unless preserved. Mucin-containing fluid grows microorganisms quickly.',
    steps: [
      s(
        'Decide which fluid you are making and write it in the record',
        'Simple ionic fluid: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate. This is the one almost all in situ gel papers use. Physiologically relevant fluid: the same ions plus mucin, albumin and lysozyme, which behaves much more like real mucus but is harder to make and to filter.',
        'Use the simple fluid for routine gelation and release work. Use the fuller fluid at least once, for the key release or permeation experiment, and compare — a difference between the two is a genuine, publishable finding and shows you thought about it.',
        true,
      ),
      s(
        'Weigh the salts',
        'For 1 L: 7.45 g sodium chloride, 1.29 g potassium chloride, 0.32 g calcium chloride dihydrate. Record the exact masses.',
        'Check the hydration state on the bottle. Calcium chloride comes anhydrous, dihydrate and hexahydrate; using the wrong one changes the calcium concentration by up to a factor of two.',
        true,
      ),
      s(
        'Dissolve in order',
        'Into about 800 mL of water, add sodium chloride and potassium chloride and stir until clear. Then add the calcium chloride slowly, in portions, with the stirrer running.',
        'The solution must stay completely clear. Any cloudiness means precipitation — start again, adding the calcium more slowly into a larger volume.',
        true,
      ),
      s(
        'Adjust the pH',
        'Measure with the calibrated meter. Adjust to your chosen value, commonly 6.4, with dilute hydrochloric acid or sodium hydroxide added dropwise with stirring. Record how much you added.',
        'Let the reading settle for a full minute before adjusting again. Chasing a drifting reading is how you overshoot.',
        true,
      ),
      s(
        'Make to volume, filter and label',
        'Make up to 1 L. Filter through 0.45 µm if the fluid will be used in release or permeation studies. Label with the composition, pH, date made and your initials.',
        'Do not use an unlabelled bottle of clear liquid for a gelation experiment. It is the commonest avoidable mistake in this field.',
      ),
      s(
        'If you are making the fuller fluid, add the proteins now',
        'Typical additions: mucin 2 mg/mL, bovine serum albumin 0.76 mg/mL, lysozyme 0.26 mg/mL. Disperse the mucin by sprinkling it on the surface of the stirred fluid and leaving it to hydrate for at least 2 h — do not dump it in, it will clump into lumps that never disperse.',
        'Protein-containing fluid cannot be filtered through 0.45 µm without losing the protein. Make it fresh, use it the same day, and keep it refrigerated between uses.',
      ),
      s(
        'Equilibrate before use',
        'Bring the fluid to the temperature of the experiment — 34 °C for the nasal cavity — before adding it to the formulation.',
        'Cold fluid added to a thermosensitive gel will cool it below its gelation temperature and the gel will not form. This single mistake explains a great many "the formulation did not gel" results.',
        true,
      ),
      s(
        'Record a certificate for each batch',
        'Composition, exact masses, measured pH, volume, date, operator. Keep it in Methods & protocols and reference the batch in every experiment that uses it.',
      ),
    ],
    acceptance:
      'Clear, colourless solution, no precipitate after standing 1 h.\npH within 0.1 units of the target.\nNo visible growth or cloudiness on the day of use.\nFor protein-containing fluid: uniformly dispersed, no visible mucin lumps.',
    calculations:
      'Ion concentrations from the masses, for the thesis table:\nSodium chloride 7.45 g/L → Na⁺ ≈ 127 mmol/L, Cl⁻ from this source ≈ 127 mmol/L\nPotassium chloride 1.29 g/L → K⁺ ≈ 17 mmol/L\nCalcium chloride dihydrate 0.32 g/L (molar mass 147.0) → Ca²⁺ ≈ 2.2 mmol/L\n\nOsmolality (mOsm/kg) ≈ sum of the ion concentrations in mmol/L, which comes to roughly 290 mOsm/kg — close to isotonic, as it should be. Use the Calculators → Tonicity tool in the app to check your own figures.',
    safety:
      'Calcium chloride releases heat when it dissolves — add it slowly and do not hold the flask.\nSodium azide, if used as preservative, is highly toxic and forms explosive metal azides in drains. Do not pour it down the sink; dispose of it as hazardous waste. Consider leaving it out and making the fluid fresh instead.\nMucin is a fine protein powder; weigh it in the hood and avoid breathing the dust.',
    troubleshooting:
      'Cloudy on adding calcium — you added it too fast, or into too small a volume, or the fluid already contains phosphate. Add it last, slowly, into at least 80 % of the final volume.\n\npH drifts up overnight — carbon dioxide loss, or the bottle is not sealed. Make it fresh and check the pH immediately before use, every time.\n\nMucin will not disperse and sits in lumps — it was added too fast. Sprinkle it on the surface of a stirred fluid, leave 2 h at room temperature, then refrigerate overnight. Never heat it to help it dissolve; mucin denatures.\n\nThe gel forms beautifully in one batch of fluid and poorly in the next — the calcium chloride has absorbed moisture, so you are weighing water. Dry the reagent, or use a fresh bottle, and repeat the gelation test on both batches to show the difference.\n\nFluid goes cloudy after a day in the refrigerator — bacterial growth, or calcium carbonate from absorbed carbon dioxide. Make it fresh.',
    otherRefs:
      'Zhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the key reference for the fuller composition\nJug, M. et al. (2017) on in vitro dissolution and release methods for mucosal delivery systems\nHernandez, A.K. et al. (2025) on intranasal pH in healthy adults',
    notes:
      'Make a large batch of the simple fluid and use it for everything routine, so your results are comparable across months of work.\n\nState the exact composition in the thesis methods. "Simulated nasal fluid" with no composition given is not a method, and a reviewer will ask.',
  },
];

export const EVALUATION: ProcedureTemplate[] = [
  {
    id: 'release',
    name: 'In vitro drug release through a dialysis membrane or Franz cell',
    stage: 'Evaluation',
    summary: 'How fast the drug comes out of the gel. The core release chapter of the thesis.',
    duration: 'A full day per run, plus the assay',
    objective:
      'To measure the rate and extent of drug release from the in situ gel under conditions that approximate the nasal cavity, and to identify the release mechanism by fitting kinetic models.',
    scope:
      'All formulations, in triplicate, over 6–8 h, against a drug solution control.\n\nUnderstand what this test is and is not. It is a quality-control and comparison test: it ranks formulations and shows the effect of your factors. It is not a prediction of what happens in a nose, where there is barely any fluid, the residence time is short and the surface area is small. Say so in the thesis, and do not over-claim.',
    materials:
      'Formulation samples\nDialysis membrane, molecular weight cut-off 12 000–14 000, soaked overnight in the release medium\nSimulated nasal fluid or phosphate buffer pH 6.4, as the receptor medium\nDrug solution at the same concentration, as the control\nValidated assay medium',
    equipment:
      'Franz diffusion cells with a water jacket, receptor volume 5–12 mL, diffusion area 0.6–1.8 cm², with magnetic stirrers\nOR dialysis bags in a shaking water bath, if Franz cells are not available\nCirculating water bath at 34 ± 0.5 °C\nMicropipettes\nUV spectrophotometer with the validated method\nTimer',
    critical:
      'Sink conditions. The receptor must never exceed about 10 % of the drug\u2019s saturation solubility, or release slows for the wrong reason. Calculate this before you start, not after.\nNo air bubble under the membrane. A bubble reduces the effective area and the result is low and irreproducible. Check by tilting the cell and looking from the side.\nTemperature at 34 °C, not 37 °C. The nasal surface is cooler than core body temperature, and this is one of the things a careful examiner notices.\nReplace what you remove. Each sample taken must be replaced with the same volume of fresh pre-warmed medium, and the dilution corrected for in the calculation.\nMembrane pre-soaking. A dry membrane is a different barrier from a hydrated one. Soak overnight.',
    steps: [
      s(
        'Check sink conditions on paper before you start',
        'Receptor volume × 10 % of saturation solubility must exceed the total drug in the donor. If it does not, use a larger receptor, a more soluble medium, or a smaller dose, and say which.',
        'Write the calculation into the method. "Sink conditions were maintained" without the arithmetic is not evidence.',
        true,
      ),
      s(
        'Prepare the membranes',
        'Cut discs slightly larger than the cell orifice. Soak overnight in release medium at room temperature. Handle wet, with forceps, never with fingers.',
        undefined,
        true,
      ),
      s(
        'Assemble the cells',
        'Fill the receptor with pre-warmed medium, place the stirrer bar, mount the membrane, clamp the donor on top, and check from the side for bubbles.',
        'Tilt and tap until no bubble is visible under the membrane. Repeat the check after 10 min; bubbles appear as the medium warms.',
        true,
      ),
      s(
        'Equilibrate',
        'Circulate water at 34 °C for 30 min with the stirrers running at a fixed speed, typically 400–600 rpm.',
        'The same stirring speed for every cell and every run. Stirring affects the diffusion layer and therefore the result.',
        true,
      ),
      s(
        'Apply the dose',
        '0.5–1.0 mL of formulation into the donor, accurately weighed. If you want the gelled state, add 100 µL of simulated nasal fluid and allow 2 min to gel before starting.',
        'Record whether the donor was gelled or not. These two experiments give different answers and both are worth doing — gelled is the physiologically relevant one.',
        true,
      ),
      s(
        'Sample on a fixed schedule',
        'Withdraw 0.5 mL at 5, 10, 15, 30, 45 min and 1, 2, 3, 4, 6 and 8 h, replacing each with 0.5 mL of fresh pre-warmed medium immediately.',
        'Pipette from the same place each time, mid-depth in the receptor, away from the stirrer. Note the actual clock time of every sample, not just the nominal one — you will need it if a point is late.',
        true,
      ),
      s(
        'Assay the samples',
        'Dilute into the validated range and read. If the solution stability work showed drug is stable for 8 h, you may read them all at the end; otherwise read as you go.',
        undefined,
        true,
      ),
      s(
        'Run the controls',
        'Drug solution at the same concentration through the same membrane, and a placebo formulation.',
        'The solution control tells you how much of the release profile is the membrane rather than the gel. If the solution itself takes 2 h to cross, your "sustained release" is mostly the dialysis membrane, which is a result you must report honestly.',
        true,
      ),
      s(
        'Correct for sampling and build the profile',
        'Apply the replacement correction to every point. Plot cumulative percentage released against time, with error bars from three cells.',
        'Use Calculators → Release correction in the app, which applies the correction properly. Doing it by hand is where most people make an arithmetic error that quietly inflates the late points.',
        true,
      ),
      s(
        'Fit the kinetic models',
        'Zero order, first order, Higuchi, Korsmeyer-Peppas and Hixson-Crowell. Fit Korsmeyer-Peppas only to the first 60 % released, as the model requires.',
        'Analysis → Release kinetics in the app fits all five and ranks them by R² and AIC, and reports the release exponent n. For a cylindrical gel: n ≈ 0.45 Fickian diffusion, 0.45 < n < 0.89 anomalous transport, n ≈ 0.89 case-II (erosion controlled). Interpret n, do not just quote it.',
        true,
      ),
      s(
        'Compare formulations with f1 and f2',
        'Against your chosen reference formulation or the marketed product, using Calculators → f1 and f2.',
        'f2 above 50 means the profiles are similar. Note the rules: at least 12 units for a regulatory comparison, no more than one point above 85 % released, and coefficient of variation below 20 % early and 10 % later. If your data do not meet them, say so rather than quoting f2 regardless.',
      ),
    ],
    acceptance:
      'Three cells with a relative standard deviation not more than 10 % at each time point after the first 15 min.\nCumulative release reaching at least 80 % by 8 h for an immediate-acting nasal formulation, or whatever your target profile requires — decide the target first, in the Quality by Design section.\nMass balance: drug released plus drug remaining in the donor plus drug in the membrane within 95–105 % of the dose applied.\nThe solution control releases substantially faster than the formulation, confirming the gel and not the membrane controls the rate.',
    calculations:
      'Cumulative amount released, corrected for sampling:\nMₙ = Cₙ·V + Σ(Cᵢ·Vₛ) over all previous samples\nwhere Cₙ is the concentration at time n, V the receptor volume and Vₛ the sample volume.\n\nPercentage released = Mₙ / dose applied × 100\n\nFlux (µg/cm²/h) = slope of the steady-state portion of cumulative amount per unit area against time.\n\nKorsmeyer-Peppas: Mt/M∞ = k·tⁿ, fitted to points up to 60 % release only.\n\nf2 = 50 × log{[1 + (1/n)Σ(Rt − Tt)²]^(−0.5) × 100}\n\nEvery one of these is in the app: Calculators → Release correction and Flux, Analysis → Release kinetics, Calculators → f1 and f2.',
    safety:
      'The circulating bath holds hot water under pressure in the jackets; check the tubing before switching on.\nFranz cells are ground glass and break easily. Clamp them properly and do not over-tighten.\nDrug solutions to pharmaceutical waste.',
    troubleshooting:
      'Release plateaus well below 100 % — sink conditions were not maintained, the drug is binding to the membrane, or it is trapped in the gel. Test each: run with a larger receptor volume; soak a loaded membrane and assay it; and assay the donor residue at the end for the mass balance.\n\nVery high scatter between cells — bubbles under the membrane, inconsistent stirring, or the donor was not evenly applied. Check all three; bubbles are the usual cause.\n\nRelease is complete within 30 min and all formulations look the same — the test is not discriminating. The membrane is the only barrier and the gel is not controlling anything. Either the gel is too weak, or the method is wrong for the formulation. Consider a Franz cell with no membrane at all, with the gel applied directly to a mesh support, which tests the gel itself.\n\nThe first point is already high — the donor leaked around the membrane, or formulation got through a tear. Re-assemble with a fresh membrane and check the clamp.\n\nMass balance well below 95 % — drug adsorbed to the cell or the membrane, or degraded. Rinse the cell at the end and assay the rinsings; run a membrane-binding control.\n\nResults differ between gelled and ungelled donors by a factor of two — expected, and a good result. Report both and use the gelled one as the primary.\n\nThe profile is not smooth and jumps at one time point — a sampling or dilution error at that point. Keep the raw sheet; a single outlier can be identified with Grubbs\u2019 test in Analysis → Statistics bench, but only exclude it if you can say what went wrong.',
    otherRefs:
      'Jug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — the method-choice reference\nZhao, S., Le, T.S. et al. (2025) on a physiologically relevant simulated nasal fluid for dissolution\nDayal, P. et al. (2005) for in vitro release within a Box-Behnken design\nGalgatte, U.C. et al. (2014) for a worked nasal in situ gel release study',
    notes:
      'Run all the formulations of a design in one session if the cells allow, so the day is not a hidden variable. If you need two sessions, split the formulations so that each session contains a mix, and include the same control in both.\n\nDecide before the run which model you expect and why. Fitting five models and reporting whichever gives the highest R² is curve-fitting, not science; fitting them and interpreting the release exponent against a mechanism is science.',
  },
  {
    id: 'permeation',
    name: 'Ex vivo permeation across excised nasal mucosa',
    stage: 'Evaluation',
    summary: 'The closest you get to the nose on a bench. Thickness and tissue quality decide everything.',
    duration: 'A long day: tissue in the morning, sampling until evening',
    objective:
      'To measure the rate at which drug crosses excised nasal mucosa from the formulation, and to compare it with a plain drug solution, so that any effect of the formulation on permeation can be quantified.',
    scope:
      'The lead formulations only — this is expensive in tissue and time. Six replicates each, against a drug solution control.\n\nThe honest framing for the thesis: this measures permeation across a piece of dead tissue with no blood flow, no mucociliary clearance and no enzymatic turnover. It is the best available bench model and it is genuinely informative about the barrier, but it over-estimates what reaches the circulation. Say so.',
    materials:
      'Excised nasal mucosa, sheep or porcine, from a licensed abattoir, in cold Krebs-Ringer or phosphate-buffered saline on ice, used within 2–3 h\nKrebs-Ringer bicarbonate buffer or phosphate buffer pH 7.4 for the receptor\nSimulated nasal fluid for the donor side\nFormulation and drug solution controls\nA membrane-integrity marker, for example sodium fluorescein',
    equipment:
      'Franz diffusion cells, water jacketed, with a known diffusion area\nCirculating bath at 34 °C\nDigital micrometer or calipers for tissue thickness, or a histological measurement\nSurgical instruments, glass plate, filter paper\nUV spectrophotometer or HPLC\nOptional: Ussing chamber, if available, which keeps the tissue viable far better',
    critical:
      'Thickness. This is the single biggest source of variability in ex vivo nasal permeation, and three papers in your library are specifically about it. Measure the thickness of every piece and either select pieces within a narrow band or correct the flux for thickness. Do not ignore it.\nTissue viability. Dead tissue leaks. Use it within 2–3 h, keep it cold and wet until mounting, and run an integrity check on every piece.\nOrientation. Mucosal surface towards the donor. Mounting a piece upside down gives a nonsense result that is hard to spot.\nThe underlying tissue. Remove connective tissue and cartilage carefully; leaving it on adds an unstirred layer of unknown thickness. Removing it too aggressively tears the epithelium. This takes practice — do a practice session before the real one.\nEthics and paperwork, obtained before any tissue is collected.',
    steps: [
      s(
        'Arrange the tissue and the approvals first',
        'Institutional clearance for abattoir tissue, the abattoir contact, a cold box, and the laboratory booked for the whole day.',
        'Do not collect tissue without the paperwork in place. The thesis will need it.',
        true,
      ),
      s(
        'Collect and transport',
        'Take the septal or turbinate mucosa within minutes of slaughter. Rinse gently in cold buffer to remove blood. Transport in cold oxygenated Krebs-Ringer on ice.',
        'Record the time of slaughter and the time of mounting for every experiment. Report the interval in the thesis.',
        true,
      ),
      s(
        'Dissect carefully',
        'On a cold glass plate, separate the mucosa from the underlying bone and cartilage with blunt dissection. Keep it flooded with buffer throughout. Cut pieces to fit the cells.',
        'Reject any piece with visible tears, bleeding or discoloured areas. It is better to lose a piece than to include a leaking one.',
        true,
      ),
      s(
        'Measure the thickness of every piece',
        'With a digital micrometer, gently, at three points, without compressing the tissue. Record the mean for each piece and keep it with that cell\u2019s data.',
        'Either select pieces within a narrow range, for example 0.6–1.0 mm, or keep all pieces and correct the flux afterwards. Decide which before you start and say which in the methods.',
        true,
      ),
      s(
        'Mount, and check integrity before dosing',
        'Mucosal side up, clamped without stretching, no bubbles below. Then run the integrity check: add the marker to the donor and assay the receptor after 30 min, or measure transepithelial electrical resistance if you have the equipment.',
        'Reject any cell whose marker crosses faster than your agreed threshold. Do this before the drug goes on, so a leaking cell is not wasted on a real sample.',
        true,
      ),
      s(
        'Equilibrate',
        'Receptor filled with pre-warmed buffer, stirring at a fixed speed, 34 °C, for 30 min.',
        undefined,
        true,
      ),
      s(
        'Dose',
        '0.5 mL of formulation into the donor, weighed. For the gelled state, add 100 µL of simulated nasal fluid and wait 2 min. Keep the donor covered to stop evaporation.',
        'An uncovered donor on a warm cell dries out within an hour and the concentration driving the permeation rises — a slow, invisible error. Cover it.',
        true,
      ),
      s(
        'Sample',
        '0.5 mL at 15, 30, 60, 90, 120, 180, 240, 300 and 360 min, replacing each with pre-warmed buffer.',
        undefined,
        true,
      ),
      s(
        'Assay and plot',
        'Cumulative amount permeated per unit area against time. The steady-state portion gives the flux.',
        'Expect a lag phase, then a straight line. If there is no straight portion, the tissue is failing or the donor is depleting.',
        true,
      ),
      s(
        'Account for the drug at the end',
        'Assay the donor residue, rinse and assay the tissue surface, and extract the tissue itself to measure what is retained inside it.',
        'Tissue retention is a result in its own right for a mucoadhesive formulation — drug held in the mucosa is drug not yet cleared. Several of the papers in your library report it alongside permeation; do the same.',
        true,
      ),
      s(
        'Histology on a sample of the tissue',
        'Fix a piece from a dosed cell and an undosed control in 10 % neutral buffered formalin and send for haematoxylin and eosin sections.',
        'This supports the safety argument and costs almost nothing extra once the tissue is in hand. See the ciliotoxicity procedure.',
      ),
    ],
    acceptance:
      'Every cell passes the integrity check before dosing.\nTissue thickness recorded for every cell; within the selected band, or corrected for.\nA clear steady-state portion of at least four points, R² ≥ 0.98 on the straight line.\nSix replicates with a relative standard deviation not more than 25 % on flux — ex vivo permeation is variable and this is realistic.\nMass balance (permeated + donor residue + tissue retained + surface rinse) within 85–115 % of the dose, which is as good as this experiment gets.',
    calculations:
      'Steady-state flux Jss (µg/cm²/h) = slope of cumulative amount per unit area against time.\n\nPermeability coefficient Kp (cm/h) = Jss / C₀, where C₀ is the donor concentration.\n\nLag time (h) = the x-intercept of the extrapolated steady-state line.\n\nEnhancement ratio = Jss of the formulation / Jss of the plain drug solution. This is the number the chapter turns on.\n\nThickness correction, where used: normalise flux to a reference thickness, since for simple diffusion Jss is inversely proportional to path length. Report both the raw and the corrected flux and say what you did. The papers by Lobo and by Zhao in your library describe how to do this properly.\n\nCalculators → Diffusion cell in the app does the flux, Kp and lag time from a pasted table.',
    safety:
      'Animal tissue: biological hazard. Gloves, coat, dedicated instruments, disposal as clinical waste, bench disinfected afterwards.\nFormalin is a sensitiser and a suspected carcinogen. Use it only in the fume hood, in a closed container, and follow the local disposal route.\nSharp dissection instruments — cut away from yourself, and dispose of blades in a sharps bin.',
    troubleshooting:
      'Enormous scatter in flux — thickness variation first, then tissue quality. Measure thickness, select or correct, and report the range.\n\nNo drug detected in the receptor at all — the tissue is intact and the drug simply does not cross well, or the assay is not sensitive enough at these low concentrations. Check the LOQ against what you expect to measure. This is where a UV method often fails and HPLC becomes necessary.\n\nDrug appears immediately with no lag — the tissue is torn or was mounted upside down. Re-run with a fresh piece; the integrity check should have caught it.\n\nFlux falls off after 3–4 h — the tissue is dying, or the donor is depleting. Shorten the experiment to 4 h and say why, or use an Ussing chamber with oxygenated buffer to keep the tissue alive longer.\n\nMass balance far below 85 % — drug bound to the cell, the tissue or the clamp. Rinse everything and assay the rinsings; add a tissue extraction step.\n\nThe formulation gives lower flux than the solution — entirely possible and not a failure. A gel slows release, so flux may fall while residence time rises. The relevant comparison is the amount permeated over the realistic nasal residence time, not the flux alone. Make that argument explicitly.\n\nTissue arrives later than planned and is already several hours old — do the integrity check and, if it fails, do not use it. A day lost is better than a chapter built on leaking tissue.',
    otherRefs:
      'Lobo, S. et al. (2025), Improving ex vivo nasal mucosa experimental design: correcting mucosal thickness interference — the key method paper for thickness\nZhao, S., Zhao, Y. et al. (2025), Evaluation of drug permeability across ex vivo nasal mucosa: a simulation-based approach to minimise thickness-related variability\nBartos, C. et al. (2021), Comparison of modern in vitro permeability methods for nasal dosage forms\nSong, J. et al. (2025) on recent advances in studying in vitro drug permeation across mucosal membranes\nMardikasari, S.A. et al. (2024) for a worked ex vivo permeation and retention study on a nasal in situ gel\n\nNote: two entries in your library, Lobo (2025a) and the Zhao (2025) entry on the same subject, appear to share a DOI. Check which is which before citing.',
    notes:
      'Do a full practice run with tissue before the real experiment: dissection, mounting and the integrity check, with no drug. The first time is always slow and clumsy, and tissue is too valuable to learn on.\n\nThe thickness problem is the thing your examiners will probe, because three of your own references are about it. Have the answer ready: say how you measured it, what range you accepted, and whether you corrected.',
  },
  {
    id: 'ciliotoxicity',
    name: 'Nasal mucosal safety: ciliary beat, histology and cell viability',
    stage: 'Evaluation',
    summary: 'Proof the formulation does not damage the nose. Without it, the rest does not matter.',
    duration: 'A day for the ciliary work, a week for histology to come back',
    objective:
      'To show that the formulation, at the concentration and exposure the nose would see, does not stop ciliary beating, damage the epithelium, or kill nasal epithelial cells.',
    scope:
      'The final formulation and the placebo, against a negative control (saline or buffer) and a positive control (benzalkonium chloride 0.1 %, or isopropanol).\n\nThis is the chapter that justifies everything else. A gel that releases beautifully and flattens the cilia is not a nasal formulation. Three of the papers in your library are specifically about this, which tells you how seriously the field takes it.',
    materials:
      'Excised nasal mucosa with intact ciliated epithelium, or an in vitro model such as RPMI 2650 cells or a reconstituted nasal epithelium if available\nLocke-Ringer or Krebs solution, oxygenated\nFormulation, placebo, saline, and the positive control\n10 % neutral buffered formalin\nMTT or a comparable viability reagent, if doing cell work',
    equipment:
      'Light microscope with a high-speed camera, or a stroboscopic light source, for ciliary beat frequency\nTemperature-controlled microscope stage at 34 °C\nDissecting microscope and fine instruments\nHistology service for sectioning and staining\nPlate reader, for viability work\nIncubator at 37 °C with 5 % carbon dioxide, for cell work',
    critical:
      'The exposure must be realistic. Measure what the nose would actually see: the undiluted formulation for the contact time it would have, not a tenfold dilution for five minutes. If you dilute, justify it.\nTemperature. Ciliary beat frequency is strongly temperature dependent — roughly doubling over 10 °C. Hold 34 °C and state it. Measuring at room temperature and comparing with a literature value measured at 37 °C is a meaningless comparison.\nControls on the same tissue, the same day. Between-animal variation in beat frequency is large.\nBaseline before exposure. Measure each piece before you add anything, and report the change from its own baseline rather than against a pooled control.\nRecovery. After exposure, wash and measure again at 30 and 60 min. A temporary slowing that recovers is a very different finding from permanent arrest.',
    steps: [
      s(
        'Prepare tissue with visibly beating cilia',
        'Fresh mucosa, within 1–2 h of slaughter. Cut small pieces, place epithelium-up in a shallow dish of oxygenated Locke-Ringer at 34 °C.',
        'Look down the microscope first. If nothing is beating, the tissue is no good and nothing after this point is worth doing. Beating should be visible at the cut edges as a shimmer.',
        true,
      ),
      s(
        'Record the baseline beat frequency',
        'Film at least 200 frames per second for a few seconds at three separate fields per piece. Count beats per second, by frame counting or by the frequency analysis in your software.',
        'Record the baseline for every piece individually. Normal values are typically 8–15 Hz at 34 °C, but use your own untreated controls as the reference, not a literature number.',
        true,
      ),
      s(
        'Expose',
        'Apply the formulation to cover the tissue, for a contact time that reflects nasal residence — 15, 30 and 60 min are reasonable choices. Run the placebo, saline and the positive control on tissue from the same animal, in parallel.',
        'Keep everything at 34 °C throughout, including the formulation before application.',
        true,
      ),
      s(
        'Measure during and after exposure',
        'Beat frequency at 5, 15, 30 and 60 min of exposure, at the same fields.',
        'Compare each piece with its own baseline. Report as percentage of baseline.',
        true,
      ),
      s(
        'Wash and test recovery',
        'Remove the formulation, rinse gently three times with warm Locke-Ringer, and measure at 15, 30 and 60 min after washing.',
        'Recovery to above 80 % of baseline within an hour is a reassuring result. No recovery after an hour is a serious finding and must be reported, not buried.',
        true,
      ),
      s(
        'Fix tissue for histology',
        'Pieces from each group into 10 % neutral buffered formalin, labelled. Send for paraffin embedding, sectioning and haematoxylin and eosin staining.',
        'Ask the histologist to report blind, without knowing which group is which. It makes the conclusion far more credible.',
        true,
      ),
      s(
        'Score the sections',
        'Against the untreated control, look for: loss of cilia, epithelial thinning or detachment, cell vacuolation, inflammatory infiltrate, goblet cell changes, submucosal oedema. Score each on a defined scale, for example 0 = normal, 1 = mild, 2 = moderate, 3 = severe.',
        'Have a pathologist or an experienced supervisor confirm the scoring. Photograph representative fields at the same magnification with a scale bar.',
        true,
      ),
      s(
        'Cell viability, if you have cell culture',
        'RPMI 2650 or a reconstituted nasal epithelium. Expose to the formulation diluted in culture medium for 24 h, then MTT. Express viability as a percentage of untreated controls.',
        'Above 80 % viability is the usual threshold for "non-cytotoxic". Include the positive control so the assay is shown to work.',
      ),
      s(
        'Repeated exposure, if the product is for repeated use',
        'If the formulation would be used more than once a day over several days, run a repeated-exposure design rather than a single one.',
        'Tratnjek and colleagues in your library describe exactly this: repeated chronic exposure testing for nasal formulations. A single 30-minute exposure does not support a claim of safety for repeated use.',
      ),
      s(
        'Write it up with all the controls visible',
        'A table of beat frequency as percentage of baseline for each group at each time, the recovery data, the histology scores, and representative photomicrographs.',
      ),
    ],
    acceptance:
      'Negative control (saline) retains at least 90 % of baseline beat frequency through the experiment — if it does not, the tissue or the conditions are at fault and the run is void.\nPositive control shows a clear, large reduction — otherwise the test is not sensitive enough to detect harm.\nFormulation retains at least 70–80 % of baseline during exposure and recovers to above 80 % within an hour of washing. Set your own threshold in advance, with a reference, and keep to it.\nHistology scores for the formulation not significantly worse than the negative control.\nCell viability above 80 % of untreated, if measured.',
    calculations:
      'Beat frequency as a percentage of each piece\u2019s own baseline = (frequency at time t / baseline frequency) × 100\n\nCompare groups with repeated-measures analysis, or with one-way ANOVA on the percentage-of-baseline values at each time point, with Tukey. Histology scores are ordinal — use a non-parametric test, not ANOVA.\n\nViability (%) = (absorbance of treated − blank) / (absorbance of untreated − blank) × 100',
    safety:
      'Animal tissue and cell culture: biological hazard, appropriate containment, clinical waste.\nFormalin only in the fume hood; it is a sensitiser and a suspected carcinogen.\nBenzalkonium chloride at 0.1 % as a positive control is deliberately damaging — handle with goggles and gloves and keep it clearly labelled so it is never confused with the formulation preservative at 0.01 %.\nMTT reagent is harmful; follow the kit instructions and dispose of it as chemical waste.',
    troubleshooting:
      'No beating in any piece — the tissue is too old, too cold, or was damaged in dissection. Collect fresh, keep it at 34 °C in oxygenated buffer, and dissect more gently. This is the commonest reason the experiment fails entirely.\n\nBaseline frequencies vary hugely between pieces — normal. That is exactly why each piece is compared with its own baseline rather than with a pooled mean.\n\nThe formulation is too viscous to see through — this is a real practical problem with gels. Options: use a thinner layer, use an inverted microscope and view from below through the dish, or measure beat frequency immediately after washing the gel off rather than through it. Say which you did.\n\nThe positive control shows little effect — the exposure was too short or too dilute, or the tissue is already compromised. Fix the positive control before trusting any negative result.\n\nBeat frequency falls in the saline control too — the tissue is drying or cooling. Keep it covered with buffer and check the stage temperature.\n\nHistology comes back "autolytic changes throughout" — the tissue was fixed too late. Fix within minutes of the end of exposure, in a volume of formalin at least ten times the tissue volume.\n\nViability looks fine but cilia stop — not a contradiction. MTT measures metabolic activity in a cell line without cilia; ciliary arrest is a different and more sensitive endpoint for a nasal product. Report both and let the more sensitive one lead the conclusion.',
    otherRefs:
      'Tratnjek, L. et al. (2021), In vitro ciliotoxicity and cytotoxicity testing of repeated chronic exposure to topical nasal formulations — the design reference for this procedure\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on human nasal mucociliary clearance and ciliary beat frequency\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems\nKeller, L.-A., Merkel, O. and Popp, A. (2022) on the toxicological challenges of intranasal delivery',
    notes:
      'Plan this for the same day as the permeation study. The tissue is already in hand, the dissection is already done, and both chapters are served by one trip to the abattoir.\n\nIf benzalkonium chloride is your preservative, this experiment is also testing it. It is known to be ciliotoxic at higher concentrations, and the result may push you towards a lower level or an alternative. That is a legitimate and interesting formulation finding — it is worth designing the experiment so the preservative concentration is one of the groups.',
  },
  {
    id: 'spray',
    name: 'Spray performance: shot weight, droplet size, spray pattern and plume',
    stage: 'Evaluation',
    summary: 'The device is part of the formulation. A gel that will not spray properly is not a nasal product.',
    duration: 'Two days, more if droplet sizing has to be booked externally',
    objective:
      'To characterise how the formulation behaves when delivered through the intended nasal spray device: the mass delivered per actuation, the droplet size distribution, the spray pattern and the plume geometry.',
    scope:
      'The final formulation and, for comparison, water and the placebo, through the actual device you intend to use.\n\nThis is the part of nasal formulation work most often left out of a thesis, and the part regulators care about most. Droplets below about 10 µm can reach the lung; droplets above about 120 µm tend to drip out. The useful window is roughly 20–120 µm, and a viscous gel sits right at the edge of what a conventional pump can do.',
    materials:
      'Formulation, placebo and water\nThe intended spray device: pump, actuator and container, with its specification sheet\nThin-layer chromatography plates or filter paper with a dye, for a simple spray pattern\nA dye compatible with your assay, if using the visual method',
    equipment:
      'Analytical balance 0.1 mg, for shot weight\nAn actuation station if available; otherwise a consistent hand technique with a written protocol\nLaser diffraction droplet sizer (Malvern Spraytec or equivalent), or access to one\nHigh-speed camera or a laser-sheet imaging setup, for plume geometry\nRuler and camera on a stand, for spray pattern\nVernier calipers',
    critical:
      'Priming. A pump must be primed before measurement, and the number of priming actuations must be fixed and stated. An unprimed first shot is always light.\nActuation force and speed. A hand actuation varies; a mechanical station does not. If you must do it by hand, use the same person, a written technique, and report that you did.\nDistance and angle. Droplet size and spray pattern both depend on the measurement distance from the actuator tip, typically 3 cm and 6 cm. Fix them.\nViscosity and temperature. A gel is more viscous at 20 °C than at 25 °C. Measure everything at a controlled temperature and state it.\nThe device is part of the result. Record the manufacturer, the pump model, the metered volume and the actuator orifice. Changing the device changes every number here.',
    steps: [
      s(
        'Record the device fully',
        'Manufacturer, pump reference, nominal metered volume, actuator orifice diameter, closure type. Photograph it.',
        'A thesis that says "a nasal spray pump was used" is not reproducible. Give the part number.',
        true,
      ),
      s(
        'Prime the pump and fix the protocol',
        'Actuate until the spray looks consistent — usually five to ten times — and record the number. Fix the actuation force and speed, or the station settings.',
        undefined,
        true,
      ),
      s(
        'Shot weight uniformity',
        'Weigh the device, actuate once into a tissue, reweigh. Repeat for ten actuations at the beginning, ten in the middle and ten at the end of the container.',
        'The mean shot weight should be close to the nominal metered volume multiplied by the density. Relative standard deviation should be under 5 % within a group, and the beginning, middle and end groups should agree. A viscous formulation often delivers less than nominal — this is a real finding and affects your dose.',
        true,
      ),
      s(
        'Spray pattern',
        'Actuate onto a thin-layer plate or dyed filter paper held horizontally at a fixed distance below the actuator, typically 3 cm and 6 cm. Five actuations at each distance, each onto a fresh target.',
        'Measure the longest diameter Dmax and the shortest Dmin of the stain, and calculate the ovality ratio Dmax/Dmin. A ratio near 1 means a symmetrical, round pattern, which is what you want. Above about 1.3 the plume is lopsided and the deposition will be uneven.',
        true,
      ),
      s(
        'Plume geometry',
        'Photograph or film the plume from the side against a dark background with a scale in frame, lit by a laser sheet or a bright light. Measure the plume angle and the width at a fixed distance.',
        'A wide plume (typically 30–70°) deposits in the front of the nose; a narrow one travels further back. Which you want depends on where you are targeting — the upper nasal space for nose-to-brain delivery, as one of your references discusses.',
        true,
      ),
      s(
        'Droplet size distribution',
        'Laser diffraction at 3 cm and 6 cm from the tip, five actuations at each, reporting Dv10, Dv50, Dv90, the span, and the percentage of volume below 10 µm.',
        'Dv50 in the 30–70 µm range is a typical target for a nasal spray. The percentage below 10 µm must be small — this is the fraction that could reach the lung, and regulators look at it specifically. If your laboratory has no sizer, ask a contract laboratory or a device supplier; this measurement is worth paying for.',
        true,
      ),
      s(
        'Compare with water and placebo',
        'Run water through the same device as a reference, and the placebo as the viscosity-matched control.',
        'Water gives you the device\u2019s best case. The difference between water and your formulation is the cost of the viscosity, and it quantifies the sprayability trade-off that your design of experiments is balancing.',
        true,
      ),
      s(
        'Test at the storage temperature extremes',
        'Measure shot weight and, if possible, droplet size on formulation at 5 °C, 25 °C and 30 °C.',
        'A gel that sprays at 25 °C may not spray at 5 °C straight from a refrigerator, or may gel in the actuator at 30 °C. This is a practical finding that affects how the product would be used and stored.',
      ),
      s(
        'Check for clogging',
        'Leave a primed device for 24 h, 72 h and one week without actuating, then actuate and compare the first shot with a freshly primed one.',
        'An in situ gel is exactly the kind of product that dries in the actuator orifice between uses. If the first shot after a week is light or sprays as a jet, say so; it is a genuine limitation of this dosage form and discussing it honestly is better than ignoring it.',
        true,
      ),
    ],
    acceptance:
      'Shot weight relative standard deviation ≤ 5 % within a group, and beginning, middle and end means within 10 % of each other.\nOvality ratio ≤ 1.3 at both distances.\nDv50 within the target range chosen and justified for nasal deposition, commonly 30–70 µm.\nVolume fraction below 10 µm small and consistent — state your limit with its reference.\nSprays as a plume, not a jet, at all three temperatures tested.\nFirst shot after a week of standing within 20 % of a freshly primed shot.',
    calculations:
      'Shot weight (mg) = mass before − mass after, per actuation.\n\nDose per actuation (mg drug) = shot weight (g) × drug concentration (mg/g). Use the measured shot weight, not the nominal volume.\n\nOvality ratio = Dmax / Dmin of the spray pattern.\n\nSpan of the droplet distribution = (Dv90 − Dv10) / Dv50. A smaller span means a more uniform spray.\n\nCalculators → Spray dosing in the app works out dose per actuation, doses per container and the overfill needed.',
    safety:
      'Spray into a fume hood or a contained spray booth. You are aerosolising an active drug and you should not be breathing it.\nLaser diffraction instruments use class 3B lasers — follow the local rules and never look into the beam.\nWear eye protection when actuating towards a target.',
    troubleshooting:
      'The device delivers a jet, not a spray — the formulation is too viscous for that pump. Either reduce the polymer, or change to an actuator with a larger orifice and a swirl chamber designed for viscous products. Device suppliers will advise; many make pumps specifically for gels.\n\nShot weight well below nominal — the pump cannot draw a viscous liquid fast enough. Check whether it improves with slower actuation; if so, state the actuation technique as part of the method.\n\nShot weight falls towards the end of the container — the dip tube is not reaching the liquid, or the formulation has gelled at the bottom. Check both.\n\nSpray pattern is a crescent rather than an oval — the orifice is partially blocked, or the actuation was off-axis. Clean the actuator and repeat with the station.\n\nDroplet size much larger than expected — viscosity again. Report the relationship between viscosity and Dv50 across your formulations; it makes an excellent figure and directly supports the optimisation.\n\nA large fine fraction below 10 µm — unusual for a viscous formulation and more typical of a watery one. Check the measurement distance and that the instrument is seeing the fully developed plume.\n\nThe device clogs between uses — this is a known limitation of in situ gelling sprays. Try a lower polymer concentration, a humectant, or a device with a tip seal. Whatever you find, report it.',
    otherRefs:
      'Doub, W.H. et al. (2023) on laboratory performance testing of aqueous nasal products for droplet and particle size distribution\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S. — read this for what has to be measured and why\nFDA guidance, Nasal spray and inhalation solution, suspension and spray drug products: chemistry, manufacturing and controls documentation (2020)\nEMA guideline on the pharmaceutical quality of inhalation and nasal products (2006)\nKopongpanich, P. et al. (2025) on physical properties and stability of nasal spray devices\nMartin, V. et al. (2021), Nasal delivery of acute medications for migraine: the upper versus lower nasal space — for where you are trying to deposit',
    notes:
      'If your laboratory has no droplet sizer, do everything else well — shot weight, pattern, plume, clogging — and be explicit about what you could not measure. A thesis that says "droplet size could not be determined with the equipment available" is far better than one that quietly omits it.\n\nTalk to a device supplier early. They give samples of pumps and actuators to students, and they know which of their products handle viscous formulations. Choosing the device before optimising the formulation saves a great deal of trouble.',
  },
  {
    id: 'physical-checks',
    name: 'Routine batch checks: appearance, clarity, pH, osmolality, drug content',
    stage: 'Evaluation',
    summary: 'The five quick tests every batch gets before it is allowed into a study.',
    duration: 'Two hours per batch',
    objective:
      'To confirm that a prepared batch meets its basic specification before it is used in any other experiment.',
    scope:
      'Every batch, every time, drug-loaded and placebo.\n\nThe discipline matters more than the tests. A batch that was never checked is a batch you cannot defend when a release result looks strange three months later.',
    materials:
      'Formulation batch, equilibrated\nSimulated nasal fluid and the validated assay medium\n0.45 µm syringe filters\nOsmolality standards, 290 and 1000 mOsm/kg',
    equipment:
      'Black and white background board and a good light, for clarity\npH meter, calibrated that day with two buffers bracketing the sample pH\nOsmometer, freezing-point depression type\nUV spectrophotometer with the validated method\nAnalytical balance 0.1 mg\nVortex mixer, ultrasonic bath, centrifuge',
    critical:
      'Calibrate the pH meter the same day, with buffers that bracket your sample. A meter calibrated at pH 4 and 7 last week is not evidence.\npH of a viscous sample takes time to stabilise. Wait for a steady reading, up to two minutes, not the first number that appears.\nComplete extraction for the content assay. A gel holds the drug; incomplete dispersion gives a low result that looks like a formulation failure.\nSample from more than one place in the batch. Top, middle and bottom. If they differ, the batch is not homogeneous and nothing measured on it means anything.',
    steps: [
      s(
        'Appearance and clarity',
        'Hold the vial against a black background and then a white one, under a bright diffuse light, and rotate it slowly. Record colour, clarity, and any particles, fibres or bubbles.',
        'Fibres mean the gellan did not hydrate. Particles mean undissolved drug or polymer. Either rejects the batch.',
        true,
      ),
      s(
        'pH',
        'Calibrate with two buffers. Rinse the electrode with water then with a little sample, immerse in about 10 mL of undiluted formulation at 25 °C, stir gently, and wait for a stable reading.',
        'Record the temperature with the pH. Three readings on separate portions, agreeing within 0.05 units.',
        true,
      ),
      s(
        'Osmolality',
        'Calibrate the osmometer with the standards. Measure 250 µL of undiluted formulation in triplicate.',
        'Target 280–320 mOsm/kg. Outside roughly 200–400, the formulation will sting and will interfere with ciliary function. If your osmometer cannot handle a viscous sample, dilute a known amount and correct, and say that you did.',
        true,
      ),
      s(
        'Drug content: take the samples properly',
        'Weigh accurately about 1 g from the top of the batch, 1 g from the middle and 1 g from the bottom, into three separate 100 mL volumetric flasks.',
        'Weigh, do not pipette. A viscous formulation does not deliver its nominal volume from a pipette.',
        true,
      ),
      s(
        'Extract the drug completely',
        'Add about 60 mL of assay medium, vortex 2 min, sonicate 15 min, allow to cool, make to volume, mix, then centrifuge or filter through 0.45 µm discarding the first 1 mL.',
        'Prove this is complete: spike a placebo with a known amount of drug and take it through the same procedure. If recovery is below 98 %, extend the sonication or warm gently, and revalidate.',
        true,
      ),
      s(
        'Assay',
        'Dilute into the validated working range and read against the medium as blank. Each of the three samples in duplicate.',
        'Content 95–105 % of label claim, relative standard deviation across the three positions not more than 3 %.',
        true,
      ),
      s(
        'Record and release or reject the batch',
        'Enter all five results in the Formulation batches entry with the batch number, and mark it released or rejected. If rejected, write why.',
        'A rejected batch is a result, not a waste. Record what was wrong; the pattern across rejected batches often reveals the real problem with the process.',
      ),
    ],
    acceptance:
      'Clear to slightly opalescent, free of particles and fibres.\npH within 0.2 units of the target, three readings within 0.05 units of each other.\nOsmolality 280–320 mOsm/kg.\nDrug content 95.0–105.0 % of label claim.\nRelative standard deviation of content across top, middle and bottom not more than 3.0 %.',
    calculations:
      'Drug content (% of label claim) = (measured concentration × dilution factor × final volume) / (mass of sample taken × label concentration) × 100\n\nWork in mass, not volume, throughout for a viscous formulation, and state the density if you need to convert.\n\nUse Calculators → Drug content in the app; it handles the dilution factors, which is where most arithmetic mistakes happen.',
    safety:
      'Standard precautions. The osmometer uses a cooled bath; follow its instructions and do not force the probe.',
    troubleshooting:
      'Content around 90 % — incomplete extraction before you suspect the formulation. Run the placebo spike recovery; if that is also low, the method is the problem, not the batch.\n\nContent above 105 % — evaporation during preparation (an uncovered beaker at 90 °C), or a weighing error. Check the batch record.\n\nTop and bottom differ by more than 5 % — the batch was not homogenised, or the drug is settling. Stir longer; if it still settles, the drug is not fully dissolved and you have a suspension, which needs to be said.\n\npH reading drifts and will not settle — the electrode is coated with polymer. Soak it in the manufacturer\u2019s cleaning solution, or in dilute pepsin solution, then recalibrate.\n\nOsmometer gives an error on a viscous sample — dilute 1:1 with water, measure, and double the result, stating the dilution. It is approximate but better than no value.\n\nClarity poor but no particles visible — fine air bubbles from stirring. Leave the vial at the storage temperature overnight and look again.',
    otherRefs:
      'The pharmacopoeial monograph for nasal preparations\nEMA guideline on the pharmaceutical quality of inhalation and nasal products (2006)\nFDA guidance on nasal spray and inhalation solution, suspension and spray drug products (2020) for the expected quality attributes',
    notes:
      'Build this into a one-page checklist and print it. Fill one in for every batch and scan it into the app as a file attached to the batch.\n\nThese five numbers also form the backbone of the stability study, so the method you fix here is the one you will use for months.',
  },
  {
    id: 'rheology',
    name: 'Viscosity and rheology: flow curves, sol–gel transition and thixotropy',
    stage: 'Evaluation',
    summary: 'Whether it sprays, whether it stays, and how it behaves while the nose works on it.',
    duration: 'A full day on a rheometer; half a day with a Brookfield viscometer',
    objective:
      'To characterise the flow behaviour of the formulation before and after gelation: viscosity at the shear rates of spraying and of residence, the shear-thinning index, the sol–gel transition, and recovery after shear.',
    scope:
      'All formulations in the design, at 25 °C (storage and spraying) and 34 °C (nasal mucosa), before and after dilution with simulated nasal fluid.\n\nThe physical argument you are building: the formulation must be thin at the high shear of an actuator (roughly 1000–10 000 s⁻¹) so that it sprays, and thick at the low shear it experiences sitting on the mucosa (roughly 0.01–10 s⁻¹) so that it stays. A shear-thinning liquid does both. Showing that your formulation is strongly shear-thinning is the single best argument that it will work as a nasal spray.',
    materials:
      'Formulation samples, bubble-free, at least 20 mL per full rheometer run\nSimulated nasal fluid at 34 °C\nLow-viscosity silicone oil for the solvent trap\nViscosity calibration standards',
    equipment:
      'Rotational rheometer with Peltier temperature control; cone-and-plate (40 mm, 1–2°) for low-viscosity samples, parallel plate (20–40 mm, 0.5–1 mm gap) for gels\nSolvent trap or evaporation cover\nOR Brookfield-type viscometer with a small-sample adapter and a thermostatted jacket, if no rheometer is available\nCalibrated thermometer',
    critical:
      'Loading. Load the sample cold and liquid, then bring it to temperature on the instrument. Loading a formed gel shears it apart and everything after that is measuring a broken gel.\nRest after loading. Wait 5 min at the measurement temperature before the first point, so the structure recovers from loading.\nEvaporation. A thin film at 34 °C dries at the edge within minutes and the viscosity climbs steadily. Use a solvent trap or an oil seal; otherwise your flow curve slopes upward for the wrong reason.\nThe linear viscoelastic region, for any oscillatory work. Establish it first, every time, on every formulation.\nGap setting on a parallel plate. Zero it at the measurement temperature, because the instrument expands as it warms.',
    steps: [
      s(
        'Calibrate and check the instrument',
        'Run a certified viscosity standard at 25 °C. It must read within the stated tolerance.',
        'Do this at the start of every day of measurement, and record it. An uncalibrated rheometer produces beautiful, confident, wrong numbers.',
        true,
      ),
      s(
        'Load the sample cold',
        'Take the formulation straight from 4 °C. Pipette or spoon it onto the lower plate, lower the geometry to the measuring gap, and trim the edge cleanly.',
        'Trim properly. An over-filled edge adds an unknown amount of extra sample and inflates every reading.',
        true,
      ),
      s(
        'Equilibrate and rest',
        'Bring to 25 °C, fit the solvent trap, and wait 5 min without shearing.',
        undefined,
        true,
      ),
      s(
        'Flow curve at 25 °C',
        'Shear rate sweep from 0.01 to 1000 s⁻¹, logarithmic, 10 points per decade, 10 s per point or until steady.',
        'Plot viscosity against shear rate on log-log axes. Expect a high viscosity at low shear falling to a low plateau at high shear. Read off the viscosity at 10 s⁻¹ (residence) and at 1000 s⁻¹ (spraying) and report both — a single "viscosity" figure for a shear-thinning fluid is meaningless.',
        true,
      ),
      s(
        'Fit a flow model',
        'Fit the Power law (η = K·γ̇ⁿ⁻¹), and also Herschel-Bulkley if the data suggest a yield stress. Report K, n and the yield stress with the fit quality.',
        'n well below 1 means strongly shear-thinning, which is what you want. n near 1 is Newtonian and will neither spray well nor stay. A yield stress means the gel will not flow at all until pushed, which is excellent for residence and poor for spraying — the balance is the point.',
        true,
      ),
      s(
        'Repeat at 34 °C and after dilution',
        'Same flow curve at 34 °C on fresh sample, and again on sample mixed 1:1 with simulated nasal fluid at 34 °C.',
        'The jump in low-shear viscosity between these conditions is the quantitative statement of in situ gelation, and it is a better figure than any photograph.',
        true,
      ),
      s(
        'Amplitude sweep to find the linear region',
        '1 Hz, strain 0.01–100 %, at both temperatures. Identify the strain at which G′ falls 10 % from its plateau — the end of the linear region, and also the critical strain at which the gel structure breaks.',
        undefined,
        true,
      ),
      s(
        'Frequency sweep',
        'At a strain inside the linear region, 0.1–100 rad/s, at 25 °C and 34 °C.',
        'A true gel shows G′ above G″ and both nearly independent of frequency. A concentrated solution shows G″ above G′ at low frequency and a crossover as frequency rises. Which one you have is a real structural conclusion and belongs in the discussion.',
        true,
      ),
      s(
        'Temperature sweep for the sol–gel transition',
        'As in the gelation temperature procedure: 20–40 °C at 1 °C/min, fixed frequency and strain. Record the G′/G″ crossover.',
        undefined,
        true,
      ),
      s(
        'Thixotropy: the three-interval test',
        'Low shear (0.1 s⁻¹, 60 s) to establish the structure, then high shear (1000 s⁻¹, 10 s) to mimic the actuator, then low shear again (0.1 s⁻¹, 300 s) and watch the viscosity recover.',
        'Report the percentage of the original viscosity recovered at 10, 60 and 300 s. A formulation that recovers most of its structure within a minute will re-form its gel after spraying; one that does not will run down the nasal cavity. This is the experiment that connects sprayability to residence, and it is often missing from the literature.',
        true,
      ),
      s(
        'Hysteresis loop, optional',
        'Ramp shear rate up from 0 to 1000 s⁻¹ over 2 min, hold 10 s, ramp down over 2 min. The area between the up and down curves is the thixotropic area.',
        'Useful as a single comparative number across formulations, but less informative than the three-interval test. Report it only alongside, not instead.',
      ),
      s(
        'Record everything with its conditions',
        'Geometry, gap, temperature, strain, frequency, rest time, whether a solvent trap was used. Attach the raw data files.',
        'Rheology results without their conditions cannot be compared with anything. State them in the thesis table, not only in the text.',
      ),
    ],
    acceptance:
      'Viscosity at 1000 s⁻¹ and 25 °C low enough to spray through the chosen device — in practice below about 100 mPa·s for a conventional metered spray pump, but confirm by actually spraying it.\nViscosity at 10 s⁻¹ and 34 °C after dilution at least an order of magnitude higher than at 25 °C undiluted.\nPower-law index n below about 0.7, confirming shear thinning.\nG′ above G″ at 34 °C after dilution, with both nearly frequency independent.\nStructure recovery of at least 70 % within 60 s in the three-interval test.\nReplicates within 10 % at the reported shear rates.',
    calculations:
      'Power law: η = K·γ̇^(n−1), so a log-log plot of viscosity against shear rate is a straight line with slope n−1.\n\nHerschel-Bulkley: τ = τ₀ + K·γ̇ⁿ, where τ₀ is the yield stress.\n\nStructure recovery (%) = viscosity at time t in the third interval / viscosity in the first interval × 100\n\nThe app fits these for you and ranks the models: Analysis → Release kinetics handles the same kind of model comparison, and Statistics bench → Correlation gives the fit quality. Report the model, its parameters, and R².',
    safety:
      'The rheometer geometry can trap fingers as it lowers. Keep hands clear and use the instrument\u2019s jog control.\nThe Peltier plate reaches high temperatures; let it cool before cleaning.\nSilicone oil is slippery — wipe spills immediately.',
    troubleshooting:
      'Viscosity climbs steadily through a long measurement — evaporation at the edge. Fit the solvent trap or seal the edge with silicone oil, and repeat.\n\nThe flow curve is noisy at low shear rates — the torque is below the instrument\u2019s resolution. Use a larger geometry (a 60 mm plate instead of 40 mm) or accept a higher minimum shear rate and say so.\n\nViscosity falls sharply and does not recover — the sample has been ejected from the gap, or the gel has fractured. Look at the edge; if sample has crept out, reload with a smaller gap and a cleaner trim.\n\nResults differ between cone-and-plate and parallel plate — expected if the sample has structure or particles. Cone-and-plate gives a uniform shear rate and is preferred for liquids; parallel plate is better for gels and lets you vary the gap. Choose one, state it, and keep it.\n\nG′ and G″ cross twice — usually an artefact of being outside the linear region at one end of the sweep. Re-run the amplitude sweep and choose a lower strain.\n\nBrookfield readings depend on the spindle and speed chosen — they will, because the fluid is shear-thinning. Report spindle, speed and the shear rate if the instrument gives one, and keep them identical across all formulations so the comparison is fair. Say plainly that these are apparent viscosities.\n\nThe formulation sprays in practice but the rheology says it should not — the shear rate in an actuator is higher than 1000 s⁻¹, and extensional rather than purely shear flow matters too. Trust the spray test, and discuss the limitation.',
    otherRefs:
      'Fiorica, C. et al. (2021) on the physicochemical and rheological characterisation of gellan gums and their crosslinked hydrogels\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015) on sprayable gellan fluid gels — the sprayability-versus-structure argument\nRobinson, T.E. et al. (2021) on low-acyl gellan to improve sprayability and mucoadhesion\nQian, L., Cook, M.T. and Dreiss, C.A. (2025) for the rheological methods used for nasal in situ gels\nDayal, P. et al. (2005) for a Box-Behnken design with viscosity as a response',
    notes:
      'If you have only a Brookfield viscometer, you can still do good work: measure at several speeds, report the apparent viscosity at each, and show the shear-thinning by the fall in viscosity with speed. Be explicit about what the instrument can and cannot tell you.\n\nThe three-interval thixotropy test is the one to fight for if rheometer time is short. It answers the question a reviewer will ask: once you have sprayed it, does the gel come back?',
  },
  {
    id: 'mucoadhesion',
    name: 'Mucoadhesive strength: detachment force and work of adhesion',
    stage: 'Evaluation',
    summary: 'How hard the gel holds onto mucosa. The number that predicts how long it stays in the nose.',
    duration: 'A day, including tissue preparation',
    objective:
      'To measure the force and the work required to detach the formulation from a mucosal surface, as a measure of how well it will resist mucociliary clearance.',
    scope:
      'All formulations, against excised nasal or buccal mucosa, or against a mucin-coated surface where tissue is not available.\n\nBe honest about the method you use. A texture analyser against fresh mucosa is the strongest measurement; a modified balance against mucin gel is a reasonable substitute and is widely published; a rheological measurement of mucin-polymer mixtures measures something related but different. Say which you did and what it does and does not show.',
    materials:
      'Excised nasal mucosa (sheep, goat or porcine) from a licensed abattoir, used within 2–3 h, transported in cold phosphate-buffered saline or Krebs solution\nOR porcine gastric mucin type II, for a mucin disc or dispersion\nSimulated nasal fluid\nPhosphate-buffered saline pH 6.8\nCyanoacrylate adhesive, for fixing tissue to the probe',
    equipment:
      'Texture analyser with a mucoadhesion rig, cylindrical probe 10 mm, and a temperature-controlled sample stage\nOR a modified two-pan balance with a platform and a weight-addition system\nSurgical instruments, glass slides, filter paper\nThermostatted chamber or water jacket at 34 °C\nAnalytical balance',
    critical:
      'Tissue freshness and handling. Mucosa degrades quickly. Collect it cold, use it within 2–3 h, keep it wet at all times, and never let it dry even briefly.\nContact force, contact time and withdrawal speed. All three change the answer. Fix them, write them down, and never change them mid-study. Typical: 0.5 N contact force, 60 s contact, 1 mm/s withdrawal.\nHydration of the tissue surface. Blot gently with filter paper to a standard degree; a wet surface gives a low result and a dry one a falsely high one. Define "blotted once with filter paper" and do exactly that every time.\nTemperature. 34 °C, so the gel is in its gelled state, as it would be in the nose.\nFresh tissue for every replicate. Reusing a piece after detachment gives falling results.',
    steps: [
      s(
        'Obtain and transport the tissue',
        'Arrange with the abattoir in advance. Take the nasal septum or turbinate mucosa, rinse gently in cold saline, place in cold phosphate-buffered saline or Krebs solution on ice, and transport immediately.',
        'Get the ethical approval or institutional clearance for use of abattoir tissue before you collect anything, and keep the paperwork. Record the species, the tissue site and the time between slaughter and use for every experiment.',
        true,
      ),
      s(
        'Prepare the tissue pieces',
        'Cut uniform pieces, about 2 × 2 cm, with the mucosal surface identified. Remove underlying connective tissue carefully with scissors, keeping the epithelium intact. Keep every piece in buffer until the moment it is used.',
        'Discard any piece with visible damage, bleeding or a torn surface. A damaged epithelium gives a meaninglessly low adhesion.',
        true,
      ),
      s(
        'Mount the tissue',
        'Fix one piece to the stage and one to the probe with a thin ring of cyanoacrylate at the edges only, mucosal surfaces facing each other. Let the adhesive set fully before use.',
        'Never let adhesive touch the contact area. Mount the tissue so the mucosal surface is flat and unstretched.',
        true,
      ),
      s(
        'Equilibrate',
        'Bring the stage to 34 °C and moisten both tissue surfaces with 50 µL of simulated nasal fluid. Blot once with filter paper, in the same way every time.',
        undefined,
        true,
      ),
      s(
        'Apply the formulation',
        '50 µL of formulation onto the lower tissue. Allow 2 min at 34 °C for it to gel before the probe comes down.',
        'This waiting step is essential for an in situ gel. Measuring adhesion of the ungelled liquid tells you nothing about the nose.',
        true,
      ),
      s(
        'Run the measurement',
        'Lower the probe at 0.5 mm/s until the set contact force is reached. Hold for the set contact time. Withdraw at 1 mm/s to a distance of 10 mm, recording force against distance throughout.',
        'The trace should show a rising force as the probe descends, a plateau during contact, then a negative peak as it withdraws. If there is no negative peak, there was no adhesion — check the formulation actually gelled.',
        true,
      ),
      s(
        'Read the results off the trace',
        'Maximum detachment force (the depth of the negative peak, in N or mN), and work of adhesion (the area under the negative part of the curve, in N·mm or µJ).',
        'Report both. The peak force is what most papers quote; the work of adhesion is the better measure because it accounts for how far the gel stretches before it lets go.',
        true,
      ),
      s(
        'Replicate properly',
        'Six determinations per formulation, each on a fresh piece of tissue, ideally from more than one animal.',
        'Mucoadhesion data are variable. Six replicates is a realistic minimum; report the mean, the standard deviation and the number of animals the tissue came from.',
        true,
      ),
      s(
        'Run the controls',
        'Blank (buffer only), the placebo formulation, and a reference mucoadhesive such as 1 % carbomer or 2 % HPMC.',
        'The reference control lets your numbers be compared with other laboratories, whose absolute values will differ because their rigs do.',
        true,
      ),
      s(
        'If no tissue is available: the mucin alternative',
        'Make a 5 % w/v mucin dispersion in simulated nasal fluid, or compress mucin into discs at 10 tonnes. Use the same rig and the same settings.',
        'State clearly in the thesis that this is a mucin model, not tissue, and that absolute values are not comparable with tissue results. Relative ranking between formulations is still valid and is what you need for optimisation.',
      ),
      s(
        'Record against the formulation',
        'Force, work of adhesion, all settings (contact force, contact time, withdrawal speed, temperature), tissue species and site, time since slaughter, and the number of replicates.',
      ),
    ],
    acceptance:
      'A clear negative peak on every trace.\nSix replicates with a relative standard deviation not more than 20 % — mucoadhesion is inherently variable and 20 % is realistic, not lax.\nFormulation significantly higher than placebo and than buffer (one-way ANOVA with Tukey).\nThe reference mucoadhesive falls where the literature puts it relative to your formulations.',
    calculations:
      'Maximum detachment force (mN) read directly from the trace.\n\nWork of adhesion (µJ) = area under the force–distance curve during withdrawal. Most instrument software integrates this; if not, integrate numerically — the app\u2019s Calculators → Mucoadhesion tool will do it from a pasted force–distance table.\n\nAdhesion per unit area (mN/cm²) = force / contact area. Report this if your probe area differs from the literature\u2019s, which it probably does.\n\nCompare formulations with one-way ANOVA and Tukey in Analysis → Statistics bench. With six formulations and six replicates you have enough power to detect a real difference of about 25 %.',
    safety:
      'Animal tissue is a biological hazard. Gloves, laboratory coat, dedicated instruments, a designated bench, and disposal as clinical waste.\nFollow your institution\u2019s rules for abattoir material, and keep the paperwork.\nCyanoacrylate bonds skin instantly. Use it sparingly, with gloves, and keep acetone and the first-aid instructions to hand.\nDisinfect the rig and the bench after every session.',
    troubleshooting:
      'No negative peak at all — the formulation did not gel, the tissue was too wet, or the contact force was too low. Check the gelation first.\n\nResults fall steadily through a session — the tissue is drying or degrading. Re-moisten between runs, use fresh tissue for each replicate, and finish within 3 h of collection.\n\nEnormous scatter between replicates — tissue variability between animals and between sites. Use tissue from the same site, record which, and increase the number of replicates. Report the variability honestly; it is a property of the method, not a failure of yours.\n\nThe tissue tears instead of the gel detaching — the adhesive has crept into the contact area, or the withdrawal speed is too high. Use less adhesive at the edges only, and slow the withdrawal.\n\nThe gel stays entirely on the probe or entirely on the stage — this is cohesive failure within the gel rather than adhesive failure at the interface. Note which happened on every trace; it changes the interpretation and is worth a sentence in the results.\n\nValues much higher than published figures — different probe area, contact force or tissue. This is normal and is why the reference control matters. Compare within your own study and use the literature for direction, not for absolute values.\n\nNo access to tissue at all and the mucin discs crumble — use a mucin dispersion on filter paper instead, or measure the rheological synergism between the formulation and a mucin dispersion, which needs only a rheometer. Say what you did and why.',
    otherRefs:
      'Bassi da Silva, J. et al. (2018), Assessing mucoadhesion in polymer gels: the effect of method type and instrument variables — read this one before you design the experiment, it is exactly about the choices above\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015) on mucoadhesive sprayable gellan fluid gels\nMardikasari, S.A. et al. (2024) on mucoadhesive in situ nasal gel with ex vivo mucosal permeation and retention\nRobinson, T.E. et al. (2021) on improving mucoadhesion with low-acyl gellan',
    notes:
      'Book the texture analyser and arrange the tissue for the same morning. Tissue that arrives with no instrument free is wasted, and so is the trip.\n\nThe paper by Bassi da Silva and colleagues in your library is unusually useful here: it shows how much the answer depends on the instrument settings. Cite it when you justify your chosen contact force, contact time and withdrawal speed, rather than copying numbers from a paper that never justified them either.',
  },
  {
    id: 'gelation-temp',
    name: 'Gelation temperature: tube inversion and rheological crossover',
    stage: 'Evaluation',
    summary: 'The single most quoted number in a thermosensitive gel paper. Measure it two ways and report both.',
    duration: 'Half a day for a set of formulations',
    objective:
      'To determine the temperature at which the formulation changes from a free-flowing liquid to a gel, by the visual tube-inversion method and, where a rheometer is available, by the crossover of the storage and loss moduli.',
    scope:
      'Every formulation batch, drug-loaded and placebo, in triplicate from independent samples.\n\nTube inversion is what most of the literature reports and what you can do with a water bath and a thermometer. The rheological crossover is the physically defensible measurement. If you have access to a rheometer even for one afternoon, do a few formulations both ways and show they agree; that one figure strengthens the whole chapter.',
    materials:
      'Formulation samples, equilibrated and bubble-free\nSimulated nasal fluid at 34 °C, for the diluted measurement\nSilicone oil or water for the bath',
    equipment:
      'Water bath with a stirrer and a controller able to hold ±0.1 °C and to ramp slowly\nGlass test tubes or vials, 10 mL, flat-bottomed, all the same\nCalibrated thermometer reading to 0.1 °C, or a thermocouple placed in the sample, not in the bath\nMagnetic stirrer bar, 8 mm, one per tube\nTimer\nRheometer with a cone-and-plate or parallel-plate geometry and a Peltier temperature stage, if available',
    critical:
      'The heating rate. 0.5–1 °C/min. Faster and the sample lags behind the bath, and you report a gelation temperature that is too high. This is the commonest error in the published literature.\nWhere the temperature is measured. In the sample, not in the bath. They differ by more than you would think.\nSample volume. Keep it the same for every tube, typically 2 mL. A larger sample lags more.\nThe operator. Tube inversion is subjective. One person should do a whole series, and the criterion for "gelled" must be written down before starting.\nWhether the sample is diluted. A formulation measured neat and the same formulation diluted with nasal fluid give different answers. Report which you did. The physiologically meaningful one is diluted, usually 1 part formulation to 0.5 part simulated nasal fluid.',
    steps: [
      s(
        'Write down the end point before you start',
        'The usual criterion: the temperature at which the meniscus no longer moves when the tube is tilted to horizontal and held for 30 s. Write it in the method and use the same one every time.',
        undefined,
        true,
      ),
      s(
        'Prepare the tubes',
        '2 mL of formulation into each of three tubes, with a small stirrer bar in each. For the diluted measurement, add 1 mL of simulated nasal fluid at the same temperature and mix gently before starting.',
        'All tubes bubble-free. A bubble can hold the meniscus in place and look exactly like gelation.',
        true,
      ),
      s(
        'Equilibrate at the starting temperature',
        'Place the tubes in the bath at 4 °C or 20 °C — below the expected gelation temperature — with the thermocouple in one sample. Hold for 15 min.',
        undefined,
        true,
      ),
      s(
        'Ramp slowly',
        'Raise the bath at 0.5–1 °C/min with the stirrer bars turning slowly.',
        'Watch the stirrer bars. They slow and then stop as the gel forms; this is a useful objective second signal alongside the inversion test.',
        true,
      ),
      s(
        'Test by inversion every 0.5 °C',
        'Lift the tube, tilt to horizontal, hold 30 s, observe the meniscus, return it to the bath quickly.',
        'Record the first temperature at which the meniscus does not move. If you are unsure, it has not gelled; go up another 0.5 °C.',
        true,
      ),
      s(
        'Repeat on three independent samples',
        'Three separate tubes from the same batch, not three readings on one tube.',
        'The three must agree within 1 °C. If they do not, the heating rate is too fast or the samples are not homogeneous.',
        true,
      ),
      s(
        'Rheological measurement, if available: find the linear viscoelastic region first',
        'Amplitude sweep at 1 Hz, strain 0.01 % to 100 %, at 25 °C and again at 37 °C. Choose a strain inside the plateau at both temperatures — typically 0.1–1 %.',
        'Do not skip this. A temperature sweep run outside the linear region breaks the gel as it forms and the crossover you measure is an artefact.',
        true,
      ),
      s(
        'Rheological temperature sweep',
        'At the chosen strain and 1 Hz, ramp from 20 °C to 40 °C at 1 °C/min, with a solvent trap or a thin layer of low-viscosity silicone oil around the edge to stop evaporation.',
        'Plot storage modulus G′ and loss modulus G″ against temperature on log axes. The gelation temperature is the crossover, where G′ rises through G″. Below it the sample is a liquid (G″ > G′); above it, a gel (G′ > G″).',
        true,
      ),
      s(
        'Compare the two methods and report both',
        'Tube inversion usually reads 1–3 °C higher than the rheological crossover, because the gel must be strong enough to hold its own weight before the eye calls it a gel.',
        'A systematic difference is expected and is worth a sentence in the discussion. A random difference means one of the measurements is not under control.',
      ),
      s(
        'Record against the formulation',
        'Enter the result in the evaluation panel for that batch, with the method, the heating rate, the sample volume, whether it was diluted, and the three individual values.',
      ),
    ],
    acceptance:
      'Three replicates agree within 1 °C.\nGelation temperature of the drug-loaded, nasal-fluid-diluted formulation between 30 and 34 °C.\nThe formulation remains liquid at 25 °C after 24 h.\nIf measured both ways, tube inversion and rheological crossover agree within about 3 °C and in the same rank order across formulations.',
    calculations:
      'Report the mean and standard deviation of three determinations, to one decimal place. Quoting a gelation temperature to 0.01 °C from a tube-inversion measurement is not credible.\n\nTo compare formulations, use Analysis → Statistics bench → one-way ANOVA with Tukey, not a series of t-tests. With five formulations, separate t-tests give you a one-in-four chance of a false positive somewhere.\n\nTo model gelation temperature against polymer concentrations, use Analysis → Response surface. The fitted equation and the contour plot are what the optimisation chapter is built on.',
    safety:
      'The water bath is hot and the tubes are hotter than they look. Use tongs or a tube holder.\nSilicone oil makes floors and benches slippery; wipe spills at once.\nThe rheometer geometry is precision-machined and expensive. Follow the gap-setting procedure, and never force a geometry into a gelled sample.',
    troubleshooting:
      'Gelation temperature higher than expected and creeping up each run — the heating rate is too fast, or the thermocouple is in the bath rather than in the sample. Slow to 0.5 °C/min and move the probe.\n\nReplicates scatter by several degrees — the samples are not homogeneous, or there are bubbles, or different people are judging the end point. Fix all three.\n\nThe sample never gels up to 40 °C — poloxamer concentration too low, or there is too much of something that raises the gelation temperature. Check the batch record, then re-measure on a fresh batch.\n\nThe sample is already a gel at 20 °C — concentration too high, or the sample has been stored warm. Store at 2–8 °C and re-measure.\n\nRheometer crossover is noisy or absent — strain outside the linear region, evaporation at the edge, or the gap is wrong. Repeat the amplitude sweep, fit a solvent trap, and check the gap-zeroing procedure.\n\nG′ and G″ both rise steadily with no crossover — the sample was already gelled when loaded. Load it cold and start the sweep from a lower temperature.\n\nThe diluted sample gives a very different answer from the neat one — expected and important. The nose sees the diluted state. Report the diluted value as the physiologically relevant one and the neat value for comparison with the literature.',
    otherRefs:
      'Alshraim, A. et al. (2024) for a thermosensitive nasal sumatriptan gel with the full characterisation set\nQian, L., Cook, M.T. and Dreiss, C.A. (2025) for the rheological characterisation of nasal in situ gels\nDiryak, R. et al. (2018) on the behaviour of in situ cross-linked hydrogels with rapid gelation kinetics on contact with physiological fluids',
    notes:
      'Make the heating rate, the sample volume and the dilution explicit in the thesis methods. Papers that omit them cannot be compared with each other, and yours should not join them.\n\nIf you can borrow a rheometer for one day, spend it here and on the sol–gel transition of your three best formulations. It is the strongest physical data in the whole project.',
  },
  {
    id: 'gelling-capacity',
    name: 'Gelation time and in situ gelling capacity',
    stage: 'Evaluation',
    summary: 'How fast it gels when it meets nasal fluid, and whether the gel survives being diluted.',
    duration: 'An hour per formulation set',
    objective:
      'To measure how quickly the formulation forms a gel on contact with simulated nasal fluid at nasal temperature, and how long that gel lasts before it redissolves or erodes.',
    scope:
      'All formulations, drug-loaded, in triplicate.\n\nThis is the test that matters clinically. In the nose, the formulation has only seconds before mucociliary clearance starts carrying it towards the throat — the whole mucus blanket turns over in roughly 15–20 minutes. A gel that takes two minutes to form has already been moved.',
    materials:
      'Formulation samples\nSimulated nasal fluid, freshly made, at 34 °C\nA visible dye for photography, optional — a trace of methylene blue in the fluid makes the gel boundary easy to see and photograph, but check it does not interfere with your assay first',
    equipment:
      'Water bath or heating block at 34 ± 0.5 °C\nGlass vials, 10 mL, all identical\nMicropipettes\nStopwatch\nCamera or phone on a stand, for photographs at fixed times',
    critical:
      'Temperature of both liquids. Both the formulation and the fluid must be at 34 °C before they meet. Cold fluid added to a warm gel is the commonest reason a formulation "fails" this test in the laboratory but works in the literature.\nThe ratio. Pick one, justify it, and keep it. Common choices are 1:1 and 2:1 formulation to fluid. The nose is closer to a thin film of formulation meeting a thin film of mucus, so a lower fluid volume is arguably more realistic — say which you chose and why.\nThe grading scale. Write it down before you start and use the same words every time.\nThe same observer for a whole series.',
    steps: [
      s(
        'Write the grading scale into the method',
        'A workable five-point scale: 0 = no gelation, stays liquid. 1 = gels after several minutes, dissolves rapidly. 2 = gels within 1 min, dissolves within 1 h. 3 = gels within 30 s, remains 1–3 h. 4 = gels immediately, remains more than 3 h. 5 = gels immediately, remains more than 6 h and stiff.',
        'Grade 3 or 4 is what you want. Grade 5 may be too stiff to spread over the mucosa and may feel unpleasant; grade 2 or below will be cleared before it acts.',
        true,
      ),
      s(
        'Equilibrate everything at 34 °C',
        'Vials, formulation and simulated nasal fluid, all in the bath for at least 20 min.',
        'Check with a thermometer in a dummy vial. Do not trust the bath display alone.',
        true,
      ),
      s(
        'Add the fluid and start the clock',
        '1 mL of formulation into the vial, then 1 mL of simulated nasal fluid added down the wall of the vial, not squirted in. Start the stopwatch as the fluid touches the formulation.',
        undefined,
        true,
      ),
      s(
        'Record the gelation time',
        'Tilt the vial gently every 5 s. The gelation time is when the contents no longer flow when the vial is tilted to 45°.',
        'Record to the nearest second for the first minute, then to the nearest 15 s. Photograph at 10, 30 and 60 s.',
        true,
      ),
      s(
        'Watch what the gel does over time',
        'Leave the vial at 34 °C. Observe at 15 min, 30 min, 1, 2, 3, 4 and 6 h. Record whether the gel is intact, softening, eroding at the surface, or has redissolved.',
        'This is the part most people skip, and it is the part that distinguishes a formulation that stays on the mucosa from one that does not. Photograph at each time point from the same angle.',
        true,
      ),
      s(
        'Test what happens with more fluid',
        'Into a second set, add a further 1 mL of simulated nasal fluid at 1 h, to mimic continued secretion.',
        'A good formulation softens but is not washed away. One that dissolves at once will not survive in a nose that produces fluid continuously.',
      ),
      s(
        'Grade and record',
        'Assign the grade, record the gelation time in seconds, the duration the gel held, and attach the photographs.',
      ),
      s(
        'Run the controls',
        'Placebo formulation with fluid, formulation with water instead of simulated nasal fluid, and formulation alone at 34 °C.',
        'Formulation with water tells you how much of the gelation is thermal rather than ionic — for a dual-responsive system this is the experiment that separates the two mechanisms, and it belongs in the thesis.',
        true,
      ),
    ],
    acceptance:
      'Gelation within 30 s of contact at 34 °C.\nGrade 3 or 4 on the written scale.\nGel intact at 3 h and still present, though softened, at 6 h.\nTriplicates give the same grade and gelation times within 5 s.\nPlacebo behaves the same as the drug-loaded formulation, or the difference is explained.',
    calculations:
      'Gelation time: report the mean and standard deviation of three determinations in seconds.\n\nIf you want a number rather than a grade for the duration, record the time at which the gel first fails the tilt test and report that as the gel residence time.\n\nTo compare formulations on an ordinal grade, use a non-parametric test rather than ANOVA — the Kruskal-Wallis test, or simply report the grades in a table and discuss them. Treating a 0–5 grade as a continuous variable and running ANOVA on it is a statistical error examiners do notice.',
    safety:
      'Standard precautions. The bath is hot.\nIf you use a dye, check it is not a skin sensitiser and that it does not absorb at your analytical wavelength.',
    troubleshooting:
      'No gelation at all — check the fluid first. Weigh fresh calcium chloride dihydrate and make new fluid; deliquesced reagent is the usual cause. Then check the formulation batch record and the gellan concentration.\n\nGelation is instant but the gel breaks into pieces — the formulation is too concentrated, or it was added to the fluid rather than the fluid to it. Add the fluid gently down the wall.\n\nThe gel dissolves within minutes — gellan or mucoadhesive concentration too low. Increase in small steps and retest. Also check that the simulated fluid is not far more dilute than it should be.\n\nTwo observers give different grades — the scale is not written clearly enough, or the end point is ambiguous. Rewrite it with the photographs as references, and have one person grade a whole series.\n\nIt gels with water as readily as with nasal fluid — the gelation is entirely thermal and the gellan is contributing nothing. Either the gellan concentration is too low or it never hydrated. Repeat the hot hydration step properly.\n\nIt gels in the vial before the fluid is added — the formulation is above its gelation temperature in the bath. Measure the gelation temperature again; it is probably below 34 °C, which is too low.',
    otherRefs:
      'Diryak, R. et al. (2018) on gelation kinetics on contact with physiological fluids\nGalgatte, U.C. et al. (2014) for the gelling-capacity grading approach\nÖzkan, B. et al. (2023) and Mikhel, I.B. et al. (2024) for worked examples of the whole characterisation set\nJiao, J. and Zhang, L. (2019) on mucociliary clearance rate — the reason gelation time matters',
    notes:
      'Photograph everything. A row of photographs at 0, 10, 30 and 60 s across four formulations makes a figure that explains the whole formulation argument at a glance, and it costs nothing but discipline.\n\nThe "formulation with water" control is the one that will be asked about in the viva if you leave it out.',
  },
];

export const STABILITY: ProcedureTemplate[] = [
  {
    id: 'stability',
    name: 'Stability study under ICH conditions',
    stage: 'Stability',
    summary: 'Months of waiting, so set it up right the first time. There is no second chance at month zero.',
    duration: 'Six months minimum, with testing at seven time points',
    objective:
      'To establish how the formulation changes on storage, to estimate a shelf life, and to identify which attribute fails first.',
    scope:
      'The optimised formulation in its final container and closure, at long-term and accelerated conditions, with an intermediate condition if the accelerated one shows significant change.\n\nThe one thing you cannot fix later: if you do not test enough attributes at month zero, you have no baseline. Test everything at month zero, even things you think will not change.',
    materials:
      'At least three batches of the optimised formulation if you can make them; one batch with three replicate containers at each time point as a minimum for a master\u2019s project — say which you did\nThe final container and closure, filled as the product would be\nAll reagents for the full test panel',
    equipment:
      'Stability chambers: 25 °C / 60 % relative humidity and 40 °C / 75 % relative humidity, with mapping and calibration records\nRefrigerator at 5 ± 3 °C if that is the intended storage\nPhotostability chamber, or a window-sill setup with a light meter, for the photostability arm\nThe full analytical panel: UV or HPLC, pH meter, viscometer, osmometer, water bath',
    critical:
      'Month zero. Test everything at time zero on the same samples, with the same methods, by the same person. Everything afterwards is a comparison with it.\nEnough containers. Count them before you start: number of time points × number of conditions × number of replicates × a spare for every point. Running out at month six is a disaster that cannot be recovered.\nChamber records. Keep the temperature and humidity logs. An excursion that is recorded can be explained; one that is not recorded invalidates the study.\nOrientation. Store upright and inverted if the closure could be affected, which it can be for a gel.\nThe same analytical method throughout. If you must change the method, bridge it by running both on the same samples at one time point.',
    steps: [
      s(
        'Plan the whole study on paper and count the containers',
        'Conditions: 25 °C/60 % for 12 months (0, 3, 6, 9, 12), 40 °C/75 % for 6 months (0, 1, 2, 3, 6), and 30 °C/65 % as intermediate if needed. Attributes: appearance, clarity, pH, osmolality, viscosity at 25 °C, gelation temperature, gelation time, drug content, degradation products if you have HPLC, preservative content, and microbial quality at the start and end.',
        'Write the full matrix as a table before you fill a single vial. Multiply it out: with 5 time points, 2 conditions, 3 replicates and 2 spares you need 50 containers minimum. Make more than you think.',
        true,
      ),
      s(
        'Fill, close and label the containers',
        'In the final container and closure, with the fill volume the product would have. Label each with the batch, condition, time point and the date it is due to be pulled.',
        'Labelling by due date, not only by time point, saves many mistakes six months later. Keep a master list.',
        true,
      ),
      s(
        'Test month zero completely',
        'Every attribute in the panel, in triplicate, on the day the samples go into the chambers.',
        'Do not shortcut this. A missing month-zero result cannot be generated later.',
        true,
      ),
      s(
        'Load the chambers and record the positions',
        'Note the shelf and position of each set. Check the chamber readings against an independent calibrated logger placed with the samples.',
        'Do not trust the chamber display alone. Put your own logger in with the samples and download it at each pull.',
        true,
      ),
      s(
        'Pull and test on schedule',
        'At each time point, remove the planned containers, let them reach room temperature, and run the full panel the same day.',
        'Test within a day or two of the nominal date and record the actual date. Sitting on the bench for a week before testing adds an uncontrolled condition.',
        true,
      ),
      s(
        'Watch for the attribute that moves first',
        'Plot every attribute against time as you go, do not wait until the end.',
        'The first thing to change in an in situ gel is usually the gelation temperature or the viscosity, not the drug content. Polymers relax, hydrate further, or degrade slowly, and the gel behaviour drifts while the assay still reads 99 %. This is exactly why gelation temperature must be in the stability panel.',
        true,
      ),
      s(
        'Photostability',
        'A separate arm: samples exposed to not less than 1.2 million lux hours of visible light and 200 watt hours per square metre of near-ultraviolet, with a dark control wrapped in foil beside them.',
        'The dark control is what makes it a photostability study rather than a temperature study. Without it, any change could be heat from the lamps.',
        true,
      ),
      s(
        'In-use stability',
        'Open a container, actuate it as a patient would — say twice a day for 28 days — and test at the end. Keep an unopened container from the same batch as the comparator.',
        'For a multi-dose nasal spray this is as important as the shelf stability: it tests the preservative, the closure and whether the actuator clogs. The clogging test from the spray procedure belongs here.',
        true,
      ),
      s(
        'Microbial quality',
        'Total aerobic microbial count, total yeast and mould count, and absence of specified organisms, at the start and the end. Preservative efficacy testing on one batch.',
        'A preserved aqueous nasal product needs its preservative shown to work. If the preservative test fails, the formulation is not viable however good the release data are.',
      ),
      s(
        'Estimate the shelf life',
        'Fit the trend of each attribute against time and find where it crosses the specification limit, with the lower one-sided 95 % confidence limit.',
        'Analysis → Statistics bench → ICH Q1E shelf life in the app does this: it fits the regression, draws the confidence band, and reports the time at which the band crosses the limit. Report the shelf life from the attribute that fails first, not from the drug content alone.',
        true,
      ),
      s(
        'Use the accelerated data properly',
        'If you have assay data at 40 °C and at least two other temperatures, fit the Arrhenius relationship to estimate the activation energy and project the rate at 25 °C.',
        'Analysis → Statistics bench → Arrhenius. Be careful what you claim: Arrhenius extrapolation is sound for a chemical degradation and unsound for a physical change such as polymer relaxation. Say which you are extrapolating.',
      ),
    ],
    acceptance:
      'Appearance, clarity and colour unchanged.\nDrug content within 95–105 % of month zero throughout the long-term condition; no more than 5 % change at the accelerated condition over 6 months.\npH within 0.5 units of month zero.\nGelation temperature within 2 °C of month zero.\nViscosity at the stated shear rate within 20 % of month zero.\nNo individual degradation product above its qualified limit, and total degradation products within the specification.\nPreservative content at least 90 % of label, and preservative efficacy passed.\nMicrobial limits met.\n\nSignificant change at the accelerated condition triggers testing at the intermediate condition — this is an ICH rule, not an option.',
    calculations:
      'Shelf life by ICH Q1E: fit content against time by least squares, compute the one-sided 95 % lower confidence limit of the regression line, and read off where it crosses the lower specification limit. The app does this and draws the figure.\n\nArrhenius: ln k = ln A − Ea/(R·T). Plot ln k against 1/T, and the slope gives the activation energy. Project k at 25 °C from the fitted line.\n\nPercentage of initial = (value at time t / value at month zero) × 100, for every attribute. Plot these together on one chart; the attribute whose line falls fastest is the one that determines the shelf life.',
    safety:
      'Stability chambers are hot and humid and heavy to load. Use a trolley and do not reach to the back of a high shelf.\nThe photostability lamps emit ultraviolet — do not look into them and do not leave the door open.\nLabel the positive control and stressed samples clearly so they are never confused with study samples.',
    troubleshooting:
      'Chamber excursion recorded by the logger — document it immediately: how long, how far out, which samples. A short excursion usually does not invalidate the study, but only if it is recorded and reported.\n\nRan out of containers at month six — nothing can be done. This is why the counting step is first. If it happens, report honestly how many replicates were available at each point.\n\nDrug content stable but the gel will not form any more — a physical change in the polymer. Look at the viscosity and gelation temperature trends together. This is the real stability problem for in situ gels and it is worth a section of the discussion on its own.\n\nViscosity rises steadily over months — continued polymer hydration, or evaporation through the closure. Weigh the containers at each pull: a falling weight means the closure is not tight.\n\npH drifts down — carbon dioxide absorption, or degradation producing acid. Check whether the degradation products also rise.\n\nAccelerated condition shows significant change in the first month — the formulation is not robust. Start the intermediate condition at once, and consider whether the product needs refrigerated storage. A refrigerated nasal gel is acceptable and is sometimes the honest answer.\n\nMicrobial count rises in the in-use samples — the preservative is not working at the concentration used, or it is being bound by the anionic polymer. Benzalkonium chloride and gellan interact; this is a known problem and a real finding.\n\nResults at month three do not fit the trend from months zero and one — before assuming the formulation changed, check the analyst, the instrument calibration and whether a fresh batch of reagent was used. Run a retained month-zero sample alongside if you have one.',
    otherRefs:
      'ICH Q1A (R2), Stability testing of new drug substances and drug products\nICH Q1E, Evaluation of stability data — for the shelf-life estimation\nThe pharmacopoeial requirements for preservative efficacy testing\nKopongpanich, P. et al. (2025) on the stability of nasal spray devices in use',
    notes:
      'Start the stability study as soon as you have an optimised formulation, even if the evaluation work is not finished. Time is the one thing you cannot compress, and a six-month study started in month eight of a twelve-month project will not finish.\n\nIf the project is too short for six months, run three months at the accelerated condition and say exactly that. A clearly limited study honestly reported is worth more than an extrapolation beyond what the data support.\n\nKeep every raw data sheet. A stability study is the part of the thesis most likely to be questioned in detail, and the answer is almost always in the raw numbers.',
  },
];

/** The order the work is normally done in, which is not the order they were written. */
const ORDER = [
  'identity',
  'uv-assay',
  'ph-solubility',
  'compatibility',
  'snf',
  'gellan-gel',
  'poloxamer-gel',
  'combined-gel',
  'physical-checks',
  'gelation-temp',
  'gelling-capacity',
  'rheology',
  'mucoadhesion',
  'release',
  'permeation',
  'ciliotoxicity',
  'spray',
  'stability',
];

/** Everything, in the order they are usually done. */
export function allProcedures(): ProcedureTemplate[] {
  const all = [...PREFORMULATION, ...FORMULATION, ...EVALUATION, ...STABILITY];
  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i === -1 ? ORDER.length : i;
  };
  return [...all].sort((a, b) => rank(a.id) - rank(b.id));
}

export const STAGE_ORDER: ProcedureStage[] = ['Preformulation', 'Formulation', 'Evaluation', 'Stability'];

const today = () => new Date().toISOString().slice(0, 10);

/** One ready-made procedure as a record the Experimental steps section can hold. */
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
