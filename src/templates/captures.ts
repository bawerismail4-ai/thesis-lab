// The result boxes that sit under a step.
//
// Each one says what is written down at that point in the procedure, and which
// section it also belongs in. A box whose id matches a field of that section
// lands straight in that field; anything else is written into the record's
// notes, so nothing is lost.
//
// Keep the ids the same as the section's field ids. The section templates are
// in library.ts; "values" is the main measurement in every evaluation section,
// which is the one the dashboard and the analysis read.

import type { StepCapture } from '../calc/steps';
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
const txt = (id: string, label: string, help?: string): FieldDef => ({ id, label, type: 'text', ...(help ? { help } : {}) });
const note = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'longtext',
  ...(help ? { help } : {}),
});
const pick = (id: string, label: string, options: string[], help?: string): FieldDef => ({
  id,
  label,
  type: 'select',
  options,
  ...(help ? { help } : {}),
});
const yesNo = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'checkbox',
  ...(help ? { help } : {}),
});
const pics = (label = 'Photos'): FieldDef => ({ id: 'photos', label, type: 'photos' });
/**
 * Which sample this result is about.
 *
 * Gelation in nasal fluid and spray performance are recorded per sample, and
 * the sample can be a rung of the gellan ladder, a combination matrix or a
 * design batch. A result box that files into one of those sections has to
 * carry the choice, or the record it writes has no title and no meaning.
 */
const grid = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'screening',
  ...(help ? { help } : {}),
});
const series = (id: string, label: string, xLabel: string, xUnit: string, unit: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'series',
  xLabel,
  ...(xUnit ? { xUnit } : {}),
  unit,
  ...(help ? { help } : {}),
});
const curve = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'calibration',
  ...(help ? { help } : {}),
});
const criteria = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'criteria',
  ...(help ? { help } : {}),
});
const risk = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'risk',
  ...(help ? { help } : {}),
});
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

// ---------- the polymer on its own ----------

export const GELLAN_HYDRATION = cap(
  'How this gellan concentration hydrated',
  'pre-gellan',
  [
    num('pc', 'Gellan concentration', '% w/v'),
    txt('gumLot', 'Gellan grade and lot'),
    pick('clarity', 'Clarity', ['Clear', 'Slight haze', 'Cloudy', 'Opaque']),
    txt('colour', 'Colour and anything visible'),
    reps('ph', 'pH'),
    pics('Photo of the solution'),
  ],
  'A clear, slightly straw-coloured solution with no lumps and no fibres',
);

export const GELLAN_FLOW = cap(
  'How it flows before it is triggered',
  'pre-gellan',
  [
    num('pc', 'Gellan concentration', '% w/v'),
    reps('solViscosity', 'Viscosity as poured (25 °C)', 'mPa s'),
    txt('viscConditions', 'Viscometer conditions'),
    note('notes', 'What it felt like to pour'),
  ],
  'Low enough to leave a spray pump: usually well under 300 cP at 25 °C',
);

export const GELLAN_SETS = cap(
  'Does it set when nasal fluid is added?',
  // Gelation in nasal fluid is its own section: the same test runs on a
  // rung, on a combination matrix and on a design batch.
  'pre-snf',
  [
    sample(),
    txt('ratio', 'Formulation : nasal fluid ratio tested'),
    pick('gelGrade', 'Gelation capacity', [
      'No gelation',
      '+ gels but slips from the vial',
      '++ between slipping and firm',
      '+++ firm, does not slip',
    ]),
    num('snfTemp', 'Test temperature', '°C'),
    pick('verdict', 'Verdict for this rung', ['Carry forward', 'Borderline', 'Rejected']),
    pics('Photo of the inverted tube'),
  ],
  'A gel that holds when the tube is turned over, at a ratio the nose can actually supply',
);

// ---------- putting things into the solution ----------

export const INCORPORATION = cap(
  'What happened when it was added',
  'eval-feasibility',
  [
    txt('added', 'What was added'),
    num('loading', 'Drug loading tried', 'mg/mL'),
    txt('order', 'Order it was added in'),
    pick('result', 'What happened', [
      'Clear, stayed clear',
      'Clear, clouded later',
      'Hazy straight away',
      'Gelled in the beaker',
      'Precipitate / crystals',
      'Phase separated',
    ]),
    txt('whenSeen', 'When the change appeared'),
    reps('ph', 'pH after adding'),
    reps('viscosity', 'Viscosity after adding (25 °C)', 'cP'),
    yesNo('stillGels', 'Still gels with nasal fluid'),
    pics('Photo'),
  ],
  'Clear at the bench and still clear the next morning',
);

