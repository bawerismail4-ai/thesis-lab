/**
 * "Microbial quality and preservative": one record per preservative tried,
 * plus one for the unpreserved product.
 *
 * The whole 28 day challenge for one candidate is ONE grid: a row per
 * organism, a column per time point. Entering five organisms at five time
 * points as separate fields would be twenty-five boxes and nobody would
 * finish it.
 *
 * Note the order of the fields. Compatibility with the gel comes BEFORE the
 * challenge test, because there is no point running a 28 day study on a
 * preservative that has already ruined the formulation - and with an anionic
 * polymer the usual nasal preservative is a cation, so this is the likely
 * outcome rather than a remote risk.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const refs: FieldDef = {
  id: 'reference',
  label: 'Chapter and edition followed',
  type: 'text',
  linkTo: 'library',
  help: 'Ph. Eur. 5.1.3 or USP <51>, and which edition. The two give different criteria and must never be mixed in one table.',
};

export const MICRO_SECTION: SectionSchema = {
  id: 'pre-micro',
  name: 'Microbial quality and preservative',
  icon: '🧫',
  group: 'Preformulation',
  description:
    'Whether this formulation needs a preservative, whether the chosen one survives contact with the gel, and whether it actually kills anything. Ph. Eur. 0676 requires aqueous nasal preparations in multidose containers to contain a suitable preservative unless the preparation has adequate antimicrobial properties or it is otherwise justified, and it requires the need AND the effectiveness to be demonstrated during development. One record per candidate. The trap: benzalkonium chloride, the usual nasal preservative, is a cation, and deacetylated gellan is an anion.',
  titleField: 'candidate',
  dateField: 'date',
  showInProgress: true,
  order: 30.85,
  fields: [
    {
      id: 'candidate',
      label: 'Preservative tried',
      type: 'text',
      help: 'Or “none — unpreserved control”. Run the unpreserved product too: it is what tells you whether a preservative is needed at all, and Ph. Eur. 0676 accepts adequate intrinsic antimicrobial properties in place of one.',
    },
    { id: 'date', label: 'Date', type: 'date' },
    {
      id: 'needed',
      label: 'Is a preservative needed here?',
      type: 'select',
      options: [
        'Yes — multidose container',
        'No — single dose container',
        'No — the product preserves itself, shown below',
        'Not yet decided',
      ],
      help: 'Decide this first and write the reason. A single-dose container removes the requirement outright, and a preservative-free multidose system that excludes contamination mechanically is a legitimate route that Ph. Eur. 0676 allows under “otherwise justified”.',
    },
    {
      id: 'charge',
      label: 'Charge on the preservative',
      type: 'select',
      options: ['Cationic', 'Anionic', 'Non-ionic', 'Not known'],
      help: 'Rule out cationic preservatives on principle and record that you did. Gellan is anionic; a polycation and a polyanion in one bottle is the standard recipe for a polyelectrolyte complex, so the preservative is likely to be bound and inactivated and the gel weakened. Finding that at the end of a 28 day study is an expensive way to learn it.',
    },
    { id: 'concentration', label: 'Concentration', type: 'number', unit: '% w/v' },

    // ------------------------------------- does it break the gel, before anything else
    {
      id: 'compatible',
      label: 'Does the formulation survive it?',
      type: 'select',
      options: ['No visible change', 'Hazy', 'Precipitate or stringy complex', 'Gel will not form', 'Not yet tested'],
      help: 'Test this BEFORE the 28 day challenge. A preservative that complexes with the polymer has already failed, whatever it does to bacteria.',
    },
    { id: 'gelAfter', label: 'Gelation grade with the preservative present', type: 'select', options: ['No gelation', '+ gels but slips from the vial', '++ between slipping and firm', '+++ firm, does not slip'], help: 'Against the preservative-free control at the same rung. A quietly weakened gel sprays exactly the same.' },
    { id: 'phAfter', label: 'pH with the preservative present', type: 'replicates' },
    { id: 'assayAfter', label: 'Drug assay with the preservative present', type: 'replicates', unit: '%', help: 'A cationic preservative competes with a cationic drug for the same carboxylates. If the drug assay moves, that is why.' },

    // ------------------------------------------------- the challenge test, as one grid
    {
      id: 'recoveryValidated',
      label: 'Recovery method validated first',
      type: 'checkbox',
      help: 'Required before the test, not after. A preserved product suppresses the very organisms you are counting unless the preservative is neutralised, and an unvalidated recovery method turns a failed preservative into an apparent pass.',
    },
    { id: 'neutraliser', label: 'How the preservative was neutralised', type: 'text', help: 'The diluent, the neutraliser and the evidence it worked — recovery of a known inoculum within the accepted range.' },
    {
      id: 'test',
      label: 'The preservative challenge and the microbial limits',
      type: 'micro',
      // NOTE: this field type renders its own guidance and does NOT show
      // `help` on screen, so keep this short - it reaches reports and
      // exports, not the person filling the form. The panel itself explains
      // the log arithmetic and refuses to supply acceptance criteria it
      // cannot source, which is the right behaviour and not repeated here.
      help: 'Counts in, counts at each sampling day, and the microbial limits, judged against criteria you copy from your own pharmacopoeia. For nasal preparations the reported limits are 10\u00b2 CFU/mL total aerobes and 10\u00b9 yeasts and moulds, with Staphylococcus aureus and Pseudomonas aeruginosa absent in 1 mL.',
    },

    // ----------------------------------------------------------------- the in-use test
    {
      id: 'inUse',
      label: 'In-use test: the patient’s own bottle',
      type: 'screening',
      help: 'Actuate the bottle as a patient would, over the labelled in-use period, and count at intervals. This is the test that fails, because it is the only one where the container is opened, touched and breathed on repeatedly. A product that passes the challenge test and fails in use is a product that was never tested properly.',
    },
    { id: 'inUseDays', label: 'In-use period claimed', type: 'number', unit: 'days' },
    { id: 'inUseVerdict', label: 'In-use result', type: 'select', options: ['Within limits throughout', 'Exceeded limits', 'Not yet tested'] },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'What you decided',
      type: 'select',
      options: [
        'Use this preservative',
        'Rejected — incompatible with the gel',
        'Rejected — does not preserve',
        'No preservative: single dose container',
        'No preservative: justified another way',
      ],
      dashboard: true,
    },
  ],
};
