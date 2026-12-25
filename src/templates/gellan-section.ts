/**
 * The "Gellan testing" section: one record per rung of the ladder.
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
  name: 'Gellan testing',
  icon: '🧫',
  group: 'Preformulation',
  description:
    'The gellan-only ladder, 0.1 to 1.0 % w/v, one record per rung. Everything the polymer alone has to answer before a single design-of-experiments batch is made: how it was prepared, what it looks like, whether it gels when it meets nasal fluid, and whether it will go through a spray pump. Sprayability follows the FDA nasal spray guidance — priming and repriming, shot weight consistency, dye coverage area, plume, droplet size, and tail-off near container exhaustion, which is also what justifies the fill weight.',
  titleField: 'label',
  dateField: 'date',
  showInProgress: true,
  order: 30.03,
  fields: [
    { id: 'label', label: 'Which rung', type: 'text', help: 'e.g. "Gellan 0.3 % w/v, batch G-03". Name it by the concentration — you will make ten and they are easy to confuse.' },
    { id: 'date', label: 'Date made', type: 'date' },
    { id: 'pc', label: 'Gellan concentration', type: 'number', unit: '% w/v', dashboard: true, help: 'The rung. Grams of gellan per 100 mL of FINAL solution.' },

    // ---------------------------------------------------------- preparation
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

    // ---------------------------------------------------------- observation
    { id: 'clarity', label: 'Clarity', type: 'select', options: ['Clear', 'Slight haze', 'Cloudy', 'Opaque'], help: 'Cloudiness at the top of the ladder may be real polymer behaviour, not a mistake' },
    { id: 'colour', label: 'Colour and anything visible', type: 'text' },
    { id: 'ph', label: 'pH', type: 'replicates', help: 'Wait for a stable reading — an electrode responds slowly in a viscous sol' },
    { id: 'phTemp', label: 'Temperature of the pH reading', type: 'number', unit: '°C' },
    { id: 'osmolality', label: 'Osmolality', type: 'replicates', unit: 'mOsm/kg', help: 'The baseline the polymer alone contributes, before any mannitol' },
    { id: 'solViscosity', label: 'Viscosity of the sol', type: 'replicates', unit: 'mPa s', help: 'This is what the pump has to move' },
    { id: 'viscConditions', label: 'Viscometer conditions', type: 'text', help: 'Instrument, spindle or geometry, shear rate and temperature. A viscosity without these is not a measurement, and gellan is shear-thinning.' },

    // ------------------------------------------------------------- gelation
    { id: 'snf', label: 'Simulated nasal fluid recipe and date made', type: 'text', help: 'The common recipe is 8.77 mg/mL NaCl, 2.98 mg/mL KCl, 0.59 mg/mL CaCl₂. Everything below depends on it.' },
    { id: 'snfTemp', label: 'Temperature', type: 'number', unit: '°C', help: '34 °C is the nasal cavity; Galgatte used 34 °C at pH 6.4' },
    { id: 'ratio', label: 'Sol to nasal fluid ratio', type: 'text', help: 'e.g. 1:1. The nose holds very little fluid, so a formulation that only gels at 1:1 is a laboratory artefact.' },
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
    { id: 'criticalCa', label: 'Calcium at gelation onset', type: 'replicates', unit: 'mM', help: 'Titrate calcium chloride in until it gels. This characterises your lot of gum better than any other single number, and it is why two lots can behave differently at the same concentration.' },
    { id: 'gelViscosity', label: 'Viscosity after gelation', type: 'replicates', unit: 'mPa s', help: 'Same instrument, temperature and shear rate as the sol reading, or the pair cannot be compared' },
    { id: 'fold', label: 'Fold increase, sol to gel', type: 'number', help: 'More informative than either viscosity alone, because it is specific to your system' },
    { id: 'gelStrength', label: 'Gel strength', type: 'replicates', unit: 'g', help: 'State the probe, depth and speed. One review reports ~89 g as suitable for nasal use — orientation, not a specification.' },
    { id: 'mucoadhesion', label: 'Mucoadhesive strength', type: 'replicates', unit: 'g', help: 'Detachment force. No standard protocol was found, so describe yours in full and compare only within the ladder.' },
    { id: 'mucoMethod', label: 'How mucoadhesion was measured', type: 'text', help: 'Substrate, contact time, contact force, withdrawal speed' },
    { id: 'drainage', label: 'Retention on a tilted surface', type: 'series', xLabel: 'Time', xUnit: 'min', unit: 'mm travelled', help: 'A screening stand-in for residence time, not a measurement of it' },
    { id: 'syneresis', label: 'Water lost from the gel at 1, 3 and 6 h', type: 'series', xLabel: 'Time', xUnit: 'h', unit: '% weight lost' },

    // --------------------------------------------------------- sprayability
    { id: 'pump', label: 'Pump and bottle', type: 'text', help: 'Make, nominal volume per actuation, and the lot if it has one' },
    { id: 'primeCurve', label: 'Shot weight while priming', type: 'series', xLabel: 'Actuation number', unit: 'mg', help: 'Weigh every shot from the very first. The curve levels off — that is where priming ends.' },
    { id: 'primeCount', label: 'Actuations to prime', type: 'number', help: 'Your own number, from the curve above. The guidance requires you to establish it and sets no value; do not copy one.' },
    { id: 'repriming', label: 'Interval before repriming is needed', type: 'text', help: 'Leave a primed bottle to rest a day, then a week, and weigh the first shot after each' },
    { id: 'shotTarget', label: 'Target shot weight', type: 'number', unit: 'mg' },
    { id: 'shotWeight', label: 'Weight per actuation', type: 'replicates', unit: 'mg', help: 'At least ten, weighed one at a time on a four-decimal balance, after priming' },
    { id: 'shotEnd', label: 'Weight per actuation near the end of the bottle', type: 'replicates', unit: 'mg', help: 'The guidance asks for beginning and end of unit life, not just the start' },
    { id: 'shotRsd', label: 'Relative standard deviation', type: 'number', unit: '%' },
    { id: 'shotVerdict', label: 'Against the FDA criterion', type: 'select', options: ['Individuals within ±15 % and mean within ±10 %', 'Mean passes, an individual fails', 'Fails'], dashboard: true, help: 'The guidance: individual sprays within ±15 % of target, mean within ±10 %' },
    { id: 'force', label: 'How hard it was to press', type: 'select', options: ['1 easy', '2', '3', '4', '5 very hard'] },
    { id: 'blocking', label: 'Blocked during the run', type: 'checkbox' },
    { id: 'patternDye', label: 'Dye used for the spray pattern', type: 'text', help: 'Keep it low and identical across rungs, and say in the methods that it was present — it changes what you are testing' },
    { id: 'patternDistance', label: 'Collection distance', type: 'number', unit: 'cm', help: 'The guidance names no distance; it requires data showing yours gives the best discrimination, so run more than one' },
    { id: 'patternMax', label: 'Longest axis of the stain', type: 'number', unit: 'mm' },
    { id: 'patternMin', label: 'Shortest axis of the stain', type: 'number', unit: 'mm' },
    { id: 'ovality', label: 'Ovality ratio', type: 'number', help: 'Longest divided by shortest. The guidance gives 1.00–1.30 as an example of a specified range.' },
    { id: 'patternArea', label: 'Coverage area of the stain', type: 'number', unit: 'mm²' },
    { id: 'plumeAngle', label: 'Plume angle', type: 'number', unit: '°', help: 'Side-on against a dark background with a scale in frame. A screening observation unless you have a rig.' },
    { id: 'droplet', label: 'Droplet size by laser diffraction', type: 'screening', help: 'D10, D50, D90, span and the fraction below 10 µm. That fraction matters because it can reach the lung. No instrument? Leave it empty and say so — do not estimate it.' },
    { id: 'tailOff', label: 'Shot weight to container exhaustion', type: 'series', xLabel: 'Actuation number', unit: 'mg', help: 'Keep going past the labelled number of sprays until no more are possible. This is what justifies the fill weight.' },
    { id: 'actuations', label: 'Actuations meeting the criterion', type: 'number', help: 'How many full doses one bottle really gives' },
    { id: 'weightLoss', label: 'Weight loss from the capped bottle', type: 'series', xLabel: 'Time', xUnit: 'd', unit: '% lost', help: 'A sol that loses water becomes a more concentrated sol, which moves every result above' },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'Verdict for this rung',
      type: 'select',
      options: ['Carry forward', 'Borderline', 'Rejected'],
      dashboard: true,
      help: 'Rejecting a rung is a result. The rungs that fail define the edges of the design space.',
    },
  ],
};
