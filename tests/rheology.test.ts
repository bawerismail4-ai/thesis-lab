import { describe, expect, it } from 'vitest';
import {
  analyseFlow,
  analyseOscillation,
  apparentViscosity,
  cleanFlow,
  cpToPaS,
  hysteresis,
  paSToCp,
  sprayability,
  structureRecovery,
  type FlowPoint,
} from '../src/calc/rheology';

const RATES = [0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000];

const powerLaw = (K: number, n: number): FlowPoint[] =>
  RATES.map((g) => ({ shear: g, stress: K * Math.pow(g, n) }));

const herschel = (tau0: number, K: number, n: number): FlowPoint[] =>
  RATES.map((g) => ({ shear: g, stress: tau0 + K * Math.pow(g, n) }));

describe('flow models', () => {
  it('recovers a power-law curve it was given', () => {
    const a = analyseFlow(powerLaw(2.5, 0.45));
    const fit = a.fits.find((f) => f.id === 'power')!;
    expect(fit.params[0].value).toBeCloseTo(2.5, 5);
    expect(fit.params[1].value).toBeCloseTo(0.45, 5);
    expect(fit.r2).toBeGreaterThan(0.999);
    expect(fit.note).toContain('shear thinning');
  });

  it('recovers a Herschel-Bulkley curve, yield stress included', () => {
    const a = analyseFlow(herschel(4, 1.8, 0.5));
    const fit = a.fits.find((f) => f.id === 'herschel')!;
    expect(fit.params[0].value).toBeCloseTo(4, 1);
    expect(fit.params[1].value).toBeCloseTo(1.8, 1);
    expect(fit.params[2].value).toBeCloseTo(0.5, 2);
    expect(a.best?.id).toBe('herschel');
  });

  it('recovers a Newtonian liquid and prefers the simplest model for it', () => {
    const a = analyseFlow(RATES.map((g) => ({ shear: g, stress: 0.05 * g })));
    const fit = a.fits.find((f) => f.id === 'newtonian')!;
    expect(fit.params[0].value).toBeCloseTo(0.05, 6);
    expect(a.best?.id).toBe('newtonian');
  });

  it('recovers a Bingham plastic', () => {
    const a = analyseFlow(RATES.map((g) => ({ shear: g, stress: 3 + 0.2 * g })));
    const fit = a.fits.find((f) => f.id === 'bingham')!;
    expect(fit.params[0].value).toBeCloseTo(3, 6);
    expect(fit.params[1].value).toBeCloseTo(0.2, 6);
  });

  it('turns stress into apparent viscosity', () => {
    const v = apparentViscosity([{ shear: 10, stress: 2 }]);
    expect(v[0].eta).toBeCloseTo(0.2, 10);
  });

  it('reports the shear-thinning ratio across the measured range', () => {
    const a = analyseFlow(powerLaw(2, 0.4));
    // eta = K g^(n-1), so the ratio over 0.1 to 1000 is 10000^0.6.
    expect(a.thinningRatio).toBeCloseTo(Math.pow(10000, 0.6), 2);
  });

  it('calls a negative fitted yield stress what it is, rather than reporting it', () => {
    // A curve that bends upwards gives a straight-line fit with a negative
    // intercept. That is an artefact of forcing the wrong model on it.
    const a = analyseFlow(RATES.map((g) => ({ shear: g, stress: 0.01 * Math.pow(g, 1.5) })));
    const bingham = a.fits.find((f) => f.id === 'bingham')!;
    expect(bingham.params[0].value).toBeLessThan(0);
    expect(bingham.note).toContain('no physical meaning');
  });

  it('drops unusable points and sorts the rest', () => {
    const c = cleanFlow([
      { shear: 10, stress: 1 },
      { shear: 0, stress: 1 },
      { shear: Number.NaN, stress: 1 },
      { shear: 1, stress: 0.5 },
    ]);
    expect(c.map((p) => p.shear)).toEqual([1, 10]);
  });

  it('warns when there are too few points or too narrow a range', () => {
    const a = analyseFlow([
      { shear: 10, stress: 1 },
      { shear: 12, stress: 1.1 },
    ]);
    expect(a.warnings.join(' ')).toContain('Fewer than four');
    expect(a.warnings.join(' ')).toContain('less than one decade');
  });

  it('prefers the model with the lowest corrected AIC, not simply the highest R squared', () => {
    const a = analyseFlow(herschel(4, 1.8, 0.5));
    const best = a.best!;
    for (const f of a.fits) expect(best.aicc).toBeLessThanOrEqual(f.aicc);
  });
});

