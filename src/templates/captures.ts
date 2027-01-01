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
    reps('ph', 'pH through the titration', undefined, 'Start and end. A titration that moves the pH is testing two things at once'),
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
    num('contactArea', 'Contact area of the probe', 'cm\u00b2', 'Without it this force cannot be compared with anybody else\u2019s'),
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
  // Gelation temperature was removed from this notebook on purpose: this
  // formulation gels on calcium, not on warming, so the figure meant nothing.
  // What the stability acceptance does ask for is that it still gels, and how
  // strongly, and that the pump still delivers its shot.
  reps('gelStrength', 'Gel strength, after storage'),
  reps('shotWeight', 'Shot weight, after storage', 'mg'),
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
  // This named no section at all, so the four numbers that decide the whole
  // loading were written on the step and nowhere else. They belong in the
  // section built to hold them.
  'pre-drug',
  [
    num('dose', 'Dose to deliver', 'mg'),
    num('perActuation', 'Volume one actuation delivers', 'mL'),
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
    num('snfCalcium', 'Calcium in the fluid', 'mmol/L', 'About 2.2 from the standard recipe. This is the ion that crosslinks the gellan'),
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
    num('dscEnthalpy', 'DSC: enthalpy of fusion', 'J/g', 'The compatibility study later compares a 1:1 mixture against half this figure'),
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
    num('dscEnthalpy', 'Enthalpy of fusion in the mixture', 'J/g', 'Against half the pure-drug figure for a 1:1 mixture, not against the whole of it'),
    num('bandShift', 'Largest band shift', 'cm\u207b\u00b9', 'Mixture minus pure drug. About 10 is the usual limit'),
  ],
);

export const COMPAT_VERDICT = cap(
  'The verdict for this pair, and the table it goes in',
  'pre-compatibility',
  [
    pick('verdict', 'Compatible?', ['Compatible', 'A change DSC flagged but HPLC did not confirm', 'Incompatible']),
    // One table and two overlay figures is the whole compatibility section of
    // the thesis, so the table belongs on the step that writes it up.
    grid('pulls', 'What each pull showed'),
  ],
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
  [
    series('profile', 'Cumulative release', 'Time', 'h', '% released'),
    num('massBalance', 'Mass balance', '%', 'Released, plus donor residue, plus what the membrane held, against the dose applied. 95-105 % is the acceptance'),
  ],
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
    num('enhancement', 'Enhancement ratio', undefined, 'Flux with the enhancer divided by flux without it. The comparison this chapter rests on'),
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
    num('lloq', 'Lower limit of quantification', 'ng/mL', 'Every reading below this is reported as below the limit, not as a number'),
  ],
);

export const INVIVO_PK = cap(
  'The pharmacokinetics, and the nose-to-brain indices',
  'eval-invivo',
  [
    num('cmax', 'Cmax', 'ng/mL'),
    num('tmax', 'Tmax', 'h'),
    num('auc', 'AUC', 'ng·h/mL'),
    num('aucExtrap', 'Of that AUC, the part extrapolated', '%', 'Above about 20 % the sampling did not run long enough to support the figure'),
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

// ---------------------------------------------------------------------------
// The second sweep: the steps that still had nowhere to write.
//
// The first sweep closed ten procedures. An audit of all thirty-three then
// found 102 result boxes against 323 steps, and the gaps were not evenly
// spread: the stability study had one box for twelve steps, the nasal cast
// one for eleven. Those are not small procedures. A stability study is a year
// of someone's life, and "propose a shelf life" had nowhere to put the
// answer.
//
// Same rule as above: every id below is a real field of the named section,
// with the same unit and the same choices, so a reading lands in its own
// field. The tests in tests/captures.test.ts enforce all three.
// ---------------------------------------------------------------------------

const plan = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'schedule',
  ...(help ? { help } : {}),
});

/** The storage conditions, spelled exactly as the Stability section spells them. */
const CONDITIONS = ['4 ± 2 °C', '25 ± 2 °C / 60 ± 5 % RH', '30 ± 2 °C / 65 ± 5 % RH', '40 ± 2 °C / 75 ± 5 % RH', 'Other'];
const ORIENTATIONS = ['Upright', 'Inverted', 'Horizontal'];

// ---------- the stability study ----------

export const STAB_ASSAY_READY = cap(
  'Is the assay fit to measure stability?',
  'eval-content',
  [
    yesNo('stabilityIndicating', 'The method was shown to separate degradants'),
    num('massBalance', 'Mass balance', '%'),
  ],
  'Until this is true the study cannot start. An assay that cannot see a degradant will report a stable product right up to the day it fails.',
);

export const STAB_INVENTORY = cap(
  'The inventory, before anything is made',
  'eval-stability',
  [
    txt('batchLabel', 'Which batch is this?'),
    pick('condition', 'Storage condition', CONDITIONS),
    pick('orientation', 'Storage orientation', ORIENTATIONS),
    plan('plan', 'Every pull, planned now', 'Count the spares in. Running out of vials at nine months ends the study, and no amount of care afterwards gets the time back.'),
  ],
  'A written inventory with the total number of vials, spares included',
);

export const STAB_FILLED = cap(
  'The batches as filled',
  'eval-stability',
  [
    txt('batchLabel', 'Which batch is this?'),
    pick('orientation', 'Storage orientation', ORIENTATIONS),
    pics('Photograph of the filled container'),
  ],
  'Three independent batches in the container you actually intend to sell in',
);

export const STAB_ZERO = cap(
  'The time-zero panel, in full',
  'eval-stability',
  [
    num('timepoint', 'Time point', 'months'),
    txt('appearance', 'Appearance'),
    reps('ph', 'pH'),
    reps('content', 'Drug content', '% of initial'),
    reps('viscosity', 'Viscosity', 'cP'),
  ],
  'Everything later is read against this. A thin time-zero panel makes every later result unreadable.',
);

export const STAB_PLACED = cap(
  'Placed, and the log started',
  'eval-stability',
  [
    pick('condition', 'Storage condition', CONDITIONS),
    note('notes', 'Where they are, and what the chamber log shows'),
  ],
  'A written map of where the samples are, and a chamber log running from today',
);

export const STAB_GELLING = cap(
  'Does it still gel after storage?',
  'eval-stability',
  [
    yesNo('stillGels', 'Still gels with nasal fluid'),
    reps('gelTimeAfter', 'Time to gel, after storage', 's'),
  ],
  'A product can assay at 99 % and no longer gel. The assay will not tell you; this will.',
);

export const STAB_DEVICE = cap(
  'The device, after standing',
  'eval-spray',
  [
    reps('shotWeight', 'Shot weight', 'mg'),
    note('clogging', 'First shot after standing'),
  ],
  'The first actuation after a month on a shelf is the one the patient gets',
);

export const STAB_PHOTO = cap(
  'Photostability: exposed against the dark control',
  'eval-stability',
  [
    txt('appearance', 'Appearance'),
    reps('content', 'Drug content', '% of initial'),
    pics('Exposed and dark control, side by side'),
  ],
  'Both arms tested, and a conclusion about the packaging. The dark control is what makes the exposed arm mean anything.',
);

export const STAB_IN_USE = cap(
  'The in-use study',
  'eval-stability',
  [
    num('timepoint', 'Time point', 'months'),
    reps('content', 'Drug content', '% of initial'),
    reps('preservativeOverTime', 'Preservative content', '% of label'),
  ],
  'A stated discard-after-opening period, with the numbers behind it',
);

export const STAB_TREND = cap(
  'The trend, plotted',
  'eval-stability',
  [series('contentOverTime', 'Drug content over time', 'Time', 'months', '% of initial')],
  'Judge the worst batch, not the average of three. A shelf life is a promise about the worst one.',
);

export const STAB_SHELF = cap(
  'The shelf life you are proposing',
  'eval-stability',
  [note('notes', 'Proposed shelf life, storage statement, in-use period, and the limitation you accept')],
  'Say what the data does NOT cover. A shelf life longer than the study is an extrapolation, and it should be named as one.',
);