export const LOADING_TRIAL = cap(
  'How much drug this trial carried',
  'eval-feasibility',
  [
    num('loading', 'Drug loading tried', 'mg/mL'),
    reps('values', 'Drug recovered by assay', '% of what was added'),
    pick('result', 'What happened', [
      'Clear, stayed clear',
      'Clear, clouded later',
      'Hazy straight away',
      'Gelled in the beaker',
      'Precipitate / crystals',
      'Phase separated',
    ]),
    pick('verdict', 'Feasible?', ['Yes', 'Only with a change', 'No']),
    note('decision', 'What was decided, and why'),
  ],
  'Recovery between 98 and 102 % of what went in, with nothing out of solution',
);

// ---------- the usual evaluation readings ----------

export const APPEARANCE = cap('Appearance', 'eval-appearance', [
  txt('colour', 'Colour'),
  pick('clarity', 'Clarity', ['Clear', 'Slightly hazy', 'Hazy', 'Turbid', 'Opaque']),
  pick('homogeneity', 'Homogeneity', ['Homogeneous', 'Slight separation', 'Separated', 'Lumps / aggregates']),
  yesNo('particles', 'Visible particles'),
  pick('verdict', 'Result', ['Pass', 'Borderline', 'Fail']),
  pics(),
]);

export const PH = cap(
  'pH',
  'eval-ph',
  [reps('values', 'pH readings'), num('temperature', 'Test temperature', '°C'), txt('instrument', 'pH meter / calibration')],
  'Nasal formulations are usually kept between pH 4.5 and 6.5',
);

export const GEL_TIME = cap(
  'Gelation time',
  'pre-snf',
  [
    sample(),
    reps('gelTime', 'Time to gel', 's'),
    num('snfTemp', 'Test temperature', '°C'),
    txt('gelEndpoint', 'The endpoint you agreed, in writing'),
  ],
  'Fast enough to hold where it lands: for most nasal gels, under a minute',
);

export const CATION_THRESHOLD = cap(
  'The cation concentration it sets at',
  'eval-sol-gel',
  [
    reps('values', 'Critical cation concentration', 'mM Ca²⁺'),
    txt('ratio', 'Formulation : nasal fluid ratio'),
    pick('cation', 'Cation used', ['Calcium chloride', 'Simulated nasal fluid', 'Sodium chloride', 'Other']),
    num('temperature', 'Test temperature', '°C'),
    reps('strength', 'Gel strength after the trigger', 'Pa'),
  ],
  'It should set below the calcium the nose actually supplies, and not in the bottle',
);

export const VISCOSITY = cap('Viscosity', 'eval-viscosity', [
  pick('state', 'State', ['Sol (25 °C)', 'Gel (34 °C)', 'Other']),
  reps('values', 'Viscosity', 'cP'),
  num('temperature', 'Test temperature', '°C'),
  txt('spindle', 'Spindle / geometry'),
  num('speed', 'Speed', 'rpm'),
]);

export const RHEOLOGY = cap(
  'Rheology run',
  'eval-rheology',
  [
    pick('state', 'Measured', ['Before the trigger (as sprayed)', 'After the trigger (gelled)', 'Both']),
    reps('etaLow', 'Viscosity at the resting shear rate', 'Pa·s'),
    reps('etaHigh', 'Viscosity at the device shear rate', 'Pa·s'),
    num('flowIndex', 'Flow behaviour index n'),
    num('gPrime', 'G′ in the linear region', 'Pa'),
    num('tanDelta', 'tan δ'),
    reps('recovery', 'Structure recovered after shearing', '%'),
    note('notes', 'What the curve looked like'),
  ],
  'Shear-thinning before the trigger (n well under 1) and an elastic gel after it (tan δ under 1)',
);

