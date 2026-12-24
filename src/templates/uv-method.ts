/**
 * The UV method for sumatriptan succinate, as far as the literature can take
 * it - and a clear statement of where it stops and your own scanning starts.
 *
 * THE THING TO UNDERSTAND BEFORE ANYTHING ELSE
 *
 * The published UV methods for this drug disagree about the wavelength. One
 * measures at 282 nm in water and works between 21 and 39 micrograms per mL.
 * Another reports 226 nm in 0.1 M hydrochloric acid and 228 nm in
 * acetonitrile. A third reports 220 nm in double distilled water, working
 * between 1 and 12 micrograms per mL. An HPTLC method detects at 230 nm.
 *
 * A student who finds this assumes somebody is wrong. Nobody is wrong.
 *
 * Sumatriptan is an INDOLE, and the indole chromophore has two absorption
 * bands, not one: a strong band near 220 to 230 nm and a much weaker band
 * near 275 to 285 nm. Both are genuine maxima. Which one a paper reports
 * depends on which it chose, and the choice drives everything downstream -
 * which is exactly why the working ranges differ by a factor of about three.
 * The strong band gives a big absorbance from very little drug, so its
 * linear range sits low. The weak band needs much more drug for the same
 * absorbance, so its range sits high.
 *
 * WHICH BAND THIS THESIS SHOULD USE, AND WHY IT IS NOT THE SENSITIVE ONE
 *
 * The short-wavelength band is more sensitive and, for THIS formulation,
 * almost certainly unusable. Below about 240 nm nearly everything absorbs:
 * the end absorption of common buffer species, the surfactant, and anything
 * with a carbonyl. Gellan gum adds a second problem that is not absorption
 * at all - a polysaccharide solution SCATTERS light, and a spectrophotometer
 * cannot tell scattered light from absorbed light. Scatter rises steeply as
 * wavelength falls, so it is worst exactly where the sensitive band sits.
 *
 * At 282 nm the excipients are largely transparent and the scatter is much
 * smaller. You pay for that with sensitivity, and the price is the reason
 * the 282 nm method works from 21 micrograms per mL upward rather than from
 * 1. For a nasal formulation carrying several milligrams per mL, that is a
 * price worth paying and the concentrations are comfortable.
 *
 * None of this is a reason to take 282 nm on trust. It is a reason to scan
 * BOTH regions in every medium, record what you find, and run the placebo
 * at the same time - which is what the screens built on this file ask you
 * to do.
 */

export interface MediumRow {
  id: string;
  name: string;
  /** What it is for in this thesis. */
  use: string;
  /** What the literature reports, or null where nothing was found. */
  reported: string | null;
  /** How to prepare it, briefly. */
  prepare: string;
  /** What will catch you out in this medium. */
  caution?: string;
  sources: string[];
}

/**
 * Every medium this thesis measures sumatriptan in.
 *
 * The lambda max column is what the LITERATURE says. The box you fill in is
 * your own scan, and the two are deliberately kept apart: a value you
 * measured is data, a value you copied is a citation, and a methods chapter
 * must not blur them.
 */
