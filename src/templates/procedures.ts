// Written experimental procedures for an intranasal in situ gel of sumatriptan.
//
// THE FORMULATION THESE ARE WRITTEN FOR
//   Sumatriptan succinate   the drug
//   Low-acyl (deacetylated) gellan gum   the ion-activated gelling polymer
//   n-Dodecyl-beta-D-maltopyranoside (DDM)   the permeation enhancer
//   Mannitol   tonicity, where it is needed
//   Purified water
//   No poloxamer, no thermosensitive polymer, no cationic preservative.
//
// WHY THAT SET, IN ONE PARAGRAPH YOU CAN USE
// Sumatriptan is hydrophilic and poorly permeable, so it needs an enhancer;
// DDM is the enhancer used in the marketed DFN-02 sumatriptan nasal spray and
// is non-ionic, so it does not precipitate an anionic polymer. Low-acyl gellan
// is anionic and gels on the calcium already present in nasal fluid, so the
// product sprays as a liquid and sets where it lands. Mannitol brings the
// solution to tonicity without adding the cations that would gel it in the
// bottle. Nothing else is needed, and a cationic preservative such as
// benzalkonium chloride is deliberately left out: it both complexes the gellan
// and is ciliotoxic.
//
// WHAT THESE ARE
// Full working drafts: what you need, what to do, the settings that matter,
// where it goes wrong and what a good result looks like. Each procedure names
// the references it is built on, and individual steps name the paper that
// gives that particular number.
//
// WHAT THESE ARE NOT
// They are not transcribed from any one paper, and they are not validated for
// your drug batch, your gellan grade or your equipment. Open the references,
// check the numbers, change what your equipment requires, and have your
// supervisor read the procedure before the first run. Every field is editable
// once a procedure is in your Experimental steps section.

import type { Step } from '../calc/steps';

import {
  DDM_STEPS,
  GELLAN_ONLY_STEPS,
  GEL_STEPS,
  INCORP_STEPS,
  LOADING_STEPS,
  SCREENING_STEPS,
  SNF_STEPS,
} from './bench';
import { GELCAP_STEPS, PHYSICAL_STEPS, SOLGEL_STEPS } from './bench-eval';
import {
  COMPAT_STEPS,
  HPLC_STEPS,
  IDENTITY_STEPS,
  PHSOL_STEPS,
  UV_STEPS,
} from './bench-assay';
import { MUCO_STEPS, PERM_STEPS, RELEASE_STEPS, RHEO_STEPS } from './bench-perf';
import {
  CAST_STEPS,
  CILIA_STEPS,
  INVIVO_STEPS,
  QBD_STEPS,
  SPRAY_STEPS,
  STAB_STEPS,
} from './bench-study';
import {
  DRUGSOL_STEPS,
  HETCAM_STEPS,
  STRESS_STEPS,
  HYDRATION_STEPS,
  MANNITOL_STEPS,
  MATRIX_STEPS,
  SPRAYABILITY_STEPS,
} from './bench-preform';
import { newId } from '../core/id';
import type { Rec } from '../core/types';
import { MICRO_STEPS } from './bench-micro';
import { PROCEDURE_SECTION } from './library';

export type ProcedureStage =
  | 'Preformulation'
  | 'Formulation'
  | 'Evaluation'
  | 'Stability'
  | 'Quality by Design';

export interface ProcedureTemplate {
  id: string;
  name: string;
  stage: ProcedureStage;
  /** One line for the browse list. */
  summary: string;
  /** The references this method is built on, shown beside the method itself. */
  basedOn: string;
  /** Roughly how long one run takes, bench time included. */
  duration: string;
  objective: string;
  scope: string;
  materials: string;
  equipment: string;
  critical: string;
  steps: Step[];
  acceptance: string;
  calculations: string;
  safety: string;
  troubleshooting: string;
  otherRefs: string;
  notes: string;
}

/** The warning that goes on every procedure brought in from here. */
export const DRAFT_NOTE =
  'Draft brought in from the written procedures. Built on the references listed under "Based on", ' +
  'but not transcribed from any one of them. Check every amount, time and temperature against those ' +
  'papers and against your own equipment before you run it, and have your supervisor read it. Then ' +
  'change the status to "In use".';

/**
 * A short form of the reference list, for the line beside the method in the
 * browse list: the first author or the body, and the year.
 */
export function basedOnShort(basedOn: string): string {
  const names = basedOn
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const year = line.match(/\((?:19|20)\d{2}[a-z]?\)/);
      // Everything before the year, or before the dash that says what the
      // paper supplies, then the first name in it.
      const head = (year ? line.slice(0, year.index) : line.split(/\s[\u2014-]\s/)[0]).split(',')[0].trim();
      const name = head.length > 34 ? `${head.slice(0, 32).trimEnd()}\u2026` : head;
      return year ? `${name} ${year[0].slice(1, -1)}` : name;
    })
    .filter(Boolean);
  // Two monographs from the same body read as a repeat; say it once.
  const unique = [...new Set(names)];
  const shown = unique.slice(0, 3).join('; ');
  return unique.length > 3 ? `${shown}; and ${unique.length - 3} more` : shown;
}

