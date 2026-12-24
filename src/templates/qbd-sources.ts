/**
 * Where every line of the Quality by Design dossier comes from.
 *
 * WHY THIS FILE EXISTS SEPARATELY
 *
 * A target in a QbD dossier is worth exactly as much as the thing it is
 * justified by, and in a viva the question is never "what is your limit?"
 * but "why that limit?". So no row of the dossier carries a number without
 * pointing at a source here, and every source here is a real document with
 * a DOI or a public address you can open and check.
 *
 * THE EVIDENCE GRADES, AND WHY THEY MATTER MORE THAN THE CITATIONS
 *
 * Not all justification is the same kind of thing, and running the four
 * kinds together is how a dossier ends up indefensible.
 *
 *  - `guideline`  ICH, a pharmacopoeia, or a regulator's guidance. Binding
 *                 or near enough. "The pharmacopoeia requires it."
 *  - `label`      An approved product doing the same job. Not a rule, but
 *                 proof that a regulator has already accepted it once.
 *  - `literature` A published study. Evidence, with whatever weight its
 *                 design earns; always for a particular formulation, which
 *                 may not be yours.
 *  - `reasoned`   A decision taken in this work from mechanism and context,
 *                 with no external source behind it.
 *
 * THAT LAST GRADE IS THE IMPORTANT ONE. Several choices in this formulation
 * are sound, defensible, and simply not published - the use of a non-ionic
 * tonicity agent in an ion-triggered system is the clearest case. The
 * temptation is to hang a loosely related citation on them so the table
 * looks uniformly sourced. That is how fabricated justification gets into a
 * thesis. A row marked `reasoned` says: this is my argument, here is the
 * mechanism it rests on, and no, there is no paper. That answer survives a
 * viva. A citation that does not say what it is claimed to say does not.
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
}

export const SOURCES: Source[] = [
  // ---------------------------------------------------------- guidelines ----
  {
    id: 'ich-q8',
    kind: 'guideline',
    short: 'ICH Q8(R2)',
    full: 'International Council for Harmonisation. ICH Harmonised Tripartite Guideline Q8(R2): Pharmaceutical Development. Geneva: ICH; 2009.',
    locator: 'Part II, sections 1-2 (QTPP, critical quality attributes, design space)',
    url: 'https://database.ich.org/sites/default/files/Q8%28R2%29%20Guideline.pdf',
  },
  {
    id: 'ich-q9',
    kind: 'guideline',
    short: 'ICH Q9(R1)',
    full: 'International Council for Harmonisation. ICH Harmonised Guideline Q9(R1): Quality Risk Management. Geneva: ICH; 2023.',
    locator: 'Annex I (risk management tools: FMEA, fishbone, risk ranking and filtering)',
    url: 'https://database.ich.org/sites/default/files/ICH_Q9%28R1%29_Guideline_Step4_2022_1219.pdf',
  },
  {
    id: 'ich-q10',
    kind: 'guideline',
    short: 'ICH Q10',
    full: 'International Council for Harmonisation. ICH Harmonised Tripartite Guideline Q10: Pharmaceutical Quality System. Geneva: ICH; 2008.',
    locator: 'Section 1.6 (control strategy)',
    url: 'https://database.ich.org/sites/default/files/Q10%20Guideline.pdf',
  },
  {
    id: 'ich-q1a',
    kind: 'guideline',
    short: 'ICH Q1A(R2)',
    full: 'International Council for Harmonisation. ICH Harmonised Tripartite Guideline Q1A(R2): Stability Testing of New Drug Substances and Products. Geneva: ICH; 2003.',
    locator: 'Sections 2.2.7 (storage conditions) and 2.2.3 (stress testing)',
    url: 'https://database.ich.org/sites/default/files/Q1A%28R2%29%20Guideline.pdf',
  },
  {
    id: 'ich-q2',
    kind: 'guideline',
    short: 'ICH Q2(R2)',
    full: 'International Council for Harmonisation. ICH Harmonised Guideline Q2(R2): Validation of Analytical Procedures. Geneva: ICH; 2023.',
    url: 'https://database.ich.org/sites/default/files/ICH_Q2%28R2%29_Guideline_2023_1130.pdf',
  },
  {
    id: 'ich-q14',
    kind: 'guideline',
    short: 'ICH Q14',
    full: 'International Council for Harmonisation. ICH Harmonised Guideline Q14: Analytical Procedure Development. Geneva: ICH; 2023.',
    url: 'https://database.ich.org/sites/default/files/ICH_Q14_Guideline_2023_1116.pdf',
  },
  {
    id: 'fda-nasal-cmc',
    kind: 'guideline',
    short: 'FDA nasal CMC guidance (2002)',
    full: 'US Food and Drug Administration, CDER. Guidance for Industry: Nasal Spray and Inhalation Solution, Suspension, and Spray Drug Products - Chemistry, Manufacturing, and Controls Documentation. Rockville, MD: FDA; 2002.',
    locator: 'Section III.B (droplet size distribution, spray pattern, plume geometry, pump delivery, drug content uniformity)',
    url: 'https://www.fda.gov/media/70857/download',
  },
  {
    id: 'pheur-0676',
    kind: 'guideline',
    short: 'Ph. Eur. 0676',
    full: 'European Pharmacopoeia. Monograph 0676: Nasal Preparations (Nasalia). Strasbourg: EDQM, Council of Europe. [Cite the edition and supplement your library holds.]',
    locator: 'Production, and tests for liquid nasal preparations',
  },
  {
    id: 'usp-601',
    kind: 'guideline',
    short: 'USP <601>',
    full: 'United States Pharmacopeia. General Chapter <601>: Inhalation and Nasal Drug Products - Aerosols, Sprays, and Powders: Performance Quality Tests. Rockville, MD: USP. [Cite the USP-NF edition your library holds.]',
    locator: 'Spray content uniformity, droplet size distribution, spray pattern and plume geometry for nasal sprays',
  },
  {
    id: 'pheur-514',
    kind: 'guideline',
    short: 'Ph. Eur. 5.1.4',
    full: 'European Pharmacopoeia. General Chapter 5.1.4: Microbiological Quality of Non-sterile Pharmaceutical Preparations and Substances for Pharmaceutical Use. Strasbourg: EDQM.',
    locator: 'Acceptance criteria for preparations for nasal use',
  },
  {
    id: 'pheur-513',
    kind: 'guideline',
    short: 'Ph. Eur. 5.1.3',
    full: 'European Pharmacopoeia. General Chapter 5.1.3: Efficacy of Antimicrobial Preservation. Strasbourg: EDQM.',
    locator: 'Criteria A and B for topical preparations',
  },

  // -------------------------------------------------------------- labels ----
  {
    id: 'tosymra',
    kind: 'label',
    short: 'Tosymra label (2019)',
    full: 'US Food and Drug Administration. TOSYMRA (sumatriptan) nasal spray, 10 mg - Prescribing Information. NDA 210884. Silver Spring, MD: FDA; 2019.',
    locator:
      'Sections 3 (dosage form), 11 (description, including 0.20% w/w dodecyl maltoside) and 12.3 (pharmacokinetics: median Tmax 10 min, range 5-23 min; mean Cmax 51.8 ng/mL; relative bioavailability about 87% of a 4 mg subcutaneous dose)',
    url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210884s000lbl.pdf',
  },
  {
    id: 'imitrex-nasal',
    kind: 'label',
    short: 'Imitrex nasal spray label',
    full: 'US Food and Drug Administration. IMITREX (sumatriptan) Nasal Spray - Prescribing Information. NDA 020626. Silver Spring, MD: FDA. [Cite the revision you consult.]',
    locator: 'Sections 2 and 3 (5 mg and 20 mg single-dose unit strengths, one actuation per nostril)',
    url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2008/020626s025lbl.pdf',
  },

  // ---------------------------------------------------------- literature ----
  {
    id: 'galgatte-2014',
    kind: 'literature',
    short: 'Galgatte et al. 2014',
    full: 'Galgatte UC, Kumbhar AB, Chaudhari PD. Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation. Drug Delivery. 2014;21(1):62-73.',
    locator:
      'The closest published precedent for this formulation: sumatriptan succinate in a mucoadhesive ion-activated in situ gel on deacetylated (low-acyl) gellan gum, optimised with a 3^2 factorial design and gelled by the cations of simulated nasal fluid at 32-34 C',
    doi: '10.3109/10717544.2013.849778',
    url: 'https://www.tandfonline.com/doi/full/10.3109/10717544.2013.849778',
  },
  {
    id: 'gellan-intranasal-2024',
    kind: 'literature',
    short: 'Gellan intranasal review 2024',
    full: 'Recent opportunities and application of gellan gum based drug delivery system for intranasal route. [Review]. PMC11555193.',
    locator:
      'Why deacetylated gellan rather than high-acyl: it is the grade suited to ionic gelation and has the lower viscosity needed to spray. Also collects the gellan concentrations used in published nasal systems (0.1-0.45% w/v across several drugs)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11555193/',
  },
  {
    id: 'insitu-nasal-2024',
    kind: 'literature',
    short: 'In situ nasal gels review 2024',
    full: 'In Situ Gels for Nasal Delivery: Formulation, Characterization and Applications. Macromolecular Materials and Engineering. 2024.',
    locator:
      'Mechanism of ion-triggered gelation: Na+, K+ and Ca2+ at nasal concentrations chelate the glucuronic acid units, double helices form and crosslink; a deacetylated gellan system gelling within 10-15 s in simulated nasal fluid',
    doi: '10.1002/mame.202400356',
    url: 'https://onlinelibrary.wiley.com/doi/pdfdirect/10.1002/mame.202400356',
  },
  {
    id: 'alkylsaccharide-2023',
    kind: 'literature',
    short: 'Alkylsaccharide enhancers review 2023',
    full: 'Optimizing Absorption for Intranasal Delivery of Drugs Targeting the Central Nervous System Using Alkylsaccharide Permeation Enhancers. [Review]. PMC10458890; 2023.',
    locator:
      'Dodecyl maltoside as an intranasal permeation enhancer, its clinical safety record as an excipient, and the contrast with conventional nasal sumatriptan, whose bioavailability is about 17% with slow absorption',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10458890/',
  },
  {
    id: 'nasal-volume',
    kind: 'literature',
    short: 'Nasal delivery reviews on dose volume',
    full: 'Reviews of intranasal drug delivery converging on a usable dose volume of roughly 100-150 microlitres per nostril, set by the absorptive surface and the volume the cavity holds before run-off. [Replace with the specific review you cite in your introduction.]',
    locator: 'Dose volume constraint and mucociliary clearance as the limit on residence time',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9829802',
  },
  {
    id: 'kirchmajer-2014',
    kind: 'literature',
    short: 'Kirchmajer et al. 2014',
    full: 'Kirchmajer DM, Steinhoff B, Warren H, Clark R, in het Panhuis M. Enhanced gelation properties of purified gellan gum. Carbohydrate Research. 2014;388:125-129. PMID 24637048.',
    locator:
      'Two things this dossier leans on. First, hot dissolution is what develops gelling ability, and the salt form changes the dissolution and gel transition temperatures. Second, and more important here: commercial gellan gums are sold carrying trace cations, and those trace cations have been shown to affect the gelation and mechanical properties of the resulting hydrogels - which is the published basis for treating the residual cation content of the lot as a critical material attribute',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24637048/',
  },
  {
    id: 'tavagnacco-2023',
    kind: 'literature',
    short: 'Tavagnacco et al. 2023',
    full: 'Tavagnacco L, Chiessi E, Severini L, Franco S, Buratti E, Capocefalo A, Brasili F, Mosca Conte A, Missori M, Angelini R, Sennato S, Mazzuca C, Zaccarelli E. Molecular origin of the two-step mechanism of gellan aggregation. Science Advances. 2023;9(10):eadg4392.',
    locator:
      'Gellan aggregates in two stages - double helices form first, then assemble into higher-order superstructures - with divalent cations leading both steps. This is why a gellan solution is not finished when it looks finished, and why a fixed maturation hold before measurement is a real control and not fussiness. NOTE: the paper establishes the two-step mechanism; it is not the source for any particular number of hours. Treat the overnight hold as a practical precaution, and if you want to state a time, measure the approach to a steady viscosity in your own system and report that',
    doi: '10.1126/sciadv.adg4392',
    url: 'https://www.science.org/doi/10.1126/sciadv.adg4392',
  },

  // ------------------------------------------------------------ reasoned ----
  {
    id: 'reasoned',
    kind: 'reasoned',
    short: 'Reasoned in this work',
    full:
      'A decision taken in this work from the mechanism of the formulation and the context of the study, with no external source behind it. The reasoning is given in the row itself and should appear in the thesis as the argument it is, not dressed up as a citation.',
  },
];

export function source(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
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
