// The procedures written out as a bench walkthrough.
//
// WHAT THIS FILE IS FOR
// A step such as "disperse the gellan gum" is useless at eight in the morning
// with a cold hot plate in front of you. Every step here instead says:
//
//   what to have in front of you   the glassware with its size, the equipment
//                                  with its setting, the materials with their
//                                  weights, so nothing has to be looked up
//   what to do                     in order, with the amounts and the vessels
//                                  named, in plain words
//   watch out                      the mistake that is usually made at this
//                                  point, or the hazard, and what it costs
//   tip                            the thing that is not written in the paper
//   how long                       so the day can be planned
//   before going on                what must be true, and what to do if it is
//                                  not
//
// THE AMOUNTS ARE A STARTING POINT
// They are worked out for the batch size each procedure names and come from
// the usual ranges in the references listed with the procedure. They are not
// transcribed from one paper and they are not validated for your drug batch,
// your gellan grade or your equipment. Check them, change what your equipment
// needs, and have your supervisor read the procedure before the first run.
//
// Everything here is editable in the app once a procedure has been added.

import type { Step, StepCapture } from '../calc/steps';
import {
  APPEARANCE,
  BATCH_BENCH,
  BATCH_COOL,
  BATCH_DDM,
  BATCH_DRUG,
  BATCH_FILLED,
  BATCH_FORMULA,
  BATCH_HEAT,
  BATCH_HOLD,
  BATCH_MANNITOL,
  BATCH_PH,
  BATCH_SPRINKLE,
  BATCH_STAND,
  BATCH_WEIGHED,
  CATION_THRESHOLD,
  CONTENT,
  DDM_ASSAY,
  DDM_CMC_VEHICLE,
  DDM_CMC_WATER,
  DDM_FIXED,
  DDM_LEVELS,
  DDM_RULES,
  DDM_STOCK,
  DOSE_CHECK,
  GELLAN_FLOW,
  GELLAN_HYDRATION,
  GELLAN_SETS,
  GEL_GRADE,
  GEL_TIME,
  INCORPORATION,
  INCORP_DECISION,
  INCORP_ORDER,
  LADDER_HYDRATE,
  LADDER_MADEUP,
  LADDER_POLYMER,
  LADDER_RANGE,
  LADDER_REPEAT,
  LADDER_SPRAY,
  LADDER_WEIGH,
  LOADING_LADDER,
  LOADING_SOLUBILITY,
  LOADING_STATED,
  LOADING_TRIAL,
  NEXT_DAY,
  OSMOLALITY,
  PH,
  SCREEN_ALONE,
  SCREEN_CHOICE,
  SCREEN_FLUID,
  SCREEN_GRID,
  SCREEN_SPRAY,
  SCREEN_WARM,
  SNF_BENCH,
  SNF_BOTTLED,
  SNF_MADE,
  SNF_ORDER,
  SNF_PH,
  SNF_STORE,
  SNF_WARM,
  SNF_WEIGHTS,
  STILL_GELS,
  VISCOSITY,
} from './captures';

interface Bench {
  /** The step in one line: what this step is. */
  do: string;
  /** Roughly how long it takes. */
  time?: string;
  /** Glassware, equipment and materials, with sizes and amounts. */
  needs?: string[];
  /** What to actually do, in order. */
  how?: string[];
  /** Settings and amounts in one line, where a line is clearer than a list. */
  detail?: string;
  /** The usual mistake, or the hazard. */
  watch?: string;
  /** The trick that is not in the paper. */
  tip?: string;
  /** What must be true before going on. */
  gate?: string;
  /** Small changes here change the result. */
  critical?: boolean;
  /** The result boxes that belong under this step. */
  logs?: StepCapture;
}

/** One bench step. */
export const b = (x: Bench): Step => ({
  text: x.do,
  ...(x.detail ? { detail: x.detail } : {}),
  ...(x.needs?.length ? { needs: x.needs } : {}),
  ...(x.how?.length ? { how: x.how } : {}),
  ...(x.watch ? { watch: x.watch } : {}),
  ...(x.tip ? { tip: x.tip } : {}),
  ...(x.time ? { time: x.time } : {}),
  ...(x.gate ? { gate: x.gate } : {}),
  ...(x.critical ? { critical: true } : {}),
  ...(x.logs ? { capture: x.logs } : {}),
});

// ---------------------------------------------------------------------------
// Simulated nasal fluid — the liquid that triggers every gel you make
// ---------------------------------------------------------------------------

export const SNF_STEPS: Step[] = [
  b({
    do: 'Set the bench up before you weigh anything',
    logs: SNF_BENCH,
    time: '10 min',
    needs: [
      '500 mL volumetric flask, class A, clean and dry',
      '250 mL glass beaker',
      'Magnetic stirrer and a 25 mm stirrer bar',
      'Analytical balance reading to 0.1 mg, levelled, with the draught doors shut',
      'Three weighing boats or watch glasses, labelled NaCl, KCl, CaCl₂',
      'Wash bottle of distilled or 18.2 MΩ water (never tap water)',
      'pH meter with two fresh buffers, pH 4.01 and pH 7.00',
      'A permanent marker and a label for the bottle',
    ],
    how: [
      'Rinse the flask, the beaker and the stirrer bar with distilled water three times. Do not dry them with paper, which leaves fibres.',
      'Switch the balance on and let it warm up for at least 15 min; weigh nothing in the first quarter of an hour.',
      'Calibrate the pH meter with the two buffers now, not later, and write the slope in your notebook.',
      'Write today’s date and "simulated nasal fluid, 500 mL" on the label before you start, so the bottle is never unlabelled.',
    ],
    watch:
      'Tap water carries calcium and magnesium of its own. One rinse with tap water is enough to change the calcium of the fluid and therefore every gelation result you will get from it. Distilled water only, including for rinsing.',
    tip: 'Keep one 500 mL bottle, one flask and one stirrer bar only ever used for this fluid, and mark them. Shared glassware that has held a calcium solution is the commonest reason a batch of fluid behaves differently.',
    gate: 'Balance warmed up, pH meter calibrated that morning, everything rinsed with distilled water.',
    critical: true,
  }),
  b({
    do: 'Weigh the three salts',
    logs: SNF_WEIGHTS,
    time: '15 min',
    needs: [
      'Sodium chloride, analytical grade — 3.725 g for 500 mL',
      'Potassium chloride, analytical grade — 0.645 g for 500 mL',
      'Calcium chloride dihydrate, analytical grade — 0.160 g for 500 mL',
      'Spatula, cleaned between salts',
    ],
    how: [
      'Weigh 3.725 g of sodium chloride into the boat marked NaCl. Record the exact weight to 0.1 mg; do not aim for an exact round number, record what you actually weighed.',
      'Clean the spatula, then weigh 0.645 g of potassium chloride.',
      'Clean the spatula again, then weigh 0.160 g of calcium chloride dihydrate quickly — it draws water from the air.',
      'Cap the calcium chloride bottle immediately and put it back in the desiccator.',
    ],
    detail:
      'Per litre, that is 7.45 g sodium chloride, 1.29 g potassium chloride and 0.32 g calcium chloride dihydrate, which is the physiologically relevant composition in Zhao, Le et al. (2025). Halve it for 500 mL as above.',
    watch:
      'Calcium chloride dihydrate is hygroscopic: a bottle left open on the bench for ten minutes has already taken up water, so you weigh less calcium than you think and the fluid under-triggers the gel. If the solid looks wet or has caked, use a fresh bottle.',
    tip: 'Weigh the calcium chloride last and have the beaker of water ready, so it spends the least possible time in the air.',
    gate: 'Three weights written down to 0.1 mg, calcium chloride free-flowing and not caked.',
    critical: true,
  }),
  b({
    do: 'Dissolve them in the right order',
    logs: SNF_ORDER,
    time: '20 min',
    needs: ['The three weighed salts', '250 mL beaker with about 300 mL of distilled water', 'Stirrer bar, 300 rpm'],
    how: [
      'Pour about 300 mL of distilled water into the 500 mL beaker and start the stirrer at a gentle 300 rpm — a small vortex, not a whirlpool.',
      'Add the sodium chloride and let it dissolve completely; it takes about two minutes.',
      'Add the potassium chloride and wait again until the solution is completely clear.',
      'Only now add the calcium chloride, a little at a time over about a minute, and stir for a further five minutes.',
    ],
    watch:
      'Adding the calcium first, or all three together as a lump, can make a local cloud of calcium that does not redissolve easily. If the solution goes cloudy and stays cloudy, start again: a cloudy fluid has lost calcium to a precipitate and will not trigger the gel reproducibly.',
    tip: 'If you are making fluid for a long day, make it as two separate 500 mL batches rather than one litre. A smaller volume dissolves and equilibrates faster, and if one goes wrong you have not lost the day.',
    gate: 'Completely clear, colourless solution with nothing settled at the bottom. Any haze means start again.',
    critical: true,
  }),
  b({
    do: 'Set the pH to 6.4',
    logs: SNF_PH,
    time: '15 min',
    needs: [
      'Calibrated pH meter with the electrode rinsed in distilled water',
      '0.1 M hydrochloric acid in a dropper bottle',
      '0.1 M sodium hydroxide in a dropper bottle',
      'A clean 10 mL beaker for the electrode to sit in between readings',
    ],
    how: [
      'With the solution still stirring slowly, put the electrode in and wait until the reading has not moved for 30 s.',
      'Write down the pH before you adjust anything.',
      'Add the acid or the alkali one drop at a time, waiting 20 s between drops, until the reading sits at 6.4 ± 0.1.',
      'Write down how much you added and the final pH.',
    ],
    detail: 'pH 6.4 is the middle of the normal adult nasal range of about 5.5 to 6.5.',
    watch:
      'Do not add the acid or alkali in a stream. One careless squeeze overshoots, and correcting it back adds more ions than the fluid is supposed to contain.',
    tip: 'A freshly made fluid usually lands near pH 6.5 to 7 on its own, so expect to need a drop or two of acid, not alkali. If it starts below pH 5, something is wrong with a salt or the water.',
    gate: 'pH 6.4 ± 0.1, stable for 30 s, and the amount added written down.',
    critical: true,
  }),
  b({
    do: 'Make it up to volume and bottle it',
    logs: SNF_BOTTLED,
    time: '10 min',
    needs: [
      '500 mL volumetric flask',
      'Funnel, rinsed with distilled water',
      'Amber or clear glass bottle with a tight cap, labelled',
    ],
    how: [
      'Pour the solution through the funnel into the volumetric flask, rinsing the beaker twice with a little distilled water and adding the rinsings.',
      'Make up to the 500 mL mark with distilled water, with the bottom of the meniscus sitting on the line at eye level.',
      'Cap and invert the flask twenty times — turn it over fully, do not shake it.',
      'Transfer to the labelled bottle. The label must say: simulated nasal fluid, pH 6.4, the date, the time and your initials.',
    ],
    watch:
      'An unlabelled bottle of clear liquid is worthless and has to be thrown away. Label it before you fill it, not afterwards.',
    tip: 'Note the time on the label, not only the date. You will want to know whether a strange gelation result came from a fluid made that morning or one made the day before.',
    gate: 'Exactly 500 mL, clear, labelled with the date, the time and your initials.',
  }),
  b({
    do: 'Check it is right before you trust it',
    time: '10 min',
    needs: ['The finished fluid', 'pH meter', 'Osmometer if you have one', 'A white and a black background sheet'],
    how: [
      'Hold the bottle against the white sheet, then the black one, and look for haze, specks or fibres.',
      'Measure the pH once more and write it down.',
      'If you have an osmometer, measure the osmolality; it should be near 290 mOsm/kg.',
      'Write all three figures in the record for this batch of fluid.',
    ],
    watch:
      'Fluid that has been standing for days looks fine but has lost calcium to the walls of the bottle and to any precipitate. Use it within 24 h for gelation work, and make it fresh on the morning of a screening day.',
    tip: 'Keep a tube of each batch in the fridge for a week as a reference. If a later result looks odd, you can compare the two fluids side by side rather than guessing.',
    gate: 'Clear against both backgrounds, pH 6.4 ± 0.1, and about 290 mOsm/kg if you can measure it.',
    critical: true,
    logs: SNF_MADE,
  }),
  b({
    do: 'Warm it to nasal temperature before you use it',
    logs: SNF_WARM,
    time: '20 min of waiting',
    needs: [
      'Water bath or incubator set to 34 °C',
      'A thermometer standing in the bath, not the display reading',
      'The volume of fluid you need for the day, in a capped tube or bottle',
    ],
    how: [
      'Pour out only the fluid you will use in the next hour into a capped tube and put it in the bath.',
      'Leave the main bottle at room temperature; repeated warming and cooling of the whole stock changes it.',
      'Wait 20 min, then check the thermometer reads 34 ± 1 °C.',
      'Equilibrate the formulation tubes in the same bath for the same time.',
    ],
    detail:
      'Nasal mucosal surface temperature is about 32–34 °C, not 37 °C. Using 37 °C makes the gel look faster than it will be in a nose.',
    watch:
      'The bath display and the water are often one to two degrees apart, and the liquid inside a tube takes longer again. Trust the thermometer in the liquid.',
    tip: 'Fill the bath to above the liquid line in the tubes. A tube standing in two centimetres of water is warm at the bottom and cool at the top, and the gel will set unevenly.',
    gate: 'Thermometer in the bath reads 34 ± 1 °C, and the tubes have been in it for 20 min.',
    critical: true,
  }),
  b({
    do: 'Store what is left, and know when to throw it away',
    logs: SNF_STORE,
    time: '5 min',
    needs: ['The labelled bottle', 'Fridge at 2–8 °C', 'Waste container for salt solutions'],
    how: [
      'Cap the bottle tightly and put it in the fridge.',
      'Write the use-by date on the label: 7 days for routine work, 24 h for anything where the gelation time is the result.',
      'Before using a refrigerated bottle, let it come back to room temperature and look at it again against the black sheet.',
      'Pour expired fluid down the sink with plenty of water, and rinse the bottle three times with distilled water.',
    ],
    watch:
      'Cold fluid taken straight from the fridge and added to a formulation gives a false gelation time, because the sample has been cooled as well as triggered.',
    tip: 'Write on the label how many millilitres you have taken out and when. A bottle that has been opened ten times is not the same as one opened twice.',
    gate: 'Bottle capped, dated, refrigerated, and the use-by date written on it.',
  }),
];

