/**
 * GELLAN TESTING - the gellan-only ladder, 0.1 to 1.0 % w/v.
 *
 * This is the first thing done at the bench and the last thing anyone
 * thinks to write down properly. Before a single design-of-experiments
 * batch is made, the polymer alone has to be understood: which rungs
 * dissolve, which stay liquid in the bottle, which gel when they meet nasal
 * ions, and - the question that sinks more nasal projects than any other -
 * which ones will still go through a spray pump.
 *
 * WHY THE POLYMER ALONE, AND WHY FIRST
 *
 * In the finished formulation gellan, sumatriptan, dodecyl maltoside and
 * mannitol all move at once. If sprayability fails there, you cannot say
 * which of them did it. The ladder answers one question - what does
 * concentration alone do? - and every later result is read against it.
 * It also fixes the range the design of experiments will explore, which is
 * otherwise guessed.
 *
 * WHY 0.1 TO 1.0 IN TEN RUNGS
 *
 * The published nasal work sits between about 0.2 and 0.5 % w/v: Galgatte
 * used 0.2, 0.3 and 0.4 and found 0.2 the best balance of viscosity and
 * mucoadhesion; the salbutamol work used 0.2 to 0.5; the gastrodin work
 * used 0.5. Ten rungs of 0.1 bracket that published window at both ends.
 * The ends are not padding - they are where the behaviour changes, and a
 * ladder that only covers the window cannot show you the edges of it.
 *
 * WHAT IS DELIBERATELY NOT HERE
 *
 * No drug, no enhancer, no mannitol. Adding them is the next stage, not
 * this one.
 */

import type { Evidence } from '../core/evidence';

/** One rung of the ladder. */
export interface Rung {
  /** % w/v gellan. */
  pc: number;
  /** What the literature leads you to expect, where it says anything. */
  expect: string;
  sources: string[];
}

/** A step at the bench, written to be followed with the bottle in your hand. */
export interface PrepStep {
  id: string;
  title: string;
  /** What to do. */
  body: string;
  /** Why it is done this way, which is what makes it repeatable. */
  why: string;
  grade: Evidence;
  sources: string[];
  /** What goes wrong here, and how to tell that it has. */
  pitfall?: string;
  minutes?: number;
}

/** A test run on every rung, or on the rungs that survive. */
export interface TestSpec {
  id: string;
  name: string;
  /** Which question it answers. One sentence. */
  answers: string;
  /** How it is done. */
  how: string;
  /** What to record, as it will appear in the results table. */
  records: string;
  /** What counts as a pass, and whose number that is. */
  criteria: string;
  grade: Evidence;
  sources: string[];
  caution?: string;
  /** Which critical quality attribute of the QbD dossier it serves. */
  serves: string[];
}

export const LADDER = { from: 0.1, to: 1.0, step: 0.1, unit: '% w/v' };

export const RUNGS: Rung[] = [
  { pc: 0.1, expect: 'Below everything published for nasal use. Expect a thin, freely flowing sol that may not gel usefully in nasal fluid. Its job is to mark the bottom edge.', sources: ['reasoned-gellan'] },
  { pc: 0.2, expect: 'Galgatte found 0.2 % the best balance of viscosity and mucoadhesive strength for sumatriptan, and it gelled immediately on mixing with simulated nasal fluid at pH 6.4 and 34 \u00b0C.', sources: ['galgatte-2014'] },
  { pc: 0.3, expect: 'Studied by Galgatte alongside 0.2 and 0.4.', sources: ['galgatte-2014'] },
  { pc: 0.4, expect: 'The top of the range Galgatte studied.', sources: ['galgatte-2014'] },
  { pc: 0.5, expect: 'Used as the gelling agent in the gastrodin nasal gel, and the top of the salbutamol range. Reported to gel well with a lower initial viscosity than 1 %.', sources: ['gastrodin-gellan', 'salbutamol-gellan'] },
  { pc: 0.6, expect: 'Above anything found published for a nasal in situ gel. Expect the sol itself to begin thickening in the bottle.', sources: ['reasoned-gellan'] },
  { pc: 0.7, expect: 'Watch for the sol viscosity rising enough to affect the spray, before any nasal ions are involved.', sources: ['reasoned-gellan'] },
  { pc: 0.8, expect: 'Expect sprayability to be the limiting test from about here up.', sources: ['reasoned-gellan'] },
  { pc: 0.9, expect: 'Expect haze or cloudiness: higher polymer levels were cloudy in the risperidone work where lower ones were transparent.', sources: ['risperidone-gellan'] },
  { pc: 1.0, expect: 'The top edge. Reported to gel well but with a markedly higher initial viscosity than 0.5 %. Likely to fail the pump. Recording that failure is the point.', sources: ['gastrodin-gellan', 'reasoned-gellan'] },
];