export const MUCOADHESION = cap(
  'Detachment force',
  'eval-mucoadhesion',
  [
    reps('values', 'Detachment force', 'N'),
    reps('work', 'Work of adhesion', 'mJ'),
    txt('membrane', 'Mucosa / mucin used'),
    num('contact', 'Contact time', 's'),
  ],
  'Report it against the plain polymer solution, not on its own',
);

export const CONTENT = cap(
  'Drug content',
  'eval-content',
  [
    num('theoretical', 'Theoretical (label) content', 'mg/mL'),
    reps('absorbance', 'Absorbance readings'),
    reps('values', 'Drug content', '% of label'),
    pick('assay', 'Assay method', ['UV spectrophotometry', 'HPLC', 'Other']),
    num('dilution', 'Dilution factor'),
  ],
  'Between 95 and 105 % of the label amount, with a relative SD under 2 %',
);

export const SHOT_WEIGHT = cap(
  'What the pump delivered',
  'eval-spray',
  [
    reps('shotWeight', 'Shot weight', 'mg'),
    num('dose', 'Dose per actuation', 'mg'),
    txt('device', 'Device'),
    num('priming', 'Priming actuations'),
  ],
  'Shot weights within ±10 % of each other once the pump is primed',
);

export const DROPLETS = cap(
  'Droplet size',
  'eval-spray',
  [num('dv10', 'Dv10', 'µm'), num('dv50', 'Dv50', 'µm'), num('dv90', 'Dv90', 'µm'), num('span', 'Span'), num('fines', 'Volume fraction below 10 µm', '%')],
  'Dv50 between about 30 and 120 µm, and under 5 % of the volume below 10 µm',
);

export const DEPOSITION = cap(
  'Where it landed in the cast',
  'eval-cast',
  [
    num('flow', 'Inspiratory flow', 'L/min'),
    reps('vestibule', 'Nostril and vestibule', '% of recovered'),
    reps('valve', 'Nasal valve', '% of recovered'),
    reps('lower', 'Lower turbinate', '% of recovered'),
    reps('middle', 'Middle turbinate', '% of recovered'),
    reps('upper', 'Upper turbinate and olfactory region', '% of recovered'),
    reps('nasopharynx', 'Nasopharynx (ran through)', '% of recovered'),
  ],
  'Most of the dose on the turbinates, and as little as possible running through to the throat',
);

export const CILIA = cap('Effect on the tissue', 'pre-irritation', [
  pick('arm', 'Group', [
    'Formulation',
    'Formulation without the enhancer',
    'Placebo',
    'Saline (negative control)',
    'Benzalkonium chloride (positive control)',
  ]),
  txt('tissue', 'Tissue or cells'),
  reps('baseline', 'Baseline beat frequency', 'Hz'),
  note('notes', 'What was seen down the microscope'),
]);

export const STABILITY_POINT = cap('This time point', 'eval-stability', [
  num('timepoint', 'Time point', 'months'),
  txt('appearance', 'Appearance'),
  reps('ph', 'pH'),
  reps('content', 'Drug content', '% of initial'),
  reps('gelTemp', 'Gelation temperature', '°C'),
]);

export const GEL_GRADE = cap(
  'How strong the gel was',
  'eval-sol-gel',
  [
    // The same five-point scale as the screening tables, so one notebook does
    // not carry two different ways of grading the same tube. Grade 3 is the
    // criterion published protocols use: no flow within 30 s at 90 degrees.
    pick('grade', 'Grade by eye (0-4)', [
      '0 flows freely',
      '1 viscous flow, still runs down the glass',
      '2 slow creep, moves within 30 s at 90 degrees',
      '3 no flow within 30 s at 90 degrees - this is a gel',
      '4 stiff gel, holds its own shape',
    ]),
    reps('strength', 'Gel strength after the trigger', 'Pa'),
    txt('ratio', 'Formulation : nasal fluid ratio'),
    pics('Photo of the inverted tube'),
    note('notes', 'What it looked and felt like'),
  ],
  'A gel that holds when the tube is turned over but is not brittle',
);

export const NEXT_DAY = cap(
  'What it looked like after standing',
  'eval-feasibility',
  [
    pick('result', 'What happened', [
      'Clear, stayed clear',
      'Clear, clouded later',
      'Hazy straight away',
      'Gelled in the beaker',
      'Precipitate / crystals',
      'Phase separated',
    ]),
    txt('whenSeen', 'When the change appeared'),
    num('temperature', 'Storage temperature', '\u00b0C'),
    pics('Photo'),
    note('notes', 'What changed'),
  ],
  'No change at all: same clarity, same colour, nothing on the bottom',
);