export const MEDIA: MediumRow[] = [
  {
    id: 'water',
    name: 'Purified water',
    use: 'The reference scan. Run this first: it is the simplest matrix, so it tells you where the bands are before anything can interfere with them.',
    reported: '282 nm (linear 21-39 ug/mL); separately reported as 220 nm (linear 1-12 ug/mL)',
    prepare: 'Purified water to the pharmacopoeial monograph. Use one source throughout and record it.',
    caution:
      'The two reported values are the two bands of the indole chromophore, not a contradiction. You should see both in your own scan. If you see only one, widen the scan range before you conclude anything.',
    sources: ['pharmchem-2011', 'rjpt-2009'],
  },
  {
    id: 'snf',
    name: 'Simulated nasal fluid',
    use: 'The medium that matters most: release, diffusion and gelation all happen in it, so the assay has to work in it.',
    reported: null,
    prepare:
      'A widely used electrolyte solution is sodium chloride 8.77 g/L, potassium chloride 2.98 g/L and calcium chloride 0.59 g/L. Verify the recipe and its reference before you adopt it, then keep to one composition for the whole thesis.',
    caution:
      'The cations in this medium are the gelling trigger. A sample taken from a release experiment may be GELLED, and a gel in a cuvette scatters light badly. Filter or dilute into water before reading, validate that step, and say in the method that you did.',
    sources: ['galgatte-uv', 'reasoned-uv'],
  },
  {
    id: 'pbs',
    name: 'Phosphate buffer at nasal pH',
    use: 'Permeation and diffusion work, where a buffered receptor medium is used.',
    reported: null,
    prepare: 'Prepare at the pH you fixed in the Quality by Design chapter, and state the molarity.',
    caution:
      'Phosphate precipitates calcium. If a sample carries calcium from simulated nasal fluid, mixing the two can throw a haze that reads as absorbance. Check a mixed blank before you trust a number.',
    sources: ['reasoned-uv'],
  },
  {
    id: 'hcl',
    name: '0.1 M hydrochloric acid',
    use: 'Comparison with the published method, and the acid arm of forced degradation.',
    reported: '226 nm',
    prepare: '0.1 M hydrochloric acid, standardised.',
    caution:
      'The published 226 nm value is in the strong band. Expect a much lower working range here than at 282 nm, and expect the blank to matter more.',
    sources: ['jaubas-2013'],
  },
  {
    id: 'naoh',
    name: '0.1 M sodium hydroxide',
    use: 'The alkali arm of forced degradation.',
    reported: null,
    prepare: '0.1 M sodium hydroxide, standardised.',
    caution:
      'An indole can shift its spectrum with pH. Do not assume the wavelength you found in water still applies here - scan it.',
    sources: ['jaubas-2013', 'reasoned-uv'],
  },
  {
    id: 'methanol',
    name: 'Methanol',
    use: 'Stock solutions, and recovering drug from a gel where water alone will not.',
    reported: '228 nm reported in acetonitrile; methanol behaves similarly',
    prepare: 'Spectroscopic grade. Check the cut-off: the solvent itself must be transparent where you intend to read.',
    caution:
      'Organic solvents shift an indole spectrum relative to water. A stock made in methanol and diluted into water is not the same matrix as the standards unless the final methanol fraction is the same in both - match it, and keep it small.',
    sources: ['jaubas-2013', 'reasoned-uv'],
  },
  {
    id: 'placebo',
    name: 'Placebo in each medium (the specificity control)',
    use: 'The whole formulation with no drug: gellan gum, dodecyl maltoside, mannitol and buffer. Run alongside every scan above.',
    reported: null,
    prepare:
      'Make it exactly as the formulation is made, including the hot hydration and the maturation hold, and leave out only the sumatriptan.',
    caution:
      'This is the single most important scan in the whole method, and the one most often skipped. It is what decides which band you can use. A placebo that absorbs or scatters at your chosen wavelength makes every assay result wrong by a constant, and a calibration built on drug in water will not show it.',
    sources: ['ich-q2-uv', 'reasoned-uv'],
  },
];

export interface MethodNote {
  id: string;
  heading: string;
  body: string;
  sources: string[];
  caution?: string;
}

