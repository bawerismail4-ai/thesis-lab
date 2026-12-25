import type { Source } from '../core/evidence';

/**
 * Sources for the evaluation chapter.
 *
 * Almost all of this comes from one document, which is the only authoritative
 * text I could reach that states what a nasal spray should be tested for and,
 * in several places, what the numbers should be. It is a United States
 * guidance and it says of itself that it contains nonbinding recommendations.
 * That matters for a thesis: it is a defensible default and a good answer to
 * "where did your specification come from", but it is not the law in every
 * country, and if your examiners work to the European Pharmacopoeia you
 * should say which you followed and why.
 *
 * Nothing here is invented. Every figure below was read out of the guidance
 * itself. Where the app has no source for something, it says so instead.
 */

const FDA_CMC =
  'U.S. Food and Drug Administration, Center for Drug Evaluation and Research. ' +
  'Guidance for Industry: Nasal Spray and Inhalation Solution, Suspension, and Spray ' +
  'Drug Products \u2014 Chemistry, Manufacturing, and Controls Documentation. July 2002.';
const FDA_URL = 'https://www.fda.gov/media/70857/download';

export const EVAL_SOURCES: Source[] = [
  {
    id: 'fda-cmc-nasal',
    kind: 'guideline',
    short: 'FDA nasal spray CMC guidance: the list of tests',
    full: FDA_CMC,
    locator: 'Section III.F.1, Specifications for the Drug Product \u2014 Nasal Sprays',
    url: FDA_URL,
    note: 'The release tests recommended for a nasal spray, in order: description; identification; assay; impurities and degradation products; preservative and stabiliser assay; pump delivery; spray content uniformity; spray pattern and plume geometry; droplet size distribution; particulate matter; microbial limits; net content; and, on stability, weight loss and leachables. It is worth reading that list against your own protocol once: it is the shortest honest answer to "did you test everything you should have". The guidance also notes that tests already performed in process \u2014 pH, osmolality, viscosity, net content \u2014 can substitute for release testing if justified, but their acceptance criteria stay in the specification either way.',
  },
  {
    id: 'fda-scu',
    kind: 'guideline',
    short: 'FDA: spray content uniformity, with numbers',
    full: FDA_CMC,
    locator: 'Section III.F.1(g), Spray Content Uniformity',
    url: FDA_URL,
    note: 'The one place in this guidance that gives a complete, arithmetic acceptance rule. Ten determinations from the beginning and ten from the end of ten containers, at most two sprays per determination (one, if the label says one spray per dose). A batch passes if no more than 2 of the 20 fall outside 80\u2013120 % of label claim, none falls outside 75\u2013125 %, and the beginning mean and the end mean each sit within 85\u2013115 %. If 3 to 6 of the 20 fall outside 80\u2013120 % while still meeting the other two conditions, you do not fail \u2014 you test a second tier of 20 more containers, and the batch passes if no more than 6 of all 60 fall outside 80\u2013120 %, none of the 60 falls outside 75\u2013125 %, and the means still hold. The amount should be reported both as an actual amount and as a percentage of label claim.',
  },
  {
    id: 'fda-pump-delivery',
    kind: 'guideline',
    short: 'FDA: pump delivery, shot weight limits',
    full: FDA_CMC,
    locator: 'Section III.F.1(f), Pump Delivery',
    url: FDA_URL,
    note: 'Shot weight is pump-to-pump reproducibility, not drug content: it is the weight the pump throws, and it is the cheapest test in this whole chapter. The guidance asks that individual sprays sit within \u00b115 % of the target weight and the mean within \u00b110 %, while allowing other criteria for small-dose pumps such as 20 \u00b5L. A pump that fails this will fail content uniformity too, so weigh first.',
  },
  {
    id: 'fda-droplet',
    kind: 'guideline',
    short: 'FDA: droplet size distribution',
    full: FDA_CMC,
    locator: 'Section III.F.1(i), Droplet Size Distribution',
    url: FDA_URL,
    note: 'Control the distribution with three to four cut-off values. For laser diffraction the guidance names D10, D50, D90, the span \u2014 defined there as (D90 \u2212 D10) / D50 \u2014 and the percentage of droplets below 10 \u00b5m. That last one is the safety number rather than the performance one: droplets small enough to leave the nose and reach the lung. The guidance also asks for the instrument conditions in enough detail to be reproduced, naming the apparatus, the calculation theory, the software version, sample placement, laser trigger condition, measurement range and beam width \u2014 all of which belong in your methods chapter.',
  },
  {
    id: 'fda-spray-pattern',
    kind: 'guideline',
    short: 'FDA: spray pattern, shape as well as size',
    full: FDA_CMC,
    locator: 'Section III.F.1(h), Spray Pattern and Plume Geometry',
    url: FDA_URL,
    note: 'The acceptance criteria should cover the shape of the pattern as well as its size \u2014 the guidance gives "ellipsoid of relative uniform density" as an example of shape, and for size an upper limit on any axis plus a range for the ratio of the longest to the shortest axis, "for example, 1.00\u20131.30". That ratio is the ovality. You must also show that the collection distance you chose gives the best discrimination, which means trying more than one before fixing it. Spray pattern is a routine release test; plume geometry usually is not.',
  },
  {
    id: 'fda-plume',
    kind: 'guideline',
    short: 'FDA: plume geometry is characterisation, not routine',
    full: FDA_CMC,
    locator: 'Sections III.F.1(h) and IV.K, Plume Geometry',
    url: FDA_URL,
    note: 'Worth knowing before you plan the work: plume geometry is normally established once, while characterising the product, and is not necessarily tested on every batch thereafter. Spray pattern is the one that repeats. Planning it the other way round wastes a lot of bench time.',
  },
  {
    id: 'fda-impurities',
    kind: 'guideline',
    short: 'FDA: impurities and degradation products',
    full: FDA_CMC,
    locator: 'Section III.F.1(d), Impurities and Degradation Products',
    url: FDA_URL,
    note: 'Acceptance criteria are needed for individual AND total impurities and degradation products, and every related impurity appearing at 0.1 % or more should be specified by name in the specification. The guidance points to ICH Q3B, Impurities in New Drug Products, for identification and qualification thresholds. This is the test the app had nowhere to record, and it is not optional: it is what makes the assay stability-indicating rather than merely a number.',
  },
  {
    id: 'fda-assay-si',
    kind: 'guideline',
    short: 'FDA: the assay should be stability-indicating',
    full: FDA_CMC,
    locator: 'Section III.F.1(c), Assay',
    url: FDA_URL,
    note: 'The assay should use a stability-indicating procedure unless a non-stability-indicating one is justified, and it should be designed to cope with three things that are specific to this kind of product: degradation of the drug, the drug sticking to the container and closure, and solvent evaporation or leakage. A UV assay alone cannot separate a degradant from the parent; that is the reason the HPLC method exists in your methods chapter.',
  },
  {
    id: 'fda-preservative-assay',
    kind: 'guideline',
    short: 'FDA: assay the preservative, not just its effect',
    full: FDA_CMC,
    locator: 'Section III.F.1(e), Preservatives and Stabilizing Excipients Assay',
    url: FDA_URL,
    note: 'Two different tests get confused here. Preservative EFFECTIVENESS is the challenge test in the microbiology chapter. Preservative ASSAY is a chemical measurement of how much preservative is actually present, and the guidance asks for acceptance criteria both at release and through shelf life. You need both: a preservative that passed a challenge at release is no use if it has adsorbed onto the polymer or the container by month six.',
  },
  {
    id: 'fda-identification',
    kind: 'guideline',
    short: 'FDA: one chromatogram is not an identification',
    full: FDA_CMC,
    locator: 'Section III.F.1(b), Identification',
    url: FDA_URL,
    note: 'Identification using a single chromatographic procedure is explicitly not considered specific. You need a second, independent and complementary procedure \u2014 UV or IR alongside the chromatography, or two chromatographic procedures separating on different principles. And this line matters for your drug in particular: if the drug substance is a salt, an identification test should be included for the counterion. Sumatriptan succinate is a salt, so the succinate needs identifying too.',
  },
  {
    id: 'fda-particulate',
    kind: 'guideline',
    short: 'FDA: particulate matter',
    full: FDA_CMC,
    locator: 'Section III.F.1(k), Particulate Matter',
    url: FDA_URL,
    note: 'Validated tests and acceptance criteria are expected for both solution and suspension nasal sprays. Particulates come from manufacturing, from the formulation itself and from the container and closure, and the guidance notes that levels can rise with time, temperature and stress. If your stability data show they do not rise, that can justify testing at release only \u2014 which is a reason to measure it on stability at least once rather than assume.',
  },
  {
    id: 'fda-net-content',
    kind: 'guideline',
    short: 'FDA: net content, by minimum fill',
    full: FDA_CMC,
    locator: 'Section III.F.1(m), Net Content',
    url: FDA_URL,
    note: 'Acceptance criteria are expected for the net content of formulation in the container, with the guidance pointing to USP general chapter <755> Minimum Fill for the procedure. Easy to forget in an academic project where the container is whatever was to hand, and easy to measure: it is a weighing.',
  },
  {
    id: 'fda-weight-loss',
    kind: 'guideline',
    short: 'FDA: weight loss on stability, in two orientations',
    full: FDA_CMC,
    locator: 'Section III.F.1(n), Weight Loss (Stability)',
    url: FDA_URL,
    note: 'Weight loss is how you find out whether the container closure actually seals. Because the orientation changes what the seal has to hold, the guidance asks for the product to be stored and assessed upright AND inverted, or upright and horizontal \u2014 not upright alone, which is the arrangement that hides a leak.',
  },
  {
    id: 'fda-leachables',
    kind: 'guideline',
    short: 'FDA: leachables from the container closure',
    full: FDA_CMC,
    locator: 'Section III.F.1(o), Leachables (Stability)',
    url: FDA_URL,
    note: 'Compounds that leach out of elastomeric or plastic components into the formulation: the guidance names nitrosamines, monomers, plasticisers, accelerators, antioxidants and vulcanising agents as examples. The procedures are meant to be developed during development work, then used through the shelf life. If you can correlate leachables with the extractables of the components, routine leachables testing may not be needed later \u2014 and for the correlation to hold, extractable levels should exceed leachable ones.',
  },
  {
    id: 'fda-microbial-limits',
    kind: 'guideline',
    short: 'FDA: microbial limits point to USP <61>',
    full: FDA_CMC,
    locator: 'Section III.F.1(l), Microbial Limits',
    url: FDA_URL,
    note: 'Total aerobic count, total yeast and mould count, and freedom from designated indicator organisms, with USP <61> named for the procedure. The guidance adds a requirement people miss: testing should show the product does not SUPPORT the growth of micro-organisms, and that the microbiological quality holds throughout the expiry period \u2014 not only at release. The microbiology chapter of this app records that work.',
  },
  {
    id: 'fda-description',
    kind: 'guideline',
    short: 'FDA: describe the container closure, not just the liquid',
    full: FDA_CMC,
    locator: 'Section III.F.1(a), Description',
    url: FDA_URL,
    note: 'The appearance test covers the container closure system as well as the formulation: the size and shape of the pump components and the texture of the inside of the container, as an indication of product integrity. And if the formulation has any colour at all \u2014 present at the start or arriving through degradation \u2014 a quantitative colour test with acceptance criteria is expected, not a word in a notebook.',
  },
  {
    // Graded `reasoned`, not `literature`, and that grade is the point.
    //
    // Nasal residence is measured three different ways in the published
    // work, and this app has not read a specific paper for any of them from
    // this device. Writing a citation here that I had not read would be
    // worse than writing none: it would look like evidence. So the app says
    // what the three approaches are and how much each one is worth, and
    // leaves the citation to the student, in the record's own reference
    // field.
    id: 'residence-reasoned',
    kind: 'reasoned',
    short: 'Nasal residence: the approach is set out here, the citation is yours to supply',
    full:
      'Reasoned in this app from the logic of the test, not taken from a source read on this device.',
    note:
      'Three approaches appear in the literature on nasal in situ gels and they are not equal. '
      + 'Gamma scintigraphy in a live animal measures residence directly and needs a facility most '
      + 'pharmacy departments do not have. Retention on excised mucosa washed with simulated nasal '
      + 'fluid, with the tissue held at an angle so gravity works against the formulation, is the '
      + 'usual laboratory substitute. Inferring retention from how slowly drug appears in a perfusate '
      + 'measures release and calls it retention, which an examiner may reasonably question. '
      + 'Whichever you use, the measurement is the COMPARISON against a plain solution: a retention '
      + 'figure with no control says nothing at all. Put the paper you took your method from in the '
      + 'record\u2019s reference field; this app does not supply one, because it has not read one.',
  },
];

export function evalSource(id: string): Source | undefined {
  return EVAL_SOURCES.find((s) => s.id === id);
}
