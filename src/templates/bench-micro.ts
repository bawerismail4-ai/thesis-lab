// Preservative efficacy and microbial limits, as a bench walkthrough.
//
// This one has a sting in it that is specific to this product, and it is the
// most useful thing in the file: the preservative your supervisor will suggest
// first is the one that will ruin your formulation.

import type { Step } from '../calc/steps';
import { b } from './bench';
import {
  MICRO_CHARGE,
  MICRO_COMPAT,
  MICRO_COUNTS,
  MICRO_CRITERIA,
  MICRO_INOCULUM,
  MICRO_IN_USE,
  MICRO_LIMITS,
  MICRO_NEEDED,
  MICRO_ORGANISMS,
  MICRO_RECOVERY,
} from './captures';

export const MICRO_STEPS: Step[] = [
  b({
    do: 'Decide whether you need a preservative at all, before you test one',
    logs: MICRO_NEEDED,
    time: '1 hour, with your supervisor',
    needs: [
      'The container and closure you intend to use',
      'How the product will be used: how many doses, over how many days',
      'The quality target product profile from the QbD work',
    ],
    how: [
      'Write down the in-use period: how long one bottle stays in use after first opening.',
      'A single-dose or unit-dose device needs no preservative. A multi-dose aqueous device, opened and re-closed over days or weeks, almost always does.',
      'Decide which you are developing, and write the decision down with its reason. This belongs in the thesis.',
      'If it is multi-dose, go on to the next step. If it is single-dose, you still do microbial limits, but not the preservative challenge.',
    ],
    watch:
      'This is a decision, not a detail. A multi-dose preservative-free aqueous nasal product is a real thing, but it needs a tip-seal or filtered-vent device that keeps organisms out mechanically, and that device has to be part of the product from the start. It cannot be added at the end.',
    tip: 'A single-dose device makes the microbiology easy and the dose uniformity harder, because a single-dose device cannot be primed. Neither choice is free; make it deliberately.',
    gate: 'A written decision: single-dose, preservative-free multi-dose with a protective device, or preserved multi-dose.',
    critical: true,
  }),
  b({
    do: 'Rule out every cationic preservative, and understand why',
    logs: MICRO_CHARGE,
    time: '30 min of reading, and it saves weeks',
    needs: ['The list of preservatives used in nasal products', 'Your gelation results from the screening'],
    how: [
      'Write out the candidates and mark each one as cationic, anionic or non-ionic.',
      'Cross out every cationic one. Benzalkonium chloride is the usual nasal preservative and it is a quaternary ammonium cation.',
      'Keep the non-ionic candidates as your working list: the parabens, phenylethyl alcohol, benzyl alcohol, chlorobutanol.',
      'Note that chelating agents such as edetate work the opposite way here: they sequester cations and would hold your gelation back.',
      'Record the reasoning in the thesis. An examiner who knows nasal products will expect benzalkonium chloride and will ask why it is absent.',
    ],
    watch:
      'Low-acyl gellan gels on contact with cations, and gels hardest on divalent ones. That is the whole mechanism your formulation depends on. Putting a cationic preservative into the bottle means putting a gelling agent into the bottle: the product will thicken or gel in storage, the spray will fail, and the shelf life will be short. Benzalkonium chloride is also the single most cited cause of ciliary damage in nasal preparations, so it is wrong twice over for this product.',
    tip: 'Try it once, deliberately, on 5 mL of placebo gellan solution, and photograph what happens. One tube of thickened gel is a more convincing figure in a thesis than a paragraph of citation, and it costs you an afternoon.',
    gate: 'A shortlist of non-ionic candidates, and a written reason for excluding the cationic ones.',
    critical: true,
  }),
  b({
    do: 'Check the preservative does not break the formulation before testing whether it works',
    logs: MICRO_COMPAT,
    time: 'A day, plus a week of watching',
    needs: [
      'Placebo and drug-loaded gel with the preservative at the intended concentration',
      'The same without it, as the control',
      'Simulated nasal fluid',
      'The viscometer or rheometer, the pH meter, the spray device',
    ],
    how: [
      'Make both, side by side, from the same gellan stock.',
      'Measure pH, appearance, low-shear viscosity and gelation on simulated nasal fluid on both, on day 0.',
      'Store at 25 °C and repeat at day 7.',
      'Run the drug assay on both: some preservatives interfere with the chromatography, and you need to know now rather than at month three.',
      'Only if everything matches the control do you go on to the challenge test.',
    ],
    watch:
      'Testing whether a preservative kills organisms before testing whether it ruins the gel wastes a month. The order matters: compatibility first, efficacy second.',
    tip: 'Include the preservative in the forced-degradation work on the assay as well. If it co-elutes with sumatriptan or with a degradation product, the stability-indicating method is no longer stability indicating.',
    gate: 'Preservative-containing formulation matching the control on pH, viscosity, gelation and assay.',
    critical: true,
  }),
  b({
    do: 'Copy the acceptance criteria out of the chapter your laboratory follows',
    logs: MICRO_CRITERIA,
    time: '30 min',
    needs: [
      'Your own current copy of the pharmacopoeial chapter on antimicrobial preservation',
      'The product category your preparation falls into',
    ],
    how: [
      'Find the category that covers a non-sterile aqueous nasal preparation, and read it rather than assuming.',
      'Copy the required log reductions, the days they must be met by, and what is required at the final time point, for bacteria and for yeasts and moulds separately.',
      'Write down which pharmacopoeia, which chapter, which category and which edition or revision.',
      'Enter them into the Microbiology field in the app. The app does the judging but deliberately does not supply the numbers.',
    ],
    watch:
      'These criteria differ between pharmacopoeias, between categories within one pharmacopoeia, and between revisions of the same chapter. A log reduction quoted from a textbook, a website or a previous thesis is not a source. Quote the chapter you actually used, with its edition.',
    tip: 'Some pharmacopoeias give two sets of criteria, a stricter and a more lenient one, and expect you to justify which you applied. If yours does, say which you chose and why, in the thesis, before anyone asks.',
    gate: 'The criteria written down with their source, and entered in the app.',
    critical: true,
  }),
  b({
    do: 'Prepare and standardise the challenge organisms',
    logs: MICRO_ORGANISMS,
    time: 'Several days of culture work',
    needs: [
      'The strains the chapter names, from a recognised culture collection, with their reference numbers',
      'Appropriate media, incubators and containment',
      'Sterile saline or buffer for the suspensions',
      'A way of counting the suspension: plate counts, or a calibrated turbidity method',
    ],
    how: [
      'Grow each organism under the conditions the chapter specifies, and no more passages than it allows.',
      'Harvest, wash and suspend each one.',
      'Count each suspension, so you know its concentration before you use it, rather than afterwards.',
      'Keep the volume of suspension added to the product small — a loose rule is not more than one part in a hundred, so the product is not diluted into a different formulation.',
    ],
    watch:
      'Passaging a strain repeatedly changes it. The chapter limits the number of passages from the reference culture for a reason, and a study run on an over-passaged strain is not comparable to anybody else\u2019s.',
    tip: 'Moulds are harvested as spores, not as mycelium, and the suspension needs a wetting agent to stop the spores clumping. A clumped spore suspension gives a count that is wrong in a way no arithmetic can fix.',
    gate: 'Each organism suspended and counted, with the count recorded.',
    critical: true,
  }),
  b({
    do: 'Validate the recovery method before the test, not after it',
    logs: MICRO_RECOVERY,
    time: 'A day',
    needs: [
      'The product, with and without preservative',
      'A neutraliser or a dilution scheme',
      'A low inoculum of each organism, around 100 CFU',
    ],
    how: [
      'Add a low count of each organism to the product that has already been neutralised or diluted.',
      'Plate it and compare the count with the same inoculum in buffer alone.',
      'Recovery should be comparable; the chapter will say what comparable means.',
      'If it is not, change the neutraliser or the dilution until it is, and record what you changed.',
    ],
    watch:
      'This is the step most often skipped and the one that most often invalidates a thesis chapter. Without it, a low count from the product means one of two completely different things: the preservative killed the organism, or the preservative came through onto the plate and stopped it growing there. The test cannot tell those apart, and neither can you.',
    tip: 'For parabens the usual neutraliser is a non-ionic surfactant with lecithin. Whatever you use, show it is not itself toxic to the organisms by plating the organisms in neutraliser alone.',
    gate: 'Recovery from neutralised product comparable to recovery from buffer, for every organism.',
    critical: true,
  }),
  b({
    do: 'Inoculate the product and count what actually went in',
    logs: MICRO_INOCULUM,
    time: 'Half a day',
    needs: [
      'The final formulation in its final container, enough for every time point plus spares',
      'The standardised suspensions',
      'Plates and diluents for the time-zero count',
    ],
    how: [
      'Inoculate each container with one organism. Never mix organisms in one container.',
      'Mix it in thoroughly — a gelling polymer solution is viscous, and an unmixed inoculum sits as a layer.',
      'Immediately take a sample and count it. This is the number every reduction is measured from.',
      'Store at the temperature the chapter specifies, protected from light, and leave them alone between time points.',
    ],
    watch:
      'The count you recover at time zero is the number that matters, not the count you aimed for. The chapter requires it to fall in a stated range, commonly between 100,000 and 1,000,000 CFU per millilitre; outside it the test is invalid however good the reductions look, and the app will tell you so.',
    tip: 'Prepare one extra container per organism. A dropped container at day 14 ends that arm of the study, and you cannot start it again in parallel.',
    gate: 'A recovered inoculum inside the required range, recorded for every organism.',
    critical: true,
  }),
  b({
    do: 'Count at each time point, and write down what you see as well as what you count',
    logs: MICRO_COUNTS,
    time: '2 hours per time point, over a month',
    needs: ['Plates, diluents, neutraliser', 'The containers', 'The app open at the Microbiology field'],
    how: [
      'Sample, neutralise or dilute, and plate in the countable range — plate at least two dilutions, because you cannot know in advance which will be readable.',
      'Count only plates inside the countable range for the method. The app flags one that is outside.',
      'Where nothing grows, record it as nothing grown and record the limit of detection, not as a count of zero.',
      'Note the appearance of the product itself at each point: cloudiness, a film, a smell, separation.',
      'Enter the counts in the app as you go, not from a notebook three weeks later.',
    ],
    watch:
      'Nothing grown is not a count of zero. There is no logarithm of zero, and a spreadsheet asked for one will either error or produce something meaningless. The honest statement is that the count fell below the limit of detection and the reduction was AT LEAST so many logs, written with a greater-than-or-equal sign. The app does this for you and carries the sign through to the thesis table.',
    tip: 'Photograph the containers at each time point beside a label with the day on it. Visible growth in a preserved product is a result, and a photograph of it is worth more than the sentence describing it.',
    gate: 'A count or a below-detection result at every scheduled day, for every organism.',
    critical: true,
  }),
  b({
    do: 'Run the microbial limits on the product as made',
    logs: MICRO_LIMITS,
    time: 'A day, plus incubation',
    needs: ['Product from the batches as manufactured, not inoculated', 'Media for total counts and for the specified organisms'],
    how: [
      'Determine the total aerobic microbial count and the total combined yeasts and moulds.',
      'Test for absence of the organisms the chapter names for a nasal preparation.',
      'Apply the limits for the route of administration, and record which chapter they came from.',
      'Repeat on the stability batches at each stability time point.',
    ],
    watch:
      'Compendial limits are set as powers of ten and are interpreted that way: a limit of 10\u00b2 CFU means a maximum acceptable count of 200, because the result is read to the nearest power of ten. A count of 150 against a limit of 100 is therefore not a failure, and a thesis reporting it as one has misread the chapter. The app applies the rule and says so.',
    tip: 'Test the water and the gellan separately once. Gellan is a fermentation product and arrives with a bioburden of its own; if your limits fail, that is the first place to look.',
    gate: 'Counts within the limits, and the specified organisms absent.',
  }),
  b({
    do: 'Run the in-use test, which is the one that fails',
    logs: MICRO_IN_USE,
    time: 'The in-use period, plus counting',
    needs: ['Filled devices', 'A realistic actuation schedule', 'Somewhere to keep them that resembles a bathroom shelf'],
    how: [
      'Use the device as a patient would: the stated number of actuations a day, for the whole in-use period, re-closing it each time.',
      'Handle it without gloves, as a patient would, rather than aseptically.',
      'At the end of the in-use period, run the microbial limits again.',
      'If you have the devices, run a set in parallel that is opened but never actuated, to separate contamination through the tip from contamination through the vent.',
    ],
    watch:
      'A preservative-free multi-dose aqueous product usually passes everything until the in-use test and fails there. That is the expected result, not a mistake you made, and reporting it honestly is better science than quietly shortening the in-use period until it passes.',
    tip: 'If it fails, the three real answers are a shorter in-use period, a single-dose device, or a tip-seal device that keeps organisms out mechanically. Reaching for benzalkonium chloride at this point would undo the formulation; see step two.',
    gate: 'A defensible in-use period, supported by the data rather than chosen.',
    critical: true,
  }),
];
