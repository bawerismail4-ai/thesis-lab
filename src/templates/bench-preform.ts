// The preformulation screens, written as a bench walkthrough.
//
// These are the small, repetitive, looking-at-tubes experiments that decide
// everything afterwards and that papers describe in half a sentence. Five
// procedures that the written set did not already cover:
//
//   the hydration matrix          temperature against time against sequestrant
//   mannitol and tonicity         the osmolality curve measured, not borrowed
//   the drug solution alone       pH, colour and what sticks to a filter
//   the combination matrix        all fifteen, not just singles and the quad
//   spray feasibility             can it be sprayed at all, and up to what
//
// THE AMOUNTS ARE A STARTING POINT, as everywhere in this file's siblings.
// They come from the ranges in the references listed with each procedure, are
// not transcribed from any one paper, and are not validated for your gellan
// lot or your equipment. Check them and have your supervisor read them.

import type { Step, StepCapture } from '../calc/steps';
import { b } from './bench';
import type { FieldDef } from '../core/types';

const reps = (id: string, label: string, unit?: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'replicates',
  ...(unit ? { unit } : {}),
  ...(help ? { help } : {}),
});
const num = (id: string, label: string, unit?: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'number',
  ...(unit ? { unit } : {}),
  ...(help ? { help } : {}),
});
const txt = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'text',
  ...(help ? { help } : {}),
});
const note = (id: string, label: string): FieldDef => ({ id, label, type: 'longtext' });
const screen = (id: string, label: string, help: string): FieldDef => ({
  id,
  label,
  type: 'screening',
  help,
});
const pics = (label = 'Photographs'): FieldDef => ({ id: 'photos', label, type: 'photos' });
const yesNo = (id: string, label: string): FieldDef => ({ id, label, type: 'checkbox' });
const pick = (id: string, label: string, options: string[]): FieldDef => ({ id, label, type: 'select', options });
const grid = (id: string, label: string): FieldDef => ({ id, label, type: 'screening' });
const series = (id: string, label: string, xLabel: string, xUnit: string, unit: string): FieldDef => ({
  id,
  label,
  type: 'series',
  xLabel,
  ...(xUnit ? { xUnit } : {}),
  unit,
});
/**
 * Which sample a result is about.
 *
 * Gelation in nasal fluid and spray performance are one section each, run on
 * a rung of the gellan ladder, on a combination matrix or on a design batch.
 * A result box filing into either has to say which, because that is the
 * record's own title.
 */
const sample = (): FieldDef => ({
  id: 'sample',
  label: 'Which sample is this?',
  type: 'link',
  linkTo: ['pre-gellan', 'pre-matrix', 'batches'],
});
const cap = (label: string, into: string | undefined, fields: FieldDef[], expect?: string): StepCapture => ({
  label,
  ...(into ? { into } : {}),
  ...(expect ? { expect } : {}),
  fields,
});

// ---------------------------------------------------------------------------
// 1. The hydration matrix
// ---------------------------------------------------------------------------

export const HYDRATION_STEPS: Step[] = [
  b({
    do: 'Decide the grid before you switch anything on',
    time: '20 min',
    needs: [
      'The gellan container, so you can read the grade and the lot off it',
      'A notebook page ruled into a grid: temperatures down the side, times across the top',
      'Your supplier data sheet, if you have one',
    ],
    how: [
      'Write the four temperatures you will try down the side: 75, 80, 85 and 90 °C.',
      'Write the three times across the top: 10, 20 and 30 min.',
      'That is twelve cells. Decide now which you will actually run — six is usually enough if you run the corners and the middle — and mark them.',
      'Decide the one concentration you will do this at. Use the middle of the range you care about, normally 0.5 % w/v, so the result transfers both ways.',
    ],
    detail:
      'The sources disagree: a supplier puts full hydration of low-acyl gellan at 75 °C or more in soft water without a sequestrant, a practical handbook says 80 to 90 °C for 10 to 20 min, and another source says 85 to 95 °C with shear. That disagreement is exactly why this is measured rather than cited.',
    watch:
      'Running one condition and calling it "hydrated" is the commonest mistake in this whole project. Under-hydrated gellan gives a solution that looks fine, thickens overnight, and makes every later result irreproducible without ever announcing itself.',
    tip: 'Run the whole grid on one day with one lot of gum and one batch of water. A grid spread over three weeks compares days as much as temperatures.',
    gate: 'The grid is on paper, with the cells you will run marked, before anything is weighed.',
    critical: true,
    logs: cap(
      'The grid you are going to run',
      'pre-gellan',
      [
        txt('label', 'Which rung'),
        num('pc', 'Gellan concentration', '% w/v'),
        num('batchVolume', 'Batch volume made', 'mL'),
        num('weighed', 'Gellan actually weighed', 'g'),
        txt('gumLot', 'Gellan grade and lot'),
      ],
      'The weight written down before the balance is touched',
    ),
  }),
  b({
    do: 'Disperse the powder cold, before any heat at all',
    logs: cap(
      'How it was dispersed',
      'pre-gellan',
      [
        yesNo('sprinkled', 'Sprinkled onto a vortex, not tipped in'),
        yesNo('fisheyes', 'Fisheyes or undissolved lumps seen'),
        txt('stirring', 'Stirring'),
      ],
      'Fisheyes never fully hydrate. A lump formed in the first minute is still a lump an hour later.',
    ),
    time: '10 min per flask',
    needs: [
      'Beakers, one per cell of the grid, 100 mL',
      'Distilled water, at room temperature',
      'Gellan gum, low acyl, weighed to 0.1 mg',
      'Magnetic stirrer and small fleas',
      'A spatula with a long handle',
    ],
    how: [
      'Put the water in first and start it stirring fast enough to make a vortex you can see the bottom of.',
      'Sprinkle the gellan down the side of the vortex over about a minute. Do not tip it in.',
      'Keep stirring cold for 10 min. The liquid should look milky and a little cloudy, with no lumps.',
    ],
    watch:
      'Tipping the powder in as one lot makes "fish-eyes": a lump with a wet skin and dry powder inside, which never hydrates no matter how long you heat it. Once formed they do not come out.',
    tip: 'A handbook makes the point plainly: the powder must be well dispersed before any real hydration starts. Cold dispersion is the whole trick.',
    gate: 'No lumps visible against a dark background, before any heat.',
    critical: true,
  }),
  b({
    do: 'Heat each cell of the grid to its own temperature and hold it',
    logs: cap(
      'This cell of the grid',
      'pre-gellan',
      [
        num('hydrationTemp', 'Hydration temperature', '\u00b0C'),
        num('hydrationMin', 'Time held at temperature', 'min'),
      ],
      'The temperature the solution actually reached, not the setting on the plate',
    ),
    time: '30 to 45 min per cell',
    needs: [
      'Hot plate with a thermocouple in the liquid, not in the block',
      'Watch glass to cover each beaker',
      'A timer per beaker, or the app\u2019s timers',
    ],
    how: [
      'Bring each beaker up to its temperature with the lid on, and start timing only when the liquid itself reaches it.',
      'Hold it there for its time, stirring the whole while.',
      'Top up for evaporation at the end with hot distilled water, back to the starting weight. Weigh the beaker before and after.',
      'Let each one cool to room temperature without stirring.',
    ],
    watch:
      'Timing from when the hot plate reaches the set point rather than when the liquid does is the usual way a "90 °C for 20 min" turns out to have been 78 °C for 20 min. Put the probe in the liquid.',
    tip: 'Evaporation is not a rounding error here: 20 min uncovered at 90 °C can take several per cent of the water, which raises the concentration and flatters the viscosity. Cover, and top back up by weight.',
    gate: 'Each beaker back to its starting weight, cooled, and labelled with its cell of the grid.',
    critical: true,
  }),
  b({
    do: 'Check the water before you blame the gum',
    logs: cap(
      'The water',
      'pre-gellan',
      [
        txt('water', 'Water used'),
        note('notes', 'Which water, and its hardness if you know it'),
      ],
      'Calcium in tap water gels the gum before you add anything. Hard water has ruined more gellan ladders than bad technique.',
    ),
    time: '15 min',
    needs: [
      'Distilled or 18.2 M\u03a9 water, the bottle you will use all week',
      'Conductivity meter, or a calcium test strip from an aquarium shop',
      'A clean 100 mL beaker',
    ],
    how: [
      'Measure the conductivity of the water you are about to use and write it down.',
      'If you have no meter, a calcium hardness test strip costs very little and answers the question well enough.',
      'Write the result on the bottle, with the date.',
    ],
    detail:
      'Low-acyl gellan hydrates fully in soft water. In hard water the calcium starts shielding the chains before you want it to, and the gum swells instead of dissolving.',
    watch:
      'A still, a deioniser or a laboratory water unit that has not been serviced quietly drifts. Water that was soft in September may not be in March, and the grid you ran in September will not repeat.',
    tip: 'This takes a quarter of an hour once a month and explains more irreproducible gellan results than any other single check.',
    gate: 'A conductivity or hardness figure written on the bottle.',
  }),
  b({
    do: 'Decide whether you need the sequestrant arm at all',
    logs: cap(
      'The sequestrant decision',
      'pre-gellan',
      [note('prepNotes', 'Whether a sequestrant was needed, and the reason either way')],
      'Decide it once, write it down, and apply it to every rung the same way',
    ),
    time: '20 min',
    needs: ['Sodium citrate, analytical grade', 'A second set of beakers, if you run the arm'],
    how: [
      'If the water test came back soft and the plain grid is giving clear sols, skip this. Do not add a component you do not need.',
      'If the water is hard, or no condition on the plain grid gave a clear sol, run two extra cells with sodium citrate at 0.05 and 0.15 % w/v.',
      'Make them exactly as the others, with the citrate dissolved in the water before the gellan is sprinkled in.',
    ],
    detail:
      'Sodium citrate at 0.05 to 0.15 % w/v is the usual sequestrant level. It binds calcium so the gum can hydrate at a lower temperature.',
    watch:
      'Citrate does not stop binding calcium once hydration is over. It then competes with the calcium in nasal fluid, which is the trigger you are relying on, so every gelation result has to be repeated with and without it. That is a real cost, which is why this is a last resort and not a default.',
    tip: 'If you do add it, make it a declared formulation component in the thesis with its own justification, not a processing aid mentioned in passing.',
    gate: 'Either a written decision not to use it, or two extra cells running.',
  }),
  b({
    do: 'Score every cell the same way, twice',
    time: '30 min, then 10 min the next day',
    needs: [
      'A black card and a white card',
      'Camera, with the same background and distance every time',
      'Viscometer, or a pipette and a stopwatch if you have none',
    ],
    how: [
      'Hold each beaker against the black card, then the white card, and grade the clarity on the app\u2019s scale.',
      'Look for lumps against the black card. Score: none, a few specks, visible lumps, would not disperse.',
      'Measure the viscosity. With no viscometer, time how long a fixed volume takes to run out of a pipette, and say in the thesis that it is a flow time and not a viscosity.',
      'Photograph every beaker, in the same order as the grid.',
      'Cover them and leave them overnight at room temperature.',
      'The next morning, measure the viscosity again.',
    ],
    detail:
      'Two readings 24 h apart is the whole point of the exercise. A sol that is still thickening overnight was not fully hydrated when you made it, whatever it looked like.',
    watch:
      'Scoring clarity under different light on different days makes the grid meaningless. Same corner of the bench, same lamp, same cards.',
    tip: 'Have somebody else grade the photographs without seeing your scores, and put both sets in the app. The agreement figure is worth a line in the methods chapter.',
    gate: 'Every cell photographed and scored, and a second viscosity 24 h later.',
    logs: cap(
      'What each cell gave',
      'pre-gellan',
      [
        num('hydrationTemp', 'Hydration temperature', '°C'),
        num('hydrationMin', 'Time held at temperature', 'min'),
        reps('solViscosity', 'Viscosity of the sol', 'mPa s'),
        reps('viscosity24', 'Viscosity at 24 h', 'mPa s'),
        reps('visSurrogate', 'Flow time, if no viscometer', 's'),
        pics(),
        note('notes', 'What you saw'),
      ],
      'Clear, lump-free, and a viscosity that has not moved overnight',
    ),
  }),
  b({
    do: 'Have the clear ones graded by somebody who did not make them',
    logs: cap(
      'Graded by someone else',
      'pre-gellan',
      [
        pick('clarity', 'Clarity', ['Clear', 'Slight haze', 'Cloudy', 'Opaque']),
        note('notes', 'Who graded them, and whether the two gradings agreed'),
      ],
      'You know which flask you struggled with. Somebody who does not know is the better judge.',
    ),
    time: '20 min',
    needs: ['The photographs, in a random order', 'A second person, briefed on the scale and nothing else'],
    how: [
      'Shuffle the photographs so the grid order is not visible.',
      'Ask the second person to grade clarity on the same scale, without seeing your grades.',
      'Put both sets into the app, which works out how often you agreed and what the worst single disagreement was.',
    ],
    detail:
      'No published grading scale for this exists, which is why the app carries its own and states so. A scale nobody else can apply is one person\u2019s impression; an agreement figure turns it into a method.',
    watch:
      'Showing the second person your grades first produces agreement that means nothing. Shuffle, and grade blind.',
    tip: 'The agreement figure is two lines in the methods chapter and it is the difference between "graded by eye" and "graded by eye, with agreement between two observers of 87 % and no disagreement wider than one point".',
    gate: 'Two sets of grades in the app, and an agreement figure.',
  }),
  b({
    do: 'Pick the condition, and say why in one sentence',
    logs: cap(
      'The condition you picked',
      'pre-gellan',
      [
        num('hydrationTemp', 'Hydration temperature', '\u00b0C'),
        num('hydrationMin', 'Time held at temperature', 'min'),
        pick('verdict', 'Verdict for this rung', ['Carry forward', 'Borderline', 'Rejected']),
      ],
      'One sentence saying why. Every rung from here on is made this way, so the reason has to survive being read in a year.',
    ),
    time: '15 min',
    how: [
      'Take the mildest condition that gave a clear, lump-free sol whose viscosity did not change overnight.',
      'Write that condition into the materials section of every later procedure, with the date you chose it and the lot it was chosen on.',
      'If no condition worked, do not go on. Try a sequestrant arm: sodium citrate 0.05 to 0.15 % lets the gum hydrate at a lower temperature by holding back calcium — but note that it then competes with the calcium you want for gelation, so the gelation screen has to be repeated with and without it.',
    ],
    watch:
      'Choosing the hottest, longest condition "to be safe" is not free: more heat means more evaporation, more chance of degrading the gum, and a longer day. The mildest condition that works is the right answer.',
    gate: 'One condition written down, with the lot it was chosen on.',
  }),
];

