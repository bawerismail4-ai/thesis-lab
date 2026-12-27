// The evaluation procedures written out as a bench walkthrough.
//
// Same format as bench.ts: what to have in front of you, what to do, the
// mistake usually made at that point, the trick that is not in the paper,
// how long it takes, and what must be true before going on.
//
// The amounts and settings are a starting point taken from the usual ranges
// in the references listed with each procedure. Check them against your own
// equipment, and have your supervisor read the procedure before the first run.

import type { Step } from '../calc/steps';
import { b } from './bench';
import {
  APPEARANCE,
  CATION_THRESHOLD,
  CONTENT,
  GELCAP_CLOCK,
  GELCAP_CONTROLS,
  GELCAP_HOUR,
  GELCAP_MORE_FLUID,
  GELCAP_SCALE,
  GELCAP_WARM,
  GEL_GRADE,
  GEL_TIME,
  OSMOLALITY,
  PH,
  PHYS_EXTRACTION,
  PHYS_RELEASE,
  PHYS_SAMPLING,
  SOLGEL_CONDITIONS,
  SOLGEL_ENDPOINT,
  SOLGEL_FREQUENCY,
  SOLGEL_LVER,
  SOLGEL_MARGIN,
  SOLGEL_SNF,
  SOLGEL_TITRATION,
} from './captures';

// ---------------------------------------------------------------------------
// Physical checks — the ones every batch gets, in order, in one morning
// ---------------------------------------------------------------------------