// ---------------------------------------------------------------------------
// The formulation itself — a 50 mL batch, worked out in full
// ---------------------------------------------------------------------------

export const GEL_STEPS: Step[] = [
  b({
    do: 'Write the batch formula out and do the arithmetic before you touch anything',
    logs: BATCH_FORMULA,
    time: '30 min at a desk, the day before',
    needs: [
      'Your notebook and a calculator, or the app: Calculators → Nasal',
      'The gellan concentration chosen in the gelation screening',
      'The drug loading decided in the drug-loading procedure',
      'The loss on drying of your sumatriptan batch',
    ],
    how: [
      'Decide the batch size. 50 mL is the right size for development: enough for every test, small enough to throw away without pain.',
      'Write each ingredient, what it is for, the amount per 100 mL and the amount for 50 mL.',
      'The worked example used throughout this procedure is: low-acyl gellan 0.4 % w/v = 0.200 g; sumatriptan succinate at 20 mg/mL as base = 1.40 g of the salt; dodecyl maltoside 0.2 % w/v = 0.100 g; mannitol to tonicity, start at 0.70 g; distilled water to 50 mL.',
      'Correct the drug weight for loss on drying: weight to take = target weight ÷ (1 − loss on drying as a fraction). At 2.0 % loss, 1.40 g becomes 1.429 g.',
      'Enter the whole formula in Formulation batches so the percentages are worked out and the version is kept.',
    ],
    detail:
      'Say in the record whether every drug figure is as sumatriptan base or as the succinate salt, and keep to it for the whole project. The salt is 1.40 times the base by weight.',
    watch:
      'A tenfold slip in a 0.4 % polymer is easy to make and you will not notice it until the gelation test fails two days later. Do the arithmetic twice, on different days if you can, and have someone else look at it.',
    tip: 'Write the formula as a table with a column for "weighed today" left blank, and fill that column in as you weigh. You then have the real weights beside the target weights, which is what the batch record needs.',
    gate: 'Every weight written down, the salt-or-base basis stated, and the arithmetic checked twice.',
    critical: true,
  }),
  b({
    do: 'Set the bench up',
    logs: BATCH_BENCH,
    time: '20 min',
    needs: [
      '250 mL glass beaker (for a 50 mL batch — the extra height stops boil-over)',
      'Watch glass that covers the beaker',
      'Hot plate stirrer with a 25 mm stirrer bar',
      'Thermometer or thermocouple that reaches into the liquid, on a clamp stand',
      '50 mL volumetric flask, class A',
      'Four 10 mL beakers for the separate solutions, labelled mannitol, DDM, drug, rinse',
      'Analytical balance reading to 0.1 mg, warmed up',
      'pH meter calibrated that morning with pH 4.01 and pH 7.00 buffers',
      'Wash bottle of distilled water',
      'Two 30 mL type I glass vials with inert caps, labelled',
      'Heat-resistant gloves',
    ],
    how: [
      'Rinse all the glassware three times with distilled water. No tap water anywhere in this procedure.',
      'Clamp the thermometer so its tip will sit in the middle of the liquid, not touching the glass.',
      'Put the watch glass beside the hot plate, ready to cover the beaker.',
      'Label the two product vials now: formulation code, batch number, date, your initials.',
    ],
    watch:
      'A beaker that has held a calcium or magnesium solution will gel your batch while you make it, even after a normal wash. Keep a set of glassware for gellan work and mark it.',
    tip: 'Put the volumetric flask where you can see it all day. The commonest spoiled batch is one that was never made up to volume because the student was called away at the right moment.',
    gate: 'Everything rinsed with distilled water, thermometer clamped in position, vials labelled.',
  }),
  b({
    do: 'Weigh everything out before you start heating',
    logs: BATCH_WEIGHED,
    time: '25 min',
    needs: [
      'Low-acyl gellan gum — 0.200 g',
      'Sumatriptan succinate — 1.429 g (1.40 g corrected for 2 % loss on drying)',
      'Dodecyl maltoside — 0.100 g',
      'Mannitol — 0.700 g',
      'Four labelled weighing boats and a clean spatula',
    ],
    how: [
      'Weigh each one into its own labelled boat and write the actual weight beside the target weight in the batch record.',
      'Weigh the sumatriptan in a draught-free enclosure with gloves on, and clean the balance afterwards.',
      'Dissolve the mannitol in 3 mL of distilled water in its 10 mL beaker.',
      'Dissolve the dodecyl maltoside in 3 mL of distilled water in its beaker, stirring slowly so it does not foam.',
      'Dissolve the sumatriptan in 5 mL of distilled water in its beaker. Keep all three covered.',
    ],
    detail:
      'Dissolving the three additions beforehand means each one goes into the hot polymer solution as a liquid, at a controlled rate, which is what stops local gelling and clumping.',
    watch:
      'Do not weigh the gellan into the hot water directly from the balance. Static makes the fine powder jump, you lose an unknown amount, and the concentration is then wrong.',
    tip: 'Make the dodecyl maltoside solution first and leave it to stand; any foam you made while stirring will have broken by the time you need it.',
    gate: 'Four weights recorded, three clear solutions standing covered, gellan in its boat ready to go.',
    critical: true,
  }),
  b({
    do: 'Heat 40 mL of water to 90 °C',
    logs: BATCH_HEAT,
    time: '15 min',
    needs: ['250 mL beaker', '40 mL distilled water, measured', 'Hot plate stirrer', 'Watch glass', 'Thermometer in the liquid'],
    how: [
      'Pour 40 mL of distilled water into the beaker — that is 80 % of the 50 mL batch, leaving room for the three solutions and the final make-up.',
      'Drop in the stirrer bar and set the stirring to about 500 rpm, enough to make a clear vortex.',
      'Cover with the watch glass and heat until the thermometer in the liquid reads 90 °C.',
      'Hold it at 90 ± 2 °C by adjusting the plate, and wait for it to settle before going on.',
    ],
    watch:
      'The number on the hot plate is the plate, not the liquid; they can differ by 20 °C. Gellan that never reached 90 °C looks dissolved but has not hydrated, and it will not gel properly however long you stir it.',
    tip: 'Mark the water level on the beaker with a marker before heating. If the level has dropped by the end of the hydration, you know how much water has evaporated and can add it back.',
    gate: 'Thermometer in the liquid holds 90 ± 2 °C with a visible vortex.',
    critical: true,
  }),
  b({
    do: 'Sprinkle the gellan onto the vortex — this is the step that decides the batch',
    logs: BATCH_SPRINKLE,
    time: '5 min of careful work',
    needs: ['The 0.200 g of weighed gellan', 'A clean spatula', 'The beaker at 90 °C with a vortex'],
    how: [
      'Hold the weighing boat just above the shoulder of the vortex, where the liquid is moving fastest.',
      'Tap the spatula so the powder falls as a thin sprinkle, not a stream. Take two to three full minutes to add all of it.',
      'Watch each sprinkle disappear before adding the next.',
      'Rinse the boat with 1 mL of hot water from the beaker and tip it back in.',
    ],
    watch:
      'Tipping it in makes "fish-eyes" — lumps with a gelled skin and a dry centre. They never dissolve, they block a spray actuator, and they make the batch useless. If you see any, stop, discard the batch and start again. Do not try to filter them out.',
    tip: 'If the powder keeps sticking to the spatula, rub the spatula with a little of the hot solution first. Dry gellan on dry metal clings; wet gellan slides off.',
    gate: 'All the powder in, no lumps floating, no skin on the surface.',
    critical: true,
  }),
  b({
    do: 'Hold it at 90 °C for 45 minutes',
    logs: BATCH_HOLD,
    time: '45 min, mostly waiting',
    needs: ['The covered beaker on the plate at 90 °C', 'A timer', 'A glass rod or a pipette for the clarity check'],
    how: [
      'Start the timer when the last of the powder has gone in.',
      'Keep the watch glass on and the stirring at about 500 rpm.',
      'Check the temperature every ten minutes and write it down.',
      'At 45 min, lift a little of the solution on a glass rod and hold it against the light.',
    ],
    detail:
      'The solution goes from cloudy to clear and noticeably thicker during this time. Kirchmajer et al. (2014) show this hot hydration step is what gives the polymer its full gelling ability.',
    watch:
      'Cutting this short is the hidden cause of "my gel is weaker than the paper says". A half-hydrated gellan solution gels, but weakly and irreproducibly.',
    tip: 'Use the waiting time to set up the pH meter and the tube-inversion tubes for the release check. Do not use it to leave the laboratory: an uncovered beaker boils dry surprisingly fast.',
    gate: 'Clear on the rod, with no fibres and no suspended specks. If it is still hazy, give it another 15 min; if it is still hazy after an hour, the grade or the temperature is wrong.',
    critical: true,
  }),
  b({
    do: 'Cool it to 45 °C, slowly',
    logs: BATCH_COOL,
    time: '25 min',
    needs: ['The beaker, still stirring', 'The thermometer', 'A tray of room-temperature water, optional'],
    how: [
      'Switch the heat off but leave the stirring on at about 300 rpm.',
      'Let it cool on the bench, or stand the beaker in a tray of room-temperature water to speed it up a little.',
      'Watch the thermometer and stop cooling at 45 °C.',
      'Keep it covered the whole time.',
    ],
    watch:
      'Never plunge it into ice or cold running water. The outside sets while the inside is still hot, and you get lumps of gel in a liquid that no amount of stirring will redissolve.',
    tip: 'Below about 40 °C a gellan solution thickens sharply even with no calcium present. Everything else has to go in while you are between 45 and 40 °C, so have the three solutions standing ready at your elbow.',
    gate: 'Between 40 and 45 °C, still a free-flowing liquid, still clear.',
    critical: true,
  }),
  b({
    do: 'Add the mannitol solution',
    logs: BATCH_MANNITOL,
    time: '5 min',
    needs: ['The mannitol dissolved in 3 mL of water', 'A plastic Pasteur pipette'],
    how: [
      'Slow the stirring to about 250 rpm.',
      'Add the mannitol solution drop by drop down the inside wall of the beaker over about a minute.',
      'Rinse the little beaker with 1 mL of distilled water and add that too.',
      'Stir for five minutes.',
    ],
    detail:
      'Mannitol brings the solution to tonicity without adding cations. The exact amount comes from the tonicity calculation and from the osmolality you measure, not from a paper.',
    watch:
      'Do not substitute sodium chloride for mannitol "because it is what we have". Sodium chloride adds ions and shifts the whole gelation balance. Write the reason in the batch record so nobody helpfully does it later.',
    tip: 'If the osmolality later comes out low, you can add more mannitol; if it comes out high you cannot take it out. Start at the lower end and adjust upward.',
    gate: 'Still clear, still flowing, still between 40 and 45 °C.',
    critical: true,
  }),
  b({
    do: 'Add the dodecyl maltoside solution',
    logs: BATCH_DDM,
    time: '10 min',
    needs: ['The dodecyl maltoside dissolved in 3 mL of water', 'A plastic Pasteur pipette'],
    how: [
      'Slow the stirring further, to about 150 rpm — just enough to keep the liquid moving.',
      'Add the enhancer solution down the wall of the beaker over two minutes.',
      'Rinse its beaker with 1 mL of water and add that.',
      'Stir slowly for five minutes and look at the surface.',
    ],
    watch:
      'From this point on, fast stirring makes foam, and foam carries drug up to the surface so your content assay comes out low. If a head of foam forms, stop stirring and let it break before going on.',
    tip: 'Watch for haze or stringiness as the enhancer goes in. There should be none: dodecyl maltoside is non-ionic, which is exactly why it was chosen over a cationic surfactant that would complex the anionic gellan. Haze here means something is not what the label says.',
    gate: 'Clear, no stringiness, no standing foam.',
    critical: true,
  }),
  b({
    do: 'Add the drug solution',
    logs: BATCH_DRUG,
    time: '10 min',
    needs: ['The sumatriptan dissolved in 5 mL of water', 'A plastic Pasteur pipette', 'The rinse beaker'],
    how: [
      'Keep the stirring slow and the temperature between 40 and 45 °C.',
      'Add the drug solution down the wall of the beaker over about two minutes.',
      'Rinse its beaker twice with 2 mL of distilled water and add both rinsings — this is where lost drug usually goes.',
      'Stir slowly for ten minutes.',
    ],
    watch:
      'The solution must stay completely clear. Cloudiness or crystals mean the drug is above its solubility at this pH. Stop, and go back to the pH–solubility profile before changing anything else; do not warm it up to force it in.',
    tip: 'Hold the beaker up to a dark background rather than a white one. Fine crystals are almost invisible against white and obvious against black.',
    gate: 'Completely clear against a dark background, no crystals on the stirrer bar.',
    critical: true,
  }),
  b({
    do: 'Set the pH',
    logs: BATCH_PH,
    time: '15 min',
    needs: [
      'Calibrated pH meter',
      '0.1 M hydrochloric acid and 0.1 M sodium hydroxide in dropper bottles',
      'The target pH from your formulation design, usually 5.5 to 6.5',
    ],
    how: [
      'Put the electrode in the stirred solution and let the reading settle for 30 s.',
      'Write down the pH before adjusting.',
      'Add acid or alkali one drop at a time, waiting 20 s between drops.',
      'Stop at the target ± 0.1 and write down exactly what you added and how much.',
    ],
    watch:
      'Do not reach for a buffer. A citrate buffer sequesters the calcium that triggers the gel and can stop it forming at all; a phosphate buffer can precipitate when the calcium of nasal fluid arrives. If you must buffer, you have to repeat the gelation test and report it.',
    tip: 'Gellan solutions are deliberately poorly buffered, so the pH moves quickly for very little acid. Dilute your acid tenfold for the last few drops if you keep overshooting.',
    gate: 'Target pH ± 0.1, stable for 30 s, and what you added written down.',
    critical: true,
  }),
  b({
    do: 'Make up to 50 mL and fill the vials',
    logs: BATCH_FILLED,
    time: '15 min',
    needs: ['50 mL volumetric flask', 'Funnel', 'The two labelled 30 mL vials', 'Distilled water'],
    how: [
      'Pour the solution through the funnel into the volumetric flask.',
      'Rinse the beaker twice with a little distilled water and add the rinsings.',
      'Make up to the 50 mL mark, with the meniscus on the line at eye level.',
      'Cap and invert twenty times — do not shake, which foams it.',
      'Fill the two vials, leaving as little air space as you can, and cap them.',
    ],
    watch:
      'Topping up by eye in the beaker instead of using the flask puts the concentration out by several per cent, which is more than the difference you are trying to measure between formulations.',
    tip: 'Keep back 2 mL in a small tube as the retain sample for this batch. It costs nothing and it answers questions months later.',
    gate: 'Exactly 50 mL, filled, capped, labelled, with a retain sample kept.',
  }),
  b({
    do: 'Leave it to stand overnight',
    logs: BATCH_STAND,
    time: '12–24 h of waiting',
    needs: ['The filled vials', 'A dark drawer or a box at room temperature'],
    how: [
      'Stand the vials upright in the dark at room temperature.',
      'Do not refrigerate, do not shake, do not test anything today.',
      'Write the time you finished on the batch record.',
      'Look at them again in the morning before any testing.',
    ],
    detail:
      'The polymer network keeps ordering for hours after preparation (Tavagnacco et al. 2023), and entrapped air rises out in this time.',
    watch:
      'Any viscosity or gelation measurement made on a fresh batch is a number you cannot reproduce tomorrow. This is the single most common reason a student’s results scatter.',
    tip: 'Make the batch in the afternoon and plan the testing for the next morning. It fits the standing time into the day you were going to lose anyway.',
    gate: 'At least 12 h standing, undisturbed, before anything is measured.',
    critical: true,
  }),
  b({
    do: 'Look at it in the morning, and measure the pH',
    time: '20 min',
    needs: [
      'The vials after standing overnight',
      'A white sheet and a black sheet of paper',
      'pH meter calibrated that morning',
      'A camera, with the same background and lighting every time',
    ],
    how: [
      'Hold a vial against the white sheet, then the black one. Write down the colour, the clarity, any bubbles and anything settled.',
      'Photograph it against the black sheet with the label in shot.',
      'Pour about 10 mL into a small beaker and measure the pH, three readings.',
      'Pour that sample into the waste; do not put it back in the vial.',
    ],
    watch:
      'A batch that is already thick in the vial has had a cation get in somewhere, or the gellan is too high. Do not carry on testing it: find out which, or every later result is about the wrong formulation.',
    tip: 'Take the photograph before you open the vial. Once a pipette has been in, there are bubbles, and the picture is no longer of the product as made.',
    gate: 'Clear and uniform, with no particles, and the pH within 0.2 units of the target.',
    logs: APPEARANCE,
    critical: true,
  }),
  b({
    do: 'Write the pH down where it belongs',
    time: '5 min',
    needs: ['The three pH readings', 'The meter’s calibration slope from this morning'],
    how: [
      'Write the three readings into the boxes below this step; the mean and SD are worked out for you.',
      'Note which meter and which buffers you used.',
      'If the pH has drifted from the value you set yesterday, say by how much — a drift of more than 0.3 units overnight is worth investigating.',
    ],
    watch:
      'Measuring the pH of a gel-forming solution with a dirty electrode gives a slow, drifting reading. Rinse the electrode in distilled water and blot it, do not wipe it, between samples.',
    gate: 'pH within 0.2 units of the target, and the three readings agreeing within 0.05.',
    logs: PH,
  }),
  b({
    do: 'Check it still pours, and measure the viscosity',
    time: '25 min',
    needs: [
      'Viscometer or rheometer, with the small-sample adapter',
      'The spindle and speed you have used for every other batch',
      'Water bath at 25 °C',
      'About 15 mL of the batch',
    ],
    how: [
      'Equilibrate the sample at 25 °C for 10 min.',
      'Measure three times with the same spindle and the same speed you use for every batch, and write all three down.',
      'Then pour the sample from one beaker to another from a height of about 5 cm and write down in plain words what it looked like.',
      'Load the spray pump if you have it, prime it and fire three actuations into a bag.',
    ],
    detail: 'A sprayable nasal solution is usually well under 300 cP at 25 °C before it is triggered.',
    watch:
      'Comparing a viscosity taken at one spindle speed with one taken at another is meaningless for a shear-thinning liquid. Fix the spindle and the speed on day one and never change them.',
    tip: 'If it will not leave the pump, do not immediately drop the gellan. First check the batch is at room temperature: the same formulation out of a fridge can be twice as thick.',
    gate: 'Pours freely and leaves the spray pump as a plume, not a stream.',
    logs: VISCOSITY,
    critical: true,
  }),
  b({
    do: 'Check it gels on nasal fluid, and release or reject the batch',
    time: '20 min',
    needs: [
      'Two glass test tubes with caps, in a rack',
      'Water bath at 34 °C with a thermometer in it',
      'Simulated nasal fluid made that morning, warmed to 34 °C',
      '1 mL positive-displacement pipette and a 200 µL pipette',
      'Stopwatch',
    ],
    how: [
      'Stand both tubes in the bath for 20 min: one with 1.0 mL of the formulation, one with 1.0 mL of the drug-free vehicle if you have it.',
      'Add 0.2 mL of simulated nasal fluid down the side of the tube and start the stopwatch as it touches.',
      'Invert the tube once gently, stand it up, then turn it over briefly every 10 s.',
      'Record the time at which the contents no longer flow. Do all of this three times.',
      'Write "released" or "rejected" in the batch record with the reason, and sign it.',
    ],
    watch:
      'A batch that will not gel has either too little gellan or something sequestering the calcium — most often a buffer that was added without thinking. Do not increase the fluid to make it gel; the nose cannot supply more.',
    tip: 'Keep one gelled tube in the rack for the rest of the day and look at it again in the afternoon. A gel that has collapsed back to a liquid after an hour will not stay on the mucosa either.',
    gate: 'Gels visibly within seconds and holds when the tube is inverted, at a realistic formulation-to-fluid ratio.',
    logs: GEL_TIME,
    critical: true,
  }),
];