// ---------------------------------------------------------------------------
// 2. Mannitol and tonicity
// ---------------------------------------------------------------------------

export const MANNITOL_STEPS: Step[] = [
  b({
    do: 'Find out what the mannitol itself is',
    logs: cap(
      'The mannitol as received',
      'pre-components',
      [
        pick('component', 'Component', ['Dodecyl maltoside', 'Mannitol', 'Sodium citrate', 'Preservative']),
        txt('lot', 'Material and lot'),
      ],
    ),
    time: '20 min',
    needs: ['The mannitol container', 'Analytical balance', 'A watch glass and a desiccator'],
    how: [
      'Write down the grade, the supplier, the lot and the expiry.',
      'Dry a small sample to constant weight and work out the loss on drying, so every later weight can be corrected.',
      'Note whether it is free-flowing or has caked.',
    ],
    detail:
      'Mannitol exists in more than one crystal form and they do not all dissolve at the same rate. For a solution this matters less than it would for a powder, but the lot still belongs in the record.',
    watch:
      'Weighing an undried excipient and calling the figure exact is how a 2 % error enters the osmolality calculation before you have started.',
    tip: 'Do this once per container, not once per experiment.',
    gate: 'Grade, lot and loss on drying written down.',
  }),
  b({
    do: 'Build the osmolality curve on your own osmometer',
    time: '1 h',
    needs: [
      'Mannitol, analytical grade',
      'Distilled water',
      'Class A volumetric flasks, 25 mL, six of them',
      'Osmometer, calibrated that morning with its own standards',
    ],
    how: [
      'Make six mannitol solutions across the range you might use: 1, 2, 3, 4, 5 and 6 % w/v.',
      'Measure each one in triplicate, and write the osmometer\u2019s own calibration standards and the date in the notebook.',
      'Plot measured osmolality against concentration and fit a straight line.',
    ],
    detail:
      'An ophthalmic gellan formulation reached its target with 4.75 % w/v mannitol, and a gellan dry-eye study landed at 292 to 297 mOsm/kg. Those are other people\u2019s formulations on other people\u2019s instruments: your line is what you will quote.',
    watch:
      'Borrowing a percentage from a paper instead of measuring the line is the mistake here. Mannitol\u2019s osmotic coefficient is not 1, and your other excipients contribute as well.',
    tip: 'With no osmometer, calculate the predicted value in the app\u2019s calculators and label it a prediction in every place it appears. A predicted osmolality is a legitimate thing to report; a predicted one presented as measured is not.',
    gate: 'A line with an r² you are willing to show, or an explicit note that this is calculated and not measured.',
    critical: true,
    logs: cap(
      'The calibration',
      'pre-components',
      [
        { id: 'osmolality', label: 'Osmolality against concentration', type: 'series', xLabel: 'Concentration', xUnit: '% w/v', unit: 'mOsm/kg' },
        num('osmPredicted', 'Calculated instead, if no osmometer', 'mOsm/kg'),
        note('notes', 'Instrument, standards and the date they were run'),
      ],
      'A straight line through the range you will use',
    ),
  }),
  b({
    do: 'Check the pH and the clarity of each mannitol solution',
    logs: cap(
      'pH and clarity at each level',
      'pre-components',
      [
        reps('ph', 'pH'),
        note('notes', 'How clear each solution was'),
      ],
    ),
    time: '20 min',
    needs: ['pH meter calibrated that morning', 'A black card and a white card'],
    how: [
      'Measure the pH of each of the six solutions.',
      'Hold each against both cards and confirm it is clear and colourless.',
      'Write both down beside the osmolality.',
    ],
    watch:
      'A mannitol solution that is not clear means the powder has not fully dissolved, and an osmolality measured on it is wrong in a direction you cannot predict.',
    tip: 'Warm gently and stir rather than sonicating: sonication heats the solution and the osmometer wants it at a known temperature.',
    gate: 'All six clear, colourless and with a recorded pH.',
  }),
  b({
    do: 'Work out the mannitol the formulation needs, then check it',
    logs: cap(
      'The level the formulation needs',
      'pre-components',
      [
        num('workingLevel', 'Level the formulation will use', '% w/v'),
        num('osmPredicted', 'Calculated osmolality, if you have no osmometer', 'mOsm/kg'),
      ],
      'Work it out, then measure it. Mannitol is not ideal in solution and the calculation is only a starting point.',
    ),
    time: '30 min',
    how: [
      'Measure the osmolality of the full formulation with no mannitol in it: the drug, the gum and the enhancer all contribute.',
      'Read off the line how much mannitol closes the gap to about 290 mOsm/kg.',
      'Make that formulation and measure it. Do not assume the line holds in the presence of everything else.',
    ],
    detail:
      'An accepted window for an isotonic preparation is 275 to 325 mOsm/kg. Say which window you are using and where you took it from.',
    watch:
      'Sodium chloride is the obvious tonicity agent and the wrong one here: it brings cations, which are the trigger for gellan. That is why mannitol, a non-ionic, is used in ion-sensitive formulations at all.',
    gate: 'Measured osmolality of the real formulation inside the window you declared.',
    critical: true,
  }),
  b({
    do: 'Check the mannitol has not changed how it sprays',
    logs: cap(
      'Does it still spray the same?',
      'pre-spray-perf',
      [
        reps('shotWeight', 'Weight per actuation', 'mg'),
        pick('force', 'How hard it was to press', ['1 easy', '2', '3', '4', '5 very hard']),
      ],
      'Anything that changes the viscosity changes the spray. Check it rather than assume it.',
    ),
    time: '30 min',
    needs: ['The nasal pump', 'Analytical balance', 'The two formulations, with and without mannitol'],
    how: [
      'Fit a fresh pump to each and prime both.',
      'Weigh ten actuations from each.',
      'Compare the mean shot weights and the spread.',
    ],
    watch:
      'Several per cent of a solute changes the viscosity and the surface tension, and both change what a pump does. It is a small effect and worth measuring rather than assuming.',
    gate: 'Mean shot weights within a few per cent of each other.',
  }),
  b({
    do: 'Prove the mannitol has not spoilt the gelation',
    time: '45 min',
    how: [
      'Make two otherwise identical gellan solutions, one with the mannitol and one without.',
      'Run both through the gelation grading at 1:4 with simulated nasal fluid.',
      'Grade, time and photograph both, side by side, in the same session.',
    ],
    watch:
      'Mannitol is non-ionic, so in principle it should not trigger or block gelation. In principle is not a result. It changes water activity and the hydration of the chains, and this is a two-hour experiment that closes the question.',
    tip: 'This pairing — with and without, same session, same observer — is the cheapest and most convincing form of evidence in the whole preformulation chapter. Use it for every excipient.',
    gate: 'Grades within one point of each other, or a written explanation of why not.',
    logs: cap(
      'With and without mannitol',
      'pre-matrix',
      [
        screen('grades', 'Gelation grade at each dilution', 'One row with mannitol, one without'),
        reps('gelTime', 'Gelation time', 's'),
        pics(),
        note('notes', 'Any difference between the two'),
      ],
      'The mannitol changes the osmolality and leaves the gelation alone',
    ),
  }),
  b({
    do: 'Leave both at 4, 25 and 40 degrees for two weeks',
    logs: cap(
      'After two weeks at each temperature',
      'pre-components',
      [note('notes', 'What each sample looked like at 4, 25 and 40 \u00b0C after two weeks')],
      'Mannitol crystallises out of solutions that looked perfectly clear when made',
    ),
    time: '15 min to set up, 15 min at each look',
    needs: ['Type I glass vials with inert closures', 'A fridge, a bench and a 40 \u00b0C oven'],
    how: [
      'Split each formulation, with and without mannitol, across the three temperatures.',
      'Look at 24 h, 7 days and 14 days: clarity, anything settled, anything crystallised.',
      'Photograph each one at each look, against the same background.',
    ],
    detail:
      'Mannitol can crystallise out of a concentrated solution, particularly in the cold. A formulation that is clear on the bench and cloudy in the fridge is a stability finding you want now, not after the optimisation batches.',
    watch:
      'Crystals at the bottom of the cold vial are easy to miss against a white bench. Use a black card and tip the vial.',
    tip: 'The cold arm is the one that finds this. Do not skip it because a nasal spray is stored at room temperature: it will spend time in a cold car and a cold post room.',
    gate: 'No crystallisation at any temperature out to 14 days.',
  }),
  b({
    do: 'Write the tonicity claim out in the words you will use in the thesis',
    logs: cap(
      'The tonicity claim',
      'pre-components',
      [
        pick('verdict', 'What you decided', ['As expected', 'Unexpected \u2014 look again', 'Problem for the formulation']),
        note('notes', 'The claim, in the words you will use in the thesis'),
      ],
      'Say measured or calculated. They are different claims and a reader is entitled to know which.',
    ),
    time: '15 min',
    how: [
      'State the window you are using and where you took it from.',
      'State the measured value, with the instrument and the date it was calibrated, or state plainly that it is calculated.',
      'State what the mannitol did to the gelation and the spray, with the comparison that shows it.',
    ],
    watch:
      'The commonest version of this sentence in student theses is "mannitol was added to make the formulation isotonic", with no number and no measurement behind it. That sentence is worth nothing in a viva.',
    gate: 'Three sentences written, each with a number behind it.',
  }),
];