// ---------- deposition in the nasal cast ----------
//
// A cast result is only comparable with another cast result if the cast, the
// geometry and the flow are all written down. They were not: one box held the
// regional percentages and everything that made them mean something lived in
// the step text, where it could not be recorded at all.

export const CAST_SETUP = cap(
  'The cast itself',
  'eval-cast',
  [
    txt('cast', 'Cast: which one, what material, how it was made'),
    pics('Photograph of the cast, assembled and apart'),
  ],
  'Casts differ. A percentage from an unnamed cast cannot be compared with anyone else’s, including your own next month.',
);

export const CAST_GEOMETRY = cap(
  'How the device was held',
  'eval-cast',
  [
    num('insertionDepth', 'Insertion depth into the nostril', 'mm'),
    num('deviceAngle', 'Angle of the device from vertical', '°'),
    txt('geometry', 'Anything else about how it was held: angle from the septum, head position'),
  ],
  'Write the angles down now. Deposition changes more with the angle of the nozzle than with most things you are formulating.',
);

export const CAST_FLOW = cap(
  'The inspiratory flow',
  'eval-cast',
  [num('flow', 'Inspiratory flow', 'L/min')],
  'Say whether it is a sniff or quiet breathing, and keep it the same across every arm',
);

export const CAST_COATING = cap(
  'How the surface was prepared',
  'eval-cast',
  [note('notes', 'Coating or wetting of the cast surface, and how it was made the same every time')],
  'A dry cast and a coated one give different answers. Whichever you choose, do it identically every run.',
);

export const CAST_ACTUATE = cap(
  'The actuation',
  'eval-cast',
  [
    num('actuations', 'Actuations delivered'),
    txt('batchLabel', 'Which sample is this?'),
  ],
);

export const CAST_PHOTO = cap(
  'The pattern, before anything is moved',
  'eval-cast',
  [pics('Deposition pattern, in place')],
  'Once it is apart this picture cannot be taken again',
);

export const CAST_WASH = cap(
  'What came off each section',
  'eval-cast',
  [
    num('recovery', 'Extraction recovery demonstrated', '%'),
    note('notes', 'How each section was washed, and the volume used'),
  ],
  'Show the recovery on a spiked section first. Drug left on the wall is drug counted as lost.',
);

export const CAST_BALANCE = cap(
  'The mass balance',
  'eval-cast',
  [
    num('balance', 'Mass balance', '% of dose delivered'),
    reps('runout', 'Ran out of the nostril', '% of dose'),
  ],
  'Within about 85 to 115 % of what was delivered. Outside that, the regional percentages are shares of a number you did not measure.',
);

export const CAST_ARMS = cap(
  'This arm, against the others',
  'eval-cast',
  [
    txt('batchLabel', 'Which sample is this?'),
    note('notes', 'How it compared with the placebo and with water'),
  ],
  'Water and placebo say how much of the pattern is the device and how much is the formulation',
);

export const CAST_ANALYSE = cap(
  'The replicates, and what they decided',
  'eval-cast',
  [
    num('upperLower', 'Upper-to-lower ratio'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
  'Report the spread, not only the mean. Cast work is variable, and a single run is an anecdote.',
);

const docs = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'files',
  ...(help ? { help } : {}),
});

// ---------- spray performance ----------

export const SPRAY_DEVICE = cap(
  'The device, written down completely',
  'eval-spray',
  [
    txt('device', 'Device: supplier, pump, actuator, metering volume, closure'),
    note('notes', 'Everything you would need to buy exactly this one again'),
  ],
  'Spray performance belongs to the device at least as much as to the formulation. An unnamed pump makes the result unrepeatable.',
);

export const SPRAY_PROTOCOL = cap(
  'The priming and actuation protocol',
  'eval-spray',
  [
    num('priming', 'Priming actuations'),
    note('notes', 'Stroke speed, hold at the end, and the rest between shots'),
  ],
  'Fix it once and never vary it. Most of the scatter in shot weight is the hand, not the pump.',
);

export const SPRAY_PATTERN = cap(
  'The spray pattern',
  'eval-spray',
  [
    reps('ovality', 'Ovality ratio (Dmax/Dmin)'),
    num('distance', 'Measurement distance', 'cm'),
    pics('The pattern, with the scale in frame'),
  ],
  'Report the distance with the pattern. The same spray measured at 3 cm and at 6 cm gives two different answers.',
);

export const SPRAY_PLUME = cap(
  'The plume, from the side',
  'eval-spray',
  [num('plume', 'Plume angle', '°'), pics('Plume from the side, against a scale')],
);

export const SPRAY_ARMS = cap(
  'This arm, against water and the placebo',
  'eval-spray',
  [
    txt('batchLabel', 'Which sample is this?'),
    note('notes', 'How it compared with water and with the placebo'),
  ],
  'Water tells you what the device does. The difference from water is what your formulation does.',
);

export const SPRAY_TEMPERATURE = cap(
  'At the temperature extremes',
  'eval-spray',
  [
    num('temperature', 'Test temperature', '°C'),
    reps('shotWeight', 'Shot weight', 'mg'),
  ],
  'A gelling formulation is temperature-sensitive by design. A cold bag on a winter morning is a real use case.',
);