export const PREFORMULATION: ProcedureTemplate[] = [
  {
    id: 'hetcam-screen',
    name: 'Irritation screening: the egg membrane test, and tissue for anything borderline',
    stage: 'Preformulation',
    summary: 'A cheap screen with honest limits, run before any mammal and before the enhancer level is fixed.',
    basedOn:
      'Luepke, N.P. (1985), Hen\u2019s egg chorioallantoic membrane test for irritation potential \u2014 the method itself and the three timed endpoints\nLobo, S. et al. (2025), Improving ex vivo nasal mucosa experimental design \u2014 the criticism of variability in ex vivo nasal work, and thickness correction with fluorescein as an integrity marker\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges \u2014 what the nasal mucosa tolerates and what a screen can and cannot show\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers \u2014 the behaviour of the surfactant class dodecyl maltoside belongs to',
    duration: 'Nine days of incubation, then two mornings; weeks earlier for the approval',
    objective:
      'To screen the vehicle, the enhancer and the complete formulation for irritation potential before the enhancer level is fixed, using the hen\u2019s egg chorioallantoic membrane test, and to confirm anything borderline on excised nasal mucosa with a tissue-integrity marker.',
    scope:
      'Three materials \u2014 vehicle without enhancer, enhancer alone at its formulation level, complete formulation \u2014 each against a positive and a negative control, in the same session.\n\nThe reason this is a preformulation experiment and not an evaluation one is the enhancer. Dodecyl maltoside is what makes a hydrophilic drug cross the mucosa, and it is also the component most likely to irritate it. Finding the level that is tolerated belongs before the design of experiments fixes a range, not after.\n\nThe limits of the method are part of the method. The egg test is a screen, not a replacement for a mammalian irritation test, and it is unsuitable for sticky, coloured or opaque samples \u2014 which a gellan gel partly is. Both limits are written into the protocol before the first egg, and into the thesis in the text rather than a footnote.',
    materials:
      'Fertilised hen eggs, incubated to day 9 or 10\nPositive control, typically 0.1 M sodium hydroxide\nNegative control, 0.9 % saline\nThe vehicle without enhancer, the enhancer alone, and the complete formulation\nWarm saline for rinsing\nFluorescein, for the tissue arm\nExcised sheep or goat nasal mucosa, fresh, from an approved source',
    equipment:
      'Egg incubator at 37 \u00b0C and about 60 % humidity\nEgg candler, fine scissors, forceps, scalpel\nCamera on a stand that can film, and a stopwatch\nMicrometer, for tissue thickness\nFranz-type diffusion cell, for the tissue arm\nMicroscope and histology service',
    critical:
      'Ethics approval in writing before anything is ordered. Whether a fertilised egg at day 9 counts as an animal experiment differs between countries and faculties.\nThe stated limits written into the protocol before the first egg, not into the discussion afterwards.\nControls run first, every single day, not once at the start of the study.\nThe membrane kept wet and at 37 \u00b0C: a dried membrane gives false positives on every endpoint.\nTiming the three endpoints with a stopwatch as they happen, or filming and scoring the film.\nTesting the enhancer alone as well as the whole formulation, so a bad result has an explanation.\nThickness and integrity recorded for every piece of tissue before any tissue result is used.',
    steps: HETCAM_STEPS,
    acceptance:
      'Positive control clearly positive and negative control clearly negative, on the same day as every sample.\nThree timed endpoints and a photograph for every egg.\nThe complete formulation in the "no irritation" band of the scale you cite.\nThe enhancer alone no worse than the complete formulation.\nEvery rejected egg counted, with the reason.\nFor the tissue arm: thickness recorded and fluorescein integrity confirmed before the result is used.',
    calculations:
      'The irritation score is computed from how soon each endpoint appears within the five minutes; write the formula you used into the thesis, with its source.\n\nPublished bands run roughly: 0 to 0.9 no irritation, 1 to 4.9 slight, 5 to 8.9 moderate, 9 and over severe. The bands differ between papers \u2014 cite the one you used and do not mix two.\n\nReport n, and report how many eggs were rejected and why. A score from four usable eggs out of twelve is a different claim from a score from twelve out of twelve.',
    safety:
      'Fertilised eggs are biological material: local rules on handling and disposal apply, and they are not laboratory waste.\n0.1 M sodium hydroxide is corrosive. Gloves and eye protection.\nExcised tissue from an abattoir: follow the institution\u2019s rules on transport, storage and disposal.\nDispose of eggs as the ethics approval specifies, not in the ordinary bin.',
    troubleshooting:
      'The membrane bleeds while you are opening the egg \u2014 that egg cannot be scored. Discard it, count it, and open the next one more slowly with more saline.\n\nThe positive control is slow or weak \u2014 the eggs, the incubation or the temperature. Do not score samples that day.\n\nThe gel is too opaque to see the vessels \u2014 this is the stated limit of the method, not a failure of your technique. Move that formulation to the ex vivo tissue arm and say so in the methods chapter.\n\nThe gel sets on the membrane and cannot be rinsed off \u2014 score what you can see before it sets, note the problem, and rely on the tissue arm for that formulation.\n\nThe complete formulation scores worse than any of its parts \u2014 repeat it once, then look at the order of addition and at whether the enhancer concentration rose when the others were added.\n\nTwo scorers disagree \u2014 score the films blind and in a shuffled order, and report the agreement figure. The app works it out.\n\nYou cannot get approval for eggs at all \u2014 go straight to the ex vivo tissue arm and say in the thesis that the egg screen was not available to you. That is a limitation, not a flaw.',
    otherRefs:
      'OECD guidance on eye irritation testing \u2014 for where this family of methods sits in a regulatory scheme; check the current text\nICH Q8(R2) (2009), Pharmaceutical development \u2014 how an excipient level is justified',
    notes:
      'Start the approval the week you start the project. Everything else here takes two mornings; the paperwork takes weeks.\n\nThe single most valuable sentence this procedure produces is the one that says what the test does not establish. Write it before you have a result, when it costs you nothing.',
  },
  {
    id: 'stress-battery',
    name: 'The stress battery, and fixing the design space',
    stage: 'Preformulation',
    summary: 'Heat, freeze and spin everything still alive, then write down the ranges the optimisation will use.',
    basedOn:
      'Mahajan, H.S. et al. (2009), In situ gels of metoclopramide hydrochloride for intranasal delivery \u2014 the physical stress battery used for nasal in situ gels\nICH Q1A(R2) (2003), Stability testing of new drug substances and products \u2014 where a physical stress screen sits relative to the formal stability study\nICH Q8(R2) (2009), Pharmaceutical development \u2014 the design space, and the requirement that its limits be justified by experiment\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion \u2014 what the polymer tolerates',
    duration: 'Ten days, mostly unattended, then a morning of checks',
    objective:
      'To put every formulation that has survived the screening through a physical stress battery, to establish that the survivors still gel, still spray and still assay correctly afterwards, and to fix the factor ranges the optimisation design will use.',
    scope:
      'Six heating and cooling cycles between 4 and 40 \u00b0C, three freeze-thaw cycles between about minus 21 and 25 \u00b0C, and centrifugation, with three vials per stress and three unstressed controls from the same batch.\n\nThis is not the formal stability study, which runs for months under ICH conditions with a validated stability-indicating assay. This is a fast physical screen that finds, in ten days, the formulations that would have embarrassed you in six months.\n\nIt also closes preformulation. The last step puts the floor from the gelation screen, the ceiling from the spray ladder and the survivors of this battery side by side, and writes down the factor ranges the design of experiments will use \u2014 each one traceable to a table in the notebook rather than to a published paper.',
    materials:
      'Every formulation still alive after the screening, three vials per stress plus three controls, all from one batch\nSimulated nasal fluid, fresh, for the gelation check afterwards\nFresh pumps, for the spray check afterwards',
    equipment:
      'Fridge at 4 \u00b0C, oven at 40 \u00b0C, freezer at about minus 21 \u00b0C\nCentrifuge with a rotor rated for the speed used, and balanced tubes\nCamera on a stand, a black card and a white card, and a scale\nViscometer, nasal pump and balance, for the function checks\nUV spectrophotometer or HPLC, for the content check',
    critical:
      'One batch, one day, for every vial in the battery.\nThe "before" photographs, taken before any stress. This is the only step that cannot be repeated later.\nThree vials per stress and an unstressed control, so there is something to compare against.\nLooking after every cycle, not only at the end: when it failed is more useful than whether it failed.\nThawing at room temperature, not in a warm bath.\nThe rotor rating. Never above it, never unbalanced.\nThe function checks afterwards: a formulation that looks unchanged but no longer gels has failed.\nThe go/no-go rule written into the app, and dated, before the stressed vials are scored.',
    steps: STRESS_STEPS,
    acceptance:
      'No change in clarity, colour or homogeneity after any stress, against the unstressed control.\nNo separation, no pellet and no layer after centrifugation.\nGelation grade of stressed and unstressed within one point of each other.\nShot weight of stressed and unstressed within a few per cent.\nDrug content unchanged within the precision of the assay.\nA dated go/no-go rule recorded before the results were read.\nFactor ranges written down, each with the experiment that fixed it.',
    calculations:
      'Relative centrifugal force (g) = 1.118 \u00d7 10\u207b\u2075 \u00d7 r (mm) \u00d7 (rpm)\u00b2. Quote g as well as rpm: rpm alone means nothing without the rotor radius.\n\nChange after stress (%) = (stressed \u2212 unstressed) / unstressed \u00d7 100, for every measured property.\n\nThe design space is the overlap: lower limit from the gelation screen (the lowest concentration that still sets at realistic dilution), upper limit from the spray ladder (the highest that still sprays with the full formulation present), and both inside what survived this battery.',
    safety:
      'The centrifuge is the one genuinely dangerous piece of equipment in this chapter. Never exceed the rotor rating and never run it unbalanced.\nThe 40 \u00b0C oven and the minus 21 \u00b0C freezer: gloves for both, and let frozen glass warm before handling it.\nFrozen aqueous samples can crack a vial. Inspect before picking one up.',
    troubleshooting:
      'It separates on the freeze-thaw \u2014 the commonest failure in a polymer gel, because ice crystals push the chains together. Report it. Try a lower polymer level or state a storage temperature and justify it.\n\nIt goes cloudy on one cycle and clear again on the next \u2014 a reversible phase change, and worth a sentence rather than being smoothed over. Note the cycle and the temperature.\n\nA pellet after the spin \u2014 check whether it redisperses on shaking. A redispersible pellet and a hard one are different findings, and the first may be acceptable with a shake-before-use instruction.\n\nIt looks perfect but no longer gels \u2014 the result the battery exists to find. Check the gelation with fresh nasal fluid before concluding, since old fluid can precipitate its own calcium.\n\nThe unstressed control changed too \u2014 then the change is age, not stress. Good to know, and it means the formulation has a short working life rather than a stress sensitivity.\n\nEverything fails \u2014 check the batch before the formulations. One bad batch made on one day can fail a whole battery, which is why they all come from one batch and why the controls matter.\n\nThe ceiling from the spray ladder is below the floor from the gelation screen \u2014 the formulation as conceived cannot work. That is a real and publishable finding, and finding it here costs ten days rather than a block of optimisation batches.',
    otherRefs:
      'ICH Q1B (1996), Photostability testing of new drug substances and products\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'Run this on everything still alive, not only on the favourite. It is cheap and mostly unattended, and the comparison between survivors is as useful as the pass or fail.\n\nThis is the end of preformulation. Export the chapter from the app when you finish it: the draft will be most of what you need, and the figures are already at a common scale.',
  },
  {
    id: 'hydration-matrix',
    name: 'Gellan hydration: the temperature and time grid',
    stage: 'Preformulation',
    summary: 'Find the mildest condition that fully hydrates your lot, and prove it with a viscosity 24 hours later.',
    basedOn:
      'Morris, E.R., Nishinari, K. and Rinaudo, M. (2012), Gelation of gellan \u2014 a review \u2014 the dissolution and hydration behaviour of the two gellan forms, and why heating is needed at all\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum \u2014 why the grade and the lot change the answer\nMilivojevic, M. et al. (2023), Ionotropic gelation and chemical crosslinking of gellan gum \u2014 the role of cations, and therefore of the calcium in your water',
    duration: 'One day for the grid, ten minutes the next morning',
    objective:
      'To find, by experiment rather than by citation, the mildest hydration condition that gives a clear, lump-free gellan sol whose viscosity does not change overnight \u2014 and to fix that condition for every procedure that follows.',
    scope:
      'One gellan concentration, usually 0.5 % w/v, across four temperatures (75, 80, 85, 90 \u00b0C) and three times (10, 20, 30 min), with an optional sequestrant arm.\n\nThe published sources genuinely disagree: a supplier says 75 \u00b0C or more, a practical handbook says 80 to 90 \u00b0C, another says 85 to 95 \u00b0C with shear. None of them is wrong; they are different grades, different water and different equipment. This grid is how you find out which applies to yours, and it is the cheapest insurance in the whole project.',
    materials:
      'Gellan gum, low acyl, one lot, with the lot number recorded\nDistilled or 18.2 M\u03a9 water \u2014 never tap water, whose calcium changes the answer\nSodium citrate, for the optional sequestrant arm (0.05 to 0.15 % w/v)',
    equipment:
      'Hot plate with a thermocouple that goes in the liquid, not in the block\nMagnetic stirrer and small fleas\nAnalytical balance 0.1 mg\nBeakers 100 mL with watch glasses, one per cell\nViscometer, or a pipette and a stopwatch if you have none\nCamera, and a black and a white card',
    critical:
      'Cold dispersion before any heat. Sprinkled down the side of a visible vortex over a minute, then stirred cold for ten minutes. Lumps formed here never come out.\nThe thermocouple in the liquid. Timing from when the hot plate reaches the set point is how "90 \u00b0C for 20 min" turns out to have been 78 \u00b0C.\nTopping back up for evaporation, by weight, with the lid on during heating.\nThe second viscosity 24 h later. This is the whole point: a sol still thickening overnight was not hydrated.\nOne lot, one batch of water, one day.',
    steps: HYDRATION_STEPS,
    acceptance:
      'A clear sol, graded 3 on the clarity scale against both cards.\nNo lumps visible against the black card.\nViscosity at 24 h within 5 % of the viscosity when made.\nThe chosen condition is the mildest that meets all three.\nEvery beaker back to its starting weight after topping up.',
    calculations:
      'Viscosity drift (%) = (viscosity at 24 h \u2212 viscosity when made) / viscosity when made \u00d7 100.\n\nWith no viscometer, report flow time in seconds and say in the thesis that it is a flow time and not a viscosity. Flow times are comparable with each other through the same pipette; they are not convertible into mPa s.\n\nEvaporation (%) = water lost by weight / starting weight \u00d7 100. Over about 3 % and the concentration has moved enough to matter.',
    safety:
      'A litre of liquid at 90 \u00b0C on a hot plate: heat-resistant gloves, and nothing reached across.\nThe beaker and the stirrer bar stay hot long after the plate is off.\nSteam when the watch glass is lifted.',
    troubleshooting:
      'Lumps in every cell \u2014 the dispersion, not the heating. Slow the addition down to a sprinkle over a full minute and make the vortex deeper.\n\nClear when made, thicker in the morning \u2014 under-hydrated. Go hotter or longer, or add the sequestrant arm.\n\nNo condition gives a clear sol \u2014 try the sequestrant arm: sodium citrate holds back calcium so the gum hydrates more easily. Then repeat the gelation screen both with and without it, because the citrate also competes with the calcium you want for gelation.\n\nViscosity falls overnight instead of rising \u2014 the gum may be degrading. Check whether you overheated, and look at whether the pH is low.\n\nTwo cells at the same nominal temperature disagree \u2014 almost always the probe. Put it in the liquid, not the block, and stir while heating.\n\nThe whole grid behaves differently from last month \u2014 check the lot. Gellan impurities differ between grades and between lots, and that is a reportable finding, not a nuisance.',
    otherRefs:
      'CP Kelco gellan gum technical literature, undated, consulted 2026 \u2014 full hydration at 75 \u00b0C or above in soft water without a sequestrant, and sodium citrate as the sequestrant that lets it hydrate cooler. Supplier literature carries no date and is not peer reviewed; it is listed here rather than above for that reason, and the grid is how you check it\nE418 gellan handbook, "How to dissolve gellan gum", undated, consulted 2026 \u2014 the cold-dispersion-then-heat sequence, and a working window of 80 to 90 \u00b0C for 10 to 20 min\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels',
    notes:
      'Do this before the concentration ladder. A ladder made from under-hydrated gum measures the hydration, not the concentration.\n\nWrite the chosen condition into the materials section of every later procedure, with the lot it was chosen on. When the lot changes, run the grid again \u2014 it is one day.',
  },
  {
    id: 'mannitol-tonicity',
    name: 'Mannitol: the osmolality curve, and proving it leaves the gel alone',
    stage: 'Preformulation',
    summary: 'Measure the line on your own osmometer instead of borrowing a percentage from a paper.',
    basedOn:
      'Mahajan, H.S. et al. (2009), In situ gels of metoclopramide hydrochloride for intranasal delivery \u2014 mannitol as the tonicity agent in an anionic-polymer nasal in situ gel\nGratieri, T. et al. (2017), Topical ophthalmic in situ gel-forming estradiol delivery system \u2014 4.75 % w/v mannitol used to reach an osmolality inside 275 to 325 mOsm/kg\nGels (2025), Optimized ion-sensitive hydrogels based on gellan gum and arabinogalactan \u2014 a gellan formulation landing at 292 to 297 mOsm/kg',
    duration: 'Half a day for the curve, half a day for the gelation check',
    objective:
      'To build a measured osmolality-against-concentration line for mannitol on the instrument that will be used throughout, to use it to bring the formulation into an isotonic window, and to show that the mannitol has not interfered with the ion-triggered gelation.',
    scope:
      'Mannitol from 1 to 6 % w/v in water, then the full formulation with and without it.\n\nMannitol is used here rather than sodium chloride for a specific reason: sodium chloride brings cations, and cations are the trigger for gellan. A tonicity agent that gels your formulation in the bottle is not a tonicity agent. Mannitol is non-ionic, which is why ion-sensitive systems use it \u2014 but "should not interfere" is a prediction, and this procedure turns it into a result.',
    materials:
      'Mannitol, analytical grade\nDistilled water\nThe gellan sol at the chosen concentration\nSimulated nasal fluid, fresh\nThe full formulation, with and without mannitol',
    equipment:
      'Osmometer, freezing-point or vapour-pressure, with its own calibration standards\nClass A volumetric flasks 25 mL\nAnalytical balance 0.1 mg\nWater bath at 34 \u00b0C\nCamera',
    critical:
      'Calibrating the osmometer that morning with its own standards, and writing them down.\nMeasuring the formulation without mannitol first: the drug, the gum and the enhancer all contribute osmolality.\nChecking the final formulation rather than trusting the line in the presence of everything else.\nRunning the with-and-without gelation comparison in one session, by one observer.',
    steps: MANNITOL_STEPS,
    acceptance:
      'A straight line across 1 to 6 % w/v with an r\u00b2 you are willing to show.\nThe finished formulation inside the window you declared, normally 275 to 325 mOsm/kg.\nGelation grade with and without mannitol within one point of each other.\nTriplicate readings at each concentration agreeing within 2 %.',
    calculations:
      'From the fitted line, mannitol needed (% w/v) = (target osmolality \u2212 osmolality of the formulation without mannitol) / slope.\n\nIf you have no osmometer, the calculators predict osmolality from the composition. Label every such figure a prediction, in the table, in the text and in the figure caption. A predicted osmolality is a legitimate thing to report; a predicted one presented as measured is not.',
    safety: 'Nothing unusual. Mannitol is an ordinary excipient; normal laboratory personal protective equipment.',
    troubleshooting:
      'The line is not straight \u2014 check the top points first. At high concentration the osmotic coefficient moves away from 1.\n\nThe formulation lands outside the window after adding the calculated mannitol \u2014 the other components contributed more than the no-mannitol measurement suggested, or the measurement was made before everything had dissolved. Remeasure the blank formulation.\n\nGelation is weaker with mannitol \u2014 repeat it once before believing it, then report it. Mannitol changes water activity and chain hydration, and a real effect here is a finding worth a paragraph.\n\nNo osmometer available at all \u2014 say so in the methods chapter, report calculated values throughout, and make the point that the isotonicity claim is therefore predicted. Do not quote another group\u2019s percentage as though you had measured it.\n\nCrystals in the cold vials after a week \u2014 the mannitol level is above what stays in solution at 4 \u00b0C. Lower it and make up the osmolality with a second non-ionic agent, or declare a storage temperature and justify it.\n\nTriplicate osmolality readings disagree by more than 2 % \u2014 the instrument, not the solution. Re-run its own standards before touching the samples.',
    otherRefs:
      'Keller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges \u2014 what the nasal mucosa tolerates\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience \u2014 what a tonicity outside the window feels like to a patient\nUnited States Pharmacopeia, general chapter on osmolality and osmolarity \u2014 check the current text for how the measurement is to be made and reported',
    notes:
      'Run the curve early: it costs half a day and it is needed by every formulation afterwards.\n\nThe with-and-without pairing used here \u2014 same session, same observer, one variable \u2014 is the cheapest convincing evidence in the chapter. Use the same shape of experiment for every excipient you add.',
  },
  {
    id: 'drug-solution',
    name: 'Sumatriptan in solution on its own: pH, light and what the filter keeps',
    stage: 'Preformulation',
    summary: 'Three small experiments that cost ten minutes a day and prevent three different silent errors.',
    basedOn:
      'Identification and characterization of stress degradation products of sumatriptan succinate (2018) \u2014 stable to acid, base, oxidation and ultraviolet at ambient, degrading when heated to 90 \u00b0C\nUSP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) \u2014 the pH of a standard solution and the reported solubility\nICH Q1B (1996), Photostability testing of new drug substances and products \u2014 the shape of the light arm',
    duration: 'An hour on day one, ten minutes on each of two later days',
    objective:
      'To characterise the drug solution by itself before any excipient is near it: its pH across the concentrations the dose requires, whether light or ordinary glass changes it over three days, and how much of it a filter quietly keeps.',
    scope:
      'Three concentrations around the one the dose needs, in water and in the intended vehicle.\n\nNone of these is a difficult experiment and none of them is usually reported, which is exactly why they are worth doing. The filter test in particular has saved more theses than it has filled pages in: a 10 % loss on a syringe filter makes every assay afterwards read low, and nothing about the result looks wrong.',
    materials:
      'Sumatriptan succinate, loss on drying known\nDistilled water and the intended vehicle\nClear glass vials and amber glass vials\n0.45 \u00b5m syringe filters, at least two membrane types\nDodecyl maltoside, for the filter test with surfactant present',
    equipment:
      'pH meter calibrated that morning with two buffers\nClass A volumetric flasks\nUV spectrophotometer or HPLC, with the validated method\nCamera and a white card\nA lit windowsill and a dark drawer',
    critical:
      'Saying whether every concentration is expressed as the salt or as the base. The difference is about 35 % and it runs through the whole thesis.\nCorrecting the weight for loss on drying.\nDiscarding the first 1 mL of every filtrate, and proving that discarding it is enough.\nRunning the filter test with the enhancer present, because a surfactant changes what adsorbs.\nPhotographing in the same light at the same distance on all three days.',
    steps: DRUGSOL_STEPS,
    acceptance:
      'pH of every solution inside the range the nose tolerates, and recorded.\nNo visible colour change at 72 h, and an assay within a few per cent of the dark control.\nRecovery after filtration within 2 % of unfiltered, with the enhancer present.\nThe salt-or-base convention written down once and used everywhere.',
    calculations:
      'Concentration needed (mg/mL) = dose (mg) / delivered volume (mL). For 10 mg in 100 \u00b5L that is 100 mg/mL as base; convert to the salt with the molecular weight ratio and state which you are quoting.\n\nFilter loss (%) = (unfiltered \u2212 filtered) / unfiltered \u00d7 100.\n\nPhotostability: assay of the light-exposed vial as a percentage of the dark amber control at the same time point.',
    safety:
      'Concentrated sumatriptan solutions are pharmacologically active; handle as the powder.\nAll drug solutions to pharmaceutical waste.',
    troubleshooting:
      'The pH of the concentrated solution is well below the others \u2014 expected for a succinate salt at high strength. Record it; it tells you how much buffering the vehicle will need.\n\nA yellow tinge in the light-exposed vial \u2014 do not write it off as the glass. Assay it against the dark control before deciding anything.\n\nFilter recovery around 90 % \u2014 try the other membrane. If both keep drug, increase the discard volume and re-test; if that fails, centrifuge instead of filtering and say so.\n\nRecovery above 100 % \u2014 evaporation during handling, or the filter releasing something that absorbs. Run a filtered blank.\n\nThe three concentrations disagree on pH by more than half a unit \u2014 that is real and worth plotting; it is the start of the argument for the vehicle pH you choose.',
    otherRefs:
      'ICH Q2(R2) (2023), Validation of analytical procedures \u2014 for the assay used here\nICH Q1B (1996), Photostability testing of new drug substances and products \u2014 for the light arm, if you want to make it formal\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics to support product development',
    notes:
      'Set the light arm up on day one and it runs itself in the background of everything else.\n\nThe filter result belongs in the methods chapter, not in an appendix: it is the justification for how every sample in the thesis was prepared.',
  },
  {
    id: 'combination-matrix',
    name: 'The combination matrix: each alone, every pair, every triple, all four',
    stage: 'Preformulation',
    summary: 'Fifteen vials, four observations each, one morning. The experiment that finds the interaction nobody looked for.',
    basedOn:
      'Milivojevic, M. et al. (2023), Ionotropic gelation and chemical crosslinking of gellan gum \u2014 gelation driven by cations shielding the carboxyl groups, which is why a cationic drug is not a spectator\nMithra, K. et al. (2021), Surfactant head group and concentration influence on gellan gum hydrogels \u2014 cationic surfactants interact strongly with gellan, non-ionic and anionic weakly\nNickerson, M.T. et al. (2013), Production of hybrid gels from polysorbate and gellan gum \u2014 a non-ionic surfactant changing gellan rheology at higher levels\nLipton, R.B. et al. (2019), DFN-02, an intranasal sumatriptan with a permeation enhancer \u2014 the drug and enhancer at the levels a marketed product uses',
    duration: 'One morning to make and score, then 24 h and 7 day looks',
    objective:
      'To find any interaction between the four components before the design of experiments is built on them, by making every combination of them at the intended levels and scoring all of them the same way on the same day.',
    scope:
      'Four components give fifteen combinations: four alone, six pairs, four triples and the quad. One gellan level, one drug level, one enhancer level, one mannitol level \u2014 the same wherever each appears, because changing a level between vials destroys the only comparison the matrix exists to make.\n\nThe existing incorporation procedure makes each component alone and then all three together, which answers "does the formulation work". This answers the different question "which two of them are talking to each other", and it is the one that explains a surprise later.\n\nThe row to watch is gellan with sumatriptan. Gellan sets when cations shield its carboxyl groups; sumatriptan is a protonated base. Published work on small cationic drugs against gellan gelation is thin, so a clear result here is a genuine contribution.',
    materials:
      'One gellan stock, hydrated at the chosen condition and stood overnight\nSumatriptan succinate\nDodecyl maltoside\nMannitol\nDistilled water\nSimulated nasal fluid, fresh, for the gelation check afterwards\nFifteen type I glass vials with inert closures, same size',
    equipment:
      'Magnetic stirrer with a small flea\nAnalytical balance 0.1 mg\npH meter calibrated that day\nViscometer\nCamera with a fixed background, and a black and a white card\nA rack that holds the vials in the order of the table',
    critical:
      'The same level of each component wherever it appears.\nOne gellan stock for all fifteen vials.\nFilling one observation column at a time down the whole rack, not one vial at a time.\nLooking again at 24 h and at 7 days: most incompatibilities in this system appear on standing.\nThe gelation check at the end: a vial that no longer sets has failed even if it looks perfect.\nFour observations and no more, so the matrix gets finished.',
    steps: MATRIX_STEPS,
    acceptance:
      'All fifteen made on one day from one stock.\nEvery vial graded on every column at the bench, at 24 h and at 7 days.\nNothing gelled in the vial.\nEvery surviving combination still sets on simulated nasal fluid.\nThe order-of-addition arm either shows no difference, which is stated, or picks a winner, which is written into the formulation procedure.',
    calculations:
      'Viscosity change on mixing (%) = (measured viscosity \u2212 sum of the single-component viscosities) / sum \u00d7 100. A figure well above zero suggests the components are interacting rather than simply coexisting.\n\npH shift = pH of the combination \u2212 the pH predicted by the single components.\n\nNumber of combinations = 2\u207f \u2212 1, which is 15 for four components. The app builds the rows.',
    safety:
      'As for the single components. Dodecyl maltoside solutions foam; avoid generating aerosol.\nAll drug-containing vials to pharmaceutical waste.',
    troubleshooting:
      'The gellan-plus-drug vial gels in the bottle \u2014 the most important possible result here. Repeat it once to be sure, then lower the drug level or raise the gellan hydration and repeat. Report it either way.\n\nEverything clouds when the enhancer goes in \u2014 check it is foam, not precipitate: let it stand an hour and look again.\n\nOne triple clouds but neither of its pairs does \u2014 genuinely interesting, and the reason the full matrix is worth doing. Repeat that row before building anything on it.\n\nThe quad behaves differently from everything else \u2014 check the order of addition first, which is the next step in this procedure, before concluding anything about chemistry.\n\nNothing happens anywhere \u2014 a good result and a short chapter section. Report it as evidence of compatibility, with the photographs.',
    otherRefs:
      'Picone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels\nICH Q8(R2) (2009), Pharmaceutical development',
    notes:
      'A morning well spent. Fifteen vials with four observations is sixty readings; fifteen vials with twelve observations is a week, and the last eight columns never get filled in.\n\nThe order-of-addition arm is unusual in student work and easy to defend: it turns an unstated habit into a named, tested variable.',
  },
  {
    id: 'spray-feasibility',
    name: 'Spray feasibility: can it be sprayed at all, and up to what concentration',
    stage: 'Preformulation',
    summary: 'The ceiling of the whole design space, found with a pump and a balance in one day.',
    basedOn:
      'FDA (2003), Guidance for industry: bioavailability and bioequivalence studies for nasal aerosols and nasal sprays for local action \u2014 the instrumented tests this screen stands in for\nEMA (2006), Guideline on the pharmaceutical quality of inhalation and nasal products (EMEA/CHMP/QWP/49313/2005), since revised in draft \u2014 weight per actuation accepted in place of content uniformity for a solution, and testing across the life of the container\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion',
    duration: 'One day for the ladder, half a day for the imprints',
    objective:
      'To find the highest gellan concentration that can still be sprayed through the intended pump, alone and with the other components present, and so to fix the upper limit of the design space before any optimisation design is run.',
    scope:
      'The gellan ladder from 0.1 to 1.0 % w/v through the real pump, then the top two rungs repeated with drug, enhancer and mannitol present.\n\nThis is deliberately not the full spray characterisation, which belongs with the formulation batches. It answers the prior question. Weight per actuation here is a real measurement; the dye imprint and the plume photograph are screening stand-ins for the instrumented tests, and the app marks them as such in every table, on screen and in the PDF.',
    materials:
      'The gellan ladder solutions\nThe full formulation at the top two rungs\nDye for the imprint, chosen so it wets the paper the spray lands on\nThin-layer plates or filter paper',
    equipment:
      'The nasal pump and bottle you intend to use \u2014 several of them, one per concentration\nAnalytical balance reading to 0.1 mg\nA clamp or stand holding the bottle at a fixed 3 cm\nCamera with a flash, a dark background and a scale bar\nLaser diffraction droplet sizer, if you have access to one',
    critical:
      'A fresh pump per concentration. A pump that has been through the thick solutions is not the pump you started with.\nPriming each one and counting the actuations.\nWeighing ten individual shots, not three.\nHolding the bottle in a stand: angle and press speed change the shot weight more than the formulation does.\nMarking the imprint and plume columns as visual stand-ins in the app, and leaving the droplet-size table empty rather than filling it with something else.\nRepeating the top rungs with the full formulation, which usually lowers the ceiling.',
    steps: SPRAYABILITY_STEPS,
    acceptance:
      'Every concentration tried with its own primed pump.\nTen weights per concentration, with the relative standard deviation recorded. A worked example cites individual sprays within 15 % of target and the mean within 10 %; confirm the criterion you quote against the current pharmacopoeia.\nNo blocking over ten consecutive actuations, and the pump still working the next morning.\nAn upper concentration limit written into the design, confirmed with the full formulation.',
    calculations:
      'Shot weight = bottle weight before \u2212 bottle weight after, one actuation at a time.\n\nRelative standard deviation (%) = standard deviation / mean \u00d7 100.\n\nOvality = largest width of the imprint / smallest width.\n\nDelivered dose (mg) = shot weight (mg) \u00d7 drug concentration (mg/g) \u00d7 number of actuations. The spray-dose calculator does this.',
    safety:
      'Spray into a towel or a fume hood, not across the bench.\nDrug-containing sprays are aerosols: do not spray towards your face, and let the air clear between runs.\nUsed pumps to pharmaceutical waste.',
    troubleshooting:
      'It streams instead of spraying \u2014 that is the result, not a failure. Record the grade and move down the ladder.\n\nThe pump blocks \u2014 note at which actuation, then leave it overnight and try again. A pump that recovers and one that does not are different findings.\n\nShot weights scatter badly \u2014 the hold and the press, almost always. Use a stand, press firmly to the stop every time, and repeat.\n\nThe first two or three shots are light \u2014 that is priming, which is why it is counted separately. Do not include them in the ten.\n\nThe formulation sprays but the ladder said it should not \u2014 check the temperature of the liquid and the age of the sol; both change the viscosity.\n\nNo droplet sizer available \u2014 leave the droplet table empty, say so in the methods chapter and in the limitations, and let the imprint and the plume photograph stand only for what they are. Four searches for the instrumented droplet and plume methods were refused by this app\u2019s own search tool, so check the current USP chapter directly before quoting any limit.',
    otherRefs:
      'USP <601>, Inhalation and nasal drug products \u2014 check the current text; this app could not open it\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'Run this immediately after the gelation screen. The two together define the design space: the gelation screen gives the floor, this gives the ceiling, and between them is the only range worth optimising in.\n\nIf the ceiling turns out to be below the floor, the formulation as conceived cannot work, and finding that out in one day rather than after a block of batches is the entire value of preformulation.',
  },
  {
    id: 'uv-assay',
    name: 'UV assay for routine work: calibration and ICH Q2(R2) validation',
    stage: 'Preformulation',
    summary: 'The quick measuring stick for release, permeation and content. Build it once, properly.',
    basedOn:
      'ICH Q2(R2) (2023), Validation of analytical procedures — the design and the acceptance criteria below come from it (your library dates this 1994, which is the original Q2A; use the 2023 R2 text)\nZhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the medium the curve is built in\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — for the wavelength and the expected concentration range',
    duration: 'Three days: one to build the curve, two for the validation runs',
    objective:
      'To develop and validate an ultraviolet spectrophotometric method for sumatriptan in the media used throughout the work, so that routine content, release and permeation results are defensible and quick to obtain.',
    scope:
      'The media you will actually measure in: simulated nasal fluid pH 6.4, phosphate buffer pH 7.4 for the receptor compartment, and water or 0.1 M HCl where needed.\n\nValidate in each medium separately. A curve built in water does not justify a measurement made in simulated nasal fluid. Use this method for routine work and the HPLC method for anything where a degradation product could be mistaken for drug.',
    materials:
      'Sumatriptan succinate, dried and characterised\nSodium chloride, potassium chloride, calcium chloride dihydrate, for simulated nasal fluid\nPhosphate buffer salts\nWater, 18.2 MΩ\nPlacebo gel — gellan, DDM and mannitol at formulation level, no drug\nSyringe filters 0.45 µm, nylon and PVDF, to compare',
    equipment:
      'UV-visible double-beam spectrophotometer, matched 1 cm quartz cells\nAnalytical balance 0.1 mg\nClass A volumetric flasks 10, 25, 50, 100 mL and class A pipettes\npH meter, calibrated that day with two buffers\nMagnetic stirrer, vortex mixer, ultrasonic bath',
    critical:
      'The medium. Make it fresh, check its pH with a calibrated meter, and blank with the same medium from the same bottle. Sumatriptan is ionisable and its absorbance moves with pH.\nThe absorbance window. Keep every reading between 0.2 and 0.8.\nDDM in the placebo. A surfactant can scatter and can change the apparent absorbance; the specificity test is not optional here.\nFilter adsorption. Discard the first 1 mL of every filtrate and prove it does not matter.\nFresh stock each validation day.',
    steps: UV_STEPS,
    acceptance:
      'Linearity R² ≥ 0.999 over 50–150 % of the working range.\nAccuracy 98.0–102.0 % at 80, 100 and 120 %, relative standard deviation ≤ 2.0 %.\nRepeatability ≤ 2.0 % (n = 6); intermediate precision ≤ 3.0 %.\nPlacebo absorbance at λmax negligible against the sample absorbance.\nFilter recovery within 2 % of unfiltered, tested with DDM present.\nLOQ demonstrated and below the lowest concentration you need to measure.',
    calculations:
      'Concentration from the curve: C = (A − b) / m.\n\nRecovery (%) = amount found / amount added × 100.\n\nRelative standard deviation (%) = standard deviation / mean × 100.\n\nLOD = 3.3 σ / S; LOQ = 10 σ / S.\n\nRemember the dilution factor. If you took 1 mL to 50 mL, multiply by 50 before you report anything. Calculators → Drug content handles the factors.',
    safety:
      'Standard laboratory personal protective equipment.\nNever look into the ultraviolet beam with the lid open.\nQuartz cells: hold by the frosted faces, never scrub the optical windows.\nDrug solutions to pharmaceutical waste.',
    troubleshooting:
      'R² below 0.999 — look at the residual plot first. A curve means you are above the linear range: drop the top point. Random scatter means preparation error: class A glassware, independent preparations.\n\nIntercept large and positive — the blank is wrong. Blank with the same medium from the same bottle in a matched cell.\n\nPlacebo absorbs at λmax — most likely the DDM or light scattering from the gellan. Try 282 nm, then first-derivative, then HPLC.\n\nRecovery around 90 % — the filter, incomplete release of drug from the gel, or adsorption to plastic, in that order. Test each separately.\n\nRecovery above 105 % — an excipient absorbing, or the gel not fully dispersed so you read a concentrated pocket.\n\nReadings drift while you measure — temperature, or the solution is unstable. Equilibrate to room temperature and check the stability result.\n\nFine in buffer, poor in simulated nasal fluid — calcium and phosphate can precipitate. Make the fluid fresh, filter it, and confirm it is clear before use.\n\nTwo analysts differ — almost always sample preparation, not reading. Write the preparation out step by step with times and volumes and have both follow the same text.',
    otherRefs:
      'ICH Q14, Analytical procedure development\nJug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — for what the method has to serve',
    notes:
      'Do this before you make a single gel. Every number in the thesis rests on it.\n\nKeep the HPLC method for the stability study and for anything near the limit of quantitation; use this one for the hundreds of routine samples a release study generates.',
  },
  {
    id: 'ph-solubility',
    name: 'pH–solubility profile of sumatriptan succinate',
    stage: 'Preformulation',
    summary: 'Find the pH where the dose dissolves and the nose still tolerates it.',
    basedOn:
      'Hernandez, A.K. et al. (2025), Intranasal pH and olfactory function among healthy adults — the pH range the nasal surface actually sits at, and therefore the window you must formulate in\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges — what the nose tolerates\nUSP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — the reported solubility and the pH of a standard solution',
    duration: 'Three days, mostly waiting for equilibrium',
    objective:
      'To measure how much sumatriptan succinate dissolves at each pH across the range a nasal formulation may use, so the vehicle pH is chosen on evidence rather than copied from a paper.',
    scope:
      'pH 3.0 to 8.0 in half-unit steps, at 25 °C and at 34 °C (nasal surface temperature).\n\nSumatriptan is a base with a pKa near 9.6, so it is almost fully protonated across the whole nasal range and should stay soluble. That is good news, and this experiment is how you show it rather than assert it. It also tells you how close you are to the limit if you aim at a 20 mg dose in 100 µL.',
    materials:
      'Sumatriptan succinate in excess\nBuffers pH 3–8 at constant ionic strength: citrate or acetate at the acid end, phosphate in the middle and top\nSodium chloride to hold ionic strength constant\n0.45 µm syringe filters\nDrug-free buffer for the blanks',
    equipment:
      'Shaking water bath or orbital incubator controlling to ±0.5 °C\nScrew-capped glass vials 20 mL with inert liners\npH meter suitable for small volumes, calibrated that day\nCentrifuge\nUV spectrophotometer with the validated method\nAnalytical balance',
    critical:
      'Equilibrium. 48 h of shaking at constant temperature; sample at 24 and 48 h and compare.\nExcess solid must remain at the end. If everything dissolved you have a lower bound, not a solubility.\nTemperature held and recorded.\npH measured on the supernatant at the end, not on the buffer at the start. Dissolving a basic drug shifts a weak buffer.',
    steps: PHSOL_STEPS,
    acceptance:
      'Excess solid present in every vial at the end.\n24 h and 48 h agree within 5 %.\nRelative standard deviation between the three vials at each pH ≤ 5 %.\nEquilibrium pH within 0.3 units of nominal.\nA clear profile, not a scatter of points.\nSolubility at the chosen formulation pH at least twice the concentration the dose requires.',
    calculations:
      'Solubility (mg/mL) = concentration from the curve × dilution factor.\n\nFor a weak base: S = S₀ × (1 + 10^(pKa − pH)). Fit your data to this and you get a solubility-derived pKa — a good cross-check against the literature value near 9.6, and a neat figure for the thesis.\n\nDose that must dissolve = target dose / spray volume. 10 mg in 100 µL is 100 mg/mL as base, about 140 mg/mL as the succinate salt. Check which your figure refers to.',
    safety:
      'Concentrated sumatriptan solutions are pharmacologically active — handle as the powder.\nThe shaking bath holds a lot of hot water; do not reach over it.\nAll drug solutions to pharmaceutical waste.',
    troubleshooting:
      'Solubility scatters between replicates — equilibrium not reached, or precipitation during filtration. Extend the shaking and filter at temperature.\n\nEverything dissolved at low pH — not enough drug. Double it and repeat those points.\n\nMeasured pH drifts far during equilibration — buffer capacity too low. Increase buffer concentration, keeping ionic strength constant.\n\nCloudy filtrate — fine particles through the filter, or precipitation on cooling. Re-filter at 0.22 µm at temperature.\n\nSolubility higher at 25 °C than at 34 °C — repeat before reporting; usually a bath control problem.\n\nThe margin is thinner than expected for a 20 mg dose — options in order of defensibility: keep the dose at 10 mg as the marketed enhancer-containing spray does, raise the delivered volume towards 140 µL per nostril, or split the dose between nostrils. Do not reach for a cosolvent the nose will not tolerate.',
    otherRefs:
      'Forbes, B. et al. (2025), Advances in nasal biopharmaceutics to support product development\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience — for what dose volume a patient will accept',
    notes:
      'Run this alongside the assay validation. Neither needs a formulation, and together they tell you whether the project as planned is possible.\n\nThe fitted pKa is worth reporting beside the literature value. If they disagree badly, check which salt form the literature value refers to.',
  },
  {
    id: 'compatibility',
    name: 'Compatibility of sumatriptan with gellan, DDM and mannitol',
    stage: 'Preformulation',
    summary: 'Show the drug and the three excipients do not react, before you build six months of work on them.',
    basedOn:
      'ICH Q8(R2) (2009), Pharmaceutical development — how excipient choice is justified and what a compatibility study has to establish\nICH Q1A(R2) (2003), Stability testing — the 40 °C / 75 % RH stress condition used here\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — gellan impurities differ between grades, which is why the grade and batch are recorded\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the behaviour of the surfactant class DDM belongs to',
    duration: 'Two days of preparation, four weeks of storage, two days of analysis',
    objective:
      'To show that sumatriptan succinate does not interact chemically with low-acyl gellan gum, dodecyl maltoside or mannitol, either on mixing or after four weeks of stress.',
    scope:
      'Binary mixtures of drug with each of the three excipients at 1:1 by mass, plus the complete placebo and the complete formulation blend.\n\n1:1 is not the formulation ratio. It is deliberately exaggerated so any interaction shows clearly. Say that in the thesis; examiners ask.\n\nWith only three excipients this is a small, quick study — one of the advantages of a short ingredient list, and worth saying so in the discussion.',
    materials:
      'Sumatriptan succinate, dried\nLow-acyl gellan gum — record grade, supplier and batch\nDodecyl maltoside (n-dodecyl-β-D-maltopyranoside)\nMannitol\nKBr, spectroscopy grade, dried\nGlass vials with inert closures',
    equipment:
      'FTIR spectrometer with KBr press or ATR\nDifferential scanning calorimeter\nStability chamber at 40 °C / 75 % relative humidity, or a desiccator over saturated sodium chloride in a 40 °C oven\nAgate mortar and pestle\nAnalytical balance\nHPLC, for the follow-up assay if anything looks wrong',
    critical:
      'Mix without grinding hard. Grinding can itself cause a solid-state change you would then wrongly report as incompatibility. Fold gently with a spatula.\nIdentical instrument conditions for every sample, and run the single components as controls on the same day.\nSealed vials. Open vials measure moisture uptake, not chemical interaction. Mannitol and gellan are both hygroscopic and DDM is markedly so.\nDDM is waxy and low melting. Expect it to soften; that is physical, and the controls are what let you say so.',
    steps: COMPAT_STEPS,
    acceptance:
      'No visible change at four weeks: colour, texture and smell unchanged, allowing for moisture-driven softening in the DDM mixtures.\nFTIR: all principal sumatriptan bands present, none shifted more than about 10 cm⁻¹, no new bands.\nDSC: sumatriptan endotherm onset within about 3 °C of the drug alone, enthalpy not reduced by more than about 20 % after allowing for dilution.\nAssay, where done, 95–105 % of time zero with no new chromatographic peak above the reporting threshold.',
    calculations:
      'Expected enthalpy in a 1:1 mixture = enthalpy of the pure drug × 0.5. Compare against that, not against the pure drug, or every mixture looks as if it has lost half its crystallinity.\n\nBand shift (cm⁻¹) = wavenumber in the mixture − wavenumber in the pure drug.',
    safety:
      'Standard personal protective equipment.\nGellan dust is a fine powder — weigh it in the hood.\nDDM is a surfactant; avoid skin and eye contact and do not raise dust.\nThe stability chamber is hot and humid; do not leave the door open longer than needed.',
    troubleshooting:
      'Gellan bands swamp the drug bands — the polymer absorbs much more strongly. Reduce the polymer proportion for spectroscopy only (1:5 drug to excipient still shows interactions) and say that you did.\n\nDSC of the gellan mixture is a broad featureless trace — gellan has a wide dehydration endotherm below 120 °C that hides everything. Run a heat-cool-reheat cycle so the dehydration is removed before the melting range is examined, or use modulated DSC.\n\nThe DDM mixture liquefies in the chamber — DDM is hygroscopic and low melting. Check the vial seal and compare against DDM stored alone. If DDM alone does the same, it is the excipient and the humidity, not an interaction.\n\nDrug peak gone in the mixture but assay unchanged — the drug has dispersed amorphously in the excipient. Physical, not chemical. Say exactly that, supported by the unchanged assay.\n\nEverything caked solid after storage — moisture. Check the closures and repeat with better ones before concluding anything.\n\nTime-zero and four-week results differ for the pure drug too — the instrument has drifted or been recalibrated. That is why a fresh pure-drug control is run on the same day as the stored samples.',
    otherRefs:
      'Handbook of Pharmaceutical Excipients, for the known incompatibilities of gellan gum, mannitol and alkyl glycoside surfactants\nGadziński, P. et al. (2022), Ionotropic gelation and chemical crosslinking of gellan gum — for how gellan behaves with charged molecules',
    notes:
      'Four weeks is a long wait, so start this as soon as you have the excipients, in parallel with the assay validation and the solubility work.\n\nA negative result here is one of the easiest chapters to write and one of the most reassuring to an examiner. A positive result found now is a problem; found after the stability study it is a disaster.',
  },
  {
    id: 'identity',
    name: 'Identity and characterisation of sumatriptan succinate',
    stage: 'Preformulation',
    summary: 'Prove the powder in the jar is what the label says before anything else is built on it.',
    basedOn:
      'USP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — identity, description and limits. Your library entry for this monograph carries no year; add the revision you consulted before citing it\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the dosage-form requirements this material has to meet\nICH Q2(R2) (2023), Validation of analytical procedures — the standard the identity and assay methods are judged against\nNanaware, S., Nayak, A. and Jain, A.P. (2021), Development and characterization of nasal in situ gel of sumatriptan — characterisation of the same drug in the same dosage form',
    duration: 'One day of bench work, plus a DSC run',
    objective:
      'To confirm the identity, appearance, thermal behaviour and solubility of the sumatriptan succinate batch received, so that every later result can be traced to a characterised starting material.',
    scope:
      'One batch of sumatriptan succinate as received. Repeat whenever a new batch arrives, and whenever a result cannot be explained by the formulation.\n\nSumatriptan succinate is the salt of a strongly basic secondary amine (pKa about 9.6) with a sulfonamide-bearing indole. It is hydrophilic — log P below about 1 — which is exactly why the formulation needs a permeation enhancer. Establish that character here, on your own material, and the rest of the thesis follows from it.',
    materials:
      'Sumatriptan succinate, with its certificate of analysis\nA pharmacopoeial reference standard if you can obtain one\nPotassium bromide, spectroscopy grade, dried at 105 °C\nWater, freshly distilled; methanol, HPLC grade\nSilica gel desiccant',
    equipment:
      'Analytical balance, 0.1 mg readability, calibrated, on a stable bench\nFTIR spectrometer with KBr press, or an ATR accessory\nDifferential scanning calorimeter, aluminium pans and lids, nitrogen purge\nUV-visible spectrophotometer, 1 cm quartz cells\nMelting point apparatus\npH meter\nDesiccator',
    critical:
      'Moisture. Sumatriptan succinate is hygroscopic; a wet sample shifts the FTIR O-H region, broadens the DSC melting peak and throws the weighing off. Dry it and keep it dry.\nKBr must be dry. A damp disc gives a broad band near 3400 cm⁻¹ that is not from your drug.\nDSC heating rate 10 °C/min and sample mass 3–5 mg. Faster or heavier broadens the peak and the onset is no longer clean.\nWhich salt you have. Sumatriptan base and sumatriptan succinate are different materials with different masses. All your dose calculations must say which one the figure refers to.',
    steps: IDENTITY_STEPS,
    acceptance:
      'Appearance matches the monograph description and the certificate of analysis.\nFTIR matches the reference standard or published spectrum: every principal band present, none unexplained.\nDSC shows a single endotherm consistent with the certificate.\nλmax within 2 nm of the published value for that medium.\nSolubility in the intended vehicle high enough to deliver the target dose in 100–140 µL.\nLoss on drying within the monograph limit.',
    calculations:
      'Loss on drying (%) = (mass before − mass after) / mass before × 100\n\nSalt-to-base conversion. Sumatriptan succinate has a relative molecular mass of about 413.5; sumatriptan base about 295.4. So 1 mg of base corresponds to roughly 1.40 mg of the succinate salt. Decide once whether your doses are expressed as base or as salt, write it at the top of the batch record, and never mix the two.\n\nApproximate solubility (mg/mL) = mass dissolved (mg) / volume of solvent (mL)\n\nDose that must dissolve = target dose (mg) / spray volume (mL).',
    safety:
      'Read the safety data sheet before opening the container and keep a copy in the laboratory file.\nSumatriptan is a pharmacologically active serotonin receptor agonist. Weigh the powder in a fume hood or balance enclosure; do not raise dust.\nGloves, laboratory coat and safety glasses throughout.\nKBr is hygroscopic and irritant; handle in the hood.\nDSC and melting point apparatus run hot — let them cool before touching.\nSolvent waste collected separately.',
    troubleshooting:
      'FTIR bands broad and ill-defined with a large band near 3400 cm⁻¹ — the KBr or the sample is damp. Dry both and press a fresh disc.\n\nFTIR disc opaque or cracked — too much sample, not enough grinding, or too little pressure. Grind to an impalpable powder; the disc should be nearly transparent.\n\nDSC peak broad or doubled — sample mass too large, heating rate too high, or the pan not sealed so moisture escaped. Repeat with 3 mg at 10 °C/min in a freshly crimped pan.\n\nMelting range far below the certificate — the sample has taken up moisture. Dry it and repeat; if still low, the identity is in doubt.\n\nUV absorbance above 1.0 or the peak is flat-topped — too concentrated. Dilute to bring the peak into 0.2–0.8.\n\nλmax shifts between runs — the pH of the medium is not controlled. Sumatriptan is ionisable; use a properly made buffer and check its pH with a calibrated meter.\n\nThe powder will not go into solution at 100 mg/mL — warm gently to 30–35 °C with stirring and allow more time; if it still will not, check you have the succinate salt and not the base, which is far less soluble.\n\nThe concentrated solution is noticeably acidic — expected for a succinate salt. Note it and plan the pH adjustment; do not be tempted to use a strong buffer, which adds ions that will gel the gellan prematurely.',
    otherRefs:
      'ICH Q6A, specifications and the decision trees on polymorphism and particle size\nThe certificate of analysis supplied with the batch\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics — for why the physicochemistry of the drug drives the formulation choice',
    notes:
      'Keep the original FTIR and DSC data files, not only the pictures. An examiner may ask to see the raw thermogram.\n\nIf no reference standard is available, say so plainly and rely on the certificate of analysis plus your own FTIR, DSC and UV taken together. Three independent techniques agreeing is a reasonable identity argument at master\u2019s level.',
  },
  {
    id: 'hplc-assay',
    name: 'Stability-indicating HPLC assay for sumatriptan',
    stage: 'Preformulation',
    summary: 'The method that can tell intact drug from its degradation products. Needed for the stability study.',
    basedOn:
      'USP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the compendial assay and related-substances conditions; start from these, not from a random paper\nICH Q2(R2) (2023), Validation of analytical procedures — note your library dates this 1994, which is the original Q2A; the R2 revision is 2023\nICH Q14 (2023), Analytical procedure development — for the systematic development and the reporting format',
    duration: 'A week: two days of development, two of forced degradation, two of validation',
    objective:
      'To develop and validate a reversed-phase HPLC method that separates sumatriptan from its degradation products and from the formulation excipients, so that assay and related-substances results in the stability study are defensible.',
    scope:
      'Sumatriptan in the bulk drug, in the gel formulation, in release and permeation samples, and in stressed samples.\n\nYou need this even if UV spectrophotometry is good enough for routine release work. Ultraviolet absorbance cannot tell intact sumatriptan from a degradation product that also absorbs at 227 nm. A stability study assayed only by UV is not stability-indicating and an examiner will say so.',
    materials:
      'Sumatriptan succinate, dried\nAcetonitrile and methanol, HPLC grade\nPotassium dihydrogen phosphate, orthophosphoric acid, triethylamine or 1-octanesulfonate as the monograph requires\nWater, 18.2 MΩ\n0.45 µm and 0.22 µm membrane filters, for mobile phase and samples\nPlacebo gel: gellan, DDM and mannitol at formulation level, no drug\nHydrochloric acid, sodium hydroxide, hydrogen peroxide, for forced degradation',
    equipment:
      'HPLC with a UV or photodiode-array detector and an autosampler\nC18 column, commonly 250 × 4.6 mm, 5 µm — use the column the monograph specifies if it names one\nColumn oven\nDegasser, or an ultrasonic bath for off-line degassing\npH meter, calibrated\nAnalytical balance 0.1 mg\nStability chamber or oven at 60–80 °C, for thermal stress\nPhotostability cabinet, for light stress',
    critical:
      'Follow the monograph first. Develop your own conditions only if the compendial ones do not separate your degradation products or your excipients. Say which you did.\nMobile phase preparation. Make it by weight or by volume consistently, filter through 0.45 µm, degas, and record the exact composition and pH. A 0.1 unit shift in buffer pH moves a basic analyte\u2019s retention noticeably.\nPeak purity. Use the photodiode-array detector to show the sumatriptan peak is spectrally pure in every stressed sample. Resolution alone is not proof.\nColumn equilibration. At least ten column volumes before the first injection, and a system-suitability run before every sequence.\nSample filtration. Prove the filter does not take drug, with the filter you will actually use.',
    steps: HPLC_STEPS,
    acceptance:
      'System suitability: relative standard deviation of area ≤ 2.0 % (n = 6), tailing ≤ 2.0, resolution ≥ 2.0 from the nearest degradation peak.\nSpecificity: sumatriptan peak spectrally pure in every stressed sample; no placebo interference.\nForced degradation 5–20 % in each arm, mass balance 95–105 %.\nLinearity R² ≥ 0.999 over 50–150 %.\nAccuracy 98.0–102.0 % at three levels, relative standard deviation ≤ 2.0 %.\nRepeatability ≤ 2.0 %, intermediate precision ≤ 3.0 %.\nLOQ demonstrated, not only calculated.',
    calculations:
      'Assay (%) = (area of sample / area of standard) × (concentration of standard / nominal concentration of sample) × purity of standard × 100\n\nRelated substance (%) = area of the impurity peak / total area of all peaks × 100, or against a diluted standard if the monograph requires that.\n\nMass balance (%) = (assay of remaining drug + total degradation products) / assay of the unstressed control × 100\n\nResolution R = 2(t₂ − t₁) / (w₁ + w₂), with peak widths at the base.\n\nLOD = 3.3 σ / S, LOQ = 10 σ / S.',
    safety:
      'Acetonitrile is flammable, toxic and a serious inhalation hazard. Use it in a ventilated area, never heat it in an open vessel, and collect the waste as halogen-free organic solvent.\nHydrogen peroxide 3 % is an irritant and an oxidiser; keep it away from organics and do not return unused solution to the bottle.\nConcentrated acid and alkali for the stress work: hood, goggles, gloves, and always add acid to water.\nThe photostability cabinet emits ultraviolet — do not look into it.\nNever let a phosphate-buffered mobile phase dry in the system; flush with water then with methanol or acetonitrile and water before shutting down, or the pump seals and the column are ruined.',
    troubleshooting:
      'Peak tailing badly — the basic amine is interacting with residual silanols. Use an end-capped or base-deactivated C18, lower the buffer pH to about 3 where the silanols are protonated, or add an ion-pairing or competing amine as the monograph directs. Tailing on a basic drug is normal and is solved by the mobile phase, not by integration.\n\nRetention time drifts between injections — the column is not equilibrated, the mobile phase is not mixing consistently, or the oven is off. Pre-mix the mobile phase rather than letting the pump proportion it, and give ten column volumes of equilibration.\n\nRetention falls steadily over a week — the buffer is growing microorganisms, or the column is losing bonded phase at low pH. Make the mobile phase fresh every two days and keep the aqueous portion refrigerated.\n\nGhost peaks in the blank — contaminated water, a dirty injector, or carry-over from a concentrated standard. Run a needle wash, inject a blank after the highest standard, and use fresh water.\n\nBaseline noisy at 228 nm — the lamp is aged, the mobile phase has dissolved air, or the acetonitrile is not HPLC grade. Degas properly and check the lamp hours.\n\nForced degradation gives nothing even at 24 h — sumatriptan is reasonably robust. Increase the acid or alkali strength to 1 M, or the temperature to 80 °C, in steps, until you land in the 5–20 % band. Report what it took; a drug that is hard to degrade is itself a result.\n\nOxidative stress destroys everything at once — hydrogen peroxide is aggressive. Drop to 0.3 % and shorten the time.\n\nA degradation peak co-elutes with the drug and peak purity fails — this is the one failure you must not work around. Change the separation and repeat the whole stress set.\n\nMass balance below 90 % in the alkali arm — a product that does not absorb at 228 nm. Look at 210 nm and at the photodiode-array contour plot, and extend the run time; something is eluting late.\n\nThe gel blocks the column — incomplete filtration. Filter through 0.45 µm and then 0.22 µm, use a guard column, and replace the guard regularly. Gellan will shorten column life; budget for it.',
    otherRefs:
      'USP-NF monograph, Sumatriptan Succinate (DOI 10.31003/USPNF_M80104_05_01) — for the drug substance\nICH Q1A (R2), Stability testing — for the stress conditions the method has to cover\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S.',
    notes:
      'Do the forced degradation before the validation, not after. There is no point validating a method that turns out not to separate a degradation product.\n\nIf you have no HPLC, say so plainly and use the validated UV method for assay, with the limitation stated: the stability data are then total-chromophore data, not stability-indicating. That is an honest limitation; a silent one is not.',
  },
  {
    id: 'gellan-only',
    name: 'Low-acyl gellan on its own: hydration, clarity, flow and whether it sets',
    stage: 'Preformulation',
    summary: 'The polymer before any drug is near it. Every later result is read against these numbers.',
    basedOn:
      'Kirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — the hot hydration step, and why an under-heated solution never gels properly\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — why a fresh solution keeps changing for hours and must stand overnight\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — the concentration range worth looking at for a nasal spray\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — what "sprayable" means in numbers\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH window the solutions are held in',
    duration: 'Two days per ladder: one to make the solutions, one to read them after standing',
    objective:
      'To find out what low-acyl gellan gum does on its own, across a ladder of concentrations, before any drug or enhancer is added: how it hydrates, what it looks like, how it pours, whether it will leave a spray pump, and whether it sets when simulated nasal fluid is added. These are the baseline observations every later formulation result is compared against.',
    scope:
      'Low-acyl (deacetylated) gellan gum in distilled water, usually 0.1 to 0.8 % w/v, with no drug, no enhancer, no mannitol and no buffer. One lot of polymer at a time.\n\nDo this before the first real formulation batch. If the polymer behaves differently from what is written here, every formulation built on it will behave differently too, and you will not know why unless you have this baseline. It also tells you which concentrations are worth putting into the design of experiments, which saves a whole round of batches.',
    materials:
      'Low-acyl (deacetylated) gellan gum — supplier, grade, lot number and certificate of analysis recorded\nWater, freshly distilled or 18.2 MΩ — never tap water, which carries calcium and will gel the solution as you make it\nSimulated nasal fluid, freshly made, for the setting check\nCalcium chloride dihydrate, for the calcium ladder if you run one\nDilute hydrochloric acid and sodium hydroxide, for the pH check only\n\nDeliberately not present: any divalent cation, any buffer salt, any preservative. The point of this procedure is the polymer and nothing else.',
    equipment:
      'Hot plate stirrer with a thermometer or thermocouple in the liquid itself\nWater bath at 90 °C as a gentler alternative\nBeakers 100–250 mL, watch glasses to cover them\nAnalytical balance 0.1 mg\npH meter, calibrated that day\nViscometer or rheometer with a small-sample adapter\nGlass test tubes with caps, water bath at 34 °C, stopwatch\nThe spray device you intend to use, or a syringe with a needle of comparable bore\nCamera or phone, for the photographs',
    critical:
      'Hydration temperature. Low-acyl gellan needs about 90 °C held for 30–45 min (Kirchmajer et al. 2014). The hot plate setting is not the liquid temperature; put the thermometer in the liquid.\nHow the powder goes in. Sprinkled slowly onto the shoulder of a vortex, never tipped in. A lump with a gelled skin and a dry centre never dissolves.\nWater quality. Distilled water only. Tap water has enough calcium to start gelling the solution in the beaker.\nStanding overnight. Gellan keeps ordering for hours after it is made (Tavagnacco et al. 2023). A viscosity read on a fresh solution will not reproduce tomorrow.\nEvaporation. Keep the beaker covered and make up to volume at the end, or your concentrations are wrong.\nOne lot at a time, named in every record. Two lots of "0.4 % gellan" are not the same solution.',
    steps: GELLAN_ONLY_STEPS,
    acceptance:
      'Every concentration made is clear, with no fibres and no fish-eyes, or is recorded as a failed preparation and remade.\nViscosity measured after overnight standing, three readings each, relative SD under 10 %.\nA viscosity-against-concentration curve with an identifiable bend.\nAt least one concentration that both leaves the spray device and forms a gel at a realistic formulation-to-fluid ratio.\npH of every solution recorded, and all within about half a unit of each other.\nPhotographs of every solution and of every inverted tube, taken the same way.\nA stated working range with the reasoning written down.',
    calculations:
      'Concentration: % w/v = grams of gellan per 100 mL of final solution. Weigh the polymer, make to volume; do not weigh the water.\n\nMean and SD of the viscosity readings are worked out for you in the Gellan solutions section.\n\nIf you run a calcium ladder, the critical cation concentration is the lowest calcium concentration at which the tube holds when inverted. Report it in mM, and compare it with the roughly 2 mM calcium of nasal fluid: the formulation must set below that figure.\n\nCorrect the weighed mass for loss on drying if it is more than about 1 %: mass to weigh = target mass ÷ (1 − loss on drying as a fraction).',
    safety:
      'Hot liquid at 90 °C on a stirrer: heat-resistant gloves, and never carry an uncovered beaker across the laboratory.\nGellan powder is a fine dust that is slippery when wet. Clean spills immediately; a gellan film on a floor is genuinely dangerous.\nCalcium chloride is an irritant and gives off heat when it dissolves.\nGellan solutions go down the drain with plenty of water. Do not pour a thick solution into a sink without flushing: it sets in the trap.',
    troubleshooting:
      'Lumps with a dry centre (fish-eyes) — the powder went in too fast or the vortex was too slow. They never dissolve. Discard and remake, sprinkling over three minutes.\n\nThe solution is hazy after an hour at 90 °C — check the thermometer is in the liquid, not the hot plate display. If the temperature was right, the grade may be partly acylated; check the certificate of analysis and the lot.\n\nIt gelled in the beaker while cooling — a divalent cation got in. Distilled water only, clean glassware rinsed with distilled water, no calcium-containing anything on the bench.\n\nThe viscosity drifts while you measure — the solution is still ordering, or the spindle is shearing it. Let the reading settle, use the same spindle and speed for everything, and if the numbers keep falling, say so: gellan solutions are shear-thinning and partly thixotropic.\n\nToday’s numbers do not match yesterday’s on the same solution — the first set was measured too soon after preparation, or the sample has lost water. Cover everything and read at a fixed time after making.\n\nIt sets at 1:1 with nasal fluid but not at 1:0.2 — that is the real answer, and it means this concentration is too low. Go up the ladder rather than changing the ratio to something flattering.\n\nThe pH of the solutions drifts upward over days — gellan solutions are weakly acidic and unbuffered. Record it, and remember that the formulation will be pH-adjusted anyway.',
    otherRefs:
      'Diryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), Rheological characterisation of in situ gelling systems\nBakhrushina, E.O. et al. (2024), In situ gels as nasal drug delivery systems',
    notes:
      'This is the cheapest procedure in the whole project and the one that saves the most time later. Two days of work here removes a round of failed formulation batches.\n\nThe figure to aim for: viscosity against gellan concentration, with the points that sprayed marked one way and the points that did not marked another, and the setting result beside each. One graph that answers "which concentrations are even possible".\n\nKeep every photograph. A reader who has never seen a gellan solution will understand the sol-to-gel change from one picture of an inverted tube far better than from a paragraph.',
  },
];

