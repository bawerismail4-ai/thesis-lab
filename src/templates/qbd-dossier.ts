/**
 * The Quality by Design dossier for this thesis, written out in full.
 *
 * ICH Q8(R2) sets the order: decide what the product has to do for the
 * patient (the QTPP), work out which measurable properties have to be
 * controlled for it to do that (the critical quality attributes), work out
 * which material attributes and process parameters move those properties,
 * assess the risk, and put a control strategy on what matters.
 *
 * Every row here names the source it comes from, and every source carries
 * its evidence grade. See qbd-sources.ts for why that grade is the part
 * that matters.
 *
 * WHAT THIS FILE DOES NOT CONTAIN
 *
 * The design space. That is the one part of a QbD dossier that cannot be
 * read out of the literature, because it is the answer your own factorial
 * or Box-Behnken design gives for your polymer, your batch, your pump. The
 * factors and responses most likely to matter are set out at the end, so
 * the design has somewhere to start - but the space itself is yours to
 * measure.
 */

export interface Target {
  id: string;
  /** The element of the profile, or the attribute. */
  item: string;
  /** What it has to be. */
  target: string;
  /** Why - the argument, in full sentences. */
  why: string;
  /** Source ids from qbd-sources.ts. */
  sources: string[];
  /** Anything that will catch you out. */
  caution?: string;
}

/**
 * THE QUALITY TARGET PRODUCT PROFILE.
 *
 * What the product has to be, written before any experiment, so that the
 * attributes below can be derived from it rather than from whatever turned
 * out to be easy to measure.
 */
