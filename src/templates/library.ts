import type { FieldDef, SectionSchema } from '../core/types';
import { DEFAULT_SECTIONS } from './defaults';
import { PREFORM_SECTIONS } from './preform-sections';

// Ready-made sections you can add to the app at any time
// (Sections & fields → “Add a ready-made section”). Everything in them can be
// renamed, added to or removed afterwards.

const batch: FieldDef = { id: 'batch', label: 'Batch', type: 'link', linkTo: 'batches' };
const date: FieldDef = { id: 'date', label: 'Date', type: 'date' };
// Points at Experimental steps, not at the old "Methods & protocols".
// That section was a strict subset of this one - every one of its ten fields
// had a counterpart here - and the two sat one line apart under the same
// heading. An existing notebook keeps its records until the merge on the
// Sections screen moves them.
const method: FieldDef = { id: 'method', label: 'Method used', type: 'link', linkTo: 'procedures' };
const notes: FieldDef = { id: 'notes', label: 'Observations / notes', type: 'longtext' };
const photos: FieldDef = { id: 'photos', label: 'Photos', type: 'photos' };
const temp: FieldDef = { id: 'temperature', label: 'Test temperature', type: 'number', unit: '°C' };
/**
 * Where the method came from. The procedures carry their references, but the
 * RECORD did not, so a result could not say what it was measured against.
 */
const evalRef: FieldDef = {
  id: 'reference',
  label: 'Reference this method came from',
  type: 'link',
  linkTo: 'library',
};

