import type { Evidence } from '../core/evidence';
import type { PrepStep, TestSpec } from './gellan-testing';

/**
 * Establishing the working concentration of sumatriptan succinate.
 *
 * Written as three things the bench actually does, in order: find out how
 * much dissolves in each medium, work out how much the dose needs, then hold
 * the chosen solution for three days to see whether it stays dissolved.
 */

/** What the labels and monographs say, so the student does not have to trust memory. */
export interface Fact {
  id: string;
  label: string;
  value: string;
  meaning: string;
  grade: Evidence;
  sources: string[];
}

export const FACTS: Fact[] = [
  {
    id: 'mw',
    label: 'Two molecular weights, and the factor between them',
    value: 'Base 295.4 · Succinate 413.5 · factor 1.400',
    meaning:
      'The FDA injection labels state the equivalence twice: 8.4 mg of sumatriptan succinate equivalent to 6 mg of sumatriptan, and 5.6 mg equivalent to 4 mg. Both give 1.400. So a dose written as 20 mg of sumatriptan means weighing 28.0 mg of the succinate. Weigh 20 mg of the salt and you have made a 14.3 mg dose while writing 20 mg in the thesis - a 29 % error that no later statistics will find.',
    grade: 'label',
    sources: ['fda-equivalence', 'fda-succinate-label'],
  },
  {
    id: 'salt-solubility',
    label: 'The salt dissolves easily, but the published figures disagree',
    value: '101 mg/mL at 20 °C · 109 mg/mL in saline · "readily soluble"',
    meaning:
      'A product monograph gives about 54 mg/mL in water at 4 °C and 101 mg/mL at 20 °C, and 62 then 109 mg/mL in 0.9 % saline. Another monograph has been reported at 200 mg/mL at 25 °C. Those two cannot both be right to better than twofold, which is exactly why you measure it yourself rather than cite it. Take the published value as an expectation to check, not a specification to meet.',
    grade: 'label',
    sources: ['pms-monograph', 'fda-succinate-label'],
  },
  {
    id: 'cold',
    label: 'Solubility roughly halves between the bench and the fridge',
    value: '101 mg/mL at 20 °C falls to 54 mg/mL at 4 °C',
    meaning:
      'This is the single most practical number in the section. A solution made at bench temperature and stored cold can drop its drug out, and a nasal spray that throws a crystal can block its own actuator. If the formulation will ever see a fridge, a cold room or a cold car, the working concentration has to be safe at the cold end, not the warm one.',
    grade: 'label',
    sources: ['pms-monograph'],
  },
  {
    id: 'base',
    label: 'The free base is a different compound, practically speaking',
    value: 'Very slightly soluble: 0.1 to 1 mg/mL',
    meaning:
      'Two of the three FDA nasal labels say the base is very slightly soluble in water, which on the USP scale is 1000 to 10000 parts of water - roughly 0.1 to 1 mg/mL, some four hundred times less than the salt. The third label copies the succinate wording onto the base, and they cannot both be right. If your pH ever rises far enough to free the base, this is what you are heading towards.',
    grade: 'label',
    sources: ['fda-nasal-base-solubility', 'usp-gn-530'],
  },
  {
    id: 'own-acid',
    label: 'The drug brings its own acidity',
    value: 'A 1 % solution sits at pH 4.5 to 5.3',
    meaning:
      'Succinic acid has pKa values of 4.21 and 5.67, and the tertiary amine 9.63. So the salt is not pH-neutral: a 1 % solution lands near pH 5. At the concentrations a nasal dose needs - a hundred times that - the drug will overwhelm a weak buffer and sit where it wants to sit. Measure the pH of your working solution before adding buffer, not after.',
    grade: 'label',
    sources: ['suma-physchem'],
  },
  {
    id: 'benchmark',
    label: 'What the marketed spray actually does',
    value: '20 mg base in 100 µL · pH 5.5 · 742 mOsmol',
    meaning:
      'Expressed as base that is 200 mg/mL. Expressed as the succinate it would be 280 mg/mL - at or above everything the salt is reported to dissolve. The marketed product does not use the succinate: it uses sulfuric acid to make a different salt in situ. That single fact reframes this whole section, because it means the marketed dose may simply not be reachable with sumatriptan succinate in 100 µL, and finding that out is a result.',
    grade: 'label',
    sources: ['fda-nasal-label'],
  },
  {
    id: 'osmolality',
    label: 'The nose tolerates what a vein does not',
    value: 'Injection 291 mOsmol · nasal spray 742 mOsmol',
    meaning:
      'The same drug is made isotonic for injection and left at two and a half times isotonic for the nose, and that product is approved. So chasing 290 mOsmol in a nasal gel is a choice, not a requirement, and the mannitol is there for a reason you should be able to state. Measure the osmolality, record it, and justify where you land.',
    grade: 'label',
    sources: ['fda-injection-osmolality', 'fda-nasal-label'],
  },
];