export const QTPP: Target[] = [
  {
    id: 'indication',
    item: 'Indication and patient',
    target:
      'Acute treatment of migraine attacks, with or without aura, in adults. One dose at the onset of an attack, self-administered by a patient who may already be nauseated and photophobic.',
    why: 'Sets everything downstream. A patient mid-attack cannot be asked to shake a bottle, count drops or wait: the product has to work from one actuation, in the dark, with one hand.',
    sources: ['tosymra', 'imitrex-nasal'],
  },
  {
    id: 'route',
    item: 'Route and reason for it',
    target:
      'Intranasal. Chosen over oral because gastric stasis during a migraine attack delays and reduces oral absorption, and over subcutaneous injection because it is self-administered without a needle.',
    why: 'The nasal route is the clinical reason this formulation exists, and the reason the attributes below are dominated by what the nasal cavity does to a liquid rather than by what a tablet press does to a powder.',
    sources: ['alkylsaccharide-2023', 'tosymra'],
  },
  {
    id: 'form',
    item: 'Dosage form',
    target:
      'Aqueous ion-triggered in situ gelling nasal spray. Liquid in the bottle, sprayed as a liquid, gelling on contact with the cations of nasal fluid.',
    why: 'A liquid sprays and spreads; a gel stays. The point of an in situ system is to have both, in that order. Low-acyl (deacetylated) gellan gum gels when its glucuronic acid units chelate Na+, K+ and Ca2+ at the concentrations present in nasal fluid, the helices forming and then crosslinking.',
    sources: ['insitu-nasal-2024', 'gellan-intranasal-2024', 'galgatte-2014'],
    caution:
      'This is the whole mechanism of the product, and it is also its main vulnerability. Anything that adds cations to the formulation gels it in the bottle; anything that sequesters cations stops it gelling in the nose. Both appear in the material attributes below.',
  },
  {
    id: 'strength',
    item: 'Dose and strength',
    target:
      'To be fixed by this work. The approved intranasal range for sumatriptan is 5 mg and 20 mg per actuation (Imitrex nasal spray) and 10 mg per actuation (Tosymra), so a strength inside that range is the defensible starting point.',
    why: 'A novel formulation of an established molecule is strongest when its dose sits in territory a regulator has already accepted, so that the argument is about the delivery system and not about the dose.',
    sources: ['imitrex-nasal', 'tosymra'],
    caution:
      'Decide this early and write the justification down. Every criterion below that is expressed as a percentage of label claim depends on it, and changing it late invalidates assay, uniformity and release acceptance criteria at once.',
  },
  {
    id: 'volume',
    item: 'Dose volume',
    target:
      'One actuation per nostril, 100 microlitres or less, with 100-150 microlitres per nostril as the upper limit before run-off.',
    why: 'The nasal cavity holds very little. Published reviews converge on roughly 100-150 microlitres per nostril as the volume that stays where it is put; beyond that the excess runs out of the nostril or down the back of the throat, and the delivered dose becomes whatever happened to remain.',
    sources: ['nasal-volume'],
    caution:
      'This constrains the drug concentration, which constrains how much polymer can be dissolved with it, which constrains gelation. Dose, volume and polymer load are one problem, not three.',
  },
  {
    id: 'onset',
    item: 'Onset of absorption',
    target:
      'Rapid: plasma concentrations rising within minutes. Tosymra, a nasal sumatriptan solution containing dodecyl maltoside, reaches peak plasma concentration at a median of 10 minutes (range 5-23).',
    why: 'Speed is the clinical reason for choosing this route at all. If the gel slows absorption below what a plain nasal solution achieves, the formulation has traded away the thing it was for.',
    sources: ['tosymra'],
    caution:
      'There is a real tension here and the thesis should state it rather than hide it. Gelling prolongs residence, which usually slows release. The argument for the product is that longer residence raises the fraction absorbed enough to pay for any delay in Tmax - and that is a hypothesis your own release and permeation data have to support.',
  },
  {
    id: 'bioavailability',
    item: 'Extent of absorption',
    target:
      'Better than conventional nasal sumatriptan, whose bioavailability is about 17% with slow absorption. Tosymra, with 0.20% dodecyl maltoside, delivers roughly 87% of the exposure of a 4 mg subcutaneous dose.',
    why: 'This gives the enhancer its target and the study its comparator: the formulation has to beat a plain nasal solution, and the two published numbers bracket what is achievable.',
    sources: ['alkylsaccharide-2023', 'tosymra'],
  },
  {
    id: 'appearance',
    item: 'Appearance',
    target: 'Clear to slightly opalescent, colourless, free from visible particles.',
    why: 'Required of liquid nasal preparations, and the first thing a patient and an examiner both look at. Opalescence appearing on storage in this formulation usually means the polymer has started to associate with something it should not have.',
    sources: ['pheur-0676'],
  },
  {
    id: 'ph',
    item: 'pH',
    target:
      'Weakly acidic to near neutral, and fixed to a single value with a justification. The nasal surface sits around pH 5.5-6.5.',
    why: 'Too far from the nasal surface pH and the preparation stings and disturbs ciliary function; the chosen value also has to keep the drug stable and leave the polymer able to gel.',
    sources: ['pheur-0676', 'reasoned'],
    caution:
      'The buffer you reach for matters more here than the pH itself. See the material attributes: citrate and phosphate are the two usual choices and both interfere with this particular formulation.',
  },
  {
    id: 'tonicity',
    item: 'Tonicity',
    target:
      'Approximately isotonic, adjusted with a NON-IONIC agent - mannitol - rather than with sodium chloride.',
    why: 'An isotonic preparation is better tolerated on the nasal mucosa. The non-ionic part is the formulation-specific point: gellan gels on cations, so adjusting tonicity with sodium chloride would add the very trigger the product is supposed to meet only in the nose, raising viscosity in the bottle and spending the gelling capacity before administration. Mannitol raises osmolality without contributing a counterion.',
    sources: ['reasoned', 'insitu-nasal-2024'],
    caution:
      'Graded as reasoned here, deliberately. Mannitol is used for tonicity in published gellan systems and appears as an alternative osmotic agent in the patent literature, but a study comparing mannitol against sodium chloride for premature gelation in the same gellan formulation does not appear to exist. The mechanism is sound and the choice is defensible - but present it as your argument, and consider measuring it, because it is a small experiment and it would be a genuine contribution.',
  },
  {
    id: 'sprayable',
    item: 'Sprayable before administration',
    target:
      'Viscosity in the bottle low enough for the metered pump to produce a proper spray rather than a jet or a dribble, through the whole shelf life.',
    why: 'An in situ gel that cannot be sprayed is a gel. Deacetylated gellan is chosen over the high-acyl grade partly for this: it is the grade suited to ionic gelation and it has the lower viscosity needed to go through a pump.',
    sources: ['gellan-intranasal-2024', 'fda-nasal-cmc'],
  },
  {
    id: 'gels',
    item: 'Gels on contact',
    target:
      'Sol-to-gel transition within seconds of meeting nasal fluid at nasal surface temperature. Published deacetylated gellan systems gel within 10-15 seconds in simulated nasal fluid.',
    why: 'If gelation is slower than the liquid drains, the gel forms somewhere other than where the dose was deposited, and the residence time the product is built on is never achieved.',
    sources: ['insitu-nasal-2024', 'galgatte-2014'],
  },
  {
    id: 'residence',
    item: 'Residence on the mucosa',
    target: 'Longer than an equivalent non-gelling solution, demonstrated rather than assumed.',
    why: 'Mucociliary clearance is the barrier the whole formulation is aimed at: it carries a liquid dose away from the absorption site within minutes. Residence is the mechanism by which the gel is supposed to raise bioavailability.',
    sources: ['nasal-volume', 'reasoned'],
    caution:
      'Quote a specific clearance half-time only from a reference you have read. A figure of roughly fifteen to twenty minutes circulates widely, and a targeted search did not confirm it to a primary source - so find the source or leave the number out and argue qualitatively.',
  },
  {
    id: 'container',
    item: 'Container and closure',
    target: 'Metered-dose nasal spray pump delivering a reproducible volume per actuation.',
    why: 'The pump is part of the product, not the packaging. Droplet size, spray pattern, plume geometry and delivered dose are all properties of the formulation and the pump together, and changing the pump invalidates all four.',
    sources: ['fda-nasal-cmc', 'usp-601'],
  },
  {
    id: 'preservation',
    item: 'Microbiological quality',
    target:
      'Meets the pharmacopoeial criteria for non-sterile preparations for nasal use. If multi-dose, an antimicrobial preservative that passes the efficacy test; if single-dose, none needed.',
    why: 'A multi-dose nasal container is opened repeatedly against the nose and has to be protected for its in-use life.',
    sources: ['pheur-514', 'pheur-513'],
    caution:
      'NOT BENZALKONIUM CHLORIDE. It is the usual nasal preservative and it is a quaternary ammonium cation - it would gel this product in the bottle. It is also the most frequently cited cause of ciliary damage in nasal preparations. It is wrong here twice over, and the thesis should say so explicitly rather than leave the omission looking like an oversight.',
  },
  {
    id: 'shelf',
    item: 'Stability and storage',
    target:
      'A shelf life supported by long-term and accelerated data under ICH conditions, with the storage statement derived from them rather than chosen.',
    why: 'Standard requirement, and in this formulation the properties most likely to drift are not assay but the physical ones: viscosity, gelation time and gel strength, as the polymer network goes on ordering.',
    sources: ['ich-q1a', 'tavagnacco-2023'],
    caution:
      'Gellan keeps ordering for hours after preparation, so even a freshly made batch is not stable in the first day. Fix a maturation time before any measurement and apply it to every batch, or your own data will scatter for reasons that have nothing to do with the formulation.',
  },
  {
    id: 'safety',
    item: 'Local tolerability',
    target:
      'No more irritation than the vehicle, and ciliary function not meaningfully impaired by the enhancer at the concentration used.',
    why: 'The permeation enhancer is the component most likely to cause local harm, and the one a reviewer will question first. Dodecyl maltoside is used at 0.20% w/w in an approved nasal product and has a documented clinical safety record as a nasal excipient, which is the strongest argument available for the concentration chosen.',
    sources: ['tosymra', 'alkylsaccharide-2023'],
  },
];