// ---------------------------------------------------------------------------
// Low-acyl gellan on its own — the baseline every later result is read against
// ---------------------------------------------------------------------------

export const GELLAN_ONLY_STEPS: Step[] = [
  b({
    do: 'Write down exactly which polymer is in front of you',
    logs: LADDER_POLYMER,
    time: '10 min',
    needs: [
      'The gellan gum container itself, with its label',
      'The certificate of analysis that came with it (ask the store keeper if you have not got it)',
      'Your notebook, and the Materials section of this app open',
    ],
    how: [
      'Copy down: supplier, product name, the words low-acyl or deacetylated, the lot number, the date it was opened.',
      'Copy the certificate of analysis figures: loss on drying, ash, calcium content if given.',
      'Add it as a material in the app so every batch you make can point back to this one entry.',
    ],
    watch:
      'If the label does not say low-acyl or deacetylated, stop. High-acyl gellan makes soft elastic gels at a completely different temperature and nothing in this project applies to it. Two bottles both labelled "gellan gum" can be the two different polymers.',
    tip: 'Photograph the label and the certificate and attach both to the material record. In six months when a batch behaves oddly, the first question your supervisor will ask is which lot it was.',
    gate: 'Lot number and grade written down, certificate attached.',
    critical: true,
  }),
  b({
    do: 'Weigh out the whole ladder of concentrations in one sitting',
    logs: LADDER_WEIGH,
    time: '30 min',
    needs: [
      'Low-acyl gellan gum',
      'Seven weighing boats, labelled 0.1, 0.2, 0.3, 0.4, 0.5, 0.6 and 0.8 %',
      'Analytical balance reading to 0.1 mg, warmed up for 15 min',
      'A clean spatula',
      'Seven 100 mL glass beakers, each labelled with its concentration and today’s date',
      'Seven watch glasses to cover them',
    ],
    how: [
      'You are making 50 mL of each. Weigh into the boats: 0.050 g for 0.1 %, 0.100 g for 0.2 %, 0.150 g for 0.3 %, 0.200 g for 0.4 %, 0.250 g for 0.5 %, 0.300 g for 0.6 %, 0.400 g for 0.8 %.',
      'Write the real weight you got, to 0.1 mg, next to each. Do not chase the round number.',
      'Cover each boat with its watch glass so nothing blows away when the balance door opens.',
    ],
    detail:
      'Per cent w/v means grams of polymer in 100 mL of finished solution, so 0.4 % w/v in 50 mL is 0.200 g. You weigh the polymer and make up to volume with water; you never weigh the water.',
    watch:
      'Gellan powder is light and carries static. It jumps off the spatula and sticks to the balance pan and to your sleeve. Every milligram lost is a concentration error you will not see until the viscosity curve looks wrong.',
    tip: 'Touch the spatula to an earthed metal tap for a second before each weighing to drain the static, and weigh into a boat rather than straight into the beaker.',
    gate: 'Seven weights recorded, each within about 2 % of its target.',
  }),
  b({
    do: 'Hydrate each one at 90 °C — the step that decides whether it will ever gel',
    logs: LADDER_HYDRATE,
    time: '1 h per solution, but run three or four beakers side by side',
    needs: [
      '40 mL of distilled water in each 100 mL beaker (80 % of the final 50 mL)',
      'Hot plate stirrer, or a water bath at 90 °C',
      'A thermometer or thermocouple that sits in the liquid, clamped so it does not touch the glass',
      '20 mm stirrer bar in each beaker',
      'Watch glasses as lids',
      'Heat-resistant gloves and tongs',
    ],
    how: [
      'Put 40 mL of distilled water and a stirrer bar in each beaker, cover, and heat to 90 ± 2 °C. Read the temperature from the thermometer in the liquid, never from the hot plate display.',
      'Raise the stirring until there is a clear vortex about a third of the way down.',
      'Sprinkle the weighed gellan onto the shoulder of the vortex over two to three full minutes. Never tip it in.',
      'Keep it at 90 °C, covered, stirring, for 30 to 45 min.',
      'Hold the beaker up to the light at 30 min. If you can still see haze or fibres, give it another 15 min.',
    ],
    detail:
      'Low-acyl gellan only dissolves properly above about 80 °C; 90 °C for 30–45 min is the figure Kirchmajer and colleagues (2014) use. An under-heated solution looks fine and then will not gel, and you will blame the formulation.',
    watch:
      'The hot plate display can read 40 °C higher than the liquid. A solution hydrated at a true 70 °C is the single commonest hidden cause of a project that "will not gel".',
    tip: 'Mark the water level on the beaker with a marker before heating. If it has dropped by the end, add distilled water back to the mark before you make up to volume, or the concentration is wrong.',
    gate: 'Clear solution, no fibres, no lumps with a dry centre, after at most 1 h at 90 °C.',
    critical: true,
  }),
  b({
    do: 'Cool, make up to 50 mL, and leave it alone until tomorrow',
    logs: LADDER_MADEUP,
    time: '45 min, then overnight',
    needs: [
      'Seven 50 mL class A volumetric flasks, or graduated bottles if you have no flasks',
      'Distilled water in a wash bottle',
      'Seven capped amber or clear bottles, labelled',
      'A dark cupboard or a drawer at room temperature',
    ],
    how: [
      'Take the beakers off the heat and let them cool to room temperature with gentle stirring, still covered.',
      'Transfer each to its 50 mL flask, rinse the beaker twice with a little distilled water and add the rinsings, then make up exactly to the mark.',
      'Pour into a labelled capped bottle and leave it undisturbed overnight, at room temperature, out of the light.',
    ],
    watch:
      'Do not measure anything today. Gellan keeps ordering for hours after it is made (Tavagnacco et al. 2023), so a viscosity read this afternoon will not be the same number tomorrow, and neither will be reproducible.',
    tip: 'Make to volume while it is still slightly warm and pourable but not hot. Cold 0.8 % gellan is thick enough to leave half of itself in the beaker.',
    gate: 'Seven bottles, each exactly 50 mL, labelled, capped, standing.',
    critical: true,
  }),
  b({
    do: 'In the morning, look at every bottle before you touch anything',
    time: '30 min',
    needs: [
      'A sheet of white paper and a sheet of black card as backgrounds',
      'A lamp in a fixed position',
      'Your phone or a camera',
      'pH meter, calibrated this morning with pH 4.01 and 7.00 buffers',
      'A small beaker and distilled water for rinsing the electrode',
    ],
    how: [
      'Hold each bottle against the white sheet, then the black card, and write down: colour, clarity, bubbles, anything floating or settled, and whether a skin has formed.',
      'Photograph each bottle the same way: same background, same distance, same lamp, bottle label visible.',
      'Rinse the pH electrode, dip it in the solution, wait for the reading to settle, and record the pH and the temperature.',
      'Rinse the electrode between every solution.',
    ],
    watch:
      'A solution that has set into a gel in its bottle overnight means a divalent cation got in — almost always tap water, or glassware that held a calcium solution. That bottle is dead; remake it with distilled water in dedicated glassware.',
    tip: 'Take all seven photographs in one row on the same sheet with the same lamp. That single picture, labelled, goes straight into the thesis as the clarity figure.',
    gate: 'Clear, faintly straw-coloured, no fibres, no skin. Haze or specks means that concentration failed hydration and must be remade.',
    logs: GELLAN_HYDRATION,
  }),
  b({
    do: 'Measure how thick each one is, and how it pours',
    time: '1 h',
    needs: [
      'Viscometer or rheometer with a small-sample adapter',
      'About 16 mL of solution per reading, or whatever your adapter needs',
      'Water bath or Peltier plate set to 25 °C',
      'Two clean 50 mL beakers for the pouring test',
      'A stopwatch',
    ],
    how: [
      'Set the temperature to 25 °C and let each sample sit in the holder for 5 min before reading, so it is really at temperature.',
      'Use the same spindle and the same speed for every solution in the ladder, and write both down. A ladder measured at different speeds is not a ladder.',
      'Take three readings of each solution and let the reading settle before you write it down.',
      'Then pour each solution from one beaker to another from about 10 cm and describe what you saw in plain words: thin like water, syrupy, stringy, comes out as a lump.',
    ],
    detail:
      'Report the ladder as viscosity against concentration. The curve usually bends sharply upward somewhere in the middle, and the concentration just below that bend is where a sprayable formulation lives.',
    watch:
      'Gellan solutions are shear-thinning and partly thixotropic: the reading falls the longer you shear them. Read at a fixed time after starting the spindle — 60 s is a reasonable rule — and say in the method that you did.',
    tip: 'If your viscometer has no small-sample adapter you will waste 200 mL per reading. Make 50 mL of each and measure with a falling-ball or a simple flow-cup method instead, and say so honestly in the method. A consistent simple method beats an inconsistent fancy one.',
    gate: 'Three readings per solution, relative standard deviation under 10 %, same spindle and speed throughout.',
    logs: GELLAN_FLOW,
    critical: true,
  }),
  b({
    do: 'Put each solution through the actual spray device',
    logs: LADDER_SPRAY,
    time: '45 min',
    needs: [
      'The nasal spray pump you intend to use, or several if you have them',
      'A syringe with a 21 G needle as a stand-in if the device has not arrived',
      'Paper towel and a bin, to fire into',
      'Your phone, to film one actuation of each',
    ],
    how: [
      'Fill the pump with the solution, prime it with five actuations into the towel, then fire five more and watch them.',
      'Write down one of: sprays as a proper plume, comes out as a stream or a jet, dribbles, or will not come out at all.',
      'Film one actuation of each from the side against a dark background.',
      'Rinse the pump through with warm distilled water between solutions, and fire it dry, or the next solution will be diluted.',
    ],
    watch:
      'A solution that will not leave the pump is out, however beautifully it gels. Mark it out and say why — the upper limit of the usable range is a real result, not a failure.',
    tip: 'Keep one pump per concentration if you can afford it. Rinsing a 0.8 % gellan solution out of a pump properly takes longer than most people spend, and the carry-over quietly ruins the next reading.',
    gate: 'Every concentration labelled sprays / stream / does not spray, with a video.',
  }),
  b({
    do: 'See whether it actually sets when nasal fluid touches it',
    time: '1 h',
    needs: [
      'Simulated nasal fluid, made fresh today, warmed to 34 °C',
      'Glass test tubes with caps, 10 mL, one per concentration',
      'Water bath at 34 ± 0.5 °C',
      'Automatic pipettes: 1000 µL and 200 µL, with tips',
      'Stopwatch',
      'Camera',
    ],
    how: [
      'Put 2.0 mL of the gellan solution in each test tube and stand the tubes in the 34 °C bath for 10 min.',
      'Add 0.4 mL of simulated nasal fluid at 34 °C to each — that is 1 part solution to 0.2 parts fluid.',
      'Mix once, gently, by tilting the tube twice. Do not shake; shaking breaks the gel as it forms.',
      'Start the stopwatch. Turn the tube over at 30 s and again at 2 min and look at what happens.',
      'Photograph each tube inverted, all against the same background.',
    ],
    detail:
      '1 part to 0.2 parts is nearer what the nose can really supply than the 1:1 used in much of the literature. If it only sets at 1:1 it will not set in a patient.',
    watch:
      'A warm tube in a cold room cools fast. Do the inversion with the tube still in your hand straight out of the bath, and get it back in the bath between readings.',
    tip: 'Run one tube with 0.4 mL of plain distilled water instead of nasal fluid. If that one thickens too, what you are seeing is not ionic gelation but simply a concentrated polymer — an important control that almost nobody runs.',
    gate: 'Each concentration graded: no change, thickened, soft gel, or firm gel that holds when inverted.',
    logs: GELLAN_SETS,
    critical: true,
  }),
  b({
    do: 'Repeat the two or three key concentrations on a different day or a different lot',
    logs: LADDER_REPEAT,
    time: 'One more day',
    needs: [
      'A second lot of gellan if you have one, otherwise the same lot and a fresh weighing',
      'Everything from the steps above',
    ],
    how: [
      'Pick the concentrations that both sprayed and set, and make them again from scratch.',
      'Measure viscosity, pH and setting exactly as before.',
      'Put the two runs side by side in a table.',
    ],
    watch:
      'If the two runs disagree by much more than 10 %, you have either a polymer problem or a technique problem, and you must find out which before any formulation work starts.',
    tip: 'Lot-to-lot variation in a natural polysaccharide is normal and expected. Showing it, with numbers, is a paragraph of the thesis that a careful examiner will respect.',
    gate: 'Two independent runs agreeing within about 10 % on viscosity and within one grade on setting.',
  }),
  b({
    do: 'Choose the working range and write down the reason while it is fresh',
    logs: LADDER_RANGE,
    time: '30 min',
    needs: ['All of today’s records open', 'The Notes box of this procedure'],
    how: [
      'Write the range of gellan concentrations that both leave the device and form a gel at 1:0.2.',
      'Name the one concentration you will take forward as the centre point of the design of experiments.',
      'For every concentration you excluded, write the single observation that excluded it.',
    ],
    tip: 'Write it today, in full sentences, not as bullet points. This paragraph goes into the thesis almost unchanged, and in three months you will not remember which tube was cloudy.',
    gate: 'A stated working range, a centre point, and a reason for every exclusion.',
  }),
];