export const SPRAY_CLOG = cap(
  'Does it clog?',
  'eval-spray',
  [
    note('clogging', 'First shot after standing'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
  'Leave it standing, then fire it. The first shot after a week is the one that decides whether this is usable.',
);

// ---------- mucosal safety ----------

export const CILIA_TISSUE = cap(
  'The tissue, and the approval behind it',
  'pre-irritation',
  [
    txt('tissue', 'Tissue or cells'),
    txt('ethics', 'Ethics approval reference'),
  ],
  'Cilia must be beating before you start. Tissue that arrives still is not a negative result, it is no result.',
);

export const CILIA_ARMS = cap(
  'The arms, run in parallel',
  'pre-irritation',
  [
    pick('arm', 'Group', ['Formulation', 'Formulation without the enhancer', 'Placebo', 'Saline (negative control)', 'Benzalkonium chloride (positive control)']),
    txt('positive', 'Positive control'),
    txt('negative', 'Negative control'),
  ],
  'Same animal, same session. Tissue varies so much between animals that arms run on different days cannot be compared.',
);

export const CILIA_DURING = cap(
  'Beat frequency during the exposure',
  'pre-irritation',
  [series('duringExposure', 'Beat frequency during exposure', 'Time', 'min', '% of baseline')],
  'Measure throughout. A formulation that stops the cilia and lets them restart looks identical to a harmless one if you only look at the end.',
);

export const CILIA_RECOVERY = cap(
  'Does it recover after washing?',
  'pre-irritation',
  [
    series('afterWashing', 'Beat frequency after washing', 'Time', 'min', '% of baseline'),
    reps('recovered', 'Recovered within an hour', '% of baseline'),
  ],
  'Reversible slowing and permanent damage are different findings. Only the wash tells them apart.',
);

export const CILIA_HISTOLOGY = cap(
  'Tissue fixed for histology',
  'pre-irritation',
  [
    txt('integrity', 'Tissue integrity marker'),
    docs('histology', 'Histology slides and images'),
  ],
);

export const CILIA_SCORES = cap(
  'The histology, scored',
  'pre-irritation',
  [
    reps('histologyScore', 'Histology score, 0 normal to 3 severe'),
    note('histologyNotes', 'What the sections showed'),
  ],
  'Score against a written scale, and have someone who does not know the arms score them too',
);

export const CILIA_VIABILITY = cap(
  'Cell viability',
  'pre-irritation',
  [reps('viability', 'Cell viability', '% of untreated')],
);

export const CILIA_REPEATED = cap(
  'Repeated exposure',
  'pre-irritation',
  [
    note('repeated', 'Repeated exposure'),
    pick('stage', 'Which stage is this?', ['Screening a component or a rung', 'The formulation itself', 'Repeated exposure']),
  ],
  'A migraine patient doses again and again. A single exposure is not the use case.',
);

export const CILIA_VERDICT = cap(
  'The verdict, with every control visible',
  'pre-irritation',
  [
    grid('scores', 'Scores, sample against controls'),
    pick('verdict', 'What you decided', ['Non-irritant', 'Slight', 'Moderate', 'Severe — reformulate']),
  ],
  'Show the positive control working. Without it, "non-irritant" only means the test did not detect anything.',
);

// ---------- the in vivo study, step by step ----------

export const INVIVO_ETHICS = cap(
  'The approval, before anything else',
  'eval-invivo',
  [
    txt('ethics', 'Ethics approval reference'),
    txt('species', 'Species and strain'),
    num('animals', 'Animals in the group'),
  ],
  'No animal is touched before this exists. Record the reference here so every later result carries it.',
);

export const INVIVO_BIOANALYSIS = cap(
  'The bioanalytical method, validated first',
  'eval-invivo',
  [
    txt('assay', 'Bioanalytical method'),
    note('notes', 'Linearity, lower limit of quantification, recovery from plasma, and stability of the samples'),
  ],
  'Validate in plasma before the study, not after. Samples cannot be taken again.',
);

export const INVIVO_RANDOMISE = cap(
  'Acclimatisation and allocation',
  'eval-invivo',
  [
    num('animals', 'Animals in the group'),
    note('notes', 'How long they settled, and how animals were allocated to groups'),
  ],
  'Randomise, and write down how. "Picked from the cage" is a bias with a name.',
);

export const INVIVO_IN = cap(
  'The intranasal dose, as given',
  'eval-invivo',
  [
    pick('route', 'Route', ['Intranasal', 'Intravenous', 'Other']),
    num('doseAmount', 'Dose', 'mg/kg'),
    num('volume', 'Volume per nostril', 'µL'),
  ],
  'Same posture, same depth, same volume in every animal, or the variability you measure is your hand',
);

export const INVIVO_IV = cap(
  'The intravenous arm',
  'eval-invivo',
  [
    pick('route', 'Route', ['Intranasal', 'Intravenous', 'Other']),
    num('doseAmount', 'Dose', 'mg/kg'),
  ],
  'Run it in parallel, not later. Without this arm there is no bioavailability and no nose-to-brain index at all.',
);

export const INVIVO_BLOOD = cap(
  'The blood sampling',
  'eval-invivo',
  [
    series('plasma', 'Plasma concentration', 'Time', 'h', 'ng/mL'),
    note('notes', 'The real sampling times, where they differed from the plan'),
  ],
  'Record the time the sample was actually taken, not the time it was meant to be taken',
);

export const INVIVO_BRAIN = cap(
  'The brain samples',
  'eval-invivo',
  [series('brain', 'Brain concentration', 'Time', 'h', 'ng/g')],
  'Perfuse first, or you are measuring the blood inside the brain as well as the brain',
);

export const INVIVO_MUCOSA = cap(
  'The nasal mucosa',
  'eval-invivo',
  [reps('mucosa', 'Drug retained in nasal mucosa', 'µg/g')],
  'What stayed at the site of application completes the mass balance',
);

export const INVIVO_INDICES = cap(
  'The nose-to-brain indices',
  'eval-invivo',
  [
    num('dte', 'Drug targeting efficiency (DTE)', '%'),
    num('dtp', 'Direct transport percentage (DTP)', '%'),
    num('bioavailability', 'Absolute bioavailability', '%'),
  ],
  'Write the formula you used beside the number. There is more than one definition in the literature.',
);

export const INVIVO_STATS = cap(
  'The comparison, as the protocol said',
  'eval-invivo',
  [
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
    note('notes', 'The test used, the p value, and the effect size with its interval'),
  ],
  'The test named in the protocol, not the one that gave the better answer',
);

// ---------- Quality by Design, step by step ----------

export const QBD_ATTRIBUTES = cap(
  'Every attribute you could measure',
  'qbd',
  [
    pick('element', 'Element', ['QTPP', 'Critical quality attributes', 'Material attributes', 'Process parameters', 'Risk assessment', 'Control strategy']),
    note('notes', 'The long list, before anything is ruled out'),
  ],
  'List them all first. An attribute never written down cannot be ruled critical later.',
);

export const QBD_FISHBONE = cap(
  'The cause-and-effect diagram',
  'qbd',
  [
    note('risk', 'What the diagram showed: materials, method, machine, measurement, people, environment'),
    docs('files', 'The diagram itself'),
  ],
);

export const QBD_FACTORS = cap(
  'The factors, their levels, and what is held fixed',
  'qbd',
  [
    pick('element', 'Element', ['QTPP', 'Critical quality attributes', 'Material attributes', 'Process parameters', 'Risk assessment', 'Control strategy']),
    note('justification', 'Why these factors, these levels, and why the rest are fixed'),
  ],
  'What you hold fixed is a finding too, and it limits every conclusion the design can reach',
);

export const QBD_CRITERIA = cap(
  'The acceptance criteria, set before any batch',
  'qbd',
  [criteria('criteria', 'Quality targets, with the limit for each')],
  'Set them now. Criteria written after the results are a description of what happened, not a specification.',
);

export const QBD_RESCORE = cap(
  'The risks, scored again after the experiments',
  'qbd',
  [
    risk('fmea', 'Risk assessment, re-scored'),
    note('notes', 'What moved, and what the experiments showed that changed it'),
  ],
  'A risk assessment that never changed is one nobody used',
);

export const QBD_ALIVE = cap(
  'Keeping it alive',
  'qbd',
  [
    note('control', 'What is reviewed, how often, and what would reopen the design space'),
  ],
);

// ---------- rheology ----------

export const RHEO_INSTRUMENT = cap(
  'The instrument, checked first',
  'eval-rheology',
  [
    txt('geometry', 'Geometry and gap'),
    note('notes', 'The calibration standard used, and what it read against its certificate'),
  ],
  'A rheometer that has not been checked against a standard oil produces numbers, not measurements',
);

export const RHEO_LOADING = cap(
  'How the sample was loaded',
  'eval-rheology',
  [
    num('temperature', 'Test temperature', '°C'),
    note('notes', 'Trimming, and how long it rested before the run'),
  ],
  'A gel remembers being squeezed. Without a rest, the first points measure the loading.',
);

export const RHEO_MODEL = cap(
  'The model that fits',
  'eval-rheology',
  [
    pick('model', 'Best-fitting model', ['Newtonian', 'Power law', 'Bingham', 'Herschel-Bulkley', 'Casson']),
    num('flowIndex', 'Flow behaviour index n'),
    num('consistency', 'Consistency index K', 'Pa·sⁿ'),
    num('yieldStress', 'Yield stress', 'Pa'),
  ],
  'Say which model, and how well it fits. A yield stress quoted without the model it came from means nothing.',
);

export const RHEO_TRIGGERED = cap(
  'At 34 °C, and after the nasal fluid',
  'eval-rheology',
  [
    pick('state', 'Measured', ['Before the trigger (as sprayed)', 'After the trigger (gelled)', 'Both']),
    num('temperature', 'Test temperature', '°C'),
    series('flow', 'Flow curve: stress against shear rate', 'Shear rate', '1/s', 'Pa'),
  ],
  'The whole point is the difference between the two states. One curve on its own shows nothing.',
);

export const RHEO_SWEEPS = cap(
  'The amplitude and frequency sweeps',
  'eval-rheology',
  [
    num('gPrime', 'G′ in the linear region', 'Pa'),
    num('tanDelta', 'tan δ'),
  ],
  'Find the linear region first. A frequency sweep run outside it describes a broken gel.',
);

export const RHEO_RECOVERY = cap(
  'Recovery after shearing',
  'eval-rheology',
  [reps('recovery', 'Structure recovered after shearing', '%')],
  'This is what happens after the spray fires: the gel has to rebuild where it lands',
);

export const RHEO_LOOP = cap(
  'The hysteresis loop',
  'eval-rheology',
  [num('loop', 'Hysteresis loop area', 'Pa/s')],
);

export const RHEO_ENHANCER = cap(
  'What the enhancer did',
  'eval-rheology',
  [
    reps('etaLow', 'Viscosity at the resting shear rate', 'Pa·s'),
    reps('etaHigh', 'Viscosity at the device shear rate', 'Pa·s'),
    note('notes', 'With the enhancer and without it, everything else the same'),
  ],
  'A surfactant can thin the gel enough to change the spray. Measure it, do not assume it.',
);

// ---------- mucoadhesion ----------

export const MUCO_TISSUE = cap(
  'The tissue and its paperwork',
  'eval-mucoadhesion',
  [
    txt('membrane', 'Mucosa / mucin used'),
    note('notes', 'Source, approval reference, and how it was transported'),
  ],
);

export const MUCO_PIECES = cap(
  'How the pieces were prepared',
  'eval-mucoadhesion',
  [note('notes', 'Size, thickness, and how they were kept wet until use')],
  'All the same way, every time. Mucoadhesion scatters more from the tissue than from the formulation.',
);

export const MUCO_MOUNT = cap(
  'How it was mounted',
  'eval-mucoadhesion',
  [
    pick('technique', 'Technique', ['Modified physical balance', 'Texture analyser', 'Mucin particle method', 'Falling liquid film', 'Other']),
    note('notes', 'How the tissue was fixed, and under what tension'),
  ],
);

export const MUCO_CONDITIONS = cap(
  'Temperature, and keeping it wet',
  'eval-mucoadhesion',
  [note('notes', 'Temperature of the run, and how the tissue was stopped from drying')],
  'A drying mucosa gives a rising detachment force that has nothing to do with your polymer',
);

export const MUCO_CONTACT = cap(
  'The contact',
  'eval-mucoadhesion',
  [num('contact', 'Contact time', 's')],
  'Contact time and the force applied have to be identical across every sample',
);

export const MUCO_FORCE = cap(
  'The detachment force',
  'eval-mucoadhesion',
  [reps('values', 'Detachment force', 'N')],
);

export const MUCO_REPLICATES = cap(
  'The replicates, across animals',
  'eval-mucoadhesion',
  [note('notes', 'How many animals, and how many pieces from each')],
  'Pieces from one animal are not independent. Replicate across animals or the statistics overstate what you know.',
);

export const MUCO_CONTROLS = cap(
  'The controls',
  'eval-mucoadhesion',
  [note('notes', 'The plain polymer solution, and what it gave under the same conditions')],
  'Report against the plain polymer, not on its own. The number alone has no scale.',
);

export const MUCO_MUCIN = cap(
  'If the mucin method was used instead',
  'eval-mucoadhesion',
  [
    pick('technique', 'Technique', ['Modified physical balance', 'Texture analyser', 'Mucin particle method', 'Falling liquid film', 'Other']),
    txt('membrane', 'Mucosa / mucin used'),
  ],
  'Say so plainly. Mucin particle results and tissue results are not interchangeable.',
);

export const MUCO_RECORD = cap(
  'Filed against the formulation',
  'eval-mucoadhesion',
  [
    txt('batchLabel', 'Which sample is this?'),
    reps('work', 'Work of adhesion', 'mJ'),
  ],
);

// ---------- in vitro release ----------

export const RELEASE_SINK = cap(
  'Sink conditions, worked out on paper',
  'eval-release',
  [
    num('volume', 'Medium volume', 'mL'),
    num('dose', 'Dose applied', 'mg'),
    note('notes', 'Solubility in this medium, and the sink factor you got'),
  ],
  'At least three times the saturation volume. Outside sink conditions the curve measures the medium.',
);

export const RELEASE_MEMBRANE = cap(
  'The membranes',
  'eval-release',
  [
    txt('membrane', 'Membrane'),
    note('notes', 'Cut-off, soaking and rinsing before use'),
  ],
);

export const RELEASE_EQUILIBRATE = cap(
  'Equilibration',
  'eval-release',
  [
    num('temperature', 'Test temperature', '°C'),
    num('speed', 'Stirring speed', 'rpm'),
  ],
);

export const RELEASE_DOSE = cap(
  'The dose, applied and gelled',
  'eval-release',
  [
    num('dose', 'Dose applied', 'mg'),
    note('notes', 'How it was applied, and how long it was left to gel before sampling started'),
  ],
  'Let it gel as it would in the nose. A sol sampled immediately releases like a solution, which is not the product.',
);

export const RELEASE_SAMPLING = cap(
  'The sampling',
  'eval-release',
  [note('notes', 'The real sampling times, the volume taken, and the volume replaced')],
  'Record what you actually took. The correction later depends on it.',
);

export const RELEASE_ASSAY = cap(
  'What the samples were read against',
  'eval-release',
  [note('notes', 'Which calibration curve, and the day it was made')],
  'A curve made that day. A month-old curve carries a month of drift into every point.',
);

export const RELEASE_CONTROLS = cap(
  'The controls',
  'eval-release',
  [
    txt('medium', 'Release medium'),
    note('notes', 'Drug alone through the membrane, and a blank gel: what each gave'),
  ],
  'Drug alone tells you whether the membrane is the barrier. If it is, you are measuring the membrane.',
);

export const RELEASE_KINETICS = cap(
  'The kinetic fits',
  'eval-release',
  [note('notes', 'Zero order, first order, Higuchi and Korsmeyer–Peppas: r² for each, and n')],
  'Fit the first 60 % for Korsmeyer–Peppas, and say what n means for this geometry',
);

// ---------- ex vivo permeation ----------

export const PERM_APPROVAL = cap(
  'The approval, and where the tissue comes from',
  'eval-permeation',
  [
    txt('ethics', 'Ethics approval reference'),
    txt('tissue', 'Tissue / membrane'),
  ],
);

export const PERM_DISSECT = cap(
  'The dissection',
  'eval-permeation',
  [note('notes', 'Which layer was kept, how it was separated, and how long after collection')],
  'Keep the same layer every time. Mucosa with submucosa left on is a thicker barrier and a lower flux.',
);

export const PERM_THICKNESS = cap(
  'Thickness of every piece',
  'eval-permeation',
  [reps('thickness', 'Thickness of each piece', 'mm')],
  'Measure every piece, not a representative one. Flux depends on it directly.',
);

export const PERM_EQUILIBRATE = cap(
  'Equilibration',
  'eval-permeation',
  [
    num('temperature', 'Test temperature', '°C'),
    txt('receptor', 'Receptor medium'),
  ],
);

export const PERM_ARMS = cap(
  'The arms, dosed in parallel',
  'eval-permeation',
  [
    txt('batchLabel', 'Which sample is this?'),
    num('dose', 'Dose applied to each cell', 'mg'),
    note('notes', 'The arms run, and which animal each piece came from'),
  ],
  'Run the arms on pieces from the same animal, side by side. Between animals the barrier differs more than your formulations do.',
);

export const PERM_SAMPLING = cap(
  'The sampling',
  'eval-permeation',
  [
    num('area', 'Diffusion area', 'cm²'),
    note('notes', 'The real sampling times, and the volume replaced'),
  ],
);

export const PERM_AFTER = cap(
  'Integrity again, after the run',
  'eval-permeation',
  [
    pick('integrity', 'Barrier integrity before dosing', ['Confirmed', 'Failed, piece discarded', 'Not checked']),
    note('notes', 'What integrity showed after the run, and whether the piece was kept'),
  ],
  'A barrier that failed during the run makes its own result meaningless, and you only find out by checking afterwards',
);

export const PERM_BALANCE = cap(
  'Where all the drug ended up',
  'eval-permeation',
  [
    num('massBalance', 'Mass balance', '%', 'Permeated, plus donor residue, plus tissue, plus the surface rinse, against the dose. 85-115 % is the acceptance'),
    note('notes', 'Receptor, donor, in the tissue and on the membrane: the totals'),
  ],
  'Drug held in the tissue is a finding for a nasal product, not a loss. Count it.',
);

export const PERM_HISTOLOGY = cap(
  'The tissue afterwards',
  'eval-permeation',
  [
    note('notes', 'What the sections showed, against an untreated piece'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
  'Permeation and damage look the same in the receptor. Histology tells them apart.',
);

// ---------- routine batch checks ----------

export const PHYS_SAMPLING = cap(
  'Where the content samples came from',
  'eval-content',
  [
    txt('batchLabel', 'Which sample is this?'),
    note('notes', 'Top, middle and bottom: where each sample was drawn from'),
  ],
  'Three from the top is one sample measured three times. A gel can be uniform at the top and not at the bottom.',
);

export const PHYS_EXTRACTION = cap(
  'Getting the drug out of the gel',
  'eval-content',
  [
    num('dilution', 'Dilution factor'),
    note('notes', 'How the gel was broken, the solvent, and the recovery you demonstrated'),
  ],
  'Show the extraction recovers the drug from a spiked gel first. Low content and poor extraction look identical.',
);

export const PHYS_RELEASE = cap(
  'Release the batch, or reject it',
  'eval-appearance',
  [
    pick('verdict', 'Result', ['Pass', 'Borderline', 'Fail']),
    note('notes', 'The decision, in writing, and who made it'),
  ],
  'In writing, before the batch is used for anything else',
);

// ---------- ion-triggered gelation ----------

export const SOLGEL_ENDPOINT = cap(
  'The end point, agreed in advance',
  'eval-sol-gel',
  [
    pick('technique', 'Technique', ['Rheometer (crossover G′/G″)', 'Tube inversion', 'Visual', 'Other']),
    note('notes', 'What you will call "gelled", written down before you see a single tube'),
  ],
  'Decide first. An end point chosen while looking at the tubes is chosen to fit them.',
);

export const SOLGEL_SNF = cap(
  'Against whole nasal fluid, not just calcium',
  'eval-sol-gel',
  [
    pick('cation', 'Cation used', ['Calcium chloride', 'Simulated nasal fluid', 'Sodium chloride', 'Other']),
    txt('ratio', 'Formulation : nasal fluid ratio'),
  ],
  'Sodium competes with calcium. Pure calcium chloride flatters the formulation.',
);

export const SOLGEL_LVER = cap(
  'The linear viscoelastic region',
  'eval-rheology',
  [
    num('gPrime', 'G′ in the linear region', 'Pa'),
    note('notes', 'The amplitude sweep, and the strain chosen from it'),
  ],
  'Find it before anything else. Every modulus measured outside it is a number about a broken gel.',
);

export const SOLGEL_TITRATION = cap(
  'The rheological titration',
  'eval-sol-gel',
  [
    series('sweep', 'G′ against cation concentration', 'Cation', 'mM Ca²⁺', 'Pa'),
    num('crossover', 'G′/G″ crossover', 'mM Ca²⁺'),
  ],
  'The crossover is the measurement. Tube inversion is the check on it, not the other way round.',
);

export const SOLGEL_FREQUENCY = cap(
  'Frequency sweeps, each side of the transition',
  'eval-rheology',
  [
    pick('state', 'Measured', ['Before the trigger (as sprayed)', 'After the trigger (gelled)', 'Both']),
    num('tanDelta', 'tan δ'),
  ],
  'A true gel keeps G′ above G″ across the frequencies. A thick liquid does not.',
);

export const SOLGEL_MARGIN = cap(
  'The margin against what the nose supplies',
  'eval-sol-gel',
  [
    num('crossover', 'G′/G″ crossover', 'mM Ca²⁺'),
    note('notes', 'Calcium the nose supplies, calcium this needs, and whether the gap is enough'),
  ],
  'It must set below the calcium the nose actually provides, and not in the bottle. Both halves matter.',
);

export const SOLGEL_CONDITIONS = cap(
  'Every condition, beside every number',
  'eval-sol-gel',
  [
    num('temperature', 'Test temperature', '°C'),
    pick('status', 'Status', ['Planned', 'In progress', 'Done']),
  ],
);

// ---------- gelation time and gelling capacity ----------

export const GELCAP_SCALE = cap(
  'The grading scale, pinned up',
  'pre-snf',
  [
    txt('gelEndpoint', 'The endpoint you agreed, in writing'),
    note('notes', 'The scale, written out, where everyone grading can see it'),
  ],
  'Two people grading from memory produce two scales. Write it down and pin it up.',
);

export const GELCAP_WARM = cap(
  'Everything at 34 °C',
  'pre-snf',
  [
    num('snfTemp', 'Temperature', '°C'),
    txt('snf', 'Simulated nasal fluid recipe and date made'),
  ],
  'Cold glassware slows the gelation you are trying to measure',
);

export const GELCAP_CLOCK = cap(
  'The fluid in, and the clock started',
  'pre-snf',
  [
    txt('ratio', 'Sol to nasal fluid ratio'),
    reps('gelTime', 'Time to gel', 's'),
  ],
  'Start the clock as the fluid goes in, not when you pick the tube up',
);

export const GELCAP_HOUR = cap(
  'What it did over the next hour',
  'pre-snf',
  [
    series('syneresis', 'Water lost from the gel at 1, 3 and 6 h', 'Time', 'h', '% weight lost'),
    reps('gelViscosity', 'Viscosity after gelation', 'mPa s'),
  ],
  'A gel that forms and then weeps is not the same product an hour later, and the nose keeps it for about twenty minutes',
);

export const GELCAP_MORE_FLUID = cap(
  'When more fluid keeps arriving',
  'pre-snf',
  [
    series('drainage', 'Retention on a tilted surface', 'Time', 'min', 'mm travelled'),
    num('holdTime', 'Time to stop running', 's'),
    num('runLength', 'How far it ran before it stopped', 'mm'),
  ],
  'The nose is not a test tube: fluid keeps coming and keeps draining. A gel that dissolves in the second aliquot will not stay put.',
);

export const GELCAP_CONTROLS = cap(
  'The controls that separate the mechanisms',
  'pre-snf',
  [
    pick('gelGrade', 'Gelation capacity', ['No gelation', '+ gels but slips from the vial', '++ between slipping and firm', '+++ firm, does not slip']),
    note('notes', 'Water instead of nasal fluid, and sodium without calcium: what each gave'),
  ],
  'Water tells you what is dilution. Sodium without calcium tells you what is ionic strength. The rest is your gelation.',
);

const valid = (): FieldDef => ({
  id: 'validation',
  label: 'Method validation (ICH Q2)',
  type: 'validation',
});

// ---------- identity of the material ----------

export const ID_LOOK = cap(
  'What the powder actually looks like',
  'pre-materials',
  [txt('appearance', 'Appearance'), txt('odour', 'Odour'), pics('Photographs')],
  'Describe it yourself rather than copying the certificate. The certificate describes the lot that left the factory.',
);

export const ID_MELT = cap(
  'The melting point',
  'pre-materials',
  [
    num('meltFrom', 'First liquid seen', '°C'),
    num('meltTo', 'Last solid gone', '°C'),
    note('notes', 'The heating rate and the method used'),
  ],
  'A range, not a point, and the heating rate beside it: the same solid melts higher when heated faster',
);

export const ID_FTIR = cap(
  'The infrared spectrum',
  'pre-materials',
  [
    docs('ftir', 'FTIR trace'),
    note('ftirBands', 'FTIR: the bands you identified'),
    pick('ftirMatch', 'FTIR: does it match the reference spectrum?', ['Matches', 'Matches with minor differences', 'Does not match', 'No reference available']),
  ],
  'Name the bands you assigned. "Matches the reference" without them is an impression, not an identification.',
);

export const ID_UV_SCAN = cap(
  'The ultraviolet scan, and the wavelength you will use',
  'uv',
  [
    txt('instrument', 'Instrument and cuvette'),
    docs('scan', 'The scan it came from'),
    num('lambdaMax', 'λmax found on the scan', 'nm'),
    pick('status', 'Status', ['Planned', 'Scanned', 'Curve built', 'Accepted', 'Rejected']),
  ],
  'Fix the wavelength here, from your own scan in your own medium. Every assay in the thesis then refers back to this one record.',
);

export const ID_SOLUBILITY = cap(
  'Solubility in the vehicle you will actually use',
  'pre-ph',
  [
    num('temperature', 'Temperature', '°C'),
    note('notes', 'Solubility in the real vehicle, and how it was measured'),
  ],
  'Water is not the vehicle. The number that matters is the one in the formulation you are going to make.',
);

export const ID_STORE = cap(
  'Stored, and the record closed',
  'pre-materials',
  [
    pick('verdict', 'What you decided', ['Fit to use', 'Use with a note', 'Reject this lot']),
    note('notes', 'Where it is stored, at what temperature, and the date it was opened'),
  ],
);

// ---------- validating the ultraviolet method ----------

export const UV_MEDIA = cap(
  'The media, and their real pH',
  'uv',
  [note('notes', 'Each medium, and the pH it actually read, not the pH it was meant to be')],
);

export const UV_LAMBDA = cap(
  'The maximum, confirmed',
  'uv',
  [
    txt('instrument', 'Instrument and cuvette'),
    note('notes', 'The wavelength of maximum absorbance, confirmed on a fresh dilution'),
    num('lambdaMax', 'λmax, confirmed on the fresh dilution', 'nm'),
  ],
);

export const UV_ACCURACY = cap(
  'Accuracy, by recovery from the real placebo',
  'uv',
  [valid(), note('notes', 'Recovery at 80, 100 and 120 %, from a placebo made the way the product is made')],
  'Recovery from a real placebo, not from water. Everything the formulation contains is in that placebo.',
);

export const UV_PRECISION = cap(
  'Precision, both kinds',
  'uv',
  [valid(), note('notes', 'Repeatability on one day, and intermediate precision on another day or another analyst')],
  'Repeatability alone flatters the method. Intermediate precision is what you will actually live with.',
);

export const UV_SPECIFICITY = cap(
  'Specificity, with the enhancer present',
  'uv',
  [valid(), note('notes', 'What the placebo absorbed at your wavelength, with DDM in it')],
  'If the placebo absorbs at your wavelength, the assay is reading the formulation as if it were drug',
);

export const UV_FILTER = cap(
  'Does the filter take the drug?',
  'uv',
  [
    reps('filterRecovery', 'Recovery after filtration', '%', 'Filtered divided by unfiltered, times 100, with the enhancer present'),
    note('notes', 'Concentration before and after filtering, and which filter was used'),
  ],
  'A filter that adsorbs 3 % of the drug moves every result by 3 %, silently, in the same direction',
);

export const UV_LIMITS = cap(
  'Detection and quantitation limits',
  'uv',
  [valid(), note('notes', 'How they were derived: from the standard deviation of the response and the slope, or from the signal-to-noise')],
);

export const UV_ROBUST = cap(
  'Robustness, and how long a solution lasts',
  'uv',
  [
    num('robustWorst', 'Largest change across the conditions', '%', 'The worst case is what the method is judged on'),
    note('notes', 'What was varied, by how much, and how long a prepared solution stayed within tolerance'),
  ],
  'Solution stability decides how long a working day can be before the standards have to be remade',
);

// ---------- the pH–solubility profile ----------

export const PHSOL_EXCESS = cap(
  'Excess solid, confirmed',
  'pre-ph',
  [note('notes', 'How much excess was added, and that solid was still there at the end')],
  'If everything dissolved you measured how much you added, not the solubility',
);

export const PHSOL_EQUIL = cap(
  'Long enough to equilibrate, and shown to be',
  'pre-ph',
  [note('notes', 'How long, and the two time points that agreed')],
  'Prove it by sampling twice. Equilibrium assumed is equilibrium not reached.',
);

export const PHSOL_SEPARATE = cap(
  'Separating the solid',
  'pre-ph',
  [
    num('temperature', 'Temperature', '°C'),
    note('notes', 'How the solid was separated, and at what temperature'),
  ],
  'Filter at the temperature it equilibrated at. Cooling on the way to the filter drops solid back out.',
);

export const PHSOL_PH = cap(
  'The pH of the supernatant',
  'pre-ph',
  [
    series('equilibriumPh', 'pH actually reached', 'pH aimed at', '', 'pH measured'),
    note('notes', 'The pH of each supernatant, which is the pH the curve is plotted against'),
  ],
  'Dissolving the drug moves the pH. The buffer you made is not the pH you measured at.',
);

// ---------- the eight-week compatibility study ----------

export const COMPAT_LIST = cap(
  'The whole sample list, written first',
  'pre-compatibility',
  [
    txt('pair', 'Mixture'),
    txt('container', 'Container'),
    note('notes', 'Every mixture and both single-material controls, listed before anything is weighed'),
  ],
  'The controls are half the study. A change in the mixture means nothing unless the drug alone did not change.',
);

export const COMPAT_ZERO = cap(
  'The time-zero set',
  'pre-compatibility',
  [
    reps('assay', 'Drug remaining by HPLC', '% of initial'),
    txt('appearance', 'Appearance change'),
  ],
);

export const COMPAT_STORE = cap(
  'Into the chamber',
  'pre-compatibility',
  [
    pick('condition', 'Condition', ['40 °C / 75 % RH, closed', '40 °C / 75 % RH, open', '25 °C / 60 % RH, closed', 'Dry heat, closed', 'Control, drug alone', 'Control, excipient alone']),
    txt('container', 'Container'),
  ],
);

export const COMPAT_FOLLOW = cap(
  'Following up what looked suspicious',
  'pre-compatibility',
  [
    num('impurities', 'Largest single impurity', '%'),
    docs('traces', 'Traces and chromatograms'),
  ],
  'DSC flags; HPLC decides. A shifted endotherm is a reason to assay, not a finding on its own.',
);

export const COMPAT_GELLAN = cap(
  'The drug with the gellan, specifically',
  'pre-compatibility',
  [
    txt('pair', 'Mixture'),
    note('notes', 'What this pair showed, and whether it reads as binding or as degradation'),
  ],
  'A cationic drug and an anionic polymer will interact. The question is whether it is reversible binding or lost drug.',
);


// ---------- the stability-indicating HPLC assay ----------

export const HPLC_START = cap(
  'Where the conditions came from',
  'eval-content',
  [
    pick('assay', 'Assay method', ['UV spectrophotometry', 'HPLC', 'Other']),
    note('notes', 'The compendial or published method you started from, and what you changed'),
  ],
  'Start from a monograph. Developing a method from nothing costs months you do not have.',
);

export const HPLC_SOLUTIONS = cap(
  'Standards and sample solution',
  'eval-content',
  [
    num('dilution', 'Dilution factor'),
    note('notes', 'How the standards and the sample were prepared, and in what diluent'),
  ],
);

export const HPLC_ACID = cap(
  'Acid degradation',
  'eval-content',
  [note('notes', 'Acid strength, temperature, time, and how much degraded')],
  'Aim for 5 to 20 % degradation. Destroying the drug completely shows nothing about separating a 2 % impurity.',
);

export const HPLC_OTHER_ARMS = cap(
  'The other four arms',
  'eval-content',
  [note('notes', 'Base, oxidation, heat and light: the conditions for each, and how much degraded')],
);

export const HPLC_BALANCE = cap(
  'Mass balance for every arm',
  'eval-content',
  [num('massBalance', 'Mass balance', '%')],
  'Assay plus impurities, arm by arm. A long way from 100 % means a degradant you cannot see.',
);

export const HPLC_SPECIFICITY = cap(
  'Specificity against the formulation itself',
  'eval-content',
  [valid(), note('notes', 'The placebo gel, with the enhancer, at the retention time of the drug')],
  'Gellan and DDM are in the injection too. Specificity against the drug alone does not cover them.',
);

export const HPLC_LAP = cap(
  'Linearity, accuracy and precision',
  'eval-content',
  [valid()],
);

export const HPLC_ROBUST = cap(
  'Robustness and solution stability',
  'eval-content',
  [note('notes', 'What was varied, by how much, and how long the solutions lasted')],
);

export const HPLC_REPORT = cap(
  'The validation report',
  'eval-content',
  [
    valid(),
    pick('assay', 'Assay method', ['UV spectrophotometry', 'HPLC', 'Other']),
  ],
  'Signed and dated before the stability study starts. Afterwards it is a description, not a validation.',
);

const micro = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'micro',
  ...(help ? { help } : {}),
});
const comp = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'composition',
  ...(help ? { help } : {}),
});
const made = (id: string, label: string, help?: string): FieldDef => ({
  id,
  label,
  type: 'steps',
  ...(help ? { help } : {}),
});