export type Criticality = 'critical' | 'high' | 'medium' | 'low';

export interface Attribute extends Target {
  /** How critical, and the word is used in the ICH Q8 sense. */
  level: Criticality;
  /** Which QTPP element it serves. */
  serves: string[];
  /** How it is measured. */
  measured: string;
}

export const CRITICALITY_NOTE: Record<Criticality, string> = {
  critical:
    'Moves patient safety or efficacy directly, and is not controlled by anything else. Needs a limit, a validated method and a place in the control strategy.',
  high: 'Strongly linked to performance. Controlled by specification and studied in the design.',
  medium: 'Matters, but is buffered by other controls or has a wide acceptable range.',
  low: 'Monitored for completeness and for the record, not expected to vary meaningfully.',
};

/**
 * THE CRITICAL QUALITY ATTRIBUTES.
 *
 * ICH Q8(R2) defines a critical quality attribute as a physical, chemical,
 * biological or microbiological property or characteristic that should be
 * within an appropriate limit, range or distribution to ensure the desired
 * product quality. The operative word is "ensure": an attribute is critical
 * because the product fails the patient if it drifts, not because it is
 * interesting or because it is easy to measure.
 *
 * ON THE NUMBERS BELOW. Where a criterion is pharmacopoeial or comes from a
 * regulator's guidance it is stated as such. Where it is not - and for an
 * in situ gel most of the interesting ones are not, because no pharmacopoeia
 * has a monograph for this dosage form - the row says so and gives the basis
 * you would have to argue from. Setting a limit you cannot justify is worse
 * than leaving it open, because a limit in a thesis is a claim.
 */