// ---------------------------------------------------------------------------
// 3. The drug solution on its own
// ---------------------------------------------------------------------------

export const DRUGSOL_STEPS: Step[] = [
  b({
    do: 'Look at the powder before you dissolve any of it',
    logs: cap(
      'The powder, before anything is dissolved',
      'pre-drug',
      [
        txt('drugLot', 'Drug lot'),
        pick('basis', 'Concentrations here are expressed as', ['Sumatriptan succinate (the salt)', 'Sumatriptan (the base)']),
      ],
      'Fix salt or base now, here, once. Getting this wrong scales every concentration in the thesis by 1.4.',
    ),
    time: '20 min',
    needs: [
      'The sumatriptan container, with its certificate of analysis if you have one',
      'A watch glass, a white tile and a black tile',
      'A hand lens',
    ],
    how: [
      'Write down the supplier, the lot, the stated purity and the expiry.',
      'Tip a little onto each tile and describe the colour and the habit: white, off-white, crystalline, needles, powder.',
      'Photograph it against both tiles with a scale beside it.',
      'Note whether it flows or has caked in the container.',
    ],
    detail:
      'A 1 % aqueous solution of the succinate salt has a reported pH near 4.77, which is the first number to check against your own in the next step.',
    watch:
      'Starting a six-month project without a photograph of the starting material is a gap that cannot be filled afterwards, and the first question a difference between lots will raise.',
    tip: 'Do this on the day the container arrives, not on the day you first need it.',
    gate: 'Lot, appearance and photographs recorded.',
  }),
  b({
    do: 'Make the drug solution at the strength the dose actually needs',
    time: '30 min',
    needs: [
      'Sumatriptan succinate, loss on drying known, so the weight can be corrected',
      'Distilled water and the vehicle you intend to use',
      'Class A flasks',
      'pH meter calibrated that morning',
    ],
    how: [
      'Work out the concentration from the dose and the spray volume, not from a paper. The app\u2019s spray-dose calculator does it: dose divided by the volume one or two actuations deliver.',
      'Correct the weight for loss on drying and for the salt-to-base factor, and write both corrections down.',
      'Make the solution and measure its pH straight away.',
      'Make a second solution at half that strength and a third at twice it, if solubility allows.',
    ],
    detail:
      'One nostril takes roughly 100 to 140 µL. A 10 mg dose in 100 µL is 100 mg/mL expressed as base, and more as the succinate salt. Be explicit in the thesis about which of the two every figure refers to.',
    watch:
      'Reporting a concentration without saying whether it is the salt or the base is a genuine ambiguity that can make a 35 % difference. Pick one, say so, and keep to it everywhere.',
    gate: 'Three concentrations made, each with its measured pH.',
    critical: true,
    logs: cap(
      'The solutions',
      'pre-components',
      [txt('label', 'What was studied'), reps('ph', 'pH', ''), note('notes', 'Salt or base, and the corrections applied')],
      'A pH in the range the nose tolerates, and no cloudiness',
    ),
  }),
  b({
    do: 'Watch it dissolve, and time it',
    logs: cap(
      'How it dissolved',
      'pre-drug',
      [
        num('temperature', 'Temperature held at', '\u00b0C'),
        num('shakeSpeed', 'Shaker speed', 'rpm'),
        note('notes', 'How long it took, and whether it needed warming or sonication'),
      ],
      'If it needs heat or sonication to dissolve, say so. It changes how the batch is made every time afterwards.',
    ),
    time: '30 min',
    needs: ['Stopwatch', 'Magnetic stirrer at a fixed speed', 'A clear beaker against a dark background'],
    how: [
      'Add the weighed drug to the vehicle, stirring at a speed you write down.',
      'Start the stopwatch and note when the last crystal goes.',
      'Repeat at the highest concentration you need, which is where it will be slowest.',
      'Note whether anything floats, clumps or sticks to the vessel.',
    ],
    detail:
      'Reported solubility is high, of the order of 100 mg/mL around pH 6.8, so it should go in readily. A dissolution time that is much longer than expected is usually a sign of a caked or a damp lot.',
    watch:
      'Sonicating to make it dissolve faster heats the solution and hides a slow-dissolving lot. Stir, and time it honestly.',
    tip: 'The dissolution time is a one-line record that will later tell you whether a new container behaves like the old one.',
    gate: 'A dissolution time at each concentration, at a recorded stirring speed.',
  }),
  b({
    do: 'Leave it in the light and look again at 24 and 72 hours',
    time: '10 min now, 10 min on each of two later days',
    needs: ['Clear glass vials', 'Amber glass vials', 'A windowsill or a lit bench, and a dark drawer'],
    how: [
      'Split each solution four ways: clear glass in the light, clear glass in the dark, amber in the light, amber in the dark.',
      'Photograph all four against a white card now.',
      'Look and photograph again at 24 h and at 72 h, in the same light, at the same distance.',
      'Assay the light-exposed clear-glass vial at 72 h against the dark amber one.',
    ],
    detail:
      'The published picture is that sumatriptan is stable to acid, base, oxidation and ultraviolet at ambient conditions, and degrades under acid, base and oxidation when heated to 90 °C. So the expected result here is "no change", and the value of the experiment is having shown it in your vehicle rather than citing it.',
    watch:
      'A yellow tinge in the light-exposed vial is worth stopping for. Do not write it off as the glass: assay it against the dark control before deciding.',
    tip: 'This runs in the background of everything else. Set it up on day one and it costs you ten minutes on three separate days.',
    gate: 'Assay at 72 h within a few per cent of the dark control, or a finding to report.',
    logs: cap(
      'Colour and assay over three days',
      'pre-components',
      [txt('colour72', 'Colour at 0, 24 and 72 hours'), pics(), note('notes', 'Light, glass and the assay comparison')],
      'No visible change and an assay that has not moved',
    ),
  }),
  b({
    do: 'Find out what the plastic keeps',
    logs: cap(
      'What the plastic kept',
      'pre-drug',
      [
        reps('filterLoss', 'Drug lost on the filter', '%'),
        note('notes', 'Concentration before and after standing in the plastic, and for how long'),
      ],
      'Adsorption onto the container looks exactly like degradation on an assay, and is fixed completely differently',
    ),
    time: '20 min now, 10 min the next day',
    needs: ['Glass vials', 'The plastic the formulation will actually touch: the spray bottle, pipette tips, syringes'],
    how: [
      'Put the same solution into glass and into each plastic.',
      'Assay all of them now and again at 24 h.',
      'Compare the plastics against the glass, not against each other.',
    ],
    watch:
      'Adsorption to plastic is a real and quiet loss for many drugs, and the spray bottle is plastic. Finding a 5 % loss here explains a content result later that would otherwise look like a formulation problem.',
    tip: 'Include the actual bottle you will use, not a generic tube. The bottle is the one piece of plastic the product spends its life in.',
    gate: 'Each plastic within 2 % of the glass control at 24 h.',
  }),
  b({
    do: 'Find out what the filter keeps',
    time: '30 min',
    needs: ['0.45 µm syringe filters, at least two different membranes', 'Syringes', 'The validated assay'],
    how: [
      'Assay the solution unfiltered.',
      'Filter 5 mL, discard the first 1 mL, and assay the rest.',
      'Repeat with a second membrane type.',
      'Repeat the whole thing with the enhancer present, because a surfactant changes what sticks.',
    ],
    detail:
      'Losses of 5 to 15 % on a filter are ordinary and silent: every assay afterwards reads low by that much, and nothing in the result looks wrong.',
    watch:
      'Testing the filter in water and then using it on a gel is not a test. Do it in the matrix you will actually filter.',
    tip: 'If one membrane keeps the drug and another does not, that is not a problem, it is the answer: use the one that does not, and report the comparison.',
    gate: 'Recovery after filtration within 2 % of unfiltered, with the enhancer present.',
    critical: true,
    logs: cap(
      'Filter adsorption',
      'pre-drug',
      [reps('filterLoss', 'Drug lost on the filter', '%'), txt('filter', 'Filter type and pore size'), note('notes', 'Membranes compared')],
      'Under 2 % lost, with the surfactant present',
    ),
  }),
  b({
    do: 'Try the freeze and the heat, deliberately',
    logs: cap(
      'Freeze and heat, on purpose',
      'pre-drug',
      [
        pick('coldChallenge', 'Cold challenge: clear at 2 to 8 \u00b0C?', ['Stayed clear', 'Crystals that redissolved on warming', 'Crystals that did not redissolve', 'Not done']),
        note('notes', 'What the heat did, and whether anything came back on cooling'),
      ],
      'A product ships in winter and sits in a hot car. Find out now, not from a customer.',
    ),
    time: '2 days, mostly unattended',
    needs: ['A freezer at about \u221221 \u00b0C', 'A 40 \u00b0C oven', 'Vials of the solution, in triplicate'],
    how: [
      'Put three vials through three freeze-thaw cycles between \u221221 \u00b0C and room temperature.',
      'Put three more at 40 \u00b0C for 48 h.',
      'Keep three at room temperature as the control.',
      'Look at all nine, then assay them against the control.',
    ],
    detail:
      'The published stress picture is that sumatriptan survives acid, base, oxidation and ultraviolet at ambient and degrades when those are applied at 90 \u00b0C. Forty degrees is therefore expected to be uneventful, and the freeze is about the solution rather than the molecule.',
    watch:
      'Do not take this as the formal forced-degradation study. That belongs with the validated stability-indicating HPLC method, which is a separate procedure. This is a screen, and should be labelled as one.',
    gate: 'Assays within a few per cent of the control, or a finding to carry into the stability work.',
  }),
  b({
    do: 'Write the drug substance section of the thesis now, while it is fresh',
    logs: cap(
      'The drug substance section',
      'pre-drug',
      [
        pick('verdict', 'What you decided', ['Dissolves with room to spare', 'Dissolves but tight \u2014 lower the dose', 'Will not reach the dose in this volume', 'Dissolved but failed the hold']),
        note('notes', 'The paragraph, written while the work is fresh'),
      ],
    ),
    time: '30 min',
    how: [
      'Set down the lot, the appearance, the dissolution behaviour, the pH at each concentration, the light result, the filter result and the plastic result.',
      'Say for each one whether it was measured or taken from the literature, and give the source for anything taken.',
      'List what you did not do and why.',
    ],
    tip: 'Thirty minutes here saves a day in six months, and the list of what you did not do is the part that makes a viva comfortable rather than uncomfortable.',
    watch:
      'Writing it later means writing it from memory. Every number in this procedure is small and forgettable, and each one is the answer to a question somebody will ask.',
    gate: 'A draft section, with sources beside anything not measured.',
  }),
];