// ---------- making the simulated nasal fluid, step by step ----------

export const SNF_BENCH = cap(
  'The bench, before anything is weighed',
  'pre-snf',
  [note('notes', 'Glassware, balance and the water used')],
);

export const SNF_WEIGHTS = cap(
  'What was actually weighed',
  'pre-snf',
  [note('notes', 'The weight of each of the three salts, as weighed, not as planned')],
  'Write what the balance said. The recipe is what you meant to weigh.',
);

export const SNF_ORDER = cap(
  'The order they went in',
  'pre-snf',
  [note('notes', 'The order of addition, and whether anything clouded on the way')],
  'Calcium last, into plenty of water. Added early and concentrated, it comes straight back out.',
);

export const SNF_PH = cap(
  'The pH it reached',
  'pre-snf',
  [note('notes', 'The pH measured, and what it was adjusted with')],
  'About 6.4. The calcium that triggers your gel is sensitive to it.',
);

export const SNF_BOTTLED = cap(
  'The finished batch',
  'pre-snf',
  [txt('snf', 'Simulated nasal fluid recipe and date made')],
);

export const SNF_WARM = cap(
  'Warmed to nasal temperature',
  'pre-snf',
  [num('snfTemp', 'Temperature', '°C')],
  'Cold fluid gels differently. 34 °C is the nose.',
);