export const PHYSICAL_STEPS: Step[] = [
  b({
    do: 'Look at the batch properly, in good light, before anything else',
    time: '20 min',
    needs: [
      'The batch vial, brought to room temperature and standing for 30 min so the bubbles have gone',
      'A sheet of white paper and a sheet of black card',
      'A lamp in a fixed position, or a light cabinet if the laboratory has one',
      'A torch, for side lighting',
      'Your phone or a camera',
    ],
    how: [
      'Hold the vial against the white sheet: note the colour, and anything coloured that should not be there.',
      'Hold it against the black card: note haze, fibres, specks and anything floating or settled.',
      'Shine the torch in from the side and turn the vial slowly: fine crystals glint under side light and are invisible against a back light.',
      'Tilt the vial and watch how it flows down the glass.',
      'Photograph it against both backgrounds, the same way every batch, with the label readable.',
    ],
    watch:
      'A vial looked at straight after filling is full of fine bubbles that look exactly like haze. Let it stand half an hour before you judge it, or you will reject good batches.',
    tip: 'Keep one photograph of a batch everybody agrees is good taped inside the cupboard door as the reference. Appearance is a comparison, and without a reference every judgement drifts over months.',
    gate: 'Clear to faintly opalescent, free of visible particles, with photographs attached.',
    logs: APPEARANCE,
  }),
  b({
    do: 'Measure the pH, properly',
    time: '20 min',
    needs: [
      'pH meter with a flat or a gel-suitable electrode',
      'Fresh buffers at pH 4.01 and 7.00, bracketing your target',
      'A 25 mL beaker, about 10 mL of sample',
      'Wash bottle of distilled water, and soft tissue',
      'A thermometer, or the meter’s temperature probe',
    ],
    how: [
      'Calibrate with the two buffers this morning and write down the slope. A slope outside 95 to 105 % means the electrode needs cleaning or replacing.',
      'Pour about 10 mL of sample into the beaker rather than dipping the electrode into the batch vial.',
      'Let the reading settle for a full 60 s before you write it down. A viscous sample takes far longer than water to stabilise.',
      'Record the pH and the temperature together. A pH without its temperature is incomplete.',
      'Rinse with distilled water and blot, never wipe, the bulb.',
    ],
    watch:
      'A gel-forming solution clogs the junction of an ordinary electrode. The reading then drifts downward for minutes and looks like a real pH drift. If your readings never settle, soak the electrode in warm water and check it again on buffer.',
    tip: 'Keep a dedicated electrode for gel work and store it properly in storage solution, never in distilled water, which leaches the junction and ruins it in a fortnight.',
    gate: 'Slope within 95 to 105 %, reading stable for 60 s, pH within the specification with its temperature recorded.',
    logs: PH,
    critical: true,
  }),
  b({
    do: 'Measure the osmolality',
    logs: OSMOLALITY,
    time: '30 min',
    needs: [
      'Freezing-point-depression osmometer',
      'Its calibration standards, and a 290 mOsm/kg standard to use as a check sample',
      'About 0.5 mL of sample, twice',
      'The sample tubes the instrument takes',
    ],
    how: [
      'Calibrate with the instrument’s standards.',
      'Run the 290 mOsm/kg standard as if it were a sample. It must read within tolerance before you measure the batch.',
      'Run the batch in duplicate.',
      'Compare with the calculated value from Calculators → Tonicity and note any difference.',
    ],
    watch:
      'Viscous samples trap air, and a bubble in the sample tube gives a reading that is wildly wrong rather than slightly wrong. Load slowly and look at the tube before it goes in.',
    tip: 'If the laboratory has no osmometer, calculate it and label the result as calculated in the thesis. An honest calculation is acceptable; a calculation presented as a measurement is not.',
    gate: 'Check standard within tolerance, duplicate readings within 2 %, result inside 280 to 350 mOsm/kg.',
  }),
  b({
    do: 'Take the content samples from three depths, not three times from the top',
    logs: PHYS_SAMPLING,
    time: '30 min',
    needs: [
      'The batch vial, not stirred and not shaken',
      'A positive-displacement pipette, or a 1000 µL pipette with the tip end cut off',
      'Three labelled 25 mL volumetric flasks: top, middle, bottom',
      'Diluent or mobile phase',
    ],
    how: [
      'Without disturbing the vial, take 1.0 mL from just below the surface into the flask marked top.',
      'Take 1.0 mL from the middle of the liquid column.',
      'Take 1.0 mL from near the bottom, going straight down and up without stirring on the way.',
      'Dilute each to 25 mL with diluent and mix by inversion twenty times, not by shaking.',
    ],
    detail:
      'A viscous solution does not pipette like water: the liquid keeps flowing after the plunger stops, so an ordinary air-displacement tip delivers less than it says. A positive-displacement pipette, or a cut tip used slowly, is the fix.',
    watch:
      'Three samples taken from the same place answer no question at all. The entire purpose of this step is to find out whether the drug is evenly distributed from top to bottom.',
    tip: 'Weigh each sample instead of trusting the volume: take about 1 mL, weigh it to 0.1 mg, and work the content out per gram. For a viscous sample that is far more accurate than any pipette.',
    gate: 'Three samples from three depths, each recorded with its weight or volume.',
    critical: true,
  }),
  b({
    do: 'Get the drug completely out of the gel before you assay it',
    logs: PHYS_EXTRACTION,
    time: '1 h',
    needs: [
      'The three diluted samples',
      'A sonicating bath',
      'A vortex mixer',
      '0.45 µm syringe filters and 5 mL syringes',
      'A spiked recovery sample: blank vehicle with a known amount of drug added',
    ],
    how: [
      'Vortex each flask for 30 s, then sonicate for 15 min, then let them stand 10 min.',
      'Vortex again and look: no gel lumps, no cloudiness, nothing sitting at the bottom.',
      'Filter each through 0.45 µm and discard the first 1 mL of filtrate.',
      'Prepare the spiked recovery sample the same way and carry it through every step.',
    ],
    watch:
      'A gel lump holds drug inside it and the assay then reads low with no sign that anything is wrong. The spiked recovery sample is the only thing that proves the extraction worked, which is why it is not optional.',
    tip: 'If recovery from the spiked sample is below 98 %, the problem is extraction or filter adsorption, not the batch. Test the filter separately by filtering a standard and comparing before and after.',
    gate: 'No visible gel in any flask, and spiked recovery between 98 and 102 %.',
    critical: true,
  }),
  b({
    do: 'Run the assay against a standard curve made today',
    time: '2 h',
    needs: [
      'The validated assay, UV or HPLC',
      'A sumatriptan reference standard, and five calibration levels made fresh',
      'The three sample filtrates, and the spiked recovery sample',
      'Matched quartz cells, or vials and the autosampler',
    ],
    how: [
      'Make the calibration curve today from the reference standard; do not reuse yesterday’s.',
      'Check the curve: coefficient of determination at or above 0.999, and the residuals scattered rather than curved.',
      'Run the samples in a randomised order with a blank between them.',
      'Work out the percentage of label claim at each of the three depths, and the relative standard deviation of the three.',
    ],
    watch:
      'A curve carried over from another day drifts with the lamp, the column and the standard solution. Every content result in the thesis must point to a curve run in the same session.',
    tip: 'Put a mid-level standard back into the run at the end as a check sample. If it reads within 2 % of its first value, the whole sequence is sound; if not, you know before you have reported anything.',
    gate: 'Curve r² ≥ 0.999, all three depths between 95 and 105 % of label, relative standard deviation under 2 %.',
    logs: CONTENT,
    critical: true,
  }),
  b({
    do: 'Release the batch, or reject it, and say which in writing',
    logs: PHYS_RELEASE,
    time: '20 min',
    needs: ['Every result from this morning', 'The specification for the batch', 'The Batches section of this app'],
    how: [
      'Put every result beside its specification limit in one table.',
      'Mark each pass or fail.',
      'Write released or rejected, with the date and your name.',
      'If it is rejected, write the single result that rejected it and what you will change in the next batch.',
    ],
    watch:
      'A batch that quietly stays undecided gets used anyway. Decide the same day, in writing, while the numbers are in front of you.',
    tip: 'A rejected batch with a clear reason is more useful to the thesis than a borderline one that was never decided. Rejections, with their reasons, make the formulation chapter convincing.',
    gate: 'A written release or rejection with the date and the deciding result.',
  }),
];