export const PREP: PrepStep[] = [
  {
    id: 'plan',
    title: 'Work out the weights before you touch anything',
    body: 'Decide the batch volume per rung first - 50 mL is enough for the whole evaluation battery below with margin, and 100 mL if you intend to fill spray bottles. At 50 mL, % w/v means grams per 100 mL, so the rungs need 0.05 g, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45 and 0.50 g of gellan. Write every weight down before weighing, and weigh to four decimal places.',
    why: '% w/v is grams of solute per 100 mL of final solution, not per 100 g and not per 100 mL of water. Getting this wrong by using "add 50 mL of water" instead of "make up to 50 mL" is the single commonest concentration error in a thesis, and it biases every rung in the same direction, so nothing in the data looks odd.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'Make up TO volume in a volumetric flask after the sol has cooled. Do not add water to the gum and call it done. Hot liquid also reads a false volume, so never make up to the mark while warm.',
    minutes: 15,
  },
  {
    id: 'water',
    title: 'Start with the water, hot and stirring',
    body: 'Measure roughly 80 % of the final volume of purified or double distilled water into a beaker. Put it on a hot plate stirrer with a magnetic follower and bring it to 90 \u00b0C, measured in the liquid with a thermometer, not read off the hot plate dial. Keep it stirring briskly enough to make a vortex.',
    why: 'Three independent nasal in situ gel papers reach for the same temperature: Galgatte heated to 90 \u00b0C with stirring until dissolved; the gastrodin work used a 90 \u00b0C water bath; the salbutamol work stirred at 85 to 90 \u00b0C. Deacetylated gellan does not hydrate properly in cold water - it swells on the outside of each lump and seals the inside off.',
    grade: 'literature',
    sources: ['galgatte-2014', 'gastrodin-gellan', 'salbutamol-gellan'],
    pitfall: 'A hot plate dial is not a thermometer. The dial setting and the liquid temperature can differ by tens of degrees, and this is a step three papers agree on, so it is worth measuring properly.',
    minutes: 15,
  },
  {
    id: 'disperse',
    title: 'Sprinkle the gum onto the vortex, never tip it in',
    body: 'With the water at 90 \u00b0C and a vortex running, sprinkle the weighed gellan slowly onto the shoulder of the vortex, over about a minute. Do not drop it in as one lot. Keep sprinkling until it is all in, and do not stop stirring at any point.',
    why: 'Gellan hydrates fast at the surface of a particle. Tipped in as a lump, the outside gels and makes a sealed ball with dry powder inside that will not dissolve no matter how long you stir. Sprinkling onto moving water keeps the particles apart long enough to wet individually.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'If you get a fisheye - a gel lump with dry powder in the middle - the rung is finished. Do not strain it out and carry on, because you no longer know the concentration. Discard and remake.',
    minutes: 5,
  },
  {
    id: 'hold',
    title: 'Hold at 90 \u00b0C until there is nothing left to dissolve',
    body: 'Hold at 90 \u00b0C with continuous stirring until the dispersion is clear and no particles remain against a light. Published hold times range from 20 minutes to an hour. Record what you actually used for each rung, because the higher rungs will take longer.',
    why: 'The literature agrees on the temperature and not on the time: 20 min at 85 to 90 \u00b0C in the salbutamol work, "until all solids were dissolved" in Galgatte and in the gastrodin work, and an hour at 500 rpm in one other protocol. Since the endpoint is agreed and the clock time is not, the endpoint is what to follow.',
    grade: 'literature',
    sources: ['salbutamol-gellan', 'galgatte-2014', 'gastrodin-gellan'],
    pitfall: 'Keep the beaker covered with a watch glass. An uncovered beaker at 90 \u00b0C loses water fast, and because you make up to volume afterwards that would not change the concentration - but it will if you have already made up to volume, which is why making up comes last.',
    minutes: 45,
  },
  {
    id: 'cool',
    title: 'Cool to room temperature without stirring hard',
    body: 'Take the beaker off the heat and let it cool to room temperature, around 25 \u00b0C, with slow stirring or none. Do not quench it in an ice bath.',
    why: 'All three protocols cool to room temperature before anything else is done. Gellan sets its structure as it cools, and how fast that happens is part of the result, so it should be the same for every rung.',
    grade: 'literature',
    sources: ['galgatte-2014', 'gastrodin-gellan', 'salbutamol-gellan'],
    pitfall: 'If a rung sets solid in the beaker while cooling, that is a real and reportable result for that concentration - it means the sol is not sprayable at all, whatever happens with nasal fluid. Photograph it, record it, and do not reheat it to rescue it.',
    minutes: 60,
  },
  {
    id: 'makeup',
    title: 'Make up to volume, cold',
    body: 'Transfer the cooled sol quantitatively to a volumetric flask, rinsing the beaker into the flask with small washings, and make up to the mark with water at room temperature. Invert to mix - do not shake, which beats in air.',
    why: 'This is what turns a weight of powder into a concentration. Rinsing the beaker in matters: gellan sols are viscous and a visible film left behind is lost gum, which at 0.1 % is a large fraction of the whole.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'Air bubbles beaten into a viscous sol take hours to rise out and will ruin a viscosity reading and a clarity assessment. If it foams, let it stand until clear before testing.',
    minutes: 15,
  },
  {
    id: 'rest',
    title: 'Let every rung stand for the same time before testing',
    body: 'Store the rungs stoppered at room temperature and leave them to equilibrate overnight, or at least for a fixed period you apply to all ten. Record the time. Test them all on the same day, in the same order each time.',
    why: 'Polysaccharide sols keep changing after they are made. If one rung is tested after an hour and another after two days, the ladder is measuring time as well as concentration, and there is no way to separate them afterwards.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'Also record the water. Deacetylated gellan is ion-sensitive by design, so tap water, or a batch of purified water with more dissolved calcium than usual, will shift the whole ladder. Use the same water for all ten rungs and say in the methods which it was.',
    minutes: 10,
  },
  {
    id: 'label',
    title: 'Label and photograph before you start',
    body: 'Label every rung with the concentration, the date made and your batch code. Stand all ten in a row against a plain background with a ruler or a scale bar and photograph them in one frame, under the same light.',
    why: 'One photograph of all ten together is worth more in a thesis than ten separate ones, because clarity and flow are comparative judgements. This frame will also be a figure.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    minutes: 10,
  },
];

