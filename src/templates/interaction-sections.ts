/**
 * Three subsections that answer questions nothing else in the app asks:
 * whether the drug and the polymer bind each other, whether the container
 * takes the drug out of solution, and how both solubility and stability move
 * with pH.
 *
 * All three are cheap, all three are ordinary preformulation, and all three
 * change how later results must be read. The binding one in particular may
 * be the most consequential: if a fraction of the drug is held on the
 * polymer, then the content assay and the release profile are both measuring
 * something other than what they appear to.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const date: FieldDef = { id: 'date', label: 'Date', type: 'date' };
const photos: FieldDef = { id: 'photos', label: 'Photographs', type: 'photos' };
const notes: FieldDef = { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' };
const refs: FieldDef = {
  id: 'reference',
  label: 'Reference followed',
  type: 'text',
  linkTo: 'library',
};

/** Drug against polymer: a cation against an anion. */
export const BINDING_SECTION: SectionSchema = {
  id: 'pre-binding',
  name: 'Drug\u2013gellan binding and release',
  icon: '🧲',
  group: 'Preformulation',
  description:
    'DOES THE DRUG STICK TO THE POLYMER, AND DOES THAT SLOW ITS RELEASE? A physical question, not a chemical one \u2014 nothing degrades here. For whether an excipient DESTROYS the drug over weeks, see Chemical compatibility: the 8-week stress study. Sumatriptan\u2019s tertiary amine has a pKa of 9.63, so at nasal pH it is protonated and positively charged. Deacetylated gellan gum is negatively charged through its free carboxylate groups \u2014 which is exactly why calcium gels it. A cation and a polyanion in one bottle will interact. No study of a small cationic drug with deacetylated gellan was found in the literature sweep for this app, so this is your own finding rather than a repetition: gellan\u2019s polyelectrolyte complexation is documented with chitosan, a polycation, not with drug molecules. If a real fraction of the drug is bound, your content assay and your release profile are both measuring something other than what they appear to.',
  titleField: 'label',
  dateField: 'date',
  showInProgress: true,
  order: 30.06,
  fields: [
    { id: 'label', label: 'What was tested', type: 'text', help: 'e.g. 0.4 % gellan against 28 mg/mL drug, pH 6.0' },
    date,
    { id: 'gellanPc', label: 'Gellan concentration', type: 'number', unit: '% w/v' },
    { id: 'drugConc', label: 'Drug concentration', type: 'number', unit: 'mg/mL' },
    { id: 'chargeRatio', label: 'Charge ratio, drug to carboxylate', type: 'number', help: 'Roughly how many drug cations there are per gellan carboxylate. Below one the polymer has charges to spare; above one the drug is in excess and free drug should rise. Say how you worked it out.' },
    { id: 'ph', label: 'pH of the mixture', type: 'replicates', help: 'The interaction is a charge effect, so it is a pH effect. Record the pH with every result.' },
    {
      id: 'visible',
      label: 'What happened on mixing',
      type: 'select',
      options: ['No change', 'Slight haze', 'Cloudy', 'Stringy complex or coacervate', 'Precipitate'],
      help: 'A stringy phase that forms on mixing a polycation with a polyanion is a polyelectrolyte complex, and it is visible to the eye. Photograph it.',
    },
    {
      id: 'method',
      label: 'How free drug was separated',
      type: 'select',
      options: ['Ultrafiltration', 'Equilibrium dialysis', 'Centrifugal filter', 'Ion-selective electrode', 'Not yet done'],
      help: 'Ultrafiltration is quickest; dialysis is slower but avoids concentration polarisation at the membrane. Whichever you use, run the drug alone through it first \u2014 membranes adsorb drug, and that loss would otherwise be reported as binding.',
    },
    {
      id: 'membraneBlank',
      label: 'Membrane checked with drug alone first',
      type: 'checkbox',
      help: 'Without this the experiment cannot tell binding from adsorption, and the two have completely different consequences.',
    },
    { id: 'freeDrug', label: 'Free drug measured', type: 'replicates', unit: 'mg/mL' },
    { id: 'totalDrug', label: 'Total drug in the sample', type: 'replicates', unit: 'mg/mL' },
    { id: 'boundPct', label: 'Bound fraction', type: 'number', unit: '%', dashboard: true, help: 'One minus free over total. Anything beyond a few per cent has to be carried into how the release data are interpreted, and said out loud in the thesis.' },
    {
      id: 'phSeries',
      label: 'Bound fraction against pH',
      type: 'series',
      xLabel: 'pH',
      unit: '% bound',
      help: 'The interaction should weaken as the pH falls and the carboxylates protonate. Showing that switch is what proves the effect is electrostatic rather than something else, and it is a figure for the thesis.',
    },
    {
      id: 'drugTriggers',
      label: 'Does the drug itself trigger gelation?',
      type: 'select',
      options: ['No', 'Thickens slightly', 'Gels in the bottle', 'Not yet tested'],
      help: 'The drug is a cation and gellan gels with cations. A formulation that sets in its own bottle before it ever meets the nose has failed, and this is the cheapest possible test for it: add the drug to the sol and leave it.',
    },
    {
      id: 'releaseCompare',
      label: 'Release against a non-ionic control',
      type: 'longtext',
      help: 'Compare release from gellan with release from a non-ionic thickener at a matched viscosity. If gellan is slower, the difference is the binding, not the viscosity \u2014 and without the matched control you cannot separate the two.',
    },
    photos,
    notes,
    refs,
    {
      id: 'verdict',
      label: 'What you decided',
      type: 'select',
      options: ['No meaningful interaction', 'Binding to allow for in the analysis', 'Interaction changes the formulation', 'Incompatible as formulated'],
      dashboard: true,
    },
  ],
};