// ---------------------------------------------------------------------------
// Dodecyl maltoside — the enhancer, and proving the concentration is right
// ---------------------------------------------------------------------------

export const DDM_STEPS: Step[] = [
  b({
    do: 'Fix the concentrations you are going to test, and write where they come from',
    logs: DDM_LEVELS,
    time: '30 min, at a desk, not at the bench',
    needs: [
      'The DDM container, its certificate of analysis and its safety data sheet',
      'The references for DFN-02 (Lipton et al. 2019; Munjal et al. 2017)',
      'A calculator, or Calculators → Dilutions in this app',
    ],
    how: [
      'Write down the molecular weight of n-dodecyl-β-D-maltopyranoside, 510.6 g/mol, and the reported critical micelle concentration in water, about 0.17 mM, which is 0.087 g/L or roughly 0.0087 % w/v.',
      'Write the concentration used in the marketed sumatriptan product DFN-02: 0.2 % w/v.',
      'Choose the ladder you will test in the formulation: 0.05, 0.1, 0.2 and 0.5 % w/v is a sensible span, with 0.2 % as the centre.',
      'Note the ratio: 0.2 % w/v is about 3.9 mM, roughly twenty-three times the critical micelle concentration — so the enhancer is comfortably in the micellar range.',
    ],
    detail:
      '0.2 % w/v is 2 g per litre. In a 50 mL batch that is 0.100 g. Keep those three numbers on the same line in your notebook; you will use them every batch.',
    watch:
      'Do not simply copy a concentration out of a paper that used a different surfactant. DDM, bile salts and polysorbates are not interchangeable: the enhancement and the ciliotoxicity both change completely with the surfactant.',
    tip: 'The strongest justification you can write is not "0.2 % was used in the literature" but "0.2 % is the concentration in a marketed nasal sumatriptan product with published long-term tolerability data". Say it that way.',
    gate: 'A written ladder of concentrations, each with a reason, and the critical micelle concentration you will test against.',
    critical: true,
  }),
  b({
    do: 'Make the DDM stock solution',
    logs: DDM_STOCK,
    time: '20 min',
    needs: [
      'n-Dodecyl-β-D-maltopyranoside, 0.100 g',
      '100 mL class A volumetric flask',
      'Analytical balance 0.1 mg',
      'Weighing boat and spatula',
      '18.2 MΩ or freshly distilled water',
      'Magnetic stirrer and a small bar',
      'A labelled amber bottle, and the refrigerator',
    ],
    how: [
      'Weigh 0.100 g of DDM into the boat. Record the exact weight.',
      'Tip it into the 100 mL flask with about 70 mL of water and swirl until it dissolves. It dissolves easily; do not heat it.',
      'Make up to the 100 mL mark. This is a 0.1 % w/v stock, which is 1.96 mM.',
      'Label it with the name, the concentration in both % w/v and mM, the date and your initials, and keep it in the refrigerator.',
    ],
    watch:
      'Swirl, do not shake. DDM is a surfactant and a shaken solution turns into a column of foam that takes twenty minutes to collapse, which makes it impossible to read the meniscus at the mark.',
    tip: 'Make the stock at a tidy round concentration like 0.1 % so every dilution afterwards is simple arithmetic you can do in your head at the bench.',
    gate: 'A clear, foam-free 0.1 % w/v stock, labelled and dated.',
  }),
  b({
    do: 'Measure the critical micelle concentration in water',
    logs: DDM_CMC_WATER,
    time: '2 h',
    needs: [
      'Tensiometer with a Du Noüy ring or a Wilhelmy plate, or a drop-shape analyser',
      'The 0.1 % w/v DDM stock',
      'Twelve 25 mL volumetric flasks or clean vials',
      'Pipettes 10–1000 µL with tips',
      'Water at 25 °C, and a thermostatted sample holder',
      'Acetone and a flame, to clean the ring',
    ],
    how: [
      'Make a dilution series from the stock covering about 0.0005 % to 0.05 % w/v — twelve points spaced evenly on a logarithmic scale, so roughly a factor of 1.5 between neighbours.',
      'Let every solution stand 30 min at 25 °C before reading. Surfactants need time to reach the surface.',
      'Clean the ring with water, then acetone, then pass it briefly through a flame, before every single reading.',
      'Measure surface tension from the most dilute upward, three readings each.',
      'Plot surface tension against the logarithm of concentration. Two straight lines appear; where they cross is the critical micelle concentration.',
    ],
    detail:
      'Pure water should read 71 to 72 mN/m at 25 °C. If your first reading is far from that, the instrument or the glassware is dirty — find out before you measure anything else.',
    watch:
      'Fingerprints and detergent residue are themselves surfactants. One touched rim, or one flask washed in laboratory detergent and not rinsed six times, drops the surface tension and moves your answer. Rinse everything with the solution it will hold.',
    tip: 'Measure from dilute to concentrated, never the other way. Going downward carries surfactant over on the ring and smears the break point so badly that the two lines will not cross cleanly.',
    gate: 'A clean two-line plot with a break between about 0.005 and 0.015 % w/v, near the published 0.0087 %.',
    critical: true,
  }),
  b({
    do: 'Repeat it in the real vehicle, not in water',
    logs: DDM_CMC_VEHICLE,
    time: '2 h',
    needs: [
      'The same dilution series, but made up in the vehicle: 0.4 % gellan plus 1.4 % mannitol, pH adjusted, with no drug',
      'The same tensiometer and the same cleaning routine',
      'A conductivity meter, as a cross-check',
    ],
    how: [
      'Make the same twelve concentrations, this time diluting the DDM stock into the vehicle rather than into water.',
      'Run them exactly as before, from dilute to concentrated.',
      'Plot both curves on the same axes: water and vehicle.',
      'If the viscosity makes the surface tension readings unstable, measure conductivity against concentration instead and find the break in that line.',
    ],
    detail:
      'Salts and polymers almost always push the critical micelle concentration down. The number that matters for the thesis is the one measured in the vehicle, not the textbook one in water.',
    watch:
      'A viscous solution drains off the ring slowly and gives a drifting reading. If the numbers will not settle after 60 s, say so and use conductivity; do not report a number you watched drift.',
    tip: 'This single graph — the two curves, with your 0.2 % formulation concentration marked on it — is one of the best figures in the preformulation chapter, because it shows the enhancer is micellar at the concentration you actually use.',
    gate: 'A critical micelle concentration measured in the vehicle, with 0.2 % w/v comfortably above it.',
  }),
  b({
    do: 'Check DDM and gellan do not fight each other',
    time: '1 h plus overnight',
    needs: [
      'Four 20 mL glass vials with caps, labelled',
      '0.4 % w/v gellan solution, made yesterday, 10 mL per vial',
      'The DDM stock and pipettes',
      'A torch, for looking through the vials',
    ],
    how: [
      'Put 10 mL of the 0.4 % gellan solution in each of four vials.',
      'Add DDM to give 0, 0.05, 0.2 and 0.5 % w/v in the vial, mixing gently after each addition.',
      'Look at every vial immediately with the torch shining through from behind: any haze, any stringiness, any precipitate.',
      'Leave them overnight at room temperature and look again in the morning.',
      'Measure the viscosity of each the next day, same spindle and speed.',
    ],
    detail:
      'DDM is non-ionic, so unlike a cationic preservative such as benzalkonium chloride it should not precipitate the anionic gellan. That is one of the main reasons this excipient set works together — and it is worth proving rather than assuming.',
    watch:
      'If you ever see a stringy white precipitate when a component is added to gellan, that component is cationic and is crosslinking or complexing the polymer. Stop and find out what it is before you put it in a batch.',
    tip: 'Run one extra vial with 0.01 % benzalkonium chloride as a deliberate positive control for incompatibility. Showing what incompatibility looks like beside your clean result makes the clean result convincing.',
    gate: 'No haze, no precipitate and no large viscosity change at any DDM concentration, immediately and after standing overnight.',
    logs: INCORPORATION,
  }),
  b({
    do: 'Check DDM has not changed whether the gel still sets',
    time: '1 h',
    needs: [
      'The four vials from the previous step',
      'Simulated nasal fluid at 34 °C',
      'Test tubes, water bath at 34 °C, 1000 µL pipette',
      'Stopwatch and camera',
    ],
    how: [
      'Put 2.0 mL from each vial into a labelled test tube and equilibrate at 34 °C for 10 min.',
      'Add 0.4 mL of simulated nasal fluid at 34 °C to each, mix once by tilting.',
      'Time how long until the tube holds when inverted, and grade the gel.',
      'Compare the four gelation times against the vial with no DDM.',
    ],
    watch:
      'A surfactant can slow or weaken ionic gelation by getting between the polymer chains. If the gelation time at 0.5 % is much longer than at 0 %, that is the top of your usable enhancer range, and you have just found it.',
    tip: 'This is the step that tells you whether the enhancer concentration is a design factor or a fixed constant in your design of experiments. If gelation is unchanged across the ladder, fix DDM at 0.2 % and save yourself a whole factor.',
    gate: 'Gelation time and grade recorded at every DDM concentration, with the no-DDM control.',
    logs: GEL_TIME,
  }),
  b({
    do: 'Check DDM does not interfere with the way you measure the drug',
    logs: DDM_ASSAY,
    time: '1 h',
    needs: [
      'UV spectrophotometer and matched quartz cells, or the HPLC system',
      'A 0.2 % w/v DDM solution with no drug',
      'A sumatriptan standard at a known concentration',
      'A mixed solution: the same standard with 0.2 % DDM in it',
    ],
    how: [
      'Scan the 0.2 % DDM solution alone from 200 to 400 nm against a water blank. Write down the absorbance at your analytical wavelength.',
      'Read the sumatriptan standard alone.',
      'Read the mixed solution.',
      'Compare: the mixed reading should match the standard within 2 %.',
    ],
    watch:
      'A surfactant that absorbs even slightly at your wavelength inflates every assay result you will ever report, and the error is invisible because it is the same in every sample.',
    tip: 'If DDM does contribute, do not give up on ultraviolet: just put the same DDM concentration into your blank and your standards. Matching the matrix is better than pretending the interference is not there.',
    gate: 'DDM absorbance at the analytical wavelength under 0.01, or matrix-matched standards in use.',
  }),
  b({
    do: 'Write the handling rules for this laboratory on one card',
    logs: DDM_RULES,
    time: '20 min',
    needs: ['The safety data sheet', 'An index card, or the Notes box here'],
    how: [
      'Write: weigh in a draught-free place, it is a fine light powder.',
      'Write: dissolve by swirling, never by shaking, because of the foam.',
      'Write: keep the stock refrigerated and remake it monthly.',
      'Write: it is expensive — the price per gram, so nobody wastes it.',
      'Tape the card inside the cupboard where the bottle lives.',
    ],
    tip: 'Everybody who shares the cupboard will use your stock. A card on the shelf saves more material than any amount of asking people to be careful.',
    gate: 'A handling card written and put where the material is kept.',
  }),
  b({
    do: 'Fix the concentration and put the justification into the formula',
    logs: DDM_FIXED,
    time: '30 min',
    needs: ['All of this procedure’s results', 'The batch formula in the Batches section'],
    how: [
      'State the concentration you will use, in % w/v and in mM.',
      'Write the three things that justify it: it is above the critical micelle concentration measured in your own vehicle, it does not harm gelation, and it matches a marketed product with published tolerability.',
      'Enter it in the batch formula so every batch sheet carries it.',
    ],
    gate: 'A fixed DDM concentration with a three-line written justification.',
    critical: true,
  }),
];