export const STILL_GELS = cap(
  'Does it still gel once everything is in?',
  'eval-feasibility',
  [
    yesNo('stillGels', 'Still gels with nasal fluid'),
    txt('ratio', 'Formulation : nasal fluid ratio'),
    note('notes', 'How it compared with the plain polymer solution'),
  ],
  'The same gel as the polymer alone, or close to it',
);

export const OSMOLALITY = cap(
  'Osmolality at this loading',
  'eval-feasibility',
  [num('osmolality', 'Osmolality', 'mOsm/kg'), num('loading', 'Drug loading tried', 'mg/mL'), note('notes', 'What was added to adjust it')],
  '280\u2013320 mOsm/kg, reached with mannitol and not with sodium chloride',
);

export const DOSE_CHECK = cap(
  'The loading this dose needs',
  undefined,
  [
    num('dose', 'Dose to deliver', 'mg'),
    num('volume', 'Volume per actuation', '\u00b5L'),
    num('actuations', 'Actuations per dose'),
    num('needed', 'Concentration this needs', 'mg/mL'),
    note('notes', 'How the figure was worked out, salt or base'),
  ],
  'A concentration that is comfortably below the solubility at the formulation pH',
);

// ---------- microbial quality and the preservative ----------
// The walkthrough in bench-micro.ts was written before there was a section to
// record it into, so none of its ten steps had result boxes. These five give
// it the four decisions and the two counts that matter.

export const MICRO_NEEDED = cap(
  'Is a preservative needed, and which one is being tried?',
  'pre-micro',
  [
    txt('candidate', 'Preservative tried'),
    pick('needed', 'Is a preservative needed here?', [
      'Yes — multidose container',
      'No — single dose container',
      'No — the product preserves itself, shown below',
      'Not yet decided',
    ]),
    num('inUseDays', 'In-use period claimed', 'days'),
    note('notes', 'The reasoning, in a sentence or two'),
  ],
  'A written decision with a reason, before any plate is poured',
);

export const MICRO_CHARGE = cap(
  'The charge on the preservative',
  'pre-micro',
  [
    pick('charge', 'Charge on the preservative', ['Cationic', 'Anionic', 'Non-ionic', 'Not known']),
    note('notes', 'Why it was kept or ruled out'),
  ],
  'Cationic preservatives ruled out on principle, and the exclusion recorded',
);

export const MICRO_COMPAT = cap(
  'Does the formulation survive the preservative?',
  'pre-micro',
  [
    num('concentration', 'Concentration', '% w/v'),
    pick('compatible', 'Does the formulation survive it?', [
      'No visible change',
      'Hazy',
      'Precipitate or stringy complex',
      'Gel will not form',
      'Not yet tested',
    ]),
    pick('gelAfter', 'Gelation grade with the preservative present', [
      'No gelation',
      '+ gels but slips from the vial',
      '++ between slipping and firm',
      '+++ firm, does not slip',
    ]),
    reps('phAfter', 'pH with the preservative present'),
    pics('Photograph beside the preservative-free control'),
  ],
  'No haze, no complex, and a gel as firm as the control',
);

export const MICRO_INOCULUM = cap(
  'What actually went into the product',
  'pre-micro',
  [
    yesNo('recoveryValidated', 'Recovery method validated first'),
    txt('neutraliser', 'How the preservative was neutralised'),
  ],
  'A counted inoculum, and a recovery method shown to work on THIS product',
);

export const MICRO_LIMITS = cap(
  'Microbial limits on the product as made',
  'pre-micro',
  [
    txt('neutraliser', 'How the preservative was neutralised'),
    note('notes', 'The counts, and anything that grew that should not have'),
  ],
  'Within 10^2 CFU/mL total aerobes and 10^1 yeasts and moulds, with both specified organisms absent',
);

// ---------------------------------------------------------------------------
// The ten procedures that had steps to follow but nowhere to write.
//
// A procedure without result boxes is a thing you READ; its section is a thing
// you fill in AFTERWARDS. In between sits paper, or memory, and that gap is
// where a number gets transcribed wrongly - the one kind of error no test in
// this app can catch. These close it for the 123 steps that had none.
//
// Every id below is a real field of the named section, checked against the
// section templates, so a reading lands in its own field rather than in notes.
// ---------------------------------------------------------------------------

