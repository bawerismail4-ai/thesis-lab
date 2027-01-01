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
import { GELLAN_SECTION, SNF_SECTION, SPRAY_SECTION } from './gellan-section';
import {
  BINDING_SECTION,
  CONTAINER_SECTION,
  HANDOVER_SECTION,
  PH_SECTION,
} from './interaction-sections';
import { GATE_SECTION } from './gate-section';
import { MICRO_SECTION } from './micro-section';
import { SUMA_SECTION } from './suma-section';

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
// In the order the work is actually done, which is also the order of the
// `order` field on each one. The list below starts where the bench starts:
// with what came out of the box.
const PREFORM_SECTIONS_UNSORTED: SectionSchema[] = [
  // The polymer alone, before anything is mixed with it. Gellan hydration
  // trials, gelation screening and spray feasibility used to be three
  // separate subsections, each running its own version of the same 0.1 to
  // 1.0 % ladder. They are one subsection now.
  GELLAN_SECTION,
  // Both of these were blocks of fields inside the gellan section. They are
  // their own sections because neither test is about gellan alone: each runs
  // on a rung of the ladder, on a combination matrix and on a design batch,
  // and the sample is chosen on the record.
  SNF_SECTION,
  SPRAY_SECTION,
  SUMA_SECTION,
  // Two curves rather than two values. The pH that dissolves best and the pH
  // that keeps best need not be the same pH. It comes before the binding
  // work because the binding is measured AT a pH, and this is what chooses
  // it.
  PH_SECTION,
  // Charge against charge: a cationic drug and an anionic polymer in one
  // bottle. Its answer changes how the drug's own numbers must be read.
  BINDING_SECTION,
  // ------------------------------------------------------------ stage 0
  {
    id: 'pre-materials',
    name: 'Materials as received',
    icon: '📦',
    group: GROUP,
    description:
      'Identity testing on each material when it arrives, which is a different job from the stock list: Materials & inventory holds what you HAVE \u2014 the lot, the supplier, how much is left, the expiry date and the certificate of analysis \u2014 and this holds what each lot IS, measured by you. Appearance, loss on drying, the pH of a 1 % solution, and the DSC, FTIR and XRD traces that every later compatibility result is read against. Name the material by picking its inventory record, so a lot is written down once.',
    titleField: 'material',
    dateField: 'date',
    showInProgress: true,
    order: 30.01,
    fields: [
      {
        id: 'material',
        label: 'Material',
        type: 'link',
        linkTo: 'materials',
        help: 'Pick the lot from Materials & inventory rather than typing a name again. That is what ties this identity testing to the drum it was done on, and it is the link an examiner follows when a compatibility result looks odd.',
      },
      date,
      lot,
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
      {
        id: 'meltFrom',
        label: 'Melting range: first liquid',
        type: 'number',
        unit: '°C',
        help: 'Reported around 165-170 °C, usually with decomposition. An identity check you can only judge against the literature if it is a number.',
      },
      { id: 'meltTo', label: 'Melting range: last solid gone', type: 'number', unit: '°C' },
      { id: 'dsc', label: 'DSC trace', type: 'files' },
      {
        id: 'dscOnset',
        label: 'DSC: onset of the melting endotherm',
        type: 'number',
        unit: '°C',
        help: 'Read it off the trace, not off the certificate — or off a melting point block if that is what you have, saying which in the reading below. Reported melting points for sumatriptan succinate DISAGREE between sources (figures near 165 °C and near 174 °C both appear in the material this app was built from, and neither was traced to a primary source), so compare yours against the certificate for your own lot rather than a textbook number. A low or broad endotherm points to a different form, or to something wet. The certificate itself is filed on the material\u2019s record in Materials & inventory, which the Material field above links to.',
      },
      { id: 'dscPeak', label: 'DSC: peak temperature', type: 'number', unit: '°C' },
      {
        id: 'dscEnthalpy',
        label: 'DSC: enthalpy of fusion',
        type: 'number',
        unit: 'J/g',
        help: 'The compatibility study compares a mixture against half this figure. Without it that comparison cannot be made at all.',
      },
      {
        id: 'dscRead',
        label: 'DSC: what the trace shows',
        type: 'longtext',
        help: 'A sentence a reader can check against the attached file. One sharp endotherm at the expected temperature is a crystalline material of the expected form; extra events, a broad hump or a shifted onset all mean something and all belong here.',
      },
      { id: 'ftir', label: 'FTIR trace', type: 'files' },
      {
        id: 'ftirBands',
        label: 'FTIR: the bands you identified',
        type: 'longtext',
        help: 'Wavenumber and the group each belongs to. These are the bands the compatibility work will compare against, so they have to be written down once, here, before anything is mixed — otherwise “no band shifted” has nothing to be measured against.',
      },
      {
        id: 'ftirMatch',
        label: 'FTIR: does it match the reference spectrum?',
        type: 'select',
        options: ['Matches', 'Matches with minor differences', 'Does not match', 'No reference available'],
        help: 'Identity confirmed against a pharmacopoeial or supplier reference spectrum. Say which reference you compared with.',
      },
      { id: 'xrd', label: 'XRD diffractogram', type: 'files' },
      {
        id: 'xrdForm',
        label: 'XRD: crystalline or amorphous?',
        type: 'select',
        options: ['Crystalline, sharp peaks', 'Partly crystalline', 'Amorphous, broad halo', 'Not run'],
        help: 'The one thing the diffractogram is for. An amorphous batch of a drug you expect to be crystalline dissolves differently and stores differently, and nothing else in this chapter would catch it.',
      },
      { id: 'xrdRead', label: 'XRD: what the pattern shows', type: 'longtext', help: 'The main peak positions, and whether they match the expected form.' },
      photos,
      notes,
      refs,
      verdict(['Fit to use', 'Use with a note', 'Reject this lot']),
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
    order: 30.02,
    fields: [
      { id: 'label', label: 'What was studied', type: 'text', help: 'e.g. DDM surface tension curve' },
      date,
      {
        id: 'component',
        label: 'Component',
        type: 'select',
        options: ['Dodecyl maltoside', 'Mannitol', 'Sodium citrate', 'Preservative'],
      },
      lot,
      {
        id: 'ladder',
        label: 'The concentration ladder',
        type: 'screening',
        help: 'For the enhancer or the tonicity agent. The gellan ladder is NOT here — it belongs to “Gellan solutions: the ladder”, which is the one place in the app that holds it.',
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
        id: 'workingLevel',
        label: 'Level the formulation will use',
        type: 'number',
        unit: '% w/v',
        help: 'Published intranasal formulations use dodecyl maltoside at roughly 0.005 to 0.25 % w/v. Say whether yours sits above or below the critical micelle concentration you measured, because the two sides of that line are different formulations.',
      },
      {
        id: 'aboveCmc',
        label: 'Is the working level above the CMC?',
        type: 'select',
        options: ['Below the CMC', 'At the CMC', 'Above the CMC', 'Not yet decided'],
        help: 'Below it the enhancer acts as single molecules; above it there are micelles, which can hold drug and change both apparent solubility and release. This one answer changes how your release data must be interpreted.',
      },
      {
        id: 'gelEffect',
        label: 'Effect on gelation',
        type: 'select',
        options: ['No change', 'Gels sooner', 'Gels later', 'Weaker gel', 'Stops gelling'],
        dashboard: true,
        help: 'Add the enhancer to a gellan sol at the chosen rung and repeat the gelation test. A surfactant that quietly weakens the gel is the kind of thing found far too late, because the sol still looks and sprays the same.',
      },
      {
        id: 'gelEffectNote',
        label: 'What changed about the gel',
        type: 'longtext',
        help: 'Grade, time to gel and gel strength beside the enhancer-free control. Measured, not remembered.',
      },
      {
        id: 'solubilityEffect',
        label: 'Effect on drug solubility',
        type: 'number',
        unit: 'mg/mL',
        help: 'Drug solubility with the enhancer present, against the figure from Sumatriptan concentration. Above the CMC a surfactant can raise APPARENT solubility by holding drug in micelles — which is solubilisation, not dissolution, and it does not necessarily mean more drug crosses the mucosa.',
      },
      {
        id: 'haemolysis',
        label: 'Haemolysis against concentration',
        type: 'series',
        xLabel: 'Concentration',
        xUnit: '% w/v',
        unit: '% haemolysis',
        help: 'Red cells lysed by the enhancer, as a cheap stand-in for membrane damage. No published haemolysis or ciliotoxicity figure for dodecyl maltoside was found in the literature sweep for this app, so measuring it is a contribution rather than a repetition — and it must be reported as your own scale, with the positive and negative controls stated.',
      },
      {
        id: 'haemolysisControls',
        label: 'The two controls used',
        type: 'text',
        help: 'Water or a known surfactant for 100 %, and saline for 0 %. A haemolysis percentage without both is not a percentage of anything.',
      },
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
      {
        id: 'colour72',
        label: 'Colour at 0, 24 and 72 hours',
        type: 'text',
        help: 'Against the dark control, the same lighting each time. Sumatriptan in solution discolours before it fails an assay.',
      },
      {
        id: 'assayInterference',
        label: 'Interference with the assay',
        type: 'select',
        options: [
          'None at the working level',
          'Some, and corrected for',
          'Some, not yet corrected for',
          'Not tested',
        ],
        help: 'An excipient that absorbs at the same wavelength makes every content result too high, and nothing else in the record would show it.',
      },
      { id: 'foamMinutes', label: 'Time for the foam to collapse', type: 'number', unit: 'min' },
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
    order: 30.07,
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
        id: 'grades',
        label: 'Gelation grade at each dilution',
        type: 'screening',
        help: 'One row with mannitol and one without, so the two can be read side by side.',
      },
      { id: 'gelTime', label: 'Gelation time', type: 'replicates', unit: 's' },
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



  // ------------------------------------------------------------ stage 6
  {
    id: 'pre-compatibility',
    name: 'Chemical compatibility: the 8-week stress study',
    icon: '🧯',
    group: GROUP,
    description:
    'DOES AN EXCIPIENT DESTROY THE DRUG? A chemical question, answered over eight weeks at 40 \u00b0C and 75 % relative humidity. For whether the drug merely BINDS to the gellan, see Drug\u2013gellan binding and release. One-to-one mixtures, open and closed, at 40 °C and 75 % relative humidity, pulled at the start and at two, four and eight weeks, with a 25 °C comparator, a dry thermal arm, and drug-only and excipient-only controls stored alongside. DSC screens and HPLC confirms, because DSC alone over-flags interactions and published work has repeatedly used HPLC to overturn a DSC signal.',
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
      {
        id: 'dscEnthalpy',
        label: 'DSC: enthalpy of fusion in the mixture',
        type: 'number',
        unit: 'J/g',
        help: 'Compare against half the enthalpy of the drug alone in a 1:1 mixture, not against the whole of it, or every mixture looks as if it has lost half its crystallinity.',
      },
      {
        id: 'bandShift',
        label: 'FTIR: largest band shift',
        type: 'number',
        unit: 'cm⁻¹',
        help: 'Wavenumber in the mixture minus wavenumber in the pure drug. About 10 is the usual limit, and a number can be judged against it where a sentence cannot.',
      },
      { id: 'traces', label: 'Traces and chromatograms', type: 'files' },
      photos,
      notes,
      refs,
      verdict(['Compatible', 'A change DSC flagged but HPLC did not confirm', 'Incompatible']),
    ],
  },

  // ------------------------------------------------------------ stage 7
  // What the bottle and the pump take out of solution, and put into it.
  CONTAINER_SECTION,
  // The most regulated part of the chapter, and the one with a real trap in
  // it: the usual nasal preservative is a cation and gellan is an anion.
  MICRO_SECTION,
  {
    id: 'pre-irritation',
    name: 'Mucosal safety and irritation',
    icon: '🥚',
    group: GROUP,
    description:
      'Does this harm the lining of the nose? One section for the whole question, from the cheap screen to the real study \u2014 they used to be two sections asking it twice, and what actually differed between them was the stage, which is the first field below. The cheap end is the hen\u2019s egg membrane test, scored within about five minutes for haemorrhage, lysis and coagulation. The serious end is ciliary beat frequency on ex vivo mucosa, with recovery after washing, histology and cell viability: beat frequency is the measurement that matters for a nasal product, because a formulation that stops the cilia stops the nose clearing itself, and a surfactant enhancer is exactly the class of excipient that does it. The egg test cannot replace a mammalian irritation test and is unsuitable for sticky or pigmented samples; both limits belong in the thesis, not in a footnote.',
    titleField: 'label',
    dateField: 'date',
    showInProgress: true,
    order: 30.9,
    fields: [
      { id: 'label', label: 'Test', type: 'text', help: 'e.g. HET-CAM, gellan 0.5 % with 0.2 % DDM' },
      date,
      {
        id: 'stage',
        label: 'Which stage is this?',
        type: 'select',
        options: [
          'Screening a component or a rung',
          'The formulation itself',
          'Repeated exposure',
        ],
        dashboard: true,
        help: 'The only thing that really separated the two sections this one replaces. A screen on 0.5 % gellan with DDM answers a different question from a study on the finished product, and the answer to the first does not stand in for the second \u2014 but they belong in one place so the two can be read side by side.',
      },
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
      {
        id: 'arm',
        label: 'Group',
        type: 'select',
        options: [
          'Formulation',
          'Formulation without the enhancer',
          'Placebo',
          'Saline (negative control)',
          'Benzalkonium chloride (positive control)',
        ],
        help: 'The formulation WITHOUT the enhancer is the group that earns its keep: it is the only way to show whether any damage is the enhancer\u2019s doing or the polymer\u2019s, and it is the comparison a reviewer asks for.',
      },
      { id: 'tissue', label: 'Tissue or cells', type: 'text', help: 'e.g. sheep nasal mucosa, or the RPMI 2650 cell line' },
      { id: 'positive', label: 'Positive control', type: 'text', help: 'e.g. 0.1 M sodium hydroxide for the egg test, benzalkonium chloride for cilia' },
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
        id: 'baseline',
        label: 'Baseline beat frequency',
        type: 'replicates',
        unit: 'Hz',
        help: 'Measured on the same tissue before anything is applied. Everything below is a percentage of this, so a missing baseline makes the rest unreadable.',
      },
      {
        id: 'duringExposure',
        label: 'Beat frequency during exposure',
        type: 'series',
        xLabel: 'Time',
        xUnit: 'min',
        unit: '% of baseline',
        dashboard: true,
      },
      {
        id: 'afterWashing',
        label: 'Beat frequency after washing',
        type: 'series',
        xLabel: 'Time after washing',
        xUnit: 'min',
        unit: '% of baseline',
        help: 'The one that decides whether the effect matters. Cilia that slow during exposure and come back are a tolerable product; cilia that do not come back are not, and only this series tells the two apart.',
      },
      { id: 'recovered', label: 'Recovered within an hour', type: 'replicates', unit: '% of baseline' },
      { id: 'viability', label: 'Cell viability', type: 'replicates', unit: '% of untreated' },
      { id: 'repeated', label: 'Repeated exposure', type: 'longtext', help: 'How many exposures over how many days, and what happened. A migraine patient may dose repeatedly in one attack, so a single exposure is not the whole question.' },
      {
        id: 'integrity',
        label: 'Tissue integrity marker',
        type: 'text',
        help: 'A 2025 methods paper criticises ex vivo nasal work for variability and proposes thickness correction and fluorescein as an integrity marker. Citing that strengthens the methods chapter.',
      },
      {
        id: 'tissueThickness',
        label: 'Thickness of every piece mounted',
        type: 'replicates',
        unit: 'mm',
        help: 'The same paper asks for this beside the integrity marker: a thin piece lets more through, so an untracked thickness looks like an effect of the formulation.',
      },
      { id: 'histologyScore', label: 'Histology score, 0 normal to 3 severe', type: 'replicates' },
      { id: 'histologyNotes', label: 'What the sections showed', type: 'longtext', help: 'Cilia, epithelium, infiltrate, oedema. Scored blind if you can \u2014 and say in the thesis whether it was.' },
      { id: 'histology', label: 'Histology slides and images', type: 'files' },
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
  // The ranges the design of experiments starts from, dated.
  HANDOVER_SECTION,
  // Last of all: which candidates actually go through, decided by the app
  // from the quality attributes rather than typed in by hand.
  GATE_SECTION,
];

/**
 * The stages, in the order the work is done at the bench.
 *
 * Sorted on `order`, which each section carries, rather than trusting the
 * order they happen to be written in above: the list is authored in groups
 * for readability, and the two had drifted apart - "Materials as received"
 * was being shown fifth, after the gellan ladder and the pH work, when you
 * characterise what arrived before you make anything out of it.
 */
export const PREFORM_SECTIONS: SectionSchema[] = [...PREFORM_SECTIONS_UNSORTED].sort(
  (a, b) => a.order - b.order,
);
