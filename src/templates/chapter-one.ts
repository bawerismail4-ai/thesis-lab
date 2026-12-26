/**
 * CHAPTER ONE, AS EVIDENCE RATHER THAN AS PROSE.
 *
 * An introduction is judged on one question, and it is not whether it reads
 * well. It is: why these objectives and not seven others? A reader who cannot
 * trace an objective back to something the literature genuinely leaves open
 * has no reason to accept it, and an examiner will ask.
 *
 * Most students answer that question in prose, once, at the end, from memory
 * of papers read months earlier. The answer is then unverifiable: the chain
 * from "here is what has been done" to "here is what has not" to "so here is
 * what I will do" exists only as assertion.
 *
 * These three sections make the chain a structure instead.
 *
 *   PRIOR ART      one record per study. What it did, what it found, and -
 *                  the field that matters - what it did NOT settle.
 *   GAPS           one record per hole, numbered. Each gap is shown with the
 *                  studies that reveal it, so it is not merely claimed.
 *   OBJECTIVES     one record per objective. Each names the gap it closes
 *                  and the sections of this notebook that will close it.
 *
 * The app then checks both directions, which is the whole point:
 *
 *   a gap with no objective      is a hole you have identified and left open
 *   an objective with no gap     is work with no stated justification
 *   an objective with no section is a promise the notebook cannot keep
 *
 * None of those is an error. Each is a question worth being asked before a
 * supervisor asks it.
 *
 * WHY THE LINK GOES FROM OBJECTIVE TO GAP, NOT THE OTHER WAY
 *
 * A gap can be closed by more than one objective, and an objective exists to
 * close one gap. Putting the single link on the objective therefore loses
 * nothing, and the gaps wall reads it backwards to gather them. A link field
 * in this app holds one record; building the many-to-one in the direction
 * that is naturally one keeps the data honest rather than approximating it.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const refs: FieldDef = {
  id: 'reference',
  label: 'The reference',
  type: 'link',
  linkTo: 'library',
  help: 'Pick it from the references you imported. If it is not there, import it first — a study discussed in the review but missing from the library is a citation you cannot format.',
};

/* ------------------------------------------------------------ prior art */

export const PRIOR_ART_SECTION: SectionSchema = {
  id: 'lit-prior',
  name: 'Prior art: what has been done',
  icon: '📜',
  group: 'Library',
  description:
    'One record per study you have actually read. This is the table behind your literature review — what each group made, what they measured, what they reported, and what they left unanswered. The last of those is the one that earns its place: a review that only lists findings cannot produce a gap, and a gap that cannot be traced to a study is an opinion.',
  titleField: 'study',
  dateField: 'read',
  showInProgress: true,
  order: 12,
  fields: [
    {
      id: 'study',
      label: 'The study, in one line',
      type: 'text',
      help: 'How you will recognise it in a list: “Cao 2009 — gellan/sumatriptan nasal gel, in vitro + rat PK”. Not the full title; you have that in the reference.',
    },
    refs,
    { id: 'read', label: 'Date you read it', type: 'date' },
    {
      id: 'kind',
      label: 'What kind of study',
      type: 'select',
      options: [
        'In vitro only',
        'In vitro + ex vivo',
        'In vivo, animal',
        'In vivo, human',
        'Clinical trial',
        'Review',
        'Modelling / in silico',
        'Method or analytical paper',
        'Guideline or pharmacopoeia',
      ],
      help: 'The level of evidence, which is not the same as the quality of the paper. Ten in vitro studies do not add up to one in vivo result, and a review is not a source — it is a map to sources.',
    },
    {
      id: 'system',
      label: 'The formulation or system studied',
      type: 'text',
      help: 'The polymer, the drug, the route: “deacetylated gellan 0.5 % + sumatriptan succinate, intranasal”. This is the field that lets you sort the table by how close a study is to yours.',
    },
    {
      id: 'closeness',
      label: 'How close is it to what you are doing',
      type: 'select',
      options: [
        'Same drug, same polymer, same route',
        'Same polymer, different drug',
        'Same drug, different polymer',
        'Same route, different system',
        'Method or technique only',
        'Background',
      ],
      help: 'Be strict. “Same drug, same polymer, same route” is a short list, and if it is long your gap is probably not where you think it is.',
      dashboard: true,
    },
    {
      id: 'found',
      label: 'What they reported',
      type: 'longtext',
      help: 'The findings, with the numbers where there are numbers. Write the numbers down now: going back for them while drafting Chapter Four costs an afternoon each time.',
    },
    {
      id: 'conditions',
      label: 'Conditions that limit the result',
      type: 'longtext',
      help: 'The simulated fluid they used and its calcium, the temperature, the device, the animal. Two papers that disagree usually agree once you line up their conditions, and that observation is itself worth a paragraph.',
    },
    {
      id: 'unsettled',
      label: 'What this study did NOT settle',
      type: 'longtext',
      help: 'The field the whole chapter turns on. Not criticism of the authors — they answered their question, not yours. What is still open after reading it? Write it as a plain sentence, because this is where your gaps come from.',
    },
    {
      id: 'gap',
      label: 'The gap this helps to show',
      type: 'link',
      linkTo: 'lit-gaps',
      help: 'Pick the numbered gap this study contributes to, if it does. Leave it empty for background reading. A gap with three studies behind it is an argument; a gap with none is a claim.',
    },
    {
      id: 'quality',
      label: 'How much weight it carries',
      type: 'select',
      options: [
        'Strong — well controlled, enough replicates, reported fully',
        'Usable — some detail missing',
        'Weak — small n, missing controls, or incomplete reporting',
        'Cited for context only',
      ],
      help: 'Judged on the methods, not on the journal. A weak study is still citable; it just cannot carry a conclusion on its own, and saying so in the review shows you read it.',
    },
    {
      id: 'quote',
      label: 'Any sentence worth quoting, with its page',
      type: 'longtext',
      help: 'Copy it exactly and note the page. A quotation reconstructed from memory months later is how an accidental misquotation gets into a thesis.',
    },
    { id: 'files', label: 'The PDF or your notes', type: 'files' },
    { id: 'notes', label: 'Your own notes', type: 'longtext' },
  ],
};