describe('thixotropy', () => {
  it('finds a positive loop when the down curve lies below the up curve', () => {
    const up = RATES.map((g) => ({ shear: g, stress: 2 * Math.pow(g, 0.5) }));
    const down = RATES.map((g) => ({ shear: g, stress: 1.4 * Math.pow(g, 0.5) }));
    const h = hysteresis(up, down)!;
    expect(h.area).toBeGreaterThan(0);
    expect(h.percent).toBeCloseTo(30, 0);
    expect(h.reading).toContain('Thixotropic');
  });

  it('reports no loop when the two curves are the same', () => {
    const up = powerLaw(2, 0.5);
    const h = hysteresis(up, up)!;
    expect(h.area).toBeCloseTo(0, 10);
    expect(h.reading).toContain('No meaningful loop');
  });

  it('calls out a down curve above the up curve rather than calling it thixotropy', () => {
    const up = RATES.map((g) => ({ shear: g, stress: 1 * Math.pow(g, 0.5) }));
    const down = RATES.map((g) => ({ shear: g, stress: 2 * Math.pow(g, 0.5) }));
    const h = hysteresis(up, down)!;
    expect(h.percent).toBeLessThan(0);
    expect(h.reading).toContain('rheopexy');
  });

  it('measures breakdown and recovery in a three-interval test', () => {
    const r = structureRecovery(10, 0.5, [
      { t: 0, eta: 2 },
      { t: 10, eta: 5 },
      { t: 20, eta: 8 },
      { t: 30, eta: 9 },
    ])!;
    expect(r.breakdown).toBeCloseTo(95, 6);
    expect(r.finalPercent).toBeCloseTo(90, 6);
    // 80 % falls between 20 s (80 %) and 30 s, and 20 s hits it exactly.
    expect(r.timeToTarget).toBeCloseTo(20, 6);
    expect(r.reading).toContain('Recovered to 90 %');
  });

  it('says plainly when the structure does not come back', () => {
    const r = structureRecovery(10, 0.5, [
      { t: 0, eta: 1 },
      { t: 60, eta: 3 },
    ])!;
    expect(r.timeToTarget).toBeNull();
    expect(r.reading).toContain('may run before it sets');
  });

  it('refuses a baseline of zero instead of dividing by it', () => {
    expect(structureRecovery(0, 0, [{ t: 0, eta: 1 }])).toBeNull();
  });
});

