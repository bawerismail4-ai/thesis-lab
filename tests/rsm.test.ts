import { describe, expect, it } from 'vitest';
import { boxBehnken, mixtureDesign, type DesignValue, type Factor } from '../src/calc/doe';
import {
  effectSizes,
  fitResponse,
  hasConstantTerm,
  isMixtureModel,
  linearTermCount,
  mixtureModelOf,
  MODEL_NAMES,
  modelTerms,
  observedVsPredicted,
  optimize,
  predict,
  reduceModel,
  simplexGrid,
  simplexSteps,
  termValue,
} from '../src/calc/rsm';

const factors: Factor[] = [
  { id: 'a', name: 'Poloxamer', unit: '%', low: 16, high: 20 },
  { id: 'b', name: 'HPMC', unit: '%', low: 0.2, high: 0.6 },
  { id: 'c', name: 'Drug', unit: 'mg/mL', low: 5, high: 15 },
];

/** A design whose results come from a formula we know, so the fit can be checked. */
function designFrom(fn: (x: number[]) => number): DesignValue {
  const runs = boxBehnken(3, { centerPoints: 3 }).map((r) => ({ ...r, values: [fn(r.coded)] }));
  return {
    type: 'bb',
    centerPoints: 3,
    alpha: 'rotatable',
    factors,
    responses: [{ id: 'y', name: 'Gelation temperature', unit: '°C' }],
    runs,
  };
}

describe('model terms', () => {
  it('builds constant, main, interaction and square terms', () => {
    expect(modelTerms(2, 'linear').map((t) => t.label)).toEqual(['Constant', 'X1', 'X2']);
    expect(modelTerms(2, '2fi').map((t) => t.label)).toEqual(['Constant', 'X1', 'X2', 'X1 × X2']);
    expect(modelTerms(2, 'quadratic').map((t) => t.label)).toEqual(['Constant', 'X1', 'X2', 'X1 × X2', 'X1²', 'X2²']);
    expect(modelTerms(3, 'quadratic')).toHaveLength(10); // 1 + 3 + 3 + 3
    expect(modelTerms(2, 'linear', ['Poloxamer', 'HPMC']).map((t) => t.label)).toEqual(['Constant', 'Poloxamer', 'HPMC']);
  });

  it('works out the value of a term for a run', () => {
    expect(termValue({ label: 'x1x2', powers: [1, 1] }, [2, 3])).toBe(6);
    expect(termValue({ label: 'x1²', powers: [2, 0] }, [3, 9])).toBe(9);
    expect(termValue({ label: 'constant', powers: [0, 0] }, [5, 5])).toBe(1);
  });
});

