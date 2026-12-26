/**
 * THE SPINE: the thesis as a fixed, numbered structure.
 *
 * Until now the app let you type a chapter number and a chapter title into a
 * record, which is honest but useless for checking anything. "4.3" typed in
 * one place and "4.3" typed in another are two strings that happen to match;
 * nothing can tell you that 4.4 was never written, because nothing knows 4.4
 * is supposed to exist.
 *
 * This file says what is supposed to exist. It is the standard shape of a
 * pharmaceutics master's thesis on a formulation topic, numbered the way the
 * chapters of this one are numbered, with each subsection naming the sections
 * of the notebook that feed it.
 *
 * WHAT IT IS NOT
 *
 * It is not a rule. Every university differs, every supervisor has a
 * preference, and a spine that refused to bend would be worse than no spine
 * at all. So:
 *
 *   - nothing here stops you writing a chapter that is not in the spine;
 *   - nothing here is written into your notebook at setup;
 *   - a subsection you do not want is marked "not in my thesis" and stays
 *     out of every count afterwards.
 *
 * What it does is let the app ask a question it could not ask before: of the
 * structure you have agreed to, what is not written yet, and what is written
 * with nothing behind it?
 *
 * THE FEEDS, AND WHY THEY ARE IDS
 *
 * Each subsection names section ids rather than names, because ids do not
 * change and names do. A feed that no longer resolves is reported rather than
 * dropped — if a section has been deleted, the subsection it fed is now
 * unsupported, and that is worth knowing.
 */

import type { Vault } from './vault';

export interface SpineEntry {
  /** The number as it is written: '1', '1.1', '4.10'. */
  number: string;
  title: string;
  /** One line on what belongs in it. */
  about: string;
  /** Section ids of the notebook that hold the evidence for it. */
  feeds?: string[];
  /** True for a chapter heading rather than a subsection. */
  chapter?: boolean;
  /**
   * Written before the bench work, from reading alone. Marking these lets
   * the app say what you could be drafting tonight rather than in June.
   */
  earlyDraft?: boolean;
}

/**
 * The spine.
 *
 * Chapter One carries the literature review, which is how this thesis is
 * arranged: the review bays are 1.1 to 1.8, the prior-art table is 1.9, the
 * gaps are 1.10, and the objectives that answer them close the chapter.
 */