export const CQAS: Attribute[] = [
  {
    id: 'assay',
    item: 'Assay (drug content)',
    level: 'critical',
    serves: ['strength', 'bioavailability'],
    measured: 'Validated stability-indicating HPLC against a reference standard',
    target:
      'Conventionally 90.0-110.0% of label claim for a liquid preparation. Confirm the interval against the pharmacopoeia and the compendial monograph you are working to, and state which.',
    why: 'The dose the patient receives. Nothing else in the dossier matters if this is wrong.',
    sources: ['pheur-0676', 'ich-q2'],
    caution:
      'The method has to be stability-indicating and it has to recover drug from a gel, not only from a solution. Demonstrate recovery from the gelled state deliberately: a method validated on the sol can read low on the gel and you will interpret it as degradation.',
  },
  {
    id: 'uniformity',
    item: 'Delivered dose uniformity, through container life',
    level: 'critical',
    serves: ['strength', 'volume'],
    measured: 'Actuate into a collection apparatus and assay; at beginning, middle and end of unit life',
    target:
      'Per the pharmacopoeial test for spray content uniformity and the regulator guidance on pump delivery; both require performance to be shown at the beginning and the end of the labelled number of actuations.',
    why: 'A metered pump delivers a volume, and the dose is that volume times the concentration. Both can drift: the pump as it wears, the concentration as a polymer solution settles or as the first and last doses in a bottle differ.',
    sources: ['usp-601', 'fda-nasal-cmc'],
    caution:
      'This is the test most likely to catch a real problem in a viscous formulation and the one most often left until last. Run it early, on a small batch, before the design of experiments: if the pump cannot deliver reproducibly at your polymer concentration, the whole design space has an upper bound you need to know about now.',
  },
  {
    id: 'gelation',
    item: 'Gelation on contact (gelling capacity and gelation time)',
    level: 'critical',
    serves: ['gels', 'residence'],
    measured:
      'Add the formulation to simulated nasal fluid at nasal surface temperature and record how fast it gels and how long the gel lasts; grade on a stated scale',
    target:
      'Gels within seconds. Published deacetylated gellan systems gel in 10-15 seconds in simulated nasal fluid. No pharmacopoeial criterion exists - set your own, state the scale, and keep it.',
    why: 'This is the attribute that makes the product what it is. If it fails, the formulation is an expensive nasal solution.',
    sources: ['insitu-nasal-2024', 'galgatte-2014', 'reasoned'],
    caution:
      'The result is only as good as your simulated nasal fluid, because the cations in it ARE the trigger. Fix one composition, state it with its source, make it fresh, and never compare a gelation time measured in one recipe with one measured in another. A widely used electrolyte solution is sodium chloride 8.77 g/L, potassium chloride 2.98 g/L and calcium chloride 0.59 g/L; verify the recipe and its reference before you adopt it.',
  },
  {
    id: 'viscosity-sol',
    item: 'Viscosity before gelation',
    level: 'critical',
    serves: ['sprayable', 'volume'],
    measured: 'Rotational rheometry, flow curve over the shear range the pump imposes, at the stated temperature',
    target:
      'Low enough to spray through the chosen pump, and shear-thinning. Set from your own pump trials; there is no compendial number.',
    why: 'It governs whether the product sprays at all, and with droplet size it governs where the dose lands. It is also the response most sensitive to polymer concentration, which makes it the natural response variable in the design.',
    sources: ['gellan-intranasal-2024', 'fda-nasal-cmc', 'reasoned'],
    caution:
      'Report the shear rate with every viscosity. A single number for a shear-thinning fluid is meaningless, and gellan solutions are strongly shear-thinning. Report temperature too.',
  },
  {
    id: 'viscosity-gel',
    item: 'Gel strength after contact',
    level: 'high',
    serves: ['residence', 'onset'],
    measured: 'Oscillatory rheometry before and after adding simulated nasal fluid: storage and loss modulus, and the crossover',
    target:
      'A real sol-to-gel transition, shown as storage modulus rising above loss modulus after contact. Set the magnitude from your own data.',
    why: 'Gelling capacity graded by eye says whether a gel formed; oscillatory rheology says how strong it is, and that is what resists clearance.',
    sources: ['reasoned', 'insitu-nasal-2024'],
  },
  {
    id: 'mucoadhesion',
    item: 'Mucoadhesive strength',
    level: 'high',
    serves: ['residence'],
    measured: 'Detachment force or work of adhesion against mucosa or a mucin substrate, by texture analysis',
    target: 'Greater than the non-gelling control, by a margin you state.',
    why: 'Residence has two mechanisms: the gel is more viscous, and it sticks. Measuring only viscosity leaves half the claim unsupported.',
    sources: ['galgatte-2014', 'reasoned'],
  },
  {
    id: 'release',
    item: 'In vitro drug release',
    level: 'high',
    serves: ['onset', 'bioavailability'],
    measured: 'Diffusion cell through a synthetic membrane into a stated receptor medium, with the profile fitted to release models',
    target:
      'Complete enough, and fast enough, to support rapid onset. The published sumatriptan gellan in situ gel released 98.57% within 5 hours.',
    why: 'The first evidence either way on the central tension of the product: does gelling slow release enough to matter?',
    sources: ['galgatte-2014'],
    caution:
      'Test the gelled state, not the sol. Adding the formulation to a donor chamber that contains no cations measures a solution and tells you nothing about the product.',
  },
  {
    id: 'permeation',
    item: 'Ex vivo permeation and flux',
    level: 'high',
    serves: ['bioavailability', 'safety'],
    measured: 'Excised nasal mucosa in a diffusion cell; steady-state flux and permeability coefficient',
    target: 'Higher than the formulation without enhancer, which is the experiment that justifies including the enhancer at all.',
    why: 'The enhancer carries a tolerability cost, so it has to earn its place with a measured increase in flux, against an otherwise identical formulation.',
    sources: ['alkylsaccharide-2023', 'reasoned'],
    caution:
      'Run the enhancer-free control in the same session on tissue from the same animal. Between-session comparisons on mucosa are dominated by the tissue, not the formulation.',
  },
  {
    id: 'droplet',
    item: 'Droplet size distribution',
    level: 'critical',
    serves: ['volume', 'safety', 'residence'],
    measured: 'Laser diffraction at the distances the guidance specifies, on the formulation in its own pump',
    target:
      'Report Dv10, Dv50, Dv90, the span, and the fraction of droplets below 10 micrometres. Droplets below about 10 micrometres can reach the lung instead of depositing in the nose, so that fraction is a safety attribute and should be minimised.',
    why: 'Determines where in the nose the dose lands, and whether any of it goes somewhere it should not.',
    sources: ['fda-nasal-cmc', 'usp-601'],
    caution:
      'A viscous shear-thinning liquid sprays coarser than water, and gellan concentration will move this attribute. Check it across the whole concentration range of your design, not only at the centre point.',
  },
  {
    id: 'spray-pattern',
    item: 'Spray pattern and plume geometry',
    level: 'high',
    serves: ['volume', 'residence'],
    measured: 'Imaging at the distances the guidance specifies; ovality ratio and plume angle',
    target: 'Within the limits you set from your own development data, measured with the formulation in its intended pump.',
    why: 'With droplet size, this is what decides deposition. A narrow plume reaches further back; a wide one coats the vestibule.',
    sources: ['fda-nasal-cmc', 'usp-601'],
  },
  {
    id: 'ph-cqa',
    item: 'pH',
    level: 'high',
    serves: ['ph', 'safety', 'shelf'],
    measured: 'Calibrated pH meter at a stated temperature',
    target: 'The single value chosen in the QTPP, with a tolerance you state and defend.',
    why: 'Affects tolerability, drug stability and the polymer. It is cheap to measure and it is often the first sign that something has changed.',
    sources: ['pheur-0676', 'reasoned'],
  },
  {
    id: 'osmolality',
    item: 'Osmolality',
    level: 'medium',
    serves: ['tonicity', 'safety'],
    measured:
      'Freezing-point depression osmometry on the sol, against a calibrated standard, with the result reported in mOsm/kg',
    target: 'Approximately isotonic, achieved with mannitol.',
    why: 'Tolerability on the mucosa, and in this formulation also a check that nothing ionic has crept into the tonicity adjustment.',
    sources: ['reasoned', 'pheur-0676'],
  },
  {
    id: 'degradants',
    item: 'Degradation products',
    level: 'critical',
    serves: ['shelf', 'safety'],
    measured: 'The same stability-indicating HPLC, with peak purity confirmed and forced degradation behind it',
    target: 'Within the identification, qualification and reporting thresholds that apply to your product.',
    why: 'A shelf life claim rests on this, not on assay. Assay can look unchanged while a degradant grows.',
    sources: ['ich-q1a', 'ich-q2'],
  },
  {
    id: 'micro',
    item: 'Microbial quality and preservative efficacy',
    level: 'critical',
    serves: ['preservation', 'safety'],
    measured: 'Pharmacopoeial microbial enumeration and specified organisms; preservative efficacy test if multi-dose',
    target: 'The pharmacopoeial criteria for preparations for nasal use, and the stated criterion of the efficacy test.',
    why: 'Directly a patient safety attribute for a container used repeatedly at a mucosal surface.',
    sources: ['pheur-514', 'pheur-513'],
    caution:
      'Validate the recovery method before the efficacy test. Without it, a low count means either that the preservative killed the organism or that it stopped it growing on the plate, and the test cannot tell those apart.',
  },
  {
    id: 'appearance-cqa',
    item: 'Appearance and visible particulates',
    level: 'medium',
    serves: ['appearance'],
    measured: 'Visual inspection against a defined background and light level',
    target: 'Clear to slightly opalescent, colourless, free from visible particles.',
    why: 'Pharmacopoeial, and the earliest warning of physical change on storage.',
    sources: ['pheur-0676'],
  },
  {
    id: 'tolerability',
    item: 'Nasal mucosal tolerability',
    level: 'critical',
    serves: ['safety'],
    measured: 'Irritation and ciliotoxicity screening against vehicle and enhancer-free controls, on a stated scale',
    target: 'No greater response than the vehicle, on the scale you cite.',
    why: 'The enhancer is the component most likely to do local harm and the one a reviewer will ask about first.',
    sources: ['alkylsaccharide-2023', 'tosymra', 'reasoned'],
    caution:
      'Scoring bands differ between published scales. Cite the one you used and do not mix two. Report how many replicates were rejected and why: a score from four usable replicates out of twelve is a different claim from a score from twelve out of twelve.',
  },
];