export const SNF_STORE = cap(
  'Stored, with a date to throw it away',
  'pre-snf',
  [note('notes', 'Where it is kept, and the date it must be discarded')],
  'It grows things. An old bottle quietly changes every gelation result that follows.',
);

// ---------- making a batch ----------

export const BATCH_FORMULA = cap(
  'The formula, and the arithmetic',
  'batches',
  [
    txt('code', 'Batch code'),
    comp('formula', 'Composition'),
    num('batchSize', 'Batch size', 'g or mL'),
  ],
  'Do the arithmetic before you touch the balance, and have it checked. Every number downstream rests on it.',
);

export const BATCH_BENCH = cap(
  'The bench, set up',
  'batches',
  [
    pick('water', 'Water used', ['Freshly distilled', 'Purified / deionised', 'Water for injection', 'Tap water']),
    txt('preparedBy', 'Prepared by'),
  ],
  'The water matters more here than anywhere else: calcium in it starts the gelation early',
);

export const BATCH_WEIGHED = cap(
  'Everything weighed, before any heat',
  'batches',
  [
    txt('checkedBy', 'Weighings checked by'),
    note('observations', 'What was actually weighed for each component'),
  ],
  'Weigh everything first. Once the gellan is hydrating you cannot stop to find the mannitol.',
);

