// Rheology, mucoadhesion, release and permeation as a bench walkthrough.
// Same format as bench.ts. Settings are a starting point from the usual
// ranges in the references listed with each procedure.

import type { Step } from '../calc/steps';
import { b } from './bench';
import {
  MUCOADHESION,
  MUCO_CONDITIONS,
  MUCO_CONTACT,
  MUCO_CONTROLS,
  MUCO_FORCE,
  MUCO_MOUNT,
  MUCO_MUCIN,
  MUCO_PIECES,
  MUCO_RECORD,
  MUCO_REPLICATES,
  MUCO_TISSUE,
  PERM_AFTER,
  PERM_APPROVAL,
  PERM_ARMS,
  PERM_BALANCE,
  PERM_DISSECT,
  PERM_EQUILIBRATE,
  PERM_HISTOLOGY,
  PERM_INTEGRITY,
  PERM_RESULT,
  PERM_SAMPLING,
  PERM_THICKNESS,
  PERM_TISSUE,
  RELEASE_ASSAY,
  RELEASE_CONTROLS,
  RELEASE_DOSE,
  RELEASE_EQUILIBRATE,
  RELEASE_KINETICS,
  RELEASE_MEMBRANE,
  RELEASE_PROFILE,
  RELEASE_SAMPLING,
  RELEASE_SETUP,
  RELEASE_SINK,
  RELEASE_STATUS,
  RHEOLOGY,
  RHEO_ENHANCER,
  RHEO_INSTRUMENT,
  RHEO_LOADING,
  RHEO_LOOP,
  RHEO_MODEL,
  RHEO_RECOVERY,
  RHEO_SWEEPS,
  RHEO_TRIGGERED,
} from './captures';

// ---------------------------------------------------------------------------
// Rheology
// ---------------------------------------------------------------------------