// ---------- making the simulated nasal fluid ----------

export const SNF_MADE = cap(
  'The batch of nasal fluid you just made',
  'pre-snf',
  [
    txt('snf', 'Recipe and the date it was made', 'The common recipe is 8.77 mg/mL NaCl, 2.98 mg/mL KCl, 0.59 mg/mL CaCl₂'),
    num('snfTemp', 'Temperature it will be used at', '°C', '34 °C is the nasal cavity'),
  ],
  'Everything downstream depends on this fluid. A gelation result is only as good as the calcium in it.',
);

// ---------- identity and purity of the material as received ----------

export const IDENTITY_CONTAINER = cap(
  'The container, before it was opened',
  'pre-materials',
  [txt('lot', 'Lot number and expiry'), txt('appearance', 'What the powder looks like'), txt('odour', 'Odour')],
);

export const IDENTITY_LOD = cap(
  'Loss on drying',
  'pre-materials',
  [reps('moisture', 'Loss on drying', '% w/w')],
);

export const IDENTITY_SPECTRA = cap(
  'What the instruments said',
  'pre-materials',
  [
    num('dscOnset', 'DSC onset', '°C'),
    num('dscPeak', 'DSC peak', '°C'),
    pick('ftirMatch', 'Infrared against the reference', ['Matches', 'Matches with minor differences', 'Does not match', 'No reference available']),
    pick('xrdForm', 'Solid form', ['Crystalline, sharp peaks', 'Partly crystalline', 'Amorphous, broad halo', 'Not run']),
  ],
);

export const IDENTITY_VERDICT = cap(
  'Does this material pass?',
  'pre-materials',
  [
    reps('ph1pc', 'pH of a 1 % solution'),
    pick('verdict', 'Accept this lot?', ['Fit to use', 'Use with a note', 'Reject this lot']),
  ],
);

// ---------- the pH profile: solubility, stability, and the window ----------

export const PHSOL_BUFFERS = cap(
  'The buffer series',
  'pre-ph',
  [
    txt('label', 'Which profile is this?'),
    note('buffers', 'The buffers, with their pH values'),
    num('ionicStrength', 'Ionic strength held constant at', 'M', 'Solubility changes with ionic strength as well as pH, so hold it constant or the curve means nothing'),
    num('temperature', 'Temperature', '°C'),
  ],
);

export const PHSOL_CURVE = cap(
  'Solubility against pH',
  'pre-ph',
  [series('solubilityCurve', 'Solubility', 'pH', '', 'mg/mL')],
);

export const PHSOL_WINDOW = cap(
  'The window you read off it',
  'pre-ph',
  [
    num('phMax', 'pH of maximum solubility'),
    num('phStable', 'pH of maximum stability'),
    num('chosen', 'The pH you chose'),
    note('reason', 'Why that pH', 'Where solubility and stability disagree, say which you chose and what it cost'),
    pick('gelAtChosen', 'Does gellan still gel at that pH?', ['Yes', 'Weaker', 'No', 'Not tested']),
  ],
);

export const PHSOL_SOLID = cap(
  'The solid left behind',
  'pre-ph',
  [pick('verdict', 'What the two curves decided', ['pH fixed, both curves satisfied', 'pH fixed, a compromise', 'No pH satisfies both', 'Needs more points'])],
);

// ---------- the eight-week binary stress study ----------

export const COMPAT_SET = cap(
  'This pair, and how it is stored',
  'pre-compatibility',
  [
    txt('pair', 'The pair', 'e.g. sumatriptan + gellan'),
    txt('ratio', 'Ratio'),
    pick('condition', 'Condition', ['40 °C / 75 % RH, closed', '40 °C / 75 % RH, open', '25 °C / 60 % RH, closed', 'Dry heat, closed', 'Control, drug alone', 'Control, excipient alone']),
    txt('container', 'Container'),
  ],
);

export const COMPAT_PULL = cap(
  'This pull, against time zero',
  'pre-compatibility',
  [
    grid('pulls', 'Every pull, in one table'),
    txt('appearance', 'Appearance now'),
    reps('assay', 'Assay', '% of initial'),
    num('impurities', 'Total impurities', '%'),
  ],
);

