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

const cap = (label: string, into: string | undefined, fields: FieldDef[], expect?: string): StepCapture => ({
  label,
  ...(into ? { into } : {}),
  ...(expect ? { expect } : {}),
  fields,
});

// ---------- the polymer on its own ----------

export const GELLAN_HYDRATION = cap(
  'How this gellan concentration hydrated',
  'eval-gellan',
  [
    num('concentration', 'Gellan concentration', '% w/v'),
    txt('grade', 'Gellan grade and lot'),
    pick('hydration', 'How it hydrated', [
      'Clear solution',
      'Clear with a few specks',
      'Hazy',
      'Lumps that would not disperse',
      'Did not dissolve',
    ]),
    txt('appearance', 'Appearance at room temperature'),
    reps('ph', 'pH'),
    pics('Photo of the solution'),
  ],
  'A clear, slightly straw-coloured solution with no lumps and no fibres',
);

export const GELLAN_FLOW = cap(
  'How it flows before it is triggered',
  'eval-gellan',
  [
    num('concentration', 'Gellan concentration', '% w/v'),
    reps('values', 'Viscosity as poured (25 °C)', 'cP'),
    yesNo('flows', 'Pours and sprays freely'),
    note('notes', 'What it felt like to pour'),
  ],
  'Low enough to leave a spray pump: usually well under 300 cP at 25 °C',
);

export const GELLAN_SETS = cap(
  'Does it set when nasal fluid is added?',
  'eval-gellan',
  [
    num('concentration', 'Gellan concentration', '% w/v'),
    txt('ratio', 'Formulation : nasal fluid ratio tested'),
    pick('setsWithFluid', 'Sets when nasal fluid is added', ['Firm gel', 'Soft gel', 'Thickened only', 'No change']),
    num('temperature', 'Test temperature', '°C'),
    pick('verdict', 'Take it forward?', ['Yes', 'Maybe', 'No']),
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
  'eval-gel-time',
  [
    reps('values', 'Gelation time', 's'),
    num('temperature', 'Test temperature', '°C'),
    txt('technique', 'Technique', 'e.g. tube inversion at 34 °C'),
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

export const CILIA = cap('Effect on the tissue', 'eval-safety', [
  pick('arm', 'Group', [
    'Formulation',
    'Formulation without DDM',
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