/** The decisions behind the method, each with what it rests on. */
export const METHOD_NOTES: MethodNote[] = [
  {
    id: 'two-bands',
    heading: 'Why the papers disagree about the wavelength',
    body: 'They do not, really. Sumatriptan is an indole, and the indole chromophore has two absorption bands: a strong one near 220 to 230 nm and a much weaker one near 275 to 285 nm. Both are genuine maxima. The published methods differ in which they chose - 282 nm in water, 226 nm in 0.1 M hydrochloric acid, 228 nm in acetonitrile, 220 nm in double distilled water, 230 nm for HPTLC detection - and that choice sets the working range. The strong band gives a large absorbance from very little drug, so it works from about 1 to 12 micrograms per mL. The weak band needs far more drug, so it works from about 21 to 39. The ratio between those ranges is the ratio between the two absorptivities, which is the clearest evidence that this is one molecule seen two ways.',
    sources: ['pharmchem-2011', 'jaubas-2013', 'rjpt-2009', 'hptlc-2010'],
  },
  {
    id: 'which-band',
    heading: 'Which band to use for THIS formulation, and what it costs',
    body: 'The longer-wavelength band, near 282 nm, despite being the less sensitive one. Below about 240 nm almost everything absorbs - the end absorption of common buffer species, the surfactant, anything carrying a carbonyl - and gellan gum adds a problem that is not absorption at all: a polysaccharide solution scatters light, and a spectrophotometer cannot distinguish scattered light from absorbed light. Scatter rises steeply as wavelength falls, so it is worst exactly where the sensitive band sits. At 282 nm the excipients are far more transparent and the scatter is much smaller. The cost is sensitivity, and it is why the 282 nm method starts at 21 micrograms per mL rather than 1. For a nasal formulation carrying milligrams per mL, that is a comfortable place to work.',
    sources: ['reasoned-uv', 'pharmchem-2011'],
    caution:
      'Graded as reasoned here. The chemistry is standard and the published ranges are consistent with it, but no paper was found that compares the two bands in a gellan-containing nasal formulation. Do not assert it - demonstrate it, with your own placebo scans. It is one afternoon of work and it turns an assumption into a result.',
  },
  {
    id: 'scan-first',
    heading: 'Scan before you calibrate, in every medium',
    body: 'Run a full scan - roughly 200 to 400 nm - of the drug, of the medium alone, and of the placebo in that medium, in every medium you will use. Three things come out of it at once: where the maxima actually are in that matrix, whether the placebo interferes at either of them, and whether the medium itself is transparent where you want to read. Record the wavelength you found rather than the one you read in a paper. A measured value is data; a copied one is a citation, and a methods chapter must not blur the two.',
    sources: ['ich-q14-uv', 'ich-q2-uv'],
  },
  {
    id: 'absorbance-window',
    heading: 'Keep every reading between about 0.2 and 1.0',
    body: 'Below roughly 0.1 the reading is dominated by instrument noise and the baseline; above roughly 1.0 the relationship bends, because stray light - the small amount of light at other wavelengths that reaches the detector however good the instrument is - becomes a larger fraction of what gets through. A calibration whose top standard reads 1.6 will fail a lack-of-fit test and pass an r-squared test, which is the single commonest way a curve looks fine and is not. Choose the stock and the aliquots so that the whole set lands in the window, and if the top point will not, shorten the range rather than keep it.',
    sources: ['usp-857', 'pheur-224', 'reasoned-uv'],
  },
  {
    id: 'salt',
    heading: 'Succinate salt or base: say which, and correct for it',
    body: 'You weigh sumatriptan succinate; results are often reported as sumatriptan base, and the two differ substantially because succinic acid is a large part of the salt. Decide at the start which the thesis reports, apply the correction when weighing the stock if you report base, and state it in the method. Getting this wrong shifts every assay result by the same factor, and because it is a constant it will never look like an error - the curve will be beautiful and the answers will be wrong.',
    sources: ['reasoned-uv'],
    caution:
      'Take the molecular weights from the monograph in your own pharmacopoeia rather than from a website, and put the factor you used in the methods chapter so a reader can check it.',
  },
  {
    id: 'gel-samples',
    heading: 'A sample from a release experiment may be a gel',
    body: 'Everything above assumes a clear solution in a cuvette. A sample drawn from simulated nasal fluid contains the cations that gel the formulation, and a gel scatters light badly across the whole spectrum. Whatever you do about it - filter, dilute into water, add a sequestrant - it becomes part of the method and has to be validated: show that the treatment recovers a known amount of drug, and that the treated placebo still reads clean. This is the step that most often separates an assay that works on standards from one that works on samples.',
    sources: ['reasoned-uv', 'ich-q2-uv'],
    caution:
      'Validate the recovery from the gelled state deliberately, with spiked gel, not only with drug in water. A method validated on the sol can read low on the gel, and you will interpret the shortfall as degradation or as poor release.',
  },
  {
    id: 'criteria',
    heading: 'What the numbers have to come out at - and who says so',
    body: 'ICH Q2 names the characteristics to assess and says the criteria follow from the purpose of the procedure. It does NOT set numbers. "r-squared at least 0.999", "RSD not more than 2 per cent", "recovery 98 to 102 per cent" are conventions from laboratory practice and from what reviewers expect. They are good defaults and this app uses them, but write them in the thesis as the laboratory\u2019s own criteria. A sentence saying "ICH requires an r-squared of 0.999" is wrong, and an examiner who knows the guideline will say so.',
    sources: ['ich-q2-uv'],
  },
];

/**
 * A starting scheme for the standards.
 *
 * Deliberately expressed as a recipe rather than a fixed set of numbers,
 * because the right concentrations depend on the band you end up using, and
 * that is not known until you have scanned.
 */
export const STOCK_PLAN = {
  heading: 'A stock and a set of standards, worked out rather than guessed',
  steps: [
    'Decide the band first, from your own scans. It sets everything else.',
    'Pick the top standard so that it reads near 1.0 absorbance, not above it, and the bottom so that it reads near 0.2. If you do not yet know the absorptivity, make one trial standard, read it, and work backwards - that single reading saves a whole wasted set.',
    'Make the stock at least ten times the top standard, so that every aliquot is a volume you can measure accurately. A stock too close to the working range forces small aliquots, and a small aliquot is why the bottom point of a curve is so often the bad one.',
    'Weigh the stock to the salt or the base as the thesis reports it, and say which.',
    'Space the standards evenly across the range, and use at least five levels. Prepare each one separately from the stock: a serial dilution carries every error forward into every point below it, and makes the replicates look better than the method is.',
    'Make genuine replicates at each level - separately prepared standards, not one cuvette read three times. Only separately prepared standards let the lack-of-fit test work, and that test is the one that catches a curve r-squared cannot.',
  ],
  defaults: {
    /** A sensible first guess for the longer-wavelength band, in ug/mL. */
    low: 5,
    high: 40,
    levels: 8,
    finalVolume: 10,
    // 200, not 1000. A stock ten times too strong forces the bottom standard
    // down to a 0.05 mL aliquot, which is below what a graduated pipette
    // delivers accurately - the very trap the planner warns about, and these
    // defaults walked into it until a test caught them. At 200 ug/mL every
    // standard from 5 to 40 needs between 0.25 and 2 mL.
    stockConc: 200,
    smallestPipette: 0.1,
  },
  sources: ['ich-q2-uv', 'pharmchem-2011', 'reasoned-uv'],
};
