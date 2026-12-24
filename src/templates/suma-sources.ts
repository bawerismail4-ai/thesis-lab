import type { Source } from '../core/evidence';

/**
 * Sources for the sumatriptan working-concentration chapter.
 *
 * The solubility figures here are unusual in one respect worth stating at the
 * top: the published numbers disagree with each other, by about twofold, and
 * the FDA's own labels disagree about whether the free base is very slightly
 * soluble or readily soluble. That disagreement is not a nuisance to be
 * averaged away. It is the reason this section exists: you measure it.
 */
export const SUMA_SOURCES: Source[] = [
  {
    id: 'fda-succinate-label',
    kind: 'label',
    short: 'FDA label, sumatriptan succinate (oral and injection)',
    full: 'Sumatriptan succinate tablets and sumatriptan injection, USP: FDA prescribing information, DESCRIPTION section. Retrieved from the FDA drug label database (openFDA), December 2026.',
    note: 'States the salt plainly: "Sumatriptan succinate is a white to off-white powder that is readily soluble in water and in saline", with a molecular weight of 413.5. Note that "readily soluble" is not a USP descriptive term - it is label prose, so do not write it in a thesis as if it were pharmacopoeial.',
    url: 'https://api.fda.gov/drug/label.json',
  },
  {
    id: 'fda-equivalence',
    kind: 'label',
    short: 'FDA label, sumatriptan injection: the salt-to-base equivalence',
    full: 'Sumatriptan injection, USP: FDA prescribing information, DESCRIPTION section. Retrieved from the FDA drug label database (openFDA), December 2026.',
    note: 'The conversion factor stated outright, and twice: "8.4 mg of sumatriptan succinate equivalent to 6 mg of sumatriptan", and "5.6 mg of sumatriptan succinate equivalent to 4 mg of sumatriptan". Both give 1.400. This is the primary source for the factor, so it need not be derived from molecular weights.',
    url: 'https://api.fda.gov/drug/label.json',
  },
  {
    id: 'fda-nasal-label',
    kind: 'label',
    short: 'FDA label, sumatriptan nasal spray 20 mg',
    full: 'Sumatriptan nasal spray, USP, 20 mg: FDA prescribing information, DESCRIPTION section. Retrieved from the FDA drug label database (openFDA), December 2026.',
    note: 'The marketed nasal product, and the benchmark this project is measured against. "Each sumatriptan nasal spray, USP contains 20 mg of sumatriptan USP in a 100-mcL unit dose aqueous buffered solution containing monobasic potassium phosphate NF, anhydrous dibasic sodium phosphate USP, sulfuric acid NF, sodium hydroxide NF, and purified water USP. The pH of the solution is approximately 5.5. The osmolality of the solution is 742 mOsmol for 20-mg sumatriptan nasal spray." Two things follow. The dose is stated as the BASE, molecular weight 295.4, not the succinate. And the sulfuric acid is not an afterthought: it is how a sparingly soluble base is got into solution at all.',
    url: 'https://api.fda.gov/drug/label.json',
  },
  {
    id: 'fda-nasal-base-solubility',
    kind: 'label',
    short: 'FDA label, nasal spray: the free base is very slightly soluble',
    full: 'Sumatriptan nasal spray, USP: FDA prescribing information, DESCRIPTION section. Retrieved from the FDA drug label database (openFDA), December 2026.',
    note: '"Sumatriptan USP is a white to pale yellow powder that is very slightly soluble in water", molecular weight 295.4. Two of the three nasal labels read this way; the third copies the succinate sentence ("readily soluble in water and in saline") onto the base, which cannot be right for both. On the USP scale very slightly soluble means 1000 to 10000 parts of water, i.e. 0.1 to 1 mg/mL - four hundred times less soluble than the salt.',
    url: 'https://api.fda.gov/drug/label.json',
  },
  {
    id: 'fda-injection-osmolality',
    kind: 'label',
    short: 'FDA label, sumatriptan injection: osmolality',
    full: 'Sumatriptan injection, USP: FDA prescribing information, DESCRIPTION section. Retrieved from the FDA drug label database (openFDA), December 2026.',
    note: 'The injection is made isotonic - "the osmolality of the injection is 291 mOsmol" - while the 20 mg nasal spray is 742 mOsmol and the 5 mg spray 372. The nose is evidently allowed what a vein is not, which is the precedent for how hard to chase isotonicity in a nasal gel.',
    url: 'https://api.fda.gov/drug/label.json',
  },
  {
    id: 'usp-gn-530',
    kind: 'guideline',
    short: 'USP General Notices 5.30, Description and Solubility',
    full: 'United States Pharmacopeia and National Formulary, General Notices and Requirements, section 5.30 "Description and Solubility"; and the reference table Description and Relative Solubility of USP and NF Articles.',
    note: 'The descriptive scale, in parts of solvent needed for one part of solute: very soluble under 1, freely soluble 1 to 10, soluble 10 to 30, sparingly soluble 30 to 100, slightly soluble 100 to 1000, very slightly soluble 1000 to 10000, practically insoluble 10000 and over. USP states these descriptions are not standards of purity - they are information - so a measured figure in mg/mL is worth more in a thesis than a word.',
  },
  {
    id: 'pms-monograph',
    kind: 'label',
    short: 'Product monograph solubility table (water and saline, 4 and 20 degrees)',
    full: 'pms-SUMATRIPTAN (sumatriptan tablets) product monograph, Pharmaceutical Characteristics. Health Canada drug product database.',
    note: 'Gives figures rather than words: about 54 mg/mL in water at 4 degrees and 101 mg/mL at 20 degrees; in 0.9 % saline, 62 mg/mL at 4 degrees and 109 mg/mL at 20 degrees. The temperature dependence is the useful part - solubility roughly doubles between a fridge and a bench, so a formulation made warm can precipitate cold.',
  },
  {
    id: 'suma-physchem',
    kind: 'label',
    short: 'Product monograph physical chemistry: pKa, log P, solution pH',
    full: 'Sumatriptan tablets product monograph, Pharmaceutical Characteristics. Health Canada drug product database.',
    note: 'pKa 4.21 and 5.67 for the succinic acid groups, 9.63 for the tertiary amine, above 12 for the sulphonamide; log P 1.07 measured at pH 10.7; and a 1 % aqueous solution sits at pH 4.5 to 5.3. That last figure matters more than it looks: the drug brings its own acidity, so a weak buffer will not hold the pH where you put it.',
  },
  {
    id: 'ssf-consensus',
    kind: 'literature',
    short: 'Consensus guidance on the saturation shake-flask method',
    full: 'Reviews and consensus recommendations on equilibrium solubility measurement by the saturation shake-flask method, including studies of centrifugation and filtration artefacts in equilibrium solubility measurement.',
    note: 'Shake-flask is described as the gold standard for equilibrium solubility. Equilibration should run beyond 24 h, and equilibrium should be demonstrated by sampling over time rather than assumed. Temperature must be controlled, since small variations give significantly different solubility. Solid should be in excess. Phase separation is where the method goes wrong: poorly chosen centrifugation can carry colloids into the supernatant and overstate solubility, filters can adsorb drug, and the first portions of filtrate should be discarded.',
  },
  {
    id: 'compat-hold',
    kind: 'literature',
    short: 'Physical and chemical compatibility studies held to 72 hours',
    full: 'Physical compatibility and chemical stability studies of pharmaceutical solutions assessed at 0, 24, 48 and 72 hours, with visual inspection, pH and assay.',
    note: 'The pattern this chapter follows: a sealed solution held at room temperature and sampled at 0, 24 and 72 h; inspected by unaided eye in daylight against a control for precipitation, turbidity, colour change and gas; with pH and assay alongside. Compatibility was defined as no visible precipitation plus a pH change under 10 % - note that 10 % of pH 5.5 is 0.55 units, so a percentage here quietly means half a unit.',
  },
  {
    id: 'galgatte-conc',
    kind: 'literature',
    short: 'Galgatte et al., sumatriptan nasal in situ gel',
    full: 'Galgatte UC, Kumbhar AB, Chaudhari PD. Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation. Drug Delivery. 2014;21(1):62-73. doi:10.3109/10717544.2013.849778',
    doi: '10.3109/10717544.2013.849778',
    note: 'The closest precedent there is: sumatriptan succinate in a deacetylated gellan gum in situ gel, gelled by the cations of simulated nasal fluid, worked at 34 degrees and pH 6.4. It is the reference point for what concentration has already been shown to work in this exact vehicle.',
  },
  {
    id: 'reasoned-suma',
    kind: 'reasoned',
    short: 'Reasoned here, from the numbers above',
    full: 'A decision taken for this project and justified from the sources listed, not a value read out of any one of them.',
    note: 'Used where the app sets a threshold or a plan that no source states - the half-unit pH limit, the 95 % assay limit, the choice of media, the headroom margin. These are defensible choices, not findings, and the app labels them as such so the thesis can defend them rather than cite them.',
  },
];

export function sumaSource(id: string): Source | undefined {
  return SUMA_SOURCES.find((s) => s.id === id);
}