export const COMPAT_SPECTRA = cap(
  'The spectra and thermograms, compared properly',
  'pre-compatibility',
  [
    note('ftirChange', 'What changed in the infrared', 'Compare the mixture against the physical sum of the two, not against the drug alone'),
    note('dscChange', 'What changed in the thermogram', 'A shifted or lost melting endotherm is the signal; a broadened one may only be dilution'),
  ],
);

export const COMPAT_VERDICT = cap(
  'The verdict for this pair',
  'pre-compatibility',
  [pick('verdict', 'Compatible?', ['Compatible', 'A change DSC flagged but HPLC did not confirm', 'Incompatible'])],
);

// ---------- the ultraviolet assay, and its validation ----------

export const UV_SETUP = cap(
  'The instrument and the stock',
  'uv',
  [
    txt('name', 'Which calibration is this?'),
    txt('instrument', 'Instrument, cell and slit'),
    note('stock', 'Stock solution: weight, correction, volume', 'Correct the weight for salt form and for loss on drying, or every concentration below is wrong'),
  ],
);

export const UV_CURVE = cap(
  'The calibration curve',
  'uv',
  [curve('curve', 'Concentration against absorbance')],
  'Report the range, the slope, the intercept and r². An r² alone does not show linearity — look at the residuals.',
);

export const UV_VALID = cap(
  'What the validation showed',
  'uv',
  [
    pick('status', 'Where this calibration stands', ['Planned', 'Scanned', 'Curve built', 'Accepted', 'Rejected']),
    note('notes', 'Accuracy, precision, specificity, LOD and LOQ', 'Recovery from the real placebo, repeatability and intermediate precision, and whether the enhancer interferes'),
  ],
);

// ---------- the stability-indicating assay ----------

export const HPLC_SUITABILITY = cap(
  'System suitability, before anything else',
  'eval-content',
  [
    pick('assay', 'Method', ['UV spectrophotometry', 'HPLC', 'Other']),
    num('wavelength', 'Detection wavelength', 'nm'),
  ],
);

export const HPLC_FORCED = cap(
  'The forced degradation arms',
  'eval-content',
  [
    yesNo('stabilityIndicating', 'Degradants separate from the parent peak, with resolution and peak purity shown'),
    num('massBalance', 'Mass balance', '%', 'Assay plus impurities. A long way from 100 % means something is not being seen.'),
  ],
  'Acid, base, oxidation, heat and light. Without these the method is not stability-indicating, whatever else it does.',
);

export const HPLC_LIMITS = cap(
  'Related substances, and the limits set',
  'eval-content',
  [
    num('largestImpurity', 'Largest single impurity', '% area'),
    num('totalImpurities', 'Total impurities', '% area'),
    note('specifiedImpurities', 'Which impurities, and the limit set for each'),
  ],
);

// ---------- in vitro release ----------

export const RELEASE_SETUP = cap(
  'The cell, the medium and the dose',
  'eval-release',
  [
    txt('batchLabel', 'Which batch is this?'),
    pick('apparatus', 'Apparatus', ['Franz diffusion cell', 'Dialysis bag', 'USP apparatus', 'Other']),
    txt('medium', 'Receptor medium'),
    num('volume', 'Receptor volume', 'mL'),
    txt('membrane', 'Membrane and its cut-off'),
    num('temperature', 'Temperature', '°C'),
    num('speed', 'Stirring speed', 'rpm'),
    num('dose', 'Dose applied', 'mg'),
  ],
  'Check sink conditions on paper first. A release curve run outside sink conditions measures the medium, not the formulation.',
);

export const RELEASE_PROFILE = cap(
  'The release profile',
  'eval-release',
  [series('profile', 'Cumulative release', 'Time', 'h', '% released')],
  'Correct for what each sample removed before plotting, or the later points are all too low.',
);

export const RELEASE_STATUS = cap(
  'Where this run stands',
  'eval-release',
  [pick('status', 'Status', ['Planned', 'In progress', 'Done'])],
);

// ---------- ex vivo permeation ----------