// ---------------------------------------------------------------------------
// Gelation screening — the grid that tells you which cell to formulate in
// ---------------------------------------------------------------------------

export const SCREENING_STEPS: Step[] = [
  b({
    do: 'Make the simulated nasal fluid fresh this morning and check it',
    logs: SCREEN_FLUID,
    time: '1 h',
    needs: [
      'The simulated nasal fluid procedure, and everything it lists',
      'pH meter calibrated this morning',
      'A 500 mL bottle, labelled with today’s date',
      'Water bath at 34 ± 0.5 °C',
    ],
    how: [
      'Make 500 mL of the fluid as the simulated nasal fluid procedure says, with 0.160 g of calcium chloride dihydrate per 500 mL.',
      'Check it is clear with no precipitate, and that the pH is within 0.1 units of 6.4.',
      'Put 250 mL of it in a bottle in the 34 °C bath to warm while you set the rest up.',
    ],
    watch:
      'Fluid left from last week has lost carbon dioxide, drifted in pH, and may have grown something. The calcium in it is the only reason your gel forms; do not trust old fluid with the most important variable in the project.',
    tip: 'Write the calcium chloride weight you actually used on the bottle label as well as the date. When one day’s grid looks different from another’s, that number is the first thing to compare.',
    gate: 'Clear fluid, pH 6.4 ± 0.1, made today, warming at 34 °C.',
    critical: true,
  }),
  b({
    do: 'Draw the grid on paper and label every tube before you pipette anything',
    logs: SCREEN_GRID,
    time: '30 min',
    needs: [
      'A sheet of paper, ruled into a grid',
      'Twenty 10 mL glass test tubes with caps, in a rack',
      'A fine permanent marker, or labels',
      'The gellan solutions from the ladder: 0.2, 0.3, 0.4, 0.5 and 0.6 % w/v, made yesterday',
    ],
    how: [
      'Rule the grid: five rows for the gellan concentrations, four columns for the formulation-to-fluid ratios 1:0.1, 1:0.2, 1:0.5 and 1:1. Twenty cells.',
      'Work out the volumes now and write them in each cell. With 2.0 mL of formulation in every tube that is 0.2 mL of fluid for 1:0.1, 0.4 mL for 1:0.2, 1.0 mL for 1:0.5 and 2.0 mL for 1:1.',
      'Label every tube with its row and column before any liquid goes in: G4-02 means 0.4 % gellan at 1:0.2.',
      'Stand them in the rack in grid order so the rack itself is the map.',
    ],
    watch:
      'Twenty unlabelled tubes of clear liquid are indistinguishable after five minutes. Label first, always. A mislabelled tube is worse than a missing one because you will believe it.',
    tip: 'Photograph the paper grid and attach it here before you start. Then the rack, the paper and the record all say the same thing.',
    gate: 'Twenty labelled tubes in rack order, and a written grid with the volumes already worked out.',
  }),
  b({
    do: 'Bring everything to 34 °C before you mix anything',
    logs: SCREEN_WARM,
    time: '20 min of waiting',
    needs: [
      'Water bath at 34 ± 0.5 °C with a thermometer of its own in the water',
      'The rack of twenty tubes, each with its 2.0 mL of gellan solution already in it',
      'The warmed nasal fluid',
      'Pipettes 200 µL and 1000 µL, and plenty of tips',
    ],
    how: [
      'Pipette 2.0 mL of the correct gellan solution into each tube. Change the tip between concentrations.',
      'Stand the rack in the bath so the water is above the liquid level in the tubes.',
      'Leave everything for 10 to 15 min and check with the independent thermometer that the bath really is at 34 °C.',
    ],
    detail:
      '34 °C is the temperature of the nasal cavity surface, not 37 °C. Gellan gelation is mostly ionic rather than thermal, but viscosity changes with temperature and so does the time you will measure.',
    watch:
      'A bath with its heater just switched on sits several degrees below its set point for the first quarter of an hour. Trust your own thermometer, not the dial.',
    tip: 'Keep the fluid in a small beaker standing in the same bath, with the pipette tip box beside it. A cold tip cools 0.2 mL of fluid instantly.',
    gate: 'Bath at 34 ± 0.5 °C on an independent thermometer, all tubes and the fluid equilibrated 10 min.',
  }),
  b({
    do: 'Add the fluid, start the clock, and time the transition by turning the tube over',
    time: '2 h for the whole grid',
    needs: [
      'The equilibrated rack and the warmed fluid',
      'Stopwatch, or the timer on your phone',
      'A second person to write, if you can get one',
    ],
    how: [
      'Take one tube out of the bath. Add its volume of nasal fluid down the inside wall of the tube, not down the middle.',
      'Cap it and tilt it over twice, slowly, to mix. Do not shake and do not vortex.',
      'Start the stopwatch the moment the fluid goes in.',
      'Put the tube back in the bath and take it out to invert it at 10, 20, 30, 45, 60, 90, 120 and 180 s.',
      'The gelation time is the first inversion at which the liquid does not flow within 5 s of turning the tube fully upside down.',
      'Put the tube back, do the next one, and only start a second tube once the first has set or has clearly failed.',
    ],
    detail:
      'One tube at a time. Trying to run four stopwatches gives you four bad numbers instead of one good one.',
    watch:
      'Shaking or vortexing breaks the gel network while it is forming and gives a long, meaningless time. The whole point is a single gentle mix, the same every time.',
    tip: 'Say the time out loud as you invert and have someone write it, or dictate into your phone’s voice recorder. Looking away to write is exactly when the gel sets.',
    gate: 'A gelation time, or a clearly recorded "did not set in 3 min", for every one of the twenty cells.',
    logs: GEL_TIME,
    critical: true,
  }),
  b({
    do: 'Grade how strong each gel is, and photograph it',
    time: '1 h',
    needs: [
      'The tubes from the previous step, still at 34 °C',
      'A camera and a fixed background',
      'A clean spatula, for the poke test',
    ],
    how: [
      'For each tube, use the same four-point scale: 0 no change, 1 thickened but still flows, 2 soft gel that slumps when inverted, 3 firm gel that holds completely when inverted.',
      'Hold the tube upside down for a full 10 s before you grade it.',
      'Photograph every tube inverted, all at the same distance against the same background, with the label visible.',
      'Press the surface of the grade 3 gels gently with a spatula and note whether it springs back or stays dented.',
    ],
    watch:
      'Grading is subjective, so it must be the same person using the same words on the same day, or grades from Monday and Thursday cannot be compared. Write the scale into the method and stick to it.',
    tip: 'Line up all twenty inverted tubes in grid order and take one photograph of the whole rack. That picture is the single best figure the screening produces.',
    gate: 'A grade for all twenty cells and a photograph of each.',
    logs: GEL_GRADE,
  }),
  b({
    do: 'Find the lowest calcium concentration that will trigger it',
    time: '2 h',
    needs: [
      'Calcium chloride dihydrate, and a 100 mM stock: 1.470 g in 100 mL distilled water',
      'Seven 10 mL test tubes per gellan concentration tested',
      'Pipettes and distilled water for the dilutions',
      'The two or three most promising gellan concentrations from the grid',
    ],
    how: [
      'From the 100 mM stock, make calcium solutions at 1, 2, 3, 5, 7, 10 and 15 mM in distilled water, 10 mL of each.',
      'Put 2.0 mL of gellan solution in each tube and equilibrate at 34 °C.',
      'Add 0.4 mL of one calcium solution to each tube, mix once by tilting, and judge after 2 min whether the tube holds when inverted.',
      'The critical cation concentration is the lowest calcium that gives a holding gel.',
      'Compare it against the 2.2 mM calcium of your simulated nasal fluid.',
    ],
    detail:
      '100 mM calcium chloride dihydrate is 14.70 g/L, because the molecular weight with its two waters is 147.0. For 100 mL that is 1.470 g.',
    watch:
      'If the critical concentration is above about 2 mM your formulation needs more calcium than the nose can supply, and it will not gel in a patient however well it gels in a 1:1 tube test. That is a result worth finding now rather than after the animal study.',
    tip: 'Do the calcium ladder in the same session as the grid while the bath is already at temperature and your eye is already calibrated to the grades. It is the step most often postponed and never done.',
    gate: 'A critical cation concentration in mM for each gellan concentration, compared with 2.2 mM.',
    logs: CATION_THRESHOLD,
    critical: true,
  }),
  b({
    do: 'Prove the solutions do not set on their own',
    logs: SCREEN_ALONE,
    time: '30 min',
    needs: [
      'One tube per gellan concentration',
      'Distilled water at 34 °C',
      'The same pipettes and the same bath',
    ],
    how: [
      'Put 2.0 mL of each gellan solution in a tube and equilibrate at 34 °C.',
      'Add 0.4 mL of plain distilled water at 34 °C instead of nasal fluid, mix once by tilting.',
      'Invert at the same time points as the real tubes and grade them the same way.',
    ],
    watch:
      'If a concentration thickens with plain water too, what you measured in the grid was not ionic gelation but simply a concentrated polymer. Without this control you cannot claim ion-triggered gelation at all.',
    tip: 'This is four tubes and twenty minutes, and it is the control an examiner will ask about first. Never skip it.',
    gate: 'No gel, or grade 1 at most, in every water control.',
  }),
  b({
    do: 'Put the two best cells through the real spray device',
    logs: SCREEN_SPRAY,
    time: '45 min',
    needs: [
      'The nasal spray pump',
      'The two gellan concentrations that gave the best combination of a fast enough set and a strong enough gel',
      'Paper towel, a bin, and warm distilled water for rinsing',
      'A phone, to film the plume',
    ],
    how: [
      'Fill, prime with five actuations, then fire five and watch the plume.',
      'Catch one actuation in a weighed vial and weigh it, to see what a shot really is.',
      'Fire one actuation onto a glass slide, add a drop of nasal fluid, and watch whether it sets on the slide.',
      'Rinse the pump through thoroughly before the second concentration.',
    ],
    watch:
      'A cell that wins the grid but cannot be sprayed has not won anything. Spray performance is the gate, gelation is the goal, and the formulation has to pass both.',
    tip: 'Film the actuation against a dark background with the phone’s slow-motion setting. It costs nothing and gives you a plume picture for the thesis.',
    gate: 'Both candidate concentrations sprayed as a plume, with the shot weight recorded.',
  }),
  b({
    do: 'Plot the grid and name the concentration you are taking forward',
    logs: SCREEN_CHOICE,
    time: '1 h at a desk',
    needs: ['All of today’s numbers', 'The Analysis section of this app', 'The Notes box of this procedure'],
    how: [
      'Make a table of gelation time by gellan concentration and ratio, and a second of grade.',
      'Mark the cells that set within 60 s at a ratio of 1:0.2 or less and reached grade 2 or 3.',
      'Name the gellan concentration you will use as the centre point of the design of experiments, and the two either side of it as the design range.',
      'Write, in sentences, what excluded each of the other concentrations.',
    ],
    tip: 'A grid drawn as a coloured table — one colour per grade — says more in one glance than three pages of numbers. The Analysis section will draw it for you.',
    gate: 'A named centre point, a design range, and a written reason for every exclusion.',
  }),
];

