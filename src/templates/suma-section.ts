/**
 * "Sumatriptan concentration": one record per medium.
 *
 * One record per medium, not one for the whole study, because a flask is the
 * unit that succeeds or fails. Water, simulated nasal fluid, each buffer and
 * the placebo vehicle each get their own record, so the dashboard can put the
 * five solubilities beside one another - which is the comparison the chapter
 * is actually about.
 *
 * The 24 and 72 hour hold is ONE grid per record, not a set of fields repeated
 * per time point: rows are the time points, columns are what you look at.
 */

import type { FieldDef, SectionSchema } from '../core/types';

const refs: FieldDef = {
  id: 'reference',
  label: 'Reference followed',
  type: 'text',
  linkTo: 'library',
  help: 'Which source you worked from, if you varied from the written method',
};

export const SUMA_SECTION: SectionSchema = {
  id: 'pre-drug',
  name: 'Sumatriptan concentration',
  icon: '💧',
  group: 'Preformulation',
  description:
    'HOW MUCH DISSOLVES, AND IS THE DOSE POSSIBLE? In the media you will actually use. The pH profile section answers the neighbouring question \u2014 how solubility and stability change ACROSS the pH range \u2014 and the calibration the assay rests on is in UV and calibration. How much sumatriptan succinate dissolves in each medium, what concentration the dose actually needs, and whether the chosen solution is still a solution three days later. One record per medium. The arithmetic matters as much as the measurement: a dose written as 20 mg of sumatriptan means weighing 28.0 mg of the succinate, and mixing the two bases is a 29 % error no later statistic will catch.',
  titleField: 'medium',
  dateField: 'date',
  showInProgress: true,
  order: 30.04,
  fields: [
    // ---------------------------------------------------------- the flask
    {
      id: 'medium',
      label: 'Which medium',
      type: 'text',
      help: 'Water, simulated nasal fluid, phosphate buffer pH 6.4, phosphate buffer pH 5.5, or the placebo vehicle. One record each.',
    },
    { id: 'date', label: 'Date', type: 'date' },
    {
      id: 'mediumRecipe',
      label: 'How the medium was made',
      type: 'longtext',
      help: 'The recipe, and the batch. Use the same simulated nasal fluid as the gellan work so the two chapters are comparable.',
    },
    { id: 'mediumPh', label: 'pH of the medium as made', type: 'number' },
    {
      id: 'basis',
      label: 'Concentrations here are expressed as',
      type: 'select',
      options: ['Sumatriptan succinate (the salt)', 'Sumatriptan (the base)'],
      help: 'Decide once for the whole project and never mix the two. The factor is 1.400: the FDA injection label states 8.4 mg of the succinate is equivalent to 6 mg of sumatriptan. A dose written as base needs 1.4 times as much salt weighed out.',
      dashboard: true,
    },
    { id: 'drugLot', label: 'Drug lot', type: 'text', help: 'Supplier, grade and lot number' },

    // ------------------------------------------------- saturation solubility
    {
      id: 'temperature',
      label: 'Temperature held at',
      type: 'number',
      unit: '°C',
      help: '25 °C is the bench, 34 °C the nasal cavity. Published figures nearly double between 4 and 20 °C, so an uncontrolled room is not a condition.',
    },
    { id: 'shakeSpeed', label: 'Shaker speed', type: 'number', unit: 'rpm' },
    {
      id: 'solidCharged',
      label: 'Solid put in the flask',
      type: 'number',
      unit: 'mg',
      help: 'Deliberately more than will dissolve. If everything dissolves you have measured what you made, not what the medium holds.',
    },
    { id: 'flaskVolume', label: 'Volume of medium', type: 'number', unit: 'mL' },
    {
      id: 'solidLeft',
      label: 'Undissolved solid still present at the end',
      type: 'checkbox',
      help: 'The only proof the solution was saturated. Without it the result is a lower bound, not a solubility.',
    },
    {
      id: 'equilibrium',
      label: 'Concentration against time, to show it stopped rising',
      type: 'series',
      xLabel: 'Time',
      xUnit: 'h',
      unit: 'mg/mL',
      help: 'Sample at 1, 6, 24 and 48 h and plot it. Equilibrium is two successive points agreeing, not a single 24 h reading. If the curve rises then falls you are watching degradation, so assay the solid too.',
    },
    {
      id: 'solubility',
      label: 'Saturation solubility',
      type: 'replicates',
      unit: 'mg/mL',
      dashboard: true,
      help: 'The answer for this medium, in the basis chosen above. Water at room temperature should land near 100 mg/mL — if it does not, check the method before trusting the interesting flasks.',
    },
    { id: 'uspBand', label: 'USP descriptive band it falls in', type: 'text', help: 'Freely soluble is 1 to 10 parts of solvent for 1 part solute, i.e. 100 to 1000 mg/mL. Note that “readily soluble”, the phrase on the FDA label, is not a USP term at all.' },

    // --------------------------------------------------- separation and assay
    { id: 'separation', label: 'How the phases were separated', type: 'select', options: ['Filtered', 'Centrifuged', 'Settled and decanted'] },
    { id: 'filter', label: 'Filter type and pore size', type: 'text', help: 'e.g. 0.45 µm PTFE. Filter at the test temperature: a warm saturated solution crystallises inside a cold syringe.' },
    { id: 'firstDiscarded', label: 'First portion of filtrate discarded', type: 'checkbox', help: 'The first filtrate is the most depleted, because the filter adsorbs drug until it is saturated.' },
    {
      id: 'filterLoss',
      label: 'Drug lost on the filter',
      type: 'replicates',
      unit: '%',
      help: 'Assay a known sub-saturated solution before and after filtering. A silent 5 to 15 % loss here applies to every filtered sample in the whole project.',
    },
    { id: 'dilution', label: 'Dilution steps to reach the calibration range', type: 'text', help: 'Every factor, in order. Three ten-fold steps is a measurement; one thousand-fold step is a guess.' },
    { id: 'blankUsed', label: 'Blank read against', type: 'text', help: 'The same medium, and for the vehicle flask the placebo vehicle itself — gellan scatters light and DDM absorbs.' },
    { id: 'solidAfter', label: 'What the leftover solid looked like', type: 'text', help: 'Still like the starting powder, or needles, caking or a colour change? A salt can convert during a long equilibration, and then you measured something else.' },

    // ------------------------------------------------------- the dose arithmetic
    {
      id: 'dose',
      label: 'Target dose',
      type: 'number',
      unit: 'mg',
      help: 'The marketed nasal spray is 20 mg — expressed as base. In the succinate that is 28.0 mg.',
    },
    {
      id: 'perActuation',
      label: 'Volume one actuation delivers',
      type: 'number',
      unit: 'mL',
      help: 'The marketed spray delivers 0.1 mL. A nostril holds roughly 0.10 to 0.14 mL before the dose runs back out, so this is fixed by anatomy.',
    },
    { id: 'actuations', label: 'Actuations per dose', type: 'number', help: 'More actuations is one of the few honest ways out of a solubility shortfall.' },
    {
      id: 'needed',
      label: 'Concentration the dose needs',
      type: 'number',
      unit: 'mg/mL',
      dashboard: true,
      help: 'Dose divided by delivered volume. For 20 mg of base in 0.1 mL this is 200 mg/mL as base, or 280 mg/mL as the succinate — at or above everything the succinate is reported to dissolve, which is why the marketed product uses a different salt.',
    },
    {
      id: 'headroom',
      label: 'Measured solubility divided by what the dose needs',
      type: 'number',
      help: 'Below 1 the dose cannot dissolve. Below about 1.5 it dissolves but has little room, and will crystallise if it gets cold. Check this against the solubility at the coldest temperature the product will see, not the bench value.',
    },
    {
      id: 'working',
      label: 'Working concentration chosen',
      type: 'number',
      unit: 'mg/mL',
      dashboard: true,
      help: 'The concentration the formulation work will actually use, with headroom below saturation.',
    },
    { id: 'workingPh', label: 'pH of the working solution, before buffering', type: 'number', help: 'A 1 % solution sits at pH 4.5 to 5.3 on its own. At a nasal working concentration the drug is the strongest acid-base system in the bottle.' },
    { id: 'workingPhBuffered', label: 'pH after buffering', type: 'number' },

    // ------------------------------------------- the 24 and 72 hour hold, one grid
    {
      id: 'hold',
      label: 'The hold: 0, 24 and 72 hours',
      type: 'screening',
      help: 'The whole three-day hold in ONE table. Press “Hold at 0, 24 and 72 hours” and it lays out a row for each time point with columns for clarity, pH, assay as a percentage of time zero, and colour. Any visible precipitate fails outright, a pH move over 0.5 units fails, and assay below 95 % of time zero fails. A solution that is clear when you make it has shown nothing; one that is clear after three days has.',
    },
    {
      id: 'holdTemp',
      label: 'Temperature the hold was at',
      type: 'number',
      unit: '°C',
      help: 'And record the temperature each pH was read at: reading a cold sample and a warm one and calling the difference instability is an easy mistake.',
    },
    { id: 'lightCheck', label: 'Clear glass beside amber', type: 'checkbox', help: 'A cheap light-sensitivity check that costs one extra flask.' },
    {
      id: 'coldChallenge',
      label: 'Cold challenge: clear at 2 to 8 °C?',
      type: 'select',
      options: ['Stayed clear', 'Crystals that redissolved on warming', 'Crystals that did not redissolve', 'Not done'],
      help: 'The test that catches a concentration chosen on a warm bench. Published solubility falls from about 101 to 54 mg/mL between 20 and 4 °C.',
    },
    { id: 'osmolality', label: 'Osmolality of the working solution', type: 'number', unit: 'mOsmol/kg', help: 'Before any mannitol. The marketed nasal spray is 742 mOsmol and approved; the injection is held at 291. The nose tolerates what a vein does not, so there is no pass mark — only a number you must be able to justify.' },

    { id: 'photos', label: 'Photographs', type: 'photos' },
    { id: 'notes', label: 'What you saw, in your own words', type: 'longtext' },
    refs,
    {
      id: 'verdict',
      label: 'What you decided',
      type: 'select',
      options: [
        'Dissolves with room to spare',
        'Dissolves but tight — lower the dose',
        'Will not reach the dose in this volume',
        'Dissolved but failed the hold',
      ],
      dashboard: true,
    },
  ],
};