export const SPINE: SpineEntry[] = [
  { number: '1', title: 'Introduction and literature review', about: 'Why this work, and what is already known.', chapter: true },
  { number: '1.1', title: 'Migraine and its burden', about: 'The condition, its prevalence and why fast relief matters.', earlyDraft: true },
  { number: '1.2', title: 'Triptans and 5-HT1 receptor agonists', about: 'The class, its mechanism and where it fails.', earlyDraft: true },
  { number: '1.3', title: 'Sumatriptan succinate', about: 'The molecule: physicochemistry, pharmacokinetics, existing products and their shortcomings.', feeds: ['pre-drug', 'pre-ph', 'pre-materials'], earlyDraft: true },
  { number: '1.4', title: 'The intranasal route and nose-to-brain delivery', about: 'Anatomy, mucociliary clearance, the volume a nose will hold, and the evidence for direct transport.', earlyDraft: true },
  { number: '1.5', title: 'In situ gelling systems', about: 'The three triggers — ion, temperature, pH — and why an ion-triggered system suits the nose.', earlyDraft: true },
  { number: '1.6', title: 'Low-acyl gellan gum', about: 'Structure, the cation mechanism, and what is known about its behaviour at nasal calcium.', feeds: ['pre-gellan', 'pre-snf'], earlyDraft: true },
  { number: '1.7', title: 'Permeation enhancers and dodecyl maltoside', about: 'Why an enhancer, what DDM does, and the safety ceiling on it.', feeds: ['pre-components'], earlyDraft: true },
  { number: '1.8', title: 'Nasal spray devices and regulatory guidance', about: 'The pump, the tests regulators expect, and the guidance documents that name them.', feeds: ['pre-spray-perf', 'pre-container'], earlyDraft: true },
  { number: '1.9', title: 'Prior art', about: 'The table of what has been done, study by study.', feeds: ['lit-prior'], earlyDraft: true },
  { number: '1.10', title: 'Gaps in the literature', about: 'What the prior art leaves open, numbered.', feeds: ['lit-gaps'], earlyDraft: true },
  { number: '1.11', title: 'Aim and objectives', about: 'The aim, then the numbered objectives, each closing a numbered gap.', feeds: ['lit-objectives'], earlyDraft: true },

  { number: '2', title: 'Materials and methods', about: 'Everything you did, in enough detail for someone else to repeat it.', chapter: true },
  { number: '2.1', title: 'Materials and equipment', about: 'What you used, from whom, with lot numbers and certificates.', feeds: ['materials', 'pre-materials'], earlyDraft: true },
  { number: '2.2', title: 'Analytical methods', about: 'The UV method and the stability-indicating HPLC assay, with their validation.', feeds: ['uv', 'procedures'], earlyDraft: true },
  { number: '2.3', title: 'Quality by design', about: 'The target product profile, the quality attributes and the risk assessment that set the design.', feeds: ['qbd'], earlyDraft: true },
  { number: '2.4', title: 'Preformulation methods', about: 'Solubility, the pH profile, compatibility, the gellan ladder and the nasal-fluid work.', feeds: ['pre-drug', 'pre-ph', 'pre-gellan', 'pre-snf', 'pre-components', 'pre-binding'], earlyDraft: true },
  { number: '2.5', title: 'Experimental design', about: 'The design chosen, its factors, levels and responses, and why that design.', feeds: ['design', 'batches'], earlyDraft: true },
  { number: '2.6', title: 'Preparation of the in situ gel', about: 'The method, step by step, with the controls.', feeds: ['batches', 'procedures'], earlyDraft: true },
  { number: '2.7', title: 'Evaluation methods', about: 'Every test applied to the batches, each with its source.', feeds: ['eval-rheology', 'eval-sol-gel', 'eval-spray', 'eval-release', 'eval-permeation', 'eval-mucoadhesion', 'eval-stability'], earlyDraft: true },
  { number: '2.8', title: 'Statistical analysis', about: 'Which tests, which software, which significance level, and the assumptions checked.', feeds: ['design'], earlyDraft: true },

  { number: '3', title: 'Results', about: 'What you found, without interpreting it.', chapter: true },
  { number: '3.1', title: 'Analytical method and calibration', about: 'Linearity, accuracy, precision and specificity, as measured.', feeds: ['uv'] },
  { number: '3.2', title: 'Preformulation results', about: 'Solubility, pH profile, compatibility, thermal and spectroscopic data.', feeds: ['pre-drug', 'pre-ph', 'pre-materials', 'pre-binding'] },
  { number: '3.3', title: 'The gellan ladder and gelation in nasal fluid', about: 'Every rung, its grade and its time to gel.', feeds: ['pre-gellan', 'pre-snf'] },
  { number: '3.4', title: 'Spray performance of the screening solutions', about: 'Shot weight, pattern, plume and droplet size before the design.', feeds: ['pre-spray-perf'] },
  { number: '3.5', title: 'The decision gate', about: 'Which candidates went into the design, and which did not, with the numbers behind each.', feeds: ['pre-gate'] },
  { number: '3.6', title: 'Design batches and their responses', about: 'The design matrix as run, with every response.', feeds: ['batches'] },
  { number: '3.7', title: 'Rheology and gelation of the design batches', about: 'Flow curves, the sol–gel transition and gel strength.', feeds: ['eval-rheology', 'eval-sol-gel', 'eval-viscosity'] },
  { number: '3.8', title: 'Release, permeation and mucoadhesion', about: 'The in vitro and ex vivo results.', feeds: ['eval-release', 'eval-permeation', 'eval-mucoadhesion'] },
  { number: '3.9', title: 'Model fitting and optimisation', about: 'The models, their diagnostics, the surfaces and the optimum.', feeds: ['design'] },
  { number: '3.10', title: 'The optimised formulation and its confirmation', about: 'Predicted against observed, with the confidence interval.', feeds: ['batches', 'eval-content'] },
  { number: '3.11', title: 'Stability and safety', about: 'ICH stability and the mucosal safety work.', feeds: ['eval-stability', 'pre-irritation', 'pre-micro'] },

  { number: '4', title: 'Discussion', about: 'What the results mean, against the literature in Chapter One.', chapter: true },
  { number: '4.1', title: 'The analytical method', about: 'Whether it was fit for purpose, and how it compares with published methods.' },
  { number: '4.2', title: 'What preformulation decided', about: 'How the physicochemistry set the boundaries of the design.' },
  { number: '4.3', title: 'Gelation behaviour of gellan at nasal calcium', about: 'Your ladder against what has been reported, and why they differ where they do.' },
  { number: '4.4', title: 'The effect of the enhancer', about: 'What DDM did, at what level, and at what cost.' },
  { number: '4.5', title: 'Sprayability against gelling strength', about: 'The central tension of the formulation, and where you resolved it.' },
  { number: '4.6', title: 'The design and its models', about: 'Whether the models were adequate, what the interactions mean physically.' },
  { number: '4.7', title: 'Release and permeation', about: 'The mechanism, the kinetics, and the comparison with the marketed route.' },
  { number: '4.8', title: 'Safety and stability', about: 'What the safety data support, and what they do not.' },
  { number: '4.9', title: 'How each objective was answered', about: 'Objective by objective, against the gaps in 1.10. This is the subsection an examiner reads most closely.', feeds: ['lit-objectives', 'lit-gaps'] },
  { number: '4.10', title: 'Limitations', about: 'What this study cannot say, written by you before anyone else says it.' },

  { number: '5', title: 'Conclusions and recommendations', about: 'What is now known, and what should be done next.', chapter: true },
  { number: '5.1', title: 'Conclusions', about: 'One short paragraph per objective. No new data, no new citations.', feeds: ['lit-objectives'] },
  { number: '5.2', title: 'Recommendations for further work', about: 'The gaps you opened, and the obvious next experiments.' },
  { number: '5.3', title: 'Contribution of this work', about: 'The sentence the thesis exists to be able to write.' },
];