/** The media to measure in, and why each earns its flask. */
export interface Medium {
  id: string;
  name: string;
  recipe: string;
  why: string;
  grade: Evidence;
  sources: string[];
}

export const MEDIA: Medium[] = [
  {
    id: 'water',
    name: 'Purified water',
    recipe: 'Purified water, at the temperature you state.',
    why: 'The reference point, and the only medium with a published figure to check yourself against. If your water result is far from about 100 mg/mL at room temperature, something is wrong with your method and you want to know that before the interesting flasks.',
    grade: 'label',
    sources: ['pms-monograph'],
  },
  {
    id: 'snf',
    name: 'Simulated nasal fluid',
    recipe: 'Sodium chloride 8.77 mg/mL, potassium chloride 2.98 mg/mL, calcium chloride 0.59 mg/mL in purified water, adjusted to pH 6.4.',
    why: 'The medium the formulation will actually meet, and the one the gellan work already uses. Use the same batch of fluid for both so the two chapters are comparable. Saline raised solubility slightly in the monograph figures, so expect this to be no worse than water.',
    grade: 'literature',
    sources: ['galgatte-conc', 'pms-monograph'],
  },
  {
    id: 'pbs64',
    name: 'Phosphate buffer pH 6.4',
    recipe: 'Phosphate buffer, pH 6.4.',
    why: 'The pH the sumatriptan gellan precedent worked at, and the usual receptor medium in the nasal permeation studies, so it is the figure most comparable with published work.',
    grade: 'literature',
    sources: ['galgatte-conc'],
  },
  {
    id: 'pbs55',
    name: 'Phosphate buffer pH 5.5',
    recipe: 'Monobasic potassium phosphate and anhydrous dibasic sodium phosphate, adjusted to pH 5.5.',
    why: 'The marketed nasal spray\u2019s own pH and buffer system. Measuring here tells you what the approved product\u2019s conditions buy you, and whether moving your formulation towards pH 5.5 would help solubility or only lower it.',
    grade: 'label',
    sources: ['fda-nasal-label'],
  },
  {
    id: 'vehicle',
    name: 'The placebo vehicle itself',
    recipe: 'The finished vehicle with no drug: gellan gum, dodecyl maltoside and mannitol, at the concentrations the formulation uses.',
    why: 'The only medium that answers the real question. Mannitol takes up water the drug wanted, the polymer changes the activity of what is left, and the surfactant can raise apparent solubility. This flask is the one people skip and the one the thesis needs, because solubility in water does not transfer to solubility in a gel.',
    grade: 'reasoned',
    sources: ['reasoned-suma'],
  },
];

