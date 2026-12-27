// The characterisation and assay procedures as a bench walkthrough.
// Same format as bench.ts. Settings are a starting point from the usual
// ranges in the references listed with each procedure; confirm them on your
// own instrument before the first real run.

import type { Step } from '../calc/steps';
import { b } from './bench';
import {
  COMPAT_FOLLOW,
  COMPAT_FTIR,
  COMPAT_GELLAN,
  COMPAT_LIST,
  COMPAT_PULL,
  COMPAT_SET,
  COMPAT_SPECTRA,
  COMPAT_STORE,
  COMPAT_VERDICT,
  COMPAT_ZERO,
  HPLC_ACID,
  HPLC_BALANCE,
  HPLC_FORCED,
  HPLC_LAP,
  HPLC_LIMITS,
  HPLC_OTHER_ARMS,
  HPLC_REPORT,
  HPLC_ROBUST,
  HPLC_SOLUTIONS,
  HPLC_SPECIFICITY,
  HPLC_START,
  HPLC_SUITABILITY,
  IDENTITY_CONTAINER,
  IDENTITY_LOD,
  IDENTITY_SPECTRA,
  IDENTITY_VERDICT,
  ID_FTIR,
  ID_LOOK,
  ID_MELT,
  ID_SOLUBILITY,
  ID_STORE,
  ID_UV_SCAN,
  PHSOL_BUFFERS,
  PHSOL_CURVE,
  PHSOL_EQUIL,
  PHSOL_EXCESS,
  PHSOL_PH,
  PHSOL_SEPARATE,
  PHSOL_SOLID,
  PHSOL_WINDOW,
  UV_ACCURACY,
  UV_CURVE,
  UV_FILTER,
  UV_LAMBDA,
  UV_LIMITS,
  UV_MEDIA,
  UV_PRECISION,
  UV_ROBUST,
  UV_SETUP,
  UV_SPECIFICITY,
  UV_VALID,
} from './captures';


// ---------------------------------------------------------------------------
// Identity and characterisation of the drug substance
// ---------------------------------------------------------------------------