export const RHEO_STEPS: Step[] = [
  b({
    do: 'Check the instrument before you trust a single number from it',
    logs: RHEO_INSTRUMENT,
    time: '1 h',
    needs: [
      'Rotational rheometer or viscometer',
      'A certified viscosity standard oil close to your sample’s viscosity',
      'The geometry you will use: a 40 mm parallel plate, or a cone and plate',
      'Isopropanol and lens tissue',
      'The instrument log book',
    ],
    how: [
      'Clean the geometry and the plate with isopropanol and let them dry completely.',
      'Run the instrument’s own inertia and gap-zero routines at the measuring temperature, not at room temperature.',
      'Measure the certified standard and compare it with its certificate value; it must agree within 5 %.',
      'Write the date, the standard, the result and the geometry in the log book.',
    ],
    watch:
      'Zeroing the gap cold and then measuring at 34 °C puts the gap out by tens of micrometres, because the shaft expands. Always zero at the measuring temperature.',
    tip: 'Keep one standard oil for this project and run it at the start of every rheology day. A five-minute check is what lets you compare a result from March with one from September.',
    gate: 'Standard within 5 % of its certificate, gap zeroed at temperature, log book written up.',
    critical: true,
  }),
  b({
    do: 'Load the sample properly, trim it, and let it rest',
    logs: RHEO_LOADING,
    time: '15 min per sample',
    needs: [
      'About 1.5 mL of sample for a 40 mm plate at a 1 mm gap',
      'A wide-bore pipette or a spatula',
      'A flat-edged trimming tool',
      'The solvent trap or a ring of low-viscosity oil around the edge',
      'A stopwatch',
    ],
    how: [
      'Put the sample in the middle of the lower plate in one go, not in several drops, so no air is trapped.',
      'Lower the geometry to slightly above the measuring gap, trim the material that has squeezed out flush with the edge, then close to the final gap.',
      'Fit the solvent trap, or run a thin ring of silicone oil around the sample edge to stop it drying.',
      'Leave it for 5 min without shearing it, so the stresses from loading relax.',
    ],
    watch:
      'A sample that is not trimmed flush gives a reading that is too high, because the extra material outside the gap is being sheared as well. Under-filling reads low. Trim every time.',
    tip: 'Load the sample with the plate already at the measuring temperature. A cold sample on a hot plate sets up a temperature gradient that takes far longer than 5 min to even out.',
    gate: 'No bubbles, a flush edge, 5 min rest, sample at temperature.',
    critical: true,
  }),
  b({
    do: 'Run the flow curve at 25 °C',
    time: '45 min per sample',
    needs: ['The loaded sample at 25 °C', 'A shear rate programme from 0.1 to 100 s⁻¹', 'Somewhere to export the data'],
    how: [
      'Ramp the shear rate logarithmically from 0.1 to 100 s⁻¹ with about ten points per decade.',
      'Hold each point long enough for the stress to settle — 10 to 30 s each — and let the software confirm steady state rather than guessing.',
      'Record shear stress and apparent viscosity at every point.',
      'Export the raw data, not only the plot.',
    ],
    detail:
      'The range matters: about 0.1 s⁻¹ is what the formulation sees sitting in the bottle, and tens of thousands of s⁻¹ is what it sees in the actuator. You cannot reach the actuator range on a rotational instrument, so say what range you measured and do not extrapolate beyond it.',
    watch:
      'At high shear a low-viscosity sample is thrown out of the gap. If the viscosity suddenly drops off a cliff at the top of the ramp, look at the edge: the sample has gone, and those points must be discarded.',
    tip: 'Run the ramp up and then straight back down. If the two do not overlay, the sample is thixotropic, and you have found that out for free.',
    gate: 'A full flow curve with steady state confirmed at every point and the sample still in the gap at the end.',
    logs: RHEOLOGY,
  }),
  b({
    do: 'Fit a flow model and say which one fits',
    logs: RHEO_MODEL,
    time: '1 h at a desk',
    needs: ['The exported flow curve', 'The Analysis section of this app, or a spreadsheet'],
    how: [
      'Fit the power law, the Herschel–Bulkley model and the Cross model to the same data.',
      'Compare them by the coefficient of determination and by looking at the residuals.',
      'Report the parameters of the best fit: the consistency index and the flow behaviour index for the power law, and the yield stress if there is one.',
      'State the shear rate range over which the fit applies.',
    ],
    detail:
      'A flow behaviour index below 1 means shear thinning, which is what you want: thin while it is sprayed, thick once it has landed.',
    tip: 'Report the model and the range together. A power-law fit quoted without the shear rate range it came from cannot be used by anybody, including you.',
    gate: 'A named model, its parameters, its coefficient of determination and the range it applies over.',
  }),
  b({
    do: 'Repeat at 34 °C, and after contact with nasal fluid',
    logs: RHEO_TRIGGERED,
    time: '2 h',
    needs: ['The same sample', 'Simulated nasal fluid at 34 °C', 'The Peltier plate at 34 °C'],
    how: [
      'Run the same flow curve at 34 °C on fresh sample.',
      'Then mix formulation with nasal fluid at 1:0.2, load it quickly, and run the curve again.',
      'Plot all three curves on the same axes: 25 °C, 34 °C, and gelled.',
      'Record how long after mixing the gelled run started.',
    ],
    detail:
      'The three curves together tell the whole story: how it behaves in the bottle, how it behaves as it lands, and how it behaves once it has gelled. That is one figure and most of a results section.',
    watch:
      'Once it has gelled, a flow curve shears the structure apart as it measures it. Say so, and rely on the oscillation measurements for the gel rather than on the flow curve.',
    gate: 'Three flow curves on one set of axes with the mixing-to-measurement delay recorded.',
  }),
  b({
    do: 'Run the amplitude and frequency sweeps',
    logs: RHEO_SWEEPS,
    time: '2 h',
    needs: ['The rheometer in oscillation mode', 'Sol and gel samples', 'The solvent trap'],
    how: [
      'Amplitude sweep first: 0.01 to 100 % strain at 1 Hz, on both sol and gel, to find the linear region of each.',
      'Choose a working strain inside the linear region of both — usually around 0.5 %.',
      'Frequency sweep: 0.1 to 10 Hz at that strain, on both.',
      'Plot the storage and loss moduli against frequency on logarithmic axes.',
    ],
    watch:
      'Never run a frequency sweep without having done the amplitude sweep first. Outside the linear region the moduli depend on the strain you happened to choose, and the result is not a property of the material.',
    tip: 'Report the working strain and the frequency on the axis label itself. It saves the reader hunting for them, and it stops you forgetting which you used.',
    gate: 'A linear region found for both states, and frequency sweeps run inside it.',
    critical: true,
  }),
  b({
    do: 'Measure the recovery after shear — the three-interval test',
    logs: RHEO_RECOVERY,
    time: '1 h',
    needs: ['The rheometer', 'A fresh sample', 'A programme with three intervals'],
    how: [
      'Interval one: a low shear rate, about 0.1 s⁻¹ for 60 s, to measure the structure at rest.',
      'Interval two: a high shear rate, 500 to 1000 s⁻¹ for 10 s, to represent the actuator.',
      'Interval three: back to 0.1 s⁻¹ for 300 s, recording how the viscosity comes back.',
      'Report the percentage of the original viscosity recovered at 10, 60 and 300 s.',
    ],
    detail:
      'This is the single most relevant rheological measurement for a nasal spray. It answers the real question: having been forced through an actuator, does it thicken again before it runs out of the nose?',
    watch:
      'A formulation that recovers only 40 % of its structure in five minutes will drip out of the nostril. That is a formulation problem, not a measurement problem, and it is better found here than in an animal.',
    tip: 'Quote the recovery at 10 s as well as at 300 s. Ten seconds is roughly how long the formulation has before gravity and mucociliary clearance begin to matter.',
    gate: 'Percentage recovery at 10, 60 and 300 s, in triplicate.',
    critical: true,
  }),
  b({
    do: 'Run a hysteresis loop if you want the thixotropy number',
    logs: RHEO_LOOP,
    time: '45 min',
    needs: ['The rheometer', 'A fresh sample'],
    how: [
      'Ramp the shear rate up from 0.1 to 100 s⁻¹ over a fixed time, then straight back down over the same time.',
      'Plot shear stress against shear rate for both directions.',
      'Measure the area between the two curves; that area is the thixotropy.',
      'State the ramp time, because the area depends entirely on it.',
    ],
    watch:
      'A hysteresis area quoted without its ramp time is meaningless and cannot be compared with anybody else’s. Put the ramp time in the table.',
    gate: 'A loop area with its ramp time stated, in triplicate.',
  }),
  b({
    do: 'Check what the enhancer did to the rheology',
    logs: RHEO_ENHANCER,
    time: '2 h',
    needs: ['Formulation with DDM and the same formulation without it', 'The rheometer'],
    how: [
      'Run the flow curve and the frequency sweep on both, on the same day with the same geometry.',
      'Compare the viscosity at 10 s⁻¹ and the storage modulus at 1 Hz.',
      'Note any difference in the gelled state as well as in the sol.',
    ],
    tip: 'If DDM makes no measurable difference, say so: it means the enhancer can be treated as a fixed component rather than a design factor, which simplifies the whole design of experiments.',
    gate: 'A paired comparison with and without DDM, measured on the same day.',
  }),
  b({
    do: 'Write every condition beside every number',
    time: '20 min',
    needs: ['All of today’s files'],
    how: [
      'Against each result record: geometry, gap, temperature, strain, frequency or shear rate, rest time, and the mixing-to-measurement delay.',
      'Export the raw data files and attach them.',
      'Note the standard oil check result for the day.',
    ],
    watch:
      'A modulus or a viscosity without its conditions cannot be compared with anything at all, including your own result from last month.',
    gate: 'Every number carries its conditions, and the raw files are attached.',
    logs: RHEOLOGY,
  }),
];