/** Measuring the solubility, step by step. */
export const SSF: PrepStep[] = [
  {
    id: 'ssf-plan',
    title: 'Decide the basis before you touch the balance, and write it down',
    body: 'Write at the top of the record whether every concentration in this project is expressed as sumatriptan base or as sumatriptan succinate. Then never mix the two. The app keeps both and converts, but the thesis has to say which one its tables mean.',
    why: 'The factor is 1.400, so the two bases differ by 29 %. Mixed silently, that error survives every statistic, every calibration curve and every release profile, and nothing downstream will catch it. Five minutes here is worth more than any analysis later.',
    grade: 'label',
    sources: ['fda-equivalence'],
    pitfall: 'The marketed product and most of the clinical literature quote the dose as BASE. Most laboratory papers weigh the SALT. If you compare your 20 mg with their 20 mg without checking which is which, you are comparing two different doses.',
    minutes: 10,
  },
  {
    id: 'ssf-media',
    title: 'Make every medium first, in one batch each',
    body: 'Prepare all the media before any flask is charged: water, simulated nasal fluid, the buffers, and the placebo vehicle. Measure and record the pH of each as made. Keep them at the test temperature.',
    why: 'Solubility is a property of the medium as much as the drug. Media made on different days drift, and a result you cannot reproduce because the buffer was different is a result you cannot publish. One batch each also means the gellan chapter and this one share the same simulated nasal fluid.',
    grade: 'reasoned',
    sources: ['reasoned-suma', 'ssf-consensus'],
    minutes: 60,
  },
  {
    id: 'ssf-excess',
    title: 'Add solid until some of it will not dissolve, and keep it that way',
    body: 'Charge each flask with clearly more drug than you expect to dissolve - the app will work out the weight from your expected figure and the volume, with an excess on top. Undissolved solid must still be visible at the end of the run.',
    why: 'This is what makes it a solubility measurement. If everything dissolves you have measured the concentration you made, not the concentration the medium will hold, and the number is a lower bound dressed up as a result. An excess of solid is the only proof the solution was saturated.',
    grade: 'literature',
    sources: ['ssf-consensus'],
    pitfall: 'With a salt this soluble the excess is grams, not milligrams. Budget the drug before you start: five flasks at 20 mL each can swallow more sumatriptan than a student project has.',
    minutes: 30,
  },
  {
    id: 'ssf-shake',
    title: 'Shake at a controlled temperature, and state which temperature',
    body: 'Agitate in a shaker or water bath held at the stated temperature. Run both 25 °C and 34 °C if you can - the bench and the nose. Record the speed and the temperature, not just "shaken".',
    why: 'Small temperature variations give significantly different solubility, and for this salt the published figures nearly double between 4 and 20 °C. An uncontrolled room is not a condition, and "room temperature" in a thesis without a number is not a method.',
    grade: 'literature',
    sources: ['ssf-consensus', 'pms-monograph'],
    minutes: 15,
  },
  {
    id: 'ssf-equilibrium',
    title: 'Sample over time, and show it had stopped rising',
    body: 'Do not simply shake for 24 hours and assay once. Take samples along the way - 1, 6, 24 and 48 hours is a reasonable set - and plot them. Equilibrium is reached when two successive points agree, and that plot is a figure for the thesis.',
    why: 'Consensus guidance says to run beyond 24 hours and to demonstrate equilibrium rather than assume it. A single 24 hour point cannot distinguish a saturated solution from one still dissolving, and the two give different answers.',
    grade: 'literature',
    sources: ['ssf-consensus'],
    pitfall: 'One compound in the literature reached maximum solubility at 6 hours and was chemically unstable by 24. If your curve rises then falls, you are watching degradation, not equilibration - assay the solid as well.',
    minutes: 20,
  },
  {
    id: 'ssf-separate',
    title: 'Separate the phases carefully, and discard the first filtrate',
    body: 'Let the flask settle, then filter or centrifuge. Whatever you use, throw away the first few millilitres of filtrate and keep what comes after. Record the filter type and pore size.',
    why: 'This is where the method is most often quietly wrong in both directions. Hard centrifugation can carry fine particles and colloids into the supernatant and overstate solubility. Filters adsorb drug and understate it, and the first filtrate is the most depleted - which is why it is discarded.',
    grade: 'literature',
    sources: ['ssf-consensus'],
    pitfall: 'Filter at the test temperature. A warm saturated solution cooling in a cold syringe will crystallise inside the filter, and you will report the solubility of the syringe.',
    minutes: 20,
  },
  {
    id: 'ssf-filterloss',
    title: 'Measure what the filter took, before trusting any filtered number',
    body: 'Make a solution of known concentration well below saturation, assay it, filter it through the same filter, and assay again. Record the difference as a percentage.',
    why: 'A five to fifteen per cent loss on the filter is common and invisible, and it will apply to every filtered sample in this project - not only here but in every release and content assay. One extra hour now puts a number on it instead of leaving it in all your results.',
    grade: 'literature',
    sources: ['ssf-consensus'],
    minutes: 60,
  },
  {
    id: 'ssf-assay',
    title: 'Dilute into the calibration range and assay against the right blank',
    body: 'A saturated solution is far above the linear range, so dilute stepwise and record every dilution factor. Read against a blank made of the same medium - and for the vehicle flask, against the placebo vehicle itself.',
    why: 'Gellan scatters light and dodecyl maltoside absorbs, so water blanked against water tells you nothing about a gel sample. Using the wrong blank is the commonest way a solubility result in a polymer vehicle comes out too high.',
    grade: 'reasoned',
    sources: ['reasoned-suma'],
    pitfall: 'Dilution errors multiply. A 1000-fold dilution made in one step from a saturated solution is a guess; three ten-fold steps with a calibrated pipette is a measurement.',
    minutes: 90,
  },
  {
    id: 'ssf-solid',
    title: 'Look at the solid that is left',
    body: 'Keep the undissolved solid from each flask. Note whether it still looks like the starting powder or has changed - needles where there were none, a caked mass, a different colour.',
    why: 'A salt can convert to another form or to the free base during a long equilibration, and then you have measured the solubility of something you did not start with. This is a two minute observation that explains an otherwise inexplicable result.',
    grade: 'literature',
    sources: ['ssf-consensus', 'fda-nasal-base-solubility'],
    minutes: 10,
  },
];