export const IDENTITY_STEPS: Step[] = [
  b({
    do: 'Write down everything about the container before you open it',
    time: '20 min',
    needs: [
      'The sealed drug container with its label',
      'The certificate of analysis and the safety data sheet',
      'A camera',
      'The Materials section of this app',
    ],
    how: [
      'Copy down: chemical name, salt form, supplier, catalogue number, batch number, stated purity, manufacturing date, expiry, storage conditions.',
      'Photograph the label and the seal before you break it.',
      'Attach the certificate of analysis to the material record.',
      'Write the date you first opened it on the container itself.',
    ],
    watch:
      'Make sure the label says sumatriptan succinate and not sumatriptan base. Everything you weigh from now on depends on which one is in the bottle, and the difference is a factor of 1.400.',
    tip: 'Write the base-to-salt factor, × 1.400, on the container in permanent marker. Every weighing from this bottle needs it, and it is the arithmetic most often got wrong at eight in the morning.',
    gate: 'Batch number, purity and the salt form recorded, certificate attached, label photographed.',
    critical: true,
    logs: IDENTITY_CONTAINER,
  }),
  b({
    do: 'Describe what the powder actually looks like',
    logs: ID_LOOK,
    time: '15 min',
    needs: [
      'A clean watch glass and a spatula',
      'White paper, and a lamp',
      'A hand lens or a low-power microscope if you have one',
      'A camera',
    ],
    how: [
      'Tip a small amount onto the watch glass over white paper.',
      'Write down: colour, whether it is a powder or crystals, how fine, whether it clumps, whether it flows off the spatula.',
      'Look at it under the lens and note the crystal shape if you can see one.',
      'Photograph it with something for scale.',
    ],
    tip: 'This takes a quarter of an hour and gives you the baseline that tells you, two years later, whether the material has changed. Nobody regrets having the photograph.',
    gate: 'A written description and a photograph in the material record.',
  }),
  b({
    do: 'Dry a sub-sample and find the loss on drying',
    time: '4 h, mostly waiting',
    needs: [
      'An oven at 105 °C, or a vacuum oven at 60 °C for a heat-sensitive material',
      'Two weighing bottles with lids, dried and cooled in a desiccator',
      'About 1 g of drug, weighed to 0.1 mg',
      'A desiccator with fresh silica gel or phosphorus pentoxide',
      'Tongs, because fingerprints weigh something',
    ],
    how: [
      'Dry the empty weighing bottles for an hour, cool them in the desiccator for 30 min, and weigh them.',
      'Add about 1 g of drug to each and weigh again. Record both to 0.1 mg.',
      'Dry at 105 °C for 2 h with the lids off but beside the bottles.',
      'Cool in the desiccator 30 min with the lids on, then weigh.',
      'Repeat for one more hour and weigh again. Two successive weights within 0.5 mg means it is dry.',
      'Loss on drying as a percentage is the weight lost divided by the starting sample weight, times 100.',
    ],
    detail:
      'You need this number for every weighing afterwards: the mass to weigh is the target mass divided by one minus the loss on drying as a fraction. A 2 % loss means weighing 1.429 g where the formula says 1.400 g.',
    watch:
      'Never weigh a hot bottle. Hot air rising off it makes the balance read light by milligrams, and the error goes straight into every batch you make.',
    tip: 'Put the loss on drying figure into the material record in the app. The batch calculator will then correct your weights for you instead of you remembering to.',
    gate: 'Constant weight reached, loss on drying calculated and entered in the material record.',
    critical: true,
    logs: IDENTITY_LOD,
  }),
  b({
    do: 'Measure the melting point',
    logs: ID_MELT,
    time: '45 min',
    needs: [
      'Melting point apparatus, capillary type',
      'Three glass capillaries sealed at one end',
      'A small amount of dried drug',
      'A glass tube about 50 cm long, to pack the capillaries',
    ],
    how: [
      'Tap the open end of a capillary into the powder, then drop it closed-end first down the long tube onto the bench a few times so the powder packs to 2 to 3 mm.',
      'Run one capillary fast, at 10 °C per minute, to find the approximate melting point.',
      'Run two more slowly, at 1 °C per minute, starting 10 °C below that.',
      'Record the temperature where the first liquid appears and where the last solid disappears. Report both as a range.',
    ],
    detail:
      'Sumatriptan succinate is reported to melt around 165 to 170 °C, usually with decomposition. Expect darkening at the melt.',
    watch:
      'Heating fast gives a melting point several degrees high, because the sample lags behind the block. The fast run is only to find out where to look.',
    tip: 'Write what you saw as well as the temperature — darkening, bubbling, shrinking before melting. A salt that decomposes as it melts gives a range, not a point, and saying so is more honest than quoting one figure.',
    gate: 'A melting range from two slow runs, agreeing within 2 °C, close to the literature value.',
  }),
  b({
    do: 'Run the infrared spectrum',
    logs: ID_FTIR,
    time: '1 h',
    needs: [
      'FTIR spectrometer, with an attenuated-total-reflectance accessory if you have one',
      'For a disc instead: potassium bromide, spectroscopic grade, dried; an agate mortar and pestle; a press and die',
      'Isopropanol and lens tissue, for cleaning the crystal',
      'The reference spectrum from the pharmacopoeia or the certificate',
    ],
    how: [
      'With attenuated total reflectance: clean the crystal with isopropanol, run a background, put a few milligrams of powder on the crystal and lower the pressure arm until the spectrum is strong.',
      'With a disc: grind about 2 mg of drug with 200 mg of dried potassium bromide to a fine even powder, press at the recommended pressure for 2 min, and run it against a blank disc.',
      'Scan 4000 to 400 cm⁻¹ at 4 cm⁻¹ resolution, averaging 32 scans.',
      'Identify and list the main bands with their assignments, and compare them against the reference.',
    ],
    watch:
      'Potassium bromide takes up water fast, and the broad water band near 3400 cm⁻¹ then hides the bands you need. Keep it in the oven and work quickly.',
    tip: 'Save the raw spectrum file, not only the picture. You will want to overlay it with the compatibility spectra later, and you cannot overlay a photograph.',
    gate: 'A spectrum matching the reference in all the main bands, saved as raw data and as an image.',
    critical: true,
  }),
  b({
    do: 'Run the thermogram',
    time: '2 h',
    needs: [
      'Differential scanning calorimeter',
      'Aluminium pans and lids, and the crimping press',
      '3 to 5 mg of drug, weighed to 0.01 mg',
      'Nitrogen, at 50 mL per minute',
      'An indium standard, for the calibration check',
    ],
    how: [
      'Check the calibration with indium: the melting point should come out at 156.6 °C.',
      'Weigh 3 to 5 mg into a pan, crimp the lid on, and prepare an empty crimped pan as the reference.',
      'Heat from 30 to 300 °C at 10 °C per minute under nitrogen.',
      'Record the onset temperature, the peak temperature and the enthalpy of the melting endotherm.',
    ],
    watch:
      'Too much sample broadens the peak and shifts the onset upward. Three to five milligrams, spread flat on the bottom of the pan, not heaped.',
    tip: 'Run a second scan after cooling. If the endotherm does not come back, the material decomposed rather than melted, which matters for everything you do with heat afterwards.',
    gate: 'Indium check within 0.5 °C, a single sharp endotherm, onset and enthalpy recorded.',
    logs: IDENTITY_SPECTRA,
  }),
  b({
    do: 'Record the ultraviolet spectrum and fix the wavelength you will use',
    logs: ID_UV_SCAN,
    time: '1 h',
    needs: [
      'UV spectrophotometer and two matched quartz cells',
      'A 10 µg/mL solution of the drug in distilled water',
      'A second solution at the same concentration in your chosen buffer',
      'Distilled water and buffer, as blanks',
    ],
    how: [
      'Scan the water solution from 200 to 400 nm against a water blank.',
      'Note every maximum. Sumatriptan shows a strong band near 227 nm and a weaker one near 282 nm.',
      'Scan the buffer solution against the buffer blank and see whether the maxima have moved.',
      'Choose the analytical wavelength: the stronger band gives sensitivity, the weaker one gives freedom from interference. Write down which you chose and why.',
    ],
    watch:
      'Below about 220 nm almost everything absorbs, including the buffer, the filter and any trace of solvent. A wavelength chosen for sensitivity alone will cost you specificity later.',
    tip: 'Run the blank placebo at both wavelengths before you decide. If the placebo absorbs at 227 nm but not at 282, the decision has been made for you.',
    gate: 'A scan saved, the maxima listed, and one analytical wavelength chosen with a written reason.',
    critical: true,
  }),
  b({
    do: 'Measure the solubility in the vehicle you will actually use',
    logs: ID_SOLUBILITY,
    time: '24 h, mostly waiting',
    needs: [
      'Four 20 mL glass vials with tight caps',
      'The vehicle: distilled water, your buffer, the gellan vehicle, and simulated nasal fluid',
      '10 mL of each, and enough drug to leave solid undissolved',
      'A shaking water bath at 25 °C, or a roller mixer in an incubator',
      '0.45 µm syringe filters, and the assay',
    ],
    how: [
      'Add drug to 10 mL of each medium until some stays undissolved after swirling — add a little more than that.',
      'Cap, and shake at 25 °C for 24 h.',
      'Check there is still solid at the bottom. If there is not, add more drug and shake another 24 h.',
      'Filter the supernatant at temperature through 0.45 µm, discarding the first 1 mL, dilute, and assay.',
    ],
    watch:
      'If no solid is left you have measured nothing except that the drug dissolved. Excess solid at the end is the whole definition of a saturation solubility.',
    tip: 'Filter with a warmed syringe and filter if the bath is above room temperature. A cold filter crystallises the solution as it passes through and gives a low answer.',
    gate: 'Excess solid still present, a filtered and assayed result for each medium, in mg/mL.',
    critical: true,
  }),
  b({
    do: 'Check the pH of a concentrated solution',
    time: '20 min',
    needs: ['pH meter calibrated this morning', 'A 1 % w/v solution of the drug in distilled water', 'A 25 mL beaker'],
    how: [
      'Dissolve 0.250 g of drug in 25 mL of distilled water.',
      'Measure the pH at a recorded temperature.',
      'Write it down beside the pH of the distilled water itself.',
    ],
    detail:
      'Sumatriptan succinate is the salt of a base with an acid, so a concentrated solution is acidic. Knowing how acidic tells you how much alkali the batch will need and how much the ionic strength will rise when you neutralise it.',
    tip: 'Do this before the first formulation batch, not after. It explains the pH drop you will otherwise be surprised by when the drug goes in.',
    gate: 'The pH of a 1 % solution recorded with its temperature.',
    logs: IDENTITY_VERDICT,
  }),
  b({
    do: 'Store the material properly and finish the record',
    logs: ID_STORE,
    time: '20 min',
    needs: ['A desiccator or a sealed container', 'A dry cupboard, or the refrigerator if the label says so', 'The material record'],
    how: [
      'Close the container tightly, put it where the label says, and note where that is in the record.',
      'Write the date opened on the container and in the record.',
      'Put every result from today into the material record: appearance, loss on drying, melting range, spectra, solubility, pH.',
      'Attach the spectra and the photographs.',
    ],
    tip: 'One complete material record saves you repeating all of this when a batch misbehaves in month eight and the first question is whether the drug changed.',
    gate: 'A complete material record with every result and every file attached.',
  }),
];

// ---------------------------------------------------------------------------
// Ultraviolet assay — building it and validating it
// ---------------------------------------------------------------------------