export const OBSERVE: TestSpec[] = [
  {
    id: 'appearance',
    name: 'Appearance, clarity and colour',
    answers: 'Did it dissolve properly, and from which rung up does the sol stop being clear?',
    how: 'Against a black and a white background in good light, record colour, clarity and any particles, fibres or undissolved gum. Score clarity on one fixed scale for all ten rungs - clear, slight haze, cloudy, opaque - and photograph the row.',
    records: 'Clarity grade, colour, anything visible, and the shared photograph.',
    criteria: 'Clear and free of visible particles for every rung intended to go forward. The FDA guidance lists appearance, colour and clarity among the tests for a nasal spray, and clarity is also how you catch a rung that did not fully hydrate.',
    grade: 'guideline',
    sources: ['fda-nasal-2002', 'risperidone-gellan'],
    caution: 'Cloudiness at the top of the ladder may be real polymer behaviour rather than a mistake: the risperidone work found transparent formulations at lower gellan levels and cloudy ones at higher. Record it as a result; do not keep remaking the rung until it looks right.',
    serves: ['Appearance'],
  },
  {
    id: 'ph',
    name: 'pH',
    answers: 'Is the sol in a range the nose will tolerate, and does gellan concentration move it?',
    how: 'Calibrated pH meter at a stated temperature, three readings per rung, electrode rinsed between rungs. Record the temperature with every reading.',
    records: 'Three readings, their mean, and the temperature.',
    criteria: 'pH is a named test for nasal sprays in the FDA guidance. The published gellan nasal gels sit between about 5.2 and 6.8. No guideline sets a nasal pH limit, so the criterion here is the laboratory\u2019s own; what matters is that you state it and that the ladder does not drift.',
    grade: 'guideline',
    sources: ['fda-nasal-2002', 'risperidone-gellan', 'reasoned-gellan'],
    caution: 'A pH electrode responds slowly in a viscous sol. Wait for a stable reading rather than taking the number after a fixed ten seconds, or the higher rungs will read differently for an instrumental reason, not a chemical one.',
    serves: ['pH'],
  },
  {
    id: 'osmolality',
    name: 'Osmolality',
    answers: 'What does the polymer alone contribute, before any mannitol is added?',
    how: 'Freezing-point depression osmometry against a calibrated standard, on each rung.',
    records: 'mOsm/kg per rung.',
    criteria: 'Osmolality is a named test in the FDA guidance. There is no target at this stage - the point is the baseline. The tonicity agent is chosen later, and it can only be chosen correctly if you know what the gellan already contributes.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'Commercial gellan carries trace cations from manufacture, so a higher rung may read higher for that reason alone. Record the grade and lot of gum with the result.',
    serves: ['Osmolality'],
  },
  {
    id: 'sol-viscosity',
    name: 'Viscosity of the sol, before gelation',
    answers: 'How thick is it in the bottle? This is what the pump has to move.',
    how: 'Viscometer or rheometer at a stated temperature and a stated shear rate, three readings per rung. Record the spindle or geometry, the shear rate and the temperature with every number - a viscosity without them is not a measurement.',
    records: 'Three readings, mean, temperature, shear rate, instrument and geometry.',
    criteria: 'Viscosity is a named test in the FDA guidance. No target applies to the sol here: this is the independent variable for sprayability, and the rung where it starts to climb steeply is a finding in itself.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'Gellan sols are shear-thinning, so the number depends entirely on the shear rate you chose. Two rungs measured at different shear rates cannot be compared. Fix the conditions before the first rung and do not change them.',
    serves: ['Sol viscosity'],
  },
  {
    id: 'gelation-capacity',
    name: 'Gelation capacity in simulated nasal fluid',
    answers: 'Does it actually gel when it meets nasal ions, and how firmly?',
    how: 'Mix the sol with simulated nasal fluid at the stated ratio in a vial at 34 \u00b0C, invert, and grade on the three-step scale: + gels but slips from the vial, ++ between slipping and firm, +++ a firm gel that does not slip. Grade every rung, and have a second person grade the same vials without seeing your scores.',
    records: 'Grade per rung, both observers, the ratio used, the fluid composition and the temperature.',
    criteria: 'The three-step scale is taken from the risperidone gellan work. Galgatte reported immediate gelation on mixing with simulated nasal fluid at pH 6.4 and 34 \u00b0C, so a rung in the published range that does not gel at all is a signal to check your fluid before you believe the rung.',
    grade: 'literature',
    sources: ['risperidone-gellan', 'galgatte-2014'],
    caution: 'This is a judgement, not a measurement, which is why two observers grade it. State the simulated nasal fluid recipe and the sol-to-fluid ratio in the methods: change either and the grades change, and most papers that report gelation capacity do not make it possible to reproduce them for exactly this reason.',
    serves: ['Gelation', 'Gel strength'],
  },
  {
    id: 'gelation-time',
    name: 'Time to gel',
    answers: 'How fast? A gel that forms after the formulation has run out of the nose has not helped.',
    how: 'With a stopwatch, add the sol to simulated nasal fluid at 34 \u00b0C and time to the agreed visual endpoint. Define the endpoint once, in writing, before the first rung, and use the same one throughout. Five replicates per rung.',
    records: 'Five times per rung, mean and standard deviation, and the written endpoint definition.',
    criteria: 'Galgatte reported that the sols formed a viscous gel immediately on mixing. There is no guideline limit. The honest criterion is comparative: which rungs gel fast enough to be useful, judged against each other.',
    grade: 'literature',
    sources: ['galgatte-2014', 'reasoned-gellan'],
    caution: 'Define the endpoint or this test is worthless. "When it gels" means different things to different people and to the same person on different days.',
    serves: ['Gelation time'],
  },
  {
    id: 'gel-viscosity',
    name: 'Viscosity after gelation',
    answers: 'How much does meeting nasal fluid actually change it? The ratio is the useful number.',
    how: 'The same instrument, temperature and shear rate as the sol measurement, run on the gel formed with simulated nasal fluid. Report both the gel viscosity and the fold increase over the sol.',
    records: 'Gel viscosity, the sol viscosity it is paired with, and the ratio.',
    criteria: 'The 2023 nasal gel review collects post-transition viscosities across in situ gels at roughly 56 to 4681 cP. That is the spread the literature shows, not a specification, and the fold increase is the more informative number because it is specific to your system.',
    grade: 'literature',
    sources: ['nasal-gel-review-2023', 'fda-nasal-2002'],
    caution: 'Measuring a formed gel with a rotating spindle destroys the structure you are measuring. Note which reading is the first on undisturbed gel, and treat the later ones differently.',
    serves: ['Gel viscosity'],
  },
  {
    id: 'gel-strength',
    name: 'Gel strength',
    answers: 'How much force does the gel bear before it gives way?',
    how: 'Texture analyser or a weight-based penetration method, on gel formed under the same conditions as above. State the probe, the depth and the speed.',
    records: 'Force at the stated depth, replicates, and the full instrument settings.',
    criteria: 'The 2023 review reports a gel strength near 89 g as suitable for nasal use. Quoted as one published figure for orientation, not as a specification - the number is meaningless without the method that produced it, and methods differ between papers.',
    grade: 'literature',
    sources: ['nasal-gel-review-2023'],
    caution: 'Do not copy an acceptance limit from a paper whose probe and speed you do not know. If you cannot match the method, report yours and compare rungs within your own data.',
    serves: ['Gel strength'],
  },
  {
    id: 'mucoadhesion',
    name: 'Mucoadhesive strength',
    answers: 'Will it hold against the mucus that is constantly clearing the nose?',
    how: 'Detachment force against mucin-coated or excised mucosal tissue, by whichever of the standard arrangements your laboratory can run. State the substrate, the contact time, the contact force and the withdrawal speed.',
    records: 'Detachment force, replicates, and the full arrangement.',
    criteria: 'Galgatte treated mucoadhesive strength as a primary response alongside viscosity and found it tracked gellan concentration. No standard protocol was found in the search, so the method must be described in full for the result to mean anything.',
    grade: 'literature',
    sources: ['galgatte-2014', 'reasoned-gellan'],
    caution: 'The search for this chapter found no standard protocol for measuring mucoadhesion in a nasal in situ gel. Treat any absolute number as specific to your own arrangement, and compare only within the ladder.',
    serves: ['Mucoadhesion', 'Residence time'],
  },
  {
    id: 'drainage',
    name: 'Retention on a tilted surface',
    answers: 'Put on a surface at the angle of the nasal wall, does it stay or does it run?',
    how: 'A fixed volume on a glass slide or mucosa-mimicking membrane at a fixed angle and 34 \u00b0C, with simulated nasal fluid applied. Photograph at fixed intervals and measure how far the front has travelled.',
    records: 'Distance travelled against time, per rung, with the photographs.',
    criteria: 'Reasoned here. This is a screening stand-in for residence time, not a validated method - but it is cheap, it separates the rungs, and it answers the question the whole in situ approach exists to answer.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    caution: 'Marked clearly as a screening test. Do not present it in the thesis as a measurement of nasal residence time; it is a bench comparison between rungs under conditions you set.',
    serves: ['Residence time'],
  },
];