/** Evaluation panels (section 7 of the thesis plan). */
export const EVALUATION_SECTIONS: SectionSchema[] = [
  {
    id: 'eval-feasibility',
    name: 'Incorporation trials',
    icon: '\u2697\ufe0f',
    group: 'Evaluation',
    description:
      'Putting the drug, the enhancer and the tonicity agent into the gellan solution: what dissolved, what clouded, what fell out, and how much drug the system will carry.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 69.5,
    fields: [
      { id: 'batchLabel', label: 'Trial', type: 'text', help: 'e.g. Gellan 0.5 % + sumatriptan 20 mg/mL' },
      batch,
      date,
      { id: 'added', label: 'What was added', type: 'text', help: 'e.g. sumatriptan succinate, DDM, mannitol' },
      { id: 'loading', label: 'Drug loading tried', type: 'number', unit: 'mg/mL', dashboard: true },
      { id: 'order', label: 'Order it was added in', type: 'text' },
      {
        id: 'result',
        label: 'What happened',
        type: 'select',
        options: ['Clear, stayed clear', 'Clear, clouded later', 'Hazy straight away', 'Gelled in the beaker', 'Precipitate / crystals', 'Phase separated'],
      },
      { id: 'whenSeen', label: 'When the change appeared', type: 'text', help: 'e.g. on standing 24 h at 4 \u00b0C' },
      { id: 'ph', label: 'pH after adding', type: 'replicates' },
      { id: 'values', label: 'Drug recovered by assay', type: 'replicates', unit: '% of what was added', dashboard: true },
      { id: 'viscosity', label: 'Viscosity after adding (25 \u00b0C)', type: 'replicates', unit: 'cP' },
      { id: 'osmolality', label: 'Osmolality', type: 'number', unit: 'mOsm/kg' },
      { id: 'temperature', label: 'Storage temperature', type: 'number', unit: '°C', help: 'The 14-day hold is run at 4, 25 and 40 °C; one entry per temperature.' },
      { id: 'ratio', label: 'Formulation : nasal fluid ratio', type: 'text', help: 'Write it as parts and give the actual volumes, e.g. 1:0.2 (1.0 mL and 0.2 mL).' },
      { id: 'stillGels', label: 'Still gels with nasal fluid', type: 'checkbox' },
      { id: 'verdict', label: 'Feasible?', type: 'select', options: ['Yes', 'Only with a change', 'No'] },
      { id: 'decision', label: 'What was decided, and why', type: 'longtext' },
      photos,
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-appearance',
    name: 'Appearance',
    icon: '👁️',
    group: 'Evaluation',
    description: 'Colour, clarity and homogeneity of each batch.',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 70,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text', help: 'e.g. F3 – day 0' },
      batch,
      date,
      { id: 'colour', label: 'Colour', type: 'text' },
      { id: 'clarity', label: 'Clarity', type: 'select', options: ['Clear', 'Slightly hazy', 'Hazy', 'Turbid', 'Opaque'] },
      { id: 'homogeneity', label: 'Homogeneity', type: 'select', options: ['Homogeneous', 'Slight separation', 'Separated', 'Lumps / aggregates'] },
      { id: 'odour', label: 'Odour', type: 'text' },
      { id: 'particles', label: 'Visible particles', type: 'checkbox' },
      { id: 'verdict', label: 'Result', type: 'select', options: ['Pass', 'Borderline', 'Fail'] },
      {
        id: 'container',
        label: 'Container and closure',
        type: 'longtext',
        help: 'The appearance test covers the pump and container as well as the liquid: the size and shape of the pump components and the texture inside the container, as an indication that the product is intact.',
      },
      {
        id: 'particulates',
        label: 'Particulate matter',
        type: 'replicates',
        help: 'Expected for solution nasal sprays, not only suspensions. Particulates come from manufacture, from the formulation and from the container, and levels can rise with time and temperature \u2014 so measure it on stability at least once rather than assume.',
      },
      { id: 'particulateMethod', label: 'How particulates were counted', type: 'text' },
      {
        id: 'colourTest',
        label: 'Quantitative colour test, if it has any colour',
        type: 'text',
        help: 'If the formulation is coloured at all, at the start or through degradation, a quantitative test with acceptance criteria is expected rather than a word in a notebook.',
      },
      photos,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-ph',
    name: 'pH',
    icon: '🧫',
    group: 'Evaluation',
    description: 'pH of each batch (nasal formulations are usually kept near pH 4.5–6.5).',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 71,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'values', label: 'pH readings', type: 'replicates', dashboard: true, help: 'Mean and SD are worked out for you' },
      temp,
      { id: 'instrument', label: 'pH meter / calibration', type: 'text' },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-viscosity',
    name: 'Viscosity',
    icon: '🍯',
    group: 'Evaluation',
    description: 'Viscosity before gelling (sol) and after gelling (gel).',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 74,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'state', label: 'State', type: 'select', options: ['Sol (25 °C)', 'Gel (34 °C)', 'Other'] },
      { id: 'values', label: 'Viscosity', type: 'replicates', unit: 'cP', dashboard: true },
      temp,
      { id: 'spindle', label: 'Spindle / geometry', type: 'text' },
      { id: 'speed', label: 'Speed', type: 'number', unit: 'rpm' },
      { id: 'shear', label: 'Shear rate', type: 'text', unit: 's⁻¹' },
      { id: 'profile', label: 'Viscosity vs shear rate', type: 'series', xLabel: 'Shear rate', xUnit: 's⁻¹', unit: 'cP' },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-mucoadhesion',
    name: 'Mucoadhesion',
    icon: '🧷',
    group: 'Evaluation',
    description: 'Force or work needed to detach the gel from mucosa / mucin.',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 75,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'values', label: 'Detachment force', type: 'replicates', unit: 'N', dashboard: true },
      { id: 'work', label: 'Work of adhesion', type: 'replicates', unit: 'mJ' },
      {
        id: 'contactArea',
        label: 'Contact area of the probe',
        type: 'number',
        unit: 'cm²',
        help: 'Force alone cannot be compared with a paper that used a different probe. With the area, force per unit area can be.',
      },
      {
        id: 'technique',
        label: 'Technique',
        type: 'select',
        options: ['Modified physical balance', 'Texture analyser', 'Mucin particle method', 'Falling liquid film', 'Other'],
      },
      { id: 'membrane', label: 'Mucosa / mucin used', type: 'text', help: 'e.g. sheep nasal mucosa, 1 % mucin' },
      { id: 'contact', label: 'Contact time', type: 'number', unit: 's' },
      method,
      notes,
      evalRef,
    ],
  },
  {
    // The one evaluation an in situ gel is FOR, and the app had nowhere to
    // record it. Everything else here measures a property; this measures the
    // claim: that the gel stays in the nose longer than a solution would.
    //
    // Three methods are offered because the literature uses three, and they
    // answer the question at different strengths. Gamma scintigraphy in a
    // live animal is the strongest and needs a facility most pharmacy
    // departments do not have. Retention on excised mucosa under a flow of
    // simulated nasal fluid is the usual laboratory substitute. Inferring
    // retention from how slowly drug reaches a perfusate is the weakest, and
    // is recorded as what it is.
    id: 'eval-residence',
    name: 'Nasal residence and retention',
    icon: '\u23f1\ufe0f',
    group: 'Evaluation',
    description:
      'How long the formulation stays where it was sprayed, against a plain solution control \u2014 the claim the whole in situ gel idea rests on.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 75.5,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      {
        id: 'approach',
        label: 'How retention was measured',
        type: 'select',
        options: [
          'Retention on excised mucosa under flow',
          'Gamma scintigraphy in a live animal',
          'Inferred from release into a perfusate',
          'Other',
        ],
        help:
          'These are not equal. Scintigraphy in a live animal measures residence directly and needs a '
          + 'facility most departments do not have. Retention on excised mucosa under flow is the usual '
          + 'laboratory substitute. Inferring it from a perfusate measures release and calls it '
          + 'retention, which an examiner may well question \u2014 say which you did and why.',
      },
      {
        id: 'control',
        label: 'What it is compared against',
        type: 'select',
        options: [
          'The drug solution without polymer',
          'A non-gelling formulation',
          'Another formulation in the design',
          'No control',
        ],
        help:
          'A retention number on its own says nothing. The claim is that the gel stays longer THAN '
          + 'something, so the control is the measurement.',
      },
      { id: 'tissue', label: 'Tissue or membrane', type: 'text', help: 'e.g. excised sheep nasal mucosa, mounted at an angle' },
      { id: 'angle', label: 'Angle of the mucosa', type: 'number', unit: '\u00b0', help: 'The tilt the tissue was held at. Gravity is part of what the formulation has to resist, and the angle changes the answer.' },
      { id: 'fluid', label: 'Washing fluid', type: 'text', help: 'e.g. simulated nasal fluid pH 6.4 at 34 \u00b0C' },
      { id: 'flow', label: 'Flow rate', type: 'number', unit: 'mL/min' },
      temp,
      {
        id: 'retained',
        label: 'Still retained',
        type: 'series',
        unit: '% of what was applied',
        xLabel: 'Time',
        xUnit: 'min',
        replicates: 3,
        dashboard: true,
        help:
          'The curve this section exists for. Record the control on its own record so the two can be '
          + 'compared as curves rather than as single numbers.',
      },
      {
        id: 'halfLife',
        label: 'Time until half of it had gone',
        type: 'number',
        unit: 'min',
        help: 'Read off the curve above. One number for the abstract, but the curve is the evidence.',
      },
      { id: 'clearance', label: 'Mucociliary transport time', type: 'replicates', unit: 'min', help: 'Where the method follows a marker along the tissue rather than measuring what is left behind.' },
      { id: 'marker', label: 'What was tracked', type: 'text', help: 'The drug itself, a dye, or a radiolabel. If it was not the drug, say why the marker follows the formulation.' },
      { id: 'ethics', label: 'Ethics approval reference', type: 'text' },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      photos,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-content',
    name: 'Drug content',
    icon: '💊',
    group: 'Evaluation',
    description: 'Assay of drug content, as a percentage of the label amount.',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 76,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'theoretical', label: 'Theoretical (label) content', type: 'number', unit: 'mg/mL' },
      { id: 'values', label: 'Drug content', type: 'replicates', unit: '% of label', dashboard: true },
      { id: 'absorbance', label: 'Absorbance readings', type: 'replicates' },
      { id: 'assay', label: 'Assay method', type: 'select', options: ['UV spectrophotometry', 'HPLC', 'Other'] },
      { id: 'wavelength', label: 'Wavelength', type: 'number', unit: 'nm' },
      { id: 'dilution', label: 'Dilution factor', type: 'number' },
      {
        id: 'stabilityIndicating',
        label: 'The method was shown to separate degradants from the parent',
        type: 'checkbox',
        help: 'Without this a drug content of 99 % means nothing: a degradant hiding under the parent peak is counted as drug. This is the line that separates an assay from a stability-indicating assay.',
      },
      {
        id: 'largestImpurity',
        label: 'Largest individual degradation product',
        type: 'number',
        unit: '% area',
        help: 'Criteria are expected for individual as well as total degradants, and every related impurity at 0.1 % or more should be named in the specification.',
      },
      { id: 'totalImpurities', label: 'Total degradation products', type: 'number', unit: '% area' },
      {
        id: 'specifiedImpurities',
        label: 'Degradants at 0.1 % or more, named',
        type: 'longtext',
        help: 'Name each one with its relative retention time. Identified or not, anything at or above 0.1 % belongs in the specification. ICH Q3B gives the identification and qualification thresholds.',
      },
      {
        // The assay this section records is the one the whole stability study
        // leans on, so its validation belongs beside it rather than in a
        // notes box.
        id: 'validation',
        label: 'Method validation (ICH Q2)',
        type: 'validation',
        help: 'Accuracy, repeatability and intermediate precision, specificity against the formulation itself, system suitability and the quantitation limit.',
      },
      {
        id: 'massBalance',
        label: 'Mass balance',
        type: 'number',
        unit: '%',
        help: 'Assay plus degradants. If the drug has fallen 8 % and the degradants account for only 2 %, something is unaccounted for: adsorbed onto the container, lost to the polymer, or invisible to this method.',
      },
      {
        id: 'preservativeAssay',
        label: 'Preservative content',
        type: 'replicates',
        unit: '% of label',
        help: 'The CHEMICAL amount of preservative present, which is a different test from the challenge in the microbiology chapter. Criteria are expected at release and through shelf life, because a preservative can adsorb onto the polymer and leave the product unprotected while the release result still looks fine.',
      },
      {
        id: 'netContent',
        label: 'Net content (minimum fill)',
        type: 'replicates',
        unit: 'g',
        help: 'How much formulation is actually in the container. USP <755> Minimum Fill gives the procedure. It is a weighing, and it is easy to leave out of an academic project.',
      },
      {
        id: 'calibration',
        label: 'Calibration record this was read against',
        type: 'link',
        linkTo: 'uv',
        help: 'A concentration is only as good as the curve behind it. Linking the record makes the number traceable instead of asking a reader to take it on trust.',
      },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-release',
    name: 'In vitro release',
    icon: '📉',
    group: 'Evaluation',
    description: 'Cumulative drug release over time (for kinetic analysis).',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 77,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      {
        id: 'profile',
        label: 'Cumulative release',
        type: 'series',
        xLabel: 'Time',
        xUnit: 'h',
        unit: '% released',
        dashboard: true,
        help: 'One row per time point; add replicate columns for repeated runs',
      },
      { id: 'medium', label: 'Release medium', type: 'text', help: 'e.g. simulated nasal fluid pH 6.4' },
      { id: 'volume', label: 'Medium volume', type: 'number', unit: 'mL' },
      { id: 'membrane', label: 'Membrane', type: 'text', help: 'e.g. dialysis membrane, MWCO 12 kDa' },
      temp,
      { id: 'speed', label: 'Stirring speed', type: 'number', unit: 'rpm' },
      { id: 'apparatus', label: 'Apparatus', type: 'select', options: ['Franz diffusion cell', 'Dialysis bag', 'USP apparatus', 'Other'] },
      { id: 'dose', label: 'Dose applied', type: 'number', unit: 'mg' },
      {
        id: 'massBalance',
        label: 'Mass balance',
        type: 'number',
        unit: '%',
        help: 'Released, plus what is left in the donor, plus what the membrane held, against the dose applied. The acceptance is 95-105 %.',
      },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-permeation',
    name: 'Ex vivo permeation',
    icon: '🫙',
    group: 'Evaluation',
    description: 'Drug permeated through nasal mucosa over time, with flux.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 78,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      {
        id: 'profile',
        label: 'Cumulative amount permeated',
        type: 'series',
        xLabel: 'Time',
        xUnit: 'h',
        unit: 'µg/cm²',
        dashboard: true,
      },
      { id: 'tissue', label: 'Tissue / membrane', type: 'text', help: 'e.g. sheep nasal mucosa' },
      { id: 'area', label: 'Diffusion area', type: 'number', unit: 'cm²' },
      { id: 'receptor', label: 'Receptor medium', type: 'text' },
      temp,
      { id: 'flux', label: 'Steady-state flux', type: 'number', unit: 'µg/cm²/h' },
      { id: 'kp', label: 'Permeability coefficient', type: 'number', unit: 'cm/h' },
      { id: 'lag', label: 'Lag time', type: 'number', unit: 'h' },
      {
        id: 'enhancement',
        label: 'Enhancement ratio',
        type: 'number',
        dashboard: true,
        help: 'Steady-state flux with the enhancer divided by the flux without it. This is the comparison the permeation chapter rests on.',
      },
      {
        id: 'massBalance',
        label: 'Mass balance',
        type: 'number',
        unit: '%',
        help: 'Permeated, plus donor residue, plus what the tissue held, plus the surface rinse, against the dose. The acceptance is 85-115 %.',
      },
      /* Ex vivo nasal work varies most because the tissue varies. A flux from a
         piece whose thickness was never measured, or whose barrier was never
         shown to be intact, is not a measurement of the formulation. */
      { id: 'thickness', label: 'Thickness of each piece', type: 'replicates', unit: 'mm' },
      {
        id: 'integrity',
        label: 'Barrier integrity before dosing',
        type: 'select',
        options: ['Confirmed', 'Failed, piece discarded', 'Not checked'],
        help: 'Shown before any drug goes on, by electrical resistance or a marker that should not cross.',
      },
      { id: 'ethics', label: 'Ethics approval reference', type: 'text' },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-sol-gel',
    name: 'Ion-triggered gelation',
    icon: '🧂',
    group: 'Evaluation',
    description: 'The cation concentration at which the gellan solution sets, and how strong the gel is.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 72.5,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      {
        id: 'values',
        label: 'Critical cation concentration',
        type: 'replicates',
        unit: 'mM Ca²⁺',
        dashboard: true,
      },
      {
        id: 'sweep',
        label: 'G′ against cation concentration',
        type: 'series',
        xLabel: 'Calcium',
        xUnit: 'mM',
        unit: 'Pa',
      },
      { id: 'crossover', label: 'G′/G″ crossover', type: 'number', unit: 'mM Ca²⁺' },
      {
        id: 'grade',
        label: 'Grade by eye (0-4)',
        type: 'select',
        options: [
          '0 flows freely',
          '1 viscous flow, still runs down the glass',
          '2 slow creep, moves within 30 s at 90 degrees',
          '3 no flow within 30 s at 90 degrees - this is a gel',
          '4 stiff gel, holds its own shape',
        ],
        help: 'The tube-inversion grade, beside the instrument reading. Three procedures write it here.',
      },
      { id: 'ph', label: 'pH through the titration', type: 'replicates', help: 'The acceptance asks for pH unchanged from start to end; record it so that can be shown.' },
      { id: 'strength', label: 'Gel strength after the trigger', type: 'replicates', unit: 'Pa' },
      { id: 'ratio', label: 'Formulation : nasal fluid ratio', type: 'text', help: 'e.g. 1 part formulation to 0.2 parts simulated nasal fluid' },
      { id: 'cation', label: 'Cation used', type: 'select', options: ['Calcium chloride', 'Simulated nasal fluid', 'Sodium chloride', 'Other'] },
      temp,
      {
        id: 'technique',
        label: 'Technique',
        type: 'select',
        options: ['Rheometer (crossover G′/G″)', 'Tube inversion', 'Visual', 'Other'],
      },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      photos,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-rheology',
    name: 'Rheology',
    icon: '🌊',
    group: 'Evaluation',
    description: 'Flow curves, yield stress, shear thinning, thixotropy and the oscillatory moduli.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 74.5,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'state', label: 'Measured', type: 'select', options: ['Before the trigger (as sprayed)', 'After the trigger (gelled)', 'Both'] },
      {
        id: 'flow',
        label: 'Flow curve: stress against shear rate',
        type: 'series',
        xLabel: 'Shear rate',
        xUnit: '1/s',
        unit: 'Pa',
      },
      { id: 'model', label: 'Best-fitting model', type: 'select', options: ['Newtonian', 'Power law', 'Bingham', 'Herschel-Bulkley', 'Casson'] },
      { id: 'yieldStress', label: 'Yield stress', type: 'number', unit: 'Pa' },
      { id: 'consistency', label: 'Consistency index K', type: 'number', unit: 'Pa·sⁿ' },
      { id: 'flowIndex', label: 'Flow behaviour index n', type: 'number', dashboard: true },
      { id: 'etaLow', label: 'Viscosity at the resting shear rate', type: 'replicates', unit: 'Pa·s' },
      { id: 'etaHigh', label: 'Viscosity at the device shear rate', type: 'replicates', unit: 'Pa·s' },
      { id: 'loop', label: 'Hysteresis loop area', type: 'number', unit: 'Pa/s' },
      { id: 'recovery', label: 'Structure recovered after shearing', type: 'replicates', unit: '%' },
      { id: 'gPrime', label: 'G′ in the linear region', type: 'number', unit: 'Pa' },
      { id: 'tanDelta', label: 'tan δ', type: 'number' },
      { id: 'geometry', label: 'Geometry and gap', type: 'text', help: 'e.g. 40 mm 1° cone, 0.1 mm gap' },
      temp,
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-spray',
    name: 'Spray performance and dose uniformity',
    icon: '💨',
    group: 'Evaluation',
    description:
      'Shot weight, droplet size, spray pattern and plume geometry through the real device, and how much DRUG each spray actually delivers.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 78.3,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'device', label: 'Device', type: 'text', help: 'Manufacturer, pump reference, metered volume, actuator orifice' },
      { id: 'priming', label: 'Priming actuations', type: 'number' },
      { id: 'distance', label: 'Measurement distance', type: 'number', unit: 'cm' },
      { id: 'shotWeight', label: 'Shot weight', type: 'replicates', unit: 'mg', dashboard: true },
      { id: 'dose', label: 'Dose per actuation', type: 'number', unit: 'mg' },
      {
        id: 'uniformity',
        label: 'Spray content uniformity',
        type: 'scu',
        help:
          'How much DRUG comes out, spray by spray, from the beginning and the end of ten containers. '
          + 'Shot weight above says how much LIQUID the pump throws; this says how much of the dose '
          + 'is in it, and it is the measurement behind the delivered-dose attribute in your QbD work. '
          + 'The panel lays the containers out, judges the tiered rule and offers the second tier when '
          + 'it applies. It stores no verdict.',
      },
      { id: 'dv10', label: 'Dv10', type: 'number', unit: 'µm' },
      { id: 'dv50', label: 'Dv50', type: 'number', unit: 'µm', dashboard: true },
      { id: 'dv90', label: 'Dv90', type: 'number', unit: 'µm' },
      { id: 'span', label: 'Span', type: 'number' },
      { id: 'fines', label: 'Volume fraction below 10 µm', type: 'number', unit: '%' },
      { id: 'ovality', label: 'Ovality ratio (Dmax/Dmin)', type: 'replicates' },
      { id: 'plume', label: 'Plume angle', type: 'number', unit: '°' },
      { id: 'clogging', label: 'First shot after standing', type: 'longtext', help: 'What happened after 24 h, 72 h and a week without actuating' },
      temp,
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      photos,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-cast',
    name: 'Nasal cast deposition',
    icon: '👃',
    group: 'Evaluation',
    description: 'Where the spray lands in a 3D nasal cast, region by region.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 78.5,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      { id: 'cast', label: 'Cast', type: 'text', help: 'Where the anatomy came from, how it was printed, which sections it separates into' },
      { id: 'geometry', label: 'Administration geometry', type: 'text', help: 'Head angle, insertion depth, device angle' },
      { id: 'flow', label: 'Inspiratory flow', type: 'number', unit: 'L/min' },
      { id: 'actuations', label: 'Actuations delivered', type: 'number' },
      { id: 'vestibule', label: 'Nostril and vestibule', type: 'replicates', unit: '% of recovered' },
      { id: 'valve', label: 'Nasal valve', type: 'replicates', unit: '% of recovered' },
      { id: 'lower', label: 'Lower turbinate', type: 'replicates', unit: '% of recovered' },
      { id: 'middle', label: 'Middle turbinate', type: 'replicates', unit: '% of recovered' },
      { id: 'upper', label: 'Upper turbinate and olfactory region', type: 'replicates', unit: '% of recovered', dashboard: true },
      { id: 'nasopharynx', label: 'Nasopharynx (ran through)', type: 'replicates', unit: '% of recovered' },
      { id: 'runout', label: 'Ran out of the nostril', type: 'replicates', unit: '% of dose' },
      { id: 'upperLower', label: 'Upper-to-lower ratio', type: 'number', dashboard: true },
      { id: 'balance', label: 'Mass balance', type: 'number', unit: '% of dose delivered' },
      { id: 'recovery', label: 'Extraction recovery demonstrated', type: 'number', unit: '%' },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      photos,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-invivo',
    name: 'In vivo pharmacokinetics',
    icon: '🐀',
    group: 'Evaluation',
    description: 'Plasma and brain profiles after intranasal and intravenous dosing, with bioavailability, DTE and DTP.',
    titleField: 'batchLabel',
    dateField: 'date',
    showInProgress: true,
    order: 78.9,
    fields: [
      { id: 'batchLabel', label: 'Group', type: 'text', help: 'e.g. Intranasal gel with DDM' },
      batch,
      date,
      { id: 'route', label: 'Route', type: 'select', options: ['Intranasal', 'Intravenous', 'Other'] },
      { id: 'species', label: 'Species and strain', type: 'text', help: 'e.g. male Wistar rat, 220–250 g' },
      { id: 'animals', label: 'Animals in the group', type: 'number' },
      { id: 'doseAmount', label: 'Dose', type: 'number', unit: 'mg/kg' },
      { id: 'volume', label: 'Volume per nostril', type: 'number', unit: 'µL' },
      {
        id: 'plasma',
        label: 'Plasma concentration',
        type: 'series',
        xLabel: 'Time',
        xUnit: 'h',
        unit: 'ng/mL',
        dashboard: true,
      },
      {
        id: 'brain',
        label: 'Brain concentration',
        type: 'series',
        xLabel: 'Time',
        xUnit: 'h',
        unit: 'ng/g',
      },
      { id: 'cmax', label: 'Cmax', type: 'number', unit: 'ng/mL' },
      { id: 'tmax', label: 'Tmax', type: 'number', unit: 'h' },
      { id: 'auc', label: 'AUC0–∞', type: 'number', unit: 'ng·h/mL' },
      { id: 'halfLife', label: 'Half-life', type: 'number', unit: 'h' },
      { id: 'bioavailability', label: 'Absolute bioavailability', type: 'number', unit: '%', dashboard: true },
      { id: 'dte', label: 'Drug targeting efficiency (DTE)', type: 'number', unit: '%' },
      { id: 'dtp', label: 'Direct transport percentage (DTP)', type: 'number', unit: '%' },
      {
        id: 'lloq',
        label: 'Lower limit of quantification',
        type: 'number',
        unit: 'ng/mL',
        help: 'As a number of its own, not only inside the method description: every reading below it has to be reported differently.',
      },
      {
        id: 'aucExtrap',
        label: 'AUC obtained by extrapolation',
        type: 'number',
        unit: '%',
        help: 'The part of AUC0-∞ that comes from extrapolating the tail. Above about 20 % the sampling did not run long enough.',
      },
      { id: 'mucosa', label: 'Drug retained in nasal mucosa', type: 'replicates', unit: 'µg/g' },
      { id: 'assay', label: 'Bioanalytical method', type: 'text', help: 'What it is, and its lower limit of quantification' },
      { id: 'welfare', label: 'Welfare observations', type: 'longtext', help: 'Weight, behaviour, nasal discharge, sneezing, any sign of irritation' },
      { id: 'ethics', label: 'Ethics approval reference', type: 'text' },
      { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
      method,
      notes,
      evalRef,
    ],
  },
  {
    id: 'eval-stability',
    name: 'Stability',
    icon: '📦',
    group: 'Evaluation',
    description: 'Storage studies: how the batch behaves over time at set conditions.',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 79,
    fields: [
      { id: 'batchLabel', label: 'Sample', type: 'text' },
      batch,
      date,
      {
        id: 'condition',
        label: 'Storage condition',
        type: 'select',
        options: ['4 ± 2 °C', '25 ± 2 °C / 60 ± 5 % RH', '30 ± 2 °C / 65 ± 5 % RH', '40 ± 2 °C / 75 ± 5 % RH', 'Other'],
      },
      { id: 'timepoint', label: 'Time point', type: 'number', unit: 'months' },
      { id: 'appearance', label: 'Appearance', type: 'text' },
      { id: 'ph', label: 'pH', type: 'replicates' },
      { id: 'content', label: 'Drug content', type: 'replicates', unit: '% of initial', dashboard: true },
      { id: 'viscosity', label: 'Viscosity', type: 'replicates', unit: 'cP' },
      {
        id: 'orientation',
        label: 'Storage orientation',
        type: 'select',
        options: ['Upright', 'Inverted', 'Horizontal'],
        help: 'Not a detail: the seal has a different job in each orientation, so upright AND inverted, or upright and horizontal, are both expected. Upright alone is the arrangement that hides a leak.',
      },
      {
        id: 'weightLoss',
        label: 'Weight loss',
        type: 'replicates',
        unit: '%',
        help: 'How you find out whether the container closure actually seals. Weigh the same containers at every pull.',
      },
      { id: 'preservativeOverTime', label: 'Preservative content', type: 'replicates', unit: '% of label' },
      {
        id: 'leachables',
        label: 'Leachables',
        type: 'longtext',
        help: 'Compounds leaching out of the plastic or rubber into the formulation. Nitrosamines, monomers, plasticisers, accelerators, antioxidants and vulcanising agents are the examples given.',
      },
      {
        id: 'stillGels',
        label: 'Still gels with nasal fluid',
        type: 'checkbox',
        help: 'The stability question that matters for THIS dosage form. A gellan gel has no gelation temperature to track, so what you follow over time is whether it still sets when it meets nasal fluid.',
      },
      { id: 'gelTimeAfter', label: 'Time to gel, after storage', type: 'replicates', unit: 's' },
      {
        id: 'gelStrength',
        label: 'Gel strength, after storage',
        type: 'replicates',
        help: 'The acceptance asks for strength inside the agreed band, which needs the number, not only that it still gels.',
      },
      {
        id: 'shotWeight',
        label: 'Shot weight, after storage',
        type: 'replicates',
        unit: 'mg',
        help: 'The acceptance is within 10 % of time zero. A formulation thickening in its bottle shows up here first.',
      },
      { id: 'contentOverTime', label: 'Drug content over time', type: 'series', xLabel: 'Time', xUnit: 'months', unit: '% of initial' },
      {
        id: 'plan',
        label: 'Plan of time points',
        type: 'schedule',
        help: 'Press “Make a whole plan at once” and pick the ICH set. Each pull date then appears on the Today screen when it falls due.',
      },
      photos,
      notes,
      evalRef,
    ],
  },
];

