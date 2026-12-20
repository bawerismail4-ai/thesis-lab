import { describe, expect, it } from 'vitest';
import {
  actualValue,
  boxBehnken,
  buildDesign,
  centralComposite,
  centerOf,
  designSummary,
  factorialPoints,
  fullFactorial,
  randomOrder,
  resolveAlpha,
  rotatableAlpha,
  stepOf,
  DESIGN_NAMES,
  fractionalFactorial,
  isMixtureDesign,
  isScreeningDesign,
  mixtureAmounts,
  mixtureDesign,
  mixtureRow,
  mixtureTotal,
  optionsOf,
  plackettBurman,
  regenerateRuns,
  type DesignValue,
  type Factor,
} from '../src/calc/doe';

const poloxamer: Factor = { id: 'x1', name: 'Poloxamer 407', unit: '%', low: 16, high: 20 };

describe('Box-Behnken design', () => {
  it('has the standard number of runs', () => {
    expect(boxBehnken(3).length).toBe(15); // 12 + 3 centres
    expect(boxBehnken(4).length).toBe(27); // 24 + 3
    expect(boxBehnken(5).length).toBe(43); // 40 + 3
    expect(boxBehnken(3, { centerPoints: 5 }).length).toBe(17);
  });

  it('runs each pair of factors at its four corners, others centred', () => {
    const runs = boxBehnken(3, { centerPoints: 0 });
    expect(runs).toHaveLength(12);
    for (const r of runs) {
      const atLevel = r.coded.filter((c) => c !== 0);
      expect(atLevel).toHaveLength(2); // exactly two factors move
      expect(atLevel.every((c) => Math.abs(c) === 1)).toBe(true);
    }
    // the four corners of factors 1 and 2
    expect(runs.slice(0, 4).map((r) => r.coded)).toEqual([
      [-1, -1, 0],
      [1, -1, 0],
      [-1, 1, 0],
      [1, 1, 0],
    ]);
  });

  it('never runs every factor at an extreme at once (its main advantage)', () => {
    for (const r of boxBehnken(4)) expect(r.coded.every((c) => c !== 0)).toBe(false);
  });

  it('refuses a factor count it cannot handle', () => {
    expect(() => boxBehnken(2)).toThrow(/3 to 5/);
    expect(() => boxBehnken(6)).toThrow(/3 to 5/);
  });
});

describe('central composite design', () => {
  it('has factorial, star and centre runs', () => {
    const runs = centralComposite(3, { centerPoints: 6 });
    expect(runs.filter((r) => r.kind === 'factorial')).toHaveLength(8); // 2^3
    expect(runs.filter((r) => r.kind === 'axial')).toHaveLength(6); // 2k
    expect(runs.filter((r) => r.kind === 'center')).toHaveLength(6);
    expect(runs).toHaveLength(20);
  });

  it('uses the rotatable star distance by default', () => {
    expect(rotatableAlpha(2)).toBeCloseTo(1.41421, 5);
    expect(rotatableAlpha(3)).toBeCloseTo(1.68179, 5);
    expect(rotatableAlpha(4)).toBeCloseTo(2, 10);
    const star = centralComposite(3).filter((r) => r.kind === 'axial')[0];
    expect(Math.max(...star.coded.map(Math.abs))).toBeCloseTo(1.68179, 5);
  });

  it('can sit the star points on the faces of the cube', () => {
    const star = centralComposite(3, { alpha: 'face' }).filter((r) => r.kind === 'axial');
    for (const r of star) expect(Math.max(...r.coded.map(Math.abs))).toBe(1);
    expect(resolveAlpha(3, 'face')).toBe(1);
    expect(resolveAlpha(3, 2.5)).toBe(2.5);
  });

  it('moves one factor at a time in the star runs', () => {
    for (const r of centralComposite(4).filter((x) => x.kind === 'axial')) {
      expect(r.coded.filter((c) => c !== 0)).toHaveLength(1);
    }
  });
});

describe('factorial points', () => {
  it('gives every combination of −1 and +1', () => {
    expect(factorialPoints(2)).toEqual([
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]);
    expect(factorialPoints(4)).toHaveLength(16);
    expect(fullFactorial(3, { centerPoints: 2 })).toHaveLength(10);
  });
});