// ---------------------------------------------------------------------------
// 4. The combination matrix
// ---------------------------------------------------------------------------

export const MATRIX_STEPS: Step[] = [
  b({
    do: 'Lay out all fifteen combinations before you make any of them',
    time: '30 min',
    needs: [
      'Fifteen labelled vials, type I glass, same size',
      'A rack that holds them in the order of the table',
      'The app, with a combination matrix started',
    ],
    how: [
      'In the app, start a screening table and choose the combination matrix. It makes the fifteen rows for you: four singles, six pairs, four triples and the quad.',
      'Label the vials to match the rows, in the same order.',
      'Fix the concentrations now and write them in: the same gellan %, the same drug mg/mL, the same DDM % and the same mannitol % wherever each appears.',
      'Decide the four observations you will make on every vial and no more: clarity, pH, whether it is still clear at 24 h, and a note.',
    ],
    detail:
      'Fifteen vials with four observations is sixty readings and a morning. Fifteen vials with twelve observations is a week, and the extra eight are the ones that never get finished.',
    watch:
      'Changing the gellan concentration between the "gellan alone" vial and the "gellan + drug" vial destroys the comparison, which is the only thing the matrix is for. Same level everywhere.',
    tip: 'The pair that matters most is gellan with sumatriptan. Gellan sets when cations shield its carboxyl groups, and sumatriptan is a protonated base, so the drug is not a spectator. Published work on small cationic drugs against gellan gelation is thin, which makes this row worth doing carefully.',
    gate: 'Fifteen vials labelled, concentrations written down, four observations chosen.',
    critical: true,
    logs: cap(
      'The matrix',
      'pre-matrix',
      [
        txt('label', 'Study'),
        txt('levels', 'Concentrations used'),
        screen('matrix', 'The matrix', 'All fifteen combinations'),
      ],
      'Fifteen rows, the same four observations on each',
    ),
  }),
  b({
    do: 'Fix the level of each component, with a reason for each',
    logs: cap(
      'The level of each component, and why',
      'pre-matrix',
      [
        txt('levels', 'Concentrations used'),
        note('notes', 'The reason for each level, one line each'),
      ],
      'Each level needs a reason from the work already done, not a round number',
    ),
    time: '30 min',
    how: [
      'Gellan: the middle of the window the gelation screen and the spray ladder leave open.',
      'Sumatriptan: the concentration the dose and the spray volume require.',
      'Dodecyl maltoside: 0.2 % w/v is the level in a marketed sumatriptan spray with this enhancer, and patents claim 0.01 to 2 %. Start at 0.2 %.',
      'Mannitol: whatever your own osmolality line says brings the formulation to about 290 mOsm/kg.',
      'Write all four down with the reason beside each, before any vial is made.',
    ],
    detail:
      'No critical micelle concentration for dodecyl maltoside was found in the search behind this procedure, so the enhancer level here rests on a marketed product and on patent ranges, not on a measured micellar transition in your vehicle. If you need one, measure it by surface tension; that is its own procedure.',
    watch:
      'Picking levels after seeing the first few vials turns a designed screen into an anecdote. Fix them first and write them down.',
    gate: 'Four levels written down, each with a reason.',
    critical: true,
  }),
  b({
    do: 'Make them in one session, in the same way',
    logs: cap(
      'Made in one session',
      'pre-matrix',
      [note('notes', 'Who made them, in what order, and anything that differed between vials')],
      'One session, one person, one method. A matrix made over three days measures the three days.',
    ),
    time: '2 to 3 h',
    how: [
      'Make the gellan stock first, hydrated at the condition you chose, and stood overnight.',
      'Make each vial from that one stock, so no vial carries a different batch of gum.',
      'Add components in the order you fixed, below 45 °C, stirring slowly once any enhancer is in.',
      'Bring every vial to the same final volume.',
    ],
    watch:
      'A surfactant solution foams, and foam carries drug to the surface and ruins both the look and the assay. Stir slowly once the DDM is in, and let the foam collapse before you judge clarity.',
    tip: 'Make the vials in the order of the table, not in the order that is convenient. It takes the same time and the rack then reads like the table.',
    gate: 'All fifteen made the same day from the same stock.',
    critical: true,
  }),
  b({
    do: 'Let the foam go before you judge anything',
    logs: cap(
      'After the foam went',
      'pre-matrix',
      [
        yesNo('premature', 'Did anything gel in the bottle'),
        note('notes', 'How long the foam took to collapse, and what was underneath it'),
      ],
      'DDM foams. Foam reads as haze, and haze reads as incompatibility that is not there.',
    ),
    time: '1 h, unattended',
    how: [
      'Stand the rack still for an hour after the last vial is made.',
      'Do not grade clarity while there is foam on top: foam reads as cloudiness and it is not.',
      'Tap any vial whose foam is stubborn, or leave it until the next look.',
    ],
    needs: ['Somewhere the rack will not be knocked', 'A timer'],
    watch:
      'Every vial containing the enhancer will foam, and the six that contain it are exactly the six the matrix is being run to study. Grading them through foam gives you six false positives.',
    tip: 'Make the enhancer-containing vials first, so they have the longest to settle while you make the others.',
    gate: 'No foam on any vial.',
  }),
  b({
    do: 'Walk down the rack and fill one column at a time',
    logs: cap(
      'This column of the matrix',
      'pre-matrix',
      [
        grid('matrix', 'The matrix'),
        txt('precipitate', 'Anything that came out of solution'),
      ],
      'One column at a time, the same way down the rack, so the order of looking does not become part of the result',
    ),
    time: '45 min',
    needs: ['Black and white cards', 'pH meter', 'Camera'],
    how: [
      'Open the matrix in the app and pick the clarity column. Grade all fifteen, in order, without stopping to do anything else.',
      'Switch to the pH column and measure all fifteen.',
      'Photograph the whole rack, then each vial that is not clear.',
      'Cover the rack and leave it at room temperature.',
    ],
    detail:
      'Filling a column at a time rather than a vial at a time is what makes this take forty-five minutes instead of three hours, and it keeps the judgement consistent: you are comparing fifteen tubes against each other, not fifteen tubes against your memory.',
    watch:
      'A vial that clouds only after standing is the normal case in this system. Judging at the bench and never looking again is how an incompatibility reaches the design of experiments.',
    gate: 'Every vial graded on every column, and photographed.',
  }),
  b({
    do: 'Look again the next morning, and at 7 days',
    time: '20 min each time',
    how: [
      'Grade the same columns again, 24 h later, in the same light.',
      'Record anything that has settled, clouded, gelled in the vial or separated.',
      'Repeat at 7 days.',
      'Run the surviving combinations through the gelation check: a vial that no longer sets on nasal fluid has failed even if it looks perfect.',
    ],
    watch:
      'Premature gelation in the vial is the specific failure to watch for in the gellan-plus-drug rows. If it happens, the formulation is not viable as made, and that is a finding worth reporting, not a disaster.',
    gate: 'Each combination carried forward or written off, with the reason.',
    logs: cap(
      'What standing did',
      'pre-matrix',
      [
        { id: 'premature', label: 'Did anything gel in the bottle', type: 'checkbox' },
        txt('precipitate', 'Anything that came out of solution'),
        pics(),
        note('notes', 'What changed, and when'),
      ],
      'Nothing clouded, nothing settled, nothing set in the vial',
    ),
  }),
  b({
    do: 'Screen the order of addition as its own experiment',
    time: 'half a day',
    how: [
      'Take the full four-component composition and make it three or four different ways: gellan hydrated first then drug, drug dissolved in the cold dispersion then heated, DDM in before hydration, DDM in after.',
      'Make them in the same session from the same stocks.',
      'Compare them on clarity, viscosity, gelation grade and whether they spray.',
    ],
    detail:
      'In other fields, compositions that were identical on paper were stable only when the polymer and the surfactant met before the third component went in. Whether that holds here is a question nobody has answered for this system.',
    watch:
      'If the order turns out to matter, every earlier result was obtained with one particular order. Say which, in the methods chapter, rather than leaving it to be inferred.',
    tip: 'This is unusual in student work and very defensible: it is a named, tested variable rather than an unstated habit.',
    gate: 'One order chosen and written into the formulation procedure, with the comparison that chose it.',
    logs: cap(
      'Order of addition',
      'pre-matrix',
      [screen('order', 'Order of addition screened', 'One row per way of making it'), note('notes', 'Which order was chosen, and why')],
      'Either no difference, which is worth stating, or a clear winner',
    ),
  }),
  b({
    do: 'Read the matrix as a whole, not row by row',
    logs: cap(
      'The matrix read as a whole',
      'pre-matrix',
      [
        num('phShift', 'pH shift against the single components'),
        num('viscosityChange', 'Viscosity change on mixing', '%'),
        pick('verdict', 'What you decided', ['No interaction seen', 'An interaction worth reporting', 'Incompatible as made']),
      ],
      'Compare each combination against its own single components. An effect that is just the sum of the parts is not an interaction.',
    ),
    time: '30 min',
    needs: ['The filled matrix in the app', 'The photographs'],
    how: [
      'Look down each column for the rows that stand out, rather than reading each row in turn.',
      'For every pair that misbehaved, check whether either of its singles did. A pair that fails where both singles passed is an interaction.',
      'For every triple that misbehaved, check its three pairs the same way.',
      'Write the interactions you found, and the ones you looked for and did not find.',
    ],
    detail:
      'This is the whole reason for making all fifteen rather than four and one. An effect that appears only when two components are together cannot be seen in a design that never puts exactly those two together and nothing else.',
    watch:
      'The absence of an interaction is a result and belongs in the thesis. Reporting only what went wrong leaves a reader unable to tell what was tested.',
    tip: 'The app\u2019s findings line names the combinations that passed your rule. Quote it, then explain it.',
    gate: 'Every interaction found written down, and the ones looked for and not found listed too.',
  }),
];