export interface Material {
  id: string;
  name: string;
  role: string;
  /** Attributes of this material that matter, and why. */
  attributes: Target[];
}

/**
 * CRITICAL MATERIAL ATTRIBUTES.
 *
 * One entry per component. The attributes listed are the ones that move a
 * critical quality attribute - not everything on the certificate of
 * analysis.
 */
export const MATERIALS: Material[] = [
  {
    id: 'drug',
    name: 'Sumatriptan succinate',
    role: 'Active substance. A 5-HT1B/1D receptor agonist for acute migraine.',
    attributes: [
      {
        id: 'drug-identity',
        item: 'Identity, assay and purity',
        target: 'To the pharmacopoeial monograph, with a certificate of analysis and your own confirmation of identity against a reference standard.',
        why: 'Everything is expressed against label claim, so an assay error in the substance propagates through every result in the thesis.',
        sources: ['ich-q2'],
      },
      {
        id: 'drug-solubility',
        item: 'Aqueous solubility at the strength required',
        target: 'Freely soluble; confirm that the whole dose dissolves in the volume available at the chosen pH, with the polymer present.',
        why: 'The dose has to fit in 100 microlitres or so alongside the polymer. Solubility is rarely the limiting factor for this salt, but it has to be shown rather than assumed, and shown in the actual vehicle.',
        sources: ['reasoned', 'nasal-volume'],
      },
      {
        id: 'drug-charge',
        item: 'Behaviour of the protonated drug towards the polymer',
        target: 'Confirm that the drug at its working concentration does not itself change the gelling behaviour of the gellan.',
        why: 'Sumatriptan is a base and will be protonated at formulation pH. Gellan is an anionic polysaccharide that gels on cations. A cationic drug at a few per cent w/v is not obviously innocent here.',
        sources: ['reasoned', 'insitu-nasal-2024'],
        caution:
          'This is a real interaction risk specific to pairing a cationic drug with an anionic ion-triggered polymer, and it is worth an explicit preformulation experiment: gelling capacity of the polymer alone against the polymer with drug, at the same ionic conditions.',
      },
    ],
  },
  {
    id: 'gellan',
    name: 'Low-acyl (deacetylated) gellan gum',
    role: 'The gelling polymer. Gels in situ on contact with nasal cations.',
    attributes: [
      {
        id: 'gellan-acyl',
        item: 'Acyl content: low-acyl, not high-acyl',
        target: 'Deacetylated (low-acyl) grade, confirmed on the certificate of analysis and stated in the thesis by grade name and supplier.',
        why: 'The two grades behave differently. The deacetylated grade is the one suited to ionic gelation and has the lower viscosity needed to spray; high-acyl gellan gives soft elastic gels and higher solution viscosity. Receiving the wrong grade would change every result without changing anything you were looking at.',
        sources: ['gellan-intranasal-2024'],
      },
      {
        id: 'gellan-cations',
        item: 'Residual cation content of the powder',
        target: 'Know it, and keep to one lot where you can.',
        why: 'Commercial gellan is sold carrying trace cations from manufacture - sodium, potassium, calcium, magnesium - and those trace cations have been shown to affect the gelation and mechanical properties of the resulting hydrogels. They are the gelling trigger, so a lot richer in them starts closer to gelation: higher solution viscosity, faster gelling, and a different answer from the same recipe. This is published, not inferred.',
        sources: ['kirchmajer-2014', 'insitu-nasal-2024'],
        caution:
          'The single most likely cause of an unexplained lot-to-lot difference in this formulation, and the one least likely to appear on a certificate of analysis unless you ask. Record lot numbers against every batch so the question can be answered afterwards.',
      },
      {
        id: 'gellan-mw',
        item: 'Molecular weight and viscosity grade',
        target: 'One stated grade throughout the study.',
        why: 'Sets solution viscosity at a given concentration, so it sets sprayability and the useful range of the design.',
        sources: ['gellan-intranasal-2024', 'reasoned'],
      },
      {
        id: 'gellan-conc',
        item: 'Concentration in the formulation',
        target:
          'The factor your design of experiments is built on. Published nasal gellan systems sit between about 0.1% and 0.45% w/v across several drugs, which brackets a sensible starting range.',
        why: 'The dominant material attribute: it moves viscosity, gelation, gel strength, mucoadhesion, release and droplet size at once, which is exactly why it belongs in the design rather than in a specification.',
        sources: ['gellan-intranasal-2024', 'galgatte-2014'],
      },
    ],
  },
  {
    id: 'ddm',
    name: 'Dodecyl maltoside (DDM)',
    role: 'Permeation enhancer. An alkylsaccharide non-ionic surfactant.',
    attributes: [
      {
        id: 'ddm-conc',
        item: 'Concentration',
        target:
          '0.20% w/w is the concentration in an approved nasal sumatriptan product, which is the strongest available justification for the level you choose.',
        why: 'The enhancer has to raise flux enough to matter without harming the mucosa, and a concentration a regulator has already accepted for this exact drug by this exact route is a far better starting point than a number taken from a cell study.',
        sources: ['tosymra', 'alkylsaccharide-2023'],
      },
      {
        id: 'ddm-nonionic',
        item: 'Non-ionic character',
        target: 'Confirm the grade is non-ionic and low in ionic impurities.',
        why: 'An ionic surfactant would act on the gellan as a gelling trigger. That DDM is non-ionic is part of why it fits this formulation and not only why it is well tolerated.',
        sources: ['reasoned', 'alkylsaccharide-2023'],
      },
      {
        id: 'ddm-purity',
        item: 'Purity and alkyl chain distribution',
        target: 'A pharmaceutical grade with a stated specification; one lot where possible.',
        why: 'Enhancement by alkylsaccharides depends on chain length, so a shift in the distribution shifts the effect.',
        sources: ['alkylsaccharide-2023', 'reasoned'],
      },
    ],
  },
  {
    id: 'mannitol',
    name: 'Mannitol',
    role: 'Tonicity agent, chosen because it is non-ionic.',
    attributes: [
      {
        id: 'mannitol-role',
        item: 'Non-ionic tonicity adjustment',
        target: 'Enough to bring the preparation to approximately isotonic, with no sodium chloride used for the purpose.',
        why: 'Raises osmolality without supplying a counterion that would gel the polymer in the bottle. This is the reason mannitol is in the formulation at all, and it should be stated that way in the thesis rather than listed as a generic excipient.',
        sources: ['reasoned'],
        caution:
          'Published gellan systems do use mannitol for tonicity, and the patent literature lists it as an alternative osmotic agent to sodium chloride - but a head-to-head study of the two in the same gellan formulation does not appear to exist. Argue the mechanism, and consider running the comparison yourself.',
      },
      {
        id: 'mannitol-grade',
        item: 'Grade and residual ionic content',
        target: 'Pharmacopoeial grade; be aware of residual ions.',
        why: 'The argument for mannitol is that it brings no cations. A grade with meaningful ionic residues weakens that argument.',
        sources: ['reasoned'],
      },
    ],
  },
  {
    id: 'buffer',
    name: 'Buffer system',
    role: 'Holds the chosen pH.',
    attributes: [
      {
        id: 'buffer-choice',
        item: 'Which buffer - and this is not a routine choice here',
        target:
          'Choose a buffer that neither sequesters nor supplies divalent cations, and justify the choice explicitly in the thesis.',
        why: 'The two reflex choices both interfere with this formulation. CITRATE IS A CALCIUM CHELATOR: it would sequester the Ca2+ that the gel depends on and could blunt or abolish gelation in the nose. PHOSPHATE forms poorly soluble calcium salts, which is a precipitation and a cation-depletion risk in the same step. Note that citric acid appears in an approved nasal sumatriptan solution - but that product is a solution and has no gelation to protect, so its buffer choice does not transfer.',
        sources: ['reasoned', 'tosymra', 'insitu-nasal-2024'],
        caution:
          'One of the highest-value things in this dossier, and one of the easiest to get wrong by copying a published nasal solution. Whatever you choose, test gelling capacity in the buffered vehicle rather than in water, and show the result.',
      },
      {
        id: 'buffer-strength',
        item: 'Buffer capacity and ionic strength',
        target: 'The lowest capacity that holds pH over the shelf life.',
        why: 'Buffer salts contribute ionic strength, and ionic strength is this formulation\u2019s gelling trigger. Every millimole of buffer spends a little of the gelling capacity before the dose reaches the nose.',
        sources: ['reasoned', 'insitu-nasal-2024'],
      },
    ],
  },
  {
    id: 'water',
    name: 'Purified water',
    role: 'Vehicle.',
    attributes: [
      {
        id: 'water-quality',
        item: 'Grade, and its ionic content in particular',
        target: 'Purified water to the pharmacopoeial monograph; use one source throughout and record it.',
        why: 'Hard water carries calcium and magnesium. In an ion-triggered formulation the vehicle is not inert: changing water source mid-study can change gelation, and it is a cause nobody thinks to write down.',
        sources: ['reasoned'],
      },
    ],
  },
];