export const FORMULATION: ProcedureTemplate[] = [
  {
    id: 'snf',
    name: 'Simulated nasal fluid: preparation and use',
    stage: 'Formulation',
    summary: 'The fluid that triggers your gel. Make it right or every gelation result is meaningless.',
    basedOn:
      'Zhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the composition, and the case for adding the proteins\nJug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — where the fluid is used and what it has to represent\nHernandez, A.K. et al. (2025), Intranasal pH and olfactory function among healthy adults — the pH to set it to',
    duration: 'One hour, but make it the day you use it',
    objective:
      'To prepare a simulated nasal fluid of defined composition and pH, used to trigger gelation, as the release medium, and as the donor medium in permeation work.',
    scope:
      'Every experiment where the formulation meets nasal fluid.\n\nThis is the single most under-reported method in the in situ gel literature and it is the one that decides your results. Low-acyl gellan gels because of the cations in this fluid. Change the calcium and the gel strength changes with it. Write down exactly what you used.',
    materials:
      'Sodium chloride, potassium chloride, calcium chloride dihydrate, analytical grade\nWater, freshly distilled or 18.2 MΩ\nFor the fuller fluid: mucin (porcine gastric, type II), bovine serum albumin, lysozyme\nDilute hydrochloric acid and sodium hydroxide',
    equipment:
      'Analytical balance 0.1 mg\nClass A volumetric flasks\npH meter calibrated that day with buffers bracketing pH 6.4\nMagnetic stirrer\n0.45 µm filtration setup\nAmber bottles',
    critical:
      'Calcium is the trigger. Weigh calcium chloride dihydrate accurately; it is deliquescent, so a bottle left open absorbs water and the real calcium content falls. Keep it closed and in a desiccator.\nOrder of addition: calcium last, into a large volume, with stirring.\npH. Nasal surface pH in healthy adults sits around 5.5 to 6.5 (Hernandez et al. 2025). Choose one value, cite it, and keep it.\nFreshness. Make it the day you use it unless preserved.',
    steps: SNF_STEPS,
    acceptance:
      'Clear, colourless, no precipitate after standing 1 h.\npH within 0.1 units of target.\nNo cloudiness or growth on the day of use.\nProtein fluid uniformly dispersed, no visible mucin lumps.\nCalculated calcium concentration about 2.2 mmol/L.',
    calculations:
      'Ion concentrations for the thesis table:\nSodium chloride 7.45 g/L → Na⁺ ≈ 127 mmol/L\nPotassium chloride 1.29 g/L → K⁺ ≈ 17 mmol/L\nCalcium chloride dihydrate 0.32 g/L (M = 147.0) → Ca²⁺ ≈ 2.2 mmol/L\n\nOsmolality ≈ the sum of the ion concentrations, roughly 290 mOsm/kg — close to isotonic, as it should be. Calculators → Tonicity checks your own figures.\n\nThe calcium figure is the one that matters: it is what crosslinks the gellan, and it is what you would vary if you wanted to test the sensitivity of your gel to a patient with drier or wetter mucosa.',
    safety:
      'Calcium chloride releases heat as it dissolves — add it slowly and do not hold the flask.\nMucin is a fine protein powder; weigh it in the hood.\nIf you use sodium azide as preservative, note it is highly toxic and forms explosive azides in drains — better to make the fluid fresh and leave it out.',
    troubleshooting:
      'Cloudy on adding calcium — added too fast, or into too small a volume. Add it last, slowly, into at least 80 % of the final volume.\n\npH drifts up overnight — carbon dioxide loss or a poor seal. Make it fresh and check the pH immediately before use.\n\nMucin sits in lumps — added too fast. Sprinkle onto a stirred surface, leave 2 h, refrigerate overnight. Never heat it; mucin denatures.\n\nThe gel forms well in one batch of fluid and poorly in the next — the calcium chloride has absorbed moisture, so you are weighing water. Dry the reagent or use a fresh bottle, then run the gelation test on both batches side by side to show the difference. That comparison is worth keeping as a figure.\n\nCloudy after a day in the refrigerator — microbial growth, or calcium carbonate from absorbed carbon dioxide. Make it fresh.',
    otherRefs:
      'Zhao, S., Zhao, Y. et al. (2025), Evaluation of drug permeability across ex vivo nasal mucosa\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on mucociliary clearance — for how much fluid is really there and how fast it moves',
    notes:
      'Make a large batch of the simple fluid and use it for everything routine, so results are comparable across months of work.\n\nState the exact composition in the thesis methods. "Simulated nasal fluid" with no composition given is not a method.',
  },
  {
    id: 'ddm',
    name: 'Dodecyl maltoside: handling, concentration and the micelle check',
    stage: 'Formulation',
    summary: 'The enhancer that makes a hydrophilic drug cross the mucosa. Get the concentration right and justify it.',
    basedOn:
      'Krieter, P. et al. (2019), Enhanced intranasal absorption of naltrexone by dodecyl maltopyranoside — the enhancer concentration and the size of effect to expect\nLipton, R.B. et al. (2019), DFN-02, sumatriptan 10 mg nasal spray with permeation enhancer, for the acute treatment of migraine — the marketed sumatriptan-plus-DDM product your formulation is modelled on\nMunjal, S. et al. (2017), Long-term safety and tolerability of DFN-02 — the evidence that repeated DDM exposure in the nose is tolerated\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers: in vitro and in vivo characterization — the mechanism and the concentration dependence',
    duration: 'Half a day, plus the surface tension measurements',
    objective:
      'To fix and justify the concentration of dodecyl maltoside in the formulation, to confirm it is above its critical micelle concentration in the actual vehicle, and to establish that it is compatible with low-acyl gellan.',
    scope:
      'The enhancer alone, the enhancer in the vehicle, and the enhancer with gellan.\n\nWhy this deserves its own procedure: DDM is the component that makes the formulation work. Sumatriptan is hydrophilic with a log P below about 1, and its nasal bioavailability without an enhancer is modest. DDM is the enhancer in the marketed DFN-02 product, where 10 mg of sumatriptan is delivered in 100 µL with DDM. It is non-ionic, so unlike a cationic preservative it does not precipitate the anionic gellan — that compatibility is one of the main reasons this excipient set works together, and it is worth proving rather than assuming.',
    materials:
      'n-Dodecyl-β-D-maltopyranoside (DDM), record supplier, purity and batch\nLow-acyl gellan gum\nSumatriptan succinate\nMannitol\nWater, 18.2 MΩ\nSimulated nasal fluid',
    equipment:
      'Tensiometer (Du Noüy ring or Wilhelmy plate), or a drop-shape analyser; a stalagmometer will do at a push\nAnalytical balance 0.1 mg\nConductivity meter, as an alternative route to the micelle concentration\nUV spectrophotometer\nMagnetic stirrer, volumetric glassware\nDynamic light scattering instrument, if available, for micelle size',
    critical:
      'DDM is hygroscopic and waxy. Keep it dry and closed; weigh it quickly. A damp sample weighs water.\nConcentration above the critical micelle concentration, but no higher than it needs to be. The enhancing effect and the irritation both rise with concentration, so the concentration is a safety decision as much as an efficacy one.\nClean glassware for surface tension work. A trace of detergent from washing-up ruins every reading. Rinse with chromic-free cleaner, then copiously with distilled water, and never with soap.\nTemperature. Surface tension and the micelle concentration both move with it; hold 25 °C and state it.\nMeasure in the real vehicle. The micelle concentration in water is not the micelle concentration in a salty, polymer-containing vehicle.',
    steps: DDM_STEPS,
    acceptance:
      'A clear break in the surface tension plot giving a critical micelle concentration, with the formulation level comfortably above it.\nNo haze, stringiness or precipitate when DDM is added to gellan, at time zero or after 24 h.\nGel strength and gelation behaviour with DDM present still meeting the formulation targets.\nNo assay interference at the chosen concentration.\nThe chosen concentration justified in writing against the published levels for nasal DDM products.',
    calculations:
      'Critical micelle concentration: the intersection of the two straight lines on a plot of surface tension against log concentration. Fit each limb by least squares and solve for the intersection rather than reading it off by eye — Analysis → Statistics bench → Correlation will give you both fits.\n\nPercentage w/v = mass (g) / volume (mL) × 100. DDM has a relative molecular mass of about 511, so 0.2 % w/v is roughly 3.9 mmol/L.\n\nSurface excess and area per molecule, if you want them, from the Gibbs adsorption equation using the slope of the pre-micellar limb. Optional, but it makes the surface tension work into a proper physical chemistry section rather than a single number.',
    safety:
      'DDM is a surfactant: avoid skin and eye contact, and do not raise the dust when weighing.\nSurfactant solutions foam; spills are slippery and spread. Wipe immediately.\nThe tensiometer ring or plate is platinum and delicate — flame it as the instrument requires and do not bend it.\nDispose of surfactant solutions as chemical waste; they are not harmless down the sink in quantity.',
    troubleshooting:
      'Surface tension readings scatter and there is no clear break — almost always contaminated glassware. Wash without detergent, rinse many times with distilled water, and repeat. This is the single commonest failure in this measurement.\n\nSurface tension of pure water does not read about 72 mN/m at 25 °C — the instrument is out of calibration or the ring is dirty. Fix that before measuring anything else.\n\nReadings drift downwards with time — the surface is still ageing, or something is leaching from the vessel. Allow the ageing time the instrument specifies and use glass, not plastic.\n\nThe micelle concentration in the vehicle comes out far below the water value — expected; salt screens the head groups. Report both and explain.\n\nGellan plus DDM goes slightly hazy — check whether the gellan alone is hazy at that concentration first. If it is only hazy together, lower the DDM and look again; if it persists, you have a real interaction and should report it.\n\nThe formulation foams badly while being made — stir slowly and avoid splashing, and let it stand to clear. Foam carries drug to the surface, so a foamy batch may be inhomogeneous: check the content at top and bottom before using it.\n\nGel strength falls when DDM goes in — raise the gellan concentration and re-test, and report the compensation. This is a genuine formulation finding, not a failure.\n\nDDM has gone sticky in the jar — moisture. Dry it in a desiccator and weigh quickly; if it has deliquesced, use a fresh container.',
    otherRefs:
      'Keller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges — enhancers and what they cost in tolerability\nTratnjek, L. et al. (2021), In vitro ciliotoxicity and cytotoxicity testing of repeated chronic exposure — the safety work that must accompany an enhancer\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics — on enhancer-containing nasal products',
    notes:
      'The concentration you fix here should be a factor in the design of experiments, not a constant, unless you have a reason to fix it. Gellan concentration, DDM concentration and pH are a natural three-factor design, with gel strength, viscosity, permeation flux and ciliary beat frequency as the responses — efficacy and safety together, which is a stronger design than efficacy alone.\n\nThe tolerability evidence from Munjal et al. (2017) is the reason an enhancer is acceptable here at all. Cite it when you justify including one; an enhancer with no safety argument is the weakest part of many formulation theses.',
  },
  {
    id: 'gel-screening',
    name: 'Gelation screening: which gellan concentration sets on nasal fluid, and how fast',
    stage: 'Formulation',
    summary: 'A grid of concentrations against realistic amounts of nasal fluid, graded, timed and photographed.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the sol-to-gel screening approach\nDiryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics — the timing of the transition and what counts as fast\nZhao, S., Le, T.S. et al. (2025), Development of a physiologically relevant simulated nasal fluid for in vitro dissolution studies — the triggering fluid and its calcium content\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — the balance between spraying and setting\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — holding the pH constant across the grid',
    duration: 'One long day for the grid, plus a second day if you add the calcium ladder',
    objective:
      'To find, for each gellan concentration, whether the solution gels when it meets simulated nasal fluid, at what ratio of formulation to fluid, how quickly, how firm the gel is, and the lowest cation concentration that will trigger it — so that the formulation can be designed to stay liquid in the bottle and set where it lands.',
    scope:
      'Gellan solutions from the concentration ladder, with no drug and no enhancer, tested against freshly made simulated nasal fluid and against a calcium chloride ladder, at 34 °C.\n\nThe whole point is the pair of opposite requirements: it must not gel in the container, and it must gel on the mucosa. A screening grid answers both at once, which a single 1:1 gelation test does not. Much of the published work mixes formulation and fluid 1:1; the nose cannot supply that much liquid, so the useful column of the grid is the one with far less fluid.',
    materials:
      'Gellan solutions across the concentration ladder, made and stood overnight as in the polymer procedure\nSimulated nasal fluid, made that morning: 7.45 g/L sodium chloride, 1.29 g/L potassium chloride, 0.32 g/L calcium chloride dihydrate, pH 6.4 (Zhao, Le et al. 2025)\nCalcium chloride dihydrate, for a separate ladder of 0.5 to 10 mM\nDistilled water\nDye for photography, only if it does not interfere — note it if you use one',
    equipment:
      'Water bath or incubator at 34 ± 1 °C, with a thermometer in it\nGlass test tubes with caps, in a rack that fits the bath\nStopwatch, and a second one if you are timing more than one tube\nPositive-displacement pipettes for the viscous solutions\npH meter, calibrated that day\nRheometer with a temperature-controlled plate, if you have access to one\nCamera on a stand, with a fixed background and fixed lighting',
    critical:
      'The ratio of formulation to fluid. This is the variable most often got wrong. Test a realistic one, not only the convenient 1:1.\nTemperature. 34 °C is nasal mucosal temperature, not 37 °C. Equilibrate the tubes before mixing, not after.\nFresh simulated nasal fluid. Calcium comes out of solution on standing; fluid made last week has less calcium than the label says and will under-trigger the gel.\nMixing. One gentle inversion. Vigorous mixing breaks the forming network and the timing becomes meaningless.\nWhen the stopwatch starts. At the moment the fluid touches the solution, not when mixing stops. Say in the record which you did.\nThe same grader for the whole grid. Visual grading is subjective; one person grading everything is more consistent than three people with a written scale.',
    steps: SCREENING_STEPS,
    acceptance:
      'Simulated nasal fluid made that morning, clear, at pH 6.4 ± 0.1.\nEvery cell of the grid run in triplicate, with the relative SD of the gelation time under 20 %.\nAt least one gellan concentration that gels within 30 s at a realistic formulation-to-fluid ratio.\nNo concentration taken forward that thickened on its own at 25 or 40 °C over 7 days.\nA critical cation concentration below the calcium of nasal fluid, with a margin.\nEvery tube photographed inverted, with its label in shot.\nA plotted grid and a stated choice of concentration with the reasoning recorded.',
    calculations:
      'Gelation time: mean and SD of the three tubes per cell, worked out for you in the Gelation time section.\n\nCritical cation concentration: the lowest calcium concentration at which the tube holds when inverted. Report in mM. If you want it as a percentage, 1 mM calcium chloride dihydrate is 0.0147 % w/v.\n\nRatio: write it as parts, e.g. 1:0.2, and give the actual volumes beside it, e.g. 1.0 mL of formulation and 0.2 mL of fluid. "A few drops" is not a ratio.\n\nIf you run the rheometer, the gelation point is the crossover of G′ and G″, which is a less arguable figure than tube inversion and worth quoting beside it.\n\nUse DoE → Screening designs if you want to vary more than two things at once; a full grid becomes unaffordable quickly.',
    safety:
      'Calcium chloride is an irritant and warms as it dissolves. Add it to water, not water to it.\nA water bath at 34 °C is not hot, but the glass tubes are slippery. Use a rack and carry the rack.\nGellan gels block drains. Collect set gels in a waste container rather than washing them down the sink.\nIf you add a dye for photography, record it and check it does not change the gelation before you rely on those tubes.',
    troubleshooting:
      'Nothing gels, at any concentration — the nasal fluid has lost its calcium, or the gellan was never properly hydrated. Make fresh fluid, and check a solution from the ladder against a straight calcium chloride solution to tell the two causes apart.\n\nEverything gels instantly, even the lowest concentration — your fluid is stronger than you think, or the glassware carries calcium residue. Check the fluid against a fresh preparation and rinse the glassware with distilled water.\n\nThe triplicates disagree wildly — mixing is inconsistent. One gentle inversion, the same way, every time, and start the stopwatch at the same moment.\n\nIt gels at 1:1 but not at 1:0.2 — the concentration is too low. That is the result; go up the ladder rather than redefining the ratio.\n\nThe gel is firm but cracks — too much polymer or too much calcium. Drop the concentration a step and note the brittleness, because a cracked gel will not stay on the mucosa.\n\nThe tubes gel at the top but not the bottom — the fluid was added too fast and never reached the lower part. Add it down the side of the tube and invert once.\n\nThe solution thickened in the bottle overnight — a cation is getting in somewhere. Check the water, the glassware and whether anyone has stored calcium salts in the same cupboard.',
    otherRefs:
      'Qian, L., Cook, M.T. and Dreiss, C.A. (2025), Rheological characterisation of in situ gelling systems\nBakhrushina, E.O. et al. (2024), In situ gels as nasal drug delivery systems\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum',
    notes:
      'This is the procedure that decides the formulation. Do it carefully once and the design of experiments has sensible levels; do it carelessly and you will run the whole design in the wrong range.\n\nThe figure to aim for: gelation time against gellan concentration, one line per formulation-to-fluid ratio, with the "gelled in the bottle" and "did not gel" cells marked. It is the clearest single picture of the formulation window in the whole thesis.\n\nA note on the ratio: if you quote a 1:1 gelation result, say so plainly and explain why you also tested a lower one. An examiner who knows nasal delivery will ask.',
  },
  {
    id: 'incorporation',
    name: 'Incorporation feasibility: drug, enhancer and mannitol into the gellan solution',
    stage: 'Formulation',
    summary: 'One component at a time, then all together, then again the next morning. What dissolves, what clouds, what falls out.',
    basedOn:
      'Lipton, R.B. et al. (2019), Efficacy and safety of DFN-02, an intranasal sumatriptan spray with a permeation enhancer — the enhancer and the level it is used at in a marketed product\nKrieter, P. et al. (2019), Pharmacokinetics of DFN-02, an intranasal sumatriptan with dodecyl maltoside — the composition the enhancer sits in\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — why the pH at which things are added matters\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — what the polymer tolerates\nBassi da Silva, J. et al. (2018), A critical review about methodologies for the analysis of mucoadhesive properties — for the comparisons made after incorporation',
    duration: 'Two days of bench work, then checks at 24 h, 7 days and 14 days',
    objective:
      'To establish whether sumatriptan succinate, dodecyl maltoside and mannitol can be put into a low-acyl gellan solution at the intended concentrations without clouding it, precipitating anything, gelling it in the vessel or destroying its ability to set on nasal fluid — and to find the order of addition that works.',
    scope:
      'The gellan concentration chosen from the screening grid, with each component added alone and then all three together, at the concentrations intended for the formulation. Observations at the bench, at 24 h, and at 7 and 14 days, at 4, 25 and 40 °C.\n\nThis sits between the screening work and the first real batch. It is cheap, it is fast, and it catches the problems that would otherwise appear in the middle of a design of experiments, where they cost a whole block of batches. Anything that goes wrong here is a formulation finding, not a failure: record it and say what you changed.',
    materials:
      'Gellan solution at the chosen concentration, made and stood overnight, no additives\nSumatriptan succinate, characterised, loss on drying known\nDodecyl maltoside\nMannitol\nDistilled water\nDilute hydrochloric acid and sodium hydroxide for pH adjustment\nSimulated nasal fluid, fresh, for the gelation check afterwards\n\nDeliberately not used: sodium chloride for tonicity (it adds cations), citrate or phosphate buffers (one sequesters the trigger, the other can precipitate with it), any cationic preservative.',
    equipment:
      'Magnetic stirrer with a small flea, and the patience to run it slowly\nAnalytical balance 0.1 mg\npH meter, calibrated that day\nStability cabinets or a fridge and an oven at 4, 25 and 40 °C\nGlass vials, type I, with inert closures\nViscometer\nCamera with a fixed background\nUV spectrophotometer or HPLC for the recovery check',
    critical:
      'Order of addition. Fix it, write it down, and keep to it. Adding the enhancer before or after the drug can give different results, and if you change the order halfway through you will not know which change caused what.\nTemperature when things go in. Below about 45 °C. There is no reason to cook the drug, and the enhancer foams less when cool.\nStirring speed once the enhancer is in. Slow. A surfactant solution foams, and foam carries drug to the surface.\nLooking again the next morning. Most incompatibilities in this system appear on standing, not at the bench.\nOne component at a time first. If you add all three at once and it clouds, you have learnt nothing about which one did it.\nThe gelation check afterwards. A solution that no longer sets is a failure even if it looks perfect.',
    steps: INCORP_STEPS,
    acceptance:
      'Each component added alone leaves the solution as clear as it was.\nThe complete formulation is clear and uniform, with no foam layer and no sediment.\nNo change after 14 days at 4, 25 and 40 °C, or any change recorded, photographed and explained.\nThe complete formulation still gels on simulated nasal fluid at the screening ratio, at a comparable speed to the plain polymer.\nDrug recovery between 98 and 102 % of the amount weighed in, relative SD under 2 %.\npH within 0.2 units of the target.\nThe order of addition fixed in writing and followed throughout.',
    calculations:
      'Recovery (%) = measured concentration ÷ concentration weighed in × 100. Correct the weighed mass for loss on drying first.\n\nState clearly whether every figure is as sumatriptan base or as the succinate salt, and keep to it. The conversion is the ratio of the molar masses; do it once, write it in the notes and refer back to it.\n\nOsmolality is measured, not calculated, but as a check: each mmol/L of a non-dissociating solute such as mannitol contributes about 1 mOsm/kg. Nasal → Tonicity in the calculators works out the mannitol needed.\n\nViscosity: mean and SD of three readings, worked out for you in the Viscosity section. Quote the spindle and the speed with every figure.',
    safety:
      'Dodecyl maltoside is a surfactant: avoid raising dust, and wash spills off the skin with water.\nSumatriptan succinate is a potent drug substance. Weigh it in a draught-free enclosure, wear gloves, and clean the balance afterwards.\nSolutions containing drug go into the labelled pharmaceutical waste container, not the sink.\nLabel every vial fully, including the three temperature arms. An unlabelled vial of clear liquid is worthless and has to be discarded.',
    troubleshooting:
      'It clouds when the drug goes in — the drug is over its solubility at this pH. Check the pH–solubility profile, and consider adjusting the vehicle pH within the nasal range before changing the loading.\n\nIt clouds only when all three are present — a genuine interaction. Repeat with pairs to find which two, and report it. This is a result worth a figure.\n\nIt gels in the beaker during the additions — a cation has come in with one of the components, or the mannitol was added too fast as a concentrated slug. Add everything slowly and dilute, and check the components for calcium.\n\nFoam that will not go down — the stirring is too fast with the enhancer present. Slow it right down, and let the solution stand covered until the foam breaks before making to volume.\n\nRecovery is low, around 90 % — drug in the foam, adsorbed on the vessel, or lost in a transfer. Rinse everything and add the rinsings, and assay a sample taken from mid-depth rather than the surface.\n\nIt no longer gels on nasal fluid — something is sequestering the calcium, or the polymer has been diluted more than you think. Check the final volume, then test the plain polymer from the same lot side by side.\n\nCrystals in the fridge only — record it and either state refrigerated storage is unsuitable or lower the loading. Do not resuspend them and carry on.\n\nThe pH will not hold at the target — gellan solutions are poorly buffered on purpose. Adjust slowly, let it equilibrate for ten minutes, and accept a small drift rather than adding a buffer that would add ions.',
    otherRefs:
      'Munjal, S. et al. (2017), Safety and tolerability of DFN-02, an intranasal sumatriptan with permeation enhancer\nLi, Y. et al. (2016), Intranasal drug delivery with permeation enhancers\nMikhel, I.B. et al. (2024), Development of nasal in situ gel formulations',
    notes:
      'Two days here can save a month. Every incompatibility this procedure finds would otherwise have appeared halfway through the design of experiments, where you would have had to throw a block of batches away.\n\nThe table to aim for: component added down the side, observation at the bench, at 24 h and at 14 days across the top, with photographs beside it. Examiners read that table closely, because it shows you tested the formulation rather than assuming it.\n\nIf nothing goes wrong at all, say so plainly and move on. A clean compatibility table is a result.',
  },
  {
    id: 'drug-loading',
    name: 'Deciding the drug loading',
    stage: 'Formulation',
    summary: 'Work back from the dose and the volume the nose will take, then prove the solution can carry it.',
    basedOn:
      'USP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the concentrations and the delivered-dose expectations of a marketed nasal spray\nMunjal, S. et al. (2017), Safety and tolerability of DFN-02, an intranasal sumatriptan with permeation enhancer — the dose that has been given intranasally with an enhancer\nLipton, R.B. et al. (2019), Efficacy and safety of DFN-02 — the clinical dose the formulation has to deliver\nMardikasari, S.A. et al. (2024), Nasal in situ gel formulations for systemic delivery — loading and volume in comparable systems\nICH Q8(R2) (2009), Pharmaceutical development — the drug loading is a formulation variable that needs a justification, not a guess',
    duration: 'Half a day of arithmetic and solubility checks, then two days of loading trials',
    objective:
      'To decide, and to justify in writing, how much sumatriptan the formulation will carry per millilitre: worked back from the dose to be delivered, the volume a nostril will accept and the number of actuations, then checked against the drug’s solubility at the formulation pH, against what the polymer tolerates, and against the osmolality the nose will put up with.',
    scope:
      'The loading decision for the intranasal in situ gel, taken before the design of experiments and recorded as a fixed formulation attribute with its justification. Covers the arithmetic, the solubility check, a ladder of trial loadings, the assay recovery at each, and the effect of loading on gelation and osmolality.\n\nThe loading is not a free variable to be optimised later. It follows from the dose, and the dose follows from the clinical literature. What this procedure establishes is whether the formulation can carry that loading at all, and with how much margin.',
    materials:
      'Sumatriptan succinate, characterised, loss on drying known\nGellan solution at the chosen concentration\nDodecyl maltoside and mannitol at the intended levels\nDistilled water\nSimulated nasal fluid, fresh\nThe pH–solubility data from the preformulation work\nThe validated assay and its calibration curve',
    equipment:
      'Analytical balance 0.1 mg\nOsmometer, freezing-point depression\npH meter, calibrated\nUV spectrophotometer or HPLC\nThe spray device, with the metered volume stated by the manufacturer\nWater bath at 34 °C, test tubes, stopwatch\nVolumetric glassware, class A',
    critical:
      'Salt or base. Decide at the start whether every figure is as sumatriptan base or as the succinate salt, write it in the notes, and never mix the two. This is the most common arithmetic error in the whole project.\nThe volume the nose will take. 100–140 µL per nostril is the usual working figure; more than that runs out of the nose or down the throat. Use the device’s metered volume, not a round number.\nSolubility at the formulation pH, not in water. The drug is ionisable and the vehicle is held between about pH 5.5 and 6.5.\nA margin below saturation. A solution at 90 % of saturation will crystallise in a cold car. Aim well below it.\nOsmolality. Every milligram of drug contributes, so the mannitol has to be recalculated for each trial loading.\nThe gelation check at the top of the ladder. High loading can interfere with the trigger, and a formulation that no longer sets is no use however much drug it carries.',
    steps: LOADING_STEPS,
    acceptance:
      'The required concentration calculated from dose, volume and actuations, with the salt-or-base basis stated.\nThe loading no more than about half the saturation solubility at the formulation pH and the lowest storage temperature.\nAssay recovery between 98 and 102 % at the chosen loading, relative SD under 2 %.\nGelation time at the chosen loading within about 20 % of the drug-free vehicle.\nOsmolality 280–320 mOsm/kg, reached with mannitol alone.\nNo crystallisation at 4, 25 or 40 °C over 14 days.\nDelivered dose per actuation within 10 % of the calculated figure.\nA dated written justification of the loading, before the design of experiments.',
    calculations:
      'Concentration needed (mg/mL) = dose (mg) ÷ [volume per actuation (mL) × actuations]. For a 10 mg dose in two 100 µL actuations: 10 ÷ 0.2 = 50 mg/mL.\n\nSalt to base: mass of salt = mass of base × (molar mass of the salt ÷ molar mass of the base). Do this once, write both numbers down, and quote which one every figure refers to.\n\nSolubility margin (%) = required loading ÷ solubility at the formulation pH × 100.\n\nRecovery (%) = measured ÷ weighed in × 100, after correcting the weighed mass for loss on drying.\n\nDelivered dose = concentration × the mass of one actuation ÷ the density. Weigh the actuations; do not assume the metered volume.\n\nMannitol for tonicity: Nasal → Tonicity in the calculators, recalculated for each loading because the drug itself contributes.',
    safety:
      'Sumatriptan succinate is a potent drug substance: weigh it in a draught-free enclosure, wear gloves, clean the balance and the bench afterwards.\nNever test a spray device by firing it into the air near a face, your own included. Fire into a collection vessel or a sealed bag.\nAll drug-containing solutions and rinsings go into the labelled pharmaceutical waste.\nThe trial loadings above the intended one are not for anything but the bench. Label them clearly so they cannot be mistaken for the formulation.',
    troubleshooting:
      'The required concentration comes out impossibly high — the dose, the volume or the number of actuations is wrong. Check the metered volume of the actual device, and whether the dose is per nostril or in total.\n\nRecovery falls as the loading rises — you have passed the limit of the system. Drop to the loading where recovery is still full and report the ladder; it is good evidence.\n\nIt is clear at the bench but crystallises in the fridge — too close to saturation. Lower the loading, or reconsider the vehicle pH within the nasal range to raise the solubility.\n\nThe osmolality will not come down to range — the drug itself is contributing most of it. The loading is too high for an isotonic product; say so rather than accepting a hypertonic formulation that stings.\n\nThe gelation slows at high loading — the counter-ion is competing for the polymer. Test the free base if you can obtain it, and in any case cap the loading below the point where gelation changes.\n\nThe device delivers less than the metered volume — normal for a viscous solution. Weigh the actuations, correct the loading, and record the correction; do not quote the nominal volume.\n\nThe figures mix salt and base halfway through — start again with one basis, restate every number, and put the conversion in the notes where anyone can find it.',
    otherRefs:
      'Galgatte, U.C., Kumbhar, A.B. and Chaudhari, P.D. (2014), Development of in situ gel for nasal delivery\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products',
    notes:
      'Do the arithmetic before the laboratory work, and have someone else check it. A tenfold error here is invisible until the in vivo study.\n\nThe table to aim for: trial loading down the side; recovery, osmolality, gelation time and the 14-day appearance across the top. One table that justifies the loading completely.\n\nState the loading as a fixed formulation attribute in the quality-by-design section, with this justification attached and dated. It is not one of the factors in the design of experiments, and an examiner will want to see that you knew the difference.',
  },
  {
    id: 'gellan-gel',
    name: 'Preparation of the sumatriptan / gellan / DDM in situ gel',
    stage: 'Formulation',
    summary: 'The formulation itself: a sprayable liquid that gels on the calcium in nasal fluid.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the preparation route and the sprayability argument\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion — why low-acyl gellan specifically\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum — the hot hydration step and why the grade matters\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH window\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — the physical explanation for the cooling and standing steps\nLipton, R.B. et al. (2019) and Krieter, P. et al. (2019) — the DDM level and when it is added',
    duration: 'Half a day per batch, plus overnight standing',
    objective:
      'To prepare a drug-loaded, ion-activated in situ gelling solution of sumatriptan succinate in low-acyl gellan gum with dodecyl maltoside as permeation enhancer and mannitol for tonicity, which stays a sprayable liquid in the container and gels on contact with nasal fluid.',
    scope:
      'Batch size 50–100 mL. Low-acyl gellan typically 0.2–0.6 % w/v for a sprayable nasal system; DDM at the concentration fixed in its own procedure; mannitol to bring the solution to 280–320 mOsm/kg; sumatriptan succinate at the concentration that delivers the target dose in 100–140 µL.\n\nWhy this works, in one paragraph for the thesis: low-acyl gellan is an anionic polysaccharide whose double helices are crosslinked by divalent cations. The calcium in nasal fluid, about 2 mmol/L, is enough to trigger it. Below the critical cation concentration the solution sprays; above it, it gels. Mannitol raises the osmolality without adding the cations that would gel it in the bottle, which is exactly why sodium chloride is not used. DDM, being non-ionic, enhances permeation without precipitating the polymer. There is no preservative: a cationic one would complex the gellan and is ciliotoxic, so the product is made preservative-free and filled into a single-dose or preservative-free multi-dose device.',
    materials:
      'Sumatriptan succinate, characterised, with its loss on drying known\nLow-acyl (deacetylated) gellan gum — record supplier, grade and batch\nDodecyl maltoside\nMannitol\nWater, freshly distilled — never tap water\nDilute hydrochloric acid and sodium hydroxide\nSimulated nasal fluid, for the gelation check\n\nDeliberately NOT used: sodium chloride (adds cations), any calcium or magnesium salt, benzalkonium chloride or any cationic preservative, citrate (sequesters the calcium that triggers the gel).',
    equipment:
      'Hot plate stirrer with a thermometer or thermocouple in the liquid, not the hot plate display\nWater bath at 90 °C as a gentler alternative\nBeakers 100–250 mL with watch glasses to limit evaporation\nAnalytical balance 0.1 mg\npH meter, calibrated\nType I glass vials with inert closures\nViscometer, for the in-process check',
    critical:
      'Dissolution temperature. Low-acyl gellan needs about 90 °C to hydrate fully (Kirchmajer et al. 2014). Under-heated gellan leaves undissolved fibres that never gel properly and block a spray actuator.\nNo divalent cations during preparation. Distilled water only, mannitol not sodium chloride for tonicity, no calcium-containing buffer. Any divalent cation causes gelation in the bottle.\nWhen the drug and the DDM go in: after cooling below about 45 °C. Sumatriptan is reasonably stable but there is no reason to cook it, and DDM foams and degrades less if added cool.\nStirring once DDM is in. Slow. A surfactant solution foams, and foam carries drug.\nStanding overnight. Gellan solutions keep ordering for hours after preparation (Tavagnacco et al. 2023). Measure nothing on a fresh batch.\nEvaporation. A covered beaker, and make up to volume at the end.',
    steps: GEL_STEPS,
    acceptance:
      'Clear to slightly opalescent, free from fibres, lumps and visible particles.\nFlows freely from a 1 mL pipette at 25 °C; low-shear viscosity low enough to spray through the chosen device.\npH within 0.2 units of target, in the range 5.5–6.5.\nOsmolality 280–320 mOsm/kg.\nForms a coherent gel within about 30 s of contact with simulated nasal fluid at 34 °C, holding its shape when the vial is tilted.\nDrug content 95–105 % of label claim.\nNo gelation in the container after 24 h at 25 °C, or after a week.',
    calculations:
      'Percentage w/v = mass of component (g) / final volume (mL) × 100.\n\nSumatriptan: decide once whether the label claim is as base or as succinate. 1 mg of base ≈ 1.40 mg of the succinate salt. Write it at the top of the batch record.\n\nDose per actuation (mg) = concentration (mg/mL) × delivered volume (mL). Use the measured shot weight from the spray procedure, not the nominal volume — a viscous formulation usually delivers less than nominal.\n\nMannitol for tonicity: Calculators → Tonicity. Aim for 280–320 mOsm/kg. Mannitol contributes to osmolality but not to cation-triggered gelation, which is the whole reason it is there.\n\nBatch scaling: Formulation batches in the app; enter the formula once as % w/v and it works out the masses for any batch size.',
    safety:
      'A beaker of water at 90 °C on a magnetic stirrer is the most likely thing here to hurt you. Use tongs, keep the handle from the bench edge, never carry an uncovered hot beaker across the laboratory.\nGellan dust is a fine powder — weigh in the hood.\nDDM is a surfactant — avoid skin and eye contact, do not raise dust, wipe spills at once because they are slippery.\nSumatriptan is pharmacologically active — handle the powder in a hood.\nDrug-containing waste to pharmaceutical waste.',
    troubleshooting:
      'Fish-eyes that will not dissolve — gellan added too fast or onto still water. Always sprinkle onto a vigorous vortex. If you have them the batch is lost; do not strain and continue.\n\nThe solution gels in the beaker while cooling — a divalent cation has got in. Suspects in order: tap water instead of distilled, sodium chloride used for tonicity, a calcium-containing buffer, a beaker dirty from a previous calcium experiment. Distilled water and mannitol, and rinse glassware with distilled water last.\n\nA thick gel in the vial next morning — gellan too high for your water quality, or the room cooled. Lower the gellan in 0.05 % steps and retest. This is exactly the trade-off the design of experiments balances: sprayability against gel strength.\n\nIt will not gel with simulated nasal fluid — three possibilities. Gellan too low: raise it. A sequestrant in the formula, usually citrate: remove it. The fluid is wrong: check the calcium chloride is the dihydrate and has not absorbed moisture, and test against a known-good formulation batch.\n\nHaze or stringiness when the DDM goes in — unexpected, because DDM is non-ionic. Check you have DDM and not a cationic surfactant, and check the gellan batch. Record whatever you find; it belongs in the thesis.\n\nThe batch is full of foam — stirred too hard after the DDM went in. Stir slowly and let it stand; foam that will not clear means the batch may be inhomogeneous, so check content at the top and bottom before use.\n\nThe drug precipitates on standing overnight — near its solubility limit at that pH. Lower the pH within what the nose tolerates, or lower the concentration and raise the dose volume.\n\nViscosity differs between batches made the same way — hydration temperature not actually reaching 90 °C, a different gellan batch, or not standing overnight. Fix all three before blaming the formula.\n\nOsmolality too low even with mannitol — you need more mannitol than you think, because it is a non-electrolyte and contributes one particle per molecule where a salt contributes two or three. Use the tonicity calculator rather than guessing.\n\nThe formulation is clear but will not spray — too viscous for the pump. See the spray procedure; this is a device problem as much as a formulation one.',
    otherRefs:
      'Garg, A. and Lavania, K. (2024), Gellan gum based drug delivery for the intranasal route\nSipos, B. et al. (2025), Gellan gum-based in situ hydrogels for nasal delivery\nFiorica, C. et al. (2021), Physicochemical and rheological characterization of low molecular weight gellan gums\nHe, J. et al. (2026), Stimuli-responsive nasal in situ gel drug delivery systems\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery\nBakhrushina, E.O. et al. (2024), Intranasal ion-triggered in situ delivery system developed using Quality by Design',
    notes:
      'Make a placebo batch at the same time as every drug batch, from the same gellan solution. You need it for assay specificity, the rheology baseline and the ciliotoxicity control, and making it later from a different gellan batch introduces a difference you cannot explain.\n\nKeep 5 mL of every batch refrigerated until the study that used it is written up. When a result looks odd three months later, having the actual batch to re-test is worth a great deal.\n\nThis is the formulation the design of experiments should optimise. Gellan concentration, DDM concentration and pH are the three natural factors; gel strength, low-shear and high-shear viscosity, mucoadhesive force, release and permeation flux are the responses. Use Experimental design → Box-Behnken to generate the run table, and make all the design batches in one block if you can.',
  },
];