// ---------------------------------------------------------------------------
// 5. Spray feasibility
// ---------------------------------------------------------------------------

export const SPRAYABILITY_STEPS: Step[] = [
  b({
    do: 'Set the ladder up with the pump you will actually use',
    time: '30 min',
    needs: [
      'The nasal pump and bottle you intend to use, several of them',
      'The gellan ladder solutions, 0.1 to 1.0 % w/v',
      'Analytical balance reading to 0.1 mg',
      'Paper towel, and a bin for the spent sprays',
    ],
    how: [
      'Record the pump: make, the volume it is meant to deliver per actuation, and the lot if it has one.',
      'Fit a fresh pump to each concentration. Do not move one pump down the ladder: a pump that has been through the thick solutions is not the pump you started with.',
      'Prime each one over a towel until the spray looks steady, and count the actuations it took.',
    ],
    detail:
      'This is the question that bounds the whole project: the highest gellan concentration that still sprays is the ceiling of your design space, and no factorial design above it is worth running.',
    watch:
      'Testing sprayability with a pipette or a syringe tells you nothing. A pump has a metering chamber and a swirl chamber, and a liquid that pours perfectly can refuse to atomise.',
    tip: 'Buy or beg more pumps than you think you need. Reusing one across the ladder is the single commonest reason a sprayability result cannot be repeated.',
    gate: 'One fresh pump per concentration, each primed, with the priming count written down.',
    critical: true,
    logs: cap(
      'The ladder',
      'pre-spray-perf',
      [
        sample(),
        txt('pump', 'Pump and bottle'),
        num('primeCount', 'Actuations to prime'),
        screen('ladder', 'What the pump did, at each concentration', 'Sprays, streams, drips or blocks'),
      ],
      'Every concentration tried with its own pump',
    ),
  }),
  b({
    do: 'Make the ladder itself, from one stock',
    logs: cap(
      'The ladder, from one stock',
      'pre-spray-perf',
      [
        txt('pump', 'Pump and bottle'),
        note('notes', 'The stock it was diluted from, and how each rung was made'),
      ],
      'One stock, diluted down. Rungs made separately differ by their making as much as by their concentration.',
    ),
    time: '2 h',
    needs: [
      'One gellan stock at 1.0 % w/v, hydrated at the chosen condition and stood overnight',
      'Ten volumetric flasks',
      'Distilled water',
    ],
    how: [
      'Dilute the single stock down to 0.9, 0.8 and so on to 0.1 % w/v. Do not make ten separate batches.',
      'Let every dilution stand for at least an hour, and preferably overnight, before it is sprayed.',
      'Measure the viscosity of each one, so the ladder has a number against it and not only a concentration.',
    ],
    detail:
      'Ten rungs of 0.1 % from 0.1 to 1.0 % w/v covers the whole plausible range. The nasal working window reported for gellan after dilution is roughly 0.4 to 0.7 %, so the rungs that matter most are in the middle, and the ends are there to show where the behaviour changes.',
    watch:
      'Ten separately hydrated batches would make this a test of your hydration consistency rather than of concentration. One stock, diluted.',
    tip: 'Spraying a sol that was made an hour ago and one that was made yesterday can give different answers. Let them all stand the same time, and say how long in the methods.',
    gate: 'Ten dilutions from one stock, stood the same length of time, each with a viscosity.',
    critical: true,
  }),
  b({
    do: 'Grade what the pump actually did, one concentration at a time',
    time: '45 min',
    how: [
      'Spray each one into the air against a dark background and grade it: sprays as a cone, streams as a jet, drips as drops, or will not come out at all.',
      'Note how hard it was to press, on a scale of 1 to 5.',
      'Actuate ten times in a row and see whether it blocks.',
      'Stand them overnight and try again the next morning.',
    ],
    detail:
      'A four-point scale is enough. The difference between "sprays" and "streams" decides the formulation; the difference between two kinds of good spray does not, and is the business of the instrumented tests later.',
    watch:
      'Judging the cone by eye from different distances gives different answers. Same distance, same background, same person, and photograph it.',
    gate: 'Every rung graded, and the overnight recovery checked.',
    logs: cap(
      'What it did',
      'pre-spray-perf',
      [
        sample(),
        { id: 'force', label: 'How hard it was to press', type: 'select', options: ['1 easy', '2', '3', '4', '5 very hard'] },
        { id: 'blocking', label: 'Blocked after ten actuations', type: 'checkbox' },
        { id: 'overnight', label: 'Recovered after standing overnight', type: 'checkbox' },
        pics(),
        note('notes', 'What the spray looked like'),
      ],
      'A clean cone, no blocking, and it still works the next day',
    ),
  }),
  b({
    do: 'Check it still works at the end of the bottle',
    logs: cap(
      'Near the end of the bottle',
      'pre-spray-perf',
      [
        reps('shotEnd', 'Weight per actuation near the end of the bottle', 'mg'),
        series('tailOff', 'Shot weight to container exhaustion', 'Actuation', '', 'mg'),
      ],
      'The last doses are doses too. A pump that fails at 80 % full is a product that short-doses a patient with a migraine.',
    ),
    time: '30 min',
    how: [
      'Take the highest concentration that sprayed and empty the bottle down to the last few actuations.',
      'Grade the spray again at the start, in the middle and at the end of the container.',
      'Note the actuation at which it stops behaving.',
    ],
    needs: ['A full bottle of the top usable concentration', 'A towel and a bin'],
    detail:
      'Regulatory guidance asks for spray performance across the life of the container, not only from a freshly primed bottle. A formulation that sprays for twenty actuations and then stops is not a formulation.',
    watch:
      'The dip tube reaches a point where it draws air as well as liquid. That is the container, not the formulation, and the two are easy to confuse. Note where it happens and whether it recovers when you tilt the bottle.',
    tip: 'Do this once, on the top concentration only. It is slow, and the answer transfers down the ladder.',
    gate: 'The spray grade holding from the first actuation to near the last.',
  }),
  b({
    do: 'Weigh ten actuations, one at a time',
    time: '30 min per concentration',
    needs: ['Analytical balance to 0.1 mg', 'A stand so the bottle is held the same way every time'],
    how: [
      'Weigh the bottle, actuate once into a towel, weigh again. The difference is that shot.',
      'Do that ten times without re-priming.',
      'Work out the mean, the standard deviation and the relative standard deviation.',
      'Compare each individual shot with the target.',
    ],
    detail:
      'For a solution, weight per actuation is an accepted stand-in for content uniformity. A worked example cites individual sprays within 15 % of the target weight and the mean within 10 %; check the criterion you intend to quote against the current pharmacopoeia, which this app could not open from here.',
    watch:
      'Holding the bottle at a different angle, or pressing at a different speed, changes the shot weight more than the formulation does. Use a stand and a steady press.',
    tip: 'This is the one number in the whole spray section that is a real measurement rather than a visual stand-in. Treat it accordingly: ten shots, not three.',
    gate: 'Ten weights, with the relative standard deviation written down.',
    critical: true,
    logs: cap(
      'Weight per actuation',
      'pre-spray-perf',
      [sample(), reps('shotWeight', 'Weight per actuation', 'mg'), num('shotRsd', 'Relative standard deviation', '%')],
      'Individuals within 15 % of target, mean within 10 %',
    ),
  }),
  b({
    do: 'Take the imprint and the photograph, and label them as stand-ins',
    time: '45 min',
    needs: [
      'Thin-layer plates or filter paper, treated with a dye that the spray will wet',
      'A clamp to hold the bottle exactly 3 cm from the paper',
      'A dark background, a scale bar and a camera with a flash',
    ],
    how: [
      'Clamp the bottle 3 cm from the paper and fire one actuation.',
      'Trace the wetted ellipse, measure its smallest and largest width, and work out the ovality.',
      'Photograph the plume side-on against the dark background with the scale bar in shot, and measure the angle.',
      'In the app, tick the box that marks these columns as visual stand-ins, and write what the stand-in was.',
    ],
    detail:
      'Laser diffraction is the standard way to measure droplet size, and the fraction below 10 µm matters because that fraction can reach the lung rather than the nose. If you have no diffractometer, leave the droplet-size table empty rather than filling it with something else.',
    watch:
      'Presenting a dye imprint as a spray pattern test, or a photograph as a plume geometry measurement, is the one thing in this chapter that would be genuinely misleading. The app prints the stand-in note everywhere; do not remove it.',
    tip: 'Four searches for the instrumented droplet and plume methods were refused by this app\u2019s own search tool, so the detail here rests on the FDA and EMA documents only. Check the current USP chapter before you quote a limit.',
    gate: 'Imprint traced, plume photographed, and both marked as stand-ins in the app.',
    logs: cap(
      'The screening stand-ins',
      'pre-spray-perf',
      [
        sample(),
        num('patternMin', 'Shortest axis of the stain', 'mm'),
        num('patternMax', 'Longest axis of the stain', 'mm'),
        num('ovality', 'Ovality ratio'),
        num('plumeAngle', 'Plume angle', '°'),
        pics(),
        note('notes', 'What was used in place of the instrument'),
      ],
      'A measurement you can repeat, honestly labelled',
    ),
  }),
  b({
    do: 'Find the ceiling, and write it into the design',
    logs: cap(
      'The sprayable ceiling',
      'pre-spray-perf',
      [
        pick('verdict', 'Verdict for this sample', ['Carry forward', 'Borderline', 'Rejected']),
        note('notes', 'The highest concentration that still sprays properly, and what failed above it'),
      ],
      'This number is a hard edge on the design space. Write it down and design inside it.',
    ),
    time: '20 min',
    how: [
      'Read off the highest concentration that still sprayed properly.',
      'Repeat the top two rungs with the drug, the enhancer and the mannitol present, because adding them changes the viscosity.',
      'Write that ceiling into the design of experiments as the upper limit of the gellan factor, and say in the thesis where it came from.',
    ],
    detail:
      'The lower limit comes from the gelation screen — the lowest concentration that still sets at realistic dilution — and the upper from here. Between them is your design space, defined by experiment rather than by a range copied from a paper.',
    watch:
      'A ceiling found with gellan alone is not the ceiling of the formulation. The drug and the enhancer both move it, usually downwards.',
    gate: 'An upper limit, confirmed with the full formulation, written into the design.',
    critical: true,
  }),
  b({
    do: 'Spray it onto something that is at nose temperature and watch what happens',
    time: '45 min',
    needs: [
      'A glass plate or a tilted slide, held at 34 \u00b0C',
      'Simulated nasal fluid, fresh, as a thin film on the plate',
      'A stopwatch and a camera',
    ],
    how: [
      'Warm the plate to 34 \u00b0C and wet it with a thin film of simulated nasal fluid.',
      'Hold the plate at about 45 degrees and spray once onto it from 3 cm.',
      'Time how long the sprayed film takes to stop running, and photograph it at the end.',
      'Repeat for the top three rungs of the ladder.',
    ],
    detail:
      'This is the question the whole formulation exists to answer: does it spray as a liquid and then stay where it lands. A tube inversion cannot show it, because a tube is not a tilted warm wet surface.',
    watch:
      'A dry plate gives a flattering result, because there is nothing to trigger the gel and nothing for it to run on. The film of nasal fluid is the point of the test.',
    tip: 'A video on your phone, with a scale in shot, is worth more here than any number, and is a good figure for the thesis.',
    gate: 'The film stops running within a time you record, at a concentration that also sprayed.',
    critical: true,
    logs: cap(
      'Sprayed onto a warm wet surface',
      'pre-snf',
      [
        sample(),
        num('holdTime', 'Time to stop running', 's'),
        num('runLength', 'How far it ran', 'mm'),
        pics(),
        note('notes', 'What happened to the sprayed film'),
      ],
      'It sprays as a liquid and holds on the surface',
    ),
  }),
];

