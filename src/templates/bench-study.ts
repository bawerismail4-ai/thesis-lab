// Device, deposition, safety, in vivo, stability and QbD, as a bench
// walkthrough. Same format as bench.ts.

import type { Step } from '../calc/steps';
import { b } from './bench';
import {
  CAST_ACTUATE,
  CAST_ANALYSE,
  CAST_ARMS,
  CAST_BALANCE,
  CAST_COATING,
  CAST_FLOW,
  CAST_GEOMETRY,
  CAST_PHOTO,
  CAST_SETUP,
  CAST_WASH,
  CILIA,
  CILIA_ARMS,
  CILIA_DURING,
  CILIA_HISTOLOGY,
  CILIA_RECOVERY,
  CILIA_REPEATED,
  CILIA_SCORES,
  CILIA_TISSUE,
  CILIA_VERDICT,
  CILIA_VIABILITY,
  DEPOSITION,
  DROPLETS,
  INVIVO_BIOANALYSIS,
  INVIVO_BLOOD,
  INVIVO_BRAIN,
  INVIVO_DESIGN,
  INVIVO_ETHICS,
  INVIVO_IN,
  INVIVO_INDICES,
  INVIVO_IV,
  INVIVO_MUCOSA,
  INVIVO_PK,
  INVIVO_RANDOMISE,
  INVIVO_SAMPLES,
  INVIVO_STATS,
  INVIVO_WELFARE,
  QBD_ALIVE,
  QBD_ATTRIBUTES,
  QBD_CQA,
  QBD_CRITERIA,
  QBD_FACTORS,
  QBD_FISHBONE,
  QBD_PROFILE,
  QBD_RESCORE,
  QBD_RISK,
  QBD_SPACE,
  SHOT_WEIGHT,
  SPRAY_ARMS,
  SPRAY_CLOG,
  SPRAY_DEVICE,
  SPRAY_PATTERN,
  SPRAY_PLUME,
  SPRAY_PROTOCOL,
  SPRAY_TEMPERATURE,
  STABILITY_POINT,
  STAB_ASSAY_READY,
  STAB_DEVICE,
  STAB_FILLED,
  STAB_GELLING,
  STAB_INVENTORY,
  STAB_IN_USE,
  STAB_PHOTO,
  STAB_PLACED,
  STAB_SHELF,
  STAB_TREND,
  STAB_ZERO,
} from './captures';

// ---------------------------------------------------------------------------
// Spray performance
// ---------------------------------------------------------------------------

export const SPRAY_STEPS: Step[] = [
  b({
    do: 'Write the device down completely, as if you had to buy it again',
    logs: SPRAY_DEVICE,
    time: '30 min',
    needs: ['The pump and its bottle', 'Any documentation that came with it', 'A ruler or callipers', 'A camera'],
    how: [
      'Record: manufacturer, model, nominal shot volume, actuator orifice size if it is stated, bottle volume, dip tube length, and the closure type.',
      'Photograph the whole device and the actuator tip close up.',
      'Measure anything the documentation does not state.',
      'Note how many actuations the manufacturer says are needed to prime it.',
    ],
    watch:
      'Spray performance belongs to the device at least as much as to the formulation. A result reported without the device fully described cannot be reproduced by anybody.',
    tip: 'Buy or borrow at least three identical pumps. Device-to-device variation is real, and with one pump you cannot tell it apart from formulation variation.',
    gate: 'A complete device description with photographs.',
    critical: true,
  }),
  b({
    do: 'Fix the priming and actuation protocol and never vary it',
    logs: SPRAY_PROTOCOL,
    time: '30 min',
    needs: ['The pump, filled', 'Paper towel and a bin', 'A balance', 'The protocol written on a card'],
    how: [
      'Write: fill volume, number of priming actuations, the force and speed of actuation, how long between actuations, and the angle the device is held at.',
      'Prime until the shot weight is constant — usually five actuations, but check it on your device by weighing each one.',
      'Decide whether a person or a machine actuates, and say which. If it is a person, it must be the same person.',
      'Tape the card to the bench.',
    ],
    watch:
      'A hand-actuated pump gives a different plume from a machine-actuated one, and a slow press gives a different plume from a fast one. Consistency matters more than which you choose.',
    tip: 'Weigh the first eight actuations of a fresh bottle and plot them. The point at which the weight becomes constant is your priming number, measured rather than assumed.',
    gate: 'A written protocol, a measured priming number, and one named actuator.',
    critical: true,
  }),
  b({
    do: 'Measure the shot weight uniformity',
    time: '1 h',
    needs: [
      'Analytical balance reading to 0.1 mg',
      'Ten pre-weighed vials or weighing boats',
      'The primed device',
      'A stand to hold the device at a fixed angle, if you have one',
    ],
    how: [
      'Weigh each empty vial and write the weight down.',
      'Fire one actuation into each vial, holding the device at the protocol angle.',
      'Weigh each vial again straight away, before anything evaporates.',
      'Calculate every shot weight, the mean, the standard deviation and the relative standard deviation.',
      'Repeat at the beginning, middle and end of the bottle.',
    ],
    watch:
      'Weigh immediately. A 100 mg shot of an aqueous formulation loses measurable weight to evaporation within a couple of minutes on an open balance.',
    tip: 'Test the end of the bottle as well as the beginning. The last few actuations, when the dip tube starts to draw air, are where uniformity fails, and that is what a patient gets on the last day.',
    gate: 'Relative standard deviation under 5 % at the beginning, middle and end of the bottle.',
    logs: SHOT_WEIGHT,
    critical: true,
  }),
  b({
    do: 'Capture the spray pattern',
    logs: SPRAY_PATTERN,
    time: '1 h',
    needs: [
      'A stand that holds the device at a fixed, measured distance below a horizontal surface',
      'Thin-layer chromatography plates, or paper treated with a dye that the formulation wets',
      'A ruler, and a scanner or camera on a fixed stand',
      'Image analysis software, or the free ImageJ',
    ],
    how: [
      'Fix the distance from the actuator tip to the collecting surface — 3 cm and 6 cm are the usual pair — and write it down.',
      'Fire one actuation onto the plate.',
      'Scan or photograph the plate with a ruler in the frame.',
      'Measure the longest and the shortest diameter of the wetted area, and calculate the ovality ratio: the longest divided by the shortest.',
      'Repeat five times at each distance.',
    ],
    detail:
      'An ovality ratio close to 1 means a round, even plume. A high ratio means the spray is lopsided, and a lopsided plume deposits unevenly in the nose.',
    watch:
      'Changing the distance between runs changes the pattern completely. Fix the geometry with a clamp, not by hand.',
    tip: 'Put the ruler in every photograph. Measuring a pattern from an image with no scale is guesswork, and you will not remember the distance in six months.',
    gate: 'Five patterns at each distance, with diameters and ovality measured from scaled images.',
  }),
  b({
    do: 'Photograph the plume geometry from the side',
    logs: SPRAY_PLUME,
    time: '1 h',
    needs: [
      'A dark background and a bright side light, or a laser sheet if you have one',
      'A camera that can do a short exposure, or a phone in slow motion',
      'A stand for the device, and a ruler in the frame',
    ],
    how: [
      'Set the device up vertically against the dark background with a ruler beside it.',
      'Light the plume from the side and film the actuation.',
      'From a frame near the start of the plume, measure the angle of the cone and its width at a stated distance.',
      'Repeat five times.',
    ],
    detail:
      'A wide plume angle deposits more in the front of the nose; a narrow one travels further back. The angle is one of the few device measurements that connects directly to where the drug lands.',
    tip: 'A phone in slow motion against black, with a desk lamp from the side, gives a perfectly usable plume image. Specialist equipment is nice but not necessary for a thesis figure.',
    gate: 'A measured plume angle, from five actuations, with images saved.',
  }),
  b({
    do: 'Measure the droplet size distribution',
    time: '2 h, if you have the instrument',
    needs: [
      'Laser diffraction instrument with a spray module, or a suitable optical sizer',
      'The primed device and a stand',
      'Enough formulation for several actuations',
    ],
    how: [
      'Set the measurement distance from the actuator and record it.',
      'Fire and record: the tenth, fiftieth and ninetieth percentile diameters, and the span.',
      'Record the fraction below 10 µm, because that is the fraction that could reach the lung.',
      'Repeat at least three times.',
    ],
    detail:
      'For nasal delivery the useful range is roughly 30 to 120 µm. Below about 10 µm droplets can be inhaled into the lung, which is a safety concern; much above 120 µm they drip out of the nostril.',
    watch:
      'The percentage below 10 µm is a safety number, not a performance number. Report it even when it is small, and especially when it is not.',
    tip: 'If the laboratory has no sizer, say so and use the optical microscope method on a slide of captured droplets, with the limitation stated. An honest approximate measurement beats a missing one.',
    gate: 'Percentile diameters, the span and the fraction below 10 µm, in triplicate.',
    logs: DROPLETS,
    critical: true,
  }),
  b({
    do: 'Compare the formulation with water and with the placebo',
    logs: SPRAY_ARMS,
    time: '2 h',
    needs: ['The same device, thoroughly rinsed between liquids', 'Distilled water', 'The placebo', 'The formulation'],
    how: [
      'Run shot weight, pattern and droplet size on water, on the placebo and on the formulation.',
      'Rinse the pump through thoroughly and fire it dry between liquids.',
      'Put the three sets of results in one table.',
    ],
    detail:
      'Water tells you what the device can do; the placebo tells you what the viscosity does; the formulation tells you what the drug adds on top. Three columns, and the whole story.',
    tip: 'If the placebo and the formulation behave the same, the drug is not affecting sprayability, and you can do the rest of the device work on placebo and save material.',
    gate: 'A three-way comparison table from the same device in one session.',
  }),
  b({
    do: 'Test it at the storage temperature extremes',
    logs: SPRAY_TEMPERATURE,
    time: '1 day',
    needs: ['Formulation equilibrated at 5 °C, at 25 °C and at 40 °C', 'The device', 'The balance and the pattern setup'],
    how: [
      'Let each sample reach its temperature fully — several hours, not minutes.',
      'Measure shot weight and spray pattern at each temperature, as quickly as you can after taking it out.',
      'Record the sample temperature at the moment of actuation.',
    ],
    watch:
      'A refrigerated gellan formulation is markedly more viscous and may not spray at all. If a patient keeps it in the refrigerator, that is their reality, and your storage statement has to deal with it.',
    tip: 'If it will not spray cold, the instruction "allow to reach room temperature before use" is a legitimate answer — but you must have tested it to be able to write it.',
    gate: 'Shot weight and pattern at 5, 25 and 40 °C with the sample temperature recorded.',
  }),
  b({
    do: 'Check whether it clogs',
    logs: SPRAY_CLOG,
    time: 'Two weeks of a few minutes a day',
    needs: ['A filled device', 'The balance', 'A log sheet'],
    how: [
      'Fire one actuation a day for two weeks, weighing each one, and leave the device sitting with the actuator uncapped between times.',
      'Note any actuation that is weak, misdirected or absent.',
      'At the end, look into the actuator orifice under a lens for dried material.',
      'Then try a deliberately harsh test: leave it a week without use and fire again.',
    ],
    detail:
      'A gelling formulation dries in the orifice between doses, and the dried polymer is exactly what blocks it. This is a real failure mode for this kind of product and it deserves its own test.',
    watch:
      'Clogging appears over weeks, not in a single session, which is why it is so often missed until far too late.',
    tip: 'Run the clogging test in parallel with the stability study. It costs five minutes a day and it answers one of the most practical objections to an in situ gelling spray.',
    gate: 'Fourteen daily actuations logged, with any failure noted, and the orifice inspected at the end.',
  }),
];