describe('fitting a response surface', () => {
  it('recovers a quadratic model exactly from a Box-Behnken design', () => {
    // y = 32 + 3·A − 1.5·B + 0.5·C + 2·AB − 1·A²
    const truth = (x: number[]) => 32 + 3 * x[0] - 1.5 * x[1] + 0.5 * x[2] + 2 * x[0] * x[1] - 1 * x[0] ** 2;
    const fit = fitResponse(designFrom(truth), 0, 'quadratic')!;
    expect(fit.r2).toBeCloseTo(1, 9);
    expect(fit.adjR2).toBeCloseTo(1, 9);
    expect(fit.n).toBe(15);
    const byLabel = Object.fromEntries(fit.terms.map((t, i) => [t.label, fit.coefficients[i]]));
    expect(byLabel['Constant']).toBeCloseTo(32, 6);
    expect(byLabel['Poloxamer']).toBeCloseTo(3, 6);
    expect(byLabel['HPMC']).toBeCloseTo(-1.5, 6);
    expect(byLabel['Poloxamer × HPMC']).toBeCloseTo(2, 6);
    expect(byLabel['Poloxamer²']).toBeCloseTo(-1, 6);
    expect(byLabel['HPMC²']).toBeCloseTo(0, 6);
    expect(fit.equation).toContain('Gelation temperature = 32');
  });

  it('shows a poorer fit when the model is too simple', () => {
    const truth = (x: number[]) => 30 + 2 * x[0] + 5 * x[0] ** 2;
    const d = designFrom(truth);
    expect(fitResponse(d, 0, 'linear')!.r2).toBeLessThan(0.9);
    expect(fitResponse(d, 0, 'quadratic')!.r2).toBeCloseTo(1, 9);
  });

  it('uses only the runs that have a result', () => {
    const d = designFrom((x) => 30 + x[0]);
    d.runs[0].values = [null];
    d.runs[1].values = [null];
    const fit = fitResponse(d, 0, 'linear')!;
    expect(fit.n).toBe(13);
    expect(fit.used).not.toContain(1);
  });

  it('refuses when there are too few results for the model', () => {
    const d = designFrom(() => 1);
    d.runs = d.runs.map((r, i) => ({ ...r, values: [i < 5 ? 10 + i : null] }));
    expect(fitResponse(d, 0, 'quadratic')).toBeNull(); // 10 terms, 5 results
    expect(fitResponse(d, 0, 'linear')).not.toBeNull(); // 4 terms, 5 results
  });

  it('ranks which factors matter most', () => {
    const fit = fitResponse(designFrom((x) => 32 + 6 * x[0] - 1 * x[1]), 0, 'linear')!;
    const effects = effectSizes(fit);
    expect(effects[0].label).toBe('Poloxamer');
    expect(effects[0].share).toBeGreaterThan(effects[1].share);
  });

  it('compares measured with predicted', () => {
    const d = designFrom((x) => 32 + 3 * x[0]);
    const rows = observedVsPredicted(d, fitResponse(d, 0, 'linear')!);
    expect(rows).toHaveLength(15);
    for (const r of rows) expect(Math.abs(r.residual)).toBeLessThan(1e-9);
  });
});

describe('finding the best combination', () => {
  it('pushes a factor to the level that maximises the response', () => {
    const d = designFrom((x) => 32 + 3 * x[0] - 2 * x[1]);
    const fit = fitResponse(d, 0, 'linear')!;
    const best = optimize(d, [fit], [{ responseIndex: 0, goal: 'max' }])!;
    expect(best.coded[0]).toBeCloseTo(1, 6); // highest poloxamer
    expect(best.coded[1]).toBeCloseTo(-1, 6); // lowest HPMC
    expect(best.actual[0]).toBeCloseTo(20, 6);
    expect(best.actual[1]).toBeCloseTo(0.2, 6);
    expect(best.predicted[0].value).toBeCloseTo(37, 6);
    expect(best.desirability).toBeCloseTo(1, 6);
  });

  it('finds an inside optimum of a curved surface', () => {
    // highest at A = +0.5
    const d = designFrom((x) => 30 + 2 * x[0] - 2 * x[0] ** 2);
    const fit = fitResponse(d, 0, 'quadratic')!;
    const best = optimize(d, [fit], [{ responseIndex: 0, goal: 'max' }], { steps: 41 })!;
    expect(best.coded[0]).toBeCloseTo(0.5, 2);
    expect(best.predicted[0].value).toBeCloseTo(30.5, 4);
  });

  it('aims at a target value', () => {
    const d = designFrom((x) => 32 + 4 * x[0]);
    const fit = fitResponse(d, 0, 'linear')!;
    const best = optimize(d, [fit], [{ responseIndex: 0, goal: 'target', target: 33 }], { steps: 41 })!;
    expect(best.predicted[0].value).toBeCloseTo(33, 3);
  });

  it('balances two responses that pull in opposite directions', () => {
    const runs = boxBehnken(3, { centerPoints: 3 }).map((r) => ({
      ...r,
      values: [32 + 3 * r.coded[0], 80 - 20 * r.coded[0]],
    }));
    const d: DesignValue = {
      type: 'bb',
      centerPoints: 3,
      alpha: 'rotatable',
      factors,
      responses: [
        { id: 'y1', name: 'Gelation temperature', unit: '°C' },
        { id: 'y2', name: 'Release at 6 h', unit: '%' },
      ],
      runs,
    };
    const fits = [fitResponse(d, 0, 'linear')!, fitResponse(d, 1, 'linear')!];
    const best = optimize(d, fits, [
      { responseIndex: 0, goal: 'max' },
      { responseIndex: 1, goal: 'max' },
    ])!;
    expect(best.coded[0]).toBeCloseTo(0, 6); // the compromise is in the middle
    expect(best.desirability).toBeCloseTo(0.5, 6);
  });

  it('gives nothing when no goal is set', () => {
    const d = designFrom((x) => 30 + x[0]);
    expect(optimize(d, [fitResponse(d, 0, 'linear')!], [{ responseIndex: 0, goal: 'none' }])).toBeNull();
  });

  it('predicts a value for any combination', () => {
    const fit = fitResponse(designFrom((x) => 32 + 3 * x[0]), 0, 'linear')!;
    expect(predict(fit.terms, fit.coefficients, [0.5, 0, 0])).toBeCloseTo(33.5, 6);
  });
});

