// The preformulation chapter, as ten sub-sections — one per stage of the
// screening work, kept deliberately apart from the formulation batches so
// that the boundary in the app is the boundary in the thesis.
//
// Why ten small sections rather than one "Preformulation" form: the work
// genuinely is ten different kinds of looking. A hydration trial records a
// temperature and whether there were lumps; a combination matrix records
// fifteen tubes against four observations; a sprayability ladder records what
// a pump did. Forcing those into one form is what makes a notebook feel vague.
//
// Every test that an instrument could measure carries two places to write:
// the instrument reading, and a visual stand-in clearly marked as one. Which
// of the two a person has is not something this app can know, and a report
// that lets the two look alike is worse than one that admits the difference.

import type { FieldDef, SectionSchema } from '../core/types';

const date: FieldDef = { id: 'date', label: 'Date', type: 'date' };
const photos: FieldDef = { id: 'photos', label: 'Photographs', type: 'photos' };
const notes: FieldDef = { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' };
const refs: FieldDef = {
  id: 'reference',
  label: 'Reference this method came from',
  type: 'link',
  linkTo: 'library',
};
const lot: FieldDef = {
  id: 'lot',
  label: 'Material and lot',
  type: 'text',
  help: 'Supplier, grade and lot number. Two lots of the same gum do not behave the same.',
};
const verdict = (options: string[]): FieldDef => ({
  id: 'verdict',
  label: 'What you decided',
  type: 'select',
  options,
});

const GROUP = 'Preformulation';

/**
 * Ten stages. The order is the order of the work: you cannot screen a
 * combination before you can make its components, and you cannot design an
 * experiment before you know which concentrations can be sprayed at all.
 */
export const PREFORM_SECTIONS: SectionSchema[] = [
  // ------------------------------------------------------------ stage 0
  {
    id: 'pre-materials',
    name: 'Materials as received',
    icon: '📦',
    group: GROUP,
    description:
      'Each material on its own, before anything is made with it: what it looks like, how much water it carries, the pH of a 1 % solution, and the DSC, FTIR and XRD traces that every later compatibility result is read against. The lot number recorded here is what links a result months later to the jar it came from.',
    titleField: 'material',
    dateField: 'date',
    showInProgress: true,
    order: 30.1,
    fields: [
      {
        id: 'material',
        label: 'Material',
        type: 'select',
        options: [
          'Sumatriptan succinate',
          'Gellan gum (low acyl)',
          'Dodecyl maltoside (DDM)',
          'Mannitol',
          'Sodium citrate',
          'Simulated nasal fluid salts',
          'Other',
        ],
      },
      date,
      lot,
      { id: 'expiry', label: 'Expiry or retest date', type: 'date' },
      { id: 'appearance', label: 'Appearance', type: 'text', help: 'Colour, form, anything unexpected' },
      { id: 'odour', label: 'Odour', type: 'text' },
      {
        id: 'moisture',
        label: 'Loss on drying',
        type: 'replicates',
        unit: '% w/w',
        help: 'To constant weight at 105 °C. Gellan and mannitol take up water from the air; an undeclared 8 % silently changes every "% w/v" you later report.',
      },
      {
        id: 'ph1pc',
        label: 'pH of a 1 % w/v solution',
        type: 'replicates',
        help: 'A reported sumatriptan succinate powder gives 4.77. Yours is the number to compare later drift against.',
      },
      { id: 'mp', label: 'Melting point or DSC onset', type: 'number', unit: '°C', help: 'Drug melting is reported near 174 °C' },
      { id: 'dsc', label: 'DSC trace', type: 'files' },
      { id: 'ftir', label: 'FTIR trace and key wavenumbers', type: 'files' },
      { id: 'xrd', label: 'XRD diffractogram', type: 'files' },
      { id: 'coa', label: 'Certificate of analysis', type: 'files' },
      photos,
      notes,
      refs,
      verdict(['Fit to use', 'Use with a note', 'Reject this lot']),
    ],
  },

  // ------------------------------------------------------------ stage 0.4
  {
    id: 'pre-solubility',
    name: 'Solubility and the calibration',
    icon: '🧫',
    group: GROUP,
    description:
      'Saturation solubility by shake flask, and the UV calibration that every later assay rests on. One nostril takes only 100 to 140 microlitres, so a 10 mg dose needs roughly 70 to 100 mg/mL in the finished gel: this section is where you find out whether that is even possible in your vehicle. The placebo blank is the part that gets skipped and the part that matters, because gellan scatters light and DDM absorbs.',
    titleField: 'medium',
    dateField: 'date',
    showInProgress: true,
    order: 30.2,
    fields: [
      {
        id: 'medium',
        label: 'Medium',
        type: 'text',
        help: 'e.g. water, simulated nasal fluid, phosphate buffer pH 6.5',
      },
      date,
      { id: 'ph', label: 'pH of the medium', type: 'number' },
      { id: 'temperature', label: 'Temperature', type: 'number', unit: '°C', help: '34 °C is nasal mucosa; 25 °C is the bench' },
      { id: 'equilibration', label: 'Time shaken', type: 'number', unit: 'h', help: '24 h is usual; show it had stopped rising' },
      { id: 'filter', label: 'Filter used', type: 'text', help: 'e.g. 0.45 µm PTFE' },
      {
        id: 'solubility',
        label: 'Saturation solubility',
        type: 'replicates',
        unit: 'mg/mL',
        dashboard: true,
      },
      {
        id: 'needed',
        label: 'Concentration the dose needs',
        type: 'number',
        unit: 'mg/mL',
        help: 'From the spray-dose calculator: dose divided by the volume one or two actuations deliver',
      },
      { id: 'lambda', label: 'UV λmax found', type: 'number', unit: 'nm', help: 'Published methods read sumatriptan at 227 to 228 nm' },
      { id: 'linearity', label: 'Calibration curve', type: 'series', xLabel: 'Concentration', xUnit: 'µg/mL', unit: 'Absorbance' },
      { id: 'r2', label: 'r² of the calibration', type: 'number' },
      {
        id: 'blank',
        label: 'Placebo blank run',
        type: 'checkbox',
        help: 'The full vehicle with no drug: gellan, DDM and mannitol together. Without this, every assay result is arguable.',
      },
      { id: 'blankAbs', label: 'What the placebo blank read', type: 'number', unit: 'Absorbance' },
      {
        id: 'filterLoss',
        label: 'Drug lost on the filter',
        type: 'replicates',
        unit: '%',
        help: 'Assay before and after filtering. A silent 5 to 15 % loss here is a classic.',
      },
      photos,
      notes,
      refs,
      verdict(['Enough for the dose', 'Tight but workable', 'Not enough — change the vehicle']),
    ],
  },

  // -------------------------------------------------------------- stage 1
  {
    id: 'pre-hydration',
    name: 'Gellan hydration trials',
    icon: '🌡️',
    group: GROUP,
    description:
      'Temperature against time against stirring, scored for lumps, clarity and whether the viscosity holds at 24 hours. The sources disagree — suppliers say low acyl gellan needs 75 °C or more without a sequestrant, practical guides say 80 to 90 °C, others say 85 to 95 °C — so this has to be measured rather than quoted. Under-hydrated gellan is the commonest hidden cause of a notebook that will not reproduce.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.3,
    fields: [
      { id: 'label', label: 'Trial', type: 'text', help: 'e.g. 0.5 % at 85 °C for 20 min, 400 rpm' },
      date,
      lot,
      { id: 'concentration', label: 'Gellan concentration', type: 'number', unit: '% w/v', dashboard: true },
      { id: 'temperature', label: 'Hydration temperature', type: 'number', unit: '°C', dashboard: true },
      { id: 'minutes', label: 'Time held', type: 'number', unit: 'min' },
      { id: 'stirring', label: 'Stirring', type: 'text', help: 'e.g. 400 rpm magnetic, or overhead at 600 rpm' },
      {
        id: 'sequestrant',
        label: 'Sequestrant added',
        type: 'text',
        help: 'Sodium citrate 0.05 to 0.15 % holds back calcium so the gum hydrates more easily — but it also competes with the calcium you want for gelation later. Record it, and screen both ways.',
      },
      {
        id: 'trials',
        label: 'The hydration matrix',
        type: 'screening',
        help: 'One row per temperature and time, scored the same way each time',
      },
      {
        id: 'lumps',
        label: 'Lumps or fish-eyes',
        type: 'select',
        options: ['None', 'A few specks', 'Visible lumps', 'Would not disperse'],
      },
      { id: 'clarity', label: 'Clarity', type: 'select', options: ['Clear', 'Slight haze', 'Cloudy', 'Opaque'] },
      { id: 'viscosity', label: 'Viscosity when made', type: 'replicates', unit: 'mPa s' },
      {
        id: 'viscosity24',
        label: 'Viscosity at 24 h',
        type: 'replicates',
        unit: 'mPa s',
        help: 'A sol that keeps thickening overnight was not fully hydrated',
      },
      {
        id: 'visSurrogate',
        label: 'If you have no viscometer: flow time',
        type: 'replicates',
        unit: 's',
        help: 'Seconds for a fixed volume to run out of a pipette or funnel. A stand-in, not a viscosity — say so in the thesis.',
      },
      photos,
      notes,
      refs,
      verdict(['Fully hydrated', 'Partly hydrated', 'Failed']),
    ],
  },

  // ------------------------------------------------------------ stage 1.5
  {
    id: 'pre-components',
    name: 'Each component alone',
    icon: '🔬',
    group: GROUP,
    description:
      'The behaviour of each material in solution before any of them meet: the gellan concentration ladder, the surface tension curve that gives the DDM critical micelle concentration, foaming, the drug solution\u2019s colour over three days, and the mannitol osmolality calibration. No critical micelle concentration for dodecyl maltoside was found in the literature sweep, which makes measuring it a contribution rather than a repetition.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.4,
    fields: [
      { id: 'label', label: 'What was studied', type: 'text', help: 'e.g. DDM surface tension curve' },
      date,
      {
        id: 'component',
        label: 'Component',
        type: 'select',
        options: ['Gellan gum', 'Sumatriptan succinate', 'Dodecyl maltoside', 'Mannitol', 'Sodium citrate'],
      },
      lot,
      {
        id: 'ladder',
        label: 'The concentration ladder',
        type: 'screening',
        help: 'For gellan the app offers 0.1 to 1.0 % in ten steps. It must not gel in the bottle.',
      },
      {
        id: 'tension',
        label: 'Surface tension against concentration',
        type: 'series',
        xLabel: 'Concentration',
        xUnit: '% w/v',
        unit: 'mN/m',
        help: 'The break in the curve is the critical micelle concentration',
      },
      { id: 'cmc', label: 'Critical micelle concentration found', type: 'number', unit: '% w/v', dashboard: true },
      { id: 'cmcMethod', label: 'How it was measured', type: 'text', help: 'du Noüy ring, Wilhelmy plate, or drop count' },
      {
        id: 'osmolality',
        label: 'Osmolality against concentration',
        type: 'series',
        xLabel: 'Concentration',
        xUnit: '% w/v',
        unit: 'mOsm/kg',
        help: 'Measured on your own osmometer, so you can land the finished formulation in 275 to 325 mOsm/kg without borrowing another group\u2019s number',
      },
      {
        id: 'osmPredicted',
        label: 'If you have no osmometer: calculated osmolality',
        type: 'number',
        unit: 'mOsm/kg',
        help: 'From the calculators. A prediction, not a measurement — the thesis has to say which it is.',
      },
      { id: 'foam', label: 'Foaming on shaking', type: 'select', options: ['None', 'A little, collapses fast', 'Heavy, slow to collapse'] },
      { id: 'foamMinutes', label: 'Time for the foam to collapse', type: 'number', unit: 'min' },
      { id: 'colour72', label: 'Colour at 0, 24 and 72 hours', type: 'text', help: 'Clear glass beside amber, in room light' },
      { id: 'ph', label: 'pH', type: 'replicates' },
      photos,
      notes,
      refs,
      verdict(['As expected', 'Unexpected — look again', 'Problem for the formulation']),
    ],
  },

  // -------------------------------------------------------------- stage 2
  {
    id: 'pre-matrix',
    name: 'Combination matrix',
    icon: '🧩',
    group: GROUP,
    description:
      'Each component alone, then every pair, every triple, and all four together: fifteen rows, scored the same way. The row that matters most is gellan with sumatriptan, because gellan gels when cations shield its carboxyl groups and sumatriptan is a protonated base — so the drug is not a spectator, and the published work on small cationic drugs against gellan gelation is thin. Order of addition is screened here too: elsewhere, identical compositions have been stable only when the polymer and surfactant met before the third component.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.5,
    fields: [
      { id: 'label', label: 'Study', type: 'text', help: 'e.g. four-component matrix at 0.5 % gellan' },
      date,
      {
        id: 'levels',
        label: 'Concentrations used',
        type: 'text',
        help: 'e.g. gellan 0.5 %, sumatriptan 20 mg/mL, DDM 0.2 %, mannitol 4.75 %',
      },
      {
        id: 'matrix',
        label: 'The matrix',
        type: 'screening',
        help: 'The app builds all fifteen combinations from the four components',
      },
      {
        id: 'order',
        label: 'Order of addition screened',
        type: 'screening',
        help: 'The same final composition made three or four different ways, compared on clarity, viscosity, gelation and sprayability',
      },
      {
        id: 'premature',
        label: 'Did anything gel in the bottle',
        type: 'checkbox',
        help: 'Gellan plus a cationic drug can set before it ever reaches the nose',
      },
      { id: 'precipitate', label: 'Anything that came out of solution', type: 'text' },
      { id: 'phShift', label: 'pH shift against the single components', type: 'number' },
      {
        id: 'viscosityChange',
        label: 'Viscosity change on mixing',
        type: 'number',
        unit: '%',
        help: 'Against the sum of the components alone. More than additive suggests they are interacting.',
      },
      photos,
      notes,
      refs,
      verdict(['No interaction seen', 'An interaction worth reporting', 'Incompatible as made']),
    ],
  },

  // -------------------------------------------------------------- stage 3
  {
    id: 'pre-gelation',
    name: 'Gelation screening',
    icon: '💧',
    group: GROUP,
    description:
      'The heart of the feasibility work: whether the sol sets when it meets nasal fluid, at the dilutions the nose actually produces. Graded by eye on a five-point scale this app defines, because no published grading scale was found; grade 3 is anchored to the criterion published protocols do use, no flow within thirty seconds at ninety degrees. Two observers, photographs of every tube, and the critical calcium concentration that characterises your polymer lot better than any other number.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.6,
    fields: [
      { id: 'label', label: 'Study', type: 'text', help: 'e.g. gellan ladder against simulated nasal fluid' },
      date,
      {
        id: 'snf',
        label: 'Simulated nasal fluid recipe and date made',
        type: 'text',
        help: 'The common recipe is 8.77 mg/mL NaCl, 2.98 mg/mL KCl, 0.59 mg/mL CaCl₂. Everything here depends on it, so it needs a recipe and a date, not a footnote.',
      },
      { id: 'mucin', label: 'Mucin added', type: 'text', help: 'e.g. 0.5 % type II porcine, or none' },
      { id: 'temperature', label: 'Temperature', type: 'number', unit: '°C', help: '34 °C is the nasal cavity' },
      {
        id: 'grades',
        label: 'Gelation grade at each dilution',
        type: 'screening',
        help: 'Formulation to nasal fluid at 1:1, 1:2, 1:4 and 1:7. The nose holds very little fluid, so a formulation that only gels at 1:1 is a laboratory artefact.',
      },
      {
        id: 'secondObserver',
        label: 'Second observer\u2019s grades',
        type: 'screening',
        help: 'The same tubes graded by somebody else. A visual scale earns its place by two people agreeing on it.',
      },
      { id: 'gelTime', label: 'Gelation time', type: 'replicates', unit: 's', dashboard: true, help: 'Tilt every 10 s until flow stops' },
      {
        id: 'criticalCa',
        label: 'Calcium at gelation onset',
        type: 'replicates',
        unit: 'mM',
        dashboard: true,
        help: 'Titrate calcium chloride in until it gels. The supplier window for a fluid low acyl gel is about 2 to 5 mM; published work spans 2 to 80 mM.',
      },
      {
        id: 'strength',
        label: 'Gel strength',
        type: 'replicates',
        unit: 's',
        help: 'Seconds for a weighted piston to travel 5 cm through the gel. Published values run from under 1 s to over 50 s, so define yours precisely.',
      },
      {
        id: 'strengthInstrument',
        label: 'Gel strength on a texture analyser',
        type: 'replicates',
        unit: 'g',
        help: 'If you have one. The timed piston above is the stand-in when you do not.',
      },
      { id: 'syneresis', label: 'Water lost at 1, 3 and 6 h', type: 'series', xLabel: 'Time', xUnit: 'h', unit: '% weight lost' },
      { id: 'reversible', label: 'Re-liquefies on dilution or shear', type: 'checkbox' },
      photos,
      notes,
      refs,
      verdict(['Gels as needed', 'Gels only at low dilution', 'Does not gel']),
    ],
  },

  // -------------------------------------------------------------- stage 4
  {
    id: 'pre-spray',
    name: 'Spray feasibility',
    icon: '💨',
    group: GROUP,
    description:
      'Not the full spray characterisation — that belongs to the formulation batches — but the question that has to be answered first: can this liquid be sprayed at all, and at what concentration does that stop being true. That single answer puts a hard ceiling on the design space before any factorial design is run. Weight per actuation is a real measurement; the dye imprint and the plume photograph are stand-ins for the instrumented tests and are labelled as such everywhere they appear.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.7,
    fields: [
      { id: 'label', label: 'Study', type: 'text', help: 'e.g. sprayability ladder, gellan alone' },
      date,
      { id: 'pump', label: 'Pump and bottle used', type: 'text', help: 'Make, nominal volume per actuation, and the lot if it has one' },
      {
        id: 'ladder',
        label: 'What the pump did, at each concentration',
        type: 'screening',
        help: 'Sprays, streams, drips or blocks — alone, then with DDM, mannitol and drug',
      },
      {
        id: 'shotWeight',
        label: 'Weight per actuation',
        type: 'replicates',
        unit: 'mg',
        dashboard: true,
        help: 'Ten actuations weighed one at a time on a 0.1 mg balance. One worked example cites individual sprays within 15 % of target and the mean within 10 %.',
      },
      { id: 'rsd', label: 'Relative standard deviation', type: 'number', unit: '%' },
      { id: 'priming', label: 'Actuations to reach a steady weight', type: 'number' },
      { id: 'repriming', label: 'Actuations to re-prime after 24 h and 7 days', type: 'text' },
      { id: 'blocking', label: 'Blocked after ten actuations', type: 'checkbox' },
      { id: 'overnight', label: 'Recovered after standing overnight', type: 'checkbox' },
      { id: 'force', label: 'How hard it was to press', type: 'select', options: ['1 easy', '2', '3', '4', '5 very hard'] },
      {
        id: 'imprint',
        label: 'Spray-pattern imprint: smallest and largest width',
        type: 'text',
        help: 'Dye on paper at a fixed 3 cm, traced and measured. A screening stand-in for the instrumented spray pattern test, not the test itself.',
      },
      { id: 'ovality', label: 'Ovality ratio', type: 'number', help: 'Largest width divided by smallest' },
      { id: 'plumeAngle', label: 'Plume angle from the photograph', type: 'number', unit: '°' },
      {
        id: 'droplet',
        label: 'Droplet size by laser diffraction',
        type: 'screening',
        help: 'Dv10, Dv50, Dv90 and the fraction below 10 µm, if you have the instrument. That fraction matters because it can reach the lung rather than the nose. With no instrument, leave this empty and say so — do not let the imprint stand in for it.',
      },
      photos,
      notes,
      refs,
      verdict(['Sprays well', 'Sprays but near the limit', 'Will not spray']),
    ],
  },

  // ------------------------------------------------------------ stage 6
  {
    id: 'pre-compatibility',
    name: 'Drug and excipient compatibility',
    icon: '🧯',
    group: GROUP,
    description:
      'One-to-one mixtures, open and closed, at 40 °C and 75 % relative humidity, pulled at the start and at two, four and eight weeks, with a 25 °C comparator, a dry thermal arm, and drug-only and excipient-only controls stored alongside. DSC screens and HPLC confirms, because DSC alone over-flags interactions and published work has repeatedly used HPLC to overturn a DSC signal.',
    titleField: 'pair',
    dateField: 'date',
    showInProgress: true,
    order: 30.8,
    fields: [
      { id: 'pair', label: 'Mixture', type: 'text', help: 'e.g. sumatriptan succinate + gellan gum, 1:1 w/w' },
      date,
      { id: 'ratio', label: 'Ratio', type: 'text', help: '1:1 w/w is the usual starting point' },
      {
        id: 'condition',
        label: 'Condition',
        type: 'select',
        options: [
          '40 °C / 75 % RH, closed',
          '40 °C / 75 % RH, open',
          '25 °C / 60 % RH, closed',
          'Dry heat, closed',
          'Control, drug alone',
          'Control, excipient alone',
        ],
      },
      { id: 'container', label: 'Container', type: 'text', help: 'e.g. sealed amber glass' },
      {
        id: 'pulls',
        label: 'What each pull showed',
        type: 'screening',
        help: 'One row per time point: initial, 2, 4 and 8 weeks',
      },
      { id: 'appearance', label: 'Appearance change', type: 'text' },
      { id: 'assay', label: 'Drug remaining by HPLC', type: 'replicates', unit: '% of initial', dashboard: true },
      { id: 'impurities', label: 'Largest single impurity', type: 'number', unit: '%' },
      { id: 'dscChange', label: 'DSC: change against the single materials', type: 'longtext' },
      { id: 'ftirChange', label: 'FTIR: bands that moved', type: 'longtext' },
      { id: 'traces', label: 'Traces and chromatograms', type: 'files' },
      photos,
      notes,
      refs,
      verdict(['Compatible', 'A change DSC flagged but HPLC did not confirm', 'Incompatible']),
    ],
  },

  // ------------------------------------------------------------ stage 7
  {
    id: 'pre-irritation',
    name: 'Irritation screening',
    icon: '🥚',
    group: GROUP,
    description:
      'Cheap screening before any mammal is involved: the hen\u2019s egg membrane test, scored within about five minutes for haemorrhage, lysis and coagulation, and ex vivo sheep or goat nasal mucosa with a tissue-integrity marker. The egg test cannot replace a mammalian irritation test and is unsuitable for sticky or pigmented samples; both limits belong in the thesis, not in a footnote.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.9,
    fields: [
      { id: 'label', label: 'Test', type: 'text', help: 'e.g. HET-CAM, gellan 0.5 % with 0.2 % DDM' },
      date,
      {
        id: 'model',
        label: 'Model',
        type: 'select',
        options: [
          "Hen's egg chorioallantoic membrane (HET-CAM)",
          'Sheep nasal mucosa, ex vivo',
          'Goat nasal mucosa, ex vivo',
          'Cilia beat frequency',
          'Other',
        ],
      },
      { id: 'ethics', label: 'Ethics approval reference', type: 'text' },
      { id: 'sample', label: 'What was applied', type: 'text' },
      { id: 'positive', label: 'Positive control', type: 'text', help: 'e.g. 0.1 M sodium hydroxide' },
      { id: 'negative', label: 'Negative control', type: 'text', help: 'e.g. saline' },
      {
        id: 'scores',
        label: 'Scores, sample against controls',
        type: 'screening',
        help: 'Published bands are roughly 0 to 0.9 none, 1 to 4.9 slight, 5 to 8.9 moderate, 9 and over severe. The bands vary between papers — cite the one you used.',
      },
      { id: 'score', label: 'Irritation score', type: 'replicates', dashboard: true },
      { id: 'haemorrhage', label: 'Time to haemorrhage', type: 'number', unit: 's' },
      { id: 'lysis', label: 'Time to lysis', type: 'number', unit: 's' },
      { id: 'coagulation', label: 'Time to coagulation', type: 'number', unit: 's' },
      {
        id: 'integrity',
        label: 'Tissue integrity marker',
        type: 'text',
        help: 'A 2025 methods paper criticises ex vivo nasal work for variability and proposes thickness correction and fluorescein as an integrity marker. Citing that strengthens the methods chapter.',
      },
      { id: 'histology', label: 'Histology', type: 'files' },
      photos,
      notes,
      refs,
      verdict(['Non-irritant', 'Slight', 'Moderate', 'Severe — reformulate']),
    ],
  },

  // ---------------------------------------------------------- stages 8-9
  {
    id: 'pre-stress',
    name: 'Stress and the screening design',
    icon: '🧊',
    group: GROUP,
    description:
      'The physical stress battery used for nasal in situ gels — six heating and cooling cycles between 4 and 40 °C, three freeze-thaw cycles between minus 21 and 25 °C, and centrifugation — with a visual inspection after each. And the screening design over the whole preformulation space, with the go/no-go rule written down before the data, which is what separates a screen from a story.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 31.0,
    fields: [
      { id: 'label', label: 'Study', type: 'text' },
      date,
      { id: 'sample', label: 'Which formulation', type: 'text' },
      { id: 'heatCycles', label: 'Heating and cooling cycles', type: 'number', help: 'Six between 4 and 40 °C is the published battery' },
      { id: 'freezeCycles', label: 'Freeze-thaw cycles', type: 'number', help: 'Three between minus 21 and 25 °C' },
      { id: 'spin', label: 'Centrifugation', type: 'text', help: 'e.g. 13 000 rpm for 30 min; 3 500 rpm is also used' },
      {
        id: 'afterEach',
        label: 'What each stress did',
        type: 'screening',
        help: 'One row per stress, inspected for clarity, separation and any physical change',
      },
      { id: 'separation', label: 'Phase separation', type: 'checkbox' },
      { id: 'clarityAfter', label: 'Clarity afterwards', type: 'select', options: ['Unchanged', 'Slightly hazier', 'Cloudy', 'Separated'] },
      { id: 'phAfter', label: 'pH afterwards', type: 'replicates' },
      {
        id: 'design',
        label: 'The screening design',
        type: 'design',
        help: 'Plackett-Burman or a fractional factorial over gellan %, DDM %, mannitol %, drug %, hydration temperature and addition order',
      },
      {
        id: 'rule',
        label: 'The go/no-go rule, written before the data',
        type: 'longtext',
        help: 'e.g. a concentration goes forward only if it sprays, stays clear for 7 days, and reaches grade 3 at 1:4 nasal fluid. Writing it first is the difference between screening and story-telling.',
      },
      { id: 'carried', label: 'What is carried into the optimisation design', type: 'longtext' },
      photos,
      notes,
      refs,
      verdict(['Stable', 'Changed but usable', 'Failed the stress']),
    ],
  },
];