/** Just the chapter headings. */
export function chapters(): SpineEntry[] {
  return SPINE.filter((e) => e.chapter);
}

/** The subsections of one chapter, by its number. */
export function subsections(chapterNumber: string): SpineEntry[] {
  return SPINE.filter((e) => !e.chapter && e.number.split('.')[0] === chapterNumber);
}

/** How one subsection stands. */
export interface SpineStanding {
  entry: SpineEntry;
  /** Sections it names that are in the notebook, with what they hold. */
  feeds: { id: string; name: string | null; entries: number }[];
  /** Sections it names that are not in the notebook at all. */
  missingFeeds: string[];
  /** Is there a draft in Thesis writing whose number matches? */
  drafted: boolean;
  /** Could it be drafted now, from reading alone? */
  readyToWrite: boolean;
}

/**
 * Where each part of the spine stands against the notebook.
 *
 * `drafted` is deliberately generous: it matches a Thesis writing record
 * whose chapter number is this entry's number, or whose number is the
 * chapter this entry belongs to. A student drafting chapter 2 in one record
 * has drafted 2.4, and pretending otherwise would make the screen a liar.
 */
export function spineStanding(v: Vault): SpineStanding[] {
  const schemas = v.schemas();
  const drafts = v.list('writing');
  const drafted = new Set<string>();
  for (const d of drafts) {
    const n = d.data.number;
    const text = typeof n === 'number' ? String(n) : typeof n === 'string' ? n.trim() : '';
    if (!text) continue;
    const body = typeof d.data.draft === 'string' ? d.data.draft.trim() : '';
    if (!body) continue;
    drafted.add(text);
  }

  return SPINE.filter((e) => !e.chapter).map((entry) => {
    const feeds: SpineStanding['feeds'] = [];
    const missingFeeds: string[] = [];
    for (const id of entry.feeds ?? []) {
      const schema = schemas.find((s) => s.id === id);
      if (!schema) {
        missingFeeds.push(id);
        continue;
      }
      const entries = v.list(id).filter((r) => schema.fields.some((f) => {
        const value = r.data[f.id];
        return value != null && value !== '';
      })).length;
      feeds.push({ id, name: schema.name, entries });
    }
    const chapterNumber = entry.number.split('.')[0];
    return {
      entry,
      feeds,
      missingFeeds,
      drafted: drafted.has(entry.number) || drafted.has(chapterNumber),
      readyToWrite: entry.earlyDraft === true,
    };
  });
}

/** One line: how much of the spine is drafted. */
export function spineSummary(v: Vault): string {
  const rows = spineStanding(v);
  const done = rows.filter((r) => r.drafted).length;
  const writable = rows.filter((r) => !r.drafted && r.readyToWrite).length;
  const parts = [`${done} of ${rows.length} subsections drafted`];
  if (writable) parts.push(`${writable} could be written now, from reading alone`);
  return parts.join(' · ');
}