/** Choosing and preparing the working concentration. */
export const WORKING: PrepStep[] = [
  {
    id: 'work-need',
    title: 'Work out what the dose needs, from the volume the nose will take',
    body: 'Enter the dose, the basis, and what one actuation delivers. The app returns the concentration the vehicle must carry, in both bases. One nostril takes roughly 100 to 140 microlitres before the dose runs back out, so the volume is fixed by anatomy and not by preference.',
    why: 'This is the arithmetic that decides whether the project is possible. The marketed spray puts 20 mg of base into 100 microlitres, which is 200 mg/mL as base and 280 mg/mL as the succinate - at or above everything the succinate is reported to dissolve. If your measured solubility cannot reach your target, the target has to move.',
    grade: 'label',
    sources: ['fda-nasal-label', 'fda-equivalence'],
    pitfall: 'You cannot fix a solubility shortfall by spraying more into one nostril. The honest options are a smaller dose, a second actuation, both nostrils, or a different salt - and each of those is a sentence in the thesis.',
    minutes: 15,
  },
  {
    id: 'work-margin',
    title: 'Leave headroom, and pick the concentration at the cold end',
    body: 'Choose a working concentration with real room below saturation. The app flags anything above two thirds of the measured solubility as tight, and anything above it as impossible. Check the margin against the solubility at the lowest temperature the product will see, not the bench value.',
    why: 'A formulation at 95 % of saturation is not a formulation. Published figures fall by nearly half between 20 °C and 4 °C, so a solution that is comfortable on the bench can be supersaturated in a fridge, and supersaturated solutions crystallise when they are disturbed - which is what a spray pump does.',
    grade: 'reasoned',
    sources: ['reasoned-suma', 'pms-monograph'],
    minutes: 10,
  },
  {
    id: 'work-make',
    title: 'Make the working solution, and make up to volume cold',
    body: 'Weigh the salt - remembering the 1.400 factor if your dose is expressed as base - dissolve in most of the final volume, then make up to the mark at the final temperature. Record the actual weight, not the intended one.',
    why: 'Per cent w/v and mg/mL both mean per 100 mL and per mL of FINAL solution. Making up warm and cooling changes the volume, and every concentration in the project then carries that error.',
    grade: 'reasoned',
    sources: ['reasoned-suma'],
    minutes: 30,
  },
  {
    id: 'work-ph',
    title: 'Measure the pH before you buffer, not after',
    body: 'Read the pH of the plain drug solution at the working concentration and write it down. Then add buffer if you intend to, and read it again.',
    why: 'A 1 % solution of the salt sits at pH 4.5 to 5.3 on its own. At a nasal working concentration the drug is the strongest acid-base system in the bottle, and a weak buffer will not hold the pH where you put it. Knowing the unbuffered pH tells you how much buffer the formulation actually needs.',
    grade: 'label',
    sources: ['suma-physchem'],
    minutes: 10,
  },
];