export const UV_STEPS: Step[] = [
  b({
    do: 'Make the media and check their pH before anything else',
    logs: UV_MEDIA,
    time: '1 h',
    needs: [
      'Distilled or 18.2 MΩ water',
      'Phosphate buffer salts, or the buffer your method specifies',
      'Simulated nasal fluid, made this morning',
      '1 L volumetric flasks, class A',
      'pH meter calibrated this morning',
      '0.45 µm filtration setup',
    ],
    how: [
      'Make each medium to volume and measure its pH.',
      'Adjust to within 0.05 units of the target and record how much acid or alkali it took.',
      'Filter through 0.45 µm and degas if your instrument is sensitive to bubbles.',
      'Label each bottle with the medium, the pH, the date and your initials.',
    ],
    watch:
      'A medium whose pH is half a unit out shifts the spectrum and the absorptivity, and every number afterwards inherits the error invisibly.',
    gate: 'Each medium at its target pH ± 0.05, filtered, labelled and dated.',
  }),
  b({
    do: 'Make the stock solution, correctly corrected',
    time: '30 min',
    needs: [
      'Sumatriptan succinate reference standard, dried',
      '100 mL class A volumetric flask',
      'Analytical balance 0.1 mg',
      'The loss-on-drying figure and the purity from the certificate',
      'An amber flask or foil, because the stock will be kept',
    ],
    how: [
      'Decide the stock concentration. 100 µg/mL as the base is a convenient one.',
      'Work out the weight: 10 mg of base in 100 mL is 14.0 mg of sumatriptan succinate; divide by the purity as a fraction and by one minus the loss on drying.',
      'Weigh it, record the exact weight, dissolve in about 70 mL of medium, and make to 100 mL.',
      'Label with the concentration expressed as base, the medium, the date and the time.',
    ],
    detail:
      'Always say whether a concentration is as the base or as the salt. Half the inconsistencies in this literature come from a figure quoted without saying which.',
    watch:
      'Correcting for purity but not for loss on drying, or the other way round, gives an error of a per cent or two in everything. Apply both, every time, and write both factors on the flask label.',
    tip: 'Let the app do it: Calculators → Salt factor applies the base-to-salt conversion, the purity and the loss on drying in one step and shows the working for your notebook.',
    gate: 'A stock of known concentration, corrected for purity and loss on drying, labelled as base or salt.',
    critical: true,
    logs: UV_SETUP,
  }),
  b({
    do: 'Make an intermediate dilution and confirm the maximum',
    logs: UV_LAMBDA,
    time: '30 min',
    needs: ['The stock', 'A 100 mL volumetric flask', 'Pipettes', 'The spectrophotometer and matched quartz cells'],
    how: [
      'Dilute the stock to about 10 µg/mL in the medium.',
      'Scan from 200 to 400 nm against the medium as the blank.',
      'Confirm the maximum is where it was in the characterisation work.',
      'Fix the analytical wavelength and write it into the method.',
    ],
    watch:
      'Quartz cells, not plastic and not glass. Ordinary glass absorbs below about 320 nm and will give you a flat line where the peak should be.',
    tip: 'Mark the front face of each quartz cell and always put it in the same way round. Matched cells are only matched in one orientation.',
    gate: 'The maximum confirmed within 2 nm of the characterisation value, and the wavelength fixed.',
  }),
  b({
    do: 'Build the calibration curve',
    time: '2 h',
    needs: [
      'The stock solution',
      'Six 25 mL volumetric flasks',
      'Pipettes 100 to 5000 µL',
      'The spectrophotometer, warmed up 30 min',
    ],
    how: [
      'Make six levels spanning 50 to 150 % of the concentration you will actually measure — for example 2, 4, 6, 8, 10 and 12 µg/mL.',
      'Read each three times against the medium blank, in randomised order.',
      'Plot absorbance against concentration and fit a straight line.',
      'Check the coefficient of determination is at least 0.999, that the intercept is not significantly different from zero, and that the residuals scatter rather than curve.',
    ],
    watch:
      'Keep every absorbance below about 1.0. Above that the detector is no longer linear and the curve bends, and a bent curve fitted with a straight line reads low at the top.',
    tip: 'Look at the residual plot, not just at the coefficient of determination. A curve with r² of 0.9995 can still be visibly bent, and the residual plot shows it immediately.',
    gate: 'r² ≥ 0.999, intercept not significant, residuals random, all absorbances below 1.0.',
    critical: true,
    logs: UV_CURVE,
  }),
  b({
    do: 'Prove the accuracy by recovering drug from the real placebo',
    logs: UV_ACCURACY,
    time: '3 h',
    needs: [
      'Placebo: the full vehicle with gellan, mannitol and DDM, but no drug',
      'The stock solution',
      'Nine 25 mL volumetric flasks, three at each of three levels',
      '0.45 µm filters',
    ],
    how: [
      'Spike the placebo with drug at 80, 100 and 120 % of the working concentration, three samples at each level.',
      'Carry every one through the whole sample preparation: dilution, sonication, filtration, discarding the first 1 mL.',
      'Assay them against the curve.',
      'Calculate recovery as found divided by added, times 100, for all nine.',
    ],
    watch:
      'Spiking a solvent instead of the real placebo proves nothing. The whole point is that the other ingredients are present and could interfere.',
    tip: 'If recovery is consistently low by the same few per cent at all three levels, suspect the filter before you suspect the method. Filter a standard and compare it with the unfiltered standard.',
    gate: 'Mean recovery between 98 and 102 % at each level, relative standard deviation under 2 %.',
    critical: true,
  }),
  b({
    do: 'Measure the precision, both kinds',
    logs: UV_PRECISION,
    time: '2 days',
    needs: ['Six independently prepared samples at the working concentration', 'A second analyst, or a second day and a second instrument'],
    how: [
      'Prepare six samples independently, from weighing onward, and assay them on the same day: that is repeatability.',
      'Repeat on a different day, ideally with a different analyst or instrument: that is intermediate precision.',
      'Calculate the relative standard deviation of each set and of the twelve together.',
    ],
    watch:
      'Six readings of one solution is not precision; it is instrument noise. Each sample must be weighed and prepared separately.',
    gate: 'Repeatability relative standard deviation under 2 %, intermediate precision under 3 %.',
  }),
  b({
    do: 'Prove specificity against the placebo, with the enhancer in it',
    logs: UV_SPECIFICITY,
    time: '1 h',
    needs: ['Placebo at the same dilution as a sample', 'A standard', 'A spiked placebo', 'The spectrophotometer'],
    how: [
      'Scan the placebo alone from 200 to 400 nm against the medium.',
      'Read its absorbance at the analytical wavelength.',
      'Compare it with the absorbance of the working standard.',
      'Overlay the three scans: placebo, standard, spiked placebo.',
    ],
    detail:
      'The placebo contribution should be under 2 % of the standard’s absorbance. If it is more, either move the wavelength or matrix-match the standards.',
    watch:
      'DDM and gellan both absorb at short wavelengths. This is the step that decides whether the strong 227 nm band is usable at all, and it is better to find out now.',
    gate: 'Placebo absorbance under 2 % of the standard at the analytical wavelength, with the overlay saved.',
    critical: true,
  }),
  b({
    do: 'Prove the filter does not take the drug',
    logs: UV_FILTER,
    time: '45 min',
    needs: ['A standard at the working concentration', '0.45 µm syringe filters, the type you use for samples', 'Three clean vials'],
    how: [
      'Read the unfiltered standard.',
      'Filter the same standard and collect three fractions: the first 1 mL, the next 1 mL, and the rest.',
      'Read all three.',
      'Compare each with the unfiltered reading.',
    ],
    detail:
      'If the first millilitre reads low and the later fractions read right, the membrane is adsorbing drug until it saturates. Discarding the first millilitre then fixes it, and you have proved that it does.',
    tip: 'Test the membrane type you actually use. Nylon, cellulose acetate and polyvinylidene fluoride behave quite differently with a basic drug, and swapping brands mid-study silently changes your results.',
    gate: 'Later fractions within 2 % of the unfiltered standard, with a stated discard volume.',
  }),
  b({
    do: 'Determine the detection and quantitation limits',
    logs: UV_LIMITS,
    time: '1 h at a desk, with the curve data',
    needs: ['The calibration data from at least three curves', 'A spreadsheet, or Calculators → Validation in this app'],
    how: [
      'Take the standard deviation of the response and the slope of the curve.',
      'The detection limit is 3.3 times the standard deviation divided by the slope.',
      'The quantitation limit is 10 times the standard deviation divided by the slope.',
      'Then prepare a solution at the quantitation limit and measure it six times to confirm the precision is acceptable there.',
    ],
    watch:
      'A limit calculated and never confirmed experimentally is a number, not a limit. The confirmation run is short and it is what makes the figure defensible.',
    gate: 'Calculated limits, confirmed by six measurements at the quantitation limit with a relative standard deviation under 10 %.',
  }),
  b({
    do: 'Test the robustness, and how long a solution lasts',
    logs: UV_ROBUST,
    time: '1 day',
    needs: ['Standards and samples', 'The ability to change pH, wavelength and temperature slightly', 'A refrigerator and the bench'],
    how: [
      'Change the pH of the medium by ± 0.2 units and reassay.',
      'Change the wavelength by ± 2 nm and reassay.',
      'Let the solutions stand at room temperature and in the refrigerator and reassay at 6, 24 and 48 h.',
      'Record the percentage change at each condition.',
    ],
    detail:
      'The solution stability result is what sets your rule for how long a prepared sample may wait before it is read. Write the rule into the method.',
    tip: 'Small deliberate changes now save you from unexplained drift later. If a 2 nm shift changes the answer by 5 %, your wavelength is on the side of a peak and should be moved to the top of it.',
    gate: 'Under 2 % change at every robustness condition, and a stated solution stability window.',
  }),
  b({
    do: 'Write the validation report',
    time: 'Half a day',
    needs: ['Every result from this procedure', 'The Writing section of this app'],
    how: [
      'Put each parameter in a table with its acceptance criterion and the result.',
      'Attach the spectra, the curve, the residual plot and the recovery data.',
      'Write the method out as a procedure somebody else could follow, with every volume and setting stated.',
      'Sign and date it, and have your supervisor read it before you use the method for real data.',
    ],
    tip: 'Validate before you generate data, not after. A method validated afterwards cannot rescue results already collected with it.',
    gate: 'A signed, dated report with every parameter passing, approved before any study data is collected.',
    critical: true,
    logs: UV_VALID,
  }),
];