/** The bottle, the pump and what they take out of solution. */
export const CONTAINER_SECTION: SectionSchema = {
  id: 'pre-container',
  name: 'Container and device compatibility',
  icon: '🧴',
  group: 'Preformulation',
  description:
    'Whether the bottle and the pump take drug out of the formulation, put anything into it, or stop it gelling. Covered by the FDA nasal spray guidance, and genuinely easy to miss: the loss is invisible, it applies to every later assay, and a surfactant in the formulation changes what sticks. One record per material, always against a glass control.',
  titleField: 'material',
  dateField: 'date',
  showInProgress: true,
  order: 30.82,
  fields: [
    { id: 'material', label: 'Container or component', type: 'text', help: 'Bottle, actuator, dip tube, gasket \u2014 and the polymer each is made of, if the supplier will say' },
    date,
    { id: 'supplier', label: 'Supplier and part number', type: 'text' },
    { id: 'control', label: 'Control used', type: 'text', help: 'Type I glass, filled from the same batch on the same day. Without a control held alongside, a drop in assay cannot be told from the assay drifting.' },
    { id: 'condition', label: 'Storage condition', type: 'select', options: ['25 °C / 60 % RH', '40 °C / 75 % RH', '2 to 8 °C', 'Room, uncontrolled'], help: 'Forty degrees accelerates both adsorption and leaching, so it is the useful condition for a short study.' },
    {
      id: 'pulls',
      label: 'Assay and appearance over time',
      type: 'screening',
      help: 'One grid: a row per time point \u2014 0, 2 and 4 weeks is a reasonable set \u2014 with columns for assay in the container, assay in the glass control, appearance and pH. Everything is read as the difference between the container and the control.',
    },
    { id: 'adsorbed', label: 'Drug lost to the container', type: 'number', unit: '%', dashboard: true, help: 'Container assay against the glass control, as a percentage. Anything beyond a couple of per cent needs stating, because it is a dose the patient does not get and it grows as the bottle empties.' },
    { id: 'withSurfactant', label: 'Repeated with the enhancer present', type: 'checkbox', help: 'A surfactant changes what sticks to plastic, usually by reducing it. Testing the drug alone and using the result for the real formulation is a common and avoidable error.' },
    { id: 'appearance', label: 'Appearance after contact', type: 'text', help: 'Clouding, particles, anything shed from the component' },
    { id: 'gelUnchanged', label: 'Still gels after contact', type: 'select', options: ['Yes, unchanged', 'Weaker gel', 'No longer gels', 'Not tested'] },
    { id: 'leachables', label: 'Anything leached into the product', type: 'longtext', help: 'New peaks in the chromatogram or spectrum against the glass control, and anything the supplier declares. A full leachables study is beyond a thesis; saying what you looked for and what you found is not.' },
    { id: 'extractablesNote', label: 'What the supplier declares', type: 'text', help: 'Ask for the material specification. Much of this question is answered on paper before any sample is pulled.' },
    photos,
    notes,
    refs,
    { id: 'verdict', label: 'What you decided', type: 'select', options: ['Use this container', 'Use with the loss allowed for', 'Rejected', 'Needs more work'], dashboard: true },
  ],
};

