// Writing up a calibration curve - any calibration curve.
//
// A calibration is the one piece of a formulation thesis where the numbers
// that matter are not the readings but the things derived from them: the
// slope, the correlation, the residual standard deviation, the limits of
// detection and quantification, and whether the intercept differs from
// zero. The app has already computed all of those properly, so this reports
// them; it does not recompute anything, which is how the prose and the
// screen can never disagree.
//
// It also says what a validation report has to say and a notebook usually
// does not: how many levels, how many readings in total, over what range,
// and that the fit was made on every reading rather than on the means.

import { fitCalibration, type CalibrationValue } from '../calc/calibration';
import { fmt } from '../calc/stats';
import { Pen, passage, sentence, withCite } from './pen';
import type { Exhibit, Passage, WriteContext } from './types';

export interface CalibrationInput {
  unitId: string;
  name: string;
  value: CalibrationValue;
  ctx: WriteContext;
  order: number;
  basedOn?: string;
}

export function writeCalibration(input: CalibrationInput): { passages: Passage[]; pen: Pen } {
  const { unitId, name, value, ctx, order, basedOn } = input;
  const pen = new Pen(unitId, ctx.answers, ctx.library);
  const fit = fitCalibration(value.points);
  const out: Passage[] = [];
  const unit = value.unit || '';

  /* ------------------------------------------------------------- methods */

  const methodParas: string[] = [];
  const instrument = pen.ask({
    id: 'instrument',
    question: `Which spectrophotometer was used for ${name.toLowerCase()}, and what model?`,
    why: 'A validated method names its instrument. Another laboratory repeating this needs to know what it was read on.',
    placeholder: 'spectrophotometer and model',
  });
  const cell = pen.ask({
    id: 'cell',
    question: 'What path length were the cuvettes, and what were they made of?',
    why: 'Absorbance depends on path length. A 1 cm quartz cell is usual, but it has to be stated for the readings to mean anything.',
    placeholder: 'cuvette type and path length',
  });

  const levels = fit ? fit.levels : new Set(value.points.map((p) => p.conc)).size;
  const span = fit ? `${fmt(fit.range[0], 3)} to ${fmt(fit.range[1], 3)} ${unit}` : '';

  methodParas.push(
    withCite(
      sentence(
        `A stock solution of sumatriptan succinate was prepared in ${value.medium || pen.ask({ id: 'medium', question: `What medium were the ${name.toLowerCase()} standards prepared in?`, why: 'The medium changes the absorbance maximum and the slope. A curve in water is not a curve in simulated nasal fluid.', placeholder: 'the medium' })}`,
        `and diluted to give ${levels} concentrations`,
        span ? `spanning ${span}` : '',
      ),
      pen.cite(basedOn),
    ),
  );

  methodParas.push(
    sentence(
      'Absorbance was measured on',
      instrument,
      value.lambda ? `at ${fmt(value.lambda, 4)} nm` : `at ${pen.ask({ id: 'lambda', question: `At what wavelength were the ${name.toLowerCase()} readings taken?`, why: 'The wavelength is the method. Without it the curve cannot be repeated or compared.', placeholder: 'wavelength', unit: 'nm' })}`,
      `using ${cell},`,
      'against the corresponding blank',
    ),
  );

  if (fit) {
    // Said plainly because it is a real methodological choice and most
    // theses do the other thing without saying so.
    methodParas.push(
      sentence(
        `The line was fitted by least squares to all ${fit.n} individual readings rather than to the means of each level,`,
        'so that the repeatability within a level contributes to the estimates of slope and intercept',
      ),
    );
  }

  if (value.placebo !== null && value.analyte !== null) {
    methodParas.push(
      sentence(
        'Specificity was checked by reading a placebo preparation, containing every excipient but no drug, at the same wavelength',
      ),
    );
  }

  out.push(passage(unitId, 'methods', name, order, methodParas, pen));

  /* ------------------------------------------------------------- results */

  const resultParas: string[] = [];
  const exhibits: Exhibit[] = [];

  if (!fit) {
    resultParas.push(
      sentence(
        `Readings have been recorded for ${name.toLowerCase()}, but not yet enough to fit a line`,
      ),
    );
  } else {
    resultParas.push(
      sentence(
        `The response was linear over ${span}.`,
        `The regression equation was ${fit.equation}, with a coefficient of determination of ${fmt(fit.r2, 4)}`,
        `(${fit.levels} levels, ${fit.n} readings)`,
      ),
    );

    resultParas.push(
      sentence(
        `The slope was ${fmt(fit.slope, 4)} with a 95 % confidence interval of ${fmt(fit.ciSlope[0], 4)} to ${fmt(fit.ciSlope[1], 4)},`,
        `and the intercept ${fmt(fit.intercept, 3)} (${fmt(fit.ciIntercept[0], 3)} to ${fmt(fit.ciIntercept[1], 3)}).`,
        // Whether the intercept differs from zero is a real finding, not a
        // formality: an intercept that does matter says something is
        // absorbing that should not be.
        fit.interceptMatters
          ? `The intercept differed significantly from zero (p = ${fmt(fit.interceptP, 2)}), which should be accounted for when back-calculating concentrations.`
          : `The intercept did not differ significantly from zero (p = ${fmt(fit.interceptP, 2)}).`,
      ),
    );

    resultParas.push(
      sentence(
        `The residual standard deviation was ${fmt(fit.residualSd, 3)},`,
        `giving a limit of detection of ${fmt(fit.lod, 3)} ${unit} and a limit of quantification of ${fmt(fit.loq, 3)} ${unit}.`,
        `The largest deviation of any back-calculated standard from its nominal concentration was ${fmt(fit.worstPercentError, 3)} %`,
      ),
    );

    exhibits.push({
      kind: 'table',
      label: '',
      caption: `${name}: the calibration standards, their readings and the back-calculated concentrations.`,
      columns: [
        `Nominal concentration (${unit})`,
        'Absorbance',
        `Back-calculated (${unit})`,
        'Deviation (%)',
      ],
      rows: fit.residuals.map((r) => [
        fmt(r.conc, 3),
        fmt(r.observed, 4),
        fmt(r.backCalculated, 3),
        // The deviation from nominal, which is what a validation table shows.
        fmt(r.percentOfNominal - 100, 3),
      ]),
    });
  }

  if (value.placebo !== null && value.analyte !== null && value.analyte !== 0) {
    const share = (value.placebo / value.analyte) * 100;
    resultParas.push(
      sentence(
        `The placebo absorbed ${fmt(value.placebo, 3)} against ${fmt(value.analyte, 3)} for the standard at the working concentration,`,
        `which is ${fmt(share, 3)} % of the analyte response`,
      ),
    );
  }

  out.push(passage(unitId, 'results', name, order, resultParas, pen, exhibits));
  return { passages: out, pen };
}
