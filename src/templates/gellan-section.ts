/**
 * The gellan work, in three sections.
 *
 * One record per concentration, not one record for the whole ladder. Each
 * rung is made on its own day, tested on its own, and can fail on its own -
 * and a rung is the unit the design of experiments will later refer back
 * to. It also means the dashboard can sort and compare rungs, which a
 * single record holding ten of everything could not.
 *
 * The fields follow the bench order: make it, look at it, gel it, spray it.
 * Every group matches a test written out in gellan-testing.ts, where the
 * source for it is given.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const refs: FieldDef = {
  id: 'reference',
  label: 'Reference followed',
  type: 'text',
  linkTo: 'library',
  help: 'Which source you worked from for this rung, if you varied from the written method',
};

export const GELLAN_SECTION: SectionSchema = {
  id: 'pre-gellan',
  name: 'Gellan solutions: the ladder',
  icon: '\u1F9EB',
  group: 'Preformulation',
  description:
    'The gellan-only ladder, 0.1 to 1.0 % w/v, one record per rung: how it was made, and what the solution itself is like. Nothing is added to it here. What happens when it meets nasal fluid is in Gelation in simulated nasal fluid; whether it goes through a pump is in Spray performance. Both of those also run on the combination matrices and on the design batches, which is why they are sections of their own rather than more fields on this one.',
  titleField: 'label',
  dateField: 'date',
  showInProgress: true,
  order: 30.03,
  fields: [
    // --------------------------------------------------- making the rung
    { id: 'label', label: 'Which rung', type: 'text', help: 'e.g. "Gellan 0.3 % w/v, batch G-03". Name it by the concentration — you will make ten and they are easy to confuse.' },
    { id: 'date', label: 'Date made', type: 'date' },
    { id: 'pc', label: 'Gellan concentration', type: 'number', unit: '% w/v', dashboard: true, help: 'The rung. Grams of gellan per 100 mL of FINAL solution.' },
    { id: 'batchVolume', label: 'Batch volume made', type: 'number', unit: 'mL', help: '50 mL covers the evaluation battery; 100 mL if you are filling spray bottles too' },
    { id: 'weighed', label: 'Gellan actually weighed', type: 'number', unit: 'g', help: 'What the balance said, to four decimal places — not what you intended to weigh' },
    { id: 'gumLot', label: 'Gellan grade and lot', type: 'text', help: 'Commercial gellan carries trace cations that affect gelation, so the lot belongs with every result' },
    { id: 'water', label: 'Water used', type: 'text', help: 'Purified, double distilled, or other. Deacetylated gellan is ion-sensitive by design, so this matters and must be the same for all ten rungs.' },
    { id: 'hydrationTemp', label: 'Hydration temperature', type: 'number', unit: '°C', help: 'Measured in the liquid, not read off the hot plate dial. Three nasal papers use 90 °C.' },
    { id: 'hydrationMin', label: 'Time held at temperature', type: 'number', unit: 'min', help: 'Published holds run from 20 min to an hour; the agreed endpoint is "until no solids remain"' },
    { id: 'stirring', label: 'Stirring', type: 'text', help: 'e.g. magnetic at 400 rpm, vortex maintained throughout' },
    { id: 'sprinkled', label: 'Sprinkled onto a vortex, not tipped in', type: 'checkbox' },
    { id: 'fisheyes', label: 'Fisheyes or undissolved lumps seen', type: 'checkbox', help: 'If yes, the rung is finished — you no longer know its concentration. Discard and remake.' },
    { id: 'madeUpCold', label: 'Made up to volume cold, in a volumetric flask', type: 'checkbox', help: 'Hot liquid reads a false volume. This is what turns a weight into a concentration.' },
    { id: 'setInBeaker', label: 'Set solid while cooling', type: 'checkbox', help: 'A real result: that rung is not sprayable at all, whatever nasal fluid does to it' },
    { id: 'restHours', label: 'Rested before testing', type: 'number', unit: 'h', help: 'The same for every rung, or the ladder is measuring time as well as concentration' },
    { id: 'prepNotes', label: 'Anything that happened during preparation', type: 'longtext' },

    // ---------------------------------------- the solution, as it stands
    { id: 'clarity', label: 'Clarity', type: 'select', options: ['Clear', 'Slight haze', 'Cloudy', 'Opaque'], help: 'Cloudiness at the top of the ladder may be real polymer behaviour, not a mistake' },
    { id: 'colour', label: 'Colour and anything visible', type: 'text' },
    { id: 'ph', label: 'pH', type: 'replicates', help: 'Wait for a stable reading — an electrode responds slowly in a viscous sol' },
    { id: 'phTemp', label: 'Temperature of the pH reading', type: 'number', unit: '°C' },
    { id: 'osmolality', label: 'Osmolality', type: 'replicates', unit: 'mOsm/kg', help: 'The baseline the polymer alone contributes, before any mannitol' },
    { id: 'solViscosity', label: 'Viscosity of the sol', type: 'replicates', unit: 'mPa s', help: 'This is what the pump has to move' },
    { id: 'viscConditions', label: 'Viscometer conditions', type: 'text', help: 'Instrument, spindle or geometry, shear rate and temperature. A viscosity without these is not a measurement, and gellan is shear-thinning.' },
    {
      id: 'viscosity24',
      label: 'Viscosity at 24 h',
      type: 'replicates',
      unit: 'mPa s',
      help: 'The hydration grid asks for this within 5 % of the viscosity when made. A sol still building structure overnight is not ready to formulate with.',
    },
    {
      id: 'visSurrogate',
      label: 'Flow time, if no viscometer',
      type: 'replicates',
      unit: 's',
      help: 'Seconds for a fixed volume to run out of a fixed pipette, same pipette every time. A comparison, not a viscosity \u2014 say so wherever you report it.',
    },

    // The one gelation number that belongs to the GUM rather than to a
    // nasal-fluid experiment: titrating calcium in until it gels
    // characterises your lot, and is why two lots can behave differently at
    // the same concentration. Everything involving simulated nasal fluid is
    // in the section of that name.
    { id: 'criticalCa', label: 'Calcium at gelation onset', type: 'replicates', unit: 'mM', help: 'Titrate calcium chloride in until it gels. This characterises your lot of gum better than any other single number, and it is why two lots can behave differently at the same concentration.' },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'Verdict for this rung',
      type: 'select',
      options: ['Carry forward', 'Borderline', 'Rejected'],
      dashboard: true,
      help: 'Rejecting a rung is a result. A rung that will not dissolve, or that sets solid in the beaker, defines the top edge of the design space before any nasal fluid is involved.',
    },
  ],
};

/**
 * Gelation in simulated nasal fluid - for ANY sample, not only gellan.
 *
 * This used to be a block of fields inside the gellan section. It had to
 * come out, for a reason about the science rather than about tidiness: the
 * test is run on the gellan ladder, on the combination matrices, and later
 * on the design batches. Buried inside the gellan section it could only ever
 * be recorded for a rung, so a matrix result had nowhere to go and could
 * never be put beside the rung it came from.
 *
 * One record is one sample tested once. Which sample is chosen per record.
 */