export const EVALUATION: ProcedureTemplate[] = [
  {
    id: 'invivo',
    name: 'In vivo study in rats: pharmacokinetics and nose-to-brain delivery',
    stage: 'Evaluation',
    summary:
      'Plasma and brain after intranasal and intravenous dosing. This is where DTE and DTP come from.',
    basedOn:
      'Galgatte, U.C. et al. (2014), Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation — the rat intranasal design this procedure follows\nMikhel, I.B. et al. (2024), Development and in vivo evaluation of an intranasal in situ gel — dosing, sampling and the comparison arms\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems — tissue deposition alongside pharmacokinetics\nLi, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the expected size of the enhancer effect in vivo\nKrieter, P. et al. (2019), Enhanced intranasal absorption with dodecyl maltopyranoside — the DDM in vivo comparison, intranasal against intravenous\nWang, C. et al. (2022) and Zhu, Y. et al. (2024) — nose-to-brain pathways and how DTE and DTP are interpreted',
    duration: 'Several weeks: ethics first, then a dosing day per group',
    objective:
      'To measure the plasma and brain concentration-time profiles of sumatriptan after intranasal administration of the in situ gel, compared with an intranasal solution and an intravenous dose, and from them to calculate absolute bioavailability, drug targeting efficiency and direct transport percentage.',
    scope:
      'Male Wistar or Sprague-Dawley rats. Four groups at minimum: intravenous solution, intranasal plain solution, intranasal gel without DDM, intranasal gel with DDM. Serial plasma sampling, and satellite animals for brain at each time point.\n\nDo not start any of this without approval from your institutional animal ethics committee. Nothing in this procedure is a substitute for that approval or for the protocol it is granted against; where the committee\u2019s conditions differ from what is written here, the committee wins.\n\nBe realistic about scale. A full plasma-plus-brain profile across four groups is a large animal study. Discuss with your supervisor whether a reduced design — intravenous, intranasal solution and the final gel only — answers the thesis question with fewer animals. Reducing animal numbers is a scientific virtue, not a compromise.',
    materials:
      'Sumatriptan succinate solution for intravenous dosing, filtered through 0.22 µm, isotonic, pH adjusted\nIntranasal plain solution at the same concentration as the gel\nFinal gel, and the gel without DDM\nAnaesthetic and analgesic as approved by the committee\nHeparinised tubes, or tubes with the approved anticoagulant\nSaline for perfusion, if brains are to be perfused\nInternal standard and extraction solvents for the bioanalytical method',
    equipment:
      'Approved animal facility, with trained and licensed personnel\nMicropipettes with fine gel-loading or polyethylene tips for nasal dosing\nRefrigerated centrifuge\nFreezer at −80 °C\nHPLC with fluorescence detection, or LC-MS/MS — plasma sumatriptan concentrations after a rat nasal dose are low and the method must be validated at those levels\nTissue homogeniser',
    critical:
      'Ethics approval in hand, by number, before a single animal is used. Record the approval number in the thesis.\nA validated bioanalytical method before the study starts, not after. Build and validate the plasma and brain assay first, on spiked blank matrix, down to the concentrations you expect. A study with no assay to read it is animals wasted.\nDose volume. The rat nostril holds very little; 10–20 µL per nostril is the usual maximum. More runs down the throat and is swallowed, which destroys the whole argument.\nAnaesthesia changes absorption and clearance. Keep the regimen identical in every group, and record it.\nThe intravenous arm is not optional: without it there is no bioavailability and no DTE.\nSampling times chosen to catch an early peak. Intranasal sumatriptan peaks fast; if your first sample is at 30 min you will miss Tmax entirely and the whole onset argument with it.',
    steps: INVIVO_STEPS,
    acceptance:
      'Ethics approval number recorded.\nBioanalytical method validated to ICH Q2(R2) before dosing, with the lower limit of quantification stated.\nEvery dosing preparation assayed on the day.\nExtrapolated AUC under 20 % of AUC0–∞.\nQuality controls within 15 % of nominal on every analytical run.\nAt least six animals per group, or a justified number from a power calculation.\nAny animal with visible dose loss excluded and reported.\nIntravenous arm complete, so that bioavailability and DTE can be calculated.',
    calculations:
      'Absolute bioavailability F (%) = (AUC intranasal / dose intranasal) / (AUC intravenous / dose intravenous) × 100.\n\nDrug targeting efficiency DTE (%) = [(AUC brain / AUC plasma) intranasal] / [(AUC brain / AUC plasma) intravenous] × 100.\n\nDirect transport percentage DTP (%) = [(AUC brain intranasal − Bx) / AUC brain intranasal] × 100, where Bx = (AUC brain intravenous / AUC plasma intravenous) × AUC plasma intranasal, which is the part of the brain exposure explained by the systemic route alone.\n\nEnhancement from DDM = AUC of the gel with DDM / AUC of the gel without DDM.\n\nIn silico → Pharmacokinetics computes the non-compartmental parameters, bioavailability, DTE and DTP from pasted concentration-time data.',
    safety:
      'Animal work only by trained, licensed personnel under the approved protocol. Humane endpoints defined in advance and honoured.\nAnaesthetic agents are controlled substances in most countries — logged, stored and used as the law requires.\nSharps and biological waste through the facility\u2019s routes.\nScavenge volatile anaesthetic.\nBiological samples: universal precautions, and −80 °C storage logged.',
    troubleshooting:
      'Plasma concentrations below the limit of quantification — the commonest failure of a rat nasal study. The dose per kilogram may look large but the absolute amount in 20 µL is small. Fix it before the study by validating a more sensitive method, not after.\n\nEnormous variability within a group — dose loss down the throat. Reduce the volume per nostril, dose more slowly, and watch each animal. Variability here is almost always administration, not biology.\n\nNo difference between the gel and the solution — possible and worth reporting. A gel\u2019s advantage is residence time, which may show as a longer mean residence time and a sustained tail rather than a higher Cmax. Look at the shape of the curve, not only the peak.\n\nTmax at the first sampling point — you missed the peak. Add samples at 2 and 5 min in a repeat, or say clearly that Tmax is at or before the first sample.\n\nBrain concentrations track plasma exactly — most likely residual blood in an unperfused brain. Perfuse, or treat the brain data as indicative only.\n\nDTE below 100 % — no evidence of direct transport by this measure. Report it as it is. A negative result honestly reported is a legitimate contribution; a DTE calculated from a weak design and presented as proof is not.\n\nAn animal dies or must be euthanised early — follow the protocol, report it, and do not substitute an animal without an amendment if the protocol does not allow it.\n\nThe committee will not approve the brain arm — then run the plasma study alone and present bioavailability and the enhancer effect, and discuss nose-to-brain delivery from the literature instead of claiming it from your data.\n\nAssay runs keep failing quality control — stop dosing animals. Fix the method on spiked matrix first. Samples at −80 °C will wait; animals used for an unreadable study will not come back.',
    otherRefs:
      'ICH Q2(R2) (2023), Validation of analytical procedures — the bioanalytical method standard\nWang, C. et al. (2022), Nose-to-brain delivery\nZhu, Y. et al. (2024), Nose-to-brain delivery: an alternative approach for central nervous system drug delivery\nLipton, R.B. et al. (2019) and Munjal, S. et al. (2017) — the human data for a DDM-containing intranasal sumatriptan product, as the clinical reference point for what you find in rats',
    notes:
      'Start the ethics application and the bioanalytical validation at the beginning of the project, not at the end. They are the two things that take longest and they can both be done while the formulation work continues.\n\nIf an animal study is not possible within the time or resources you have, say so plainly in the thesis and present the ex vivo permeation, the nasal cast deposition and the mucosal safety work as what they are: a strong bench package with the in vivo step identified as the next piece of work. That is an entirely respectable master\u2019s thesis.',
  },
  {
    id: 'permeation',
    name: 'Ex vivo permeation across excised nasal mucosa, with thickness correction',
    stage: 'Evaluation',
    summary: 'The closest you get to the nose on a bench, and the experiment that shows DDM working.',
    basedOn:
      'Lobo, S. et al. (2025), Improving ex vivo nasal mucosa experimental design for drug permeability assessments: correcting mucosal thickness interference — the thickness problem and how to handle it\nZhao, S., Zhao, Y. et al. (2025), Evaluation of drug permeability across ex vivo nasal mucosa: a simulation-based approach to minimize thickness-related variability\nBartos, C. et al. (2021), Comparison of modern in vitro permeability methods with the aim of investigating nasal dosage forms — how to choose between the available methods\nSong, J. et al. (2025), Recent advances in studying in vitro drug permeation across mucosal membranes\nKrieter, P. et al. (2019) and Li, Y. et al. (2016) — what size of enhancement a DDM-type enhancer should produce\nMardikasari, S.A. et al. (2024) — ex vivo permeation and retention for a nasal in situ gel',
    duration: 'A long day: tissue in the morning, sampling until evening',
    objective:
      'To measure the rate at which sumatriptan crosses excised nasal mucosa from the formulation, and to quantify the enhancement produced by dodecyl maltoside against a plain drug solution.',
    scope:
      'The lead formulations only — this is expensive in tissue and time. Six replicates each, against a plain sumatriptan solution and against the same formulation without DDM.\n\nThe honest framing: this measures permeation across a piece of dead tissue with no blood flow, no mucociliary clearance and no enzymatic turnover. It is the best available bench model and it is genuinely informative about the barrier, but it over-estimates what reaches the circulation. Say so.\n\nThe formulation-without-DDM arm is the one that matters most. It is the experiment that isolates the enhancer\u2019s contribution from the gel\u2019s, and without it you cannot claim the enhancer does anything.',
    materials:
      'Excised nasal mucosa, sheep or porcine, in cold Krebs-Ringer or phosphate-buffered saline on ice, used within 2–3 h\nKrebs-Ringer bicarbonate or phosphate buffer pH 7.4 as receptor\nSimulated nasal fluid for the donor side\nFormulation; formulation without DDM; plain sumatriptan solution\nSodium fluorescein, as the membrane-integrity marker',
    equipment:
      'Franz diffusion cells, water jacketed, with a known diffusion area\nCirculating bath at 34 °C\nDigital micrometer or calipers for tissue thickness\nSurgical instruments, glass plate, filter paper\nUV spectrophotometer or, preferably, HPLC — the concentrations here are low\nOptional: Ussing chamber, which keeps tissue viable far better',
    critical:
      'Thickness. This is the biggest source of variability in ex vivo nasal permeation, and two of your own references are specifically about it. Measure every piece and either select within a narrow band or correct the flux. Do not ignore it.\nTissue viability. Use within 2–3 h, keep cold and wet until mounting, and run an integrity check on every piece before dosing.\nOrientation: mucosal surface towards the donor. Upside down gives nonsense that is hard to spot.\nThe underlying tissue. Remove connective tissue and cartilage carefully; leaving it adds an unstirred layer of unknown thickness, removing it too aggressively tears the epithelium. Practise before the real run.\nEthics and paperwork obtained before any tissue is collected.\nThe enhancer may itself affect integrity. Run the integrity marker before AND after dosing on the DDM arms, so you can tell enhancement from damage.',
    steps: PERM_STEPS,
    acceptance:
      'Every cell passes the integrity check before dosing.\nThickness recorded for every cell, within the selected band or corrected for.\nA clear steady-state portion of at least four points, R² ≥ 0.98.\nSix replicates with a relative standard deviation not more than 25 % on flux.\nMass balance (permeated + donor residue + tissue retained + surface rinse) 85–115 % of the dose.\nEnhancement ratio of the DDM-containing formulation over the DDM-free formulation significantly above 1, by t-test.\nPost-run integrity not materially worse in the DDM arms than the others.',
    calculations:
      'Steady-state flux Jss (µg/cm²/h) = slope of cumulative amount per unit area against time.\n\nPermeability coefficient Kp (cm/h) = Jss / C₀.\n\nLag time (h) = x-intercept of the extrapolated steady-state line.\n\nEnhancement ratio = Jss with DDM / Jss without DDM. This is the number the chapter turns on, and it is the direct bench analogue of what Krieter et al. (2019) showed in vivo.\n\nThickness correction: for simple diffusion Jss is inversely proportional to path length, so normalise to a reference thickness. Report both raw and corrected flux and say what you did.\n\nCalculators → Diffusion cell gives flux, Kp and lag time from a pasted table.',
    safety:
      'Animal tissue: biological hazard. Gloves, coat, dedicated instruments, clinical waste, bench disinfected.\nFormalin is a sensitiser and suspected carcinogen — fume hood only, closed container, local disposal route.\nSharp instruments: cut away from yourself, blades to a sharps bin.',
    troubleshooting:
      'Enormous scatter in flux — thickness variation first, then tissue quality. Measure, select or correct, and report the range.\n\nNo drug in the receptor at all — the tissue is intact and sumatriptan simply crosses poorly, which is the whole reason for the enhancer, or your assay is not sensitive enough. Check the LOQ before concluding anything.\n\nDrug appears immediately with no lag — tissue torn or mounted upside down. The integrity check should have caught it.\n\nFlux falls after 3–4 h — the tissue is dying, or the donor is depleting. Shorten to 4 h and say why, or use an Ussing chamber with oxygenated buffer.\n\nMass balance below 85 % — drug bound to the cell, tissue or clamp. Rinse everything and assay the rinsings; add a tissue extraction step.\n\nThe formulation gives lower flux than a plain solution — entirely possible and not a failure. A gel slows release, so flux may fall while residence rises. The relevant comparison is the amount permeated over the realistic nasal residence time, not flux alone. Make that argument explicitly, and note that this is precisely why the in vivo study is needed.\n\nThe enhancement ratio is close to 1 — check the DDM concentration is above its critical micelle concentration in the vehicle, check the DDM batch, and check the contact time. If it is genuinely close to 1, that is a result: report it and discuss why, rather than quietly raising the concentration until it looks better.\n\nTissue arrives later than planned — run the integrity check and, if it fails, do not use it. A day lost is better than a chapter built on leaking tissue.',
    otherRefs:
      'Lobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience\nForbes, B. et al. (2025), Advances in nasal biopharmaceutics\n\nNote: two entries in your library — Lobo (2025a) and one of the Zhao (2025) entries on the same subject — appear to share a DOI. Check which is which before citing.',
    notes:
      'Do a full practice run with tissue before the real experiment: dissection, mounting and the integrity check, with no drug. The first time is always slow and clumsy, and tissue is too valuable to learn on.\n\nThe thickness problem is what your examiners will probe, because two of your own references are about it. Have the answer ready: how you measured it, what range you accepted, and whether you corrected.',
  },
  {
    id: 'ciliotoxicity',
    name: 'Nasal mucosal safety: ciliary beat frequency, histology and cell viability',
    stage: 'Evaluation',
    summary: 'Proof the enhancer does not damage the nose. With DDM in the formula this is not optional.',
    basedOn:
      'Tratnjek, L. et al. (2021), In vitro ciliotoxicity and cytotoxicity testing of repeated chronic exposure to topical nasal formulations for safety studies — the design of this procedure, including the repeated-exposure arm\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on human nasal mucociliary clearance and ciliary beat frequency — the endpoint and what normal looks like\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems — the histology arm\nKeller, L.-A., Merkel, O. and Popp, A. (2022), Intranasal drug delivery: opportunities and toxicologic challenges during drug development\nMunjal, S. et al. (2017), Long-term safety and tolerability of DFN-02 — the clinical tolerability evidence for repeated nasal DDM that your bench work has to be consistent with',
    duration: 'A day for the ciliary work, a week for histology to come back',
    objective:
      'To show that the formulation, at the DDM concentration and exposure the nose would see, does not stop ciliary beating, damage the epithelium, or kill nasal epithelial cells — and that any effect is reversible.',
    scope:
      'The final formulation, the formulation without DDM, and the placebo, against a negative control (saline) and a positive control (benzalkonium chloride 0.1 %).\n\nThis is the chapter that justifies everything else. A gel that releases beautifully and flattens the cilia is not a nasal formulation. Because your formulation contains a permeation enhancer, this work is not a formality — it is the counterweight to the permeation chapter, and the two must be read together.',
    materials:
      'Excised nasal mucosa with intact ciliated epithelium, or RPMI 2650 cells or a reconstituted nasal epithelium\nLocke-Ringer or Krebs solution, oxygenated\nFormulation; formulation without DDM; placebo; saline; benzalkonium chloride 0.1 %\n10 % neutral buffered formalin\nMTT or comparable viability reagent',
    equipment:
      'Light microscope with a high-speed camera, or a stroboscopic source\nTemperature-controlled stage at 34 °C\nDissecting microscope and fine instruments\nHistology service for sectioning and staining\nPlate reader and carbon dioxide incubator, for cell work',
    critical:
      'Realistic exposure. The undiluted formulation for the contact time it would really have. If you dilute, justify it.\nTemperature. Ciliary beat frequency roughly doubles over 10 °C. Hold 34 °C and state it; comparing a room-temperature measurement with a literature value at 37 °C is meaningless.\nControls on the same tissue, the same day. Between-animal variation in beat frequency is large.\nBaseline before exposure, for every piece, reported as change from its own baseline.\nRecovery after washing. A temporary slowing that recovers is a very different finding from permanent arrest — and for a surfactant enhancer, reversibility is the whole argument.',
    steps: CILIA_STEPS,
    acceptance:
      'Saline control retains at least 90 % of baseline beat frequency throughout — if not, the tissue or conditions are at fault and the run is void.\nPositive control shows a clear, large reduction, otherwise the test is not sensitive enough to detect harm.\nFormulation retains at least 70–80 % of baseline during exposure and recovers above 80 % within an hour of washing. Set your threshold in advance with a reference.\nHistology scores for the formulation not significantly worse than the negative control.\nCell viability above 80 % of untreated, where measured.\nAny difference between the DDM and DDM-free arms quantified and discussed.',
    calculations:
      'Beat frequency as a percentage of each piece\u2019s own baseline = frequency at time t / baseline × 100.\n\nCompare groups with repeated-measures analysis, or one-way ANOVA on the percentage-of-baseline values at each time with Tukey. Histology scores are ordinal — use a non-parametric test.\n\nViability (%) = (absorbance treated − blank) / (absorbance untreated − blank) × 100.',
    safety:
      'Animal tissue and cell culture: biological hazard, appropriate containment, clinical waste.\nFormalin in the fume hood only.\nBenzalkonium chloride 0.1 % as positive control is deliberately damaging — goggles and gloves, clearly labelled so it is never confused with anything else. Note that your own formulation deliberately contains no benzalkonium chloride.\nMTT reagent is harmful; follow the kit instructions.',
    troubleshooting:
      'No beating in any piece — tissue too old, too cold, or damaged in dissection. Collect fresh, keep at 34 °C in oxygenated buffer, dissect more gently. This is the commonest reason the experiment fails entirely.\n\nBaselines vary hugely between pieces — normal, and exactly why each piece is compared with its own baseline.\n\nThe gel is too viscous to see through — a real practical problem. Use a thinner layer, an inverted microscope viewing from below, or measure immediately after washing the gel off rather than through it. Say which you did.\n\nThe positive control shows little effect — exposure too short or too dilute, or the tissue is already compromised. Fix the positive control before trusting any negative result.\n\nBeat frequency falls in the saline control too — the tissue is drying or cooling. Keep it covered with buffer and check the stage temperature.\n\nHistology comes back "autolytic changes throughout" — fixed too late. Fix within minutes of the end of exposure, in at least ten times the tissue volume of formalin.\n\nViability fine but cilia stop — not a contradiction. MTT measures metabolic activity in a cell line without cilia; ciliary arrest is a more sensitive endpoint for a nasal product. Report both and let the more sensitive one lead the conclusion.\n\nThe DDM arm slows the cilia and does not fully recover — this is the result that would change the formulation. Lower the DDM concentration, repeat, and find the concentration at which permeation is still enhanced and the cilia still recover. That trade-off curve is the single most valuable figure you could produce in this project.',
    otherRefs:
      'Li, Y. et al. (2016), Non-ionic surfactants as novel intranasal absorption enhancers — the enhancer class and its tolerability\nLipton, R.B. et al. (2019), DFN-02 randomised controlled trial — the clinical counterpart\nHernandez, A.K. et al. (2025), Intranasal pH and olfactory function — another reason to keep the vehicle within the tolerated pH range',
    notes:
      'Plan this for the same day as the permeation study. The tissue is already in hand, the dissection is done, and both chapters are served by one trip to the abattoir.\n\nMake the DDM concentration one of the groups rather than testing only the final formulation. The concentration at which enhancement is gained and ciliary function is still preserved is the real answer to the question this project asks.',
  },
  {
    id: 'spray',
    name: 'Spray performance: shot weight, droplet size, spray pattern and plume',
    stage: 'Evaluation',
    summary: 'The device is part of the formulation. A gel that will not spray properly is not a nasal product.',
    basedOn:
      'Doub, W.H. et al. (2023), Laboratory performance testing of aqueous nasal inhalation products for droplet/particle size distribution — the measurement conditions used below\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S. — what has to be measured and why\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products: CMC documentation\nEMA guideline (2006), Pharmaceutical quality of inhalation and nasal products\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices\nMahdi, M.H. et al. (2015) and Robinson, T.E. et al. (2021) — sprayability of gellan systems specifically',
    duration: 'Two days, more if droplet sizing has to be booked externally',
    objective:
      'To characterise how the formulation behaves through the intended nasal spray device: mass delivered per actuation, droplet size distribution, spray pattern and plume geometry.',
    scope:
      'The final formulation, the placebo and water, through the actual device.\n\nThis is the part of nasal formulation work most often left out of a thesis and the part regulators care about most. Droplets below about 10 µm can reach the lung; droplets above about 120 µm tend to drip out. The useful window is roughly 20–120 µm, and a gellan solution sits right at the edge of what a conventional pump can do — which is exactly the problem Mahdi et al. (2015) and Robinson et al. (2021) address.',
    materials:
      'Formulation, placebo and water\nThe intended spray device: pump, actuator and container, with its specification sheet\nThin-layer chromatography plates or dyed filter paper for the spray pattern',
    equipment:
      'Analytical balance 0.1 mg\nActuation station if available; otherwise a consistent hand technique with a written protocol\nLaser diffraction droplet sizer, or access to one\nHigh-speed camera or laser-sheet imaging, for plume geometry\nRuler and camera on a stand\nVernier calipers',
    critical:
      'Priming. Fix and state the number of priming actuations.\nActuation force and speed. A hand actuation varies; a station does not. If you must do it by hand, use the same person and a written technique, and say so.\nDistance and angle, typically 3 cm and 6 cm from the actuator tip. Fix them.\nTemperature controlled and stated, because viscosity moves with it.\nThe device is part of the result: record manufacturer, pump model, metered volume and actuator orifice.',
    steps: SPRAY_STEPS,
    acceptance:
      'Shot weight relative standard deviation ≤ 5 % within a group; beginning, middle and end means within 10 % of each other.\nOvality ratio ≤ 1.3 at both distances.\nDv50 within the target range chosen and justified, commonly 30–70 µm.\nVolume fraction below 10 µm small and consistent; state your limit with its reference.\nSprays as a plume, not a jet, at all three temperatures.\nFirst shot after a week of standing within 20 % of a freshly primed shot.',
    calculations:
      'Shot weight (mg) = mass before − mass after, per actuation.\n\nDose per actuation (mg) = shot weight (g) × drug concentration (mg/g). Use the measured shot weight, not the nominal volume.\n\nOvality ratio = Dmax / Dmin.\n\nSpan = (Dv90 − Dv10) / Dv50. A smaller span means a more uniform spray.\n\nCalculators → Spray dosing gives dose per actuation, doses per container and the overfill needed.',
    safety:
      'Spray into a fume hood or a contained booth. You are aerosolising an active drug.\nLaser diffraction instruments use class 3B lasers — follow local rules and never look into the beam.\nEye protection when actuating towards a target.',
    troubleshooting:
      'The device delivers a jet, not a spray — too viscous for that pump. Reduce the gellan, or change to an actuator with a larger orifice and a swirl chamber designed for viscous products. Device suppliers make pumps specifically for gels and will advise.\n\nShot weight well below nominal — the pump cannot draw a viscous liquid fast enough. Check whether slower actuation helps; if so, state the actuation technique as part of the method.\n\nShot weight falls towards the end of the container — the dip tube is not reaching the liquid, or the formulation has thickened at the bottom.\n\nSpray pattern is a crescent — partially blocked orifice, or off-axis actuation. Clean and repeat with the station.\n\nDroplet size much larger than expected — viscosity again. Plot Dv50 against low-shear viscosity across your formulations; it makes an excellent figure and directly supports the optimisation.\n\nA large fine fraction below 10 µm — unusual for a viscous formulation. Check the measurement distance and that the instrument sees the fully developed plume.\n\nThe device clogs between uses — a known limitation of in situ gelling sprays, and gellan is particularly prone to it because it dries to a film. Try a lower gellan concentration, a humectant such as the mannitol already present at a higher level, or a device with a tip seal. Whatever you find, report it.\n\nThe formulation foams in the container — the DDM. Fill with minimal headspace and do not shake before use; add that to the in-use instructions.',
    otherRefs:
      'Martin, V. et al. (2021), Nasal delivery of acute medications for migraine: the upper versus lower nasal space\nWilliams, G. and Suman, J.D. (2022), In vitro anatomical models for nasal drug delivery\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'If your laboratory has no droplet sizer, do everything else well — shot weight, pattern, plume, clogging — and be explicit about what you could not measure.\n\nTalk to a device supplier early. They give pump and actuator samples to students and know which of their products handle viscous formulations. Choosing the device before optimising the formulation saves a great deal of trouble.',
  },
  {
    id: 'cast',
    name: 'Deposition in a 3D nasal cast: where the spray actually lands',
    stage: 'Evaluation',
    summary: 'Upper nasal space or lower? For a migraine drug this is the question that decides onset.',
    basedOn:
      'Williams, G. and Suman, J.D. (2022), In vitro anatomical models for nasal drug delivery — the model types, their limits and how to run them\nMartin, V. et al. (2021), Nasal delivery of acute medications for migraine: the upper versus lower nasal space — why the target region matters for a triptan specifically\nPerkušić, M. et al. (2023), Chitosan-based thermogelling system for nose-to-brain delivery: optimising formulation properties and nasal deposition profile — a worked deposition study on an in situ gel\nDoub, W.H. et al. (2023), Laboratory performance testing of aqueous nasal products — the spray characterisation that feeds into deposition\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices',
    duration: 'Two days once the cast is available',
    objective:
      'To measure how the sprayed formulation distributes within an anatomically realistic nasal cavity model, and how that distribution changes with administration angle, inspiratory flow and formulation viscosity.',
    scope:
      'The final formulation and, for comparison, water and the placebo, in a sectioned nasal cast at defined head and device angles.\n\nWhy this matters for a triptan. The upper nasal space is richly innervated by the trigeminal and olfactory nerves and is drained by the richer vasculature; the lower space clears quickly towards the throat. Martin et al. (2021) argue specifically that for acute migraine medication the upper nasal space is the target. A spray that deposits at the nasal valve and runs out of the nostril, or runs down the throat, has not delivered the dose where it is wanted — however good the gel is.',
    materials:
      'Formulation, placebo and water\nA sectioned 3D nasal cast — printed from a CT or MRI dataset, or a commercial model\nA water-soluble dye compatible with your assay, or the drug itself assayed directly\nExtraction solvent for recovery from each section\nCoating fluid, if your protocol wets the cast surface first',
    equipment:
      '3D-printed sectioned nasal cast, ideally separable into nostril/vestibule, nasal valve, lower turbinate, middle and upper turbinate, olfactory region and nasopharynx\nA stand that holds the cast at a defined head angle\nVacuum pump or flow generator for simulated inspiration\nFlow meter\nThe intended spray device\nUV spectrophotometer or HPLC\nCamera, for photographing the wetted surfaces',
    critical:
      'The cast is a model, not a nose. It has no cilia, no mucus flow, rigid walls and no breathing cycle except the one you impose. State its limitations plainly; Williams and Suman (2022) set out exactly what these models do and do not represent.\nAngles, fixed and reported. Head angle, device insertion depth and device angle all change the answer substantially, and they are the variables a patient varies in practice.\nInspiratory flow. Fix it and state it; 0, 15 and 30 L/min are common choices.\nSurface condition. A dry plastic surface does not behave like wet mucosa. If your protocol coats the cast, coat it the same way every time and say so.\nRecovery from every section, with a demonstrated extraction method, and a mass balance.',
    steps: CAST_STEPS,
    acceptance:
      'Mass balance 90–110 % of the delivered dose.\nSection extraction recovery demonstrated above 95 %.\nThree replicates with a relative standard deviation under about 20 % in the major depositing regions.\nA measurable fraction reaching the target region, with the target region named and justified in advance.\nLittle or no formulation recovered from the nasopharyngeal outlet under breath-hold conditions.\nThe difference between the two administration geometries quantified.',
    calculations:
      'Regional deposition (% of recovered) = drug in that section / total recovered × 100.\n\nRegional deposition (% of delivered dose) = drug in that section / (shot weight × concentration × number of actuations) × 100.\n\nUpper-to-lower ratio = drug in the upper turbinate and olfactory sections / drug in the lower turbinate and vestibule sections. A single number that captures the targeting argument, and an excellent response variable for the design of experiments.\n\nMass balance (%) = total recovered everywhere / dose delivered × 100.',
    safety:
      'Spray into a hood or booth; you are aerosolising an active drug.\nThe flow generator moves air through the cast and out — vent it into the hood.\nExtraction solvents as their safety data sheets require.\nThe cast is usually a printed polymer; do not use a solvent that attacks it. Test the solvent on an offcut first, or you will dissolve the model.',
    troubleshooting:
      'Everything deposits in the vestibule and nothing goes further — the plume is too wide, the insertion is too shallow, or the actuation is too slow. Check the plume angle from the spray procedure and try a deeper insertion and a steeper angle.\n\nA large fraction reaches the nasopharyngeal outlet — the plume is too narrow or the inspiratory flow is too high, and in a patient this would be swallowed. Report it; it is a real limitation of that geometry.\n\nMass balance well below 90 % — drug adsorbed to the cast material, or liquid trapped in a joint. Wash the joints separately and include them, and test adsorption by spiking a clean section.\n\nHuge variability between runs — the geometry is not actually being reproduced. Mark the device for insertion depth and use a jig for the angle. Variability in a cast study is almost always the operator, not the formulation.\n\nThe formulation gels in the cast and will not wash out — expected to some degree, and a sign the gel works. Use a larger volume of extraction solvent with longer soaking, and demonstrate the recovery by spiking. If it still will not recover, assay the gel in place by dissolving the whole section wash with a sequestrant such as citrate, which breaks the calcium crosslinks.\n\nNo cast available — say so and do not invent the data. The spray pattern, plume geometry and droplet size from the spray procedure still support an argument about likely deposition, and Williams and Suman (2022) can be cited for what such a study would add. An honest gap is far better than a weak surrogate presented as deposition.',
    otherRefs:
      'Forbes, B. et al. (2025), Advances in nasal biopharmaceutics to support product development\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products\nLi, G. et al. (2023), Efficacy and safety of intranasal agents for the acute treatment of migraine — for why onset, and therefore deposition, matters clinically',
    notes:
      'If your institution has a 3D printer and access to an anonymised CT dataset, a sectioned cast is a realistic student project in its own right and makes the chapter much stronger. Allow time for several printing attempts; the first cast rarely seals properly.\n\nThe upper-to-lower deposition ratio is the response that ties this chapter to the clinical argument in Martin et al. (2021). If you report one number from this work, report that one.',
  },
  {
    id: 'rheology',
    name: 'Rheology: flow curves, shear thinning and structure recovery',
    stage: 'Evaluation',
    summary: 'Whether it sprays, whether it stays, and whether the gel comes back after the actuator shears it.',
    basedOn:
      'Mahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels — the sprayability-versus-structure argument this whole procedure serves\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan as an excipient to improve sprayability and mucoadhesion\nFiorica, C. et al. (2021), Physicochemical and rheological characterization of different low molecular weight gellan gum products and derived ionotropic crosslinked hydrogels — the measurement set\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery: formulation, characterization and applications\nDayal, P. et al. (2005), Box-Behnken design in the development of a nasal drug delivery system: characterization of viscosity — viscosity as a design response',
    duration: 'A full day on a rheometer; half a day with a Brookfield viscometer',
    objective:
      'To characterise the flow behaviour of the formulation before and after gelation: viscosity at the shear rates of spraying and of residence, the shear-thinning index, and how much structure returns after the shear of an actuation.',
    scope:
      'All formulations in the design, at 25 °C (storage and spraying) and 34 °C (nasal mucosa), before and after contact with simulated nasal fluid.\n\nThe physical argument you are building: the formulation must be thin at the high shear of an actuator, roughly 1000–10 000 s⁻¹, so that it sprays, and thick at the low shear it experiences sitting on the mucosa, roughly 0.01–10 s⁻¹, so that it stays. A strongly shear-thinning fluid does both. Demonstrating that is the single best argument that your formulation will work as a nasal spray, and it is exactly the case Mahdi et al. (2015) and Robinson et al. (2021) make for gellan fluid gels.',
    materials:
      'Formulation samples, bubble-free, at least 20 mL per full run\nSimulated nasal fluid at 34 °C\nLow-viscosity silicone oil for the solvent trap\nCertified viscosity standards',
    equipment:
      'Rotational rheometer with Peltier control; cone-and-plate (40 mm, 1–2°) for the liquid, parallel plate (20–40 mm, 0.5–1 mm gap) for the gel\nSolvent trap or evaporation cover\nOR a Brookfield-type viscometer with small-sample adapter and thermostatted jacket\nCalibrated thermometer',
    critical:
      'Load the sample as a liquid, before gelation. Loading a formed gel shears it apart.\nRest 5 min at the measurement temperature after loading, so the structure recovers from loading.\nEvaporation. A thin film at 34 °C dries at the edge within minutes and viscosity climbs for the wrong reason.\nThe linear viscoelastic region, established first for any oscillatory work.\nGap zeroed at the measurement temperature, because the instrument expands as it warms.\nTrim the edge cleanly. An over-filled edge adds an unknown amount of sample and inflates every reading.',
    steps: RHEO_STEPS,
    acceptance:
      'Viscosity at 1000 s⁻¹ and 25 °C low enough to spray through the chosen device — confirm by actually spraying it, not by the number alone.\nLow-shear viscosity at 34 °C after contact with nasal fluid at least an order of magnitude above the undiluted liquid at 25 °C.\nPower-law index n below about 0.7, confirming shear thinning.\nG′ above G″ in the gelled state, both nearly frequency independent.\nStructure recovery at least 70 % within 60 s in the three-interval test.\nReplicates within 10 % at the reported shear rates.',
    calculations:
      'Power law: η = K·γ̇^(n−1), so log-log viscosity against shear rate is a straight line of slope n−1.\n\nHerschel-Bulkley: τ = τ₀ + K·γ̇ⁿ. Bingham: τ = τ₀ + ηp·γ̇. Casson: √τ = √τ₀ + √(ηc·γ̇).\n\nStructure recovery (%) = viscosity at time t in the third interval / viscosity in the first interval × 100.\n\nThe app fits all four models, ranks them by adjusted R² and AIC, and gives the recovery percentages: Analysis → Rheology.',
    safety:
      'The rheometer geometry can trap fingers as it lowers — use the jog control.\nThe Peltier plate gets hot; let it cool before cleaning.\nSilicone oil is slippery — wipe spills immediately.',
    troubleshooting:
      'Viscosity climbs steadily through a long measurement — evaporation at the edge. Fit the solvent trap or seal with silicone oil and repeat.\n\nNoisy at low shear rates — torque below the instrument resolution. Use a larger geometry, or accept a higher minimum shear rate and say so.\n\nViscosity falls sharply and does not recover — sample ejected from the gap, or the gel fractured. Look at the edge; if sample has crept out, reload with a smaller gap and a cleaner trim.\n\nCone-and-plate and parallel plate disagree — expected for a structured sample. Cone-and-plate gives a uniform shear rate and suits the liquid; parallel plate suits the gel and lets you vary the gap. Choose one, state it, and keep it.\n\nG′ and G″ cross twice — usually an artefact of leaving the linear region at one end of the sweep. Re-run the amplitude sweep and use a lower strain.\n\nBrookfield readings depend on spindle and speed — they will, because the fluid is shear-thinning. Report spindle, speed and the shear rate if the instrument gives one, keep them identical across formulations, and say plainly that these are apparent viscosities.\n\nIt sprays in practice but the rheology says it should not — actuator shear rates exceed 1000 s⁻¹ and extensional flow matters too. Trust the spray test and discuss the limitation.\n\nRecovery is poor after the high-shear interval — the gellan network is breaking irreversibly. This matters: it means the gel will not re-form after the actuator. Lower the shear in the test to check it is not an artefact, then consider a lower gellan concentration or a different device.',
    otherRefs:
      'Tavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation\nDiryak, R. et al. (2018), Rapid gelation kinetics on contact with physiological fluids\nKirchmajer, D. et al. (2014), Enhanced gelation properties of purified gellan gum',
    notes:
      'If you have only a Brookfield viscometer you can still do good work: measure at several speeds, report the apparent viscosity at each, and show the shear thinning by the fall in viscosity with speed. Be explicit about what the instrument can and cannot tell you.\n\nThe three-interval thixotropy test is the one to fight for if rheometer time is short. It answers the question a reviewer will ask: once you have sprayed it, does the gel come back?',
  },
  {
    id: 'mucoadhesion',
    name: 'Mucoadhesive strength: detachment force and work of adhesion',
    stage: 'Evaluation',
    summary: 'How hard the gel holds onto mucosa. The number that predicts how long it stays in the nose.',
    basedOn:
      'Bassi da Silva, J. et al. (2018), Assessing mucoadhesion in polymer gels: the effect of method type and instrument variables — read this before designing the experiment; the contact force, contact time and withdrawal speed below are chosen because of it\nMahdi, M.H., Conway, B.R. and Smith, A.M. (2015), Development of mucoadhesive sprayable gellan gum fluid gels\nRobinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021), Low acyl gellan to improve the sprayability and mucoadhesion of a nasal spray\nMardikasari, S.A. et al. (2024), Mucoadhesive in situ nasal gel: ex vivo mucosal permeation and retention studies',
    duration: 'A day, including tissue preparation',
    objective:
      'To measure the force and the work required to detach the formulation from a mucosal surface, as a measure of how well it will resist mucociliary clearance.',
    scope:
      'All formulations, against excised nasal mucosa, or against a mucin surface where tissue is not available.\n\nBe honest about the method. A texture analyser against fresh mucosa is the strongest measurement; a modified balance against mucin is a reasonable and widely published substitute; rheological synergism with mucin measures something related but different. Say which you did and what it does and does not show — this is precisely the point Bassi da Silva et al. (2018) make.',
    materials:
      'Excised nasal mucosa (sheep, goat or porcine) from a licensed abattoir, used within 2–3 h, transported cold in phosphate-buffered saline or Krebs solution\nOR porcine gastric mucin type II, for a disc or dispersion\nSimulated nasal fluid\nPhosphate-buffered saline pH 6.8\nCyanoacrylate adhesive',
    equipment:
      'Texture analyser with a mucoadhesion rig, 10 mm cylindrical probe, temperature-controlled stage\nOR a modified two-pan balance with a platform and weight addition\nSurgical instruments, glass slides, filter paper\nThermostatted chamber or water jacket at 34 °C\nAnalytical balance',
    critical:
      'Tissue freshness. Collect cold, use within 2–3 h, keep wet at all times, never let it dry even briefly.\nContact force, contact time and withdrawal speed all change the answer (Bassi da Silva et al. 2018). Fix them, write them down, never change them mid-study. Typical: 0.5 N, 60 s, 1 mm/s.\nHydration of the tissue surface. Blot to a defined degree — "blotted once with filter paper" — and do exactly that every time.\n34 °C, so the gel is in the state it would be in the nose.\nAllow the gel to form before the probe comes down. Measuring the ungelled liquid tells you nothing.\nFresh tissue for every replicate.',
    steps: MUCO_STEPS,
    acceptance:
      'A clear negative peak on every trace.\nSix replicates with a relative standard deviation not more than 20 % — mucoadhesion is inherently variable and 20 % is realistic, not lax.\nFormulation significantly above placebo and buffer by one-way ANOVA with Tukey.\nThe reference mucoadhesive falls where the literature puts it relative to your formulations.',
    calculations:
      'Maximum detachment force (mN) read from the trace.\n\nWork of adhesion (µJ) = area under the force–distance curve during withdrawal. Calculators → Mucoadhesion integrates it from a pasted force–distance table.\n\nAdhesion per unit area (mN/cm²) = force / contact area. Report this if your probe area differs from the literature\u2019s, which it probably does.\n\nCompare with one-way ANOVA and Tukey in Analysis → Statistics bench.',
    safety:
      'Animal tissue is a biological hazard: gloves, coat, dedicated instruments, a designated bench, clinical waste disposal.\nFollow institutional rules for abattoir material and keep the paperwork.\nCyanoacrylate bonds skin instantly — use sparingly, with gloves, and keep acetone and the first-aid instructions to hand.\nDisinfect the rig and bench after every session.',
    troubleshooting:
      'No negative peak — the formulation did not gel, the tissue was too wet, or the contact force was too low. Check gelation first.\n\nResults fall steadily through a session — the tissue is drying or degrading. Re-moisten between runs, use fresh tissue each replicate, finish within 3 h.\n\nEnormous scatter — tissue variability between animals and sites. Use the same site, record it, increase replicates, and report the variability honestly; it is a property of the method.\n\nThe tissue tears instead of the gel detaching — adhesive has crept into the contact area, or withdrawal is too fast. Less adhesive, at the edges only, and slow the withdrawal.\n\nThe gel stays entirely on one side — cohesive failure within the gel rather than adhesive failure at the interface. Note which happened on every trace; it changes the interpretation.\n\nValues far from published figures — different probe area, contact force or tissue. Normal, and why the reference control matters. Compare within your own study.\n\nAdhesion falls when DDM is included — a surfactant at the interface can reduce adhesion. Measure with and without, report it, and weigh it against the permeation benefit. That trade-off is a genuine formulation finding and belongs in the discussion.\n\nNo tissue at all and the mucin discs crumble — use a mucin dispersion on filter paper, or measure rheological synergism between the formulation and a mucin dispersion, which needs only a rheometer.',
    otherRefs:
      'Bassi da Silva, J. et al. (2018) — again, for the instrument variables\nPandey, P. et al. (2019), Toxicity evaluation and nasal mucosal tissue deposition of mucoadhesive in situ nasal gelling systems\nJiao, J. and Zhang, L. (2019), Mucociliary clearance — what the adhesion has to resist',
    notes:
      'Book the texture analyser and arrange the tissue for the same morning. Tissue that arrives with no instrument free is wasted, and so is the trip.\n\nCite Bassi da Silva et al. (2018) when you justify your contact force, contact time and withdrawal speed, rather than copying numbers from a paper that never justified them either.',
  },
  {
    id: 'release',
    name: 'In vitro drug release through a dialysis membrane or Franz cell',
    stage: 'Evaluation',
    summary: 'How fast sumatriptan comes out of the gel. The core release chapter.',
    basedOn:
      'Jug, M. et al. (2017), In vitro dissolution/release methods for mucosal delivery systems — the method-choice reference and the limitations stated below\nZhao, S., Le, T.S. et al. (2025), Physiologically relevant simulated nasal fluid for in vitro dissolution studies — the medium\nDayal, P. et al. (2005), Box-Behnken design in the development of a nasal drug delivery system: in vitro release — release as a design response\nGalgatte, U.C. et al. (2014), Development of in situ gel for nasal delivery — a worked nasal in situ gel release study',
    duration: 'A full day per run, plus the assay',
    objective:
      'To measure the rate and extent of sumatriptan release from the in situ gel under conditions approximating the nasal cavity, and to identify the release mechanism by fitting kinetic models.',
    scope:
      'All formulations, in triplicate, over 6–8 h, against a drug solution control.\n\nUnderstand what this test is and is not. It is a quality-control and comparison test: it ranks formulations and shows the effect of your factors. It is not a prediction of what happens in a nose, where there is barely any fluid, the residence time is short and the surface area is small — Jug et al. (2017) are explicit about this. Say so in the thesis and do not over-claim.',
    materials:
      'Formulation samples\nDialysis membrane, molecular weight cut-off 12 000–14 000, soaked overnight in release medium\nSimulated nasal fluid or phosphate buffer pH 6.4 as receptor medium\nSumatriptan solution at the same concentration, as control\nValidated assay medium',
    equipment:
      'Franz diffusion cells, water jacketed, receptor 5–12 mL, diffusion area 0.6–1.8 cm², magnetic stirrers\nOR dialysis bags in a shaking water bath\nCirculating bath at 34 ± 0.5 °C\nMicropipettes, timer\nUV spectrophotometer or HPLC',
    critical:
      'Sink conditions. The receptor must never exceed about 10 % of sumatriptan saturation solubility. Calculate it before you start.\nNo air bubble under the membrane. Check by tilting and looking from the side, and check again after 10 min as the medium warms.\n34 °C, not 37 °C. The nasal surface is cooler than core body temperature, and a careful examiner notices.\nReplace what you remove, with pre-warmed medium, and correct for it in the calculation.\nMembrane pre-soaking overnight. A dry membrane is a different barrier.\nDDM may change the membrane. Run a DDM-containing control through a blank membrane to be sure the enhancer is not altering the dialysis barrier itself.',
    steps: RELEASE_STEPS,
    acceptance:
      'Three cells with a relative standard deviation ≤ 10 % at each point after the first 15 min.\nCumulative release reaching the target set in the Quality by Design section.\nMass balance (released + donor residue + membrane) 95–105 % of the dose applied.\nThe solution control releases substantially faster than the formulation, confirming the gel and not the membrane controls the rate.\nThe DDM control shows no change in the blank membrane.',
    calculations:
      'Cumulative amount released, corrected for sampling:\nMₙ = Cₙ·V + Σ(Cᵢ·Vₛ) over all previous samples, with V the receptor volume and Vₛ the sample volume.\n\nPercentage released = Mₙ / dose applied × 100.\n\nFlux (µg/cm²/h) = slope of the steady-state portion of cumulative amount per unit area against time.\n\nKorsmeyer-Peppas: Mt/M∞ = k·tⁿ, fitted to points up to 60 % release.\n\nf2 = 50 × log{[1 + (1/n)Σ(Rt − Tt)²]^(−0.5) × 100}.\n\nAll of these are in the app: Calculators → Release correction and Flux, Analysis → Release kinetics, Calculators → f1 and f2.',
    safety:
      'The circulating bath holds hot water under pressure in the jackets; check the tubing before switching on.\nFranz cells are ground glass and break easily — clamp properly, do not over-tighten.\nDrug solutions to pharmaceutical waste.',
    troubleshooting:
      'Release plateaus well below 100 % — sink conditions not maintained, drug binding to the membrane, or drug trapped in the gel. Test each: larger receptor volume; assay a soaked membrane; assay the donor residue for the mass balance.\n\nHigh scatter between cells — bubbles under the membrane first, then inconsistent stirring, then uneven donor application.\n\nRelease complete within 30 min and all formulations alike — the test is not discriminating; the membrane is the only barrier. Consider a Franz cell with no membrane, with the gel on a mesh support, which tests the gel itself.\n\nThe first point is already high — the donor leaked around the membrane. Re-assemble with a fresh membrane and check the clamp.\n\nMass balance below 95 % — drug adsorbed to the cell or membrane, or degraded. Rinse the cell at the end and assay the rinsings; run a membrane-binding control.\n\nGelled and ungelled donors differ by a factor of two — expected, and a good result. Report both, use the gelled one as primary.\n\nA single point out of line — keep the raw sheet. Grubbs\u2019 test in Analysis → Statistics bench can identify an outlier, but only exclude it if you can say what went wrong.\n\nRelease is faster with DDM than without — possible, because a surfactant can solubilise and can loosen the polymer network. Report it; it is part of the enhancer\u2019s effect and separates it from the pure permeation effect you measure ex vivo.',
    otherRefs:
      'Song, J. et al. (2025), Recent advances in studying in vitro drug permeation across mucosal membranes\nBartos, C. et al. (2021), Comparison of modern in vitro permeability methods for nasal dosage forms',
    notes:
      'Run all the formulations of a design in one session if the cells allow, so the day is not a hidden variable. If you need two sessions, mix the formulations across both and include the same control in each.\n\nDecide before the run which model you expect and why. Fitting five models and reporting whichever gives the highest R² is curve-fitting; fitting them and interpreting the exponent against a mechanism is science.',
  },
  {
    id: 'physical-checks',
    name: 'Routine batch checks: appearance, clarity, pH, osmolality, drug content',
    stage: 'Evaluation',
    summary: 'The five quick tests every batch gets before it is allowed into a study.',
    basedOn:
      'EMA guideline on the pharmaceutical quality of inhalation and nasal products (2006) — the quality attributes a nasal preparation must control\nFDA guidance, Nasal spray and inhalation solution, suspension and spray drug products: CMC documentation (2020) — the same, for the United States\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the dosage-form limits\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products in Europe and the U.S.',
    duration: 'Two hours per batch',
    objective:
      'To confirm that a prepared batch meets its basic specification before it is used in any other experiment.',
    scope:
      'Every batch, every time, drug-loaded and placebo.\n\nThe discipline matters more than the tests. A batch that was never checked is a batch you cannot defend when a release result looks strange three months later.',
    materials:
      'Formulation batch, stood overnight\nSimulated nasal fluid and the validated assay medium\n0.45 µm syringe filters\nOsmolality standards 290 and 1000 mOsm/kg',
    equipment:
      'Black and white background board with a bright diffuse light\npH meter calibrated that day with two buffers bracketing the sample pH\nOsmometer, freezing-point depression type\nUV spectrophotometer with the validated method\nAnalytical balance 0.1 mg\nVortex mixer, ultrasonic bath, centrifuge',
    critical:
      'Calibrate the pH meter the same day with buffers that bracket your sample.\nA viscous sample takes time to give a stable pH reading — wait, up to two minutes, rather than taking the first number.\nComplete extraction for the content assay. A gel holds the drug; incomplete dispersion gives a low result that looks like a formulation failure.\nSample from top, middle and bottom. If they differ, the batch is not homogeneous and nothing measured on it means anything.\nDDM foams. Vortex gently and let the foam settle before taking a volume.',
    steps: PHYSICAL_STEPS,
    acceptance:
      'Clear to slightly opalescent, free of particles and fibres.\npH 5.5–6.5, within 0.2 units of target, three readings within 0.05 of each other.\nOsmolality 280–320 mOsm/kg.\nDrug content 95.0–105.0 % of label claim.\nRelative standard deviation of content across top, middle and bottom ≤ 3.0 %.',
    calculations:
      'Drug content (% of label claim) = (measured concentration × dilution factor × final volume) / (mass of sample × label concentration) × 100.\n\nWork in mass, not volume, for a viscous formulation, and state the density if you convert.\n\nCalculators → Drug content handles the dilution factors, which is where most arithmetic mistakes happen.',
    safety: 'Standard precautions. The osmometer uses a cooled bath; follow its instructions and do not force the probe.',
    troubleshooting:
      'Content around 90 % — incomplete extraction, before you suspect the formulation. Run the placebo spike recovery; if that is also low, the method is the problem.\n\nContent above 105 % — evaporation during preparation from an uncovered beaker at 90 °C, or a weighing error. Check the batch record.\n\nTop and bottom differ by more than 5 % — not homogenised, or foam from the DDM has carried drug upward. Stir longer, let the foam clear, and resample.\n\npH will not settle — the electrode is coated with polymer. Soak it in the manufacturer\u2019s cleaning solution or dilute pepsin, then recalibrate.\n\nOsmometer errors on a viscous sample — dilute 1:1 with water, measure, double the result, and state the dilution.\n\nClarity poor but no particles visible — fine air bubbles. Leave at the storage temperature overnight and look again.',
    otherRefs:
      'Kopongpanich, P. et al. (2025), Evaluation of physical properties and stability of nasal spray devices\nLobo, S. et al. (2025), Intranasal delivery: formulation factors and insights into user experience',
    notes:
      'Build this into a one-page checklist, print it, fill one in for every batch and scan it into the app attached to that batch.\n\nThese five numbers are also the backbone of the stability study, so the method you fix here is the one you will use for months.',
  },
  {
    id: 'sol-gel',
    name: 'Ion-triggered sol–gel transition: critical cation concentration and rheological crossover',
    stage: 'Evaluation',
    summary: 'How much calcium it takes to set the gel, measured properly rather than judged by eye.',
    basedOn:
      'Diryak, R. et al. (2018), Behavior of in situ cross-linked hydrogels with rapid gelation kinetics on contact with physiological fluids — the experiment this procedure is modelled on\nTavagnacco, L. et al. (2023), Molecular origin of the two-step mechanism of gellan aggregation — what is physically happening at the transition\nFiorica, C. et al. (2021), Rheological characterization of low molecular weight gellan gums and ionotropic crosslinked hydrogels — the rheological method\nPicone, C.S.F. and Cunha, R.L. (2011), Influence of pH on formation and properties of gellan gels — the pH dependence you must control for\nQian, L., Cook, M.T. and Dreiss, C.A. (2025), In situ gels for nasal delivery: formulation, characterization and applications',
    duration: 'A day on a rheometer; half a day by tube inversion alone',
    objective:
      'To determine the cation concentration at which the formulation changes from a sprayable liquid to a gel, and to show by rheology that the transition is a true sol-to-gel transition rather than simple thickening.',
    scope:
      'All formulations in the design, titrated with calcium, and tested against whole simulated nasal fluid.\n\nThis replaces the gelation-temperature measurement that a thermosensitive formulation would need. Your gel is triggered by ions, not by heat, so the number that matters is the critical cation concentration — and whether the 2.2 mmol/L of calcium in nasal fluid is comfortably above it.',
    materials:
      'Formulation samples, stood overnight, bubble-free\nCalcium chloride dihydrate solution, accurately made, as the titrant\nSimulated nasal fluid at 34 °C\nLow-viscosity silicone oil for the solvent trap',
    equipment:
      'Rotational rheometer with Peltier control and a cone-and-plate or parallel-plate geometry, if available\nWater bath at 34 ± 0.5 °C\nIdentical flat-bottomed glass vials, 10 mL, with 8 mm stirrer bars\nCalibrated thermometer reading to 0.1 °C\nMicropipettes, timer',
    critical:
      'Temperature at 34 °C, the nasal surface temperature, not 37 °C. State it.\nThe titrant must be added slowly and mixed completely at each step; a local excess of calcium makes a lump of gel that is not the same as a uniformly gelled sample.\nLoad the rheometer with the liquid, not the gel. Loading a formed gel shears it apart and you measure a broken network.\nThe linear viscoelastic region, established first, every time.\nEvaporation. A thin film at 34 °C dries at the edge within minutes and the moduli climb for the wrong reason.\npH held constant through the titration — gellan gel strength depends on it (Picone and Cunha 2011).',
    steps: SOLGEL_STEPS,
    acceptance:
      'A clear crossover of G′ and G″, or a clear inversion end point, reproducible across three independent samples within 10 %.\nCritical cation concentration at least a factor of two below the 2.2 mmol/L calcium of nasal fluid.\nG′ above G″ and both nearly frequency independent in the gelled state.\nTube inversion and rheological crossover in the same rank order across formulations.\npH unchanged through the titration.',
    calculations:
      'Final calcium concentration (mmol/L) = (volume of titrant × its concentration) / total volume, accumulated over the additions. Keep a running table; it is easy to lose track.\n\nGel strength is reported as G′ at a stated frequency and strain, with both stated.\n\nTo compare formulations, use Analysis → Statistics bench → one-way ANOVA with Tukey, not a series of t-tests.\n\nTo model the critical cation concentration against gellan and DDM concentration, use Analysis → Response surface; the fitted equation and the contour plot are what the optimisation chapter is built on.',
    safety:
      'The water bath is hot and the vials are hotter than they look.\nSilicone oil makes benches slippery — wipe spills at once.\nThe rheometer geometry is precision-machined; follow the gap-setting procedure and never force it into a gelled sample.',
    troubleshooting:
      'No crossover; G′ is above G″ from the start — the sample was already gelled when loaded. Load it cold and clean, and check the formulation is not picking up calcium from dirty glassware.\n\nBoth moduli rise steadily with time and no titrant added — evaporation at the edge. Fit the solvent trap.\n\nThe inversion end point is much higher than the rheological crossover — expected: the gel must be strong enough to hold its own weight before the eye calls it a gel. A systematic difference is worth a sentence in the discussion; a random one means one measurement is not under control.\n\nThe titration gives lumps rather than a uniform gel — calcium added too fast or not mixed in. Smaller steps, longer mixing, and add into the vortex.\n\nCritical concentration differs between batches of formulation — the gellan hydration step, or a different gellan grade. Both are recorded in the batch record; check there first.\n\nAdding simulated nasal fluid gels it instantly at a calcium concentration below the pure-calcium critical value — unlikely, and usually a dilution arithmetic error. Recheck the running total.\n\nThe margin against nasal calcium is thin — raise the gellan concentration in 0.05 % steps and retest, accepting the viscosity cost. Report the trade-off rather than choosing silently.',
    otherRefs:
      'Gadziński, P. et al. (2022), Ionotropic gelation and chemical crosslinking as methods for gellan gum-based systems\nPaganini, V. et al. (2025), Optimized ion-sensitive hydrogels based on gellan gum\nÖzkan, B. et al. (2023), Development of an antiviral ion-activated in situ gel\nMikhel, I.B. et al. (2024), Development of an intranasal in situ system: in vitro and in vivo evaluation',
    notes:
      'If you can borrow a rheometer for one day, spend it here and on the thixotropy test. These are the strongest physical data in the whole project, and the critical cation concentration is the measurement that makes an ion-activated system a designed product rather than a hopeful one.\n\nUse Analysis → Rheology in the app to fit the data and find the crossover from a pasted table, so the numbers in the thesis come from a fit rather than from reading a graph by eye.',
  },
  {
    id: 'gelling-capacity',
    name: 'Gelation time and in situ gelling capacity',
    stage: 'Evaluation',
    summary: 'How fast it gels when it meets nasal fluid, and whether the gel survives being diluted.',
    basedOn:
      'Diryak, R. et al. (2018), Rapid gelation kinetics on contact with physiological fluids — the timescale this test has to resolve\nGalgatte, U.C., Kumbhar, A.B. and Chaudhari, P.D. (2014), Development of in situ gel for nasal delivery — the gelling-capacity grading approach\nJiao, J. and Zhang, L. (2019), Influence of intranasal drugs on human nasal mucociliary clearance and ciliary beat frequency — why seconds matter\nÖzkan, B. et al. (2023) and Mikhel, I.B. et al. (2024) — worked examples of the whole characterisation set',
    duration: 'An hour per formulation set, then observations through the day',
    objective:
      'To measure how quickly the formulation forms a gel on contact with simulated nasal fluid at nasal temperature, and how long that gel lasts before it erodes or redissolves.',
    scope:
      'All formulations, drug-loaded, in triplicate.\n\nThis is the test that matters clinically. In the nose the formulation has only seconds before mucociliary clearance begins carrying it towards the throat — the mucus blanket turns over in roughly 15–20 minutes (Jiao and Zhang 2019). A gel that takes two minutes to form has already been moved.',
    materials:
      'Formulation samples\nSimulated nasal fluid, fresh, at 34 °C\nA visible dye, optional, for photography — check first that it does not absorb at your analytical wavelength',
    equipment:
      'Water bath or heating block at 34 ± 0.5 °C\nIdentical 10 mL glass vials\nMicropipettes\nStopwatch\nCamera on a stand for photographs at fixed times',
    critical:
      'Both liquids at 34 °C before they meet.\nThe ratio: pick one, justify it, keep it. 1:1 and 2:1 formulation to fluid are both used. The nose is closer to a thin film meeting a thin film, so a lower fluid volume is arguably more realistic — say which you chose and why.\nThe grading scale written down before you start.\nThe same observer for a whole series.',
    steps: GELCAP_STEPS,
    acceptance:
      'Gelation within 30 s of contact at 34 °C.\nGrade 3 or 4 on the written scale.\nGel intact at 3 h and still present, though softened, at 6 h.\nTriplicates give the same grade and gelation times within 5 s.\nFormulation with water clearly does not gel, confirming the ionic mechanism.\nPlacebo behaves as the drug-loaded formulation, or the difference is explained.',
    calculations:
      'Gelation time: mean and standard deviation of three determinations, in seconds.\n\nGel residence time: the time at which the gel first fails the tilt test.\n\nFor an ordinal grade, use a non-parametric test — Kruskal-Wallis — or simply tabulate and discuss. Running ANOVA on a 0–5 grade as if it were continuous is a statistical error examiners notice.',
    safety: 'Standard precautions; the bath is hot. If you use a dye, check it is not a sensitiser and does not absorb at your analytical wavelength.',
    troubleshooting:
      'No gelation at all — check the fluid first. Weigh fresh calcium chloride dihydrate and make new fluid; deliquesced reagent is the usual cause. Then check the gellan concentration in the batch record.\n\nGelation is instant but the gel breaks into pieces — too concentrated, or the formulation was added to the fluid rather than the fluid to it. Add the fluid gently down the wall.\n\nThe gel dissolves within minutes — gellan too low. Raise it in small steps and retest. Also confirm the simulated fluid is not more dilute than intended.\n\nTwo observers grade differently — the scale is not written clearly enough. Rewrite it with your own photographs as the references, and have one person grade a whole series.\n\nIt gels with water as readily as with nasal fluid — see step 7. Something other than ionic crosslinking is thickening it. Check the gellan hydration and whether anything cationic has contaminated the batch.\n\nGelation is slower with DDM in the formulation — possible; a surfactant can interfere with helix association. Compare with and without, report it, and raise the gellan to compensate if needed.',
    otherRefs:
      'Robinson, T.E. et al. (2021), Low acyl gellan to improve sprayability and mucoadhesion\nMahdi, M.H. et al. (2015), Mucoadhesive sprayable gellan gum fluid gels',
    notes:
      'Photograph everything. A row of photographs at 0, 10, 30 and 60 s across four formulations makes a figure that explains the whole formulation argument at a glance, and costs nothing but discipline.',
  },
];

