/**
 * THE OTHER TWO GATES.
 *
 * A formulation study has three moments where work either continues or
 * stops, and until now the app only knew about the first. The other two were
 * happening anyway — every student makes them — but in their head, after the
 * data, with no record of what the limit was before the result arrived.
 *
 *   GATE ONE   pre-gate      which candidates are worth making design
 *                            batches of.           (preformulation → design)
 *   GATE TWO   doe-gate      which design batches are fit to carry into the
 *                            full evaluation.      (made → measured)
 *   GATE THREE opt-gate      whether the optimum the model predicted is
 *                            real.                 (modelled → confirmed)
 *
 * All three run on the SAME engine, the same `gate` field and the same rule:
 * nothing stores a verdict, nothing lets you type one, and a critical
 * attribute with no limit leaves the gate undecided rather than letting it
 * through. Changing a measurement re-decides the gate, on screen and in every
 * report, which is the only way a gate can be evidence rather than a
 * recollection.
 *
 * WHY GATE TWO EXISTS AT ALL
 *
 * The full evaluation panel — rheology, release, permeation, mucoadhesion,
 * cast deposition, stability — is months of work per batch. A design of nine
 * batches where two separated overnight and one will not spray does not need
 * twenty-seven of those months. Deciding that deliberately, against limits
 * written beforehand, is the difference between focusing the study and
 * quietly dropping the batches that looked bad.
 *
 * A batch rejected here is still a result. The gate asks for the reason and
 * keeps it, because "F7 phase-separated within 24 h at 0.9 % gellan" is a
 * finding about the design space, and it belongs in Chapter Four.
 *
 * WHY GATE THREE IS NOT A FOURTH TABLE OF THE SAME THING
 *
 * The optimiser will always return an optimum. It returns one from a model
 * fitted to nine points, and the model does not know whether it is
 * extrapolating, whether the responses were measured well, or whether the
 * point it chose can actually be made. The only thing that settles it is
 * making that formulation and measuring it. Gate three is where the
 * predicted value and the observed value are put side by side, with the
 * prediction interval, before anyone writes the word "optimised".
 */

import type { FieldDef, SectionSchema } from '../core/types';

const limitsFirst: FieldDef = {
  id: 'limitsFirst',
  label: 'The limits were set before the measurements',
  type: 'checkbox',
  help: 'Setting a limit after seeing the result is the commonest way a gate stops being one — the limit quietly becomes whatever the batch achieved. The app cannot stop you; it can only ask, and record your answer.',
};

const whereFrom: FieldDef = {
  id: 'whereFrom',
  label: 'Where each measurement came from',
  type: 'longtext',
  help: 'The section and the record each number was copied from. This is the field that turns the gate from an assertion into evidence a reader can follow back.',
};

const supervisor: FieldDef = {
  id: 'supervisor',
  label: 'Agreed with the supervisor',
  type: 'checkbox',
  help: 'Stopping work on something is a decision with consequences for the whole study. Agree it with someone before you stop.',
};

/* ------------------------------------------------------------- gate two */

export const DOE_GATE_SECTION: SectionSchema = {
  id: 'doe-gate',
  name: 'Gate 2: which batches go into full evaluation',
  icon: '🚦',
  group: 'Formulation batches',
  description:
    'One record per design batch. The full evaluation panel is months of work per batch, so this is where you decide — against limits written before the measurements — which batches earn it. A batch that fails here is not a failure of the study: it is a point on the edge of your design space, and the reason it failed belongs in the discussion. Nothing here lets you type a verdict; change a number and the decision changes with it.',
  titleField: 'batch',
  dateField: 'date',
  showInProgress: true,
  order: 46,
  fields: [
    {
      id: 'batch',
      label: 'The batch',
      type: 'link',
      linkTo: 'batches',
      help: 'Pick the design batch this gate is about. One record per batch, including the ones you expect to fail — a design with three batches missing from the gate is a design a reader cannot check.',
    },
    { id: 'date', label: 'Date decided', type: 'date' },
    limitsFirst,
    {
      id: 'gate',
      label: 'The screening criteria, the measurements, and the decision',
      type: 'gate',
      help: 'The quick tests that say whether a batch is worth the full panel: does it look right, is it the right pH and osmolality, does it gel on contact with nasal fluid, does it spray, and is it still all of those after a week. Load the quality attributes, set a limit for each, then enter what you measured. A CRITICAL attribute that fails rejects the batch on its own.',
    },
    {
      id: 'firstLook',
      label: 'What it looked like the morning after it was made',
      type: 'longtext',
      help: 'Separation, sedimentation, a skin on the surface, gelling in the bottle. Most batches that fail this gate fail here, and they fail overnight — which is why this is a field and not a memory.',
    },
    {
      id: 'panel',
      label: 'Which evaluation tests it is going forward to',
      type: 'tags',
      help: 'Not every surviving batch needs every test. Recording which panel each batch went through stops a table in Chapter Three having holes nobody can explain a year later.',
    },
    whereFrom,
    {
      id: 'conditionReason',
      label: 'If it goes forward with something failing, the reason',
      type: 'longtext',
      help: 'Only for a conditional pass — usually a batch at the edge of the design that you need for the model even though it is not a viable product. Write it now, before the results, because the same words written afterwards read as an explanation and a reader can tell.',
    },
    supervisor,
    { id: 'photos', label: 'Photographs', type: 'photos' },
    {
      id: 'notes',
      label: 'What you saw, in your own words',
      type: 'longtext',
      help: 'Especially for a rejection. A sentence written now about WHY this batch failed is worth more in Chapter Four than the table above.',
    },
    {
      id: 'reference',
      label: 'Where the screening limits came from',
      type: 'link',
      linkTo: 'library',
    },
  ],
};

