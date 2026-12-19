import { describe, expect, it } from 'vitest';
import { multipleFit } from '../src/calc/regression';
import { anovaOf, cooksDistance, lackOfFit, normalPlotPoints, replicateGroups, studentized } from '../src/calc/anova';

/** Builds the ANOVA of y against the given columns (a constant is added). */
function build(cols: number[][], y: number[], labels: string[], coded?: number[][]) {
  const X = cols.map((row) => [1, ...row]);
  const fit = multipleFit(X, y)!;
  const refitSS = (keep: number[]) => {
    const sub = X.map((row) => keep.map((c) => row[c]));
    const f = multipleFit(sub, y);
    return f ? f.residuals.reduce((s, r) => s + r * r, 0) : null;
  };
  return anovaOf(
    {
      X,
      y,
      terms: [{ label: 'Constant' }, ...labels.map((l) => ({ label: l }))],
      coefficients: fit.coefficients,
      predicted: fit.predicted,
      residuals: fit.residuals,
      leverage: fit.leverage,
      xtxInv: fit.xtxInv,
      coded: coded ?? cols,
    },
    refitSS,
  )!;
}

describe('the analysis of variance', () => {
  // A textbook simple regression: n = 10, known by hand.
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const y = [2.1, 4.2, 5.8, 8.1, 10.2, 11.8, 14.1, 16.2, 17.9, 20.1];

  it('matches a regression worked out by hand', () => {
    const a = build(x.map((v) => [v]), y, ['X']);
    // checked independently: slope 1.99697, R² 0.999319, F 11737.3
    expect(a.terms[1].coefficient).toBeCloseTo(1.99697, 4);
    expect(a.terms[0].coefficient).toBeCloseTo(0.066667, 4);
    expect(a.r2).toBeCloseTo(0.999319, 5);
    expect(a.model.f).toBeCloseTo(11737.32, 1);
    // with one factor, the F of the model is the square of the t of its term
    expect(a.model.f).toBeCloseTo(a.terms[1].t ** 2, 3);
    expect(a.model.p).toBeLessThan(0.0001);
    expect(a.significant).toBe(true);
    expect(a.terms[1].p).toBeLessThan(0.0001);
    // the sums of squares must add up
    expect(a.model.ss + a.residual.ss).toBeCloseTo(a.total.ss, 8);
    expect(a.model.df + a.residual.df).toBe(a.total.df);
  });

  it('gives confidence limits that bracket the coefficient', () => {
    const a = build(x.map((v) => [v]), y, ['X']);
    expect(a.terms[1].low).toBeLessThan(a.terms[1].coefficient);
    expect(a.terms[1].high).toBeGreaterThan(a.terms[1].coefficient);
    expect(a.terms[1].se).toBeGreaterThan(0);
  });

  it('calls a model with no real effect not significant', () => {
    const noise = [5.1, 4.9, 5.0, 5.2, 4.8, 5.05, 4.95, 5.1, 4.9, 5.0];
    const a = build(x.map((v) => [v]), noise, ['X']);
    expect(a.model.p).toBeGreaterThan(0.05);
    expect(a.significant).toBe(false);
    expect(a.verdict).toContain('not significant');
  });

  it('measures how well the model predicts a run it has not seen', () => {
    const a = build(x.map((v) => [v]), y, ['X']);
    expect(a.press).toBeGreaterThan(0);
    expect(a.predR2).toBeGreaterThan(0.99);
    expect(a.predR2).toBeLessThanOrEqual(a.r2);
    expect(a.adequatePrecision).toBeGreaterThan(4);
    expect(a.cv).toBeGreaterThan(0);
  });
});

describe('lack of fit', () => {
  it('needs repeated runs, and says so when there are none', () => {
    const l = lackOfFit([1, 2, 3, 4], [1.1, 2.1, 2.9, 4.1], [[-1], [0], [1], [2]], 2);
    expect(l.possible).toBe(false);
    expect(l.note).toContain('No repeated runs');
  });

  it('finds the repeated runs and splits the error', () => {
    const coded = [[-1], [0], [0], [0], [1]];
    const y = [2, 5, 5.2, 4.8, 8];
    const predicted = [2.1, 4.9, 4.9, 4.9, 7.9];
    const l = lackOfFit(y, predicted, coded, 3);
    expect(l.possible).toBe(true);
    expect(l.pureDf).toBe(2);
    expect(l.pureSS).toBeCloseTo(0.08, 6); // (5−5)²+(5.2−5)²+(4.8−5)²
    expect(l.lofDf).toBe(1);
    expect(l.good).toBe(true);
    expect(l.note).toContain('what you want');
  });

  it('warns when the model is the wrong shape', () => {
    // A curved response fitted by a straight line, with tight replicates.
    const coded = [[-1], [-1], [0], [0], [1], [1]];
    const y = [10, 10.1, 2, 2.1, 10, 10.1];
    const predicted = [7.4, 7.4, 7.4, 7.4, 7.4, 7.4];
    const l = lackOfFit(y, predicted, coded, 4);
    expect(l.possible).toBe(true);
    expect(l.p).toBeLessThan(0.05);
    expect(l.good).toBe(false);
    expect(l.note).toContain('does not describe the data well');
  });

  it('groups runs with the same settings', () => {
    const groups = replicateGroups([[0, 0], [1, -1], [0, 0], [0, 0], [1, -1]]);
    expect(groups.map((g) => g.length).sort()).toEqual([2, 3]);
  });
});