// ---------------------------------------------------------------------------
// Sol–gel transition — where exactly it turns, by tube and by rheometer
// ---------------------------------------------------------------------------

export const SOLGEL_STEPS: Step[] = [
  b({
    do: 'Write down what you will call the end point, before you see a single tube',
    logs: SOLGEL_ENDPOINT,
    time: '20 min at a desk',
    needs: ['Your notebook', 'The Notes box of this procedure'],
    how: [
      'Write the tube definition: the tube is called gelled when it can be held fully inverted for 10 s without the contents moving.',
      'Write the rheological definition: the crossover where the storage modulus rises above the loss modulus, at a stated frequency and strain.',
      'Write the temperature, 34 °C, and the mixing, one gentle tilt, twice.',
      'Write who is doing the grading, because it must be the same person throughout.',
    ],
    watch:
      'Deciding what counts as gelled after you have seen the result is how a method becomes an opinion. Fix the definitions first and the numbers afterwards are defensible.',
    tip: 'Both definitions, side by side, make a strong thesis paragraph: the simple one anyone can repeat, and the instrumental one that gives it a number.',
    gate: 'Two written end-point definitions and the conditions they apply at.',
    critical: true,
  }),
  b({
    do: 'Titrate with calcium by tube inversion',
    time: '3 h',
    needs: [
      'Calcium chloride dihydrate and a 100 mM stock: 1.470 g made to 100 mL with distilled water',
      'Ten 10 mL glass test tubes with caps, labelled 0.5 to 15 mM',
      'The formulation, 2.0 mL per tube',
      'Water bath at 34 ± 0.5 °C',
      'Pipettes 200 µL and 1000 µL, stopwatch, camera',
    ],
    how: [
      'From the 100 mM stock make calcium solutions at 0.5, 1, 1.5, 2, 2.5, 3, 5, 7, 10 and 15 mM in distilled water.',
      'Put 2.0 mL of formulation in each tube and equilibrate at 34 °C for 10 min.',
      'Add 0.4 mL of the matching calcium solution, cap, tilt twice slowly, and return the tube to the bath.',
      'Invert each tube at 2 min and hold it upside down for a full 10 s.',
      'The critical cation concentration is the lowest calcium at which nothing moves in those 10 s.',
      'Photograph the whole rack inverted in order.',
    ],
    detail:
      'Remember the dilution: 0.4 mL of a 2 mM solution added to 2.0 mL of formulation gives about 0.33 mM in the tube. Decide which figure you are reporting — the concentration of the added solution or the final concentration in the tube — and say so every time.',
    watch:
      'Reporting the added concentration in one table and the final concentration in another is a mistake that makes a whole chapter inconsistent. Pick one, write it at the top of the page, and never mix them.',
    tip: 'Run the ladder twice, once going up and once in random order. If the two agree you have a real threshold; if they do not, your mixing or your timing is varying.',
    gate: 'A critical cation concentration in mM, stated as added or as final, with photographs.',
    logs: CATION_THRESHOLD,
    critical: true,
  }),
  b({
    do: 'Compare it against whole simulated nasal fluid',
    logs: SOLGEL_SNF,
    time: '1 h',
    needs: [
      'Simulated nasal fluid made this morning',
      'A calcium chloride solution matched to the fluid’s 2.2 mM calcium',
      'Two sets of tubes, the bath and the stopwatch',
    ],
    how: [
      'Run one set of tubes with simulated nasal fluid and one with calcium alone at the same calcium concentration.',
      'Time the gelation of both and grade both.',
      'Write down the difference.',
    ],
    detail:
      'If the whole fluid gels faster or harder than calcium alone, the sodium and potassium are contributing as well, which is worth saying. If they are the same, calcium is the whole story and you can simplify everything that follows.',
    watch:
      'Do not assume that calcium alone represents the fluid. The point of the comparison is to find out, and either answer is a result.',
    tip: 'This pair of tubes is twenty minutes of work and it answers a question most published papers leave open. It is a cheap, quotable result.',
    gate: 'Gelation time and grade for fluid and for matched calcium, with the difference written down.',
  }),
  b({
    do: 'Find the linear viscoelastic region before any real rheology',
    logs: SOLGEL_LVER,
    time: '1 h',
    needs: [
      'Rheometer with a 40 mm parallel plate or a cone, and a solvent trap',
      'Peltier plate set to 34 °C',
      'About 1.5 mL of sample per loading',
      'A flat spatula for trimming',
    ],
    how: [
      'Load the sample, trim the edge cleanly, and lower the solvent trap.',
      'Let it rest in the gap for 5 min so the loading stresses relax.',
      'Run an amplitude sweep from 0.01 to 100 % strain at a fixed 1 Hz.',
      'Find where the storage modulus stops being flat; that is the end of the linear region.',
      'Choose a working strain comfortably inside it, usually around 0.5 to 1 %.',
    ],
    watch:
      'Every oscillation result after this is meaningless if it was measured outside the linear region. This is not an optional preliminary; it is what makes the rest valid.',
    tip: 'Run the amplitude sweep on both the sol and the gel. The linear region of the gel is much narrower than that of the sol, and the strain that is safe for one is not safe for the other.',
    gate: 'A linear viscoelastic region identified for both sol and gel, and a working strain chosen inside both.',
    critical: true,
  }),
  b({
    do: 'Do the rheological titration',
    logs: SOLGEL_TITRATION,
    time: '3 h',
    needs: [
      'The rheometer at 34 °C with the working strain and 1 Hz set',
      'Samples of formulation pre-mixed with calcium at each of the ladder concentrations',
      'A stopwatch, because the clock starts when the calcium goes in',
    ],
    how: [
      'For each calcium concentration, mix the sample, load it quickly, and start a time sweep at the working strain and 1 Hz.',
      'Record the storage and loss moduli every 10 s for 10 min.',
      'Note the time at which the storage modulus crosses above the loss modulus.',
      'Plot both moduli against calcium concentration at a fixed time, say 5 min.',
    ],
    watch:
      'Loading takes time, and the gel may be forming while you load. Write down the gap between mixing and the first data point, keep it the same every run, and say what it was.',
    tip: 'If your rheometer can do it, mix in the gap: put the formulation on the plate, add the fluid on top, lower the geometry, and start. The first thirty seconds are the most interesting and this is the only way to see them.',
    gate: 'A crossover time for every calcium concentration, with the mixing-to-measurement delay stated.',
  }),
  b({
    do: 'Run a frequency sweep on each side of the transition',
    logs: SOLGEL_FREQUENCY,
    time: '1 h',
    needs: ['The rheometer, the working strain', 'One sol sample and one gel sample'],
    how: [
      'Run a frequency sweep from 0.1 to 10 Hz on a sample below the threshold.',
      'Run the same sweep on a sample above it.',
      'Plot both moduli against frequency on logarithmic axes.',
    ],
    detail:
      'A sol shows the loss modulus above the storage modulus and both strongly dependent on frequency. A true gel shows the storage modulus above the loss modulus and almost flat with frequency. That difference is what makes the word "gel" a measurement rather than an impression.',
    tip: 'Put both sweeps on one pair of axes. One figure then proves the sol–gel transition more convincingly than any tube photograph.',
    gate: 'Two frequency sweeps showing clearly different behaviour either side of the threshold.',
  }),
  b({
    do: 'Measure the gel strength at the calcium the nose actually provides',
    time: '1 h',
    needs: ['The rheometer at 34 °C', 'Formulation mixed with simulated nasal fluid at 1:0.2', 'A stopwatch'],
    how: [
      'Mix the formulation with the fluid at the realistic ratio and load it.',
      'Run a time sweep for 15 min at the working strain and 1 Hz.',
      'Record the storage modulus at 5 min and at 15 min.',
      'Grade the gel by hand as well, on the same four-point scale as the tube work.',
    ],
    watch:
      'The number that matters is the strength at nasal calcium and a realistic volume of fluid, not the strength at 1:1 with a calcium-rich medium. Reporting the flattering number is the commonest overstatement in this field.',
    tip: 'Report both: the strength at the realistic ratio and the strength at 1:1. Showing the difference, and saying which one you base your conclusions on, is far stronger than quietly reporting one.',
    gate: 'Storage modulus at 5 and 15 min at the realistic ratio, with a hand grade beside it.',
    logs: GEL_GRADE,
    critical: true,
  }),
  b({
    do: 'Work out the margin, and say whether it is enough',
    logs: SOLGEL_MARGIN,
    time: '30 min',
    needs: ['The critical cation concentration', 'The 2.2 mM calcium of your nasal fluid', 'The Notes box here'],
    how: [
      'Divide the nasal calcium by your critical cation concentration. That ratio is the margin.',
      'Write it down with one sentence saying what it means.',
      'If the margin is below about 1.5, say plainly that the formulation is close to the edge and that a patient with drier mucosa may not gel it.',
    ],
    tip: 'A margin stated honestly, with its limitation, is a far better thesis than a margin left uncalculated. Examiners ask this question; have the answer written down.',
    gate: 'A calculated margin with a written interpretation.',
  }),
  b({
    do: 'Record every condition with every number',
    logs: SOLGEL_CONDITIONS,
    time: '20 min',
    needs: ['All of today’s records'],
    how: [
      'Against every rheology result write: temperature, strain, frequency, geometry, gap, rest time and the mixing-to-measurement delay.',
      'Against every tube result write: temperature, ratio, mixing, inversion time, and who graded it.',
    ],
    watch:
      'A modulus without its strain and frequency cannot be compared with anything, including your own result from last month. Conditions are part of the result, not an appendix to it.',
    gate: 'Every number carries its conditions.',
  }),
];