// ---------------------------------------------------------------------------
// Incorporation feasibility — what happens when the other ingredients go in
// ---------------------------------------------------------------------------

export const INCORP_STEPS: Step[] = [
  b({
    do: 'Write the order of addition down before you touch a bottle',
    logs: INCORP_ORDER,
    time: '20 min at a desk',
    needs: [
      'Your notebook, and the Notes box of this procedure',
      'The batch formula you intend to use',
    ],
    how: [
      'Write the order you are going to use and why: gellan hydrated hot first, cooled to 45 °C, then mannitol, then the enhancer, then the drug last, then the pH set, then made to volume.',
      'Write the temperature at which each addition is made.',
      'Write what you expect to see at each addition, so that a surprise is obvious when it happens.',
    ],
    detail:
      'The drug goes in last and coolest because it spends the least time hot, and the enhancer goes in before the drug so that it is already micellar when the drug arrives.',
    watch:
      'Changing the order quietly between batches is one of the hardest problems to track down later, because nothing in the records shows it. Fix the order now and write it on the batch sheet.',
    tip: 'Keep one laminated card with the order on it taped above the bench. Everybody who makes a batch then makes the same batch.',
    gate: 'A written order of addition with a temperature against each step.',
    critical: true,
  }),
  b({
    do: 'Add the mannitol on its own and watch what happens',
    time: '45 min',
    needs: [
      '50 mL of 0.4 % w/v gellan solution, made yesterday',
      'Mannitol, 0.700 g — that is 1.4 % w/v in 50 mL',
      '100 mL beaker, stirrer bar, hot plate stirrer with the thermometer in the liquid',
      '10 mL beaker and 5 mL of water, to pre-dissolve the mannitol',
      'A torch, for looking through the solution',
    ],
    how: [
      'Warm the gellan solution to 45 °C with gentle stirring. Read the thermometer in the liquid.',
      'Dissolve the 0.700 g of mannitol in about 5 mL of warm distilled water in the small beaker first.',
      'Add that solution to the gellan slowly, down the wall, with the stirrer running.',
      'Shine the torch through from behind straight away and write down: haze, stringiness, bubbles, anything settling.',
      'Keep stirring 10 min and look again.',
    ],
    detail:
      'Pre-dissolving avoids dumping a dry powder into a viscous solution, where it sits as a lump the stirrer cannot reach.',
    watch:
      'Adding the water to pre-dissolve each component eats into your final volume. Keep a running total on the batch sheet, and leave enough room to make to volume at the end.',
    tip: 'Mannitol is there for tonicity, not for the gel. If the osmolality calculation later says you do not need it, leaving it out is a legitimate simplification — but test it, do not assume.',
    gate: 'Clear solution, no haze, no precipitate, immediately and after 10 min.',
    logs: INCORPORATION,
  }),
  b({
    do: 'Add the enhancer on its own and watch what happens',
    time: '45 min',
    needs: [
      'A second 50 mL of the same 0.4 % gellan solution',
      'Dodecyl maltoside, 0.100 g — that is 0.2 % w/v in 50 mL',
      'A 10 mL beaker and 5 mL of water, to pre-dissolve it',
      'The same beaker, stirrer and thermometer set-up at 45 °C',
    ],
    how: [
      'Dissolve the 0.100 g of DDM in 5 mL of warm distilled water by swirling, never by shaking.',
      'Add it to the gellan at 45 °C slowly, down the wall, with the stirrer at a low speed.',
      'Drop the stirring speed as soon as it is in — a surfactant plus a fast stirrer means foam.',
      'Look through with the torch immediately and after 10 min: haze, stringiness, precipitate, foam that will not collapse.',
    ],
    watch:
      'Foam is not harmless. Bubbles trapped in a viscous gellan solution take hours to rise, they ruin the appearance test, and they make every volumetric measurement wrong until they go.',
    tip: 'If you do get foam, leave the covered beaker standing in a 40 °C bath for an hour. Warmth and time collapse it; stirring it harder never does.',
    gate: 'Clear, no precipitate, and any foam gone within an hour.',
    logs: INCORPORATION,
  }),
  b({
    do: 'Add the drug on its own and watch what happens',
    time: '45 min',
    needs: [
      'A third 50 mL of the same 0.4 % gellan solution',
      'Sumatriptan succinate, 1.400 g for 20 mg/mL as the base — see the calculation note',
      'A 20 mL beaker and 10 mL of water, to pre-dissolve it',
      'The 45 °C set-up, and a torch',
    ],
    how: [
      'Work out the salt weight: 20 mg/mL of sumatriptan base in 50 mL is 1.000 g of base; multiply by 413.5 ÷ 295.4 to get 1.400 g of sumatriptan succinate.',
      'Dissolve the 1.400 g in about 10 mL of warm distilled water. It dissolves easily.',
      'Add it to the gellan at 45 °C slowly, down the wall, stirring.',
      'Look through with the torch at once and after 10 min.',
    ],
    detail:
      'Sumatriptan succinate is freely soluble in water, so the drug itself rarely refuses to dissolve. What you are watching for is the drug doing something to the polymer, not the other way round.',
    watch:
      'Sumatriptan is a base and its succinate salt solution is acidic. Adding a lot of it drops the pH of the batch, and a low pH changes how gellan behaves. Measure the pH before and after this addition and write both down.',
    tip: 'If you see a faint stringiness as the drug goes in, note it and keep going — it is usually a local concentration effect at the point of addition and it clears with stirring. If it is still there after 10 min, it is real.',
    gate: 'Clear solution, no precipitate, with the pH before and after both recorded.',
    logs: INCORPORATION,
    critical: true,
  }),
  b({
    do: 'Now make one batch with all three in, in the proper order',
    time: '2 h',
    needs: [
      '50 mL of 0.4 % w/v gellan solution',
      'Mannitol 0.700 g, DDM 0.100 g, sumatriptan succinate 1.400 g, each pre-dissolved in its own small beaker',
      'The 45 °C set-up, pH meter, 0.1 M hydrochloric acid and 0.1 M sodium hydroxide in dropper bottles',
      'A 50 mL volumetric flask and two 30 mL type I glass vials',
    ],
    how: [
      'Hold the gellan at 45 °C. Add mannitol, stir 5 min. Add DDM, stir 5 min. Add the drug, stir 10 min.',
      'Look through with the torch after each addition and write down what you see — this is the comparison against the three single-addition beakers.',
      'Measure the pH and bring it to your target, 5.5 to 6.0, a drop at a time with the stirrer running.',
      'Make up to exactly 50 mL and fill two vials.',
    ],
    watch:
      'Something can appear when three components are together that none of them did alone. That is exactly why the three single additions were done first: without them you would not know which one to blame.',
    tip: 'Keep the three single-addition beakers covered on the bench beside the full batch overnight. Comparing four samples side by side in the morning is far more informative than looking at one.',
    gate: 'A clear, homogeneous 50 mL batch at the target pH, with an observation written after every addition.',
    logs: INCORPORATION,
    critical: true,
  }),
  b({
    do: 'Look again in the morning, at three temperatures',
    time: '20 min the next morning, then once a day for a week',
    needs: [
      'Three vials of the full batch',
      'A refrigerator at 5 ± 3 °C, the bench at room temperature, and an oven or incubator at 40 °C',
      'A torch and a camera',
    ],
    how: [
      'Fill one vial for each temperature and put them away last thing.',
      'Next morning look at each with the torch: haze, crystals, a layer at the bottom, a skin on top, separation.',
      'Photograph all three together.',
      'Repeat once a day for a week and keep the photographs in a row.',
    ],
    watch:
      'The refrigerated vial is where trouble shows first: cold reduces solubility and a drug or excipient that is close to its limit comes out overnight. A formulation that fails cold storage needs a storage statement, not a new formulation.',
    tip: 'Shine the torch from the side, not from behind, when you are looking for fine crystals. Side lighting makes them glint; back lighting hides them.',
    gate: 'No crystals, no haze and no separation at any of the three temperatures after a week.',
    logs: NEXT_DAY,
  }),
  b({
    do: 'Check the finished batch still sets on nasal fluid',
    time: '45 min',
    needs: [
      'The full batch, and the plain 0.4 % gellan solution for comparison',
      'Simulated nasal fluid at 34 °C',
      'Test tubes, rack, water bath at 34 °C, pipettes',
      'Stopwatch and camera',
    ],
    how: [
      'Put 2.0 mL of the full batch in one tube and 2.0 mL of the plain gellan in another, and equilibrate both at 34 °C.',
      'Add 0.4 mL of nasal fluid to each, mix once by tilting, and time the inversion test on both.',
      'Grade both gels and photograph them side by side.',
    ],
    watch:
      'This is the step that decides whether the formulation is still a formulation. Everything dissolved beautifully is worth nothing if the additions have stopped it gelling.',
    tip: 'If the full batch gels much more slowly than the plain polymer, the suspect is almost always the surfactant or the pH, not the drug. Go back and test those two one at a time rather than redesigning everything.',
    gate: 'The full batch sets within roughly the same time and to the same grade as the plain polymer.',
    logs: STILL_GELS,
    critical: true,
  }),
  b({
    do: 'Measure what the additions did to the viscosity and the pH',
    time: '1 h',
    needs: [
      'Viscometer with the same spindle and speed used for the gellan ladder',
      'The full batch and the plain gellan solution',
      'pH meter, calibrated this morning',
      'A bath or Peltier plate at 25 °C',
    ],
    how: [
      'Read the viscosity of the plain gellan solution three times at 25 °C.',
      'Read the full batch three times, same spindle, same speed, same temperature.',
      'Measure the pH of both and record the temperature of the measurement.',
      'Work out the percentage change in viscosity and write it down.',
    ],
    watch:
      'Comparing a reading taken with one spindle against a reading taken with another is meaningless. If you have changed spindle since the ladder, re-read the plain solution today so there is a fair comparison on the same day.',
    tip: 'A fall in viscosity after the drug goes in is expected: the succinate salt adds ions, which screen the polymer chains. Expect it, record it, and explain it in the thesis rather than treating it as a fault.',
    gate: 'Viscosity and pH of the batch and of the plain polymer, measured on the same day with the same settings.',
    logs: VISCOSITY,
  }),
  b({
    do: 'Assay the batch to find out how much drug is really in it',
    time: '3 h',
    needs: [
      'The validated assay, UV or HPLC, with its standard curve',
      'Three 1.0 mL samples taken from the top, the middle and the bottom of the vial',
      'Volumetric flasks for the dilutions, and 0.45 µm syringe filters',
      'Mobile phase or diluent, and your standard solution',
    ],
    how: [
      'Take 1.0 mL from the top, the middle and the bottom of the vial with a positive-displacement pipette or a cut tip, because a gel-forming solution will not pipette like water.',
      'Dilute each into the linear range of your method, filter through 0.45 µm, and discard the first 1 mL of filtrate.',
      'Run them against a freshly made standard curve.',
      'Work out the percentage of the label claim for each of the three positions.',
    ],
    watch:
      'Filter adsorption is real: a drug can stick to the filter membrane and the first millilitre through comes out low. Always discard the first millilitre, and prove it does not adsorb by filtering a standard and comparing.',
    tip: 'Three samples from three depths, not three samples from the same place. The point of this step is uniformity, and three aliquots from the top tell you nothing about the bottom.',
    gate: 'All three positions between 95 and 105 % of the label, and within 2 % of each other.',
    logs: CONTENT,
    critical: true,
  }),
  b({
    do: 'Write down what was decided, and why, before you leave',
    logs: INCORP_DECISION,
    time: '30 min',
    needs: ['All of this week’s records', 'The Notes box of this procedure'],
    how: [
      'State the order of addition you have settled on.',
      'State the temperature of each addition.',
      'State anything that has to be pre-dissolved, and in how much water.',
      'State anything that failed, and what you changed.',
      'Copy the final order onto the batch sheet template so every future batch uses it.',
    ],
    tip: 'This paragraph is the methods section of the formulation chapter. Written today it takes half an hour; reconstructed in six months from scattered notes it takes two days and is less true.',
    gate: 'A written, dated order of addition in the batch sheet template.',
  }),
];