// ---------------------------------------------------------------------------
// pH–solubility profile
// ---------------------------------------------------------------------------

export const PHSOL_STEPS: Step[] = [
  b({
    do: 'Make the buffer series at one ionic strength',
    time: '3 h',
    needs: [
      'Buffer salts: hydrochloric acid and potassium chloride for pH 2, citrate or acetate for 3 to 5, phosphate for 6 to 8',
      'Sodium chloride, to bring every buffer to the same ionic strength, usually 0.15 M',
      'Seven 250 mL volumetric flasks, labelled with their pH',
      'pH meter calibrated this morning with three buffers',
      'Calculators → Buffers in this app',
    ],
    how: [
      'Work out each buffer composition and the sodium chloride needed to bring it to 0.15 M ionic strength.',
      'Make each one to volume, then adjust the pH to the target within 0.05 units.',
      'Record the final pH and the volume of adjusting acid or alkali.',
      'Filter and label each bottle with the pH, the ionic strength and the date.',
    ],
    watch:
      'If the ionic strength changes along the series you are measuring the effect of salt as well as the effect of pH, and the two cannot be separated afterwards. Fix the ionic strength and say what it was.',
    tip: 'Make the whole series in one session from one bottle of each salt. A series made over three weeks has three different answers hidden in it.',
    gate: 'Seven buffers at their target pH ± 0.05, all at the same stated ionic strength.',
    critical: true,
    logs: PHSOL_BUFFERS,
  }),
  b({
    do: 'Add enough drug that some will not dissolve',
    logs: PHSOL_EXCESS,
    time: '1 h',
    needs: ['Seven 20 mL glass vials with tight caps', '10 mL of each buffer', 'The drug, and a spatula'],
    how: [
      'Put 10 mL of each buffer in its labelled vial.',
      'Add drug a little at a time, swirling, until solid stays undissolved after a minute of swirling.',
      'Then add clearly more than that — roughly half as much again.',
      'Cap tightly and write the approximate amount added on the vial.',
    ],
    watch:
      'Sumatriptan succinate is freely soluble, so at low pH you may need a great deal of drug. Budget for it, or run smaller volumes: 5 mL works as well as 10 and uses half the material.',
    gate: 'Visible excess solid in every vial.',
  }),
  b({
    do: 'Equilibrate for long enough, and prove it was long enough',
    logs: PHSOL_EQUIL,
    time: '48 h',
    needs: ['A shaking water bath or roller mixer at 25 ± 0.5 °C, or 37 °C if that is your stated condition', 'The capped vials'],
    how: [
      'Shake all the vials at a constant temperature for 24 h.',
      'Take a sample from two of them, assay it, and put them back.',
      'Shake another 24 h and sample the same two again.',
      'If the two results agree within 2 %, equilibrium is reached. If not, keep going and sample again at 72 h.',
    ],
    watch:
      'Assuming 24 h is enough is the commonest shortcut in solubility work, and it gives low answers. The repeat sample is what turns an assumption into a measurement.',
    tip: 'Record the temperature of the bath every day. Solubility is strongly temperature dependent, and a bath that drifts 3 °C over a weekend puts a visible step in your profile.',
    gate: 'Two successive samplings agreeing within 2 %, at a recorded constant temperature.',
    critical: true,
  }),
  b({
    do: 'Separate the solid at the temperature it equilibrated at',
    logs: PHSOL_SEPARATE,
    time: '1 h',
    needs: [
      'Syringes and 0.45 µm filters, warmed to the bath temperature',
      'A centrifuge, if you have a temperature-controlled one',
      'Clean vials for the filtrate',
    ],
    how: [
      'Take the vial out and immediately draw up the supernatant without disturbing the solid.',
      'Push it through a warmed 0.45 µm filter and discard the first 1 mL.',
      'Collect the rest into a clean vial and dilute it straight away.',
      'If you centrifuge instead, do it at the same temperature and take the supernatant with a pipette, not by pouring.',
    ],
    watch:
      'A cold filter or a cold syringe crystallises the solution as it passes and gives a result that is too low. Warm both, and work fast.',
    tip: 'Dilute immediately, while it is still warm. A saturated solution sitting in a tube at room temperature is a saturated solution that is crystallising.',
    gate: 'Clear filtrate, no solid carried over, diluted immediately.',
  }),
  b({
    do: 'Measure the pH of the supernatant, not of the buffer',
    logs: PHSOL_PH,
    time: '30 min',
    needs: ['pH meter', 'A little of each supernatant', 'Small beakers'],
    how: [
      'Measure the pH of each saturated supernatant after equilibration.',
      'Write it beside the nominal pH of the buffer.',
      'Use the measured value, not the nominal one, when you plot the profile.',
    ],
    detail:
      'Dissolving a lot of a salt of a base shifts the pH of a weak buffer. The point on the graph belongs at the pH the solution actually had, not the pH you intended.',
    watch:
      'A profile plotted against nominal pH, when the real pH moved by half a unit, has its most interesting feature in the wrong place.',
    gate: 'A measured final pH for every vial, used for the plot.',
    critical: true,
  }),
  b({
    do: 'Dilute and assay',
    time: '3 h',
    needs: ['The validated assay and a fresh standard curve', 'Volumetric flasks for serial dilutions'],
    how: [
      'Dilute each filtrate into the linear range of the method. At low pH that may be a thousandfold, so dilute in two or three steps rather than one.',
      'Assay every sample in triplicate against a curve made today.',
      'Work the result back through every dilution factor, carefully, and have someone check the arithmetic.',
    ],
    watch:
      'A single large dilution multiplies any pipetting error by the whole dilution factor. Two or three moderate steps with volumetric glassware are far more accurate than one heroic one.',
    tip: 'Write the dilution chain out as a line of multiplications in the record. Nothing in this project is miscalculated more often than a serial dilution worked back in your head.',
    gate: 'Triplicate assays in the linear range, with the dilution chain written out.',
    logs: PHSOL_CURVE,
  }),
  b({
    do: 'Plot the profile and read the formulation window off it',
    time: '1 h',
    needs: ['All the results', 'The Analysis section of this app'],
    how: [
      'Plot solubility in mg/mL against the measured pH, with the concentration on a logarithmic axis.',
      'Mark the pH range you can formulate in, which for a nasal product is roughly 4.5 to 6.5.',
      'Mark the concentration your dose needs.',
      'Read off the margin: how far above your needed concentration the solubility is across the whole window.',
    ],
    tip: 'Draw the horizontal line for the dose concentration on the graph itself. Where that line comes close to the curve is where your formulation will crystallise in the refrigerator, and seeing it drawn makes that obvious.',
    gate: 'A plotted profile with the formulation window and the dose concentration both marked.',
    logs: PHSOL_WINDOW,
  }),
  b({
    do: 'Look at the solid that was left behind',
    time: '2 h',
    needs: ['The residual solid from the extremes of pH', 'A filter funnel and paper', 'The FTIR, and the DSC if available'],
    how: [
      'Filter off the residual solid from the lowest and highest pH vials and let it dry.',
      'Run its infrared spectrum and compare it with the starting material.',
      'Run a thermogram if you have the instrument.',
      'If either differs, the solid form changed during equilibration and the solubility you measured belongs to the new form, not the old.',
    ],
    watch:
      'This step is almost always skipped and it is the one that invalidates solubility data. A salt that converts to the free base at high pH gives you the solubility of the base while you believe you measured the salt.',
    tip: 'Even a single infrared spectrum of the residue at the two extremes is enough to show you looked, and it is a strong sentence in the thesis.',
    gate: 'Residual solid at the extremes confirmed unchanged, or the change identified and reported.',
    critical: true,
    logs: PHSOL_SOLID,
  }),
];