// ---------------------------------------------------------------------------
// Gelling capacity — the simple test, done so that it means something
// ---------------------------------------------------------------------------

export const GELCAP_STEPS: Step[] = [
  b({
    do: 'Write the grading scale into the method and pin it up',
    logs: GELCAP_SCALE,
    time: '20 min',
    needs: ['Your notebook', 'An index card for the bench', 'The Notes box of this procedure'],
    how: [
      'Write the four grades out in full: 0 no change, liquid flows freely. 1 thickened, flows slowly when the tube is tilted. 2 soft gel, slumps slowly when inverted. 3 firm gel, holds completely when inverted for 10 s.',
      'Write who grades, and that it is the same person throughout the study.',
      'Write how long the tube is held inverted: 10 s, every time.',
      'Copy it onto a card and tape it above the water bath.',
    ],
    watch:
      'Grades given without a written scale drift week by week, and the drift always flatters later batches, because your eye gets used to what you are hoping for.',
    tip: 'Have a second person grade a few tubes blind, with only the card to go by. Agreement between two graders turns a subjective scale into a defensible one, and it is one extra afternoon.',
    gate: 'A written four-point scale, on a card, at the bench.',
    critical: true,
  }),
  b({
    do: 'Bring the formulation, the fluid and the glassware to 34 °C',
    logs: GELCAP_WARM,
    time: '20 min of waiting',
    needs: [
      'Water bath at 34 ± 0.5 °C with its own thermometer in the water',
      'Glass test tubes with caps, 10 mL, one per sample and per replicate',
      'The formulation, 2.0 mL per tube',
      'Simulated nasal fluid made this morning, in a small beaker standing in the same bath',
      'Pipettes 200 µL and 1000 µL, with the tip box near the bath',
    ],
    how: [
      'Pipette 2.0 mL of formulation into each labelled tube.',
      'Stand the rack in the bath with the water above the liquid level.',
      'Put the beaker of nasal fluid in the same bath.',
      'Wait 10 to 15 min and check the temperature with your own thermometer, not the dial.',
    ],
    watch:
      'A cold pipette tip takes several degrees off 0.4 mL of fluid instantly. Keep the tips by the bath, and pipette quickly.',
    tip: 'Run every sample in triplicate from the start. Gelation time by inversion is a scattered measurement and a single tube tells you very little.',
    gate: 'Bath at 34 ± 0.5 °C on an independent thermometer, everything equilibrated 10 min.',
  }),
  b({
    do: 'Add the fluid and start the clock',
    logs: GELCAP_CLOCK,
    time: '5 min per tube',
    needs: ['The equilibrated rack', 'The warmed nasal fluid', 'A stopwatch', 'Someone to write, if possible'],
    how: [
      'Take one tube from the bath. Add 0.4 mL of nasal fluid down the inside wall, not down the middle.',
      'Start the stopwatch at the moment of addition.',
      'Cap and tilt the tube over twice, slowly. Do not shake, do not vortex.',
      'Return it to the bath.',
      'One tube at a time, start to finish.',
    ],
    detail:
      '2.0 mL plus 0.4 mL is the 1:0.2 ratio, which is closer to what the nose can supply than the 1:1 used in much of the literature. State the ratio every time you quote a gelation time.',
    watch:
      'Shaking breaks the network while it forms and gives a long time that is not the formulation’s time. The gentleness of the mixing has to be identical in every tube.',
    tip: 'Dictate the times into your phone’s voice recorder as you go. Looking down to write is precisely the moment the gel sets.',
    gate: 'Fluid added down the wall, one gentle double tilt, clock started at the moment of addition.',
    critical: true,
  }),
  b({
    do: 'Record the gelation time by inversion',
    time: '10 min per tube',
    needs: ['The stopwatch', 'The rack in the bath', 'Your record sheet'],
    how: [
      'Take the tube out and invert it fully at 10, 20, 30, 45, 60, 90, 120, 180 and 300 s.',
      'Hold it inverted for 5 s each time and watch whether anything moves.',
      'The gelation time is the first point at which nothing moves in those 5 s.',
      'If nothing has gelled by 300 s, write "did not gel within 5 min" rather than leaving the cell blank.',
      'Put the tube back in the bath between inversions.',
    ],
    watch:
      'A blank cell in the record is read later as a missing measurement. "Did not gel in 5 min" is a result, and an important one.',
    tip: 'Keep the inversion time points fixed for the whole study. Comparing a time measured at 10 s intervals with one measured at 30 s intervals is not a comparison.',
    gate: 'A gelation time, or a clear statement that it did not gel, for every tube in triplicate.',
    logs: GEL_TIME,
    critical: true,
  }),
  b({
    do: 'Watch what the gel does over the next hour',
    logs: GELCAP_HOUR,
    time: '1 h, mostly waiting',
    needs: ['The gelled tubes, still at 34 °C', 'A camera', 'A clean spatula'],
    how: [
      'Leave the tubes in the bath and look at them at 15, 30 and 60 min.',
      'Each time, note whether the gel has got firmer, stayed the same, started to weep liquid, or collapsed.',
      'Press the surface gently with a spatula at 60 min and note whether it springs back.',
      'Photograph the tubes inverted at 60 min.',
    ],
    detail:
      'A gel that forms quickly and then collapses after twenty minutes is worse for the patient than one that forms slowly and holds. Gelation time alone hides that completely.',
    watch:
      'Liquid weeping out at the top of the gel is syneresis. Note it; it means the network is contracting and it is a genuine stability problem.',
    tip: 'The hour-long observation is almost never reported in papers and takes almost no work, because the tubes just sit there. It is an easy original contribution.',
    gate: 'Observations at 15, 30 and 60 min written down for every formulation.',
  }),
  b({
    do: 'Test what happens when more fluid keeps arriving',
    logs: GELCAP_MORE_FLUID,
    time: '1 h',
    needs: ['Gelled tubes', 'Simulated nasal fluid at 34 °C', 'A 200 µL pipette', 'A stopwatch'],
    how: [
      'Take a gelled tube and add a further 0.2 mL of nasal fluid gently on top of the gel.',
      'Leave it 10 min without mixing, then invert and see whether it still holds.',
      'Repeat twice more, 0.2 mL each time.',
      'Note at which addition, if any, the gel loses its hold.',
    ],
    detail:
      'The nose keeps secreting. A gel that dissolves when a third of a millilitre more fluid arrives will not last in a patient, however good its first inversion looked.',
    watch:
      'Add the fluid gently on top; do not mix it in. Mixing tests something else entirely.',
    tip: 'This is the closest cheap test there is to real nasal conditions, and it separates formulations that look identical on the standard test.',
    gate: 'The number of extra fluid additions each formulation survives.',
  }),
  b({
    do: 'Run the controls that separate the mechanisms',
    logs: GELCAP_CONTROLS,
    time: '1 h',
    needs: [
      'Three extra tubes per formulation',
      'Distilled water at 34 °C',
      'A sodium chloride solution matched to the fluid’s sodium, with no calcium',
      'The whole nasal fluid',
    ],
    how: [
      'Tube one: formulation plus 0.4 mL of distilled water. This shows whether dilution alone changes it.',
      'Tube two: formulation plus 0.4 mL of the sodium-only solution. This separates the monovalent from the divalent effect.',
      'Tube three: formulation plus 0.4 mL of whole nasal fluid, as the reference.',
      'Grade all three the same way at the same times.',
    ],
    watch:
      'Without these controls you cannot claim ion-triggered gelation at all; you can only claim that something happened when you added something.',
    tip: 'Low-acyl gellan responds to both monovalent and divalent cations, but far more strongly to divalent. Showing both tubes side by side demonstrates that you understand the mechanism rather than just the recipe.',
    gate: 'Water control, sodium-only control and whole-fluid tube, all graded.',
    critical: true,
  }),
  b({
    do: 'Grade, photograph and record everything together',
    time: '45 min',
    needs: ['All the tubes', 'The camera and a fixed background', 'The card with the grading scale'],
    how: [
      'Grade every tube against the card, holding it inverted a full 10 s.',
      'Photograph the whole rack inverted in one picture, in order, with labels visible.',
      'Record the mean and standard deviation of the three replicate gelation times.',
      'Write the temperature, the ratio, the mixing and the grader’s name beside the results.',
    ],
    tip: 'One photograph of a whole rack of inverted tubes, properly labelled, is worth more to a reader than a page of numbers. Take it the same way every time so the pictures can be compared across months.',
    gate: 'Mean and standard deviation of triplicate times, grades for every tube, one rack photograph, all conditions recorded.',
    logs: GEL_GRADE,
  }),
];