/** The 24 and 72 hour hold: what is looked at, and what counts as a failure. */
export const HOLD: TestSpec[] = [
  {
    id: 'hold-clarity',
    name: 'Clarity and precipitate',
    answers: 'Did the drug stay in solution once it was left alone?',
    how: 'Hold the sealed solution at the stated temperature, out of direct light. At 0, 24 and 72 hours inspect by unaided eye in daylight against a control, looking for haze, crystals, a film on the glass and gas bubbles. Photograph every time point against the same background.',
    records: 'Clear or not clear, what was seen, and a photograph at each time point.',
    criteria: 'Any visible precipitate or haze fails, with no tolerance to argue about. A nasal spray that throws a crystal can block its own actuator, which is a dose the patient does not get.',
    grade: 'literature',
    sources: ['compat-hold'],
    caution: 'Inspect against a dark and a light background and swirl gently first. Fine crystals settle, and a flask that looks clear from the side can have a layer on the bottom.',
    serves: ['Working concentration', 'Physical stability'],
  },
  {
    id: 'hold-ph',
    name: 'pH drift',
    answers: 'Is the solution still at the pH it was made at?',
    how: 'Measure the pH at each time point with a calibrated meter, at a stated temperature, and record the temperature with the reading.',
    records: 'pH at 0, 24 and 72 hours, and the temperature each was read at.',
    criteria: 'A move of more than 0.5 units fails. The compatibility literature uses a 10 % change, but pH is a logarithm, so 10 % of 5.5 is 0.55 units - this app says half a unit outright instead of hiding it in a percentage.',
    grade: 'reasoned',
    sources: ['reasoned-suma', 'compat-hold'],
    caution: 'pH readings drift with temperature. Reading a cold sample and a warm one and calling the difference instability is a mistake the record prevents by storing the temperature too.',
    serves: ['Working concentration', 'Buffer capacity'],
  },
  {
    id: 'hold-assay',
    name: 'Assay against time zero',
    answers: 'Is the drug still there, or has something consumed it?',
    how: 'Assay at each time point by the UV method, diluting into the calibration range and reading against the matching blank. Express each result as a percentage of the time-zero value, not as an absolute.',
    records: 'Assay at 0, 24 and 72 hours, and the percentage of time zero.',
    criteria: 'Below 95 % of time zero fails. Three days at room temperature should not cost five per cent of the drug, and if it does, the cause has to be found before any formulation work rests on this concentration.',
    grade: 'reasoned',
    sources: ['reasoned-suma', 'compat-hold'],
    caution: 'Express the result relative to time zero from the SAME solution. Comparing against the theoretical concentration folds your weighing error into the stability result.',
    serves: ['Working concentration', 'Chemical stability'],
  },
  {
    id: 'hold-colour',
    name: 'Colour',
    answers: 'Has the solution started to yellow?',
    how: 'Compare against freshly prepared solution and against the medium alone, in daylight, in clear glass. Keep one flask in amber glass and one in clear as a cheap light-sensitivity check.',
    records: 'Colour at each time point, described plainly, and a photograph.',
    criteria: 'Any new colour is recorded as something to investigate, not as a pass. The powder itself is specified as white to off-white, so yellow is a change, and degradation products are not coloured by accident.',
    grade: 'label',
    sources: ['fda-succinate-label', 'compat-hold'],
    serves: ['Working concentration', 'Light sensitivity'],
  },
  {
    id: 'hold-osmolality',
    name: 'Osmolality at the working concentration',
    answers: 'How far from isotonic does the drug alone put you?',
    how: 'Measure the osmolality of the working solution before any tonicity agent is added, and again after.',
    records: 'Osmolality in mOsmol/kg, before and after mannitol.',
    criteria: 'There is no pass mark. The marketed nasal spray is 742 mOsmol and approved, while the injection is held at 291, so the nose plainly tolerates what a vein does not. The point is to know the number and be able to justify where you landed.',
    grade: 'label',
    sources: ['fda-nasal-label', 'fda-injection-osmolality'],
    caution: 'At a nasal working concentration the drug itself contributes most of the osmolality. Calculating the mannitol needed for isotonicity without measuring the drug solution first will get it wrong.',
    serves: ['Working concentration', 'Tonicity'],
  },
  {
    id: 'hold-cold',
    name: 'The cold challenge',
    answers: 'Does it survive a fridge, and come back?',
    how: 'Hold an aliquot at 2 to 8 °C for 24 hours, inspect it cold, then let it return to room temperature and inspect it again. Record both.',
    records: 'Clear or not at 4 °C, and whether anything that came out went back in on warming.',
    criteria: 'Crystals that appear cold and do not redissolve on warming fail outright. Crystals that redissolve are a warning: the working concentration is too close to saturation for a product that will be stored or shipped.',
    grade: 'reasoned',
    sources: ['reasoned-suma', 'pms-monograph'],
    caution: 'This is the test that catches a concentration chosen on a warm bench. Published solubility falls from about 101 to 54 mg/mL between 20 and 4 °C, so the cold end is the real limit.',
    serves: ['Working concentration', 'Storage'],
  },
];

export const ALL_HOLD = HOLD;