export const SPRAY: TestSpec[] = [
  {
    id: 'priming',
    name: 'Priming and repriming',
    answers: 'How many actuations before the pump delivers a full, consistent shot - and how long can it sit before it needs priming again?',
    how: 'Fill the bottle, then fire single actuations into a tared weighing vessel, weighing each one separately, from the very first shot. Keep going until the weights have levelled off. Repeat in the orientations the product will be stored in. Then leave a primed bottle to rest for increasing periods - a day, a week - and weigh the first shot after each rest to find when it falls short.',
    records: 'Shot weight against actuation number for the first shots, the number at which it levels off, and first-shot weight against resting time.',
    criteria: 'The FDA guidance requires that two things be established: "the approximate interval that can pass before the drug product should be reprimed to deliver the labeled amount of medication" and "the number of sprays recommended to prime or reprime the unit". It sets no number - the study is how you find it.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'There is no standard prime count to copy. Published and commercial products use anywhere from five to ten, because it depends on the pump, the bottle and the formulation. A thesis that states a prime count without the data behind it has skipped this study, and with a viscous gellan sol the count is very likely to differ from the pump maker\u2019s figure for water.',
    serves: ['Delivered dose', 'Sprayability'],
  },
  {
    id: 'shot-weight',
    name: 'Shot weight consistency (pump delivery)',
    answers: 'Does every actuation deliver the same amount? This is the single most informative sprayability test you can run without an assay.',
    how: 'After priming to the number you established above, weigh individual actuations on a four-decimal balance - tare, fire once into the vessel, weigh, repeat. Take shots from the beginning of the bottle and again near the end. At least ten actuations per bottle and several bottles per rung.',
    records: 'Every individual shot weight, the mean, the standard deviation, the relative standard deviation, and the target weight.',
    criteria: 'The FDA guidance is explicit: "pump spray weight delivery acceptance criteria should control the weight of the individual sprays to within \u00b115 percent of the target weight and their mean weight to within \u00b110 percent of the target weight". It adds that for small dosage pumps, for example 20 \u00b5L, other criteria may be justified.',
    grade: 'guideline',
    sources: ['fda-nasal-2002', 'usp-601', 'pheur-0676'],
    caution: 'This is where the ladder usually ends. Expect the upper rungs to fail here rather than anywhere else, and that failure is the result - it defines the formulation space the design of experiments may use. Fire with a consistent force and stroke; the guidance requires controls on actuation parameters because hand-firing varies, and an inconsistent hand will fail a good formulation.',
    serves: ['Delivered dose', 'Sprayability'],
  },
  {
    id: 'spray-pattern',
    name: 'Spray pattern and dye coverage area',
    answers: 'What shape and how big is the footprint it lays down? A narrow jet goes down the throat; a wide even pattern coats the mucosa.',
    how: 'Add a water-soluble dye to the sol, fire a stated number of actuations at a stated distance onto a collection surface held at a stated orientation, and measure the stained area. The FDA guidance accepts impaction methods, for which a thin-layer chromatography plate is the usual surface, as well as non-impaction methods such as a laser light sheet. Measure the longest axis and the shortest axis across the stain, and the area.',
    records: 'Longest axis, shortest axis, their ratio, the area, the distance, the number of actuations, the orientation, the dye and its concentration - and the image.',
    criteria: 'The guidance asks that acceptance criteria cover "the shape (e.g., ellipsoid of relative uniform density) as well as the size of the pattern (e.g., no axis is greater than x millimeters and the ratio of the longest to the shortest axes should lie in a specified range, for example, 1.00-1.30)".',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'The guidance does not name a collection distance. It requires the opposite: "Data should be provided to demonstrate that the collection distance selected for the spray pattern test will provide the optimal discriminatory capability" - so run at more than one distance and choose the one that separates the rungs best. Note too that adding dye changes the formulation you are testing; keep the dye concentration low and identical across rungs, and say in the methods that it was present.',
    serves: ['Spray pattern', 'Deposition'],
  },
  {
    id: 'plume',
    name: 'Plume geometry',
    answers: 'What shape is the spray in the air, before it lands?',
    how: 'Photograph or film the plume side-on against a dark background with consistent lighting and a scale in frame, firing in a fixed rig. Measure the plume angle and width at stated distances from the orifice.',
    records: 'Plume angle, width at each distance, and the images.',
    criteria: 'The guidance asks that plume geometry be characterised for nasal sprays, notes that it "determines the shape of the entire plume", and says it "is complementary to the spray pattern test". Unlike spray pattern, it is established during product characterisation and "is not necessarily tested routinely thereafter".',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'A phone camera in a dark room with a scale bar is a legitimate screening version of this, and better than not doing it - but label it as a screening observation, not an instrumented plume geometry measurement.',
    serves: ['Spray pattern', 'Deposition'],
  },
  {
    id: 'droplet',
    name: 'Droplet size distribution',
    answers: 'How fine is the spray? Too fine and it goes to the lungs; too coarse and it runs out of the nose.',
    how: 'Laser diffraction on the delivered plume under stated conditions. If no instrument is available, record that and say so - do not substitute an estimate.',
    records: 'D10, D50, D90, the span, and the percentage of droplets below 10 \u00b5m, with the full instrument conditions.',
    criteria: 'The guidance asks for control "in terms of ranges for the D10, D50, D90, span [(D90-D10)/D50], and percentage of droplets less than 10 \u00b5m" when laser diffraction is used, and for three to four cut-off values.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'The fraction below 10 \u00b5m is the safety-relevant number: droplets that small can reach the lung rather than the nose. If you cannot measure droplet size, say plainly in the thesis that it was not measured and why. An unmeasured test honestly declared costs you nothing; an invented number costs you everything.',
    serves: ['Droplet size', 'Deposition', 'Safety'],
  },
  {
    id: 'tail-off',
    name: 'Tail-off and whether the fill weight is justified',
    answers: 'After the labelled number of sprays, what comes out? And is the bottle filled with enough to deliver what it claims?',
    how: 'Keep actuating past the labelled number of sprays, weighing every individual shot, until no more sprays are possible and the container is empty. Plot shot weight against actuation number. Do this for each rung that passed shot weight consistency.',
    records: 'Shot weight for every actuation to exhaustion, the actuation at which weights fall away, the total delivered, and the graph.',
    criteria: 'This is the guidance\u2019s "Profiling of Sprays Near Container Exhaustion (Tail Off Characteristics)": profile each individual spray "after the point at which the labeled number of sprays have been dispensed until no more sprays are possible". It explicitly allows the simpler route here - "SCU testing can be replaced by pump delivery testing for solution formulations" - so weighing is enough, no assay needed. It also states the purpose: these studies "help determine if the target fill and any proposed overfill of the containers are justified". A graphical representation is recommended.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'This is the test that answers low fill weight, and it is nearly always skipped in a student project because it takes a long sitting at a balance. It is also where a viscous formulation misbehaves most: tail-off "can vary as a function of pump design, container geometry, and formulation", and a gellan sol left in the dip tube at the end of a bottle is exactly that kind of formulation effect.',
    serves: ['Delivered dose', 'Fill weight'],
  },
  {
    id: 'number-actuations',
    name: 'Number of actuations per container',
    answers: 'How many full doses does one bottle really give?',
    how: 'Count the actuations that met the shot weight criterion, from the end of priming to the point where tail-off begins. Falls straight out of the tail-off run above.',
    records: 'Actuations meeting criterion per bottle, across bottles.',
    criteria: 'Number of actuations per container and net content are named tests for nasal sprays in the FDA guidance, and are what the tail-off study exists to justify.',
    grade: 'guideline',
    sources: ['fda-nasal-2002', 'pheur-0676'],
    serves: ['Delivered dose', 'Fill weight'],
  },
  {
    id: 'weight-loss',
    name: 'Weight loss from the closed container',
    answers: 'Does water escape through the closure over time, concentrating the gellan left behind?',
    how: 'Weigh filled, capped bottles, store them, and reweigh at intervals.',
    records: 'Weight against time per bottle.',
    criteria: 'Weight loss is a named stability test for nasal sprays in the FDA guidance, where it assesses the sealing characteristics of the container closure system.',
    grade: 'guideline',
    sources: ['fda-nasal-2002'],
    caution: 'Worth running even in a short project. A gellan sol that loses water becomes a more concentrated gellan sol, which moves every result above - so an apparent instability can really be an evaporation problem.',
    serves: ['Stability', 'Sol viscosity'],
  },
];