export const STABILITY: ProcedureTemplate[] = [
  {
    id: 'stability',
    name: 'Stability study under ICH conditions',
    stage: 'Stability',
    summary: 'Six months of storage, a stability-indicating assay, and the shelf life that comes out of it.',
    basedOn:
      'ICH Q1A(R2) (2003), Stability testing of new drug substances and products — the storage conditions, time points and the definition of significant change\nICH Q2(R2) (2023), Validation of analytical procedures — the stability-indicating assay has to be validated before this starts\nICH Q14 (2023), Analytical procedure development\nUSP-NF monograph, Sumatriptan Nasal Spray (DOI 10.31003/USPNF_M80107_07_01) — the compendial limits the product is judged against\nKopongpanich, P. et al. (2025), Evaluation of physical properties and the stability of nasal spray devices — the in-use and device-related part\nGadziński, P. et al. (2022) and Sipos, B. et al. (2025) — stability behaviour reported for gellan in situ gels',
    duration: 'Six months of real time, a day of testing at each point',
    objective:
      'To establish whether the formulation holds its drug content, pH, viscosity, gelling behaviour, appearance and microbiological quality over six months at long-term and accelerated conditions, and from that to propose a shelf life and storage statement.',
    scope:
      'The final optimised formulation, in the final container and closure, at 25 °C/60 % relative humidity and 40 °C/75 % relative humidity, with 5 °C as a supporting condition. Three batches if you can make them; one, clearly stated, if you cannot.\n\nStart this as early as you possibly can. Six months of real time cannot be compressed, and a thesis submitted before the six-month point can only report what has accrued. If the timetable allows only three months, start three batches at month zero anyway and report three months with the rest to follow.',
    materials:
      'Three batches of the final formulation, in the final container and closure\nSimulated nasal fluid, buffers, reagents for the assay\nRelated-substance standards, if available, for the stability-indicating method',
    equipment:
      'Stability chambers at 25 °C/60 % RH and 40 °C/75 % RH, calibrated and monitored, with alarms\nRefrigerator at 5 °C, monitored\nHPLC with the validated stability-indicating method\npH meter, viscometer or rheometer, the spray device, balance\nMicrobiological facilities for total aerobic count and absence of specified organisms',
    critical:
      'A stability-indicating assay. A plain ultraviolet method cannot distinguish sumatriptan from its degradation products, so an assay that stays at 100 % proves nothing. Validate the HPLC method with forced degradation first; see the assay procedure.\nThe final container. Stability in a glass vial does not predict stability in the plastic spray bottle that is the real product.\nChambers monitored and the records kept. A chamber excursion that is only discovered at month six invalidates the study.\nEnough sample at each point for every test, with retains. Work out the volume per time point before filling, and add a margin.\nTime zero measured properly. Everything is compared with it.',
    steps: STAB_STEPS,
    acceptance:
      'Assay within 90–110 % of label at every point, or within the compendial limits for the sumatriptan nasal spray monograph.\nNo single degradation product above its identification or qualification limit; total degradation products within the stated limit.\npH within ±0.5 units of time zero and inside the nasal tolerance range.\nLow-shear viscosity within ±20 % of time zero.\nGelation still occurs on contact with simulated nasal fluid, with gel strength within the agreed band.\nShot weight within ±10 % of time zero.\nAppearance unchanged: clear, colourless, free of particles.\nMicrobiological quality within the limits for a nasal preparation throughout, in-use period included.',
    calculations:
      'Change from time zero (%) = (value at t − value at 0) / value at 0 × 100.\n\nDegradation rate: fit ln(assay) against time for first-order loss, or assay against time for zero-order, and take whichever fits better.\n\nActivation energy from the Arrhenius relationship across the 5 °C, 25 °C and 40 °C sets, where enough degradation occurs to fit one.\n\nShelf life: the time at which the lower one-sided 95 % confidence bound on the regression of assay against time meets the 90 % limit (ICH Q1E).\n\nAnalysis → Statistics bench does the regression and the confidence bound.',
    safety:
      'Stability chambers run hot and humid: care when opening, and never leave the door open.\nForced degradation uses concentrated acid, alkali and hydrogen peroxide — fume hood, goggles, gloves.\nMicrobiological work in the appropriate containment, cultures autoclaved before disposal.\nLabel every unit unambiguously. A mislabelled stability sample is worse than no sample.',
    troubleshooting:
      'The assay does not move at all over six months at 40 °C — suspicious rather than reassuring. Either the drug really is very stable, which sumatriptan largely is, or the method is not stability indicating. Go back to the forced degradation results and check that it separates the degradation products.\n\nViscosity falls steadily while the assay holds — gellan hydrolysis, the characteristic failure of this dosage form. Check whether gelation on simulated nasal fluid still passes. Consider pH, which drives the rate, and whether a lower storage temperature is needed.\n\nThe product gels in the bottle during storage — cation ingress from the container, or the mannitol or water not being as cation-free as assumed. Assay the water and excipients for calcium, and test the container by storing in glass alongside.\n\nParticles appear — microbial growth in a preservative-free product, or drug or polymer coming out of solution. Look under a microscope and plate it before guessing.\n\npH drifts down — gellan hydrolysis releasing acidic groups, or dissolved carbon dioxide. Consider a low-level non-ionic buffer, and check headspace.\n\nMicrobiological failure in the in-use study — expected risk for a preservative-free multi-dose product. The answers are a shorter in-use period, a single-dose device, or a preservative-free tip-seal device. Do not reach for benzalkonium chloride; it would gel the gellan and harm the cilia, which is why it was excluded in the first place.\n\nA chamber failed and no one noticed — report the excursion with its duration and magnitude. Hidden excursions found later are far more damaging than reported ones.\n\nThe thesis is due before six months — present what you have with the elapsed time stated, and say the study continues. Three honest months beat six invented ones.',
    otherRefs:
      'ICH Q1B (1996), Photostability testing\nICH Q1E (2003), Evaluation of stability data\nICH Q8(R2) (2009), Pharmaceutical development\nUSP, Sumatriptan Succinate monograph (USPNF_M80104)',
    notes:
      'Fill the stability batches as soon as the formulation is fixed, even before the evaluation work is finished. Every week of delay is a week off the end of the study, and this is the one experiment that cannot be rushed at the end.',
  },
];