/**
 * CRITICAL PROCESS PARAMETERS.
 *
 * Preparation of a gellan solution is a short process with a few steps that
 * decide everything, and most of them are thermal.
 */
export const CPPS: Target[] = [
  {
    id: 'hydration-temp',
    item: 'Hydration temperature and time',
    target: 'Hot hydration, around 90 C for roughly 30-45 minutes, with the vessel covered.',
    why: 'Low-acyl gellan only dissolves properly above about 80 C, and the hot hydration step is what develops the polymer\u2019s full gelling ability. An under-heated solution looks perfectly fine and then will not gel, and the formulation gets the blame.',
    sources: ['kirchmajer-2014'],
    caution: 'Measure the temperature in the liquid, not on the plate, and account for evaporation if the vessel is open.',
  },
  {
    id: 'stirring',
    item: 'Stirring speed and time during hydration',
    target: 'Enough to disperse without drawing in air; recorded and kept constant.',
    why: 'Powder that clumps on contact with water hydrates only at the surface of the lump, and the result is a solution that is weaker than its recipe says. Entrained air then takes hours to clear.',
    sources: ['reasoned', 'kirchmajer-2014'],
  },
  {
    id: 'order',
    item: 'Order of addition',
    target:
      'Hydrate the polymer first and let it cool before adding drug, enhancer and tonicity agent. Add nothing ionic to a hot polymer solution.',
    why: 'Components added during hydration change how the network forms. The enhancer is a surfactant and will foam at temperature; the drug is a protonated base entering an anionic polymer solution.',
    sources: ['reasoned'],
  },
  {
    id: 'cooling',
    item: 'Cooling rate',
    target: 'A single stated cooling regime applied to every batch.',
    why: 'Gellan orders as it cools, and how fast it cools affects the network it ends up with. Two batches cooled differently are two different formulations.',
    sources: ['tavagnacco-2023', 'reasoned'],
  },
  {
    id: 'maturation',
    item: 'Maturation time before any measurement',
    target: 'A fixed hold - overnight is the usual choice - between preparation and any measurement, applied without exception.',
    why: 'Gellan aggregates in two stages - helices first, then higher-order superstructures - so a solution is not finished when it looks finished. A viscosity read in the afternoon will not match the one read next morning, and neither will be reproducible.',
    sources: ['tavagnacco-2023', 'reasoned'],
    caution:
      'The most common cause of irreproducible rheology in gellan work, and it is free to fix. Write the hold into the method and record the actual elapsed time for every batch.',
  },
  {
    id: 'filtration',
    item: 'Filtration or clarification',
    target: 'If filtered, state the membrane, pore size and temperature, and show that the polymer passes it without being retained.',
    why: 'A polymer solution can lose polymer on a filter. Filtering after the assay is set is a quiet way to make every batch read low.',
    sources: ['reasoned'],
  },
  {
    id: 'ph-adjust',
    item: 'pH adjustment step',
    target: 'Adjust at a stated temperature, with a stated acid or base, after cooling.',
    why: 'pH read hot is not pH read cold, and the acid or base used adds counterions to a formulation whose whole mechanism is counterion-sensitive.',
    sources: ['reasoned', 'insitu-nasal-2024'],
  },
  {
    id: 'fill',
    item: 'Filling and pump assembly',
    target: 'Fill volume, headspace and crimping controlled; priming actuations defined and recorded.',
    why: 'Delivered dose is a property of the formulation in its pump. Priming in particular has to be defined, because the first actuations of an unprimed pump are not full doses.',
    sources: ['fda-nasal-cmc', 'usp-601'],
  },
  {
    id: 'scale',
    item: 'Batch size and vessel geometry',
    target: 'Keep constant, and record. If it changes, re-check hydration.',
    why: 'Heat transfer into a polymer dispersion depends on vessel and volume, so a bigger batch hydrated for the same time at the same setting may not be hydrated at all.',
    sources: ['reasoned', 'kirchmajer-2014'],
  },
];

