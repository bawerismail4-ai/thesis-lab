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
      id: 'inoculum',
      label: 'What actually went in',
      type: 'replicates',
      unit: 'CFU/mL',
      help: 'Count the inoculum, do not assume it. The whole test is expressed as a reduction from this number, so if it is wrong every log reduction is wrong.',
    },
    {
      id: 'challenge',
      label: 'Log reduction: organism against time',
      type: 'screening',
      help: 'The whole 28 day challenge in ONE table. Press “Preservative challenge, 28 days” and it lays out a row for each of the five USP organisms — S. aureus, E. coli, P. aeruginosa, C. albicans, A. brasiliensis — with columns for days 0, 7, 14 and 28. For a non-sterile nasal product in USP Category 2, bacteria must fall at least 2.0 log by day 14 with no increase to day 28, and yeasts and moulds must not increase from the initial count at day 14 or 28. Check which category the current chapter gives your product: sterile nasal products sit in Category 1, which is stricter.',
    },
    {
      id: 'criteria',
      label: 'Which criteria you are judging against',
      type: 'select',
      options: ['USP <51> Category 2 (non-sterile nasal)', 'USP <51> Category 1 (sterile nasal)', 'Ph. Eur. 5.1.3 criteria A', 'Ph. Eur. 5.1.3 criteria B'],
      help: 'Copy them out of the chapter and edition your laboratory follows, and say which. Ph. Eur. criteria B are for cases where A cannot be met for justified reasons, and using B needs the justification written down.',
    },
    { id: 'aetVerdict', label: 'Does it pass?', type: 'select', options: ['Passes', 'Fails on bacteria', 'Fails on yeasts or moulds', 'Not yet complete'] },

    // -------------------------------------------------------------- microbial limits
    {
      id: 'tamc',
      label: 'Total aerobic microbial count',
      type: 'replicates',
      unit: 'CFU/mL',
      help: 'The limit reported for nasal preparations is 10² CFU/mL. Fungi growing on the bacterial medium count towards this total.',
    },
    {
      id: 'tymc',
      label: 'Total yeasts and moulds',
      type: 'replicates',
      unit: 'CFU/mL',
      help: 'The limit reported for nasal preparations is 10¹ CFU/mL. Bacteria growing on the fungal medium count towards this total.',
    },
    {
      id: 'specified',
      label: 'Specified organisms absent in 1 mL',
      type: 'select',
      options: ['Both absent', 'S. aureus found', 'P. aeruginosa found', 'Both found', 'Not yet tested'],
      help: 'Absence of Staphylococcus aureus and of Pseudomonas aeruginosa is required for nasal preparations. P. aeruginosa is the one that grows in water, which is what this product mostly is.',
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