// ---------------------------------------------------------------------------
// Nasal cast deposition
// ---------------------------------------------------------------------------

export const CAST_STEPS: Step[] = [
  b({
    do: 'Describe and photograph the cast you are using',
    logs: CAST_SETUP,
    time: '1 h',
    needs: ['The nasal cast, assembled', 'A ruler', 'A camera', 'Any documentation about its origin'],
    how: [
      'Record where it came from: a commercial model, a printed model from published scan data, or one made locally.',
      'Record the material it is printed in and whether it can be opened into sections.',
      'Photograph it assembled and disassembled, with a ruler in frame.',
      'Name the sections you will report: vestibule, turbinates, olfactory region, nasopharynx.',
    ],
    watch:
      'Casts differ enormously, and deposition results from different casts are not comparable. The cast is part of the method and must be described in full.',
    tip: 'If the cast was printed from published anatomy, cite the source of the scan data. That single citation makes the model defensible.',
    gate: 'A full description, photographs, and the named sections.',
    critical: true,
  }),
  b({
    do: 'Fix the administration geometry and write it down',
    logs: CAST_GEOMETRY,
    time: '45 min',
    needs: ['A clamp stand or a jig to hold the device', 'A protractor', 'A ruler', 'A camera'],
    how: [
      'Set the insertion depth into the nostril, usually 5 to 10 mm, and measure it.',
      'Set the angle of the device to the nostril, in degrees from vertical, and measure it with the protractor.',
      'Clamp the device so the geometry cannot change between actuations.',
      'Photograph the whole arrangement with the ruler and protractor visible.',
    ],
    watch:
      'Deposition is extremely sensitive to the angle. A ten-degree difference moves a substantial fraction of the dose from the turbinates to the vestibule. Hand-holding the device makes the whole study unreproducible.',
    tip: 'Test two angles deliberately — a shallow one and a steeper one — and report both. The comparison is itself a finding, and it gives practical advice about how to use the product.',
    gate: 'A clamped, measured and photographed geometry.',
    critical: true,
  }),
  b({
    do: 'Set the inspiratory flow',
    logs: CAST_FLOW,
    time: '45 min',
    needs: ['A vacuum pump or a breathing simulator', 'A calibrated flow meter', 'Tubing and a connector to the cast outlet'],
    how: [
      'Connect the pump to the nasopharyngeal outlet of the cast.',
      'Set the flow with the calibrated meter — 15 L/min for a gentle breath and 30 L/min for a stronger one are reasonable choices.',
      'Record the flow and whether it was constant or cyclic.',
      'If you run with no flow, say so clearly; it is a legitimate choice but a different experiment.',
    ],
    tip: 'Run both flows if you can. For a spray, flow usually matters less than it does for a powder, and showing that with your own data is worth a paragraph.',
    gate: 'A recorded, calibrated flow rate, and its pattern stated.',
  }),
  b({
    do: 'Prepare the cast surface the same way every time',
    logs: CAST_COATING,
    time: '30 min',
    needs: ['A coating solution, such as glycerol or a thin mucin layer', 'A soft brush or a spray', 'Lint-free wipes', 'Water and mild detergent for cleaning'],
    how: [
      'Decide whether the surface is dry or coated and keep it the same for every run.',
      'If coated, apply the coating evenly with the brush or spray and weigh the cast before and after, so the amount is recorded.',
      'Between runs, wash every section, rinse thoroughly, dry completely, and re-coat.',
      'Record the coating and the cleaning procedure in the method.',
    ],
    detail:
      'A dry plastic surface lets droplets bounce and run; a coated one holds them where they land, which is far closer to a real nose.',
    watch:
      'Incomplete cleaning between runs carries drug over into the next one, and the carry-over lands in whichever section was dirtiest. Rinse and assay a blank run to prove the cleaning works.',
    gate: 'A stated surface condition, applied identically, with a clean blank run assayed.',
  }),
  b({
    do: 'Actuate',
    logs: CAST_ACTUATE,
    time: '15 min per run',
    needs: ['The clamped device, primed', 'The flow running', 'A timer'],
    how: [
      'Start the flow and let it stabilise.',
      'Fire the number of actuations one dose would be.',
      'Wait a fixed settling time before you stop the flow — 30 s is reasonable.',
      'Record the exact number of actuations and the settling time.',
    ],
    gate: 'A recorded number of actuations fired under a stable flow with a fixed settling time.',
  }),
  b({
    do: 'Photograph the deposition before you take anything apart',
    logs: CAST_PHOTO,
    time: '20 min',
    needs: ['A camera', 'A ultraviolet lamp, if you use a fluorescent tracer', 'A fixed camera position'],
    how: [
      'If the cast is transparent, or opens, photograph each section with the deposited formulation in place.',
      'Use the same camera position and lighting every run so pictures can be compared.',
      'If you use a fluorescent tracer, photograph under the ultraviolet lamp as well.',
      'Only then start disassembling.',
    ],
    tip: 'The photographs are often more persuasive than the assay numbers, because a reader can see where the dose went. Take them every run, even when you think you will not need them.',
    gate: 'Photographs of every section before disassembly.',
  }),
  b({
    do: 'Disassemble and wash the drug out of every section',
    logs: CAST_WASH,
    time: '2 h',
    needs: [
      'A set of labelled beakers, one per section',
      'A measured volume of recovery solvent per section',
      'Lint-free swabs',
      'A sonicating bath',
      'The actuator and the tubing, which also count as sections',
    ],
    how: [
      'Take the cast apart carefully so nothing transfers between sections.',
      'Wash each section with a measured volume of solvent, swab it, and add the swab to the same beaker.',
      'Sonicate for 10 min.',
      'Do the same for the actuator and for the tubing and filter after the outlet, which is the fraction that went past the nose.',
      'Record the volume used for every section.',
    ],
    watch:
      'Drug left on the actuator is drug that never reached the patient, and it belongs in the mass balance rather than being ignored. The same is true for what blows straight through to the outlet filter.',
    tip: 'Use the smallest recovery volume that still dissolves everything. A large volume dilutes a small deposit below your quantitation limit, and the regions with small deposits are often the interesting ones.',
    gate: 'Every section washed with a recorded volume, including the actuator and the outlet filter.',
    critical: true,
  }),
  b({
    do: 'Assay and work out the regional distribution',
    time: '4 h',
    needs: ['The validated assay and a same-day standard curve', 'The section washings', 'The Analysis section of this app'],
    how: [
      'Assay every section washing against a curve made today in the same solvent.',
      'Convert each to a mass of drug.',
      'Express each section as a percentage of the total recovered and as a percentage of the dose fired.',
      'Report the turbinate and olfactory fractions in particular, because those are the regions that matter for absorption and for nose-to-brain transport.',
    ],
    watch:
      'Report percentage of dose fired, not only percentage of what you recovered. Dividing by the recovered total hides every loss and flatters the result.',
    gate: 'A regional distribution as a percentage of dose fired and of total recovered.',
    logs: DEPOSITION,
    critical: true,
  }),
  b({
    do: 'Check the mass balance',
    logs: CAST_BALANCE,
    time: '30 min',
    needs: ['All the section results', 'The dose fired, by weight'],
    how: [
      'Add every section, the actuator and the outlet filter.',
      'Divide by the dose fired, by weight, and express as a percentage.',
      'If it is below 85 %, find the missing drug before you report anything.',
      'Common hiding places: the joints between sections, the tubing, and adsorption on the cast material.',
    ],
    gate: 'A mass balance between 85 and 115 %, or the loss found and explained.',
    critical: true,
  }),
  b({
    do: 'Compare the formulation, the placebo and water',
    logs: CAST_ARMS,
    time: '1 day',
    needs: ['The three liquids', 'The same cast, geometry and flow'],
    how: [
      'Run water and the placebo through the same geometry.',
      'Compare the regional distributions.',
      'Show whether the gelling formulation stays where it lands while the water runs down to the nasopharynx.',
    ],
    tip: 'This comparison is the point of the whole study: a thin liquid drains, a gelling one stays. Showing that with regional numbers is a strong result.',
    gate: 'Regional distributions for all three liquids under identical conditions.',
  }),
  b({
    do: 'Replicate and analyse',
    logs: CAST_ANALYSE,
    time: '2 days',
    needs: ['At least three runs per condition, five is better', 'The Analysis section'],
    how: [
      'Run each condition at least three times, cleaning fully between runs.',
      'Report the mean and standard deviation per region.',
      'Compare conditions statistically, region by region, with a correction for multiple comparisons.',
      'Draw the result as a stacked bar per condition.',
    ],
    watch:
      'Comparing five regions across three conditions is fifteen tests, and some will come out significant by chance. Say how you corrected for that.',
    gate: 'Three or more replicates per condition with a stated statistical comparison.',
  }),
];