export interface Link {
  id: string;
  /** The material attribute or process parameter. */
  cause: string;
  /** Which critical quality attributes it moves. */
  affects: string[];
  /** Initial risk before any control, in the ICH Q9 sense. */
  risk: 'high' | 'medium' | 'low';
  why: string;
  control: string;
  sources: string[];
}

/**
 * INITIAL RISK ASSESSMENT.
 *
 * ICH Q9(R1) asks for the risk to be assessed before the control strategy,
 * so that the control strategy is an answer to something. This is the
 * initial assessment: what could move a critical quality attribute, how
 * badly, and what is done about it.
 *
 * The scores are deliberately not numbers. A numerical risk priority number
 * computed from three invented ratings carries an air of measurement it has
 * not earned, and reviewers increasingly say so. Score your own FMEA in the
 * risk tool on this page if your department expects numbers - but the
 * ranking below is the argument, and it is the argument that is examined.
 */
export const RISKS: Link[] = [
  {
    id: 'r-gellan-conc',
    cause: 'Gellan concentration',
    affects: ['Viscosity before gelation', 'Gelation on contact', 'Gel strength', 'Mucoadhesion', 'Release', 'Droplet size'],
    risk: 'high',
    why: 'The single factor that moves the most attributes, and it moves them in opposing directions: more polymer gels better and sprays worse. There is no setting that optimises everything, which is precisely why it belongs in a designed experiment rather than in a specification.',
    control: 'A factor in the design of experiments. Fix the final level from the design, then control it by specification.',
    sources: ['gellan-intranasal-2024', 'galgatte-2014'],
  },
  {
    id: 'r-gellan-lot',
    cause: 'Residual cations in the gellan lot',
    affects: ['Viscosity before gelation', 'Gelation on contact', 'Delivered dose uniformity'],
    risk: 'high',
    why: 'Varies between lots, is rarely on the certificate of analysis, and acts directly on the gelling mechanism. It is invisible until two batches made from the same recipe behave differently.',
    control: 'One lot for the whole study where possible. Record lot numbers against every batch. If a lot changes, re-measure viscosity and gelling capacity before continuing.',
    sources: ['reasoned', 'insitu-nasal-2024'],
  },
  {
    id: 'r-buffer',
    cause: 'Choice of buffer species',
    affects: ['Gelation on contact', 'Gel strength', 'Appearance'],
    risk: 'high',
    why: 'Citrate chelates calcium and phosphate precipitates it. Either can blunt or abolish gelation in the nose, and both are the reflex choices a formulator reaches for.',
    control: 'Select a buffer that neither chelates nor supplies divalent cations; demonstrate gelling capacity in the buffered vehicle, not in water.',
    sources: ['reasoned', 'insitu-nasal-2024'],
  },
  {
    id: 'r-tonicity',
    cause: 'Ionic tonicity agent',
    affects: ['Viscosity before gelation', 'Gelation on contact', 'Appearance'],
    risk: 'high',
    why: 'Sodium chloride would supply the gelling trigger inside the bottle, raising viscosity on storage and spending gelling capacity before the dose is given.',
    control: 'Non-ionic tonicity agent (mannitol). Verify osmolality and viscosity on stability.',
    sources: ['reasoned'],
  },
  {
    id: 'r-preservative',
    cause: 'Cationic preservative',
    affects: ['Viscosity before gelation', 'Gelation on contact', 'Nasal tolerability'],
    risk: 'high',
    why: 'Benzalkonium chloride is the usual nasal preservative and is a quaternary ammonium cation: it would gel the product in the bottle. It is also the most cited cause of ciliary damage in nasal preparations.',
    control: 'Exclude cationic preservatives by design, and say so in the thesis. Prefer a single-dose presentation, or a non-ionic preservative shown to be compatible.',
    sources: ['reasoned', 'pheur-513'],
  },
  {
    id: 'r-hydration',
    cause: 'Under-hydration of the polymer',
    affects: ['Viscosity before gelation', 'Gelation on contact', 'Gel strength'],
    risk: 'high',
    why: 'Hot hydration develops the gelling ability. An under-heated solution looks right and will not gel, so the failure is attributed to the formulation instead of the process.',
    control: 'Temperature in the liquid, time, and vessel fixed and recorded for every batch.',
    sources: ['kirchmajer-2014'],
  },
  {
    id: 'r-maturation',
    cause: 'Measuring too soon after preparation',
    affects: ['Viscosity before gelation', 'Gel strength', 'Gelation on contact'],
    risk: 'high',
    why: 'The network goes on ordering for hours. Measurements taken at different ages are not comparable, and the scatter looks like formulation variability.',
    control: 'A fixed maturation hold before any measurement, applied to every batch, with the elapsed time recorded.',
    sources: ['tavagnacco-2023'],
  },
  {
    id: 'r-snf',
    cause: 'Composition of the simulated nasal fluid',
    affects: ['Gelation on contact', 'Gel strength', 'Release'],
    risk: 'high',
    why: 'The cations in the test medium are the trigger being tested. Change the recipe and every gelation result changes, with nothing in the formulation having changed at all.',
    control: 'One stated recipe with its reference, made fresh, used for every gelation, rheology and release experiment in the thesis.',
    sources: ['insitu-nasal-2024', 'reasoned'],
  },
  {
    id: 'r-ddm-conc',
    cause: 'Enhancer concentration',
    affects: ['Permeation and flux', 'Nasal tolerability', 'Droplet size'],
    risk: 'medium',
    why: 'Too little and it does not earn its place; too much and local tolerability suffers. A surfactant also lowers surface tension, which affects atomisation.',
    control: 'Anchor to the 0.20% w/w used in an approved nasal sumatriptan product; confirm flux against an enhancer-free control and tolerability against vehicle.',
    sources: ['tosymra', 'alkylsaccharide-2023'],
  },
  {
    id: 'r-drug-polymer',
    cause: 'Interaction between the protonated drug and the anionic polymer',
    affects: ['Gelation on contact', 'Viscosity before gelation', 'Assay'],
    risk: 'medium',
    why: 'A cationic drug at a few per cent in an anionic polysaccharide solution is not obviously inert, and the interaction would show up as a formulation that gels differently from the placebo.',
    control: 'Compare gelling capacity and viscosity of polymer alone against polymer with drug, under identical ionic conditions, in preformulation.',
    sources: ['reasoned', 'insitu-nasal-2024'],
  },
  {
    id: 'r-pump',
    cause: 'Pump and actuation',
    affects: ['Delivered dose uniformity', 'Droplet size', 'Spray pattern and plume geometry'],
    risk: 'high',
    why: 'These four attributes are properties of formulation and pump together. A viscous shear-thinning liquid is also harder for a pump to atomise than water.',
    control: 'Fix one pump for the whole study. Define priming. Test delivered dose at the beginning and end of unit life, and droplet size across the whole polymer range in the design.',
    sources: ['fda-nasal-cmc', 'usp-601'],
  },
  {
    id: 'r-water',
    cause: 'Water source',
    affects: ['Gelation on contact', 'Viscosity before gelation'],
    risk: 'medium',
    why: 'Calcium and magnesium in the vehicle act on the polymer. In an ion-triggered formulation the water is not inert.',
    control: 'One stated grade and source throughout, recorded.',
    sources: ['reasoned'],
  },
  {
    id: 'r-method',
    cause: 'Assay recovery from the gelled state',
    affects: ['Assay', 'Release', 'Delivered dose uniformity'],
    risk: 'medium',
    why: 'A method validated on the sol can under-recover from the gel, and the shortfall reads as degradation or as a low dose.',
    control: 'Validate recovery from the gelled state deliberately, including a sequestrant step if needed to break the crosslinks.',
    sources: ['ich-q2', 'ich-q14'],
  },
];

