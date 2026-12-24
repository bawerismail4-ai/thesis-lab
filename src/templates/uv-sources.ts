/**
 * Where the UV method comes from.
 *
 * The published UV methods for sumatriptan succinate DISAGREE WITH EACH
 * OTHER about the wavelength, and that disagreement is the single most
 * useful thing in this file. See uv-method.ts for why they disagree and
 * which band this thesis should use.
 */

import type { Source } from '../core/evidence';
import { findSource } from '../core/evidence';

export const UV_SOURCES: Source[] = [
  {
    id: 'ich-q2-uv',
    kind: 'guideline',
    short: 'ICH Q2(R2)',
    full: 'International Council for Harmonisation. ICH Harmonised Guideline Q2(R2): Validation of Analytical Procedures. Geneva: ICH; 2023.',
    locator:
      'The characteristics to be assessed - specificity, linearity, range, accuracy, precision, detection and quantitation limits - and the statement that the criteria follow from the intended purpose. It does NOT set the numbers: "r-squared at least 0.999" is laboratory convention, not a requirement, and a thesis that says ICH requires it is wrong',
    url: 'https://database.ich.org/sites/default/files/ICH_Q2%28R2%29_Guideline_2023_1130.pdf',
  },
  {
    id: 'ich-q14-uv',
    kind: 'guideline',
    short: 'ICH Q14',
    full: 'International Council for Harmonisation. ICH Harmonised Guideline Q14: Analytical Procedure Development. Geneva: ICH; 2023.',
    locator: 'Developing the procedure, and recording why each choice was made - including the choice of wavelength',
    url: 'https://database.ich.org/sites/default/files/ICH_Q14_Guideline_2023_1116.pdf',
  },
  {
    id: 'usp-857',
    kind: 'guideline',
    short: 'USP <857>',
    full: 'United States Pharmacopeia. General Chapter <857>: Ultraviolet-Visible Spectroscopy. Rockville, MD: USP. [Cite the USP-NF edition your library holds.]',
    locator:
      'Instrument qualification and performance: wavelength accuracy, photometric accuracy and linearity, stray light, and resolution. Stray light is the one that matters at the short-wavelength end, where it quietly flattens the top of a calibration',
  },
  {
    id: 'pheur-224',
    kind: 'guideline',
    short: 'Ph. Eur. 2.2.25',
    full: 'European Pharmacopoeia. General Chapter 2.2.25: Absorption Spectrophotometry, Ultraviolet and Visible. Strasbourg: EDQM.',
    locator: 'Measurement of absorbance, specific absorbance A(1%, 1 cm), and control of the instrument',
  },
  {
    id: 'pharmchem-2011',
    kind: 'literature',
    short: 'Pharm Chem J 2011 (282 nm, water)',
    full: 'Development of validated UV spectrophotometric method for in vitro analysis of sumatriptan in pharmaceutical preparations in comparison with HPLC. Pharmaceutical Chemistry Journal. 2011.',
    locator:
      'Measures the absorbance of an aqueous solution of the drug at 282 nm, linear over 21 to 39 micrograms per mL, and cross-checks it against an HPLC method run at the same wavelength. This is the longer-wavelength band and the one most useful for a formulation',
    doi: '10.1007/s11094-011-0522-1',
    url: 'https://link.springer.com/article/10.1007/s11094-011-0522-1',
  },
  {
    id: 'jaubas-2013',
    kind: 'literature',
    short: 'J Assoc Arab Univ 2013 (226 / 228 nm)',
    full: 'Development and validation of UV-spectrophotometric methods for the determination of sumatriptan succinate in bulk and pharmaceutical dosage form and its degradation behavior under varied stress conditions. Journal of the Association of Arab Universities for Basic and Applied Sciences. 2013.',
    locator:
      'Two methods: lambda max 226 nm in 0.1 M hydrochloric acid, and 228 nm in acetonitrile; the same work also reports a water method at 282 nm. It additionally studies the drug under acid, alkali, oxidation, heat and light stress, which is what a specificity claim actually needs',
    doi: '10.1016/j.jaubas.2013.03.004',
    url: 'https://www.sciencedirect.com/science/article/pii/S1815385213000096',
  },
  {
    id: 'rjpt-2009',
    kind: 'literature',
    short: 'Res J Pharm Tech 2009 (220 nm, water)',
    full: 'Validated Spectroscopic Method for Estimation of Sumatriptan Succinate in Pure and from Tablet Formulation. Research Journal of Pharmacy and Technology. 2009;2(3).',
    locator:
      'Absorption maximum at 220 nm in double distilled water, linear from 1 to 12 micrograms per mL. The low working range is the direct consequence of using the strong short-wavelength band',
    url: 'https://www.rjptonline.org/HTMLPaper.aspx?Journal=Research+Journal+of+Pharmacy+and+Technology%3BPID%3D2009-2-3-58',
  },
  {
    id: 'hptlc-2010',
    kind: 'literature',
    short: 'Indian J Pharm Sci 2010 (230 nm)',
    full: 'Development and Validation of a HPTLC Method for the Estimation of Sumatriptan in Tablet Dosage Forms. Indian Journal of Pharmaceutical Sciences. 2010. PMC3040890.',
    locator: 'Detection at 230 nm, a third point in the short-wavelength band',
    url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3040890/',
  },
  {
    id: 'galgatte-uv',
    kind: 'literature',
    short: 'Galgatte et al. 2014',
    full: 'Galgatte UC, Kumbhar AB, Chaudhari PD. Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation. Drug Delivery. 2014;21(1):62-73.',
    locator:
      'The closest published precedent for this formulation - sumatriptan succinate in a deacetylated gellan in situ gel, with release measured against simulated nasal fluid - so its choice of medium is the one to compare yours against',
    doi: '10.3109/10717544.2013.849778',
    url: 'https://www.tandfonline.com/doi/full/10.3109/10717544.2013.849778',
  },
  {
    id: 'reasoned-uv',
    kind: 'reasoned',
    short: 'Reasoned in this work',
    full:
      'A decision taken in this work from the chemistry of the molecule and the composition of this formulation, with no external source behind it. The reasoning is given in the row itself and should appear in the thesis as the argument it is, not dressed up as a citation.',
  },
];

export function uvSource(id: string): Source | undefined {
  return findSource(UV_SOURCES, id);
}