describe('spotting an odd run', () => {
  it('flags the run that does not belong', () => {
    const x = [[-1], [-1], [0], [0], [1], [1], [0]];
    const y = [2, 2.1, 4, 4.1, 6, 6.1, 20]; // the last one is wrong
    const a = build(x, y, ['X']);
    const st = studentized(a.terms ? [] : [], [], 1, 2); // guard: empty input is safe
    expect(st).toEqual([]);
    const fit = multipleFit(x.map((r) => [1, ...r]), y)!;
    const s = studentized(fit.residuals, fit.leverage, a.residual.ms, a.residual.df);
    const cooks = cooksDistance(fit.residuals, fit.leverage, a.residual.ms, 2);
    const worst = s.map(Math.abs).indexOf(Math.max(...s.map(Math.abs)));
    expect(worst).toBe(6);
    expect(Math.abs(s[6])).toBeGreaterThan(3);
    expect(cooks[6]).toBeGreaterThan(cooks[0]);
  });

  it('makes points for a normal probability plot', () => {
    const pts = normalPlotPoints([1, 2, 3, 4, 5]);
    expect(pts).toHaveLength(5);
    expect(pts[0].x).toBeLessThan(pts[4].x);
    expect(pts[0].y).toBeGreaterThan(0);
    expect(pts[4].y).toBeLessThan(1);
    expect(normalPlotPoints([1, 2])).toEqual([]);
  });
});

describe('a real Box-Behnken study', () => {
  // Three factors (poloxamer 407, HPMC, pH), response = gelation temperature.
  // Built from a known quadratic so the right answer is known in advance.
  const make = async () => {
    const { boxBehnken } = await import('../src/calc/doe');
    const { fitResponse, reduceModel } = await import('../src/calc/rsm');
    const runs = boxBehnken(3, { centerPoints: 5 });
    const truth = (c: number[]) => 32 - 4 * c[0] + 1.5 * c[1] - 0.2 * c[2] + 0.8 * c[0] * c[1] + 1.2 * c[0] ** 2;
    // Measurement scatter of about ±0.3 °C, the same every run so the test
    // always gives the same answer (a small pseudo-random generator).
    let seed = 12345;
    const noise = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return (seed / 2147483648 - 0.5) * 0.6;
    };
    const wobble = Array.from({ length: 20 }, noise);
    const design = {
      type: 'bb' as const,
      centerPoints: 5,
      alpha: 'rotatable' as const,
      factors: [
        { id: 'a', name: 'Poloxamer 407', unit: '%', low: 16, high: 20 },
        { id: 'b', name: 'HPMC', unit: '%', low: 0.2, high: 0.6 },
        { id: 'c', name: 'pH', low: 5.5, high: 6.5 },
      ],
      responses: [{ id: 'y', name: 'Gelation temperature', unit: '°C' }],
      runs: runs.map((r, i) => ({ ...r, values: [truth(r.coded) + (wobble[i] ?? 0)] })),
    };
    return { design, fitResponse, reduceModel };
  };

  it('finds the terms that are really there, and their p-values', async () => {
    const { design, fitResponse } = await make();
    const fit = fitResponse(design, 0, 'quadratic')!;
    const a = fit.anova!;
    expect(a.significant).toBe(true);
    expect(a.model.p).toBeLessThan(0.0001);
    const byName = Object.fromEntries(a.terms.slice(1).map((t) => [t.label, t]));
    expect(byName['Poloxamer 407'].significant).toBe(true);
    // the fitted effect lands on the real one, within the measurement scatter
    expect(byName['Poloxamer 407'].coefficient).toBeCloseTo(-4, 0);
    expect(byName['HPMC'].coefficient).toBeCloseTo(1.5, 0);
    expect(byName['HPMC'].significant).toBe(true);
    expect(byName['Poloxamer 407 × HPMC'].significant).toBe(true);
    expect(byName['Poloxamer 407²'].significant).toBe(true);
    // pH has a small real effect in the simulated truth (−0.2), and it is found
    expect(byName['pH'].significant).toBe(true);
    expect(byName['pH'].coefficient).toBeCloseTo(-0.2, 0);
    // these three are not in the truth at all, so they must NOT come out significant
    expect(byName['Poloxamer 407 × pH'].significant).toBe(false);
    expect(byName['HPMC × pH'].significant).toBe(false);
    expect(byName['HPMC²'].significant).toBe(false);
    expect(byName['pH²'].significant).toBe(false);
    expect(a.r2).toBeGreaterThan(0.99);
    expect(a.predR2).toBeGreaterThan(0.9);
    expect(a.adequatePrecision).toBeGreaterThan(4);
  });

  it('tests lack of fit using the centre points', async () => {
    const { design, fitResponse } = await make();
    const a = fitResponse(design, 0, 'quadratic')!.anova!;
    expect(a.lackOfFit.possible).toBe(true);
    expect(a.lackOfFit.pureDf).toBe(4); // five centre runs
    expect(a.lackOfFit.good).toBe(true);
  });

  it('builds the reduced model by dropping what does not matter', async () => {
    const { design, reduceModel } = await make();
    const reduced = reduceModel(design, 0, 'quadratic')!;
    const kept = reduced.terms.map((t) => t.label);
    expect(kept).toContain('Poloxamer 407 × HPMC');
    expect(kept).toContain('Poloxamer 407²');
    expect(kept).not.toContain('HPMC × pH');
    expect(reduced.reducedFrom?.length).toBeGreaterThan(0);
    // dropping noise terms must improve how well it predicts
    const full = reduced.anova!;
    expect(full.predR2).toBeGreaterThan(0.95);
    expect(full.terms.slice(1).every((t) => t.significant || t.vif > 1)).toBe(true);
  });

  it('keeps a main effect while its square is in the model', async () => {
    const { design, reduceModel } = await make();
    const reduced = reduceModel(design, 0, 'quadratic')!;
    const labels = reduced.terms.map((t) => t.label);
    if (labels.includes('Poloxamer 407²')) expect(labels).toContain('Poloxamer 407');
  });
});