/**
 * WHAT IS LEFT FOR THE DESIGN OF EXPERIMENTS.
 *
 * Deliberately not filled in. The design space is the one part of a QbD
 * dossier that has to be measured on your polymer, your lot and your pump,
 * and reading it out of somebody else's paper would be the one genuinely
 * dishonest thing this file could do.
 */
export const DESIGN_STARTER = {
  factors: [
    'Gellan gum concentration (% w/v) - the dominant factor; brackets around the 0.1-0.45% w/v range used in published nasal gellan systems.',
    'Dodecyl maltoside concentration (% w/w) - anchored at 0.20% w/w, the level in an approved nasal sumatriptan product.',
    'A third factor of your choosing: mannitol level, buffer concentration, or pH. Choose it for what it is likely to move, not for convenience.',
  ],
  responses: [
    'Viscosity before gelation, at a stated shear rate and temperature',
    'Gelation time in simulated nasal fluid',
    'Gel strength after contact (storage modulus, or the sol-gel crossover)',
    'Mucoadhesive strength',
    'Drug released at a stated early time point, and the time to a stated fraction',
    'Permeation flux across nasal mucosa',
  ],
  note:
    'The conflict is the point: polymer concentration improves gelation, gel strength, mucoadhesion and residence, and worsens sprayability, droplet size and probably release rate. There is no single best level, only an operating region where every response is acceptable at once. That region is the design space, and finding it is what the factorial or Box-Behnken design is for.',
  sources: ['ich-q8', 'galgatte-2014', 'gellan-intranasal-2024'],
};