export const BATCH_HEAT = cap(
  'The water, heated',
  'batches',
  [num('hydrationTemp', 'Hydration temperature reached', '°C')],
  'The temperature the water reached, measured, not the dial setting',
);

export const BATCH_SPRINKLE = cap(
  'Sprinkling the gellan in',
  'batches',
  [note('observations', 'How it was added, and whether any lumps formed')],
  'This is the step that decides the batch. Onto the vortex, slowly. Tipped in, it lumps, and a lump never fully hydrates.',
);

export const BATCH_HOLD = cap(
  'Held at temperature',
  'batches',
  [
    num('hydrationTemp', 'Hydration temperature reached', '°C'),
    note('observations', 'How long it was held, and whether it stayed at temperature'),
  ],
);

export const BATCH_COOL = cap(
  'Cooled, slowly',
  'batches',
  [note('observations', 'How it was cooled, how long it took, and whether anything set on the way')],
  'Slowly. Cooled fast, it sets where it touches cold glass.',
);

export const BATCH_MANNITOL = cap(
  'The mannitol in',
  'batches',
  [note('observations', 'When it went in, at what temperature, and what happened')],
);

export const BATCH_DDM = cap(
  'The enhancer in',
  'batches',
  [note('observations', 'When it went in, and how much it foamed')],
  'Add it gently. DDM foams, and foam carries air into the vials.',
);