describe('coded levels to real amounts', () => {
  it('turns −1, 0, +1 into the amounts to weigh', () => {
    expect(centerOf(poloxamer)).toBe(18);
    expect(stepOf(poloxamer)).toBe(2);
    expect(actualValue(poloxamer, -1)).toBe(16);
    expect(actualValue(poloxamer, 0)).toBe(18);
    expect(actualValue(poloxamer, 1)).toBe(20);
  });

  it('handles star points beyond the chosen range', () => {
    expect(actualValue(poloxamer, 1.68179)).toBeCloseTo(21.3636, 4);
    expect(actualValue(poloxamer, -1.68179)).toBeCloseTo(14.6364, 4);
  });

  it('respects a centre level that is not the midpoint', () => {
    const f: Factor = { ...poloxamer, center: 17 };
    expect(actualValue(f, 0)).toBe(17);
    expect(actualValue(f, 1)).toBe(19);
  });

  it('gives nothing when the levels are not filled in', () => {
    expect(actualValue({ id: 'x', name: 'x', low: null, high: null }, 1)).toBeNull();
  });
});

describe('run order and summary', () => {
  it('shuffles every run exactly once', () => {
    let seed = 1;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const order = randomOrder(15, rnd);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 15 }, (_, i) => i));
  });

  it('describes the design in words', () => {
    const runs = buildDesign('bb', 3);
    expect(designSummary('bb', 3, runs)).toBe('Box-Behnken design · 3 factors · 15 runs · 3 centre point(s)');
    expect(designSummary('ccd', 3, centralComposite(3))).toContain('alpha = 1.682');
  });
});

// ---------------------------------------------------------------------------
// Screening and mixture designs
// ---------------------------------------------------------------------------

describe('fractional factorial design', () => {
  it('halves the runs and keeps the centre points', () => {
    expect(fractionalFactorial(4, { fraction: 1 })).toHaveLength(8);
    expect(fractionalFactorial(4, { fraction: 1, centerPoints: 3 })).toHaveLength(11);
    expect(fractionalFactorial(5, { fraction: 2 })).toHaveLength(8);
  });

  it('marks the corner runs as factorial and the centres as centre runs', () => {
    const runs = fractionalFactorial(4, { fraction: 1, centerPoints: 2 });
    expect(runs.filter((r) => r.kind === 'factorial')).toHaveLength(8);
    expect(runs.filter((r) => r.kind === 'center')).toHaveLength(2);
    expect(runs[8].coded).toEqual([0, 0, 0, 0]);
  });

  it('refuses a size it has no published generators for', () => {
    expect(() => fractionalFactorial(2, { fraction: 1 })).toThrow(/3 to 8 factors/);
    expect(() => fractionalFactorial(4, { fraction: 3 })).toThrow(/No published generators/);
  });
});

describe('Plackett-Burman design', () => {
  it('picks the smallest size that holds the factors', () => {
    expect(plackettBurman(6)).toHaveLength(12);
    expect(plackettBurman(14)).toHaveLength(20);
    expect(plackettBurman(6, { pbRuns: 20 })).toHaveLength(20);
    expect(plackettBurman(6, { centerPoints: 3 })).toHaveLength(15);
  });

  it('sets every factor at a high or low level in every run but the centres', () => {
    for (const r of plackettBurman(7)) expect(r.coded.every((c) => Math.abs(c) === 1)).toBe(true);
  });
});