// ---------------------------------------------------------------------------
// Mucoadhesion
// ---------------------------------------------------------------------------

export const MUCO_STEPS: Step[] = [
  b({
    do: 'Get the tissue, and get the paperwork for it, before anything else',
    logs: MUCO_TISSUE,
    time: 'Days to weeks, so start early',
    needs: [
      'The ethics or tissue-use approval your institution requires',
      'A slaughterhouse contact, or a supplier of porcine nasal tissue',
      'A cool box with ice packs',
      'Chilled phosphate-buffered saline or Krebs–Ringer solution for transport',
      'Gloves, and a sealed container for transport',
    ],
    how: [
      'Find out what approval your institution needs for abattoir tissue; it is usually a notification rather than full ethics approval, but find out rather than assume.',
      'Arrange collection for the morning, as soon after slaughter as possible.',
      'Take the cool box with chilled buffer with you.',
      'Record the time of slaughter and the time of collection, and keep the tissue below 4 °C throughout.',
    ],
    watch:
      'Tissue more than a few hours old has lost its mucus layer and much of its structure, and a mucoadhesion result from it is not a mucoadhesion result. Collect early and use it the same day.',
    tip: 'Agree a regular day with the abattoir rather than going when you happen to need tissue. One fixed morning a week makes the whole study plannable.',
    gate: 'Approval in place, collection arranged, transport cold and timed.',
    critical: true,
  }),
  b({
    do: 'Prepare the tissue pieces, all the same way',
    logs: MUCO_PIECES,
    time: '1 h',
    needs: [
      'A dissecting board, scalpel with fresh blades, fine forceps and scissors',
      'A cork borer or a template, to cut pieces of the same size',
      'Chilled buffer, in a tray',
      'Paper towel, and a timer',
    ],
    how: [
      'Open the nasal cavity and identify the septal mucosa, which is the flattest and most uniform region.',
      'Cut pieces of the same size with the cork borer or against a template, so every piece has the same area.',
      'Keep them in chilled buffer and use them within a few hours.',
      'Do not wash away the mucus: that layer is the thing being measured.',
    ],
    watch:
      'Rinsing the surface to make it look clean removes the mucus and destroys the measurement. Rinse only the blood, gently, and never scrub.',
    tip: 'Cut more pieces than you need. Some will tear while mounting, and having spares saves a wasted collection day.',
    gate: 'Pieces of equal area, mucus intact, kept cold.',
    critical: true,
  }),
  b({
    do: 'Mount the tissue on the holder',
    logs: MUCO_MOUNT,
    time: '20 min per sample',
    needs: [
      'A texture analyser with a mucoadhesion rig, or a modified balance arrangement',
      'Cyanoacrylate glue, or a clamp ring',
      'The lower platform and the upper probe, both with tissue',
      'Paper towel, for blotting',
    ],
    how: [
      'Blot the tissue surface gently once with paper towel — do not press.',
      'Fix one piece to the lower platform and, if your method uses two, one to the probe, mucosal side outward.',
      'Use the smallest amount of glue that holds, at the edges only, never on the measuring surface.',
      'Check the surface is flat and not stretched. A stretched membrane reads differently.',
    ],
    watch:
      'Glue anywhere on the contact area ruins the reading completely, and the ruined reading looks perfectly plausible. Edges only.',
    tip: 'Mark which way round the mucosal surface faces with a dot of marker on the back of the holder. It is surprisingly easy to mount a piece upside down.',
    gate: 'Tissue flat, mucosal side out, glue only at the edges.',
  }),
  b({
    do: 'Bring everything to temperature and keep the tissue wet',
    logs: MUCO_CONDITIONS,
    time: '15 min',
    needs: ['A temperature-controlled enclosure or a water jacket at 34 °C', 'Simulated nasal fluid in a dropper', 'A timer'],
    how: [
      'Bring the rig and the tissue to 34 °C.',
      'Wet the tissue with 50 µL of simulated nasal fluid and leave it 5 min.',
      'Blot off any excess that is pooling, but leave the surface moist.',
      'Use exactly the same volume and the same waiting time for every single sample.',
    ],
    watch:
      'A dry membrane gives a high reading that is friction, not adhesion. A flooded one gives a low reading because the formulation floats off. Wetness is the most sensitive variable in this whole method.',
    tip: 'Weigh the tissue before and after wetting for the first few samples to see how reproducible your wetting really is. If it varies by more than a few per cent, fix that before you measure anything.',
    gate: 'Tissue at 34 °C, wetted with a fixed volume for a fixed time.',
    critical: true,
  }),
  b({
    do: 'Apply the formulation and let it gel',
    logs: MUCO_CONTACT,
    time: '10 min per sample',
    needs: ['A positive-displacement pipette', '100 µL of formulation per sample', 'A timer'],
    how: [
      'Apply 100 µL of formulation evenly over the tissue on the lower platform.',
      'Leave it for a fixed contact time to gel — 2 min is a reasonable starting value.',
      'Use the same volume, the same spreading and the same contact time every time.',
      'Note that the formulation gels on the tissue because the fluid is already there; that is the point.',
    ],
    tip: 'Run one series at several contact times — 30 s, 2 min, 5 min — and plot adhesion against contact time. That curve is more informative than any single number and almost nobody reports it.',
    gate: 'A fixed volume applied, a fixed contact time, recorded.',
  }),
  b({
    do: 'Run the measurement',
    logs: MUCO_FORCE,
    time: '5 min per sample',
    needs: ['The texture analyser with its settings written down', 'The mounted, dosed tissue'],
    how: [
      'Set and write down: the contact force, usually 0.5 N; the contact time; the withdrawal speed, usually 0.5 to 1 mm/s; and the trigger force.',
      'Bring the probe down until the contact force is reached and hold it for the contact time.',
      'Withdraw at the set speed while recording force against distance.',
      'Save the whole trace, not only the peak value.',
    ],
    watch:
      'Changing the withdrawal speed changes the result substantially. Fix it, write it in the method, and never change it mid-study.',
    gate: 'A complete force–distance trace saved for every sample, with all settings recorded.',
  }),
  b({
    do: 'Read both numbers off the trace, not just the peak',
    time: '30 min',
    needs: ['The traces', 'The analysis software, or the Analysis section of this app'],
    how: [
      'Read the maximum detachment force in newtons: the height of the peak.',
      'Calculate the work of adhesion: the area under the force–distance curve, in newton millimetres or millijoules.',
      'Record both for every replicate.',
      'Look at the shape of the curve too: a long tail means the gel stretched before it let go.',
    ],
    detail:
      'The peak force and the work of adhesion can rank formulations differently. The work of adhesion is usually the more meaningful of the two, because it includes how far the gel stretched before failing.',
    tip: 'Report both, and if they disagree say so and explain which you base your conclusion on. That is a sign of a careful thesis, not an inconsistent one.',
    gate: 'Peak force and work of adhesion for every replicate.',
    logs: MUCOADHESION,
    critical: true,
  }),
  b({
    do: 'Replicate properly, across animals',
    logs: MUCO_REPLICATES,
    time: 'Several collection days',
    needs: ['Tissue from at least three different animals', 'At least six pieces per formulation'],
    how: [
      'Run at least six replicates per formulation, taken from at least three animals.',
      'Record which animal each piece came from.',
      'Report the mean, the standard deviation and the animal-to-animal spread separately.',
    ],
    watch:
      'Six pieces from one animal is one animal, not six replicates. Biological variation between animals is usually larger than the difference between your formulations, and if you have not sampled it you cannot claim a difference.',
    gate: 'Six or more replicates from three or more animals, with the animal recorded against each.',
    critical: true,
  }),
  b({
    do: 'Run the controls that make the numbers mean something',
    logs: MUCO_CONTROLS,
    time: '1 day',
    needs: ['Water, plain gellan solution, and a known mucoadhesive such as a carbomer or chitosan gel', 'The same rig'],
    how: [
      'Run water as the negative control: it should give almost nothing.',
      'Run plain gellan at the same concentration as in the formulation.',
      'Run a known strong mucoadhesive as the positive control.',
      'Put your formulation on the same scale as all three.',
    ],
    tip: 'A result that says "0.21 N" means nothing to a reader. A result that says "between plain gellan and a carbomer gel, and five times water" means a great deal.',
    gate: 'Negative, polymer-only and positive controls all run on the same rig in the same session.',
  }),
  b({
    do: 'If there is no tissue, use the mucin method and say so',
    logs: MUCO_MUCIN,
    time: '1 day',
    needs: [
      'Porcine gastric mucin, type II',
      'A viscometer, or a zeta-potential instrument',
      'Simulated nasal fluid',
      'Volumetric glassware',
    ],
    how: [
      'Make a 2 % w/v mucin dispersion in simulated nasal fluid and leave it to hydrate overnight in the refrigerator.',
      'Measure the viscosity of the mucin alone, the formulation alone, and a 1:1 mixture of the two.',
      'Calculate the rheological synergism: the mixture’s viscosity minus the sum of the two separate viscosities.',
      'A positive value means interaction, which is mucoadhesion by this measure.',
    ],
    watch:
      'This is a weaker method than tissue and must be labelled as such in the thesis. It measures interaction with mucin in a tube, not adhesion to a membrane.',
    tip: 'If you can do both, do both. The mucin method lets you screen ten formulations in a day, and then you take the best two or three to tissue.',
    gate: 'A rheological synergism value with the method’s limitation stated.',
  }),
  b({
    do: 'Record it against the formulation, not in a notebook of its own',
    logs: MUCO_RECORD,
    time: '20 min',
    needs: ['The Mucoadhesion section of this app', 'The batch record'],
    how: [
      'Enter peak force, work of adhesion, the number of replicates, the animals, the contact time and the withdrawal speed.',
      'Link the result to the batch it was measured on.',
      'Attach a representative trace.',
    ],
    gate: 'Every result linked to its batch with its conditions and a trace attached.',
  }),
];