export const BATCH_DRUG = cap(
  'The drug in',
  'batches',
  [note('observations', 'When it went in, at what temperature, and whether it stayed dissolved')],
);

export const BATCH_PH = cap(
  'The pH set',
  'batches',
  [num('phAdjusted', 'pH after adjustment')],
  'Record what you adjusted with and how much. It is part of the formula whether or not it is in the table.',
);

export const BATCH_FILLED = cap(
  'Made up and filled',
  'batches',
  [
    num('yield', 'Yield obtained', 'g or mL'),
    txt('container', 'Kept in'),
    yesNo('retained', 'A retained sample is kept'),
  ],
  'Keep a retained sample. When a result looks wrong in three months it is the only way to check the batch rather than the memory.',
);

export const BATCH_STAND = cap(
  'Left to stand',
  'batches',
  [
    num('standing', 'Stood before anything was measured', 'h'),
    pick('storage', 'Stored at', ['2–8 °C (refrigerated)', '25 °C / 60 % RH', '30 °C / 65 % RH', '40 °C / 75 % RH', 'Room temperature, not controlled']),
    made('preparation', 'How this batch was actually made'),
  ],
  'Measure nothing until it has stood. A freshly made gellan sol is still changing.',
);

// ---------- the gellan ladder ----------

export const LADDER_POLYMER = cap(
  'Which polymer is actually in front of you',
  'pre-gellan',
  [
    txt('gumLot', 'Gellan grade and lot'),
    note('prepNotes', 'Low-acyl or high-acyl, and how you know'),
  ],
  'Low-acyl and high-acyl gellan behave completely differently. The bag does not always say plainly which it is.',
);

export const LADDER_WEIGH = cap(
  'The whole ladder, weighed in one sitting',
  'pre-gellan',
  [
    num('pc', 'Gellan concentration', '% w/v'),
    num('weighed', 'Gellan actually weighed', 'g'),
    num('batchVolume', 'Batch volume made', 'mL'),
  ],
  'One sitting, one balance, one lot. A ladder weighed across three days has the three days in it.',
);

export const LADDER_HYDRATE = cap(
  'Hydrated at 90 °C',
  'pre-gellan',
  [
    num('hydrationTemp', 'Hydration temperature', '°C'),
    num('hydrationMin', 'Time held at temperature', 'min'),
    yesNo('fisheyes', 'Fisheyes or undissolved lumps seen'),
  ],
  'This is the step that decides whether it will ever gel. Under-hydrated gellan never recovers.',
);

export const LADDER_MADEUP = cap(
  'Made up, and left alone',
  'pre-gellan',
  [
    yesNo('madeUpCold', 'Made up to volume cold, in a volumetric flask'),
    yesNo('setInBeaker', 'Set solid while cooling'),
    num('restHours', 'Rested before testing', 'h'),
  ],
  'Make up to volume cold. Made up hot, it loses volume as it cools and every concentration is wrong.',
);

export const LADDER_SPRAY = cap(
  'Through the actual device',
  'pre-spray-perf',
  [
    txt('pump', 'Pump and bottle'),
    pick('force', 'How hard it was to press', ['1 easy', '2', '3', '4', '5 very hard']),
    yesNo('blocking', 'Blocked during the run'),
  ],
  'The real pump, not a syringe. A solution that pours well can still be unsprayable.',
);

export const LADDER_REPEAT = cap(
  'Repeated on another day, or another lot',
  'pre-gellan',
  [
    txt('gumLot', 'Gellan grade and lot'),
    reps('solViscosity', 'Viscosity on the repeat', 'mPa s'),
    reps('ph', 'pH on the repeat'),
    note('notes', 'Which rungs were repeated, and how closely they agreed'),
  ],
  'Natural polymers vary between lots. A ladder measured once is one lot on one day.',
);

