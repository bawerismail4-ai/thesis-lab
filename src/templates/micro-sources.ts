import type { Source } from '../core/evidence';

/**
 * Sources for the microbial quality and preservative chapter.
 *
 * This is the most regulated part of the whole preformulation chapter, and
 * the only part where a pharmacopoeia states numbers you must meet rather
 * than guidance you should consider.
 */
export const MICRO_SOURCES: Source[] = [
  {
    id: 'pheur-0676-preservative',
    kind: 'guideline',
    short: 'Ph. Eur. 0676, Nasal preparations: the preservative requirement',
    full: 'European Pharmacopoeia, monograph 0676, Nasal preparations (01/2021:0676), under Production and Definition.',
    note: 'Aqueous nasal preparations supplied in multidose containers contain a suitable preservative at a suitable concentration, except where the preparation itself has adequate antimicrobial properties or where otherwise justified and authorised. Where a preservative is used, the monograph requires that its need and its effectiveness be demonstrated during development, with a stated test method and criteria for judging the preservative properties. "Justified" is a real option here, not a loophole: a single-dose container removes the requirement.',
  },
  {
    id: 'pheur-514',
    kind: 'guideline',
    short: 'Ph. Eur. 5.1.4, Microbiological quality of non-sterile preparations',
    full: 'European Pharmacopoeia, general chapter 5.1.4, Microbiological quality of non-sterile pharmaceutical preparations and substances for pharmaceutical use. Acceptance criteria for preparations for nasal use.',
    note: 'For nasal use the limits reported are a total aerobic microbial count of 10^2 CFU per gram or millilitre, a total combined yeasts and moulds count of 10^1, and absence of Staphylococcus aureus and of Pseudomonas aeruginosa in 1 g or 1 mL. Two counting rules catch people out: fungi growing on the bacterial medium count towards the bacterial total, and bacteria on the fungal plate count towards the fungal total. These figures were read from secondary transcriptions of the chapter, so confirm them against the current edition before writing them into a specification.',
  },
  {
    id: 'pheur-513',
    kind: 'guideline',
    short: 'Ph. Eur. 5.1.3, Efficacy of antimicrobial preservation',
    full: 'European Pharmacopoeia, general chapter 5.1.3, Efficacy of antimicrobial preservation.',
    note: 'The European test for whether a preservative works. It gives log reduction criteria at set intervals, and distinguishes A criteria (the standard to aim for) from B criteria (acceptable where the A criteria cannot be met for justified reasons). Copy the criteria out of the chapter edition your laboratory follows: they differ from the USP ones and the two must not be mixed in one table.',
  },
  {
    id: 'usp-51',
    kind: 'guideline',
    short: 'USP <51>, Antimicrobial Effectiveness Testing',
    full: 'United States Pharmacopeia, general chapter <51> Antimicrobial Effectiveness Testing.',
    note: 'The five challenge organisms are Staphylococcus aureus, Escherichia coli, Pseudomonas aeruginosa, Candida albicans and Aspergillus brasiliensis. Products are grouped into categories: a NON-STERILE nasal product normally falls in Category 2, where bacteria must fall by at least 2.0 log from the initial count by day 14 with no increase to day 28, and yeasts and moulds must not increase from the initial count at day 14 or day 28. STERILE nasal products sit in Category 1, which is stricter. Secondary sources disagree about where nasal products sit, so check which category the current chapter assigns yours before you set the criteria.',
  },
  {
    id: 'usp-limits',
    kind: 'guideline',
    short: 'USP <61>, <62> and <1111>: microbial enumeration and limits',
    full: 'United States Pharmacopeia, general chapters <61> Microbiological Examination of Nonsterile Products: Microbial Enumeration Tests, <62> Tests for Specified Microorganisms, and <1111> Microbiological Attributes of Nonsterile Pharmaceutical Products.',
    note: 'The counting methods and the acceptance criteria. <1111> gives nasal products the same limits as the European chapter: total aerobic count 10^2, yeasts and moulds 10^1, absence of S. aureus and P. aeruginosa. <61> covers how to count and, importantly, requires the recovery method to be validated for your product first - a preserved product will suppress the organisms you are trying to count unless the preservative is neutralised.',
  },
  {
    id: 'bkc-anionic',
    kind: 'reasoned',
    short: 'Reasoned here: why cationic preservatives are ruled out',
    full: 'A conclusion drawn for this project from the charge on the two materials, not a figure read from any one source.',
    note: 'Benzalkonium chloride is the usual preservative in nasal sprays, and it is a quaternary ammonium cation. Deacetylated gellan gum is anionic through its free carboxylate groups, which is exactly why calcium gels it. Putting a polycation and a polyanion in one bottle is the standard recipe for a polyelectrolyte complex, and the literature documents gellan forming such complexes with chitosan. The expected outcome is that the preservative is bound and inactivated, the gel is weakened, or both - so a cationic preservative should be excluded on principle and the exclusion recorded, rather than discovered at the end of a 28 day test.',
  },
  {
    id: 'gellan-chitosan-pec',
    kind: 'literature',
    short: 'Gellan forms polyelectrolyte complexes with polycations',
    full: 'Studies of chitosan-gellan gum polyelectrolyte complexes, including floating gellan-chitosan complex beads and chitosan-gellan gum nanoparticles for drug encapsulation.',
    note: 'The evidence that gellan readily complexes with cationic polymers: complexes form as a result of electrostatic interactions between chitosan polycations and gellan gum polyanions. This is documented for a polycation, not for a small cationic molecule, so it supports the principle rather than proving the case for a specific preservative or drug.',
  },
  {
    id: 'preservative-free',
    kind: 'literature',
    short: 'Preservative-free multidose nasal systems',
    full: 'Work on the antimicrobial safety of preservative-free nasal multiple-dose drug administration systems.',
    note: 'Worth knowing before you assume a preservative is unavoidable: multidose systems exist that avoid preservatives by excluding contamination mechanically rather than killing it chemically. For a gellan formulation, where the obvious preservative is chemically incompatible, this is a legitimate route and Ph. Eur. 0676 allows it under "otherwise justified".',
  },
];

export function microSource(id: string): Source | undefined {
  return MICRO_SOURCES.find((s) => s.id === id);
}