export const MICROBIOLOGY: ProcedureTemplate[] = [
  {
    id: 'preservative',
    name: 'Preservative efficacy and microbial limits',
    stage: 'Stability',
    summary:
      'The month-long challenge test, the limits on the product as made, and the reason benzalkonium chloride is wrong for this formulation.',
    basedOn:
      'ICH Q1A(R2) (2003), Stability testing of new drug substances and products - microbiological quality as an attribute followed through storage\nDreiss, C.A. (2025) and Cunha, R.L. (2011) - the cation-driven gelation of gellan that rules every cationic preservative out\nDiryak, R. et al. (2018) - gellan gelation triggered by added cations, the mechanism a cationic preservative would set off in the bottle\nForbes, B. et al. (2025) and Popp, A. (2022) - the ciliary toxicity that makes benzalkonium chloride wrong here a second time',
    duration: 'A month of real time per challenge test, plus the preparation before it',
    objective:
      'To establish whether the formulation, as it will be supplied, stays within its microbiological limits through manufacture, storage and use; and, where it is a preserved multi-dose product, whether the preservative system meets the acceptance criteria of the pharmacopoeial chapter the laboratory follows.',
    scope:
      'The final formulation in the final container and closure, used as a patient would use it. Both arms matter: the challenge test on a deliberately inoculated product, and the limits on the product as actually made.\n\nIf the product is single-dose, the challenge test does not apply and should be said not to apply, with the reason. The limits still do.',
    materials:
      'The final formulation, enough for every time point plus spares\nPlacebo, with and without the preservative, for the compatibility work\nThe challenge strains the chapter names, from a recognised culture collection, with reference numbers\nMedia, diluents and a validated neutraliser\nSterile saline or buffer for the suspensions',
    equipment:
      'Microbiological containment appropriate to the organisms\nIncubators at the temperatures the chapter specifies, monitored\nAutoclave, colony counter, calibrated pipettes\nSomewhere at the storage temperature the chapter specifies, for the challenge containers',
    critical:
      'NO CATIONIC PRESERVATIVE. Low-acyl gellan gels on cations, which is the mechanism this whole formulation depends on. Benzalkonium chloride, the usual nasal preservative, is a quaternary ammonium cation: it would gel the product in the bottle. It is also the most cited cause of ciliary damage in nasal preparations. It is wrong here twice over, and the thesis should say so rather than leave the omission unexplained.\nThe recovery method, validated before the test. Without it a low count means either that the preservative killed the organism or that it stopped it growing on the plate, and the test cannot tell those apart.\nThe recovered inoculum inside the range the chapter requires. Outside it the test is invalid, however good the reductions look.\nCompatibility before efficacy. Establish that the preservative does not change pH, viscosity, gelation or the assay before spending a month on whether it works.\nThe in-use test. It is the one that fails, and it is the one a reviewer will look for.',
    steps: MICRO_STEPS,
    acceptance:
      'The log reductions required by the chapter your laboratory follows, at the days it specifies, for bacteria and for yeasts and moulds. THESE ARE NOT REPRODUCED HERE: copy them from your own current copy, enter them in the Microbiology field, and record the pharmacopoeia, chapter, category and edition.\nThe recovered inoculum inside the range the chapter requires, commonly between 100,000 and 1,000,000 CFU per millilitre.\nTotal aerobic microbial count and total yeasts and moulds within the limits for a nasal preparation, interpreted as powers of ten.\nAbsence of the organisms the chapter specifies for this route.\nMicrobiological quality held through the stability study and through the in-use period.',
    calculations:
      'Log reduction = log10(count recovered at time zero) - log10(count at the time point).\n\nWhere nothing grew, the reduction is AT LEAST log10(inoculum) - log10(limit of detection), and must be written with a greater-than-or-equal sign. There is no logarithm of zero.\n\n"No increase" is measured against the previous sampling point, not against the inoculum - except at the first sampling point, where the inoculum is the baseline. Chapters allow a small drift, commonly half a log, because plate counts scatter.\n\nCFU per millilitre = colonies x dilution / millilitres plated.\n\nAnalysis then Microbiology does all of this, and the Microbiology field keeps it with the entry.',
    safety:
      'Work at the containment level the organisms require, in the designated area, never at the formulation bench.\nAutoclave every culture, plate and contaminated item before disposal.\nSpore suspensions of moulds are an inhalation hazard; handle them in a cabinet.\nNeutralisers and some preservatives are irritant; gloves and eye protection.\nLabel every challenge container unambiguously. A mislabelled container at day 14 cannot be recovered.',
    troubleshooting:
      'The product thickened or gelled after the preservative was added - the preservative is cationic, or the salt form of it is. Go back and check. This is the predictable failure of this formulation and the reason for step two.\n\nThe recovered inoculum is below the required range - the inoculum was diluted by too large a volume of suspension, the product killed the organisms before the first count, or the suspension count was wrong. Count the suspension again and keep the added volume small.\n\nRecovery from the neutralised product is much lower than from buffer - the neutraliser is not working. Change it, or dilute further, and validate again. Do not proceed; a result from an unvalidated recovery method means nothing.\n\nRecovery from neutraliser alone is low - the neutraliser is itself toxic to the organism. Try a different one.\n\nCounts fell and then rose again at the last time point - the preservative has been consumed, or the organism has adapted. The app marks this as a failure, and it is worth investigating rather than dismissing as scatter: it is a real and reported phenomenon.\n\nEvery plate is overgrown, or every plate is empty - the dilution series was wrong. Plate at least two dilutions at every time point so that one of them is readable.\n\nThe product passes everything and then fails the in-use test - the expected outcome for a preservative-free multi-dose aqueous product. Report it. The answers are a shorter in-use period, a single-dose device, or a tip-seal device; not a cationic preservative.\n\nThe microbial limits fail on the product as made - look at the gellan first. It is a fermentation product and carries a bioburden of its own. Then look at the water.\n\nNo microbiological facilities are available - say so, scope the chapter out explicitly, and state it as a limitation. An unperformed test declared is a limitation; an unperformed test implied is a hole.',
    otherRefs:
      'ICH Q1A(R2) (2003), Stability testing - microbiological quality through storage\nICH Q8(R2) (2009), Pharmaceutical development - the preservative as part of the control strategy\nYour library: the gellan cation-sensitivity papers, and the ciliotoxicity papers on benzalkonium chloride',
    notes:
      'The acceptance criteria are deliberately absent from this procedure. An authoritative current copy of the pharmacopoeial chapter could not be consulted while it was written, and a compendial limit with nothing behind it is worse in a thesis than no limit at all. Copy them from your own current copy, record which chapter and edition, and the app will judge against them.\n\nDo step two before you do anything else in this procedure. Thirty minutes of reading there prevents the single most expensive mistake available in this formulation, which is discovering at month two that the preservative has been slowly gelling the product in the bottle.',
  },
];