export const SNF_SECTION: SectionSchema = {
  id: 'pre-snf',
  name: 'Gelation in simulated nasal fluid',
  icon: '\u1F4A7',
  group: 'Preformulation',
  description:
    'Does it gel when it meets nasal fluid, how fast, how strongly, and does the gel hold? Run it on a rung of the gellan ladder, on a combination matrix, or on a design batch — you choose the sample on each record, so the results sit side by side and can be compared. One record is one sample tested once, and the grid inside covers every time point out to an hour, so nothing is entered twice.',
  titleField: 'sample',
  dateField: 'date',
  showInProgress: true,
  order: 30.034,
  fields: [
    {
      id: 'sample',
      label: 'Which sample is this?',
      type: 'link',
      // Three sections, because this test is not tied to one kind of sample.
      // A rung of the gellan ladder, a combination matrix, or later a design
      // batch - the person says which at the bench. Without this the app
      // would need three near-identical sections, and a matrix result could
      // never be put beside the rung it came from.
      linkTo: ['pre-gellan', 'pre-matrix', 'batches'],
      dashboard: true,
      help: 'Pick the rung, the matrix sample or the batch you are testing. The same test runs on all three, and keeping them in one section is what lets you compare a design batch against the gellan rung it came from.',
    },
    { id: 'date', label: 'Date tested', type: 'date' },

    // ----------------------------------------- the fluid, and the contact
    { id: 'snf', label: 'Simulated nasal fluid recipe and date made', type: 'text', help: 'The common recipe is 8.77 mg/mL NaCl, 2.98 mg/mL KCl, 0.59 mg/mL CaCl₂. Everything below depends on it.' },
    { id: 'snfTemp', label: 'Temperature', type: 'number', unit: '°C', help: '34 °C is the nasal cavity; Galgatte used 34 °C at pH 6.4' },
    {
      id: 'snfCalcium',
      label: 'Calcium in the fluid',
      type: 'number',
      unit: 'mmol/L',
      help: 'About 2.2 mmol/L in the standard recipe. This is the ion that crosslinks the gellan, so it is the one figure that explains a run that gelled when another did not.',
    },
    { id: 'ratio', label: 'Sol to nasal fluid ratio', type: 'text', help: 'e.g. 1:1. The nose holds very little fluid, so a formulation that only gels at 1:1 is a laboratory artefact.' },
    { id: 'snfPh', label: 'Measured pH of the nasal fluid', type: 'number', help: 'The pH you actually read that day, not the recipe value. Gellan is ion-triggered, and a fluid that has sat about drifts.' },
    { id: 'stockAge', label: 'Age of the sol when tested', type: 'number', unit: 'h', help: 'Hours between making the sol and testing it. Gellan keeps hydrating, so a run at 24 h and a run at 48 h are not the same experiment — record it or you cannot explain a difference later.' },
    {
      id: 'assessMethod',
      label: 'How gelation was judged',
      type: 'select',
      options: ['90° tube tilting', 'Complete tube inversion', 'Other — say so in the notes'],
      help: 'Tilting to 90° and turning the tube right over are not the same test: inversion asks more of the gel, so the same sample can score lower. If two runs disagree, this is the first field to look at.',
    },
    { id: 'assessSeconds', label: 'How long the tube was held', type: 'number', unit: 's', help: 'A gel that holds for 10 s and one that holds for 30 s are different findings. Write the time you used.' },
    {
      id: 'initialState',
      label: 'The sol before nasal fluid was added',
      type: 'select',
      options: ['Water-like liquid', 'Slightly viscous liquid', 'Moderately viscous liquid', 'Highly viscous liquid', 'Already gelled'],
      help: 'Judged by eye. It matters because an already-thick sol can read as gelled on inversion without any ion-triggered gelation having happened.',
    },

    // -------------------------------------- what happened, against time
    {
      id: 'grades',
      label: 'Gelation in nasal fluid: strength against time',
      type: 'screening',
      help: 'The whole gelation experiment for this batch in ONE table. Press “Gelation time course, one batch” and it lays out a row for each simulated nasal fluid strength — 25, 50, 75 and 100 % of the standard recipe — and a column for 30 s, 1, 2, 5, 15, 30 and 60 min, plus the time it first reached grade 3. Grade every cell and nothing is entered twice. A tube still not gelled at 60 min is recorded as not gelled: mucociliary clearance has carried the dose away long before then. The app reads this table to work out which strengths and times survive your rule, which is what gives you a design space rather than a pile of grades.',
    },
    {
      id: 'secondObserver',
      label: 'Second observer’s grades, same table',
      type: 'screening',
      help: 'The same tubes graded by somebody who has not seen your scores. A visual scale earns its place by two people agreeing on it.',
    },
    { id: 'gelGrade', label: 'Gelation capacity', type: 'select', options: ['No gelation', '+ gels but slips from the vial', '++ between slipping and firm', '+++ firm, does not slip'], dashboard: true, help: 'This rung as a whole, on the three-step vial scale from the risperidone gellan work. The table above grades it across dilutions; this is the single summary grade.' },
    { id: 'gelEndpoint', label: 'The endpoint you agreed, in writing', type: 'text', help: 'Define it once before the first rung. "When it gels" means different things to different people and to the same person on different days.' },
    { id: 'gelTime', label: 'Time to gel', type: 'replicates', unit: 's', dashboard: true },

    // ----------------------------------------- what the gel is then like
    { id: 'gelViscosity', label: 'Viscosity after gelation', type: 'replicates', unit: 'mPa s', help: 'Same instrument, temperature and shear rate as the sol reading, or the pair cannot be compared' },
    { id: 'fold', label: 'Fold increase, sol to gel', type: 'number', help: 'More informative than either viscosity alone, because it is specific to your system' },
    { id: 'gelStrength', label: 'Gel strength', type: 'replicates', unit: 'g', help: 'State the probe, depth and speed. One review reports ~89 g as suitable for nasal use — orientation, not a specification.' },
    { id: 'mucoadhesion', label: 'Mucoadhesive strength', type: 'replicates', unit: 'g', help: 'Detachment force. No standard protocol was found, so describe yours in full and compare only within the ladder.' },
    { id: 'mucoMethod', label: 'How mucoadhesion was measured', type: 'text', help: 'Substrate, contact time, contact force, withdrawal speed' },
    { id: 'drainage', label: 'Retention on a tilted surface', type: 'series', xLabel: 'Time', xUnit: 'min', unit: 'mm travelled', help: 'A screening stand-in for residence time, not a measurement of it' },
    // The warm wet surface stand-in. A film sprayed onto a slide held at
    // nasal temperature either stops or runs, and how far it runs before it
    // stops is the cheapest retention measurement there is. It is a
    // screening stand-in for residence time and must be reported as one.
    { id: 'holdTime', label: 'Time to stop running', type: 'number', unit: 's', help: 'Sprayed onto a surface held at 34 \u00b0C and wetted with nasal fluid, tilted at the angle you agreed. A screening stand-in, not a residence time.' },
    { id: 'runLength', label: 'How far it ran before it stopped', type: 'number', unit: 'mm', help: 'Measure from where it landed to the leading edge. Use the same tilt angle and the same volume for every sample or this compares technique, not formulation.' },
    { id: 'syneresis', label: 'Water lost from the gel at 1, 3 and 6 h', type: 'series', xLabel: 'Time', xUnit: 'h', unit: '% weight lost' },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'Verdict for this sample',
      type: 'select',
      options: ['Carry forward', 'Borderline', 'Rejected'],
      dashboard: true,
      help: 'On gelation alone. A sample that does not gel on contact has nothing to hold it in the nose, whatever else it does well.',
    },
  ],
};