// ---------------------------------------------------------------------------
// Ciliotoxicity and mucosal safety
// ---------------------------------------------------------------------------

export const CILIA_STEPS: Step[] = [
  b({
    do: 'Prepare tissue with cilia you can actually see beating',
    logs: CILIA_TISSUE,
    time: '3 h, and it must be the same morning as collection',
    needs: [
      'Fresh nasal tissue, collected within the hour',
      'Krebs–Ringer bicarbonate buffer, oxygenated, at 25 °C',
      'A microscope with a warmed stage and phase contrast',
      'A high-speed camera, or a camera that can manage at least 100 frames per second',
      'Fine scissors and forceps, slides and coverslips',
    ],
    how: [
      'Cut small pieces of septal mucosa, 2 to 3 mm across, and put them in oxygenated buffer immediately.',
      'Mount a piece in a drop of buffer on a slide, cilia upward, with a coverslip supported so it does not crush the tissue.',
      'Find a ciliated edge under phase contrast at high magnification.',
      'Confirm you can see beating before you commit to that piece.',
    ],
    watch:
      'Crushing the tissue under the coverslip stops the cilia, and a stopped field is not a measurement. Support the coverslip on two slivers of another coverslip.',
    tip: 'Keep the buffer oxygenated and the stage at a recorded temperature. Beat frequency depends strongly on temperature, so a stage that drifts gives a baseline that drifts.',
    gate: 'A field with visibly beating cilia, at a recorded temperature, within hours of collection.',
    critical: true,
  }),
  b({
    do: 'Record the baseline beat frequency',
    time: '1 h',
    needs: ['The microscope and camera', 'Analysis software that can do a frequency transform, or ImageJ', 'A stopwatch'],
    how: [
      'Record at least 10 s of video of at least five different fields on each piece.',
      'Analyse each by taking the intensity of a single pixel line across the beating cilia over time and running a frequency transform.',
      'Record the mean frequency in hertz and the spread between fields.',
      'Do this before any exposure, on every piece.',
    ],
    detail:
      'Normal porcine nasal cilia beat at roughly 8 to 15 Hz at room temperature. A piece far outside that is already compromised and should not be used.',
    watch:
      'Each piece is its own control. Comparing a treated piece against a different untreated piece ignores the enormous variation between pieces and animals.',
    gate: 'A baseline frequency from five fields per piece, within the normal range.',
    logs: CILIA,
    critical: true,
  }),
  b({
    do: 'Expose every arm in parallel, on tissue from the same animal',
    logs: CILIA_ARMS,
    time: '2 h',
    needs: [
      'The formulation; the placebo; buffer as the negative control; and 1 % benzalkonium chloride as the positive control',
      'Pieces from the same animal for all four arms',
      'Pipettes and a timer',
    ],
    how: [
      'Assign pieces from the same animal to all four arms.',
      'Apply each treatment at the same volume, at the same time, for the same contact time — 20 min is a common choice.',
      'Keep every piece in oxygenated buffer apart from its exposure.',
      'Record the exact exposure start and end for each piece.',
    ],
    detail:
      'Benzalkonium chloride is the positive control because it reliably stops cilia. If your positive control does not stop them, the experiment is not working and the negative result means nothing.',
    watch:
      'Running arms on different days, or on different animals, destroys the comparison. All four arms, same animal, same morning.',
    gate: 'Four arms run in parallel on tissue from the same animal, with exposure times recorded.',
    critical: true,
  }),
  b({
    do: 'Measure during the exposure, not only at the end',
    logs: CILIA_DURING,
    time: '1 h',
    needs: ['The microscope and camera', 'A timer'],
    how: [
      'Record video at 5, 10 and 20 min during the exposure, from the same fields where possible.',
      'Analyse each to get the frequency at each time.',
      'Express each as a percentage of that piece’s own baseline.',
      'Note any field where beating has stopped completely, and when.',
    ],
    tip: 'The time course is far more informative than a single end point, and it costs nothing extra because you are at the microscope anyway.',
    gate: 'Frequency as a percentage of baseline at 5, 10 and 20 min for every piece.',
  }),
  b({
    do: 'Wash it off and see whether the cilia recover',
    logs: CILIA_RECOVERY,
    time: '2 h',
    needs: ['Oxygenated buffer, warmed', 'A pipette', 'The microscope and camera'],
    how: [
      'Wash the tissue gently three times with fresh oxygenated buffer.',
      'Return it to buffer and record the frequency at 30, 60 and 120 min after washing.',
      'Express recovery as a percentage of that piece’s own baseline.',
      'Record whether recovery is complete, partial or absent.',
    ],
    detail:
      'Reversible slowing is a very different safety finding from permanent arrest. A formulation that slows cilia by a third for twenty minutes and then recovers fully is a usable formulation; one that stops them permanently is not.',
    watch:
      'Without the recovery phase, a transient effect reads as toxicity. This step is what makes the safety conclusion fair.',
    gate: 'Recovery measured at 30, 60 and 120 min after washing, against each piece’s own baseline.',
    critical: true,
  }),
  b({
    do: 'Fix tissue for histology from every arm',
    logs: CILIA_HISTOLOGY,
    time: '1 h plus the service turnaround',
    needs: ['10 % neutral buffered formalin', 'Labelled cassettes', 'The histology service’s submission form'],
    how: [
      'At the end of the experiment, fix a piece from each of the four arms.',
      'Use at least ten times the tissue volume of formalin and label the pot clearly.',
      'Request haematoxylin and eosin sections.',
      'Ask for the slides to be coded so the scorer does not know which arm is which.',
    ],
    gate: 'Fixed tissue from all four arms, coded for blind scoring.',
  }),
  b({
    do: 'Score the sections against a written scale',
    logs: CILIA_SCORES,
    time: '1 day',
    needs: ['The stained slides', 'A microscope', 'A written scoring scale', 'A second scorer if at all possible'],
    how: [
      'Write the scale before you look: 0 normal; 1 mild, some loss of cilia; 2 moderate, epithelial thinning; 3 severe, loss of epithelium.',
      'Score the coded slides without knowing which arm each is.',
      'Have a second person score them independently and compare.',
      'Only unblind after both have scored.',
    ],
    watch:
      'Scoring your own slides knowing which is your formulation is the strongest bias in the whole study, and it is entirely avoidable by coding the slides.',
    tip: 'A pathologist, or any colleague who is not involved, scoring blind is one of the cheapest ways to make a safety claim credible.',
    gate: 'Blind scores from two scorers, with the agreement between them reported.',
    critical: true,
  }),
  b({
    do: 'Add a cell viability test if you have cell culture',
    logs: CILIA_VIABILITY,
    time: '3 days',
    needs: [
      'RPMI 2650 cells or a similar nasal line',
      '96-well plates, medium, and the MTT or a similar assay kit',
      'A plate reader',
      'Triton X-100 as the positive control',
    ],
    how: [
      'Seed the cells and let them reach confluence.',
      'Expose them to a dilution series of the formulation, the placebo, medium alone and 1 % Triton X-100, for a fixed time.',
      'Run the viability assay and read the plate.',
      'Calculate the viability as a percentage of the medium control, and the concentration that halves it.',
    ],
    tip: 'Cell work complements tissue work, it does not replace it. A monolayer has no mucus and no cilia, so it answers a different question: whether the components are cytotoxic at all.',
    gate: 'A viability curve with its positive and negative controls, and a half-effect concentration.',
  }),
  b({
    do: 'Test repeated exposure, because a migraine patient doses repeatedly',
    logs: CILIA_REPEATED,
    time: '1 day',
    needs: ['Fresh tissue', 'The formulation', 'The microscope and camera'],
    how: [
      'Expose a piece for 20 min, wash, and let it recover for an hour.',
      'Expose it again, wash, and recover again.',
      'Do this three times and record the frequency through the whole sequence.',
      'See whether the recovery after the third exposure is as good as after the first.',
    ],
    detail:
      'A single exposure study does not represent a patient who uses the spray several times in a day and again the next attack. Cumulative effect is the real question.',
    tip: 'This is an original contribution that costs one extra day of microscope time, and almost nobody does it.',
    gate: 'Frequency and recovery recorded through three exposure cycles.',
  }),
  b({
    do: 'Write it up with every control visible',
    logs: CILIA_VERDICT,
    time: 'Half a day',
    needs: ['All the results', 'The Writing section'],
    how: [
      'Plot beat frequency as a percentage of baseline against time for all four arms on one set of axes, including the exposure and the recovery phases.',
      'Put the histology scores in a table with the number of pieces and the number of animals.',
      'State the positive control’s result prominently; it is what validates the negative ones.',
      'Write the safety conclusion in one careful sentence, with its limitations.',
    ],
    tip: 'One figure with four lines, exposure shaded, recovery clear, and the positive control dropping to zero, is the whole safety chapter in a single picture.',
    gate: 'A figure with all four arms, a histology table, and a stated conclusion with limitations.',
  }),
];

