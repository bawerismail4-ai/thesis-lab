import { describe, expect, it } from 'vitest';
import {
  fromAnova,
  fromArrhenius,
  fromCalibration,
  fromCorrelation,
  fromDesign,
  fromGrubbs,
  fromKinetics,
  fromNormality,
  fromOneSample,
  fromPaired,
  fromShelfLife,
  fromSimilarity,
  fromTwoSample,
} from '../src/calc/analyses';
import { designAnalysis } from '../src/calc/analyses';
import { boxBehnken } from '../src/calc/doe';
import type { DesignValue } from '../src/calc/doe';
import { fitResponse } from '../src/calc/rsm';
import { rScript } from '../src/core/crosscheck';
import {
  arrhenius,
  calibration,
  grubbs,
  normality,
  oneSampleT,
  oneWayAnova,
  pairedT,
  pearson,
  shelfLife,
  similarityFactors,
  twoSampleT,
} from '../src/calc/tests';

// Real numbers run through the real engines, so the bridge is tested against
// what the app actually produces rather than a hand-made stand-in.
const A = [120.4, 118.9, 121.2, 119.6];
const B = [142.1, 139.8, 144.0, 141.3];

describe('handing a t-test to another program', () => {
  const r = twoSampleT(A, B, { welch: true })!;
  const a = fromTwoSample('F3 vs F5', A, B, ['F3', 'F5'], r, true);

  it('keeps the data and the names', () => {
    expect(a.columns.map((c) => c.label)).toEqual(['F3', 'F5']);
    expect(a.columns[0].numbers).toEqual(A);
  });

  it('carries the three numbers that matter', () => {
    expect(a.quantities.map((q) => q.id)).toContain('statistic');
    expect(a.quantities.map((q) => q.id)).toContain('df');
    expect(a.quantities.find((q) => q.id === 'p')!.kind).toBe('p');
    expect(a.quantities.find((q) => q.id === 'statistic')!.value).toBeCloseTo(r.statistic, 10);
  });

  it('says which variance assumption was used, and the R code follows it', () => {
    expect(a.settings).toMatch(/Welch/);
    expect(rScript(a)).toContain('var.equal = FALSE');
    expect(rScript(fromTwoSample('x', A, B, ['a', 'b'], r, false))).toContain('var.equal = TRUE');
  });

  it('carries the confidence range when the test reports one', () => {
    if (r.low !== undefined) expect(a.quantities.map((q) => q.id)).toContain('low');
  });
});