// ---------------------------------------------------------------------------
// 6. Irritation screening
// ---------------------------------------------------------------------------

export const HETCAM_STEPS: Step[] = [
  b({
    do: 'Settle the ethics and the scope before you order a single egg',
    time: 'Weeks, not minutes: start it early',
    needs: [
      'Your institution\u2019s guidance on fertilised eggs and on ex vivo tissue',
      'The written protocol you intend to follow',
      'Your supervisor',
    ],
    how: [
      'Find out whether your institution treats a fertilised egg at day 9 or 10 as an animal experiment. The answer differs between countries and sometimes between faculties.',
      'If ex vivo nasal mucosa is to be used, find out where the tissue may come from and what paperwork the abattoir needs.',
      'Get the approval reference in writing and put it in the app, in the ethics field of the irritation section.',
    ],
    watch:
      'Work done before approval cannot be put in the thesis, however good it is. This is the one step in the whole project where starting early costs nothing and starting late costs everything.',
    tip: 'Write the protocol first and attach it to the application. An application with a protocol is usually approved faster than one without.',
    gate: 'An approval reference written down, before any material is ordered.',
    critical: true,
    logs: cap(
      'Approval',
      'pre-irritation',
      [txt('ethics', 'Ethics approval reference'), pick('model', 'Model', ["Hen's egg chorioallantoic membrane (HET-CAM)", 'Sheep nasal mucosa, ex vivo', 'Goat nasal mucosa, ex vivo', 'Cilia beat frequency', 'Other']), note('notes', 'Scope and conditions of the approval')],
      'A reference you can quote in the methods chapter',
    ),
  }),
  b({
    do: 'Decide what the test can and cannot tell you, and write it down now',
    logs: cap(
      'What this test can and cannot say',
      'pre-irritation',
      [
        pick('model', 'Model', ["Hen's egg chorioallantoic membrane (HET-CAM)", 'Sheep nasal mucosa, ex vivo', 'Goat nasal mucosa, ex vivo', 'Cilia beat frequency', 'Other']),
        note('notes', 'Its limits, written down before any result exists'),
      ],
      'Written now, the limits are a method. Written afterwards, they read as excuses.',
    ),
    time: '30 min',
    how: [
      'Write, in the protocol, that the egg membrane test is a screen and not a replacement for a mammalian irritation test.',
      'Write that it is unsuitable for sticky, coloured or opaque samples, because the endpoints are read by looking through the membrane.',
      'Decide in advance what you will do if your gel turns out to be too opaque to score: the ex vivo mucosa arm is the answer, and it should already be in the approval.',
    ],
    detail:
      'A gellan gel is translucent rather than clear, and a gel that sets on the membrane is by design sticky. Both of those are in the stated limitations of the method, so the limitation has to be addressed rather than hoped past.',
    watch:
      'Running the test, getting a low score and presenting it as proof of safety is the error this step exists to prevent. The score is evidence; the sentence around it is what makes it honest.',
    tip: 'A paragraph written now, before any result exists, is worth more than the same paragraph written afterwards, and reads very differently to an examiner.',
    gate: 'The limitation written into the protocol before the first egg.',
    critical: true,
  }),
  b({
    do: 'Set the eggs up and find the membrane',
    logs: cap(
      'The eggs, and the membrane',
      'pre-irritation',
      [
        txt('tissue', 'Tissue or cells'),
        note('notes', 'Incubation day, how many eggs, and how many were usable'),
      ],
    ),
    time: 'Half a day, plus nine days of incubation',
    needs: [
      'Fertilised hen eggs, incubated to day 9 or 10 at 37 \u00b0C and about 60 % humidity',
      'An egg candler, or a bright torch in a dark room',
      'Fine scissors, forceps and a scalpel',
      'Warm saline',
      'A camera on a stand, and a timer that films',
    ],
    how: [
      'Candle each egg and reject any that is not viable or whose air cell is not where it should be.',
      'Open the shell over the air cell, take the white membrane off wet with warm saline, and expose the chorioallantoic membrane without touching the vessels.',
      'Discard any egg whose membrane bleeds while you are opening it: it cannot be scored.',
      'Work at 37 \u00b0C and keep the membrane wet throughout.',
    ],
    watch:
      'A membrane that dries out gives false positives for every endpoint. If you are slow, keep saline on it and accept fewer eggs per session rather than rushing.',
    tip: 'Prepare more eggs than the design needs. Losing a third of them while learning is normal, and a design that needs every egg to work is a design that fails on the first day.',
    gate: 'Intact, unbled, wet membranes, with the ones that failed counted and written down.',
    critical: true,
  }),
  b({
    do: 'Run the controls first, every single time',
    logs: cap(
      'The controls, run first',
      'pre-irritation',
      [
        txt('positive', 'Positive control'),
        txt('negative', 'Negative control'),
        note('notes', 'What each control did, and whether the test is therefore valid today'),
      ],
      'If the positive control does not react, nothing measured that day means anything',
    ),
    time: '30 min',
    needs: [
      'Positive control, typically 0.1 M sodium hydroxide',
      'Negative control, typically 0.9 % saline',
      'A stopwatch, and the camera running',
    ],
    how: [
      'Apply the positive control to one membrane and watch it. It should show haemorrhage quickly and unmistakably.',
      'Apply the negative control to another. It should show nothing.',
      'Only if both behave as they should, go on to the samples that day.',
    ],
    detail:
      'The controls are not a formality: they are what tells you the eggs, the temperature and your eye are all working on this particular morning. A day whose positive control is slow is a day whose results you cannot use.',
    watch:
      'Running the controls at the end, or only on the first day, is the usual shortcut. It means a bad day is only discovered after the samples have been scored on it.',
    tip: 'Film the controls as well as the samples. A reader who can see your positive control respond believes your negative result.',
    gate: 'Positive control clearly positive and negative control clearly negative, that day.',
    critical: true,
  }),
  b({
    do: 'Apply the formulation and score it for five minutes',
    time: '15 min per egg',
    needs: ['The formulation, warmed to 37 \u00b0C', 'Stopwatch', 'Camera'],
    how: [
      'Put 0.3 mL of the formulation onto the membrane and start the clock.',
      'Watch for the three endpoints and write down the second each one appears: haemorrhage, vessel lysis, coagulation.',
      'Stop at five minutes whether or not anything has happened.',
      'Rinse gently with warm saline and photograph the membrane.',
    ],
    detail:
      'The score is worked out from how soon each endpoint appears, and published bands run roughly 0 to 0.9 none, 1 to 4.9 slight, 5 to 8.9 moderate and 9 or more severe. The bands differ between papers; cite the one you used and put the formula in the thesis.',
    watch:
      'Scoring from memory after the five minutes is over gives a rounder, kinder number than scoring with a stopwatch. Write the seconds down as they happen, or film it and score the film.',
    tip: 'Score the films blind, in a shuffled order, and have a second person score them too. The app keeps both sets and works out the agreement.',
    gate: 'Three timed endpoints per egg, with a photograph.',
    critical: true,
    logs: cap(
      'The score',
      'pre-irritation',
      [
        num('haemorrhage', 'Time to haemorrhage', 's'),
        num('lysis', 'Time to lysis', 's'),
        num('coagulation', 'Time to coagulation', 's'),
        reps('score', 'Irritation score'),
        screen('scores', 'Scores, sample against controls', 'One row per egg, sample and both controls'),
        pics(),
      ],
      'A score in the "none" band, with the controls behaving',
    ),
  }),
  b({
    do: 'Test the parts as well as the whole',
    time: 'A second session',
    how: [
      'Run the vehicle with no enhancer, the enhancer alone at its formulation level, and the complete formulation.',
      'Score all three in the same session, against the same controls.',
    ],
    detail:
      'Dodecyl maltoside is a surfactant and a permeation enhancer, and it is the component most likely to irritate. If the complete formulation scores badly, this is the experiment that says whether the enhancer, the polymer or the drug is responsible.',
    watch:
      'Testing only the finished formulation leaves you with a result and no explanation. One extra session gives you the explanation.',
    tip: 'If the enhancer alone is the problem, the answer is usually a lower level rather than a different enhancer, and the permeation work will tell you whether you can afford it.',
    gate: 'All three scored in one session against the same controls.',
    logs: cap(
      'Which part did it',
      'pre-irritation',
      [screen('scores', 'Vehicle, enhancer and whole formulation', 'One row each, same session'), note('notes', 'What the comparison showed')],
      'The whole no worse than its parts',
    ),
  }),
  b({
    do: 'Confirm anything borderline on tissue, with an integrity marker',
    time: 'A day, if the tissue is available',
    needs: [
      'Excised sheep or goat nasal mucosa, from an approved source, used fresh',
      'A diffusion cell',
      'Fluorescein, as a tissue-integrity marker',
      'A micrometer for the thickness',
    ],
    how: [
      'Measure and record the thickness of every piece of tissue you mount.',
      'Check integrity with fluorescein before the experiment, and reject any piece that leaks.',
      'Apply the formulation for the contact time a nasal dose would really have.',
      'Fix, section and stain, and have the slides read by somebody who does not know which is which.',
    ],
    detail:
      'A 2025 methods paper criticises ex vivo nasal work for exactly two things: variability between pieces of tissue, and no check that the tissue was intact. Correcting for thickness and using an integrity marker answers both, and citing that paper for having done so strengthens the methods chapter considerably.',
    watch:
      'Tissue that has been frozen, or that has sat about for hours, gives results that mean nothing. Fresh, and used the same day.',
    tip: 'Only do this for a formulation that scored borderline, or for the one you are taking forward. It is slow, and the egg screen has already dealt with the obvious failures.',
    gate: 'Thickness recorded and integrity confirmed for every piece, before any result is used.',
    logs: cap(
      'On tissue',
      'pre-irritation',
      [
        txt('integrity', 'Tissue integrity marker'),
        reps('tissueThickness', 'Thickness of every piece mounted', 'mm'),
        note('notes', 'Source and what the histology showed'),
      ],
      'Intact tissue, and histology no different from the saline control',
    ),
  }),
  b({
    do: 'Write the safety paragraph with its limits attached',
    logs: cap(
      'The safety paragraph',
      'pre-irritation',
      [
        pick('verdict', 'What you decided', ['Non-irritant', 'Slight', 'Moderate', 'Severe \u2014 reformulate']),
        note('notes', 'The paragraph, with what this test cannot cover stated in it'),
      ],
    ),
    time: '30 min',
    how: [
      'Give the score, the band it falls in, the paper the band comes from, and the controls.',
      'Say how many eggs were used and how many were rejected, and why.',
      'Say plainly that this is a screen, and what it does not establish.',
    ],
    watch:
      'A safety claim with no stated limit is the kind of sentence that gets taken apart in a viva. A safety claim that states its own limit first is very hard to attack.',
    gate: 'A paragraph that an examiner could not improve by adding a caveat.',
  }),
];