// ---------------------------------------------------------------------------
// Drug loading — deciding how much drug goes in, and proving it can
// ---------------------------------------------------------------------------

export const LOADING_STEPS: Step[] = [
  b({
    do: 'Work backwards from the dose the patient has to receive',
    time: '45 min at a desk',
    needs: [
      'The product literature for marketed nasal sumatriptan',
      'The specification of your spray pump: the shot volume it delivers',
      'A calculator, or Calculators → Dose in this app',
    ],
    how: [
      'Write the dose you are aiming at. Marketed nasal sumatriptan is given as 5, 10 or 20 mg of base.',
      'Write the shot volume of your pump, usually 100 µL, and how many actuations a dose is: one per nostril is 200 µL.',
      'Divide: 10 mg of base in 200 µL needs 50 mg/mL of base, which is 70 mg/mL of sumatriptan succinate, or 7.0 % w/v.',
      'Do the same arithmetic for 5 mg and for 20 mg so you can see the whole span you might need.',
    ],
    detail:
      'The conversion from base to succinate salt is × 413.5 ÷ 295.4, which is × 1.400. So 50 mg/mL of base is 70.0 mg/mL of the salt. Always say which one your concentration refers to; half the confusion in this literature comes from not saying.',
    watch:
      'A loading that is arithmetically fine can be physically impossible: at 7 % w/v the drug alone contributes a great deal of osmolality and a great many ions, and the ions screen the gellan. High dose and good gelation pull against each other, and this procedure is where you find the compromise.',
    tip: 'Write all three doses and all three concentrations in one small table and pin it above the bench. Every discussion with your supervisor about dose will start from that table.',
    gate: 'A target dose, a shot volume, and the concentration in mg/mL of base and of salt, all written down.',
    logs: DOSE_CHECK,
    critical: true,
  }),
  b({
    do: 'Check the target against the solubility you measured yourself',
    logs: LOADING_SOLUBILITY,
    time: '30 min',
    needs: [
      'Your own pH–solubility results from the preformulation procedure',
      'The pH you intend to formulate at',
    ],
    how: [
      'Find your measured solubility of sumatriptan succinate at the formulation pH, in mg/mL.',
      'Compare it with the concentration you need.',
      'Work out the margin: how many times the target is below the solubility.',
      'If the margin is less than about three, say so now and plan for crystals on cold storage.',
    ],
    watch:
      'Do not use a solubility figure from a paper or a handbook. Solubility depends on the salt form, the pH, the temperature and the other things in the solution, and all four are different in your vehicle.',
    tip: 'Measure the solubility in the actual vehicle, not in water, if you have any doubt. Mannitol and the surfactant both change it, usually upward, and a measured number in the real matrix ends the argument.',
    gate: 'A written margin between the target loading and the measured solubility at the formulation pH.',
  }),
  b({
    do: 'Lay out a ladder of trial loadings',
    logs: LOADING_LADDER,
    time: '4 h to make them all',
    needs: [
      'Five 50 mL batches of the 0.4 % gellan vehicle with mannitol and DDM already in',
      'Sumatriptan succinate: 0.700 g, 1.400 g, 2.100 g, 2.800 g and 3.500 g',
      'Five 50 mL volumetric flasks and five labelled 30 mL vials',
      'The 45 °C set-up, pH meter and the acid and alkali dropper bottles',
    ],
    how: [
      'The ladder in base terms is 10, 20, 30, 40 and 50 mg/mL, which in sumatriptan succinate is 14, 28, 42, 56 and 70 mg/mL — so 0.700, 1.400, 2.100, 2.800 and 3.500 g in 50 mL.',
      'Make each one exactly as the incorporation procedure says, drug last at 45 °C.',
      'Set the pH of each to the same target and record how much acid or alkali each needed.',
      'Make each to 50 mL, fill a vial, and leave them all standing overnight.',
    ],
    watch:
      'The higher loadings need noticeably more alkali to reach the target pH, because you are adding more succinate. Record the volume added for each — that number is part of the formula and it changes the ionic strength.',
    tip: 'Make them all on the same day from the same vehicle batch. A ladder made across three days with three vehicle batches tells you about the vehicle, not about the loading.',
    gate: 'Five clear batches at the same pH, each at exactly 50 mL, standing overnight.',
  }),
  b({
    do: 'Assay each loading to see how much really stayed in solution',
    time: '4 h',
    needs: [
      'The validated assay with a freshly made standard curve',
      'Volumetric flasks, 0.45 µm syringe filters',
      'A positive-displacement pipette, or cut tips',
    ],
    how: [
      'Take 1.0 mL from the middle of each vial, dilute into the linear range, filter, discarding the first 1 mL.',
      'Run all five against the same standard curve in the same session.',
      'Work out the percentage of the theoretical loading recovered for each.',
      'Plot recovered against theoretical. It should be a straight line through the origin.',
    ],
    watch:
      'A point that falls off the straight line at the top of the ladder means the drug is no longer fully dissolved, whatever the vial looks like. Trust the assay, not your eye.',
    tip: 'Run the five dilutions in a randomised order rather than from low to high. Carry-over in a sequence run low to high is invisible; in a randomised order it shows up at once.',
    gate: 'Recovery between 95 and 105 % at every loading, on a straight line against theoretical.',
    logs: LOADING_TRIAL,
    critical: true,
  }),
  b({
    do: 'Check the gel has not been lost at the top of the ladder',
    time: '2 h',
    needs: [
      'All five batches',
      'Simulated nasal fluid at 34 °C',
      'Test tubes, rack, bath at 34 °C, pipettes, stopwatch, camera',
    ],
    how: [
      'Put 2.0 mL of each loading in a labelled tube and equilibrate at 34 °C.',
      'Add 0.4 mL of nasal fluid to each, mix once by tilting, and run the inversion test exactly as in the screening.',
      'Record the gelation time and the grade for all five.',
      'Plot gelation time against loading.',
    ],
    detail:
      'Expect gelation to get slower and weaker as the loading rises, because the succinate adds ions that screen the gellan chains. The question is where it becomes unacceptable.',
    watch:
      'This is the real limit on your dose, and it almost always bites before solubility does. A formulation that carries 50 mg/mL but no longer gels is not a formulation.',
    tip: 'If the top of the ladder has lost the gel, do not abandon the dose immediately — try raising the gellan a little at that loading first. One extra tube answers it.',
    gate: 'Gelation time and grade for every loading, and a stated loading above which the gel is unacceptable.',
    logs: GEL_TIME,
    critical: true,
  }),
  b({
    do: 'Measure the osmolality at each loading',
    time: '1 h',
    needs: [
      'Freezing-point-depression osmometer, calibrated with its standards that morning',
      'The five batches, about 0.5 mL of each',
      'The 290 mOsm/kg standard, as a check sample',
    ],
    how: [
      'Calibrate the osmometer with its standards and then read the 290 mOsm/kg standard as if it were a sample. It must read within the instrument’s tolerance before you measure anything.',
      'Read each loading in duplicate.',
      'Write the results beside the calculated values from Calculators → Tonicity.',
      'Plot osmolality against loading.',
    ],
    detail:
      'Aim for roughly 280 to 350 mOsm/kg. The nose tolerates a reasonable range, but a markedly hypertonic spray stings and increases mucociliary clearance, which works directly against everything the gel is trying to do.',
    watch:
      'At the top of the ladder the drug alone can push the formulation well past isotonic, and then the mannitol has to come out rather than go in. The mannitol amount is not fixed; it is whatever the osmolality says it should be at the loading you choose.',
    tip: 'If you have no osmometer, calculate it and say clearly in the thesis that it is calculated, not measured. A stated calculation is acceptable; an unstated one is not.',
    gate: 'Osmolality of every loading, measured or calculated, with the mannitol adjusted to bring the chosen one into range.',
    logs: OSMOLALITY,
  }),
  b({
    do: 'Stand the ladder for a week and look at it again',
    time: '10 min a day for seven days',
    needs: [
      'The five vials, split so there is one set in the refrigerator and one at room temperature',
      'A torch and a camera',
    ],
    how: [
      'Look at every vial with the torch from the side each morning: crystals, haze, a deposit, a skin.',
      'Photograph the whole row together on days 1, 3 and 7.',
      'At day 7, assay the highest loading again to see whether anything has come out of solution.',
    ],
    watch:
      'Crystals appear first at the top of the ladder and first in the refrigerator, and usually between day 3 and day 7, not on day 1. A single overnight look is not enough to call a loading stable.',
    tip: 'Keep one vial of each loading going for a month even after you have chosen. If the chosen one crystallises at day 20 you will want to know, and the neighbours tell you how close to the edge you were.',
    gate: 'No crystals in the chosen loading at either temperature after seven days, and no assay loss.',
    logs: NEXT_DAY,
  }),
  b({
    do: 'Check what the device actually delivers at the chosen loading',
    time: '1 h',
    needs: [
      'The spray pump and the chosen batch',
      'An analytical balance, and ten weighed vials or weighing boats',
      'The assay, for the content of the shots',
    ],
    how: [
      'Prime the pump with five actuations.',
      'Fire ten single actuations, each into its own pre-weighed vial, and weigh each one.',
      'Work out the mean shot weight and its relative standard deviation.',
      'Dissolve three of the shots in a known volume and assay them: the dose per actuation in mg.',
      'Multiply by the number of actuations per dose and compare with the target dose.',
    ],
    watch:
      'The number that matters to a patient is milligrams per actuation, not milligrams per millilitre. A pump that delivers 90 µL instead of 100 µL makes a 10 mg dose a 9 mg dose, and no amount of care in the batch fixes it.',
    tip: 'Weigh the shots before you assay them. If the shot weights are tight and the assays are not, the problem is your extraction, not the pump.',
    gate: 'Mean shot weight with a relative standard deviation under 5 %, and a measured dose per actuation within 10 % of the target.',
    logs: LOADING_TRIAL,
    critical: true,
  }),
  b({
    do: 'State the loading, and write the justification in full sentences',
    logs: LOADING_STATED,
    time: '45 min',
    needs: ['Every result from this procedure', 'The batch formula', 'The Notes box here'],
    how: [
      'State the loading in mg/mL of base and of salt, and the dose per actuation it gives.',
      'Give the four reasons: it is below the measured solubility with a margin, the gel still forms acceptably, the osmolality is in range, and the device delivers the intended dose.',
      'Name the loading above which gelation failed, so the limit is on record.',
      'Update the batch formula and the preparation procedure so the worked example uses the loading you have chosen.',
    ],
    watch:
      'The worked example in the gel preparation procedure uses 20 mg/mL of base as a starting figure. Once this procedure has chosen a loading, change that example, or you will make batches at the old number out of habit.',
    tip: 'Write the limit as well as the choice. "We used 20 mg/mL because gelation was unacceptable above 40 mg/mL" is a far stronger sentence than "we used 20 mg/mL".',
    gate: 'A stated loading with four written reasons, and the batch formula updated.',
    critical: true,
  }),
];