describe('mixture designs', () => {
  const components: Factor[] = [
    { id: 'g', name: 'Gellan gum', unit: '%', low: 0 , high: null },
    { id: 'd', name: 'DDM', unit: '%', low: 0 , high: null },
    { id: 'm', name: 'Mannitol', unit: '%', low: 0 , high: null },
  ];

  it('knows which types are mixtures and which are screens', () => {
    expect(isMixtureDesign('lattice')).toBe(true);
    expect(isMixtureDesign('centroid')).toBe(true);
    expect(isMixtureDesign('bb')).toBe(false);
    expect(isScreeningDesign('pb')).toBe(true);
    expect(isScreeningDesign('fractional')).toBe(true);
    expect(isScreeningDesign('factorial')).toBe(false);
    expect(DESIGN_NAMES.lattice).toBe('Simplex lattice');
  });

  it('builds a {3,2} lattice with the centroid added', () => {
    const runs = mixtureDesign('lattice', 3, { degree: 2 });
    expect(runs).toHaveLength(7); // 6 lattice points + the overall centroid
    expect(runs[6].kind).toBe('centroid');
    for (const r of runs) expect(r.coded.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it('adds the axial check blends when asked', () => {
    const runs = mixtureDesign('centroid', 3, { axial: true });
    expect(runs).toHaveLength(10); // 7 centroid points + 3 axial checks
    expect(runs.filter((r) => r.kind === 'check')).toHaveLength(3);
  });

  it('never repeats a blend', () => {
    const runs = mixtureDesign('lattice', 3, { degree: 3, centroid: true, axial: true });
    const keys = new Set(runs.map((r) => r.coded.map((x) => x.toFixed(6)).join(',')));
    expect(keys.size).toBe(runs.length);
  });

  it('turns a blend into real amounts that add up to the batch', () => {
    const amounts = mixtureAmounts(components, [0.5, 0.5, 0], 100);
    expect(amounts).toEqual([50, 50, 0]);
    expect(mixtureAmounts(components, [1 / 3, 1 / 3, 1 / 3], 30).reduce((a, b) => a + b, 0)).toBeCloseTo(30, 10);
  });

  it('respects a lower bound: the pseudo-component is mapped back', () => {
    const bounded: Factor[] = [
      { id: 'g', name: 'Gellan gum', unit: '%', low: 20 , high: null },
      { id: 'd', name: 'DDM', unit: '%', low: 10 , high: null },
      { id: 'm', name: 'Mannitol', unit: '%', low: 0 , high: null },
    ];
    const amounts = mixtureAmounts(bounded, [1, 0, 0], 100);
    expect(amounts[0]).toBeCloseTo(90, 10); // 20 + 70
    expect(amounts[1]).toBeCloseTo(10, 10);
    expect(amounts[2]).toBeCloseTo(0, 10);
    expect(amounts.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
  });

  it('describes itself in the summary line', () => {
    const runs = mixtureDesign('lattice', 3, { degree: 2, axial: true });
    const text = designSummary('lattice', 3, runs, { degree: 2 });
    expect(text).toMatch(/Simplex lattice \{3, 2\}/);
    expect(text).toMatch(/3 components/);
    expect(text).toMatch(/axial check blends/);
  });

  it('rebuilds the blends of a stored design and keeps the results', () => {
    const d: DesignValue = {
      type: 'lattice',
      centerPoints: 0,
      alpha: 'rotatable',
      degree: 2,
      total: 50,
      totalUnit: 'g',
      factors: components,
      responses: [{ id: 'y', name: 'Viscosity', unit: 'Pa·s' }],
      runs: mixtureDesign('lattice', 3, { degree: 2 }).map((r, i) => ({ ...r, values: [i + 1] })),
    };
    expect(optionsOf(d).degree).toBe(2);
    expect(mixtureTotal(d)).toBe(50);
    expect(mixtureRow(d, d.runs[0]).reduce((a, b) => a + b, 0)).toBeCloseTo(50, 10);
    const again = regenerateRuns(d);
    expect(again.runs).toHaveLength(7);
    expect(again.runs.map((r) => r.values[0])).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('the summary line', () => {
  it('writes the fraction and the resolution of a screening design', () => {
    const runs = fractionalFactorial(5, { fraction: 2, centerPoints: 3 });
    const text = designSummary('fractional', 5, runs, { fraction: 2, centerPoints: 3 });
    expect(text).toMatch(/Fractional factorial 2\^\(5−2\) design/);
    expect(text).toMatch(/11 runs/);
    expect(text).toMatch(/resolution III/);
    expect(designSummary('pb', 6, plackettBurman(6), {})).toMatch(/Plackett-Burman design · 6 factors · 12 runs/);
  });
});
