/**
 * The sources behind the gellan-only ladder.
 *
 * Every preparation step and every evaluation in this subsection names where
 * it came from. Where no source could be found, the entry is graded
 * "reasoned here" and says so, rather than borrowing authority it does not
 * have. See src/core/evidence.ts for what the grades mean.
 */

export type { Evidence, Source } from '../core/evidence';
export { EVIDENCE_LABEL, EVIDENCE_NOTE } from '../core/evidence';

import type { Source } from '../core/evidence';
import { findSource } from '../core/evidence';

export const GELLAN_SOURCES: Source[] = [
  {
    id: 'fda-nasal-2002',
    kind: 'guideline',
    short: 'FDA nasal spray CMC guidance, 2002',
    full: 'Guidance for Industry. Nasal Spray and Inhalation Solution, Suspension, and Spray Drug Products - Chemistry, Manufacturing, and Controls Documentation. U.S. Department of Health and Human Services, Food and Drug Administration, Center for Drug Evaluation and Research (CDER), July 2002.',
    url: 'https://www.fda.gov/media/70857/download',
    note: 'The source of the whole sprayability battery here, and of every number quoted with it. Read directly for this chapter rather than from memory, so the wording below is the guidance\u2019s own.',
  },
  {
    id: 'galgatte-2014',
    kind: 'literature',
    short: 'Galgatte et al. 2014, sumatriptan nasal in situ gel',
    full: 'Galgatte UC, Kumbhar AB, Chaudhari PD. Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation. Drug Delivery. 2014;21(1):62-73.',
    doi: '10.3109/10717544.2013.849778',
    note: 'The closest published precedent to this thesis: the same drug, deacetylated gellan gum, simulated nasal fluid at pH 6.4 and 34 \u00b0C. Gellan was studied at 0.2, 0.3 and 0.4 % w/v, dispersed in double distilled water, heated to 90 \u00b0C with stirring until dissolved, then cooled to room temperature.',
  },
  {
    id: 'salbutamol-gellan',
    kind: 'literature',
    short: 'Salbutamol gellan nasal in situ gel',
    full: 'Ion activated in situ gel of gellan gum containing salbutamol sulphate for nasal administration. International Journal of Biological Macromolecules, 2016.',
    url: 'https://www.sciencedirect.com/science/article/abs/pii/S0141813016301763',
    note: 'Gellan at 0.2 to 0.5 % w/v, dispersions stirred for 20 min at 85 to 90 \u00b0C. A second independent hydration protocol, close to Galgatte\u2019s.',
  },
  {
    id: 'gastrodin-gellan',
    kind: 'literature',
    short: 'Gastrodin gellan nasal in situ gel',
    full: 'Ion-sensitive in situ nasal gel of gastrodin. Research article, Europe PMC PMC3225523.',
    url: 'https://europepmc.org/api/getPdf?pmcid=PMC3225523',
    note: 'Gellan dissolved in deionised water in a 90 \u00b0C water bath with stirring until all solids dissolved, then cooled; used at 0.5 % as the gelling agent. A third protocol agreeing on 90 \u00b0C.',
  },
  {
    id: 'risperidone-gellan',
    kind: 'literature',
    short: 'Gellan nasal hydrogels for risperidone micelles, 2025',
    full: 'Gellan Gum-Based In Situ Hydrogels for Nasal Delivery of Polymeric Micelles Loaded with Risperidone. Gels. 2025;11(6):404.',
    doi: '10.3390/gels11060404',
    note: 'The source of the three-step gelation capacity scale used here (+ gels but slips from the vial, ++ between slipping and firm, +++ firm and does not slip). Also reports gellan formulations that were transparent at lower polymer levels and cloudy at higher ones, with pH 5.2 to 5.8.',
  },
  {
    id: 'nasal-gel-review-2023',
    kind: 'literature',
    short: 'Nasal gel review, 2023',
    full: 'The prescription design and key properties of nasal gel for CNS drug delivery: A review. European Journal of Pharmaceutical Sciences, 2023.',
    url: 'https://www.sciencedirect.com/science/article/pii/S0928098723002531',
    note: 'Collects post-transition gel viscosities across nasal in situ gels, reported there as roughly 56 to 4681 cP, with a gel strength near 89 g considered suitable for nasal use. Quoted here as the spread the literature shows, not as a specification.',
  },
  {
    id: 'usp-601',
    kind: 'guideline',
    short: 'USP <601>',
    full: 'United States Pharmacopeia, General Chapter <601> Inhalation and Nasal Drug Products: Aerosols, Sprays, and Powders - Performance Quality Tests.',
    note: 'The compendial home of delivered-dose uniformity for nasal sprays. Named here for completeness; the operative detail in this chapter is taken from the FDA guidance, which is the document that was read.',
  },
  {
    id: 'pheur-0676',
    kind: 'guideline',
    short: 'Ph. Eur. 0676',
    full: 'European Pharmacopoeia, monograph 0676, Nasal preparations.',
    note: 'The European monograph for nasal preparations, including uniformity of delivered dose for multidose containers.',
  },
  {
    id: 'reasoned-gellan',
    kind: 'reasoned',
    short: 'Reasoned here',
    full: 'A decision taken for this thesis from the sources around it, not copied from any one of them. The reasoning is written out wherever this is cited.',
    note: 'Used deliberately. A design decision dressed up as a citation is worse than an honest design decision.',
  },
];

export function gellanSource(id: string): Source | undefined {
  return findSource(GELLAN_SOURCES, id);
}