/**
 * The ion-triggered gelation test, step by step.
 *
 * Written separately from the preparation steps because it is run on every
 * rung and is the experiment the whole in situ approach stands on. Two
 * things vary at once - how much nasal fluid the sol meets, and how long it
 * has had - and both belong in one grid per batch rather than in a set of
 * fields typed out again for every combination.
 */
export const SNF_PROCEDURE: PrepStep[] = [
  {
    id: 'snf-make',
    title: 'Make the simulated nasal fluid, and date it',
    body: 'The recipe in common use is sodium chloride 8.77 mg/mL, potassium chloride 2.98 mg/mL and calcium chloride 0.59 mg/mL in purified water. Make enough for the whole run in one batch. Write the date made on the bottle and in the record, and adjust the pH to the value you state in your methods - Galgatte worked at pH 6.4.',
    why: 'Everything in this test depends on this fluid. Calcium is what cross-links deacetylated gellan, so a fluid made twice, or made weeks apart, is the commonest reason a rung that gelled in March does not gel in May. One batch for the whole run removes the question.',
    grade: 'literature',
    sources: ['galgatte-2014', 'reasoned-gellan'],
    pitfall: 'Add the calcium chloride last and to a large volume, with stirring. Added to a concentrated salt solution it can come out of solution, and you will have made a fluid with less calcium in it than you wrote down.',
    minutes: 30,
  },
  {
    id: 'snf-strengths',
    title: 'Dilute the fluid to the strengths you will test',
    body: 'From the full-strength fluid make 75, 50 and 25 % dilutions with purified water, so that four strengths are ready before any sol is touched. Label each and keep them at the test temperature.',
    why: 'The nose does not deliver one fixed amount of fluid, and the amount changes with how wet the mucosa is. Testing one strength tells you whether it gelled under one condition you chose. Testing a series tells you how much ionic strength it actually needs, which is the number that transfers to a real nose.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'Diluting the fluid lowers the calcium along with everything else. That is the point - but it means the lowest strength may not gel at all, and that is a result, not a failed tube.',
    minutes: 20,
  },
  {
    id: 'snf-warm',
    title: 'Bring everything to 34 °C first',
    body: 'Put the sol and all four fluid strengths in a water bath at 34 °C and leave them until they are at temperature. Run the whole test in the bath, not on the bench.',
    why: 'Thirty-four degrees is the nasal cavity, and Galgatte worked at 34 °C with simulated nasal fluid at pH 6.4. Gelation is temperature-sensitive, so a tube that starts cold is measuring the water bath warming up as much as the chemistry.',
    grade: 'literature',
    sources: ['galgatte-2014'],
    minutes: 20,
  },
  {
    id: 'snf-write',
    title: 'Write the endpoint and the rule down BEFORE the first tube',
    body: 'Fix, in writing, what counts as a gel. The app uses a five-point scale with grade 3 anchored to the published criterion: no flow within 30 seconds with the tube held at 90 degrees. Then write the go/no-go rule - which strength and which time a rung has to reach to go forward - and let the app stamp the date on it.',
    why: 'A rule written after the numbers are in is a story. A rule written before them, and timestamped where it cannot be quietly edited, is a screen. This is the difference between a result and an opinion, and it costs five minutes.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'No published grading scale for gellan gelation was found. Say in the thesis that the scale is your own, give it in full, and report how well two observers agreed on it.',
    minutes: 10,
  },
  {
    id: 'snf-mix',
    title: 'Mix sol and fluid at a fixed ratio, and start the clock',
    body: 'Into each tube put the sol and the fluid strength at the ratio you have fixed - state it in the methods and keep it the same for every tube. Mix once, gently, and start a timer the moment they meet. Do not keep stirring: you are watching a structure form.',
    why: 'The ratio is as much a part of the result as the concentration. Two papers reporting gelation at the same gellan percentage are not comparable unless they used the same ratio, which is why so many are not.',
    grade: 'reasoned',
    sources: ['reasoned-gellan', 'risperidone-gellan'],
    pitfall: 'Continued stirring breaks the gel as it forms and will make a rung look like it never set. Mix once and leave it alone.',
    minutes: 5,
  },
  {
    id: 'snf-grade',
    title: 'Grade at 30 s, 1, 2, 5, 15, 30 and 60 minutes',
    body: 'At each time point tilt the tube to 90 degrees, wait 30 seconds, and grade what you see on the scale. Record the grade for every strength at every time - the app holds the whole thing as one grid per batch, rows for the fluid strengths and a column for each time, so it is one table rather than thirty separate entries. Also write down the first time the tube reached grade 3.',
    why: 'The useful answer is not "did it gel" but "how fast, and at how little fluid". A gel that forms in ten seconds at quarter-strength fluid is a different formulation from one that needs an hour at full strength, and only a time course tells them apart.',
    grade: 'reasoned',
    sources: ['reasoned-gellan', 'galgatte-2014'],
    pitfall: 'Tilting the tube repeatedly disturbs the gel, so each tilt is itself a small experiment. Tilt gently, always the same way, and if a tube has clearly set, stop handling it.',
    minutes: 70,
  },
  {
    id: 'snf-stop',
    title: 'Stop at an hour, and record a no as a result',
    body: 'If a tube has not reached grade 3 by 60 minutes, record it as not gelled and stop. Do not leave it overnight and record a gel in the morning.',
    why: 'Mucociliary clearance has long since carried the dose away by an hour, so a gel that forms later has not helped the patient, whatever it does in a tube. A no at 60 minutes is a clean answer to the question that was asked.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    pitfall: 'An overnight gel recorded as a gel is the single most misleading number this test can produce, because it reads as a pass in a results table.',
    minutes: 5,
  },
  {
    id: 'snf-second',
    title: 'Have a second person grade the same tubes',
    body: 'Before anything is cleared away, ask somebody who has not seen your grades to grade the same tubes on the same scale, and record theirs beside yours.',
    why: 'This is a visual scale, so it earns its place by two people agreeing on it. The agreement between observers is a reportable result and it strengthens the whole chapter; without it a grade is one person’s impression.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    minutes: 20,
  },
  {
    id: 'snf-photo',
    title: 'Photograph every tube, against its own row',
    body: 'Photograph the tilted tubes at the time points that matter, and attach each picture to the row it belongs to rather than to the record as a whole.',
    why: 'A grade given by eye is an assertion until the tube is beside it. The pictures are also the figure this experiment will contribute to the thesis.',
    grade: 'reasoned',
    sources: ['reasoned-gellan'],
    minutes: 15,
  },
];

/** Everything the student runs, in the order the bench runs it. */
export const ALL_TESTS: TestSpec[] = [...OBSERVE, ...SPRAY];