/* ----------------------------------------------------------------- gaps */

export const GAPS_SECTION: SectionSchema = {
  id: 'lit-gaps',
  name: 'Gaps in the literature',
  icon: '🕳️',
  group: 'Library',
  description:
    'One record per hole in what is known — numbered, stated in a single sentence, and shown with the studies that reveal it. The gaps wall then checks the thing nobody checks: whether every gap you identified is answered by an objective, and whether every objective you set answers a gap. A gap you name and then walk past is a question an examiner will ask; an objective with no gap behind it is work you cannot justify.',
  titleField: 'gap',
  dateField: 'date',
  showInProgress: true,
  order: 14,
  fields: [
    {
      id: 'gap',
      label: 'The gap, as a heading',
      type: 'text',
      help: 'Short enough to live in a table: “No ladder of deacetylated gellan against graded nasal-fluid calcium”.',
    },
    {
      id: 'number',
      label: 'Gap number',
      type: 'number',
      help: 'Number them 1 upwards and keep the numbers fixed. They are how the gaps wall, your objectives and the written chapter all refer to the same thing.',
      dashboard: true,
    },
    { id: 'date', label: 'Date identified', type: 'date' },
    {
      id: 'statement',
      label: 'What the literature does not settle, in one sentence',
      type: 'longtext',
      help: 'One sentence, in the negative, and specific enough to be wrong: “No published study reports the gelation grade of deacetylated gellan between 0.1 and 1.0 % w/v against simulated nasal fluid at graded calcium.” If you cannot make it specific, it is a topic, not a gap.',
    },
    {
      id: 'why',
      label: 'Why it matters for this formulation',
      type: 'longtext',
      help: 'A gap that does not affect your work belongs in the review as context, not here. Say what goes wrong in your study if it stays open.',
    },
    {
      id: 'searched',
      label: 'Where you looked before claiming it is a gap',
      type: 'longtext',
      help: 'Databases, search terms, date range, and how many hits you screened. This is what turns “nobody has done this” from a guess into a statement you can defend. Write it the day you search, not the week you write up.',
    },
    {
      id: 'kind',
      label: 'What kind of gap',
      type: 'select',
      options: [
        'Nothing published on it at all',
        'Published but contradictory',
        'Published but under conditions that do not apply here',
        'Published without the conditions reported',
        'Method exists but was never applied to this system',
        'Single study, never replicated',
      ],
      help: 'They are not equally strong. “Contradictory” and “conditions not reported” are often the most defensible, because you can point at the papers; “nothing at all” is the hardest to prove and the easiest for an examiner to break with one citation.',
    },
    {
      id: 'confidence',
      label: 'How sure are you it is really open',
      type: 'select',
      options: [
        'Sure — searched systematically, nothing found',
        'Fairly sure — searched, may have missed non-English or older work',
        'Unsure — flagged for the supervisor to check',
      ],
      help: 'An honest “unsure” here costs nothing now and saves a great deal in a viva.',
    },
    {
      id: 'checked',
      label: 'Checked with the supervisor',
      type: 'checkbox',
      help: 'Somebody who has read the field for years can close a gap in one sentence. Better now than after the experiments.',
    },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

/* ----------------------------------------------------------- objectives */

export const OBJECTIVES_SECTION: SectionSchema = {
  id: 'lit-objectives',
  name: 'Objectives',
  icon: '🎯',
  group: 'Library',
  description:
    'One record per objective. Each names the numbered gap it closes and the sections of this notebook that will produce the evidence. That is all an objective is: a gap, plus the work that fills it, plus the measurement that will say whether it was filled. Written this way they can be checked — against the gaps behind them, and against the data in front of them — which is why they are kept here rather than typed into the draft.',
  titleField: 'objective',
  dateField: 'date',
  showInProgress: true,
  order: 16,
  fields: [
    {
      id: 'objective',
      label: 'The objective, as you will write it',
      type: 'text',
      help: 'The sentence that goes in Chapter One. Start it with a verb — “To establish…”, “To determine…”, “To evaluate…” — and make it something a result can satisfy or fail to satisfy.',
    },
    {
      id: 'number',
      label: 'Objective number',
      type: 'number',
      help: 'Fixed numbering, 1 upwards, used by the gaps wall and by every chapter that refers back to it.',
      dashboard: true,
    },
    { id: 'date', label: 'Date set', type: 'date' },
    {
      id: 'answers',
      label: 'The gap it closes',
      type: 'link',
      linkTo: 'lit-gaps',
      help: 'Pick one. If an objective closes two gaps it is probably two objectives; if it closes none, it is something you want to do rather than something you can justify doing, and the gaps wall will say so.',
    },
    {
      id: 'sections',
      label: 'The sections that will answer it',
      type: 'tags',
      help: 'The section names or ids in this notebook that will hold the evidence — for example pre-gellan, pre-snf, eval-rheology. The gaps wall checks they exist and reports whether they hold anything yet, so an objective cannot quietly go unmeasured.',
    },
    {
      id: 'measure',
      label: 'What result would satisfy it',
      type: 'longtext',
      help: 'Written before the work, in numbers where you can: “a gellan concentration that reaches grade 3 or better within 30 s at 1:4 dilution, and sprays at under 20 N”. This is the difference between an objective and an intention, and writing it now stops the target from quietly moving later.',
    },
    {
      id: 'chapter',
      label: 'Where it is reported',
      type: 'text',
      help: 'The chapter and subsection that answers it, e.g. “4.3”. Every objective must be answered somewhere in the results, and this is how the thesis builder checks.',
    },
    {
      id: 'status',
      label: 'How it stands',
      type: 'select',
      options: ['Not started', 'In progress', 'Answered', 'Answered differently than planned', 'Abandoned, with a reason'],
      help: '“Answered differently than planned” is a legitimate and common outcome. Recording it is better science than quietly rewriting the objective to match the result — and an examiner who finds the second will not trust the first.',
      dashboard: true,
    },
    {
      id: 'changed',
      label: 'If it changed, what it was before and why',
      type: 'longtext',
      help: 'Objectives move during a project. Keeping the old wording and the reason turns a change into part of the account rather than something that has to go unmentioned.',
    },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

/** The three Chapter One sections, in the order they are worked through. */
export const CHAPTER_ONE_SECTIONS: SectionSchema[] = [
  PRIOR_ART_SECTION,
  GAPS_SECTION,
  OBJECTIVES_SECTION,
];
