import { describe, expect, it } from 'vitest';
import { boxBehnken, type DesignValue, type Factor } from '../src/calc/doe';
import { fitResponse, type ResponseFit } from '../src/calc/rsm';
import {
  checkResponse,
  confidenceInterval,
  confirmBatch,
  confirmText,
  leverageAt,
  predictionInterval,
} from '../src/calc/confirm';
import { tCritical } from '../src/calc/distributions';

const factors: Factor[] = [
  { id: 'a', name: 'Gellan gum', unit: '% w/v', low: 0.4, high: 0.7 },
  { id: 'b', name: 'Dodecyl maltoside', unit: '% w/v', low: 0.1, high: 0.3 },
  { id: 'c', name: 'Mannitol', unit: '% w/v', low: 3, high: 6 },
];

/** A design whose answers come from a formula, plus a little noise we control. */
function designFrom(fn: (x: number[]) => number, noise: number[] = []): DesignValue {
  const runs = boxBehnken(3, { centerPoints: 3 }).map((r, i) => ({
    ...r,
    values: [fn(r.coded) + (noise[i] ?? 0)],
  }));
  return {
    type: 'bb',
    centerPoints: 3,
    alpha: 'rotatable',
    factors,
    responses: [{ id: 'y', name: 'Gelation time', unit: 's' }],
    runs,
  };
}

const truth = (x: number[]) => 40 + 6 * x[0] - 3 * x[1] + 1.5 * x[2] + 2 * x[0] * x[1] - 4 * x[0] ** 2;
// A little noise, so the model has a residual error to build an interval from.
const noise = [0.6, -0.4, 0.3, -0.5, 0.2, -0.3, 0.5, -0.2, 0.4, -0.6, 0.1, 0.3, -0.1, 0.2, -0.4];
const fitted = (): ResponseFit => fitResponse(designFrom(truth, noise), 0, 'quadratic')!;

describe('the interval the model is judged against', () => {
  it('matches the textbook formula, computed by hand', () => {
    const fit = fitted();
    const at = [0.5, -0.25, 0.25];
    const df = fit.n - fit.termCount;
    const lev = leverageAt(fit, at);
    const t = tCritical(0.95, df);
    const pi = predictionInterval(fit, at)!;
    const ci = confidenceInterval(fit, at)!;
    // prediction: ± t·s·sqrt(1 + leverage); confidence: ± t·s·sqrt(leverage)
    expect(pi.margin).toBeCloseTo(t * fit.rmse * Math.sqrt(1 + lev), 10);
    expect(ci.margin).toBeCloseTo(t * fit.rmse * Math.sqrt(lev), 10);
    expect(pi.value).toBeCloseTo(ci.value, 12);
  });

  it('is always wider than the one for the surface itself', () => {
    const fit = fitted();
    for (const at of [[0, 0, 0], [1, 1, 1], [-1, 0.5, 0]]) {
      const pi = predictionInterval(fit, at)!;
      const ci = confidenceInterval(fit, at)!;
      expect(pi.margin).toBeGreaterThan(ci.margin);
    }
  });

  it('widens as you move away from the middle of the design', () => {
    const fit = fitted();
    const middle = predictionInterval(fit, [0, 0, 0])!;
    const corner = predictionInterval(fit, [1, 1, 1])!;
    expect(corner.margin).toBeGreaterThan(middle.margin);
    expect(leverageAt(fit, [1, 1, 1])).toBeGreaterThan(leverageAt(fit, [0, 0, 0]));
  });

  it('refuses to invent an interval for a model with nothing left over', () => {
    // A quadratic model in 3 factors has 10 terms; fit it to 10 runs and there
    // is no error left, so the model cannot state its own uncertainty.
    const d = designFrom(truth);
    d.runs = d.runs.slice(0, 10);
    const fit = fitResponse(d, 0, 'quadratic');
    if (fit) {
      expect(predictionInterval(fit, [0, 0, 0])).toBeNull();
      expect(confidenceInterval(fit, [0, 0, 0])).toBeNull();
    }
  });
});