/** How both solubility and stability move with pH. */
export const PH_SECTION: SectionSchema = {
  id: 'pre-ph',
  name: 'pH profile: solubility and stability',
  icon: '📉',
  group: 'Preformulation',
  description:
    'THE pH CURVES. How much dissolves, how much survives, and how much can cross, at each pH \u2014 so you can choose the formulation pH. Sumatriptan concentration answers a different question: how much dissolves in the media you will actually use, and whether the dose fits in a nasal volume. Solubility, stability and partition across the pH range, as curves rather than one value each. Sumatriptan brings its own acid-base chemistry \u2014 the succinate pKa values are 4.21 and 5.67, the tertiary amine 9.63 \u2014 so every one of those curves turns inside the range a nasal formulation can use. The pH you choose has to satisfy all three at once, and the point of this subsection is that their optima need not be in the same place: for a base, the pH that dissolves the most drug is usually the pH that lets the least of it cross. The partition coefficient is here, and nowhere else in the app, because for an ionisable drug it is a pH question.',
  titleField: 'label',
  dateField: 'date',
  showInProgress: true,
  order: 30.05,
  fields: [
    { id: 'label', label: 'What this run covers', type: 'text', help: 'e.g. pH 4 to 8 in steps of 0.5, at 25 °C' },
    date,
    { id: 'buffers', label: 'Buffers used at each pH', type: 'longtext', help: 'The buffer species and its strength at every point. Buffer species themselves affect solubility and can catalyse degradation, so changing species mid-curve puts a step in the data that looks like chemistry.' },
    { id: 'ionicStrength', label: 'Ionic strength held constant at', type: 'number', unit: 'M', help: 'Hold it constant or the curve confounds pH with salt \u2014 and with an ion-triggered polymer, salt is never neutral.' },
    { id: 'temperature', label: 'Temperature', type: 'number', unit: '°C' },
    {
      id: 'equilibriumPh',
      label: 'pH actually reached, against the pH aimed at',
      type: 'series',
      xLabel: 'pH aimed at',
      unit: 'pH measured',
      help: 'Dissolving a lot of the salt of a base shifts a weak buffer. The acceptance is within 0.3 units of nominal, and a curve plotted against the pH you intended rather than the pH you got is wrong at exactly the points where most drug dissolved.',
    },
    {
      id: 'solubilityCurve',
      label: 'Solubility against pH',
      type: 'series',
      xLabel: 'pH',
      unit: 'mg/mL',
      help: 'Equilibrium solubility at each pH, by the same shake-flask method as the Sumatriptan concentration subsection. Solubility of a basic drug falls as pH rises, and the free base is reported as very slightly soluble \u2014 0.1 to 1 mg/mL \u2014 so the top of the range is where precipitation waits.',
    },
    {
      id: 'stabilityCurve',
      label: 'Drug remaining against pH, after the hold',
      type: 'series',
      xLabel: 'pH',
      unit: '% remaining',
      help: 'Assay at each pH after a fixed time at a fixed temperature. This is the second curve, and it need not peak where solubility does.',
    },
    { id: 'holdDays', label: 'How long the stability samples were held', type: 'number', unit: 'days' },
    { id: 'holdTemp', label: 'At what temperature', type: 'number', unit: '°C', help: 'The published picture is that sumatriptan survives acid, base, oxidation and ultraviolet at ambient and degrades when those are applied at 90 °C, so expect a flat curve at room temperature. A flat curve is a result worth reporting, not a wasted experiment.' },
    {
      id: 'partitionMethod',
      label: 'How the partition coefficient was obtained',
      type: 'select',
      options: ['Shake-flask, octanol/water', 'HPLC retention', 'Calculated', 'Taken from the literature', 'Not determined'],
      help: 'Say which, because the three methods do not agree and a reader cannot tell them apart from the number alone. If you take it from the literature, put the paper in the references below rather than quoting a figure with no source.',
    },
    {
      id: 'logP',
      label: 'log P, the drug un-ionised',
      type: 'number',
      help: 'The octanol/water partition coefficient of the free base, which is a property of the molecule and does not move with pH. Sumatriptan is a hydrophilic base, so expect a low value: that is the reason a permeation enhancer is in this formulation at all, and the sentence that justifies the DDM belongs here.',
    },
    {
      id: 'logDCurve',
      label: 'log D against pH',
      type: 'series',
      xLabel: 'pH',
      unit: 'log D',
      help: 'The THIRD curve, and the one that matters for a nasal formulation. log P describes the free base; log D describes what is actually in your bottle, where most of the drug is ionised. For a base it falls as pH falls, so the pH that dissolves the most drug is usually the pH that lets the least of it cross — which is the compromise this whole subsection exists to make. Optional: one log D at the pH you choose is a defensible minimum.',
    },
    {
      id: 'partitionNote',
      label: 'What the partition number means for this formulation',
      type: 'longtext',
      help: 'One or two sentences, written while the curves are in front of you: how lipophilic the drug is at your chosen pH, what that implies for crossing the nasal mucosa unaided, and therefore what the enhancer has to do. This is the paragraph that links preformulation to the reason the formulation has DDM in it.',
    },
    { id: 'phMax', label: 'pH of best solubility', type: 'number' },
    { id: 'phStable', label: 'pH of best stability', type: 'number' },
    {
      id: 'chosen',
      label: 'pH chosen for the formulation',
      type: 'number',
      dashboard: true,
      help: 'And the reason, below. The marketed nasal spray sits at approximately 5.5 and the sumatriptan gellan precedent worked at 6.4 \u2014 but gellan needs to stay un-gelled in the bottle and the nose has its own tolerance, so this is a compromise you must be able to defend.',
    },
    { id: 'reason', label: 'Why that pH, in one or two sentences', type: 'longtext', help: 'Written now, while the curves are in front of you. This sentence goes straight into the thesis and into the Quality by Design justification.' },
    { id: 'gelAtChosen', label: 'Does it still gel at the chosen pH?', type: 'select', options: ['Yes', 'Weaker', 'No', 'Not tested'], help: 'Gellan is a polyacid, so its charge \u2014 and therefore its gelation \u2014 depends on pH. A pH chosen purely on drug grounds can quietly cost you the gel.' },
    photos,
    notes,
    refs,
    { id: 'verdict', label: 'What you decided', type: 'select', options: ['pH fixed, both curves satisfied', 'pH fixed, a compromise', 'No pH satisfies both', 'Needs more points'], dashboard: true },
  ],
};

