/**
 * THE DECISION GATE: the last subsection of preformulation.
 *
 * One record per candidate formulation. The record holds the criteria and the
 * measurements; the app works out whether the candidate goes into the design
 * of experiments. There is deliberately NO field anywhere in this section for
 * typing the decision, because a decision a person types is a decision a
 * person can talk themselves into at four in the morning before a deadline.
 *
 * Why the criteria live on the record rather than being pulled from the other
 * subsections: a gate has to be about ONE candidate, and the other sections
 * hold many records each. Resolving "the gelation time" across a section that
 * holds ten rungs would either pick one silently or average them, and both are
 * ways of being wrong without saying so. Copying the number onto the gate is a
 * deliberate act, and the field beside it records where it came from.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const refs: FieldDef = {
  id: 'reference',
  label: 'Where the limits came from',
  type: 'text',
  linkTo: 'library',
  help: 'Each limit carries its own source inside the table. This is for the overall note: which pharmacopoeia, which papers, and which decisions are yours.',
};

export const GATE_SECTION: SectionSchema = {
  id: 'pre-gate',
  name: 'Decision gate',
  icon: '🚦',
  group: 'Preformulation',
  description:
    'The end of preformulation and the start of the design: which candidate formulations go forward, decided by the app from the critical quality attributes in your Quality by Design work. One record per candidate. Press “Load the quality attributes from my QbD work” and every attribute arrives with its criticality and how it is measured; you set the limit for each, then enter what you measured, and the verdict follows. Nothing here lets you type a verdict, and no verdict is stored — change a number and the decision changes with it, on screen and in every report.',
  titleField: 'candidate',
  dateField: 'date',
  showInProgress: true,
  order: 32,
  fields: [
    {
      id: 'candidate',
      label: 'Candidate formulation',
      type: 'text',
      help: 'The one this gate is about, named so you can find it again: “F3 — gellan 0.4 %, DDM 0.1 %, mannitol 4.5 %, pH 6.0”. One record per candidate, including the ones you expect to fail.',
    },
    { id: 'date', label: 'Date decided', type: 'date' },
    {
      id: 'composition',
      label: 'What is in it',
      type: 'composition',
      help: 'The full composition, so the record stands on its own. A gate that names a candidate but not its contents is unreadable a year later, and a year later is when you write the thesis.',
    },
    {
      id: 'limitsFirst',
      label: 'The limits were set before the measurements',
      type: 'checkbox',
      help: 'Setting a limit after seeing the result is the single commonest way a go/no-go gate stops being one — the limit quietly becomes whatever the batch achieved. The app cannot stop you; it can only ask, and record your answer. If this is not ticked, say why in the notes.',
    },
    {
      id: 'gate',
      label: 'The criteria, the measurements, and the decision',
      type: 'gate',
      help: 'Load the attributes, set a limit for each, then enter what you measured. A CRITICAL attribute that fails rejects the candidate on its own — that is what critical means, and no number of passes elsewhere compensates. A critical attribute with no limit, or with no measurement, leaves the gate undecided rather than letting it pass: an attribute with no limit cannot be met, because there is nothing to meet. Attributes that genuinely cannot be judged at this stage can be marked out of scope WITH a reason, which keeps them off the decision and on the record.',
    },
    {
      id: 'whereFrom',
      label: 'Where each measurement came from',
      type: 'longtext',
      help: 'The subsection and the record each number was copied from, so a reader can follow it back. This is the field that turns the gate from an assertion into evidence.',
    },
    {
      id: 'conditionReason',
      label: 'If it goes forward with something failing, the reason',
      type: 'longtext',
      help: 'Only for a conditional pass. Write it before the design batches are made, not after the results arrive — the same words written afterwards are an explanation, and a reader can tell the difference.',
    },
    {
      id: 'supervisor',
      label: 'Agreed with the supervisor',
      type: 'checkbox',
      help: 'A rejected candidate is a decision with consequences for the whole study. Agree it with someone before you stop work on it.',
    },
    { id: 'photos', label: 'Photographs', type: 'photos' },
    {
      id: 'notes',
      label: 'What you saw, in your own words',
      type: 'longtext',
      help: 'Especially for a rejection. The rungs and combinations that fail define the edges of your design space, and a sentence written now about WHY this one failed is worth more in the thesis than the table above.',
    },
    refs,
  ],
};