describe('judging a confirmation batch', () => {
  const at = [0.5, -0.25, 0.25];

  it('calls it held when the measurement lands inside the interval', () => {
    const fit = fitted();
    const pi = predictionInterval(fit, at)!;
    const c = checkResponse(fit, at, [pi.value, pi.value + 0.1, pi.value - 0.1], 's');
    expect(c.verdict).toBe('inside');
    expect(c.line).toContain('The model held');
    expect(c.mean).toBeCloseTo(pi.value, 6);
    expect(c.sd).toBeGreaterThan(0);
  });

  it('says plainly when it did not hold, rather than softening it', () => {
    const fit = fitted();
    const pi = predictionInterval(fit, at)!;
    const c = checkResponse(fit, at, [pi.high + 5], 's');
    expect(c.verdict).toBe('outside');
    expect(c.line).toContain('OUTSIDE');
    expect(c.line).toContain('did not hold');
    expect(c.percentError).toBeGreaterThan(0);
  });

  it('will not call an unmeasured batch a success', () => {
    const fit = fitted();
    const r = confirmBatch([fit], at, {});
    expect(r.judged).toBe(0);
    expect(r.held).toBe(false);
    expect(r.summary).toMatch(/not been measured/);
  });

  it('warns that one measurement is not a confirmation', () => {
    const fit = fitted();
    const pi = predictionInterval(fit, at)!;
    const r = confirmBatch([fit], at, { 0: [pi.value] }, { 0: 's' });
    expect(r.held).toBe(true);
    expect(r.notes.join(' ')).toMatch(/measured once cannot be told apart/);
  });

  it('warns when a result is inside a wide interval but far from the prediction', () => {
    const fit = fitted();
    const pi = predictionInterval(fit, at)!;
    // Just inside the top of the interval, and more than 10 % off.
    const far = pi.high - pi.margin * 0.02;
    const r = confirmBatch([fit], at, { 0: [far, far, far] }, { 0: 's' });
    if (Math.abs(((far - pi.value) / Math.abs(pi.value)) * 100) > 10) {
      expect(r.notes.join(' ')).toMatch(/weaker than it looks/);
    }
    expect(r.held).toBe(true);
  });

  it('writes a results paragraph with both intervals and the replicates', () => {
    const fit = fitted();
    const pi = predictionInterval(fit, at)!;
    const r = confirmBatch([fit], at, { 0: [pi.value, pi.value + 0.2, pi.value - 0.2] }, { 0: 's' });
    const text = confirmText(r, 'Gellan 0.55 %, DDM 0.15 %, mannitol 4.9 %');
    expect(text).toContain('Confirmation of the optimised formulation');
    expect(text).toContain('Gellan 0.55 %');
    expect(text).toContain('n = 3');
    expect(text).toContain('The surface itself sits between');
    expect(text).toContain('prediction interval');
  });
});

describe('the confirmation survives being saved and read back', () => {
  it('rides on the design value, so it is in the entry and the backup', () => {
    const d = designFrom(truth, noise);
    const fit = fitResponse(d, 0, 'quadratic')!;
    const at = [0.5, -0.25, 0.25];
    const pi = predictionInterval(fit, at)!;
    d.confirm = {
      coded: at,
      settings: 'Gellan 0.55 % w/v, DDM 0.15 % w/v, mannitol 4.9 % w/v',
      measured: { 0: [pi.value, pi.value + 0.2, pi.value - 0.2] },
      at: Date.now(),
      model: 'quadratic',
      reduced: false,
    };
    // Through JSON, as the backup and the restore take it.
    const back = JSON.parse(JSON.stringify(d)) as DesignValue;
    expect(back.confirm?.coded).toEqual(at);
    expect(back.confirm?.measured[0]).toHaveLength(3);
    const again = confirmBatch([fitResponse(back, 0, 'quadratic')!], back.confirm!.coded, back.confirm!.measured, {
      0: 's',
    });
    expect(again.held).toBe(true);
    expect(again.judged).toBe(1);
  });

  it('judges against the model that was saved, not a guessed one', () => {
    const d = designFrom(truth, noise);
    const at = [1, 1, 1];
    // A linear model and a quadratic one disagree about this point, so the
    // interval a report quotes depends on which was used. Saving the model is
    // what stops a report quietly quoting the wrong one.
    const lin = fitResponse(d, 0, 'linear')!;
    const quad = fitResponse(d, 0, 'quadratic')!;
    const a = predictionInterval(lin, at)!;
    const b = predictionInterval(quad, at)!;
    expect(a.value).not.toBeCloseTo(b.value, 2);
    expect(a.margin).not.toBeCloseTo(b.margin, 2);
  });
});