describe('the search stays quick', () => {
  it('uses fewer grid points when there are many factors', async () => {
    const { gridSteps, MAX_GRID_POINTS } = await import('../src/calc/rsm');
    for (let k = 1; k <= 8; k++) {
      expect(gridSteps(k) ** k).toBeLessThanOrEqual(MAX_GRID_POINTS);
      expect(gridSteps(k)).toBeGreaterThanOrEqual(3);
    }
    expect(gridSteps(2)).toBe(21);
  });
});

// ---------------------------------------------------------------------------
// Mixture models (Scheffé)
// ---------------------------------------------------------------------------

describe('Scheffé mixture models', () => {
  const components: Factor[] = [
    { id: 'g', name: 'Gellan', unit: '%', low: 0 , high: null },
    { id: 'd', name: 'DDM', unit: '%', low: 0 , high: null },
    { id: 'm', name: 'Mannitol', unit: '%', low: 0 , high: null },
  ];

  // y = 10·G + 4·D + 2·M + 12·G·D, so G and D blend better than either alone.
  const truth = (x: number[]) => 10 * x[0] + 4 * x[1] + 2 * x[2] + 12 * x[0] * x[1];

  function blendDesign(fn: (x: number[]) => number, axial = true): DesignValue {
    const runs = mixtureDesign('centroid', 3, { axial }).map((r) => ({ ...r, values: [fn(r.coded)] }));
    return {
      type: 'centroid',
      centerPoints: 0,
      alpha: 'rotatable',
      total: 100,
      totalUnit: 'g',
      factors: components,
      responses: [{ id: 'y', name: 'Viscosity', unit: 'Pa·s' }],
      runs,
    };
  }

  it('knows a mixture model when it sees one', () => {
    expect(isMixtureModel('mix-quadratic')).toBe(true);
    expect(isMixtureModel('quadratic')).toBe(false);
    expect(mixtureModelOf('mix-cubic')).toBe('special-cubic');
    expect(MODEL_NAMES['mix-quadratic']).toBe('Scheffé quadratic');
  });

  it('builds its terms with no constant in front', () => {
    const terms = modelTerms(3, 'mix-linear', ['Gellan', 'DDM', 'Mannitol']);
    expect(terms.map((t) => t.label)).toEqual(['Gellan', 'DDM', 'Mannitol']);
    expect(hasConstantTerm(terms)).toBe(false);
    expect(hasConstantTerm(modelTerms(3, 'quadratic'))).toBe(true);
    expect(linearTermCount(modelTerms(3, 'mix-quadratic'))).toBe(3);
  });

  it('recovers the coefficients it was given', () => {
    const fit = fitResponse(blendDesign(truth), 0, 'mix-quadratic')!;
    expect(fit).not.toBeNull();
    const byLabel = Object.fromEntries(fit.terms.map((t, i) => [t.label, fit.coefficients[i]]));
    expect(byLabel['Gellan']).toBeCloseTo(10, 6);
    expect(byLabel['DDM']).toBeCloseTo(4, 6);
    expect(byLabel['Mannitol']).toBeCloseTo(2, 6);
    expect(byLabel['Gellan × DDM']).toBeCloseTo(12, 6);
    expect(byLabel['Gellan × Mannitol']).toBeCloseTo(0, 6);
    expect(fit.r2).toBeCloseTo(1, 6);
  });

  it('writes the equation without a constant', () => {
    const fit = fitResponse(blendDesign(truth), 0, 'mix-quadratic')!;
    expect(fit.equation.startsWith('Viscosity = 10·Gellan')).toBe(true);
    expect(fit.equation).not.toMatch(/Constant/);
  });

  it('reports the linear part as one grouped row in the ANOVA', () => {
    // A little noise, so there is a residual to test against.
    let seed = 7;
    const noisy = (x: number[]) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return truth(x) + ((seed / 2147483648) - 0.5) * 0.4;
    };
    const fit = fitResponse(blendDesign(noisy), 0, 'mix-quadratic')!;
    const labels = fit.anova!.rows.map((r) => r.label.trim());
    expect(labels[0]).toBe('Model');
    expect(labels).toContain('Linear mixture');
    expect(labels).toContain('Gellan × DDM');
    expect(labels).not.toContain('Gellan'); // no single-component row of its own
    const linear = fit.anova!.rows.find((r) => r.label.trim() === 'Linear mixture')!;
    expect(linear.df).toBe(2); // q − 1
    // Five degrees of freedom for the model: two for the linear part and one
    // for each of the three blending terms. The sixth is spent on the mean,
    // which the components carry between them.
    expect(fit.anova!.rows[0].df).toBe(5);
    const detail = fit.anova!.rows.filter((r) => r.label.startsWith('  '));
    expect(detail.reduce((a, r) => a + r.df, 0)).toBe(5);
    expect(detail.reduce((a, r) => a + r.ss, 0)).toBeCloseTo(fit.anova!.rows[0].ss, 6);
    const blend = fit.anova!.terms.find((t) => t.label === 'Gellan × DDM')!;
    expect(blend.significant).toBe(true);
    expect(Number.isFinite(blend.vif)).toBe(true);
  });

  it('never drops a single component when it reduces the model', () => {
    const fit = reduceModel(blendDesign(truth), 0, 'mix-quadratic')!;
    const labels = fit.terms.map((t) => t.label);
    expect(labels).toContain('Gellan');
    expect(labels).toContain('DDM');
    expect(labels).toContain('Mannitol');
  });

  it('searches the simplex, not the cube, for the best blend', () => {
    const design = blendDesign(truth);
    const fit = fitResponse(design, 0, 'mix-quadratic')!;
    const best = optimize(design, [fit], [{ responseIndex: 0, goal: 'max' }], { steps: 40 })!;
    expect(best).not.toBeNull();
    expect(best.coded.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(best.coded.every((x) => x >= 0)).toBe(true);
    // The maximum of 10G + 4D + 12GD on the G-D edge sits a little above half gellan.
    expect(best.coded[0]).toBeGreaterThan(0.5);
    expect(best.coded[2]).toBeCloseTo(0, 6);
    // And the answer comes back as real amounts of a 100 g batch.
    expect((best.actual as number[]).reduce((a, b) => a + (b ?? 0), 0)).toBeCloseTo(100, 6);
  });

  it('counts the right number of grid points on the simplex', () => {
    expect(simplexGrid(3, 2)).toHaveLength(6); // C(4, 2)
    expect(simplexGrid(2, 4)).toHaveLength(5);
    for (const p of simplexGrid(4, 6)) expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(simplexSteps(3)).toBeGreaterThan(10);
  });
});