// ---------------------------------------------------------------------------
// In vitro release
// ---------------------------------------------------------------------------

export const RELEASE_STEPS: Step[] = [
  b({
    do: 'Check sink conditions on paper before you touch an apparatus',
    logs: RELEASE_SINK,
    time: '30 min at a desk',
    needs: ['Your measured solubility in the receptor medium', 'The dose you will apply', 'The receptor volume of your cells'],
    how: [
      'Write down the dose in milligrams and the receptor volume in millilitres.',
      'Divide: that is the concentration if everything were released.',
      'Compare it with the solubility in the receptor medium. It must be below a third of the solubility, and ideally below a tenth.',
      'If it is not, use a larger receptor volume, a smaller dose, or a flow-through cell — and say which you chose and why.',
    ],
    detail:
      'Without sink conditions the release curve flattens because the receptor is saturating, not because the formulation stopped releasing. The flattening looks exactly like sustained release, which is why this mistake is so often missed.',
    watch:
      'This is the single calculation that most in vitro release studies get wrong, and it invalidates everything downstream. Do it first, write it down, and put it in the methods.',
    gate: 'A written sink calculation showing the final concentration below a third of the solubility.',
    critical: true,
  }),
  b({
    do: 'Prepare the membranes',
    logs: RELEASE_MEMBRANE,
    time: '1 h plus soaking',
    needs: [
      'Dialysis membrane of a stated molecular weight cut-off, usually 12 to 14 kDa',
      'Or synthetic membranes: cellulose acetate or polysulfone, 0.45 µm',
      'Receptor medium, for soaking',
      'Scissors, forceps, and a tray',
    ],
    how: [
      'Cut the membranes to size.',
      'Soak them in the receptor medium for at least 30 min, or overnight for dialysis tubing, so they are fully wetted and equilibrated.',
      'Check each piece against the light for pinholes before you mount it.',
      'Record the membrane type, the cut-off and the batch.',
    ],
    watch:
      'A dry membrane has a different permeability from a wetted one, and the first hour of your release curve is then the membrane wetting rather than the formulation releasing.',
    tip: 'Run one cell with membrane and receptor but no formulation for the whole study, as a blank. It catches leaching from the membrane, which can appear as drug at your wavelength.',
    gate: 'Membranes soaked, checked for pinholes, type and batch recorded.',
  }),
  b({
    do: 'Assemble the cells and get the bubbles out',
    time: '1 h',
    needs: [
      'Franz diffusion cells, with their clamps and stirrer bars',
      'The receptor medium, degassed',
      'A water jacket or bath at 34 °C',
      'A long needle and syringe, for filling the receptor arm',
      'High-vacuum grease, a very little',
    ],
    how: [
      'Grease the ground-glass joint lightly, mount the membrane, and clamp the cell together evenly.',
      'Fill the receptor compartment through the sampling arm with a long needle, tilting the cell so the air leaves.',
      'Tilt and tap the cell until no bubble is left under the membrane. Look up at it from below to check.',
      'Start the stirrer and set the jacket to 34 °C.',
    ],
    watch:
      'An air bubble under the membrane reduces the diffusion area, and it does so by an amount you cannot calculate. Every cell must be checked from below before it is dosed.',
    tip: 'Degas the receptor medium by sonicating it under vacuum for ten minutes first. Bubbles that come out of solution during the run are the ones you cannot remove.',
    gate: 'No bubble visible under any membrane, stirrers running, jacket at 34 °C.',
    critical: true,
    logs: RELEASE_SETUP,
  }),
  b({
    do: 'Let it equilibrate',
    logs: RELEASE_EQUILIBRATE,
    time: '30 min',
    needs: ['The assembled cells', 'A thermometer in one cell’s receptor, or a calibrated jacket'],
    how: [
      'Leave the cells stirring at 34 °C for 30 min.',
      'Check the receptor temperature in one cell with a thermometer.',
      'Remember that the membrane surface sits a little below the jacket temperature, so set the jacket slightly higher if you have measured the difference.',
    ],
    gate: 'Receptor at 34 ± 0.5 °C, stirring steadily.',
  }),
  b({
    do: 'Apply the dose, and let it gel the way it would in the nose',
    logs: RELEASE_DOSE,
    time: '20 min',
    needs: ['A positive-displacement pipette', 'The formulation', 'Simulated nasal fluid', 'A timer'],
    how: [
      'Apply a measured dose — usually 100 to 200 µL — evenly over the membrane.',
      'Add the small volume of simulated nasal fluid that triggers gelation, at the ratio your screening settled on.',
      'Leave it a fixed time to gel before you take the first sample.',
      'Record the exact dose and the exact time of application; that is time zero.',
    ],
    detail:
      'Dosing an ungelled solution measures the release from a solution, not from a gel. If the formulation is meant to gel in the nose, it has to gel on the membrane.',
    watch:
      'Decide whether the cell is occluded or open and keep it the same for every cell. An open cell loses water by evaporation and the gel concentrates as the study goes on.',
    gate: 'A recorded dose, gelled on the membrane, with time zero written down.',
    critical: true,
  }),
  b({
    do: 'Sample on a fixed schedule, and replace what you take',
    logs: RELEASE_SAMPLING,
    time: '8 h, or 24 with a late point',
    needs: [
      'A 1 mL syringe with a long needle, or a positive-displacement pipette',
      'Pre-warmed fresh receptor medium at 34 °C',
      'Labelled vials, one per time point per cell',
      'A written schedule, and a timer with alarms',
    ],
    how: [
      'Write the schedule out and set alarms: 15, 30, 60, 120, 180, 240, 360 and 480 min is a reasonable set.',
      'At each point withdraw a fixed volume — usually 0.5 mL — from the receptor arm.',
      'Replace it immediately with exactly the same volume of fresh medium at 34 °C.',
      'Record the real clock time of every sample, not the nominal one.',
    ],
    watch:
      'Replacing with cold medium drops the receptor temperature and changes the diffusion for the next interval. Keep the replacement medium in the same bath.',
    tip: 'Set a phone alarm for each point and label the vials before you start. At the fourth hour, in a warm laboratory, you will not be labelling accurately from memory.',
    gate: 'Every sample taken at its scheduled time, with the real time recorded and the volume replaced.',
    critical: true,
  }),
  b({
    do: 'Assay the samples against a curve made that day',
    logs: RELEASE_ASSAY,
    time: '4 h',
    needs: ['The validated assay', 'A fresh standard curve in the receptor medium', 'The samples'],
    how: [
      'Make the standard curve in the receptor medium, not in water.',
      'Assay the samples in the order they were taken, with blanks between.',
      'Assay the membrane blank cell’s samples too.',
      'Subtract any blank contribution.',
    ],
    gate: 'Every sample assayed against a same-day curve in the correct medium, with blanks subtracted.',
  }),
  b({
    do: 'Run the controls that tell you what you actually measured',
    logs: RELEASE_CONTROLS,
    time: '1 day',
    needs: ['A drug solution at the same concentration as the formulation', 'A cell with no formulation', 'The same membranes'],
    how: [
      'Run a plain drug solution through the same cells: this shows what the membrane alone does.',
      'If the solution and the formulation release at the same rate, the membrane is the barrier and you have measured the membrane, not the gel.',
      'Run a cell with receptor and membrane only, for the blank.',
    ],
    watch:
      'This control is the difference between "our gel sustains release" and "our membrane sustains release". It is one extra day and it is not optional.',
    gate: 'A free-solution control showing the membrane is not the rate-limiting barrier.',
    critical: true,
  }),
  b({
    do: 'Correct for the sampling and build the profile',
    time: '1 h at a desk',
    needs: ['All the assay results', 'The Analysis section of this app, or a spreadsheet'],
    how: [
      'Correct each point for the drug removed in previous samples: add back the cumulative amount taken out.',
      'Express the result as the cumulative amount released per unit area, in µg/cm², and as a percentage of the dose.',
      'Plot cumulative release against time, with the standard deviation of the replicates as error bars.',
      'State the diffusion area of your cells.',
    ],
    watch:
      'Forgetting the sampling correction makes every later point read low, and the curve then flattens in a way that looks like sustained release. The Analysis section applies the correction for you.',
    gate: 'A corrected cumulative profile per unit area and as a percentage, with error bars.',
    critical: true,
    logs: RELEASE_PROFILE,
  }),
  b({
    do: 'Fit the kinetic models',
    logs: RELEASE_KINETICS,
    time: '1 h',
    needs: ['The corrected profile', 'The Analysis section of this app'],
    how: [
      'Fit zero order, first order, Higuchi and Korsmeyer–Peppas.',
      'Fit Korsmeyer–Peppas only to the first 60 % of release, because that is the range the model is defined over.',
      'Compare by the coefficient of determination and by the Akaike criterion.',
      'Report the release exponent and say what it suggests about the mechanism.',
    ],
    tip: 'Do not force a mechanism onto the data. If the best fit is Higuchi with a release exponent near 0.5, say diffusion controlled; if the exponent is near 1, say erosion or relaxation controlled; if it is between, say both and leave it there.',
    gate: 'Four models fitted, the best one named with its criteria, and the exponent interpreted.',
  }),
  b({
    do: 'Compare formulations with f1 and f2',
    time: '30 min',
    needs: ['Two profiles with at least twelve units each, or as many as you have', 'The Analysis section'],
    how: [
      'Calculate the difference factor f1 and the similarity factor f2.',
      'Use only one point beyond 85 % release, as the guidance requires.',
      'Similar profiles give f2 above 50 and f1 below 15.',
      'If you have fewer than twelve units, say so and treat the result as indicative.',
    ],
    tip: 'f2 is only valid when the relative standard deviation at early points is under 20 % and under 10 % later. Check that before quoting it, and say that you checked.',
    gate: 'f1 and f2 calculated with the rules stated, and the variability requirement checked.',
    logs: RELEASE_STATUS,
  }),
];