/**
 * Spray performance - for ANY sample, not only gellan.
 *
 * Same reasoning as the section above. A formulation has to come out of a
 * pump whatever is dissolved in it, and the tests the FDA nasal spray
 * guidance asks for - priming, shot weight consistency, spray pattern,
 * plume, droplet size, tail-off to container exhaustion - are run on the
 * ladder, on the matrices and on the design batches alike.
 */
export const SPRAY_SECTION: SectionSchema = {
  id: 'pre-spray-perf',
  name: 'Spray performance',
  icon: '\u1F4A8',
  group: 'Preformulation',
  description:
    'Everything about getting the formulation out of the bottle, following the FDA nasal spray guidance: actuations to prime and when repriming is needed, weight per actuation at the start and near the end of the bottle, spray pattern and ovality, coverage area, plume angle, droplet size, and shot weight to container exhaustion — which is what justifies the fill weight. Pick the sample on each record: a rung of the ladder, a combination matrix, or a design batch.',
  titleField: 'sample',
  dateField: 'date',
  showInProgress: true,
  order: 30.038,
  fields: [
    {
      id: 'sample',
      label: 'Which sample is this?',
      type: 'link',
      // Three sections, because this test is not tied to one kind of sample.
      // A rung of the gellan ladder, a combination matrix, or later a design
      // batch - the person says which at the bench. Without this the app
      // would need three near-identical sections, and a matrix result could
      // never be put beside the rung it came from.
      linkTo: ['pre-gellan', 'pre-matrix', 'batches'],
      dashboard: true,
      help: 'Pick the rung, the matrix sample or the batch you are testing. The same test runs on all three, and keeping them in one section is what lets you compare a design batch against the gellan rung it came from.',
    },
    { id: 'date', label: 'Date tested', type: 'date' },

    // ------------------------------------------------------------ density
    // Shot WEIGHT is what the balance gives you; shot VOLUME is what the
    // pump is specified in. The only thing joining them is the density of
    // this particular sol, so it is measured here, on the day, and kept
    // with the run it was used for. Without it a shot weight cannot
    // honestly be reported in microlitres at all.
    { id: 'densityRaw', label: 'Weighing a measured volume: cumulative mass', type: 'series', xLabel: 'Cumulative volume', xUnit: 'mL', unit: 'g', help: 'Deliver 1 mL at a time onto the balance and record the running total. This is the raw measurement; everything else is worked out from it.' },
    { id: 'density', label: 'Apparent density', type: 'replicates', unit: 'g/mL', help: 'One value per addition, from the weights above. The app gives you the mean, the spread and the relative standard deviation.' },
    {
      id: 'densityUse',
      label: 'Is this density good enough to use?',
      type: 'select',
      options: ['Adopted as the working density', 'Repeat before using', 'Rejected — not used'],
      dashboard: true,
      help: 'A density with a wide spread cannot turn weights into volumes. If you reject it, say so here and leave the volume fields empty rather than quoting a number you do not trust.',
    },
    { id: 'pipetteCheck', label: 'The pipette was checked against water', type: 'checkbox', help: 'Repeatable is not the same as correct. Without this check, a tight set of weighings only shows the pipette does the same thing every time, not that it delivers 1 mL.' },

    // --------------------------------------------- the pump, and priming
    { id: 'pump', label: 'Pump and bottle', type: 'text', help: 'Make, nominal volume per actuation, and the lot if it has one' },
    { id: 'fillVolume', label: 'Volume put in the bottle', type: 'number', unit: 'mL', help: 'What you filled it with before priming. Everything about tail-off is read against this number, so a run without it cannot be compared with another.' },
    { id: 'firstLiquid', label: 'Actuation that first produced liquid', type: 'number', help: 'The first time anything came out at all — earlier than the priming endpoint, and a separate observation from it.' },
    { id: 'primeCurve', label: 'Shot weight while priming', type: 'series', xLabel: 'Actuation number', unit: 'mg', help: 'Weigh every shot from the very first. The curve levels off — that is where priming ends.' },
    { id: 'primeCount', label: 'Actuations to prime', type: 'number', help: 'Your own number, from the curve above. The guidance requires you to establish it and sets no value; do not copy one.' },
    {
      id: 'primeAppearance',
      label: 'What the spray looked like',
      type: 'select',
      options: ['Fine mist', 'Coarse spray', 'Jet or stream', 'Dribble', 'Nothing'],
      help: 'Judged by eye while priming. A sol that leaves the pump as a stream rather than a mist is already telling you something about the concentration.',
    },
    { id: 'dripping', label: 'Dripped from the nozzle', type: 'checkbox' },
    { id: 'repriming', label: 'Interval before repriming is needed', type: 'text', help: 'Leave a primed bottle to rest a day, then a week, and weigh the first shot after each' },
    {
      id: 'ladder',
      label: 'What the pump did, at each concentration',
      type: 'screening',
      help: 'Sprayed, streamed, dripped or blocked, one row per concentration. This is the upper limit the design is built on.',
    },
    {
      id: 'overnight',
      label: 'Recovered after standing overnight',
      type: 'checkbox',
      help: 'A pump that works on the day and not the next morning fails in a patient\u2019s pocket, and nothing else in this record would catch it.',
    },

    // ----------------------------------- how much comes out, and how evenly
    { id: 'shotTarget', label: 'Target shot weight', type: 'number', unit: 'mg' },
    { id: 'shotBottle', label: 'Bottle weight after each actuation', type: 'series', xLabel: 'Actuation number', unit: 'g', help: 'Weighing the whole bottle between shots is easier and kinder to the balance than catching each spray. Record the running weights here and the weight of each shot is the difference between them — which also means the raw measurement survives, not just the subtraction.' },
    { id: 'workingDensity', label: 'Density used to turn weight into volume', type: 'number', unit: 'g/mL', help: 'Normally the density measured above. Write it down here too, because a volume quoted without the density behind it cannot be checked.' },
    { id: 'shotVolume', label: 'Mean delivered volume', type: 'number', unit: 'µL', help: 'Shot weight divided by density. Leave it empty if the density was rejected: a volume computed from an untrustworthy density is not a measurement.' },
    { id: 'shotWeight', label: 'Weight per actuation', type: 'replicates', unit: 'mg', help: 'At least ten, weighed one at a time on a four-decimal balance, after priming' },
    { id: 'shotEnd', label: 'Weight per actuation near the end of the bottle', type: 'replicates', unit: 'mg', help: 'The guidance asks for beginning and end of unit life, not just the start' },
    { id: 'shotRsd', label: 'Relative standard deviation', type: 'number', unit: '%' },
    { id: 'shotVerdict', label: 'Against the FDA criterion', type: 'select', options: ['Individuals within ±15 % and mean within ±10 %', 'Mean passes, an individual fails', 'Fails'], dashboard: true, help: 'The guidance: individual sprays within ±15 % of target, mean within ±10 %' },
    { id: 'force', label: 'How hard it was to press', type: 'select', options: ['1 easy', '2', '3', '4', '5 very hard'] },
    { id: 'blocking', label: 'Blocked during the run', type: 'checkbox' },

    // ------------------------------------------- where it goes, and as what
    { id: 'patternDye', label: 'Dye used for the spray pattern', type: 'text', help: 'Keep it low and identical across rungs, and say in the methods that it was present — it changes what you are testing' },
    { id: 'patternDistance', label: 'Collection distance', type: 'number', unit: 'cm', help: 'The guidance names no distance; it requires data showing yours gives the best discrimination, so run more than one' },
    { id: 'patternShape', label: 'Shape seen in each replicate', type: 'text', help: 'Before any scanning: what each stain looked like, in order, e.g. "circular, circular, circular". A qualitative record is still a record; say it is qualitative.' },
    { id: 'largeDroplets', label: 'Large droplets landed in the stain', type: 'checkbox', help: 'Visible drops rather than an even deposit. They point to a pump that is not atomising this sol properly.' },
    { id: 'stainVisibility', label: 'How clearly the stain showed', type: 'select', options: ['Dark and clearly visible', 'Faint but readable', 'Too faint to read', 'Not assessed'], help: 'If the stain cannot be seen, no coverage area can be measured from it, however good the spray was.' },
    { id: 'dryingTime', label: 'Time for the stain to dry', type: 'number', unit: 'min', help: 'Needed before scanning, and worth knowing in itself.' },
    { id: 'patternMax', label: 'Longest axis of the stain', type: 'number', unit: 'mm' },
    { id: 'patternMin', label: 'Shortest axis of the stain', type: 'number', unit: 'mm' },
    { id: 'ovality', label: 'Ovality ratio', type: 'number', help: 'Longest divided by shortest. The guidance gives 1.00–1.30 as an example of a specified range.' },
    { id: 'patternArea', label: 'Coverage area of the stain', type: 'number', unit: 'mm²' },
    { id: 'plumeAngle', label: 'Plume angle', type: 'number', unit: '°', help: 'Side-on against a dark background with a scale in frame. A screening observation unless you have a rig.' },
    { id: 'droplet', label: 'Droplet size by laser diffraction', type: 'screening', help: 'D10, D50, D90, span and the fraction below 10 µm. That fraction matters because it can reach the lung. No instrument? Leave it empty and say so — do not estimate it.' },

    // --------------------------------------------- to the end of the bottle
    { id: 'tailOff', label: 'Shot weight to container exhaustion', type: 'series', xLabel: 'Actuation number', unit: 'mg', help: 'Keep going past the labelled number of sprays until no more are possible. This is what justifies the fill weight.' },
    { id: 'startVolume', label: 'Volume in the bottle at the start of this run', type: 'number', unit: 'mL', help: 'The tail-off run often starts from a different volume than priming did. Record it separately or the residual fraction will be wrong.' },
    { id: 'firstIncomplete', label: 'First incomplete spray', type: 'number', help: 'The actuation where the spray first faltered — weaker, uneven, or not a full plume. This, divided by the starting volume, is the honest count of usable doses.' },
    { id: 'firstEmpty', label: 'First actuation with no visible liquid', type: 'number' },
    { id: 'cessation', label: 'Confirmed cessation', type: 'number', help: 'The third actuation in a row with nothing coming out. One empty shot is not the end; three is.' },
    { id: 'totalActuations', label: 'Actuations in the whole run', type: 'number' },
    { id: 'residual', label: 'Formulation left in the bottle', type: 'number', unit: 'mL', help: 'What you cannot get out. On a small nasal fill this is often a fifth of what you put in, and it is the number that decides the fill weight.' },
    { id: 'residualHow', label: 'Was the residual measured or estimated?', type: 'select', options: ['Measured', 'Estimated by eye', 'Not recorded'], help: 'An estimated residual carries an estimated material balance with it. Saying which keeps the two apart when you write this up.' },
    { id: 'actuations', label: 'Actuations meeting the criterion', type: 'number', help: 'How many full doses one bottle really gives' },
    { id: 'weightLoss', label: 'Weight loss from the capped bottle', type: 'series', xLabel: 'Time', xUnit: 'd', unit: '% lost', help: 'A sol that loses water becomes a more concentrated sol, which moves every result above' },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'Verdict for this sample',
      type: 'select',
      options: ['Carry forward', 'Borderline', 'Rejected'],
      dashboard: true,
      help: 'On sprayability alone. A formulation that cannot be sprayed reproducibly is not a nasal product, however good its gel is.',
    },
  ],
};