/**
 * The last record of the chapter: what the preformulation work decided, in
 * one place, so the design of experiments starts from written numbers rather
 * than from memory of a conversation.
 *
 * Deliberately short. Everything here was measured somewhere else in the
 * chapter; this is the handover, and its value is that it is signed and dated
 * before the first design batch is made.
 */
export const HANDOVER_SECTION: SectionSchema = {
  id: 'pre-handover',
  name: 'Design factors and ranges',
  icon: '🎯',
  group: 'Preformulation',
  description:
    'NOT THE DECISION GATE. The gate judges each candidate formulation against the quality limits and decides which ones are made as batches; it answers WHICH. This answers WITH WHAT: the factor ranges and the fixed values the design of experiments will use, one record for the design as a whole rather than one for each candidate. The end of preformulation: the ranges and the fixed values the design of experiments will use, written down and dated before the first design batch is made. Every number here was measured elsewhere in this chapter \u2014 the point of collecting them is that a design built on remembered figures cannot be defended, and that fixing the ranges after seeing the results is the most common way a study stops being an experiment.',
  titleField: 'label',
  dateField: 'date',
  showInProgress: true,
  order: 31.5,
  fields: [
    { id: 'label', label: 'Which design this is for', type: 'text' },
    date,
    {
      id: 'gellanLow',
      label: 'Gellan, low level',
      type: 'number',
      unit: '% w/v',
      dashboard: true,
      help: 'The lowest rung that still gelled on contact with nasal fluid. Below this there is no product.',
    },
    {
      id: 'gellanHigh',
      label: 'Gellan, high level',
      type: 'number',
      unit: '% w/v',
      dashboard: true,
      help: 'The highest rung that still sprayed and had not gelled in the bottle. Above this there is no delivery.',
    },
    { id: 'gellanWhy', label: 'What set those two edges', type: 'longtext', help: 'Name the rung and the observation at each end, so a reader can go to that record. "Gelation failed at 0.2 %, sprayability failed at 0.8 %" is defensible; "0.2 to 0.8 % based on preliminary work" is not.' },
    { id: 'drugConc', label: 'Drug concentration fixed at', type: 'number', unit: 'mg/mL', help: 'Fixed rather than varied, if the dose is fixed. State which basis \u2014 base or succinate \u2014 because the two differ by a factor of 1.4 and confusing them is a forty per cent dose error.' },
    { id: 'drugBasis', label: 'On which basis', type: 'select', options: ['As the free base', 'As the succinate salt'] },
    { id: 'enhancerLow', label: 'Enhancer, low level', type: 'number', unit: '% w/v' },
    { id: 'enhancerHigh', label: 'Enhancer, high level', type: 'number', unit: '% w/v', help: 'Say whether the range crosses the critical micelle concentration. A range that straddles it is really two formulations, and the design will not know that unless you tell it.' },
    { id: 'phTarget', label: 'pH fixed at', type: 'number' },
    { id: 'osmTarget', label: 'Osmolality target', type: 'number', unit: 'mOsm/kg', help: 'With the window you will accept. The marketed nasal spray runs well above isotonic, so an isotonic target is a choice to justify rather than an obligation.' },
    { id: 'mannitol', label: 'Mannitol needed for that', type: 'number', unit: '% w/v' },
    { id: 'preservative', label: 'Preservative decision', type: 'text', help: 'The one chosen, or the reason none is used. Carried from the microbial subsection.' },
    { id: 'container', label: 'Container and pump chosen', type: 'text' },
    {
      id: 'excluded',
      label: 'What was excluded, and why',
      type: 'longtext',
      help: 'The rungs, the excipients and the combinations that failed. This is the most useful paragraph in the chapter: it is what stops a reader asking why you did not try the obvious thing, and it is what the design space is built from.',
    },
    {
      id: 'assumptions',
      label: 'What is being assumed rather than measured',
      type: 'longtext',
      help: 'Written honestly. Every design rests on something untested, and naming those things now is what lets you interpret a surprising result later instead of explaining it away.',
    },
    { id: 'responses', label: 'Responses the design will measure', type: 'longtext', help: 'Chosen before the batches are made, with the limit for each. Choosing responses after seeing the data is how a study stops being an experiment.' },
    { id: 'locked', label: 'Ranges fixed on', type: 'date', help: 'The date the ranges stopped changing. If this is later than the first design batch, say so in the thesis \u2014 it is a protocol deviation, not a detail.' },
    { id: 'signed', label: 'Agreed with the supervisor', type: 'checkbox' },
    photos,
    notes,
    refs,
  ],
};