// ---------------------------------------------------------------------------
// Ex vivo permeation
// ---------------------------------------------------------------------------

export const PERM_STEPS: Step[] = [
  b({
    do: 'Arrange the tissue and the approvals before you plan anything else',
    logs: PERM_APPROVAL,
    time: 'Weeks, so start at the beginning of the project',
    needs: [
      'The institutional approval for animal tissue use',
      'A slaughterhouse contact, or an approved supplier',
      'A cool box, chilled Krebs–Ringer bicarbonate buffer, and a gas cylinder if you oxygenate it',
      'A collection record sheet',
    ],
    how: [
      'Find out exactly what approval your institution requires and get it in writing.',
      'Arrange collection as soon after slaughter as you can — within an hour is the target.',
      'Prepare chilled, oxygenated buffer the night before.',
      'Record the time of slaughter, the time into the buffer, and the time of mounting, for every single piece.',
    ],
    watch:
      'Tissue viability falls quickly. Permeability rises as the tissue degrades, so late tissue gives flattering results. The times are part of the method, not administration.',
    gate: 'Written approval, a collection arrangement, and a timing record sheet prepared.',
    critical: true,
  }),
  b({
    do: 'Collect and transport it properly',
    time: '2 h',
    needs: ['The cool box with chilled buffer', 'Gloves and a sealed container', 'A thermometer for the box'],
    how: [
      'Put the heads or the excised tissue into chilled buffer immediately at the abattoir.',
      'Keep the box between 2 and 8 °C — put a thermometer in it and check it.',
      'Get back to the laboratory and start dissecting within an hour if you can.',
      'Write every time down as you go.',
    ],
    tip: 'Take twice as much tissue as you think you need. Dissection failures, holes and thin pieces are common, and a second trip to the abattoir costs a week.',
    gate: 'Tissue in cold buffer within minutes of slaughter, box temperature logged.',
    logs: PERM_TISSUE,
  }),
  b({
    do: 'Dissect carefully, and keep the right layer',
    logs: PERM_DISSECT,
    time: '2 h',
    needs: [
      'Dissecting board, scalpel with fresh blades, fine curved scissors, fine forceps',
      'A dissecting microscope or a good lamp and a lens',
      'Chilled buffer in a tray',
      'A cork borer or template for cutting equal pieces',
    ],
    how: [
      'Open the cavity and identify the septal mucosa.',
      'Separate the mucosa from the underlying cartilage and bone with the blunt side of a scalpel and fine forceps, working slowly.',
      'Keep the epithelium with its lamina propria; remove the cartilage.',
      'Cut pieces with the borer so the area is the same every time, and keep them in chilled buffer.',
    ],
    watch:
      'Tearing the epithelium is the commonest problem and it is usually invisible until the integrity check fails. Work slowly, change the blade often, and never pull the tissue.',
    tip: 'Practise the dissection on the first few heads without planning to use them. The tissue is cheap and the technique takes a day to learn.',
    gate: 'Intact pieces of equal area with the epithelium undamaged.',
    critical: true,
  }),
  b({
    do: 'Measure the thickness of every piece',
    logs: PERM_THICKNESS,
    time: '30 min',
    needs: ['A digital micrometer with a flat anvil, or a calibrated thickness gauge', 'Paper towel'],
    how: [
      'Blot each piece once, gently.',
      'Measure the thickness at three places and take the mean.',
      'Record it against the piece’s identifier.',
      'Discard anything much thinner or thicker than the rest.',
    ],
    detail:
      'Permeability depends on thickness, so a study with a wide spread of thicknesses has a wide spread of results for a reason that has nothing to do with the formulation.',
    watch:
      'Do not squeeze the micrometer down. A soft tissue compresses, and a hard measurement reads thin. Close it until it just touches.',
    gate: 'Thickness of every piece recorded, outliers excluded.',
  }),
  b({
    do: 'Mount, and prove integrity before you dose anything',
    time: '1 h',
    needs: [
      'Franz cells with their clamps',
      'An epithelial voltohmmeter, or a solution of a marker such as sodium fluorescein',
      'Krebs–Ringer buffer, oxygenated, at 34 °C',
    ],
    how: [
      'Mount each piece with the mucosal side toward the donor compartment.',
      'Fill the receptor, remove every bubble, and start stirring.',
      'Measure the transepithelial electrical resistance, or run a short marker permeation, before dosing.',
      'Reject any piece outside your pre-set integrity limit.',
    ],
    watch:
      'Dosing without an integrity check means that a torn piece gives you a high permeation result and you have no way of knowing. Set the limit in advance and apply it without exception.',
    tip: 'Write the rejection limit in the method before the first run. Deciding it after you have seen the numbers is how a study loses its integrity, in both senses.',
    gate: 'Every mounted piece passing a pre-set integrity criterion, with the value recorded.',
    critical: true,
    logs: PERM_INTEGRITY,
  }),
  b({
    do: 'Equilibrate',
    logs: PERM_EQUILIBRATE,
    time: '30 min',
    needs: ['The mounted cells', 'The bath at 34 °C'],
    how: [
      'Leave the cells stirring at 34 °C for 20 to 30 min.',
      'Check the receptor temperature in one cell.',
      'Do not let the tissue dry; the donor side should be moist.',
    ],
    gate: 'Cells at 34 ± 0.5 °C, tissue moist, stirring.',
  }),
  b({
    do: 'Dose the three arms in parallel',
    logs: PERM_ARMS,
    time: '30 min',
    needs: [
      'The gel formulation, the same formulation without DDM, and a plain drug solution',
      'A positive-displacement pipette',
      'Simulated nasal fluid for the trigger',
      'At least six cells per arm',
    ],
    how: [
      'Dose all three arms on tissue from the same animal, in the same session.',
      'Apply the same drug amount in each arm, not the same volume, unless the concentrations match.',
      'Trigger the gel arms with nasal fluid and let them gel for the fixed contact time.',
      'Record the exact dose and the time of application for every cell.',
    ],
    detail:
      'The point of the three arms is to separate the effect of the enhancer from the effect of the gel. Without the no-DDM arm you cannot say which component did the work.',
    watch:
      'Running the arms on different days, or on tissue from different animals, confounds the comparison with biological variation and the study cannot be rescued afterwards.',
    gate: 'Three arms dosed in parallel on tissue from the same animals, with doses recorded.',
    critical: true,
  }),
  b({
    do: 'Sample on schedule',
    logs: PERM_SAMPLING,
    time: '6 to 8 h',
    needs: ['Syringes or pipettes', 'Pre-warmed buffer for replacement', 'Labelled vials', 'Alarms'],
    how: [
      'Sample at 15, 30, 60, 120, 180, 240 and 360 min.',
      'Withdraw a fixed volume and replace it with the same volume of warmed buffer.',
      'Record the real time of every sample.',
      'Keep the samples cold and assay them the same day if you can.',
    ],
    gate: 'A complete sampling record with real times and replacement volumes.',
  }),
  b({
    do: 'Assay, plot, and work out the permeability',
    time: '1 day',
    needs: ['The validated assay', 'A same-day curve in the receptor buffer', 'The Analysis section of this app'],
    how: [
      'Assay every sample against a curve made in the same buffer on the same day.',
      'Correct for the sampling volumes.',
      'Plot the cumulative amount per unit area against time and find the straight portion.',
      'The flux is the slope of that line; the apparent permeability is the flux divided by the donor concentration.',
      'Calculate the enhancement ratio for each arm against the plain solution.',
    ],
    watch:
      'Take the slope from the steady-state portion only, not from the whole curve including the lag. The lag time is itself a result and should be reported separately.',
    gate: 'Flux, apparent permeability, lag time and enhancement ratio for every arm.',
    critical: true,
    logs: PERM_RESULT,
  }),
  b({
    do: 'Check the integrity again after the run',
    logs: PERM_AFTER,
    time: '30 min',
    needs: ['The voltohmmeter or the marker solution'],
    how: [
      'Repeat the integrity measurement on every piece at the end of the run.',
      'Compare with the starting value.',
      'A large fall means the tissue deteriorated during the experiment, and that cell’s later points are unreliable.',
      'Report how many cells were excluded and why.',
    ],
    tip: 'Reporting the post-run integrity is rare and it strengthens the study considerably. It shows the permeation you measured happened across intact tissue.',
    gate: 'Post-run integrity recorded for every cell, with exclusions reported.',
  }),
  b({
    do: 'Account for all the drug at the end',
    logs: PERM_BALANCE,
    time: '1 day',
    needs: ['Extraction solvent', 'A homogeniser or a sonicator', 'The assay', 'Swabs for the donor compartment'],
    how: [
      'At the end, collect what is left in the donor compartment and assay it.',
      'Swab and rinse the donor compartment and assay the rinse.',
      'Homogenise the tissue, extract it, and assay the extract — this is the drug retained in the tissue, which matters for a local depot.',
      'Add the receptor, the donor, the rinse and the tissue, and express the total as a percentage of the dose applied.',
    ],
    detail:
      'The drug retained in the tissue is a result in its own right, not a loss. For a nasal product it may be the most interesting number of the three.',
    watch:
      'A mass balance below about 85 % means something is unaccounted for: adsorption to the cell, degradation, or incomplete extraction. Find out which before you report the permeability.',
    gate: 'A mass balance between 85 and 115 %, with tissue retention reported separately.',
    critical: true,
  }),
  b({
    do: 'Fix tissue for histology at the end',
    logs: PERM_HISTOLOGY,
    time: '1 h, then the histology service’s turnaround',
    needs: ['10 % neutral buffered formalin', 'Labelled cassettes or pots', 'The histology service’s instructions'],
    how: [
      'At the end of the run, cut a piece from every arm including the untreated control.',
      'Put it straight into formalin, at least ten times the tissue volume, and label the pot properly.',
      'Send for haematoxylin and eosin staining.',
      'Have the sections scored blind if you possibly can.',
    ],
    tip: 'Fix tissue from every permeation run even if you are not sure you will use it. Processing costs little, and tissue you did not fix cannot be recovered.',
    gate: 'Fixed tissue from every arm and from an untreated control, labelled and submitted.',
  }),
];