// ---------------------------------------------------------------------------
// 7. The stress battery
// ---------------------------------------------------------------------------

export const STRESS_STEPS: Step[] = [
  b({
    do: 'Choose what goes into the battery, and how many of each',
    time: '30 min',
    needs: ['Enough of each formulation for three vials per stress, plus three unstressed controls'],
    how: [
      'List the formulations that survived the screening so far. Do not stress the ones already ruled out.',
      'Allow three vials per formulation per stress, and three more kept at room temperature as the control.',
      'Make all of them from one batch, on one day.',
    ],
    detail:
      'The published physical battery for a nasal in situ gel is six heating and cooling cycles between 4 and 40 \u00b0C, three freeze-thaw cycles between about minus 21 and 25 \u00b0C, and a spin, with a look at the sample after each.',
    watch:
      'Stressing a single vial gives you an anecdote. Three vials and an unstressed control from the same batch give you a comparison.',
    tip: 'This is cheap and it is the fastest way to find a formulation that will embarrass you in six months. Run it on everything that is still alive.',
    gate: 'Vials counted out, labelled and made from one batch.',
    critical: true,
    logs: cap(
      'The battery',
      'pre-stress',
      [
        txt('label', 'Study'),
        txt('sample', 'Which formulation'),
        num('heatCycles', 'Heating and cooling cycles'),
        num('freezeCycles', 'Freeze-thaw cycles'),
        txt('spin', 'Centrifugation'),
      ],
      'Three vials per stress, plus an unstressed control',
    ),
  }),
  b({
    do: 'Photograph every vial before anything is done to it',
    logs: cap(
      'Every vial, before the stress',
      'pre-stress',
      [
        txt('sample', 'Which formulation'),
        pics('Photographs, before anything was done'),
      ],
      'The before photograph is the only evidence of what it looked like. There is no way back to it.',
    ),
    time: '30 min',
    needs: ['A black card and a white card', 'Camera on a stand at a fixed distance', 'A scale in shot'],
    how: [
      'Photograph each vial against both cards, in the same light, at the same distance.',
      'Write the vial\u2019s label into the photograph\u2019s caption in the app straight away.',
      'Note the starting clarity, colour and whether anything has already settled.',
    ],
    watch:
      'A "before" photograph taken after the first stress is not a before photograph. This is the one step that cannot be repeated later.',
    tip: 'Use the app\u2019s side-by-side comparison afterwards, which puts the before and after at the same scale with one scale bar. It is the single most convincing figure this battery produces.',
    gate: 'Every vial photographed, against both cards, before any stress.',
    critical: true,
  }),
  b({
    do: 'Run the six heating and cooling cycles',
    time: 'Six days, mostly unattended',
    needs: ['A fridge at 4 \u00b0C and an oven at 40 \u00b0C', 'A log sheet or the app\u2019s timers'],
    how: [
      'Hold the vials at 4 \u00b0C for 24 h, then at 40 \u00b0C for 24 h. That is one cycle.',
      'Repeat for six cycles.',
      'Look at them and photograph them after every cycle, not only at the end.',
    ],
    watch:
      'Only looking at the end tells you whether it failed, but not when. Looking after each cycle tells you how much margin there is, which is the more useful answer.',
    tip: 'A formulation that goes cloudy on cycle five and clear again on cycle six is telling you something real about a reversible phase change. Note it rather than smoothing it over.',
    gate: 'Six cycles logged, with a look and a photograph after each.',
    logs: cap(
      'After the heating and cooling',
      'pre-stress',
      [screen('afterEach', 'What each stress did', 'One row per cycle'), pics(), note('notes', 'Anything that changed and when')],
      'No change in clarity, no separation, still gels on nasal fluid',
    ),
  }),
  b({
    do: 'Run the three freeze-thaw cycles',
    logs: cap(
      'The freeze-thaw cycles',
      'pre-stress',
      [
        num('freezeCycles', 'Freeze-thaw cycles'),
        yesNo('separation', 'Phase separation'),
        pick('clarityAfter', 'Clarity afterwards', ['Unchanged', 'Slightly hazier', 'Cloudy', 'Separated']),
      ],
      'Freezing concentrates everything that is dissolved into whatever water is left. It is the harshest thing in the battery.',
    ),
    time: 'Three days, mostly unattended',
    needs: ['A freezer at about \u221221 \u00b0C', 'A bench at about 25 \u00b0C'],
    how: [
      'Freeze for 24 h, thaw at room temperature without heating, and look at it. That is one cycle.',
      'Repeat three times.',
      'Photograph after each thaw, and note how long it takes to become homogeneous again.',
    ],
    watch:
      'Thawing in a warm bath to save time changes the result. Let it thaw at room temperature, which is also what would happen to a bottle left in a cold car.',
    tip: 'This is the stress that most often finds something in a polymer gel, because ice crystals push the chains together. If anything is going to fail, expect it here.',
    gate: 'Three cycles done, homogeneous again after each, or a finding recorded.',
    critical: true,
  }),
  b({
    do: 'Spin them',
    time: '1 h',
    needs: ['A centrifuge whose rotor is rated for the speed you intend', 'Balanced tubes'],
    how: [
      'Spin at the speed and time your protocol names, with the tubes balanced to within the manufacturer\u2019s tolerance.',
      'Look for a layer, a pellet or any separation.',
      'Photograph the tube before it is disturbed.',
    ],
    detail:
      '13 000 rpm for 30 min is used in the nasal in situ gel literature, and 3 500 rpm is also reported. State the speed in g as well as in rpm, because rpm alone means nothing without the rotor radius.',
    watch:
      'Never run a rotor above its rating, and never run it unbalanced. This is the one genuinely dangerous step in the whole preformulation chapter.',
    tip: 'Convert to relative centrifugal force and quote that. A reader with a different centrifuge can then repeat what you did.',
    gate: 'No separation, no pellet, and the speed recorded in g.',
    critical: true,
    logs: cap(
      'After the spin',
      'pre-stress',
      [txt('spin', 'Centrifugation'), pics(), note('notes', 'Any layer, pellet or separation')],
      'One phase, nothing at the bottom',
    ),
  }),
  b({
    do: 'Check it still does its job after all that',
    time: '45 min',
    how: [
      'Take the stressed vials and the unstressed controls and run both through the gelation grading at 1:4 with fresh simulated nasal fluid.',
      'Spray both through a fresh pump and compare.',
      'Assay both for drug content.',
    ],
    detail:
      'A formulation that looks unchanged but no longer gels, or no longer sprays, has failed the battery. Appearance is the screen; function is the test.',
    watch:
      'Skipping this because the vials look fine is the mistake. The whole point of the stress is to find a change that is not visible.',
    gate: 'Stressed and unstressed within one grade of each other, and the assay unchanged.',
    critical: true,
    logs: cap(
      'Does it still work',
      'pre-stress',
      [
        screen('afterEach', 'Stressed against unstressed', 'Gelation, spray and content, side by side'),
        note('notes', 'Any functional difference'),
      ],
      'No difference the stress can be blamed for',
    ),
  }),
  b({
    do: 'Write the go/no-go rule into the app before you read the results',
    logs: cap(
      'The go/no-go rule, written first',
      'pre-stress',
      [note('rule', 'The go/no-go rule, written before the data')],
      'Before you read the results. A rule written afterwards is a description of what you already decided.',
    ),
    time: '20 min',
    how: [
      'Open the screening table and write the rule in your own words: what a formulation must still do after the battery to go forward.',
      'Add the clauses the app checks for you, column by column.',
      'Save it. The app stamps the date, and the date is the point.',
    ],
    detail:
      'A rule written before the data is a criterion. The same rule written afterwards is a description of what happened to pass. Your notebook can prove which this was, because the app recorded when you wrote it.',
    watch:
      'The temptation to adjust the rule once the results are in is strong and it is exactly what this is for. If you do change it, change it in the app, which keeps both versions and both dates, and explain the change in the thesis.',
    tip: 'Rows that fail stay in the table and stay visible. Nothing is deleted. A screen that shows its failures is believed; one that shows only survivors is not.',
    gate: 'A dated rule in the app before the stressed vials are scored.',
    critical: true,
  }),
  b({
    do: 'Settle the design space, and say what carries forward',
    logs: cap(
      'What carries into the design',
      'pre-handover',
      [
        num('gellanLow', 'Gellan, low level', '% w/v'),
        num('gellanHigh', 'Gellan, high level', '% w/v'),
        note('excluded', 'What was excluded, and why'),
        note('assumptions', 'What is being assumed rather than measured'),
      ],
      'Every edge of the design space should trace to a measurement above it. Where it traces to a judgement, say so.',
    ),
    time: '45 min',
    how: [
      'Put the floor from the gelation screen, the ceiling from the spray ladder and the survivors of this battery side by side.',
      'Write down the factor ranges the optimisation design will use, with the experiment that fixed each one.',
      'List every formulation that was ruled out, and the rule that ruled it out.',
    ],
    detail:
      'This is the end of preformulation and the beginning of the design of experiments. Everything after it is built on these three numbers, and each of them should be traceable to a table in the app.',
    watch:
      'A design space taken from a published paper rather than from your own screening is the single commonest weakness in this kind of thesis, and the easiest to attack. Yours is now measured.',
    tip: 'Export the preformulation chapter from the app at this point. It is the cleanest moment to do it, and the draft will be most of what you need.',
    gate: 'Factor ranges written down, each with the experiment behind it.',
  }),
];