describe('oscillatory sweeps', () => {
  it('finds the crossover between a liquid and a gel', () => {
    const o = analyseOscillation(
      [
        { x: 0, gPrime: 1, gDoublePrime: 4 },
        { x: 2, gPrime: 2, gDoublePrime: 3 },
        { x: 4, gPrime: 4, gDoublePrime: 2 },
        { x: 6, gPrime: 8, gDoublePrime: 1.5 },
      ],
      'calcium (mM)',
    );
    // Between 2 mM (G'' on top by 1 Pa) and 4 mM (G' on top by 2 Pa), so a
    // third of the way along.
    expect(o.crossover).toBeCloseTo(2 + 2 / 3, 6);
    expect(o.reading).toContain('calcium (mM)');
    expect(o.points[0].state).toBe('liquid');
    expect(o.points[3].state).toBe('gel');
  });

  it('computes tan delta at every point', () => {
    const o = analyseOscillation([
      { x: 1, gPrime: 10, gDoublePrime: 5 },
      { x: 2, gPrime: 10, gDoublePrime: 5 },
      { x: 3, gPrime: 10, gDoublePrime: 5 },
    ]);
    expect(o.points[0].tanDelta).toBeCloseTo(0.5, 10);
  });

  it('says when the sample never gelled, instead of inventing a gel point', () => {
    const o = analyseOscillation([
      { x: 1, gPrime: 1, gDoublePrime: 5 },
      { x: 2, gPrime: 1.2, gDoublePrime: 5 },
      { x: 3, gPrime: 1.3, gDoublePrime: 5 },
    ]);
    expect(o.crossover).toBeNull();
    expect(o.reading).toContain('never gelled');
  });

  it('says when it was a gel throughout', () => {
    const o = analyseOscillation([
      { x: 1, gPrime: 50, gDoublePrime: 5 },
      { x: 2, gPrime: 52, gDoublePrime: 5 },
      { x: 3, gPrime: 53, gDoublePrime: 5 },
    ]);
    expect(o.crossover).toBeNull();
    expect(o.reading).toContain('gel-like throughout');
  });

  it('finds the end of the linear viscoelastic region in a strain sweep', () => {
    const o = analyseOscillation(
      [
        { x: 0.1, gPrime: 100, gDoublePrime: 20 },
        { x: 0.3, gPrime: 100, gDoublePrime: 20 },
        { x: 1, gPrime: 100, gDoublePrime: 20 },
        { x: 3, gPrime: 99, gDoublePrime: 21 },
        { x: 10, gPrime: 70, gDoublePrime: 30 },
        { x: 30, gPrime: 20, gDoublePrime: 25 },
      ],
      'strain (%)',
    );
    expect(o.plateau).toBeCloseTo(100, 6);
    expect(o.linearLimit).toBeCloseTo(3, 6);
  });

  it('warns about moduli below the torque limit', () => {
    const o = analyseOscillation([
      { x: 1, gPrime: 0, gDoublePrime: 5 },
      { x: 2, gPrime: 1, gDoublePrime: 5 },
      { x: 3, gPrime: 6, gDoublePrime: 5 },
    ]);
    expect(o.warnings.join(' ')).toContain('torque limit');
  });
});

describe('what it means for a nasal spray', () => {
  it('calls a strongly shear-thinning gel sprayable', () => {
    const a = analyseFlow(powerLaw(3, 0.3));
    const s = sprayability(a.fits.find((f) => f.id === 'power')!);
    expect(s.verdict).toBe('sprayable');
    expect(s.ratio).toBeGreaterThan(5);
  });

  it('calls a thick Newtonian liquid too thick to spray', () => {
    const a = analyseFlow(RATES.map((g) => ({ shear: g, stress: 1.5 * g })));
    const s = sprayability(a.fits.find((f) => f.id === 'newtonian')!);
    expect(s.verdict).toBe('too thick');
    expect(s.reading).toContain('jet rather than a spray');
  });

  it('calls a watery liquid too thin, and says to retest after the trigger', () => {
    const a = analyseFlow(RATES.map((g) => ({ shear: g, stress: 0.002 * g })));
    const s = sprayability(a.fits.find((f) => f.id === 'newtonian')!);
    expect(s.verdict).toBe('too thin');
    expect(s.reading).toContain('simulated nasal fluid');
  });

  it('asks for a fit before it says anything', () => {
    expect(sprayability(null).verdict).toBe('unknown');
  });

  it('converts between centipoise and pascal-seconds', () => {
    expect(cpToPaS(1000)).toBeCloseTo(1, 10);
    expect(paSToCp(0.05)).toBeCloseTo(50, 10);
  });
});