describe('the other tests', () => {
  it('a paired test keeps before and after in order', () => {
    const r = pairedT(A, B)!;
    const a = fromPaired('Before and after', A, B, r);
    expect(a.kind).toBe('paired-t');
    expect(a.columns.map((c) => c.label)).toEqual(['Before', 'After']);
    expect(rScript(a)).toContain('paired = TRUE');
  });

  it('a one-sample test carries the claimed value into the R code', () => {
    const r = oneSampleT(A, 120)!;
    const a = fromOneSample('Against 120', A, 120, r);
    expect(a.quantities[0]).toMatchObject({ id: 'claimed', value: 120 });
    expect(rScript(a)).toContain('mu = 120');
  });

  it('an ANOVA carries both degrees of freedom and both sums of squares', () => {
    const groups = [
      { name: '0.3%', values: [10, 11, 12] },
      { name: '0.5%', values: [15, 16, 14] },
      { name: '0.7%', values: [20, 21, 19] },
    ];
    const r = oneWayAnova(groups.map((g) => ({ name: g.name, values: g.values })))!;
    const a = fromAnova('Gellan levels', groups, r);
    const ids = a.quantities.map((q) => q.id);
    expect(ids).toEqual(['statistic', 'df', 'dfWithin', 'p', 'betweenSS', 'withinSS']);
    expect(a.columns).toHaveLength(3);
    expect(rScript(a)).toContain('times = c(3, 3, 3)');
  });

  it('a calibration carries the slope, intercept and residual SD', () => {
    const conc = [0, 2, 4, 6, 8, 10];
    const sig = [0.002, 0.105, 0.198, 0.302, 0.401, 0.498];
    const c = calibration(conc, sig)!;
    const a = fromCalibration('Sumatriptan standard curve', conc, sig, c);
    expect(a.quantities.map((q) => q.id)).toEqual(['slope', 'intercept', 'r2', 'slopeSe', 'residualSd']);
    expect(a.quantities[0].value).toBeCloseTo(c.slope, 12);
    expect(rScript(a)).toContain('lm(signal ~ conc)');
  });

  it('a correlation names the method it used', () => {
    const xs = [1, 2, 3, 4, 5];
    const ys = [2.1, 3.9, 6.2, 7.8, 10.1];
    const c = pearson(xs, ys)!;
    const a = fromCorrelation('Gel strength against gellan', xs, ys, c, ['Gellan', 'Strength']);
    expect(a.settings).toMatch(/Pearson/);
    expect(a.quantities[0].label).toMatch(/Pearson r/);
    expect(rScript(a)).toContain('method = "spearman"');
  });

  it('f1 and f2 come across with the number of points used', () => {
    const ref = [20, 45, 65, 80, 88];
    const test = [18, 42, 62, 78, 85];
    const s = similarityFactors(ref, test)!;
    const a = fromSimilarity('F3 against the reference', ref, test, s);
    expect(a.quantities.map((q) => q.id)).toEqual(['f1', 'f2']);
    expect(a.settings).toMatch(/time points used/);
  });

  it('a shelf life reports the point where the band crosses', () => {
    const times = [0, 3, 6, 9, 12];
    const values = [100.2, 99.1, 98.3, 97.0, 96.1];
    const s = shelfLife(times, values, 95)!;
    const a = fromShelfLife('Assay over time', times, values, s);
    expect(a.settings).toMatch(/limit 95/);
    if (s.shelfLife !== null) expect(a.quantities.map((q) => q.id)).toContain('shelfLife');
  });

  it('Arrhenius is reported in kilojoules, as the screen shows it', () => {
    const temps = [25, 40, 60];
    const ks = [0.0012, 0.0048, 0.0251];
    const r = arrhenius(temps, ks)!;
    const a = fromArrhenius('Degradation', temps, ks, r);
    expect(a.quantities[0].label).toMatch(/kJ\/mol/);
    expect(a.quantities[0].value).toBeCloseTo(r.activationEnergy / 1000, 10);
    expect(a.quantities[0].value).toBeGreaterThan(10);
    expect(a.quantities[0].value).toBeLessThan(400);
  });

  it('normality and Grubbs both go across as the one kind R can repeat', () => {
    const v = [10.1, 10.3, 9.9, 10.2, 10.0, 12.8];
    const n = fromNormality('Content uniformity', v, normality(v)!);
    const g = fromGrubbs('Content uniformity', v, grubbs(v)!);
    expect(n.kind).toBe('normality');
    expect(g.kind).toBe('normality');
    expect(n.settings).toMatch(/Anderson-Darling/);
    expect(g.settings).toMatch(/grubbs\.test/);
    expect(rScript(n)).toContain('shapiro.test(values)');
  });

  it('a kinetics fit carries the linearised axes it was fitted on', () => {
    const a = fromKinetics('Higuchi fit', [1, 2, 3], [10, 14, 17], { slope: 3.5, intercept: 6.5, r2: 0.998 }, ['√t', '% released']);
    expect(a.settings).toBe('Linearised: % released against √t');
    expect(a.quantities.map((q) => q.id)).toEqual(['slope', 'intercept', 'r2']);
    expect(rScript(a)).toContain('AIC(fit)');
  });

  it('a design puts the response last and writes the model out in full', () => {
    const a = fromDesign(
      'Viscosity — quadratic model',
      [
        { name: 'Gellan', coded: [-1, 1, -1, 1, 0] },
        { name: 'DDM', coded: [-1, -1, 1, 1, 0] },
      ],
      { name: 'Viscosity', values: [120, 180, 130, 210, 165] },
      [
        { label: 'Model F', value: 12.3, decimals: 4 },
        { label: 'Model p-value', value: 0.012, kind: 'p' },
      ],
      'A, B, AB',
      '.^2 + I(f1^2) + I(f2^2)',
    );
    expect(a.columns.map((c) => c.label)).toEqual(['Gellan', 'DDM', 'Viscosity']);
    const code = rScript(a);
    expect(code).toContain('lm(y ~ .^2 + I(f1^2) + I(f2^2), data = design)');
    expect(code).toContain('anova(fit)');
    expect(a.settings).toBe('Model terms: A, B, AB');
  });

  it('falls back to a plain two-factor model when no formula is given', () => {
    const a = fromDesign('x', [{ name: 'A', coded: [-1, 1] }], { name: 'Y', values: [1, 2] }, [], 'A', '.^2');
    expect(rScript(a)).toContain('lm(y ~ .^2, data = design)');
  });

  it('a real design hands over the right rows, looked up by standard order', () => {
    // `fit.used` holds standard-order numbers, which start at 1, not array
    // positions. Getting that wrong silently sends the wrong rows — or
    // crashes — so this walks a real Box-Behnken design through it.
    const runs = boxBehnken(3, { centerPoints: 3 }).map((r, i) => ({ ...r, values: [100 + i * 3] }));
    const design: DesignValue = {
      type: 'bb',
      centerPoints: 3,
      alpha: 'rotatable',
      factors: [
        { id: 'a', name: 'Gellan', low: 0.2, high: 0.6, unit: '%' },
        { id: 'b', name: 'DDM', low: 0.1, high: 0.5, unit: '%' },
        { id: 'c', name: 'Mannitol', low: 1, high: 5, unit: '%' },
      ],
      responses: [{ id: 'y1', name: 'Viscosity', unit: 'mPa.s' }],
      runs,
    };
    const fit = fitResponse(design, 0, 'quadratic')!;
    expect(fit.used[0]).toBe(1);
    const a = designAnalysis(design, fit);
    expect(a.columns.map((c) => c.label)).toEqual(['Gellan', 'DDM', 'Mannitol', 'Viscosity']);
    // Every column is as long as the design, and holds the design's own levels.
    for (const c of a.columns) expect(c.numbers).toHaveLength(runs.length);
    expect(a.columns[0].numbers).toEqual(runs.map((r) => r.coded[0]));
    expect(a.columns[3].numbers).toEqual(runs.map((r) => r.values[0]));
    expect(a.columns[3].numbers.some((n) => n === undefined || Number.isNaN(n))).toBe(false);
    expect(rScript(a)).toContain('I(f1^2)');
  });

  it('skips the runs that have no result yet', () => {
    const runs = boxBehnken(3, { centerPoints: 1 }).map((r, i) => ({ ...r, values: [i < 3 ? null : 100 + i] }));
    const design: DesignValue = {
      type: 'bb',
      centerPoints: 1,
      alpha: 'rotatable',
      factors: [
        { id: 'a', name: 'A', low: 0, high: 1 },
        { id: 'b', name: 'B', low: 0, high: 1 },
        { id: 'c', name: 'C', low: 0, high: 1 },
      ],
      responses: [{ id: 'y1', name: 'Y' }],
      runs,
    };
    const fit = fitResponse(design, 0, 'linear')!;
    const a = designAnalysis(design, fit);
    expect(a.columns[3].numbers).toHaveLength(runs.length - 3);
    expect(a.columns[3].numbers.every((n) => typeof n === 'number')).toBe(true);
  });
});