export const QUALITY: ProcedureTemplate[] = [
  {
    id: 'qbd-risk',
    name: 'Quality by Design: QTPP, critical quality attributes and risk assessment',
    stage: 'Quality by Design',
    summary: 'The framework that ties every experiment above to a quality target. Do this first, not last.',
    basedOn:
      'ICH Q8(R2) (2009), Pharmaceutical development — QTPP, critical quality attributes, design space and control strategy\nICH Q9(R1) (2023), Quality risk management — the Ishikawa and failure mode and effects analysis methods used below\nYu, L.X. et al. (2014), Understanding pharmaceutical quality by design — the worked logic from QTPP through to control strategy\nBakhrushina, E.O. et al. (2024), Implementation of the quality by design approach in the development of in situ systems — QbD applied to this exact dosage form\nICH Q14 (2023), Analytical procedure development — the analytical side of the same framework\nGarg, A. and Lavania, K. (2024) and Sipos, B. et al. (2025) — design-of-experiments optimisation of gellan in situ gels',
    duration: 'Two or three working sessions, revisited throughout the project',
    objective:
      'To define the quality target product profile for the intranasal sumatriptan in situ gel, identify its critical quality attributes, rank the material attributes and process parameters by risk, and from that ranking decide which factors enter the design of experiments and which are fixed.',
    scope:
      'The whole project. This procedure produces the document that explains why the design of experiments studies the factors it studies, and it is what turns a collection of experiments into a development programme.\n\nThe order matters. Do this before the design of experiments, not as a retrospective justification afterwards. A risk assessment written after the results are known fools nobody, least of all an examiner.',
    materials:
      'Your reference library\nThe USP sumatriptan nasal spray monograph, for the compendial attributes\nAny preliminary or literature data on the formulation',
    equipment: 'The QbD section of this app, and the Risk tools inside it. Paper and a wall are also entirely adequate for the first pass.',
    critical:
      'Write the QTPP in measurable terms. "Good bioavailability" is not a target; "absolute bioavailability of at least 15 % in the rat model" is.\nSeparate attributes of the product (critical quality attributes) from things you control (material attributes and process parameters). Confusing the two is the commonest error in a student QbD chapter.\nScore risk against evidence, with the reference recorded for each score. An unreferenced score is an opinion.\nRe-score after the experiments. The whole point is that risk falls as knowledge grows; show the before and after.\nKeep it honest. A risk assessment in which everything conveniently comes out low is not a risk assessment.',
    steps: QBD_STEPS,
    acceptance:
      'Every QTPP row measurable and referenced.\nEvery critical quality attribute has a numeric target and range, with a reference, agreed before the experiments.\nThe Ishikawa diagram covers all six cause groups.\nEvery failure mode and effects analysis score has a recorded justification, and the scale is defined in writing.\nThe design-of-experiments factors are the highest-ranked controllable risks, demonstrably so.\nRisk re-scored after the experiments, with the controls that lowered it named.\nA design space stated with the confidence level, not a single optimum point.',
    calculations:
      'Risk priority number = severity × occurrence × detectability. Define each scale in writing; a number from an undefined scale means nothing.\n\nRisk reduction (%) = (initial RPN − final RPN) / initial RPN × 100.\n\nDesign space: the overlaid region of the response surfaces in which every critical quality attribute meets its criterion. Use DoE → Response surface and the overlay plot; quote the confidence level.\n\nQbD → Risk tools does the ranking, the before-and-after comparison and the risk-reduction percentages.',
    safety:
      'No laboratory hazard. The hazard here is a different one: an assessment written to justify decisions already taken. Date the assessment, record the evidence for every score, and do not revise history.',
    troubleshooting:
      'Everything scores as high risk — the scale is too coarse or the scoring is too cautious. Define each level with a concrete description and re-score relative to each other rather than in absolute terms.\n\nEverything scores as low risk — the assessment has been written backwards from the results. Involve someone who did not do the experiments.\n\nThe QTPP is a list of adjectives — rewrite each row with a number, a unit and a reference. If a target cannot be measured, it cannot be a target.\n\nThe factors in the design of experiments do not match the top of the risk ranking — either the ranking is wrong or the factor choice is. Resolve it in writing and date the resolution; do not leave the contradiction in the thesis.\n\nThe critical quality attributes and the process parameters are muddled together — go back and sort them. An attribute is something you measure on the product; a parameter is something you set. Gel strength is an attribute; gellan concentration is a material attribute you control.\n\nThe design space turns out to be a single point — then there is no design space, only an optimum. Say so, and report the ranges you explored and the confidence interval around the optimum.\n\nNo time to do this properly — do the QTPP and the critical quality attributes at minimum. Those two tables alone lift a thesis from data collection to development, and they take an afternoon.',
    otherRefs:
      'ICH Q10 (2008), Pharmaceutical quality system\nFDA guidance (2020), Nasal spray and inhalation solution, suspension and spray drug products\nEMA guideline (2006), Pharmaceutical quality of inhalation and nasal products\nTrows, S. et al. (2014), Analytical challenges and regulatory requirements for nasal drug products',
    notes:
      'Do this in the first month of the project. It takes two sessions, it decides what every later experiment is for, and it is the part of the thesis most likely to impress an examiner from industry.\n\nThe before-and-after risk table and the overlay plot of the design space are the two figures to aim for. Everything in this procedure exists to produce those two.',
  },
];