// ---------------------------------------------------------------------------
// Stability study
// ---------------------------------------------------------------------------

export const STAB_STEPS: Step[] = [
  b({
    do: 'Make sure the assay is stability-indicating before you start',
    logs: STAB_ASSAY_READY,
    time: 'Already done, but check it',
    needs: ['The validated HPLC report', 'The forced degradation chromatograms'],
    how: [
      'Confirm the method separates every forced degradation product from the drug peak.',
      'Confirm peak purity passed.',
      'If it did not, stop and fix the method. A stability study run with a non-stability-indicating assay produces nothing usable.',
    ],
    watch:
      'A UV assay that measures total chromophore cannot detect a degradation product that still absorbs. Using one for stability is an honest limitation only if you say so in every table.',
    gate: 'A signed validation report confirming the method is stability-indicating.',
    critical: true,
  }),
  b({
    do: 'Plan the whole sample inventory before you make anything',
    logs: STAB_INVENTORY,
    time: '2 h at a desk',
    needs: ['A spreadsheet', 'The chamber availability', 'The number of tests per time point'],
    how: [
      'List the conditions: 25 °C with 60 % humidity for long term, 40 °C with 75 % for accelerated, and 5 °C if the product may be refrigerated.',
      'List the time points: 0, 1, 2, 3 and 6 months accelerated; 0, 3, 6, 9, 12, 18 and 24 months long term.',
      'Count the units needed per point — assay in triplicate, pH, appearance, gelation, viscosity — and add 50 % for repeats.',
      'Multiply it out and write the total number of vials to fill.',
    ],
    watch:
      'Running out of samples at month nine ends the study, and it cannot be restarted from the same batch. Count generously; vials are cheap and time is not.',
    tip: 'Fill more vials than the plan needs and keep the spares in the long-term chamber. A repeat you can do is worth far more than a result you have to explain away.',
    gate: 'A written inventory with the total number of vials, including spares.',
    critical: true,
  }),
  b({
    do: 'Manufacture and fill the stability batches',
    logs: STAB_FILLED,
    time: '2 days',
    needs: [
      'Three independent batches, made on different days',
      'Type I glass vials, or the actual intended container and closure',
      'The spray pumps, if the device is part of the study',
      'Labels with the batch, the condition, the time point and the date',
    ],
    how: [
      'Make three separate batches, not three vials from one batch.',
      'Fill into the container closure system you actually intend to use, not into whatever is in the cupboard.',
      'Label every vial with its batch, condition and pull date before it goes in.',
      'Record the fill volume and the headspace.',
    ],
    detail:
      'Three batches is what a regulator expects and what an examiner will look for. Three vials of one batch tells you about vials, not about the product.',
    watch:
      'The container matters as much as the formulation: a polymer bottle can let water out and oxygen in, and glass can shed alkali. State the container in every table.',
    gate: 'Three independent batches filled in the intended container, all labelled with pull dates.',
    critical: true,
  }),
  b({
    do: 'Test everything fully at time zero',
    logs: STAB_ZERO,
    time: '2 days',
    needs: ['Every test method in the specification', 'The time-zero samples', 'Somewhere to file the raw data'],
    how: [
      'Run the complete panel: appearance, pH, osmolality, assay, related substances, viscosity, gelation time, gel strength, shot weight and droplet size.',
      'Photograph every batch.',
      'File everything under the batch and the time point.',
      'Check the results are within specification before the samples go into the chambers.',
    ],
    watch:
      'A batch that is already out of specification at time zero is not a stability study, it is a failed batch. Check before you commit six months of chamber space.',
    gate: 'A complete time-zero panel, within specification, filed.',
    critical: true,
  }),
  b({
    do: 'Place the samples and start the logs',
    logs: STAB_PLACED,
    time: '1 h',
    needs: ['Calibrated stability chambers', 'A chamber log sheet', 'A data logger if the chamber has no alarm'],
    how: [
      'Put the samples in, in an order you have written down so you can find a specific vial later.',
      'Record the date and time in.',
      'Start a daily temperature and humidity log, or set the logger to record continuously.',
      'Note where the alarm goes if the chamber fails at the weekend.',
    ],
    watch:
      'A chamber excursion nobody noticed invalidates the whole study, and without a log you cannot even tell whether one happened. The log is part of the data.',
    tip: 'Put a maximum–minimum thermometer in the chamber as well as relying on the chamber’s own display. It costs very little and it has saved many studies.',
    gate: 'Samples placed with a written map, date and time recorded, logging started.',
  }),
  b({
    do: 'Pull and test exactly on schedule',
    time: '1 day per time point',
    needs: ['A calendar with every pull date on it', 'The full test panel', 'The time-zero data for comparison'],
    how: [
      'Put every pull date in your calendar with a reminder a week before.',
      'Pull the vials, bring them to room temperature, and record how long that took.',
      'Run the complete panel, the same way as at time zero, with a same-day standard curve.',
      'Record the actual pull date beside the nominal one.',
    ],
    watch:
      'A point pulled three weeks late is still usable if you record the real date and plot against real time. A point pulled late and recorded as nominal is a quiet falsification.',
    tip: 'Test the accelerated points promptly; they move fastest and a delay there costs more information than a delay at twelve months.',
    gate: 'Every time point tested with the full panel, with the real date recorded.',
    logs: STABILITY_POINT,
    critical: true,
  }),
  b({
    do: 'Watch the gelling behaviour, not only the assay',
    logs: STAB_GELLING,
    time: 'Included in each time point',
    needs: ['Simulated nasal fluid made on the test day', 'The gelation test setup'],
    how: [
      'Run gelation time and gel strength at every time point, not only at the beginning and the end.',
      'Use freshly made nasal fluid each time and record its calcium.',
      'Plot gelation time against storage time alongside the assay.',
    ],
    detail:
      'A gellan formulation can hold its assay perfectly while losing the ability to gel, because the polymer depolymerises before the drug degrades. The assay alone would show nothing at all.',
    watch:
      'This is the failure mode specific to your product, and a standard stability panel would miss it completely.',
    gate: 'Gelation time and strength at every time point, plotted against storage time.',
    critical: true,
  }),
  b({
    do: 'Test the device too',
    logs: STAB_DEVICE,
    time: 'Included at the main time points',
    needs: ['Devices filled and stored with the batches', 'The shot weight and pattern setup'],
    how: [
      'Store filled devices alongside the vials.',
      'At each main time point, measure shot weight, spray pattern and whether the actuator has clogged.',
      'Note any leakage, discoloration of the plastic, or difficulty in actuating.',
    ],
    tip: 'The product is the formulation in its device. A formulation that is stable in a vial and unsprayable from its pump at six months has not passed.',
    gate: 'Device performance at each main time point, with clogging noted.',
  }),
  b({
    do: 'Run a photostability study',
    logs: STAB_PHOTO,
    time: '1 week',
    needs: [
      'A photostability chamber, or a light source meeting the guideline with a calibrated meter',
      'Samples in clear containers and identical foil-wrapped controls',
      'The full test panel',
    ],
    how: [
      'Expose to at least 1.2 million lux hours of visible light and 200 watt hours per square metre of near ultraviolet.',
      'Run an identical foil-wrapped sample beside it as the dark control.',
      'Test both at the end with the full panel.',
      'Decide from the result whether the product needs an amber container or a carton.',
    ],
    watch:
      'The foil-wrapped control is what separates the effect of light from the effect of the warmth in the cabinet. Without it the arm is uninterpretable.',
    gate: 'Exposed and dark control both tested, with a packaging conclusion.',
  }),
  b({
    do: 'Run an in-use study',
    logs: STAB_IN_USE,
    time: '4 weeks',
    needs: ['Filled devices', 'A log sheet', 'The test panel'],
    how: [
      'Open a device and use it the way a patient would — a dose a day, or whatever the intended regimen is — for four weeks.',
      'Keep it where a patient would keep it: room temperature, uncapped or capped as they would.',
      'Test the remaining contents at the end: assay, appearance, gelation and microbial quality if you can.',
      'From the result, write the in-use shelf life: how long after first opening the product may be used.',
    ],
    tip: 'The in-use statement is the one a pharmacist reads out to a patient, and almost no student thesis has one. Four weeks of a minute a day gives you it.',
    gate: 'An in-use result and a stated discard-after-opening period.',
  }),
  b({
    do: 'Plot it and judge it',
    logs: STAB_TREND,
    time: '1 day',
    needs: ['All the time point data', 'The Analysis section of this app'],
    how: [
      'Plot assay, related substances, pH, viscosity and gelation time against real elapsed time, for every batch and condition.',
      'Fit the degradation and find the order.',
      'Use the worst of the three batches, not the average, when you estimate the shelf life.',
      'Apply the Arrhenius relationship to the accelerated data only as a supporting estimate, never as a substitute for the long-term data.',
    ],
    watch:
      'Averaging three batches hides the one that fails, and the one that fails is the one that decides the shelf life.',
    gate: 'Plots for every attribute, a fitted degradation order, and the worst-case batch identified.',
  }),
  b({
    do: 'Propose a shelf life and a storage statement',
    logs: STAB_SHELF,
    time: 'Half a day',
    needs: ['The analysis', 'Your supervisor', 'The Writing section'],
    how: [
      'State the shelf life you propose and the data it rests on.',
      'Write the storage statement in the words that would go on a label.',
      'Write the in-use statement.',
      'Say plainly what the data do not yet support, and what further time points would be needed.',
    ],
    tip: 'A carefully limited claim — "the data support twelve months at 25 °C; the twenty-four month point has not yet been reached" — is far stronger than an extrapolated one.',
    gate: 'A proposed shelf life, a storage statement, an in-use statement and a stated limitation.',
    critical: true,
  }),
];