export const LADDER_RANGE = cap(
  'The working range, and the reason',
  'pre-gellan',
  [
    pick('verdict', 'Verdict for this rung', ['Carry forward', 'Borderline', 'Rejected']),
    note('notes', 'The range chosen, and why, written while it is fresh'),
  ],
);

// ---------- the enhancer ----------

export const DDM_LEVELS = cap(
  'The concentrations, and where they come from',
  'pre-components',
  [
    pick('component', 'Component', ['Dodecyl maltoside', 'Mannitol', 'Sodium citrate', 'Preservative']),
    grid('ladder', 'The concentration ladder'),
  ],
  'Intranasal DDM is used at low tenths of a percent. Say which published use each level comes from.',
);

export const DDM_STOCK = cap(
  'The stock solution',
  'pre-components',
  [
    txt('lot', 'Material and lot'),
    note('notes', 'How the stock was made, and how it is stored'),
  ],
);

export const DDM_CMC_WATER = cap(
  'The critical micelle concentration, in water',
  'pre-components',
  [
    series('tension', 'Surface tension against concentration', 'Concentration', '% w/v', 'mN/m'),
    num('cmc', 'Critical micelle concentration found', '% w/v'),
    txt('cmcMethod', 'How it was measured'),
  ],
  'Water first, because that is what the literature value is in and it tells you your method works',
);

export const DDM_CMC_VEHICLE = cap(
  'And again in the real vehicle',
  'pre-components',
  [
    num('cmc', 'Critical micelle concentration found', '% w/v'),
    pick('aboveCmc', 'Is the working level above the CMC?', ['Below the CMC', 'At the CMC', 'Above the CMC', 'Not yet decided']),
  ],
  'Polymer and salt both move the CMC. The number that matters is the one in your formulation, not in water.',
);

export const DDM_ASSAY = cap(
  'Does it interfere with the assay?',
  'pre-components',
  [
    pick('assayInterference', 'Interference with the assay', [
      'None at the working level',
      'Some, and corrected for',
      'Some, not yet corrected for',
      'Not tested',
    ]),
    note('notes', 'What DDM absorbed at your wavelength, and whether it shifted the reading'),
  ],
  'Find out before it is in every sample you measure for the next year',
);

export const DDM_RULES = cap(
  'The handling rules, on one card',
  'pre-components',
  [note('notes', 'How it is weighed, dissolved, stored and disposed of')],
);

export const DDM_FIXED = cap(
  'The level fixed, with its justification',
  'pre-components',
  [
    num('workingLevel', 'Level the formulation will use', '% w/v'),
    pick('verdict', 'What you decided', ['As expected', 'Unexpected — look again', 'Problem for the formulation']),
  ],
  'The justification goes in the formula, not in your memory. Enhancer level is the first thing a reviewer asks about.',
);

// ---------- the gelation screen ----------

export const SCREEN_FLUID = cap(
  'The nasal fluid, made fresh this morning',
  'pre-snf',
  [
    txt('snf', 'Simulated nasal fluid recipe and date made'),
    num('snfTemp', 'Temperature', '°C'),
  ],
);

export const SCREEN_GRID = cap(
  'The grid, drawn and labelled first',
  'pre-snf',
  [
    txt('ratio', 'Sol to nasal fluid ratio'),
    note('notes', 'The grid as planned, with every tube labelled before anything is pipetted'),
  ],
  'Label first. Deciding which tube was which afterwards is how a screen quietly becomes fiction.',
);

export const SCREEN_WARM = cap(
  'Everything at 34 °C',
  'pre-snf',
  [num('snfTemp', 'Temperature', '°C')],
);

export const SCREEN_ALONE = cap(
  'Do they set on their own?',
  'pre-snf',
  [
    pick('gelGrade', 'Gelation capacity', ['No gelation', '+ gels but slips from the vial', '++ between slipping and firm', '+++ firm, does not slip']),
    note('notes', 'What each solution did with no nasal fluid at all'),
  ],
  'A formulation that gels in the bottle is not an in situ gel. This is the control that catches it.',
);

export const SCREEN_SPRAY = cap(
  'The best two, through the real device',
  'pre-spray-perf',
  [
    txt('pump', 'Pump and bottle'),
    reps('shotWeight', 'Weight per actuation', 'mg'),
  ],
  'The best gel is worth nothing if the pump cannot deliver it',
);

export const SCREEN_CHOICE = cap(
  'The concentration taken forward',
  'pre-snf',
  [
    pick('verdict', 'Verdict for this sample', ['Carry forward', 'Borderline', 'Rejected']),
    note('notes', 'Which concentration, and what decided it'),
  ],
);

// ---------- incorporation and loading ----------

export const INCORP_ORDER = cap(
  'The order of addition, written first',
  'eval-feasibility',
  [
    txt('order', 'Order it was added in'),
    txt('added', 'What was added'),
  ],
  'Order changes the outcome with a charged drug and a charged polymer. Fix it, write it, keep to it.',
);

export const INCORP_DECISION = cap(
  'What was decided, before you leave',
  'eval-feasibility',
  [
    pick('verdict', 'Feasible?', ['Yes', 'Only with a change', 'No']),
    note('decision', 'What was decided, and why'),
  ],
);

export const LOADING_SOLUBILITY = cap(
  'The target against your own solubility',
  'pre-drug',
  [
    num('needed', 'Concentration the dose needs', 'mg/mL'),
    reps('solubility', 'Saturation solubility', 'mg/mL'),
    num('headroom', 'Measured solubility divided by what the dose needs'),
  ],
  'Your own number, in your own vehicle. A literature solubility is for a different liquid.',
);

export const LOADING_LADDER = cap(
  'The ladder of trial loadings',
  'eval-feasibility',
  [
    num('loading', 'Drug loading tried', 'mg/mL'),
    txt('batchLabel', 'Trial'),
  ],
);

export const LOADING_STATED = cap(
  'The loading, stated and justified',
  'pre-drug',
  [
    num('working', 'Working concentration chosen', 'mg/mL'),
    pick('verdict', 'What you decided', ['Dissolves with room to spare', 'Dissolves but tight — lower the dose', 'Will not reach the dose in this volume', 'Dissolved but failed the hold']),
    note('notes', 'The justification, in full sentences'),
  ],
);

// ---------- the preservative and microbial limits ----------

export const MICRO_CRITERIA = cap(
  'The acceptance criteria, copied out',
  'pre-micro',
  [note('notes', 'The criteria, copied from the chapter your laboratory follows, with the edition named')],
  'Copy them, do not remember them. The European and the American criteria are not the same.',
);

export const MICRO_ORGANISMS = cap(
  'The organisms, prepared and counted',
  'pre-micro',
  [note('notes', 'The organisms, their passage number, and the count of each suspension')],
);

export const MICRO_RECOVERY = cap(
  'The recovery method, validated first',
  'pre-micro',
  [
    yesNo('recoveryValidated', 'Recovery method validated first'),
    txt('neutraliser', 'How the preservative was neutralised'),
  ],
  'Validate it before the test. A preservative that is not neutralised keeps killing on the plate, and the product looks better than it is.',
);

export const MICRO_COUNTS = cap(
  'The counts, and what you saw',
  'pre-micro',
  [
    micro('test', 'The preservative challenge and the microbial limits'),
    note('notes', 'What you saw on the plates, as well as what you counted'),
  ],
);

export const MICRO_IN_USE = cap(
  'The in-use test',
  'pre-micro',
  [
    grid('inUse', 'In-use test: the patient’s own bottle'),
    num('inUseDays', 'In-use period claimed', 'days'),
    pick('inUseVerdict', 'In-use result', ['Within limits throughout', 'Exceeded limits', 'Not yet tested']),
  ],
  'This is the one that fails. A bottle opened and used twice a day for a month is nothing like a sealed vial.',
);

export const COMPAT_FTIR = cap(
  'The infrared spectra, compared properly',
  'pre-compatibility',
  [
    note('ftirChange', 'FTIR: bands that moved'),
    docs('traces', 'Traces and chromatograms'),
  ],
  'Compare the mixture against the physical sum of the two single materials, not against the drug alone. Overlay them; do not glance at them side by side.',
);