/* ----------------------------------------------------------- gate three */

export const OPT_GATE_SECTION: SectionSchema = {
  id: 'opt-gate',
  name: 'Gate 3: is the optimum real',
  icon: '🏁',
  group: 'Analysis',
  description:
    'The last gate. The optimiser always returns an optimum — it returns one from a model fitted to a handful of points, and the model does not know whether it is extrapolating or whether the point it chose can actually be made. This is where the predicted value and the measured value of the confirmation batch are put side by side, with the prediction interval, before the word “optimised” is written anywhere. One record per confirmation batch. Nothing here lets you type a verdict; change a number and the decision changes with it.',
  titleField: 'formulation',
  dateField: 'date',
  showInProgress: true,
  order: 72,
  fields: [
    {
      id: 'formulation',
      label: 'The optimised formulation',
      type: 'text',
      help: 'The composition the optimiser chose, written out in full: “gellan 0.42 %, DDM 0.09 %, mannitol 4.6 %, pH 6.0”. Written out, because a reader cannot follow a reference to “the optimum”.',
    },
    { id: 'date', label: 'Date confirmed', type: 'date' },
    {
      id: 'composition',
      label: 'What is in it',
      type: 'composition',
      help: 'The full quantitative composition, so the record stands on its own a year later.',
    },
    {
      id: 'confirmBatch',
      label: 'The confirmation batch',
      type: 'link',
      linkTo: 'batches',
      help: 'The batch actually made at the optimum. If there is no such batch, there is no confirmation, and nothing below means anything yet.',
    },
    {
      id: 'replicates',
      label: 'How many independent confirmation batches',
      type: 'number',
      help: 'Independent means made separately from scratch, not three measurements of one batch. One batch tells you the formulation can be made once; it cannot tell you the prediction was right.',
      dashboard: true,
    },
    {
      id: 'desirability',
      label: 'Desirability at the optimum',
      type: 'number',
      help: 'What the optimiser reported, 0 to 1. A high desirability on a model that fitted badly is not reassurance — read it beside the model diagnostics, not instead of them.',
    },
    {
      id: 'gate',
      label: 'Predicted against measured, attribute by attribute',
      type: 'gate',
      help: 'Load the quality attributes, set each limit to the PREDICTION INTERVAL the model gave, then enter what the confirmation batch actually measured. A response that lands outside its own prediction interval means the model is wrong about that response — which is a finding, not a disaster, but it has to be reported rather than smoothed over.',
    },
    {
      id: 'agreement',
      label: 'Where prediction and measurement disagreed, and why you think they did',
      type: 'longtext',
      help: 'Extrapolation beyond the design space, a response with poor lack-of-fit, a factor that mattered and was not in the design, a measurement with more scatter than the model assumed. This paragraph is the most scientifically interesting one in Chapter Four, and the one most often left out.',
    },
    {
      id: 'inSpace',
      label: 'The optimum lies inside the design space that was actually run',
      type: 'checkbox',
      help: 'An optimum at or beyond the edge of the factor ranges is an extrapolation, however confident the surface looks. If this is not ticked, say so in the thesis — an examiner will find it on the contour plot.',
    },
    limitsFirst,
    whereFrom,
    supervisor,
    { id: 'photos', label: 'Photographs', type: 'photos' },
    {
      id: 'notes',
      label: 'Notes',
      type: 'longtext',
    },
    {
      id: 'reference',
      label: 'Where the acceptance criteria came from',
      type: 'link',
      linkTo: 'library',
    },
  ],
};

/** The two gates this file adds, in the order they are reached. */
export const EXTRA_GATE_SECTIONS: SectionSchema[] = [DOE_GATE_SECTION, OPT_GATE_SECTION];

/** Every gate in the study, in order, for the screen that lists them. */
export const ALL_GATE_IDS = ['pre-gate', 'doe-gate', 'opt-gate'] as const;
export type GateId = (typeof ALL_GATE_IDS)[number];

export const GATE_TITLES: Record<GateId, string> = {
  'pre-gate': 'Gate 1 — into the design',
  'doe-gate': 'Gate 2 — into full evaluation',
  'opt-gate': 'Gate 3 — the optimum confirmed',
};

export const GATE_QUESTIONS: Record<GateId, string> = {
  'pre-gate': 'Which candidate formulations are worth making design batches of?',
  'doe-gate': 'Which design batches are worth the full evaluation panel?',
  'opt-gate': 'Is the optimum the model predicted real when you make it?',
};