/** The order procedures appear in, which follows the order you would run them. */
const ORDER = [
  'identity',
  'uv-assay',
  'hplc-assay',
  'ph-solubility',
  'compatibility',
  'snf',
  'ddm',
  'gellan-only',
  'gel-screening',
  'incorporation',
  'drug-loading',
  'gellan-gel',
  'physical-checks',
  'sol-gel',
  'gelling-capacity',
  'rheology',
  'mucoadhesion',
  'release',
  'permeation',
  'ciliotoxicity',
  'spray',
  'cast',
  'invivo',
  'stability',
  'qbd-risk',
];

export function allProcedures(): ProcedureTemplate[] {
  const all = [...PREFORMULATION, ...FORMULATION, ...EVALUATION, ...STABILITY, ...MICROBIOLOGY, ...QUALITY];
  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i === -1 ? ORDER.length : i;
  };
  return [...all].sort((a, b) => rank(a.id) - rank(b.id));
}

export const STAGE_ORDER: ProcedureStage[] = [
  'Preformulation',
  'Formulation',
  'Evaluation',
  'Stability',
  'Quality by Design',
];

const today = () => new Date().toISOString().slice(0, 10);

/** Turn a written procedure into a record the Experimental steps section can hold. */
export function procedureRecord(t: ProcedureTemplate): Rec {
  const now = Date.now();
  return {
    id: newId(),
    col: PROCEDURE_SECTION.id,
    createdAt: now,
    updatedAt: now,
    data: {
      name: t.name,
      stage: t.stage,
      version: 'v1.0 draft',
      date: today(),
      status: 'Draft',
      basedOn: t.basedOn,
      otherRefs: t.otherRefs,
      objective: t.objective,
      scope: t.scope,
      materials: t.materials,
      equipment: t.equipment,
      critical: t.critical,
      steps: { type: 'steps', rows: t.steps.map((x) => ({ ...x })) },
      acceptance: t.acceptance,
      calculations: t.calculations,
      safety: t.safety,
      troubleshooting: t.troubleshooting,
      notes: `${t.notes}\n\n---\n${DRAFT_NOTE}`,
    },
  };
}
