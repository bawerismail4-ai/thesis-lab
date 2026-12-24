/**
 * What a claim in this app rests on, and how strong that is.
 *
 * Shared by every written-out chapter - the Quality by Design dossier, the
 * UV method - so that one badge means the same thing wherever it appears.
 *
 * THE GRADES, AND WHY THE LAST ONE MATTERS MOST
 *
 *  - `guideline`  ICH, a pharmacopoeia, or a regulator's guidance.
 *  - `label`      An approved product doing the same job.
 *  - `literature` A published study.
 *  - `reasoned`   A decision taken here from mechanism and context, with no
 *                 external source behind it.
 *
 * Several choices in this thesis are sound and simply not published. The
 * temptation is to hang a loosely related citation on them so a table looks
 * uniformly sourced. That is how fabricated justification gets into a
 * thesis. A row marked `reasoned` says: this is my argument, here is the
 * mechanism, and no, there is no paper. That answer survives a viva. A
 * citation that does not say what it is claimed to say does not.
 */

export type Evidence = 'guideline' | 'label' | 'literature' | 'reasoned';

export interface Source {
  id: string;
  kind: Evidence;
  /** Short name used in the tables. */
  short: string;
  /** The full citation, ready to paste into a reference list. */
  full: string;
  /** Which part of it carries the point. */
  locator?: string;
  doi?: string;
  url?: string;
  /**
   * What this source actually says, in one or two sentences.
   *
   * The most useful column in a reference table and the one usually left
   * out. A bare citation asks the reader to take on trust that it supports
   * the claim; this says what you would find if you opened it, which is
   * also how a wrong citation gets caught.
   */
  note?: string;
}

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  guideline: 'Guideline',
  label: 'Approved product',
  literature: 'Published study',
  reasoned: 'Reasoned here',
};

export const EVIDENCE_NOTE: Record<Evidence, string> = {
  guideline:
    'A regulator or a pharmacopoeia requires this, or recommends it in terms a reviewer will expect you to have followed.',
  label:
    'An approved product does this. Not a rule, but proof that a regulator has accepted it at least once for the same job.',
  literature:
    'A published study found this. Weigh it by how the study was designed, and remember it was a particular formulation, which may not behave like yours.',
  reasoned:
    'A decision taken here from mechanism and context, with no paper behind it. Say so in the thesis. An honest argument stands; a citation that does not say what you claim does not.',
};

/** Look one up in any list of sources. */
export function findSource(list: readonly Source[], id: string): Source | undefined {
  return list.find((s) => s.id === id);
}