// ---------------------------------------------------------------------------
// Drug–excipient compatibility
// ---------------------------------------------------------------------------

export const COMPAT_STEPS: Step[] = [
  b({
    do: 'Write the whole sample list down before you weigh anything',
    logs: COMPAT_LIST,
    time: '45 min at a desk',
    needs: ['Your notebook', 'The list of excipients you will use', 'Labels for every vial'],
    how: [
      'List the samples: drug alone; each excipient alone; drug with gellan 1:1; drug with mannitol 1:1; drug with DDM 1:1; and a mixture of all of them in the ratio the formula uses.',
      'Double the list, because every sample needs a time-zero set and a stressed set.',
      'Write the storage condition: 40 °C and 75 % relative humidity for four weeks is the usual accelerated condition.',
      'Number every vial and write the number on the label before you weigh.',
    ],
    detail:
      'A 1:1 mixture is deliberately unrealistic. It exaggerates any interaction so that it shows up in weeks rather than years, which is the entire point of the test.',
    watch:
      'Without the single components stored alongside, you cannot tell a real interaction from the drug simply degrading on its own. The controls are not optional.',
    gate: 'A written, numbered sample list with both sets and the storage condition stated.',
    critical: true,
  }),
  b({
    do: 'Prepare the binary mixtures',
    time: '2 h',
    needs: [
      'Agate mortar and pestle, cleaned between every mixture',
      'Analytical balance 0.1 mg',
      'Clear glass vials with aluminium-lined caps, 10 mL',
      'A spatula, and lens tissue for cleaning',
    ],
    how: [
      'Weigh 200 mg of drug and 200 mg of excipient for each 1:1 mixture.',
      'Mix them in the mortar with light geometric dilution — small amounts, folded together — and no grinding.',
      'Transfer to a labelled vial, cap it tightly, and clean the mortar thoroughly before the next mixture.',
      'Prepare each mixture twice: one vial for time zero and one for the chamber.',
    ],
    watch:
      'Grinding puts energy into the sample and can itself cause a change, which you would then read as an incompatibility. Fold the powders together; do not grind them.',
    tip: 'Clean the mortar with water, then alcohol, then dry it, between mixtures. A trace of the previous excipient is enough to confuse an infrared spectrum.',
    gate: 'Each mixture prepared in duplicate, mixed not ground, in tightly capped labelled vials.',
    logs: COMPAT_SET,
  }),
  b({
    do: 'Analyse the time-zero set fully',
    logs: COMPAT_ZERO,
    time: '1 day',
    needs: ['FTIR, DSC, and the assay', 'The time-zero vials', 'Somewhere to save the raw data files'],
    how: [
      'Photograph every sample.',
      'Run the infrared spectrum of every sample and save the raw file.',
      'Run a thermogram of every sample.',
      'Assay the drug content of the mixtures containing drug.',
      'File everything under the vial number.',
    ],
    watch:
      'Analyse time zero before the chamber set goes in, not afterwards from memory. Without a true baseline, the four-week spectra tell you nothing.',
    tip: 'Save raw spectra, not pictures. You will need to overlay them, and that is impossible from an image.',
    gate: 'A complete time-zero data set, saved as raw files, for every sample.',
    critical: true,
  }),
  b({
    do: 'Put the second set into the chamber',
    logs: COMPAT_STORE,
    time: '30 min, then four weeks',
    needs: [
      'A stability chamber at 40 ± 2 °C and 75 ± 5 % relative humidity',
      'Or: an oven at 40 °C with a desiccator containing saturated sodium chloride solution, which holds 75 % humidity',
      'A rack, and a record sheet on the chamber door',
    ],
    how: [
      'Put the vials in the chamber and write the date and time on the sheet.',
      'Decide the pull points: two weeks and four weeks is usual.',
      'Record the chamber temperature and humidity every working day.',
      'Loosen the caps if you want humidity to reach the sample, and tighten them if you do not — and say which you did.',
    ],
    detail:
      'A saturated sodium chloride solution in a closed desiccator sits at about 75 % relative humidity at 40 °C. It is the standard improvisation when there is no chamber, and it works.',
    watch:
      'Capped or uncapped is a real difference in result, not a detail. Capped tests chemical interaction; uncapped tests it in the presence of moisture. Choose, write it down, and keep it the same for every vial.',
    gate: 'Samples in at a recorded date and time, with a daily temperature and humidity log started.',
  }),
  b({
    do: 'Analyse the stored set exactly as you analysed time zero',
    time: '1 day',
    needs: ['The same instruments and the same settings', 'The stored vials', 'The time-zero files, for comparison'],
    how: [
      'Photograph each vial before you open it, and note caking, colour change, liquefaction or any smell.',
      'Run the infrared spectra at the same resolution and the same number of scans.',
      'Run the thermograms at the same heating rate.',
      'Assay the drug content and compare with time zero.',
    ],
    watch:
      'Changing an instrument setting between time zero and four weeks makes the comparison worthless. Write the settings into the method and use exactly those.',
    tip: 'A photograph of a caked or discoloured vial is often the clearest evidence of all, and it needs no instrument.',
    gate: 'A complete four-week data set at identical settings, with photographs.',
    logs: COMPAT_PULL,
  }),
  b({
    do: 'Compare the infrared spectra properly, not by glancing at them',
    logs: COMPAT_FTIR,
    time: '2 h',
    needs: ['The raw spectra', 'Software that can overlay them', 'A list of the drug’s characteristic bands'],
    how: [
      'Overlay the drug alone at time zero, the drug alone at four weeks, the mixture at time zero and the mixture at four weeks.',
      'Look at each characteristic band in turn: has it shifted, broadened, weakened, or gone?',
      'Make a table of band positions in wavenumbers for all four.',
      'Remember that a simple physical mixture shows the sum of the two spectra. Only a shift or a disappearance is evidence of interaction.',
    ],
    watch:
      'Overlapping bands from the excipient are not an interaction. Gellan has broad bands across much of the fingerprint region, and they will cover parts of the drug spectrum without anything having reacted.',
    tip: 'Make the table of wavenumbers rather than relying on the picture. Reviewers ask for numbers, and "no significant shift" is only convincing with the numbers beside it.',
    gate: 'A band-position table for all four spectra, with any shift of more than about 10 cm⁻¹ flagged.',
    critical: true,
  }),
  b({
    do: 'Compare the thermograms properly too',
    time: '2 h',
    needs: ['The thermogram files', 'Software for overlaying them'],
    how: [
      'Overlay the drug alone and the mixture, at time zero and at four weeks.',
      'Record the onset, the peak and the enthalpy of the drug endotherm in each.',
      'A peak that has shifted by only a degree or two, or shrunk roughly in proportion to the dilution, is normal.',
      'A peak that has disappeared, split, or moved by more than a few degrees needs following up.',
    ],
    watch:
      'The drug endotherm in a 1:1 mixture is necessarily about half the size: there is half as much drug. A smaller peak is dilution, not degradation.',
    tip: 'Eutectic melting — a new lower-temperature peak — is common in physical mixtures and is not the same as a chemical incompatibility. Say which you think it is, and why.',
    gate: 'Onset, peak and enthalpy tabulated for every thermogram, with changes interpreted in writing.',
    logs: COMPAT_SPECTRA,
  }),
  b({
    do: 'Follow up anything suspicious with the assay',
    logs: COMPAT_FOLLOW,
    time: '1 day',
    needs: ['The stability-indicating HPLC method', 'The suspicious mixtures', 'Extraction solvent'],
    how: [
      'Extract the drug from the suspicious mixtures quantitatively and assay by HPLC.',
      'Look at the chromatogram for new peaks as well as at the drug content.',
      'Compare the total impurity with the time-zero chromatogram.',
      'Only now decide whether there is a real incompatibility.',
    ],
    detail:
      'Spectroscopy and calorimetry tell you something changed; only a stability-indicating assay tells you whether drug was lost and what it turned into.',
    tip: 'A shifted infrared band with no loss on assay is usually hydrogen bonding, not degradation — worth describing, not worth rejecting an excipient over.',
    gate: 'Assay and chromatogram for every flagged mixture, with a written conclusion.',
  }),
  b({
    do: 'Pay particular attention to the drug with the gellan',
    logs: COMPAT_GELLAN,
    time: 'Included above, but think about it separately',
    needs: ['The drug and gellan results', 'The structures of both'],
    how: [
      'Remember that sumatriptan is a base and carries a positive charge at formulation pH, while gellan is an anionic polysaccharide.',
      'Expect some electrostatic interaction; that is not a fault, and in a sustained-release sense it may be useful.',
      'Look specifically for a shift in the carboxylate band of the gellan near 1600 cm⁻¹ and in the amine bands of the drug.',
      'Check whether the interaction changes how much drug is released, by comparing the release profile with and without gellan.',
    ],
    watch:
      'An ionic interaction here is expected and is worth a paragraph of discussion. The failure mode would be precipitation of a drug–polymer complex, and that you would have seen as haze in the incorporation trials.',
    tip: 'Frame it positively and accurately: an electrostatic interaction between a cationic drug and an anionic polymer is a plausible part of the release mechanism, and your release data can test that.',
    gate: 'The drug–gellan interaction described, with the evidence, and its consequences for release stated.',
  }),
  b({
    do: 'Write it up as one table',
    time: '2 h',
    needs: ['Every result', 'The Writing section'],
    how: [
      'Make a table with one row per sample: appearance, infrared conclusion, thermal conclusion, assay, and a verdict.',
      'Attach the spectral overlays and the thermogram overlays as figures.',
      'Write one sentence per excipient saying whether it is compatible and on what evidence.',
      'State the storage condition and duration at the top of the table.',
    ],
    tip: 'One table and two overlay figures is the whole compatibility section of the thesis. Build the table as you go rather than at the end.',
    gate: 'A complete compatibility table with a verdict for every excipient.',
    logs: COMPAT_VERDICT,
  }),
];