// ---------------------------------------------------------------------------
// Quality by design: risk assessment
// ---------------------------------------------------------------------------

export const QBD_STEPS: Step[] = [
  b({
    do: 'Write the quality target product profile',
    time: 'Half a day at a desk, with your supervisor',
    needs: ['The QbD section of this app', 'The clinical rationale for the product', 'The references for the marketed comparator'],
    how: [
      'Write one row per attribute: the dosage form, the route, the dose, the volume per actuation, the gelation requirement, the pH, the tonicity, the shelf life and the safety requirement.',
      'For each, write the target and the justification, with a reference.',
      'Keep it to one page.',
      'Have your supervisor read and sign it before any experiment is designed.',
    ],
    detail:
      'The target product profile is what everything else is judged against. Written first it directs the work; written last it is decoration.',
    watch:
      'Every target needs a reason. "pH 5.5 to 6.5" is a target; "pH 5.5 to 6.5 because nasal surface pH in healthy adults is around 5.5 to 6.5 and because the drug is stable there" is a justified target.',
    gate: 'A one-page profile with a justification and a reference for every target, signed.',
    critical: true,
    logs: QBD_PROFILE,
  }),
  b({
    do: 'List every quality attribute you could measure',
    logs: QBD_ATTRIBUTES,
    time: '2 h',
    needs: ['The target product profile', 'The QbD section'],
    how: [
      'List them all: appearance, pH, osmolality, drug content, content uniformity, viscosity, gelation time, gel strength, mucoadhesion, release profile, droplet size, shot weight, spray pattern, ciliotoxicity, microbial quality, related substances.',
      'Do not judge them yet; just list them.',
      'Write beside each how it would be measured and in what units.',
    ],
    gate: 'A complete list of candidate attributes with their test methods.',
  }),
  b({
    do: 'Decide which of them are critical, and write why',
    time: 'Half a day',
    needs: ['The list', 'The QbD section’s scoring tool', 'Your supervisor'],
    how: [
      'For each attribute, score the severity of the impact on the patient if it were out of specification, and the likelihood that your process could put it out.',
      'An attribute is critical if the impact on safety or efficacy is high, whatever the likelihood.',
      'Mark each one critical or not, and write one sentence of justification.',
      'Expect gelation time, drug content, droplet size and ciliotoxicity to come out critical.',
    ],
    watch:
      'Marking everything critical is the same as marking nothing critical: the point of the exercise is to choose where the effort goes.',
    tip: 'A borderline attribute can be marked critical provisionally and demoted once you have data. Say so in the record; a living assessment is the point.',
    gate: 'Every attribute marked, with a written justification for each critical one.',
    critical: true,
    logs: QBD_CQA,
  }),
  b({
    do: 'Build the cause-and-effect diagram',
    logs: QBD_FISHBONE,
    time: '2 h, ideally with two or three people',
    needs: ['A whiteboard or a large sheet', 'The QbD section’s diagram tool', 'Colleagues who have made the batches'],
    how: [
      'Put one critical attribute at the head of the fish and draw the usual bones: materials, method, equipment, measurement, environment, people.',
      'Fill in every factor anyone can think of, without filtering.',
      'Do one diagram per critical attribute.',
      'Then mark the factors that appear on more than one diagram; those are the ones worth controlling.',
    ],
    tip: 'Do it with the people who actually make the batches, including the technician. They will name failure causes that never occur to anybody reading papers.',
    gate: 'One diagram per critical attribute, with the shared factors marked.',
  }),
  b({
    do: 'Run the failure mode and effects analysis',
    time: 'Half a day',
    needs: ['The QbD section’s risk tool', 'The diagrams', 'Your supervisor and one other person'],
    how: [
      'For each factor, score severity, occurrence and detectability from 1 to 10, with the scale written down beforehand.',
      'Multiply them for the risk priority number.',
      'Sort by that number, highest first.',
      'Score it with at least two people and record where you disagreed and how you resolved it.',
    ],
    watch:
      'Scores assigned by one person on one afternoon are opinion dressed as analysis. Two scorers and a written scale make it defensible.',
    tip: 'Record the reasoning for the high scores, not only the numbers. In the thesis, the reasoning is what a reader can judge; the numbers alone are unfalsifiable.',
    gate: 'A sorted risk table with written scales and at least two scorers.',
    critical: true,
    logs: QBD_RISK,
  }),
  b({
    do: 'Choose the design factors, their levels and what stays fixed',
    logs: QBD_FACTORS,
    time: '2 h',
    needs: ['The sorted risk table', 'The DoE section of this app', 'The results of the screening work'],
    how: [
      'Take the two or three highest-risk factors you can actually control and make them the design factors.',
      'Set the levels from the screening results, not from guesswork — the centre point and the range you established there.',
      'List everything else as a fixed condition with its value.',
      'Write down why each factor was chosen and why each level was set where it is.',
    ],
    watch:
      'A factor whose range came from a paper rather than from your own screening often turns out to span a region where nothing works. The screening is what makes a design worth running.',
    gate: 'Named factors with justified levels, and a written list of fixed conditions.',
    critical: true,
  }),
  b({
    do: 'Set the acceptance criteria before you run a single batch',
    logs: QBD_CRITERIA,
    time: '2 h',
    needs: ['The target product profile', 'The critical attribute list', 'Your supervisor'],
    how: [
      'For each critical attribute write a numerical limit, not a direction. "Gelation within 60 s at 1:0.2", not "gels quickly".',
      'Write where each limit came from.',
      'Have your supervisor agree them in writing.',
      'Put them in the app so every batch is judged against them automatically.',
    ],
    watch:
      'Criteria written after the results are known are not criteria. Fixing them in advance is the whole reason the conclusion will be believed.',
    tip: 'The app will mark each batch pass or fail against these as you enter the data, so the design of experiments analysis comes with the verdicts already attached.',
    gate: 'Numerical criteria for every critical attribute, agreed and recorded before the first design batch.',
    critical: true,
  }),
  b({
    do: 'Run the experiments, then score the risks again',
    logs: QBD_RESCORE,
    time: 'After the design is complete',
    needs: ['The design results', 'The original risk table'],
    how: [
      'When the design is finished, go back to the risk table.',
      'Re-score occurrence and detectability in the light of what you now know.',
      'Show the before and after risk priority numbers side by side.',
      'Explain any factor that turned out to matter more or less than you expected.',
    ],
    tip: 'The before-and-after risk table is one of the most convincing figures in a quality-by-design thesis, because it shows the assessment was used rather than filed.',
    gate: 'A re-scored risk table with the original beside it and the changes explained.',
  }),
  b({
    do: 'Define the design space and the control strategy',
    time: 'Half a day',
    needs: ['The design analysis', 'The DoE section’s overlay plots'],
    how: [
      'From the overlaid contour plots, mark the region where every critical attribute meets its criterion.',
      'That region is the design space; state its boundaries in the units of the factors.',
      'For each factor, say how it will be controlled in practice: the setting, the tolerance and the in-process check.',
      'Name the point inside the space you will use, and say how far it is from each edge.',
    ],
    watch:
      'A design space stated without the model it came from, and without the number of confirmation runs, is a claim rather than a result.',
    gate: 'Stated design space boundaries and a control strategy for every factor.',
    critical: true,
    logs: QBD_SPACE,
  }),
  b({
    do: 'Keep it alive',
    logs: QBD_ALIVE,
    time: '30 min a month',
    needs: ['The QbD section', 'The month’s results'],
    how: [
      'Each month, look at the risk table and the criteria again.',
      'Update anything that new results have changed, and date the change.',
      'Keep the earlier versions; the version history in this app does that for you.',
      'Note any attribute that has moved from critical to not, or the other way round.',
    ],
    tip: 'A dated trail of changes shows the assessment guided the work. That is the difference between quality by design and a chapter written to look like it.',
    gate: 'A dated update each month, with the earlier versions kept.',
  }),
];

