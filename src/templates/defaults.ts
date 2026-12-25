import { COL_SCHEMA, COL_SETTINGS, SETTINGS_ID, type AppSettings, type FieldDef, type Rec, type SectionSchema } from '../core/types';

// Starting templates. Everything here can be changed inside the app
// (Settings → Sections & fields): rename, add or remove fields and sections.

const status = (id = 'status', options = ['Planned', 'In progress', 'Done']): FieldDef => ({
  id,
  label: 'Status',
  type: 'select',
  options,
});

export const DEFAULT_SECTIONS: SectionSchema[] = [
  {
    id: 'library',
    name: 'References',
    icon: '📚',
    group: 'Library',
    description: 'Papers, PDFs and reading notes. Brought in by importing a file, not typed.',
    titleField: 'title',
    dateField: 'year',
    order: 10,
    fields: [
      { id: 'title', label: 'Title', type: 'text' },
      { id: 'authors', label: 'Authors', type: 'text', help: 'e.g. Smith J, Patel R, Chen L' },
      { id: 'year', label: 'Year', type: 'number' },
      { id: 'journal', label: 'Journal / publisher', type: 'text' },
      { id: 'volume', label: 'Volume (issue)', type: 'text' },
      { id: 'pages', label: 'Pages', type: 'text' },
      { id: 'doi', label: 'DOI', type: 'text' },
      { id: 'url', label: 'Link', type: 'url' },
      {
        id: 'kind',
        label: 'Type',
        type: 'select',
        options: ['Research article', 'Review', 'Book / chapter', 'Thesis', 'Guideline / pharmacopoeia', 'Patent', 'Other'],
      },
      { id: 'read', label: 'Reading status', type: 'select', options: ['To read', 'Reading', 'Read'] },
      { id: 'tags', label: 'Tags', type: 'tags' },
      { id: 'pdf', label: 'PDF / files', type: 'files' },
      { id: 'findings', label: 'Key findings', type: 'longtext' },
      { id: 'notes', label: 'Reading notes', type: 'longtext' },
    ],
  },
  {
    id: 'materials',
    name: 'Materials & inventory',
    icon: '📦',
    group: 'Library',
    description: 'Drug, polymers, excipients and reagents with batch numbers and expiry.',
    titleField: 'name',
    dateField: 'expiry',
    order: 30,
    fields: [
      { id: 'name', label: 'Material', type: 'text' },
      {
        id: 'category',
        label: 'Category',
        type: 'select',
        options: ['Drug (API)', 'Polymer', 'Excipient', 'Solvent', 'Reagent', 'Buffer salt', 'Consumable', 'Other'],
      },
      { id: 'supplier', label: 'Supplier', type: 'text' },
      { id: 'lot', label: 'Batch / lot number', type: 'text' },
      { id: 'received', label: 'Received on', type: 'date' },
      { id: 'expiry', label: 'Expiry date', type: 'date' },
      { id: 'quantity', label: 'Quantity left', type: 'number' },
      { id: 'qunit', label: 'Quantity unit', type: 'text', help: 'g, mL, kg…' },
      { id: 'storage', label: 'Storage conditions', type: 'text' },
      { id: 'location', label: 'Location', type: 'text' },
      { id: 'coa', label: 'Certificate of analysis', type: 'files' },
      { id: 'notes', label: 'Notes', type: 'longtext' },
    ],
  },
  {
    id: 'preformulation',
    // Out of the Preformulation chapter, and renamed. It was the free-form
    // section the app started with, back when the chapter was one section;
    // the chapter has fourteen purpose-built stages now, and a general
    // section sitting among them with the word "Preformulation" on it read
    // as a fifteenth stage nobody could name - which is where work goes to
    // get lost. It still does a job no stage does: a single measurement,
    // with its replicates, that belongs to no stage. So it keeps the job and
    // loses the misleading name and the misleading place.
    name: 'Spot measurements',
    icon: '⚗️',
    group: 'Methods',
    description:
      'One measurement at a time, with its replicates: a melting point, a density, a \u03bbmax check, anything that belongs to no particular stage of the work. Enter the values and the mean and standard deviation are worked out for you. The staged preformulation work \u2014 the gellan ladder, the drug concentration, the compatibility studies \u2014 has a chapter of its own under Preformulation.',
    titleField: 'test',
    dateField: 'date',
    showInProgress: true,
    order: 40,
    fields: [
      {
        id: 'test',
        label: 'Study',
        type: 'select',
        options: [
          'Organoleptic properties',
          'Melting point',
          'Solubility',
          'Partition coefficient',
          'UV λmax',
          'Calibration curve',
          'FTIR compatibility',
          'DSC',
          'Other',
        ],
      },
      { id: 'date', label: 'Date', type: 'date' },
      status(),
      { id: 'sample', label: 'Sample / medium', type: 'text' },
      { id: 'conditions', label: 'Conditions', type: 'longtext' },
      { id: 'values', label: 'Measurements', type: 'replicates', help: 'Mean and SD are calculated automatically' },
      { id: 'unit', label: 'Unit', type: 'text' },
      { id: 'result', label: 'Result / interpretation', type: 'longtext' },
      { id: 'photos', label: 'Photos', type: 'photos' },
      { id: 'files', label: 'Files (spectra, thermograms)', type: 'files' },
    ],
  },
  {
    id: 'batches',
    group: 'Formulation batches',
    name: 'Formulation batches',
    icon: '🧴',
    description:
      'Every batch the design calls for: what went into it, how it was actually made, and how it is being kept.',
    titleField: 'code',
    dateField: 'date',
    showInProgress: true,
    order: 60,
    fields: [
      { id: 'code', label: 'Batch code', type: 'text', help: 'e.g. F1, F2…' },
      { id: 'date', label: 'Preparation date', type: 'date' },
      status('status', ['Planned', 'In progress', 'Done', 'Rejected']),
      { id: 'purpose', label: 'Purpose', type: 'text' },
      {
        id: 'fromGate',
        label: 'Carried from the decision gate as',
        type: 'text',
        help:
          'Filled in when the batch was carried over from a formulation that passed the gate, so the '
          + 'batch can be traced back to the decision that let it through. Leave it empty for a batch '
          + 'made for any other reason.',
      },
      { id: 'designRun', label: 'Run in the design', type: 'link', linkTo: 'design', help: 'Which design, if this batch is one of its runs' },
      { id: 'formula', label: 'Composition', type: 'composition', help: 'Ingredients with amounts; % w/w is worked out for you' },
      { id: 'batchSize', label: 'Batch size', type: 'number', unit: 'g or mL' },
      { id: 'yield', label: 'Yield obtained', type: 'number', unit: 'g or mL' },
      {
        id: 'preparation',
        label: 'How this batch was actually made',
        type: 'steps',
        fromProcedure: 'gellan-gel',
        help:
          'This batch\u2019s own copy of the preparation, to tick through at the bench and write the real '
          + 'numbers and any deviation into. Press the button to load the ready-made procedure, which '
          + 'carries its references with it. The master stays in Experimental steps, so editing it later '
          + 'never rewrites a batch that was already made.',
      },
      { id: 'procedure', label: 'Procedure followed', type: 'link', linkTo: 'procedures' },
      { id: 'reference', label: 'Reference this preparation came from', type: 'link', linkTo: 'library' },
      {
        id: 'water',
        label: 'Water used',
        type: 'select',
        options: ['Freshly distilled', 'Purified / deionised', 'Water for injection', 'Tap water'],
        help:
          'Recorded because it decides whether the batch works. Divalent cations gel low-acyl gellan in '
          + 'the container, and tap water carries them.',
      },
      { id: 'hydrationTemp', label: 'Hydration temperature reached', type: 'number', unit: '°C', help: 'Measured in the liquid, not read off the hot plate. Low-acyl gellan needs about 90 °C to hydrate fully.' },
      { id: 'phAdjusted', label: 'pH after adjustment', type: 'number' },
      { id: 'standing', label: 'Stood before anything was measured', type: 'number', unit: 'h', help: 'Gellan solutions go on ordering for hours after preparation. A measurement on a fresh batch is a measurement of the wrong thing.' },
      { id: 'placebo', label: 'A matching placebo was made from the same gellan solution', type: 'checkbox', help: 'Needed for assay specificity, the rheology baseline and the ciliotoxicity control. Making it later from a different gellan batch introduces a difference you cannot explain.' },
      {
        id: 'storage',
        label: 'Stored at',
        type: 'select',
        options: [
          '2–8 °C (refrigerated)',
          '25 °C / 60 % RH',
          '30 °C / 65 % RH',
          '40 °C / 75 % RH',
          'Room temperature, not controlled',
        ],
      },
      { id: 'container', label: 'Kept in', type: 'text', help: 'Container and closure: e.g. Type I glass vial, inert closure; or the spray device itself' },
      { id: 'light', label: 'Light', type: 'select', options: ['Protected from light', 'Clear container, on the bench', 'Not controlled'] },
      { id: 'useBy', label: 'Use by', type: 'date', help: 'How long this batch may be used for. Say in the thesis how you decided it.' },
      { id: 'retained', label: 'A retained sample is kept', type: 'checkbox', help: 'Keep about 5 mL refrigerated until the study that used this batch is written up. When a result looks odd three months later, having the actual batch to re-test is worth a great deal.' },
      { id: 'preparedBy', label: 'Prepared by', type: 'text' },
      { id: 'checkedBy', label: 'Weighings checked by', type: 'text', help: 'A tenfold error in a weighing is invisible until the in vivo study.' },
      { id: 'observations', label: 'Observations', type: 'longtext' },
      { id: 'deviations', label: 'Deviations from the procedure', type: 'longtext', help: 'Anything that did not go as written, and what you did about it. A batch with no deviations recorded is not the same as a batch with none.' },
      { id: 'photos', label: 'Photos', type: 'photos' },
      { id: 'tags', label: 'Tags', type: 'tags' },
    ],
  },
  {
    id: 'notebook',
    name: 'Lab notebook',
    icon: '📓',
    group: 'Library',
    description: 'Dated entries with photos and files.',
    titleField: 'title',
    dateField: 'date',
    showInProgress: true,
    order: 90,
    fields: [
      { id: 'title', label: 'Title', type: 'text' },
      { id: 'date', label: 'Date', type: 'date' },
      { id: 'type', label: 'Entry type', type: 'select', options: ['Experiment', 'Observation', 'Note', 'Idea'] },
      status(),
      { id: 'batch', label: 'Related batch', type: 'link', linkTo: 'batches' },
      { id: 'entry', label: 'Entry', type: 'longtext' },
      { id: 'photos', label: 'Photos', type: 'photos' },
      { id: 'files', label: 'Files', type: 'files' },
      { id: 'tags', label: 'Tags', type: 'tags' },
    ],
  },
  {
    id: 'meetings',
    group: 'Supervision',
    name: 'Meetings & tasks',
    icon: '📅',
    description: 'Supervisor meetings, deadlines and to-dos.',
    titleField: 'title',
    dateField: 'date',
    order: 100,
    fields: [
      { id: 'title', label: 'Title', type: 'text' },
      { id: 'kind', label: 'Kind', type: 'select', options: ['Task', 'Meeting'] },
      { id: 'date', label: 'Date / due date', type: 'date' },
      { id: 'time', label: 'Time', type: 'text', help: 'e.g. 10:30' },
      status('status', ['To do', 'In progress', 'Done']),
      { id: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Normal', 'High'] },
      { id: 'who', label: 'With', type: 'text' },
      { id: 'notes', label: 'Agenda / notes', type: 'longtext' },
      { id: 'actions', label: 'Action items', type: 'longtext' },
    ],
  },
  {
    id: 'supervision',
    group: 'Supervision',
    name: 'Supervision forms',
    icon: '\u{1F4DD}',
    description: 'The college\u2019s weekly supervision record form, filled in and signed.',
    titleField: 'meetingDate',
    dateField: 'meetingDate',
    order: 105,
    fields: [
      // The order here is the order on the paper. The Kurdish headings and
      // the layout live in src/calc/supervision.ts; these are the same
      // fields in the app's own terms, so a form can be opened, edited and
      // searched like any other entry.
      { id: 'meetingDate', label: 'Date of the meeting', type: 'text', help: 'As the form writes it, e.g. 13/12/2026' },
      { id: 'duration', label: 'Length of the meeting', type: 'text', help: 'e.g. 15 minutes' },
      { id: 'discussed', label: 'What was discussed', type: 'longtext' },
      { id: 'recommendations', label: 'Recommendations made', type: 'longtext', help: 'What your supervisor said \u2014 the app will not write this for you' },
      { id: 'studentTasks', label: 'What the student should do', type: 'longtext' },
      { id: 'supervisorTasks', label: 'What the supervisor should do', type: 'longtext', help: 'What your supervisor said \u2014 the app will not write this for you' },
      { id: 'comments', label: 'Further comments from the supervisor', type: 'longtext' },
      { id: 'studentName', label: 'Full name', type: 'text' },
      { id: 'email', label: 'Email', type: 'text' },
      { id: 'supervisor', label: 'Supervisor', type: 'text' },
      { id: 'startDate', label: 'Date studies began', type: 'text' },
      { id: 'researchTitle', label: 'Research title', type: 'longtext' },
      { id: 'studyType', label: 'Type of study', type: 'text' },
      { id: 'submissionDate', label: 'Final submission date', type: 'text' },
      { id: 'signed', label: 'Signed and handed in', type: 'select', options: ['Not yet', 'Printed', 'Signed', 'Handed in'] },
      { id: 'files', label: 'The signed copy', type: 'files' },
    ],
  },
  {
    id: 'writing',
    name: 'Thesis writing',
    icon: '✍️',
    group: 'Library',
    description: 'Chapter outline, drafts, figure and table list.',
    titleField: 'chapter',
    order: 110,
    fields: [
      { id: 'number', label: 'Chapter number', type: 'number' },
      { id: 'chapter', label: 'Chapter title', type: 'text' },
      status('status', ['Not started', 'Outline', 'Drafting', 'Revising', 'Done']),
      { id: 'outline', label: 'Outline', type: 'longtext' },
      { id: 'draft', label: 'Draft', type: 'longtext' },
      {
        id: 'sources',
        label: 'Sections this chapter is built from',
        type: 'tags',
        help: 'Say it outright and the app stops guessing from the wording. Leave it empty and it guesses.',
      },
      { id: 'figures', label: 'Figures', type: 'longtext', help: 'One per line, e.g. Fig 3.1 – Gelation temperature of F1–F9' },
      { id: 'tables', label: 'Tables', type: 'longtext' },
      { id: 'files', label: 'Files', type: 'files' },
    ],
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  thesisTitle: 'Development, optimization and evaluation of an intranasal in situ gel of a 5-HT1 receptor agonist',
  author: '',
  supervisor: '',
  institution: '',
  phases: [
    { id: 'literature', name: 'Literature', percent: 0 },
    { id: 'preformulation', name: 'Preformulation', percent: 0 },
    { id: 'formulation', name: 'Formulation', percent: 0 },
    { id: 'evaluation', name: 'Evaluation', percent: 0 },
    { id: 'writing', name: 'Writing', percent: 0 },
  ],
};

export function defaultRecords(now: number): Rec[] {
  const recs: Rec[] = DEFAULT_SECTIONS.map((s) => ({
    id: `schema:${s.id}`,
    col: COL_SCHEMA,
    createdAt: now,
    updatedAt: now,
    data: structuredClone(s) as unknown as Rec['data'],
  }));
  recs.push({
    id: SETTINGS_ID,
    col: COL_SETTINGS,
    createdAt: now,
    updatedAt: now,
    data: structuredClone(DEFAULT_SETTINGS) as unknown as Rec['data'],
  });
  return recs;
}