// ---------------------------------------------------------------------------
// Stability-indicating HPLC assay
// ---------------------------------------------------------------------------

export const HPLC_STEPS: Step[] = [
  b({
    do: 'Start from the compendial conditions, not from a blank page',
    logs: HPLC_START,
    time: '2 h at a desk',
    needs: [
      'The pharmacopoeial monograph for sumatriptan succinate, if your library has it',
      'The column you have, and its certificate',
      'HPLC grade acetonitrile and methanol, buffer salts, and 18.2 MΩ water',
    ],
    how: [
      'Write out the starting conditions: a C18 column, 250 × 4.6 mm, 5 µm; a phosphate buffer and acetonitrile mobile phase; 1.0 mL per minute; detection at 282 nm; 20 µL injected; column at 30 °C.',
      'Check what you actually have against that list and write down every difference.',
      'Adjust the organic proportion to bring the drug out with a retention factor between about 2 and 8 — too early and it runs with the solvent front, too late and the run is long and the peak is broad.',
      'Record the final conditions in full before you run a single sample.',
    ],
    watch:
      'A method copied from a paper and run on a different column is a different method. Expect to adjust the organic proportion, and expect that to be normal rather than a failure.',
    tip: 'Detection at 282 nm rather than 227 nm costs sensitivity but buys enormous freedom from excipient and mobile-phase interference. For a stability-indicating method that trade is usually worth it.',
    gate: 'Written starting conditions, a retention factor between 2 and 8, and every deviation from the monograph recorded.',
    critical: true,
  }),
  b({
    do: 'Establish system suitability before anything else',
    time: '2 h',
    needs: [
      'A working standard at the assay concentration',
      'A freshly filtered and degassed mobile phase',
      'The column equilibrated for at least 30 min at the running flow',
    ],
    how: [
      'Inject the standard five times.',
      'Calculate: relative standard deviation of the peak area, tailing factor, theoretical plates, and the retention time drift.',
      'Set the criteria: area relative standard deviation under 2 %, tailing under 2.0, plates above 2000, retention time stable within 2 %.',
      'Write these criteria into the method and check them at the start of every run from now on.',
    ],
    watch:
      'A column that has not equilibrated gives a drifting retention time that looks like a real change in the sample. Thirty minutes at the running flow, minimum, before the first injection that counts.',
    tip: 'Keep a system suitability log. When the plate count starts falling week by week, the column is dying, and you will want to know that before the middle of a stability study.',
    gate: 'All five system suitability criteria met and written into the method.',
    critical: true,
    logs: HPLC_SUITABILITY,
  }),
  b({
    do: 'Prepare the standards and the sample solution',
    logs: HPLC_SOLUTIONS,
    time: '2 h',
    needs: [
      'Reference standard, corrected for purity and loss on drying',
      'Volumetric glassware, class A',
      'Mobile phase or a diluent that matches it',
      '0.45 µm filters and autosampler vials',
    ],
    how: [
      'Make a stock standard, then dilute to the assay concentration — about 100 µg/mL is a convenient figure.',
      'Prepare the sample by diluting a weighed amount of formulation into the same diluent, sonicating 15 min, and filtering through 0.45 µm with the first 1 mL discarded.',
      'Dissolve the sample in a diluent of the same or weaker strength than the mobile phase, never stronger.',
      'Fill the autosampler vials with no bubble under the septum.',
    ],
    watch:
      'A sample dissolved in a solvent stronger than the mobile phase gives a split or fronting peak, because the plug of strong solvent pushes the drug down the column ahead of the mobile phase. The diluent must be the same strength or weaker.',
    tip: 'Filter into the autosampler vial directly rather than into a beaker and then transferring. Every transfer is a chance to lose or contaminate.',
    gate: 'A clean, sharp, symmetrical peak from both the standard and the sample.',
  }),
  b({
    do: 'Force the degradation in acid',
    logs: HPLC_ACID,
    time: '1 day',
    needs: [
      '0.1 M hydrochloric acid',
      '0.1 M sodium hydroxide, for neutralising',
      'A water bath or heating block at 60 °C',
      'Stoppered tubes, and volumetric flasks for making up',
      'A control: drug in water, treated the same way',
    ],
    how: [
      'Mix drug solution with an equal volume of 0.1 M hydrochloric acid and hold at 60 °C.',
      'Take samples at 1, 2 and 4 h.',
      'Neutralise each sample with an equal amount of 0.1 M sodium hydroxide immediately, then make to volume and inject.',
      'Aim for 5 to 20 % degradation — not more.',
    ],
    detail:
      'Over-degrading is the usual mistake. A sample degraded by 80 % has gone to secondary products that would never appear on a real shelf, and it tells you nothing about your product.',
    watch:
      'Neutralise before injection or you will damage the column, and a silica-based C18 does not survive strong acid or alkali for long.',
    tip: 'If 4 h at 60 °C gives nothing, that is a result worth reporting: sumatriptan is reasonably acid stable. Escalate stepwise — 1 M, then 70 °C — and report what it took.',
    gate: 'Between 5 and 20 % loss, with the degradation peaks separated from the drug peak.',
    critical: true,
  }),
  b({
    do: 'Force the degradation the other four ways',
    logs: HPLC_OTHER_ARMS,
    time: '1 week',
    needs: [
      '0.1 M sodium hydroxide, and acid to neutralise',
      '3 % hydrogen peroxide',
      'An oven at 80 °C',
      'A photostability cabinet, or a window sill with a light meter and a foil-wrapped control',
      'Stoppered tubes and volumetric flasks',
    ],
    how: [
      'Alkali: equal volume of 0.1 M sodium hydroxide at 60 °C, sampled at 1, 2 and 4 h, neutralised immediately.',
      'Oxidation: 3 % hydrogen peroxide at room temperature, sampled at 6 and 24 h, kept out of the light.',
      'Dry heat: solid drug in an open dish at 80 °C for 48 h, then dissolved and injected.',
      'Light: solution and solid exposed to not less than 1.2 million lux hours of visible light and 200 watt hours per square metre of ultraviolet, with an identical foil-wrapped control beside it.',
    ],
    watch:
      'The foil-wrapped dark control is what makes the photostability arm interpretable. Without it you cannot separate the effect of light from the effect of the warmth of the lamp.',
    tip: 'Run all the stress arms in the same week and inject them in the same sequence. Comparing arms degraded in different months on different columns is not a comparison.',
    gate: '5 to 20 % loss in each arm, or a stated conclusion that the drug is stable to that stress, with the conditions escalated and recorded.',
  }),
  b({
    do: 'Show the method really is stability-indicating',
    time: '1 day',
    needs: ['All the stressed samples', 'A photodiode array detector, if you have one', 'The chromatography software’s peak purity tool'],
    how: [
      'Inject every stressed sample and check that each degradation peak is separated from the drug peak with a resolution above 2.0.',
      'Run peak purity on the drug peak in every stressed sample with the diode array detector.',
      'Check the purity angle is below the purity threshold in all of them.',
      'Also compare the spectrum at the upslope, apex and downslope of the drug peak.',
    ],
    detail:
      'Peak purity is the evidence that no degradation product is hiding underneath the drug peak. Without it, a clean-looking chromatogram proves nothing.',
    watch:
      'If you have no diode array detector, say so plainly and show separation by resolution and by the retention of known degradants instead. State the limitation; do not claim purity you did not measure.',
    gate: 'Resolution above 2.0 for every degradation peak and a passing peak purity, or the limitation stated.',
    critical: true,
    logs: HPLC_FORCED,
  }),
  b({
    do: 'Check the mass balance of every stress arm',
    logs: HPLC_BALANCE,
    time: '2 h at a desk',
    needs: ['The chromatograms and their integration', 'A spreadsheet'],
    how: [
      'For each arm, add the remaining drug as a percentage to the total of the degradation products as a percentage.',
      'The total should come to between 95 and 105 %.',
      'If it does not, something is not being detected: a product that does not absorb at your wavelength, one that has not come off the column, or one that was volatile.',
      'Investigate at a second wavelength or with a longer run before you accept the arm.',
    ],
    tip: 'Mass balance is the question an examiner asks about forced degradation, and the one most theses cannot answer. Calculating it takes an afternoon.',
    gate: 'Mass balance between 95 and 105 % in every arm, or an explanation.',
  }),
  b({
    do: 'Prove specificity against the formulation itself',
    logs: HPLC_SPECIFICITY,
    time: '1 day',
    needs: ['Placebo with gellan, mannitol and DDM', 'The formulation', 'A spiked placebo', 'A blank diluent injection'],
    how: [
      'Inject the blank diluent, the placebo, the standard, the formulation and the spiked placebo.',
      'Check that nothing from the placebo appears at the drug retention time.',
      'Check that the gellan does not accumulate on the column — watch the back pressure across the sequence.',
      'Overlay all five chromatograms as a figure.',
    ],
    watch:
      'Injecting a gellan solution onto an HPLC column without diluting and filtering it carefully will block the frit. Dilute well, filter at 0.45 µm, and watch the pressure.',
    tip: 'Use a guard column for all formulation work. It costs a fraction of an analytical column and it is the only thing between a polysaccharide and your most expensive consumable.',
    gate: 'No placebo peak at the drug retention time, stable back pressure, overlay saved.',
    critical: true,
  }),
  b({
    do: 'Run the linearity, accuracy and precision',
    logs: HPLC_LAP,
    time: '3 days',
    needs: ['Standards across 50 to 150 % of the assay concentration', 'Placebo for spiking', 'A second day and ideally a second analyst'],
    how: [
      'Linearity: six levels in triplicate, plotted, with r² at or above 0.999, a non-significant intercept and random residuals.',
      'Accuracy: spike the placebo at 80, 100 and 120 %, three each, and recover 98 to 102 %.',
      'Repeatability: six independent preparations on one day, relative standard deviation under 2 %.',
      'Intermediate precision: repeat on another day or with another analyst, under 3 %.',
    ],
    tip: 'Randomise the injection order within each set. A sequence run in rising order hides carry-over completely, and carry-over is exactly what you want to find.',
    gate: 'All four parameters inside their acceptance criteria.',
  }),
  b({
    do: 'Set the limits for the related substances',
    time: '1 day',
    needs: ['A degraded sample with a known product', 'Dilutions of it down to the noise'],
    how: [
      'Dilute a degradation product down until the signal-to-noise ratio is about 3: that is the detection limit.',
      'Dilute to a signal-to-noise ratio of about 10: that is the quantitation limit.',
      'Confirm the quantitation limit by injecting it six times and checking the relative standard deviation.',
      'Express both as a percentage of the assay concentration, because that is how an impurity limit is written.',
    ],
    watch:
      'Impurity limits expressed in µg/mL mean nothing to a reader. Express them as a percentage of the nominal drug concentration.',
    gate: 'Detection and quantitation limits for the related substances, confirmed and expressed as a percentage.',
    logs: HPLC_LIMITS,
  }),
  b({
    do: 'Test the robustness and the solution stability',
    logs: HPLC_ROBUST,
    time: '2 days',
    needs: ['The ability to vary flow, organic proportion, pH and column temperature', 'Standards and samples', 'A refrigerator'],
    how: [
      'Vary the flow by ± 0.1 mL/min, the organic proportion by ± 2 %, the mobile phase pH by ± 0.2 and the column temperature by ± 5 °C, one at a time.',
      'Check system suitability still passes at every condition.',
      'Keep standards and samples at room temperature and in the refrigerator and reinject at 6, 24 and 48 h.',
      'State how long a prepared solution may be kept, and where.',
    ],
    tip: 'If a 2 % change in organic proportion moves the retention time dramatically, your method sits on a cliff. Move it to a flatter place now rather than fighting it for two years.',
    gate: 'System suitability passing at every robustness condition, and a stated solution stability window.',
  }),
  b({
    do: 'Write the validation report and have it approved',
    logs: HPLC_REPORT,
    time: 'One day',
    needs: ['Every result', 'The Writing section', 'Your supervisor'],
    how: [
      'Tabulate every parameter against its acceptance criterion.',
      'Attach the chromatograms: blank, placebo, standard, sample, and every stress arm.',
      'Write the method so that somebody else could run it from the report alone.',
      'Sign and date it and have your supervisor approve it before you use the method for study data.',
    ],
    watch:
      'Do the forced degradation before the validation, not after. There is no sense in validating a method that turns out not to separate a degradation product.',
    gate: 'A signed, approved report with every parameter passing.',
    critical: true,
  }),
];