/** Experimental design (section 5). Runs are entered as a measurement table. */
export const DESIGN_SECTION: SectionSchema = {
  id: 'design',
  name: 'Experimental design',
  icon: '🧮',
  // The design belongs with the batches it calls for and the analysis of
  // what they measured, which is the DoE chapter. Quality by Design still
  // links to it, because a design space is a QbD idea, but one chapter has
  // to own the records.
  group: 'Analysis',
  description: 'Factors, levels and runs: screening designs, Box-Behnken and central composite, and mixture designs.',
  titleField: 'name',
  dateField: 'date',
  order: 50,
  fields: [
    { id: 'name', label: 'Design name', type: 'text', help: 'e.g. Box-Behnken for gellan / DDM / mannitol' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'aim', label: 'Aim', type: 'text', help: 'e.g. optimise gelation temperature and release' },
    {
      id: 'design',
      label: 'Design, factors and runs',
      type: 'design',
      help: 'Pick a screening, optimisation or mixture design, add your factors and levels, then generate the run table and type the results in',
    },
    { id: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Done'] },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

/** Step-by-step experimental procedures, written from the literature (section 4). */
export const PROCEDURE_SECTION: SectionSchema = {
  id: 'procedures',
  group: 'Methods',
  name: 'Experimental steps',
  icon: '🧾',
  description: 'Detailed procedures taken from the literature: steps, settings, decision gates and acceptance criteria.',
  titleField: 'name',
  dateField: 'date',
  showInProgress: true,
  order: 45,
  fields: [
    { id: 'name', label: 'Procedure', type: 'text', help: 'e.g. Preparation of the sumatriptan / gellan / DDM in situ gel' },
    { id: 'stage', label: 'Stage', type: 'select', options: ['Preformulation', 'Formulation', 'Evaluation', 'Stability', 'Quality by Design', 'Other'] },
    { id: 'version', label: 'Version', type: 'text', help: 'e.g. v1.0' },
    { id: 'date', label: 'Date written', type: 'date' },
    { id: 'status', label: 'Status', type: 'select', options: ['Draft', 'In progress', 'In use', 'Superseded'] },
    { id: 'reference', label: 'Main reference', type: 'link', linkTo: 'library', help: 'The paper this procedure follows' },
    { id: 'basedOn', label: 'Based on these references', type: 'longtext', help: 'The papers this method is built on, one per line' },
    { id: 'otherRefs', label: 'Other references', type: 'longtext', help: 'One per line' },
    { id: 'objective', label: 'Objective', type: 'longtext', help: 'What this procedure is for' },
    { id: 'scope', label: 'Scope and samples', type: 'longtext' },
    { id: 'materials', label: 'Materials', type: 'longtext', help: 'One per line, with grade and supplier' },
    { id: 'equipment', label: 'Equipment and settings', type: 'longtext' },
    { id: 'critical', label: 'Critical parameters', type: 'longtext', help: 'What must be controlled, and within which range' },
    { id: 'steps', label: 'Step-by-step procedure', type: 'steps', help: 'Each step with its settings, whether it is critical, and the decision gate before the next step' },
    { id: 'acceptance', label: 'Acceptance criteria', type: 'longtext', help: 'What a successful run looks like' },
    { id: 'calculations', label: 'Calculations', type: 'longtext', help: 'Formulas used to work out the result' },
    { id: 'safety', label: 'Safety and waste', type: 'longtext' },
    { id: 'troubleshooting', label: 'Troubleshooting', type: 'longtext', help: 'What to do when it goes wrong' },
    { id: 'files', label: 'Files', type: 'files' },
    { id: 'photos', label: 'Photos', type: 'photos' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

/** Quality by Design: targets from the literature, checked against your results (section 5). */
export const QBD_SECTION: SectionSchema = {
  id: 'qbd',
  name: 'My QbD records',
  icon: '🎯',
  description:
    'Your own entries against the chapter: an attribute you are tracking, the limits you set for it, and the risk scores you gave.',
  titleField: 'name',
  dateField: 'date',
  order: 46,
  group: 'Quality by Design',
  fields: [
    { id: 'name', label: 'Title', type: 'text', help: 'e.g. Target product profile of the intranasal in situ gel' },
    { id: 'element', label: 'Element', type: 'select', options: ['QTPP', 'Critical quality attributes', 'Material attributes', 'Process parameters', 'Risk assessment', 'Control strategy'] },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'aim', label: 'Objective of the product', type: 'longtext', help: 'What the formulation has to achieve for the patient' },
    { id: 'criteria', label: 'Quality targets', type: 'criteria', help: 'Each attribute, its limits, where the result is measured and the reference it comes from' },
    { id: 'fmea', label: 'Risk assessment (fishbone and FMEA)', type: 'risk', help: 'Every cause of variation, scored for severity, likelihood and how easily it would be noticed, then scored again once you have a control' },
    { id: 'risk', label: 'Risk notes', type: 'longtext', help: 'Anything the scored table does not capture: the discussion, the assumptions, what changed and when' },
    { id: 'control', label: 'Control strategy', type: 'longtext', help: 'How each risk is controlled during preparation' },
    { id: 'justification', label: 'Justification and references', type: 'longtext' },
    { id: 'files', label: 'Files', type: 'files' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

/** Supervisor conversation (notes, files, pictures and voice notes). */
export const SUPERVISOR_SECTION: SectionSchema = {
  id: 'supervisor',
  group: 'Supervision',
  name: 'Supervisor',
  icon: '💬',
  description: 'A conversation log with your supervisor: notes, files, pictures and voice notes, kept on your device.',
  titleField: 'text',
  dateField: 'date',
  order: 95,
  fields: [
    { id: 'who', label: 'From', type: 'select', options: ['Me', 'Supervisor'] },
    { id: 'text', label: 'Message', type: 'longtext' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'time', label: 'Time', type: 'text', help: 'e.g. 14:05' },
    { id: 'photos', label: 'Pictures', type: 'photos' },
    { id: 'files', label: 'Files', type: 'files' },
    { id: 'voice', label: 'Voice notes', type: 'files' },
    { id: 'topic', label: 'Topic', type: 'tags' },
    {
      id: 'kind',
      label: 'What this message is',
      type: 'select',
      options: ['Message', 'Question', 'Decision', 'Action'],
      help: 'Marking the decisions makes them easy to find again when you write the thesis up',
    },
    { id: 'needsReply', label: 'Needs a reply', type: 'checkbox' },
    { id: 'starred', label: 'Starred', type: 'checkbox', help: 'Your own marker; it is never sent to the other person' },
    { id: 'replyTo', label: 'In reply to', type: 'link', linkTo: 'supervisor' },
  ],
};

/** Everything that can be added from the library, including the starting sections. */

/**
 * The characterisation package: one entry per technique, per material.
 *
 * Each Characterisation field carries the published values for its technique,
 * with the source and the conditions beside every one, and judges a reading
 * against them - while saying plainly that the comparison that settles
 * identity is against your own reference standard, not against a paper.
 */
export const CHARACTERISATION_SECTION: SectionSchema = {
  id: 'characterisation',
  group: 'Evaluation',
  name: 'Characterisation package',
  icon: '\u{1F50E}',
  description:
    'UV, HPLC, FTIR, DSC, XRD, laser diffraction and the rest: what you measured, against what is published, with the source beside every expected value.',
  titleField: 'name',
  dateField: 'date',
  order: 18,
  fields: [
    { id: 'name', label: 'Title', type: 'text', help: 'e.g. FTIR of sumatriptan, gellan and the physical mixture' },
    { id: 'material', label: 'What was characterised', type: 'text', help: 'The drug as received, an excipient, a physical mixture, or a formulation batch' },
    { id: 'batch', label: 'Batch', type: 'link', linkTo: 'batches' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'instrument', label: 'Instrument and settings', type: 'longtext', help: 'Make, model, and every setting that would change the answer: solvent, heating rate, pan, scan range, slit' },
    { id: 'result', label: 'Measurement against the published values', type: 'characterisation' },
    { id: 'spectra', label: 'Spectra and thermograms', type: 'files' },
    { id: 'interpretation', label: 'What you conclude, and why', type: 'longtext', help: 'In your own words. The app says whether a reading is consistent with the literature; only you can say what that means for this formulation.' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};


/**
 * UV and calibration: its own section, because the assay underpins every
 * number in the thesis and nothing else can be trusted until it is settled.
 *
 * One entry per medium. Scan, record the wavelength you FOUND, build the
 * curve in that medium, and read the placebo alongside it.
 */
export const UV_SECTION: SectionSchema = {
  id: 'uv',
  // Named so that the tab strip does not read "UV and calibration | UV and
  // calibration": the hub carries that name, and this is the list of entries
  // inside it.
  name: 'Calibration records',
  icon: '\u{1F4C8}',
  description:
    'One calibration per medium: the wavelength you scanned, the standards, the line and its equation, and the placebo that says whether you can use that wavelength at all.',
  titleField: 'name',
  dateField: 'date',
  order: 12,
  group: 'UV and calibration',
  fields: [
    {
      id: 'name',
      label: 'What this curve is',
      type: 'text',
      help: 'Name it by the medium and the wavelength, e.g. "Water, 282 nm" - you will make several and they are easy to confuse',
    },
    { id: 'date', label: 'Date', type: 'date' },
    {
      id: 'curve',
      label: 'The calibration',
      type: 'calibration',
      help: 'Type the concentrations and the absorbance readings; the line, the equation, r squared, the graph and the checks are worked out as you go',
      dashboard: true,
    },
    {
      id: 'scan',
      label: 'The scan it came from',
      type: 'files',
      help: 'The full 200-400 nm scan of drug, medium and placebo. This is the evidence for the wavelength you chose',
    },
    {
      id: 'instrument',
      label: 'Instrument and cuvette',
      type: 'text',
      help: 'Make, model and path length. A result is not reproducible without it',
    },
    {
      id: 'lambdaMax',
      label: 'λmax found on the scan',
      type: 'number',
      unit: 'nm',
      help: 'The acceptance is within 2 nm of the published value for that medium, and that needs the measured number beside the scan',
    },
    {
      id: 'filterRecovery',
      label: 'Recovery after filtration',
      type: 'replicates',
      unit: '%',
      help: 'Filtered against unfiltered, with the enhancer present. A filter that holds drug back quietly biases every assay after it',
    },
    {
      id: 'stock',
      label: 'How the stock was made',
      type: 'longtext',
      help: 'What you weighed, into what volume, as salt or as base, and the lot number of the drug',
    },
    {
      // The ICH Q2 validation engine existed, was tested, and had nowhere to
      // live: no section shipped with this field, so a validation could only
      // be recorded by adding the field by hand. The UV method is validated
      // once and relied on by every assay afterwards, so it belongs here.
      id: 'validation',
      label: 'Method validation (ICH Q2)',
      type: 'validation',
      help: 'Accuracy from recovery at three levels, repeatability and intermediate precision, specificity against the real placebo, and the quantitation limit. Each is judged against limits you set.',
    },
    {
      id: 'status',
      label: 'Status',
      type: 'select',
      options: ['Planned', 'Scanned', 'Curve built', 'Accepted', 'Rejected'],
    },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

export function templateLibrary(): SectionSchema[] {
  return [
    ...DEFAULT_SECTIONS,
    PROCEDURE_SECTION,
    QBD_SECTION,
    UV_SECTION,
    SUPERVISOR_SECTION,
    DESIGN_SECTION,
    ...PREFORM_SECTIONS,
    CHARACTERISATION_SECTION,
    ...EVALUATION_SECTIONS,
  ];
}
