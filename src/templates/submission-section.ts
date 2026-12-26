/**
 * The submissions desk's own section.
 *
 * Generated from the lists in core/submission.ts rather than typed out
 * again, so that a preliminary page or a format rule exists in exactly one
 * place. Add one there and the field appears here; the desk screen and the
 * report both pick it up without anything else being touched.
 *
 * It is an ordinary section with ordinary fields, which means the student
 * can rename a page, delete one their university does not want, or add a
 * twelfth, in Add / edit sections. No code. That is the rule.
 */

import { FORMAT_RULES, PRELIM_PAGES, SUBMISSION_ID, formatField, prelimField } from '../core/submission';
import type { FieldDef, SectionSchema } from '../core/types';

const prelimFields: FieldDef[] = PRELIM_PAGES.map((p) => ({
  id: prelimField(p.id),
  label: p.name,
  type: 'checkbox',
  help: `${p.about} ${p.watch}`,
}));

const formatFields: FieldDef[] = FORMAT_RULES.map((r) => ({
  id: formatField(r.id),
  label: r.name,
  type: 'text',
  help: `Commonly: ${r.common}. ${r.why} Copy what YOUR handbook says — the app has not read it.`,
}));

export const SUBMISSION_SECTION: SectionSchema = {
  id: SUBMISSION_ID,
  name: 'Submission and format',
  icon: '📬',
  group: 'Library',
  description:
    'The part between a finished Chapter Five and a thesis the registry will accept: the preliminary pages in their conventional order, the format rules copied from your own handbook, and a length budget. None of it is difficult and all of it is invisible until it is late. Keep ONE record here — the desk screen reads it.',
  titleField: 'title',
  dateField: 'deadline',
  showInProgress: true,
  order: 95,
  fields: [
    {
      id: 'title',
      label: 'The submission',
      type: 'text',
      help: 'Name it so you can find it: “MSc submission, Hawler Medical University”. One record is normally all you need.',
    },
    { id: 'deadline', label: 'Submission deadline', type: 'date', dashboard: true },
    {
      id: 'handbook',
      label: 'Where the rules come from',
      type: 'text',
      help: 'The name and date of the postgraduate handbook or formatting guide you are following. Rules change between editions; recording which one you read is how you win an argument about a margin.',
    },
    {
      id: 'totalPages',
      label: 'Target length, in pages',
      type: 'number',
      unit: 'pages',
      help: 'The maximum your handbook allows, or your own target. The desk turns it into a budget per chapter. Leave it empty and the budget is shown as proportions only.',
    },
    {
      id: 'copies',
      label: 'Copies needed, and by when',
      type: 'text',
      help: 'Binding takes days and usually has to be booked. Find this out months before you need it.',
    },
    ...prelimFields,
    ...formatFields,
    {
      id: 'ethics',
      label: 'Ethics approval reference',
      type: 'text',
      help: 'The committee, the reference number and the date. Any thesis with animal or human work needs it in the preliminaries, and a missing reference stops a submission dead.',
    },
    {
      id: 'similarity',
      label: 'Similarity check',
      type: 'text',
      help: 'Which service, when you ran it and what it reported. Most departments require a report with the submission, and most require you to run it yourself first.',
    },
    { id: 'files', label: 'Signed pages, forms and the handbook', type: 'files' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};