// ---------------------------------------------------------------------------
// In vivo study in rats
// ---------------------------------------------------------------------------

export const INVIVO_STEPS: Step[] = [
  b({
    do: 'Write and submit the ethics protocol, and wait for approval',
    logs: INVIVO_ETHICS,
    time: 'Two to six months — start it at the beginning of the project',
    needs: [
      'Your institutional animal ethics committee’s forms and guidance',
      'The ARRIVE reporting guidelines, as a checklist for what must be in the protocol',
      'A statistician, or the sample size calculator in this app',
      'Your supervisor, and the named veterinary surgeon',
    ],
    how: [
      'Write the hypothesis, the groups, the number of animals per group with its power calculation, and the primary endpoint.',
      'Write the humane endpoints: exactly what signs mean an animal is removed from the study, and who decides.',
      'Write how animals will be allocated and how the analysis will be blinded.',
      'Submit, answer the committee’s questions, and do not order animals until the approval is in your hand.',
    ],
    watch:
      'No animal work of any kind may start before written approval. This is not a formality, and a thesis containing unapproved animal work cannot be examined.',
    tip: 'Submit the protocol in the first months of the project, not when you are ready to dose. Approval takes longer than everybody expects, and the waiting time is free if you spend it on the in vitro work.',
    gate: 'Written approval in hand, with its reference number recorded.',
    critical: true,
  }),
  b({
    do: 'Validate the bioanalytical method in plasma first',
    logs: INVIVO_BIOANALYSIS,
    time: 'Three to four weeks',
    needs: [
      'Blank rat plasma, from animals not in the study',
      'An LC–MS/MS system, or a validated HPLC method with sufficient sensitivity',
      'An internal standard',
      'Protein precipitation solvent, or solid-phase extraction cartridges',
      'A centrifuge, and a freezer at −80 °C',
    ],
    how: [
      'Build the calibration curve in blank plasma, not in buffer, across the range you expect.',
      'Validate selectivity in six different blank plasmas, accuracy and precision at four levels, recovery, matrix effect, and stability — bench top, freeze–thaw across three cycles, and long term in the freezer.',
      'Confirm the lower limit of quantitation is low enough to see the terminal phase of the curve, not only the peak.',
      'Write the method up and have it approved before the first animal is dosed.',
    ],
    watch:
      'A method validated in buffer will fail in plasma, and you will find out after the animals have been used. That is both bad science and an avoidable waste of life.',
    tip: 'Validate the brain tissue method at the same time. Homogenised brain is a harder matrix than plasma and it needs its own recovery and matrix work.',
    gate: 'A signed bioanalytical validation in plasma and in brain, with a limit low enough for the terminal phase.',
    critical: true,
  }),
  b({
    do: 'Acclimatise and randomise the animals',
    logs: INVIVO_RANDOMISE,
    time: 'One week of acclimatisation',
    needs: [
      'The animal house, with its light cycle and temperature recorded',
      'Standard diet and water, unless the protocol restricts them',
      'Cage cards, and a permanent marking method',
      'A randomisation list made before the animals arrive',
    ],
    how: [
      'Let the animals settle for at least seven days before anything is done to them.',
      'Weigh them on arrival and before dosing, and record both.',
      'Generate the randomisation list with a random number generator, not by picking animals out of a cage.',
      'Assign and mark every animal, and keep the key with someone who is not doing the measurements.',
    ],
    watch:
      'Picking animals by hand puts the calm ones in the first group, and calm animals have different physiology. Randomise on paper first.',
    tip: 'Record the weights yourself rather than relying on the animal house records. Dose per kilogram depends on them and a transcription error there changes every result.',
    gate: 'Seven days acclimatisation, weights recorded, randomisation list generated in advance.',
  }),
  b({
    do: 'Prepare and check the dosing solutions on the morning itself',
    time: '2 h on the dosing day',
    needs: [
      'The formulation, the plain drug solution for the nasal control, and the intravenous solution',
      'A 0.22 µm filter for the intravenous solution',
      'The assay, to check the concentrations before dosing',
      'Labelled syringes and pipette tips',
    ],
    how: [
      'Make or thaw the dosing solutions the same morning.',
      'Filter the intravenous solution through 0.22 µm into a sterile vial.',
      'Assay each dosing solution before you dose, so the administered dose is a measured number, not a nominal one.',
      'Work out the volume per animal from that morning’s weights.',
    ],
    watch:
      'Dosing from a solution whose concentration was never checked means every pharmacokinetic parameter rests on an assumption. The assay takes an hour and it anchors the whole study.',
    gate: 'Each dosing solution assayed that morning, and per-animal volumes calculated from that day’s weights.',
    critical: true,
    logs: INVIVO_DESIGN,
  }),
  b({
    do: 'Dose intranasally, the same way in every animal',
    logs: INVIVO_IN,
    time: '2 h',
    needs: [
      'Light anaesthesia as the protocol specifies, and the means to monitor it',
      'A micropipette with a fine flexible tip, or a microsprayer',
      'A timer',
      'A warming pad for recovery',
    ],
    how: [
      'Anaesthetise lightly and hold the animal supine with the head level, as the protocol says.',
      'Instil the volume the protocol allows — usually 10 to 20 µL per nostril in a rat, and no more — slowly, into the nostril, letting the animal breathe it in.',
      'Keep the head in position for a fixed time afterwards so it does not run out.',
      'Record the time of dosing for each animal to the minute, and note anything that ran out of the nose.',
    ],
    watch:
      'A rat nostril takes very little volume. Forcing more in sends it to the lung, which changes the result entirely and is a welfare problem as well. Stay within the protocol volume.',
    tip: 'Practise the instillation technique on the first few animals of a pilot, not on study animals. Technique variation between the first and last animal is a real source of scatter.',
    gate: 'Every animal dosed identically, with the time recorded and any loss noted.',
    critical: true,
  }),
  b({
    do: 'Dose the intravenous arm in parallel',
    logs: INVIVO_IV,
    time: 'Same session',
    needs: ['The filtered intravenous solution', 'A tail vein catheter or needle', 'A restrainer, and a warming method to dilate the vein'],
    how: [
      'Dose the intravenous group in the same session, on the same day, by the same people.',
      'Give it slowly as a bolus into the tail vein and record the exact time.',
      'Note any part of a dose that was not delivered cleanly and exclude that animal if the protocol says to.',
    ],
    detail:
      'The intravenous arm is what makes absolute bioavailability calculable. Without it you can only report relative figures, and the thesis is weaker for it.',
    gate: 'Intravenous arm dosed in the same session with times recorded.',
  }),
  b({
    do: 'Take the blood samples on schedule',
    logs: INVIVO_BLOOD,
    time: '8 h',
    needs: [
      'Heparinised or EDTA tubes, labelled for every animal and time point',
      'A refrigerated centrifuge',
      'Cryovials and a −80 °C freezer',
      'Ice, and a rack',
      'A written sampling schedule with alarms',
    ],
    how: [
      'Sample at 5, 15, 30, 60, 120, 240, 360 and 480 min, by the route the protocol approves.',
      'Keep the total blood taken within the permitted fraction of the animal’s blood volume — use satellite animals or sparse sampling if the schedule would exceed it.',
      'Put every sample on ice, centrifuge within 30 min, separate the plasma, and freeze it at −80 °C.',
      'Record the real clock time of every sample, not the nominal time.',
    ],
    watch:
      'Exceeding the permitted blood volume is both a welfare breach and a source of haemodynamic artefact. Work the total out in advance for every animal and have it on the sheet.',
    tip: 'Label every tube the day before. At the fifth hour, with three people and twelve animals, labelling in real time is where samples get swapped.',
    gate: 'A complete sampling record with real times, plasma separated within 30 min and frozen.',
    critical: true,
  }),
  b({
    do: 'Take brains from the satellite animals',
    logs: INVIVO_BRAIN,
    time: 'Throughout the sampling day',
    needs: [
      'Satellite animals assigned to each time point',
      'Perfusion equipment and chilled saline',
      'Dissecting instruments, a cold plate, and pre-weighed tubes',
      'Liquid nitrogen or a dry-ice bath',
    ],
    how: [
      'At each chosen time point, humanely kill a satellite animal as the protocol specifies.',
      'Perfuse with chilled saline to clear the blood out of the brain vasculature — without this you are measuring blood, not brain.',
      'Remove the brain, and dissect the olfactory bulb separately from the rest if your protocol asks for it.',
      'Weigh each piece into a pre-weighed tube and freeze immediately.',
    ],
    watch:
      'Skipping the perfusion is the commonest flaw in nose-to-brain studies. Residual blood in the brain gives an apparent brain concentration that is really a plasma concentration.',
    tip: 'Keep the olfactory bulb separate. It is the tissue the direct nose-to-brain pathway reaches first, and a difference there is the strongest evidence the pathway exists.',
    gate: 'Perfused brains, olfactory bulb separated, every piece weighed and frozen.',
    critical: true,
  }),
  b({
    do: 'Take the nasal mucosa too',
    logs: INVIVO_MUCOSA,
    time: 'Same sessions',
    needs: ['Dissecting instruments', 'Pre-weighed tubes', 'Formalin, for the histology pieces'],
    how: [
      'Take the nasal mucosa from each satellite animal at the same time points.',
      'Freeze part of it for assay, so you know how much drug is still at the site.',
      'Fix part of it in formalin for histology, to check the formulation did no local damage in vivo.',
      'Record the weight of every piece.',
    ],
    tip: 'The mucosal concentration over time, beside the plasma and brain curves, tells you how long the depot lasted. It is often the most direct evidence that the gel did what it was designed to do.',
    gate: 'Mucosa taken at every satellite time point, split between assay and histology.',
  }),
  b({
    do: 'Assay the plasma and the tissue',
    time: 'Two to three weeks',
    needs: ['The validated bioanalytical method', 'Quality control samples at three levels', 'A homogeniser for the tissue', 'The frozen samples'],
    how: [
      'Thaw samples once only and assay them in the order of the randomisation, not in group order.',
      'Include the quality control samples spread through every analytical run and accept the run only if they pass.',
      'Homogenise tissue in a measured volume, extract, and assay against a curve in the matching matrix.',
      'Keep the analyst blinded to the group where you can.',
    ],
    watch:
      'Assaying group by group means that a drift in the instrument becomes a difference between groups. Randomised run order makes drift noise instead of bias.',
    gate: 'Every run with passing quality controls, samples assayed in randomised order, one freeze–thaw only.',
    critical: true,
    logs: INVIVO_SAMPLES,
  }),
  b({
    do: 'Analyse the pharmacokinetics',
    time: '1 week',
    needs: ['The concentration–time data', 'The Modelling section of this app'],
    how: [
      'Work out the maximum concentration and the time to it directly from the data, without fitting.',
      'Calculate the area under the curve to the last measurable point by the trapezoidal rule, and extrapolate to infinity.',
      'Check the extrapolated part is less than 20 % of the total; if it is more, say so, because the terminal phase is not well enough characterised.',
      'Calculate the terminal rate constant from at least three points on the log-linear tail, and report the coefficient of determination of that fit.',
      'Calculate absolute bioavailability from the nasal and intravenous areas, corrected for dose.',
    ],
    watch:
      'Reporting an area extrapolated to infinity when 40 % of it is extrapolation is reporting a model, not a measurement. Quote the percentage extrapolated every time.',
    gate: 'Full non-compartmental parameters with the extrapolated fraction stated.',
    critical: true,
    logs: INVIVO_PK,
  }),
  b({
    do: 'Calculate the nose-to-brain indices',
    logs: INVIVO_INDICES,
    time: '1 day',
    needs: ['The brain and plasma areas for the nasal and intravenous routes', 'The Modelling section'],
    how: [
      'Drug targeting efficiency is the brain-to-plasma area ratio after nasal dosing divided by the same ratio after intravenous dosing, as a percentage.',
      'The direct transport percentage is calculated from it and says how much of the brain exposure bypassed the blood.',
      'Calculate both for whole brain and for the olfactory bulb separately.',
      'Report the uncertainty, because these indices are ratios of ratios and the errors compound.',
    ],
    watch:
      'These indices are frequently quoted without any measure of uncertainty, which makes a 15 % difference look like a finding. Propagate the error and say what it is.',
    tip: 'An index above 100 % is the evidence for a direct pathway. Below or around 100 %, say honestly that your data do not demonstrate direct transport — that is a legitimate and publishable result.',
    gate: 'Targeting efficiency and direct transport percentage with uncertainty, for brain and olfactory bulb.',
  }),
  b({
    do: 'Compare the groups statistically, as the protocol said you would',
    logs: INVIVO_STATS,
    time: '2 days',
    needs: ['The analysis plan written in the protocol', 'The Statistics section of this app'],
    how: [
      'Use the test you named in the protocol, not the one that gives the answer you want.',
      'Check the assumptions: normality and equal variances, and use a non-parametric test if they fail.',
      'Correct for multiple comparisons across the endpoints.',
      'Report effect sizes and confidence intervals, not only p values.',
    ],
    watch:
      'Changing the statistical test after seeing the data is the commonest way a true result becomes an unbelievable one. The plan was written in the protocol for exactly this reason.',
    gate: 'The pre-specified analysis run, with assumptions checked and effect sizes reported.',
    critical: true,
  }),
  b({
    do: 'Record the welfare observations in full',
    time: 'Throughout',
    needs: ['The observation sheet from the protocol', 'The named veterinary surgeon’s contact details'],
    how: [
      'Record body weight, food and water intake, behaviour and any clinical sign at every observation point.',
      'Record anaesthesia duration and recovery time for each animal.',
      'Record any animal removed from the study, when, and why.',
      'Report all of it in the thesis, including the animals that were excluded.',
    ],
    watch:
      'Animals excluded without a stated reason look like data selection. State every exclusion and its reason, and the number of animals in every figure legend.',
    tip: 'Report the study against the ARRIVE checklist, item by item, as an appendix. It is half a day of work and it makes the chapter publishable.',
    gate: 'Complete welfare records, every exclusion stated, numbers in every figure legend.',
    logs: INVIVO_WELFARE,
  }),
];