export const PERM_TISSUE = cap(
  'The tissue, and the approval behind it',
  'eval-permeation',
  [
    txt('batchLabel', 'Which batch is this?'),
    txt('tissue', 'Tissue, source and how it was transported'),
    txt('ethics', 'Approval reference'),
    num('area', 'Diffusion area', 'cm²'),
    txt('receptor', 'Receptor medium'),
    num('temperature', 'Temperature', '°C'),
  ],
);

export const PERM_INTEGRITY = cap(
  'Thickness and integrity, before any result is used',
  'eval-permeation',
  [
    reps('thickness', 'Thickness of each piece', 'mm'),
    pick('integrity', 'Integrity before dosing', ['Confirmed', 'Failed, piece discarded', 'Not checked']),
  ],
  'Ex vivo nasal work varies most because the tissue varies. A permeability from a piece whose integrity was never shown is not a measurement.',
);

export const PERM_RESULT = cap(
  'The profile, and what comes out of it',
  'eval-permeation',
  [
    series('profile', 'Cumulative amount permeated', 'Time', 'h', 'µg/cm²'),
    num('flux', 'Steady-state flux', 'µg/cm²/h'),
    num('kp', 'Permeability coefficient', 'cm/h'),
    num('lag', 'Lag time', 'h'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
);

// ---------- the in vivo study ----------

export const INVIVO_DESIGN = cap(
  'The study, and the approval behind it',
  'eval-invivo',
  [
    txt('batchLabel', 'Which batch is this?'),
    txt('ethics', 'Ethics approval reference and date'),
    txt('species', 'Species and strain'),
    num('animals', 'Number of animals'),
    pick('route', 'Route', ['Intranasal', 'Intravenous', 'Other']),
    num('doseAmount', 'Dose', 'mg/kg'),
    num('volume', 'Volume per nostril', 'µL', 'A rodent nostril holds very little. A volume it cannot hold runs down the throat and is swallowed, not absorbed.'),
  ],
);

export const INVIVO_SAMPLES = cap(
  'The concentrations measured',
  'eval-invivo',
  [
    series('plasma', 'Plasma concentration', 'Time', 'h', 'ng/mL'),
    series('brain', 'Brain concentration', 'Time', 'h', 'ng/g'),
    reps('mucosa', 'Nasal mucosa', 'µg/g'),
  ],
);

export const INVIVO_PK = cap(
  'The pharmacokinetics, and the nose-to-brain indices',
  'eval-invivo',
  [
    num('cmax', 'Cmax', 'ng/mL'),
    num('tmax', 'Tmax', 'h'),
    num('auc', 'AUC', 'ng·h/mL'),
    num('halfLife', 'Half-life', 'h'),
    num('bioavailability', 'Absolute bioavailability', '%'),
    num('dte', 'Drug targeting efficiency', '%'),
    num('dtp', 'Nose-to-brain direct transport', '%'),
  ],
  'The indices need the intravenous arm. Without it they cannot be calculated at all, only guessed.',
);

export const INVIVO_WELFARE = cap(
  'Welfare, recorded in full',
  'eval-invivo',
  [
    note('welfare', 'Observations, and anything that happened'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
);

// ---------- Quality by Design ----------

export const QBD_PROFILE = cap(
  'The quality target product profile',
  'qbd',
  [
    txt('name', 'What is this record?'),
    pick('element', 'Which element', ['QTPP', 'Critical quality attributes', 'Material attributes', 'Process parameters', 'Risk assessment', 'Control strategy']),
    note('aim', 'The target product profile, attribute by attribute'),
  ],
);

export const QBD_CQA = cap(
  'The critical quality attributes, and why each is critical',
  'qbd',
  [criteria('criteria', 'Attribute, target, and the reason it is critical')],
  'An attribute is critical because it affects safety or performance. Write the reason now; afterwards it reads as a justification.',
);

export const QBD_RISK = cap(
  'The risk assessment',
  'qbd',
  [
    risk('fmea', 'Failure mode, effect, severity, occurrence, detection'),
    note('risk', 'What the cause-and-effect diagram showed'),
  ],
);

export const QBD_SPACE = cap(
  'The design space and the control strategy',
  'qbd',
  [
    note('control', 'The control strategy'),
    note('justification', 'How the design space was justified'),
  ],
  'Re-score the risks after the experiments. A risk assessment that never changed is one nobody used.',
);
