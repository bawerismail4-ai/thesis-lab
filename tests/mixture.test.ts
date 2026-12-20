import { describe, expect, it } from 'vitest';
import {
  axialBlends,
  biggestModel,
  blendingReading,
  blendsAddUp,
  checkBounds,
  dedupeBlends,
  fromPseudo,
  mixtureEquation,
  mixtureSummary,
  mixtureTerms,
  outOfBounds,
  overallCentroid,
  simplexCentroid,
  simplexLattice,
  termsNeeded,
  toPseudo,
} from '../src/calc/mixture';

/** C(n, r), for the published point counts. */
const choose = (n: number, r: number) => {
  let c = 1;
  for (let i = 1; i <= r; i++) c = (c * (n - r + i)) / i;
  return Math.round(c);
};

describe('simplex lattice', () => {
  it('has C(q + m − 1, m) points', () => {
    for (let q = 2; q <= 5; q++) {
      for (let m = 1; m <= 4; m++) {
        const rows = simplexLattice(q, m);
        expect(rows).toHaveLength(choose(q + m - 1, m));
        expect(rows[0]).toHaveLength(q);
      }
    }
  });

  it('gives the pure components at degree 1 and the 50:50 blends at degree 2', () => {
    expect(simplexLattice(3, 1)).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    const two = simplexLattice(3, 2);
    expect(two).toHaveLength(6);
    expect(two).toContainEqual([0.5, 0.5, 0]);
    expect(two).toContainEqual([0, 0.5, 0.5]);
  });

  it('always adds up to the whole mixture', () => {
    expect(blendsAddUp(simplexLattice(4, 3))).toBe(true);
    expect(blendsAddUp(simplexCentroid(4))).toBe(true);
    expect(blendsAddUp(axialBlends(3))).toBe(true);
    expect(blendsAddUp([[0.5, 0.4, 0]])).toBe(false);
  });

  it('refuses a design it cannot build', () => {
    expect(() => simplexLattice(1, 2)).toThrow(/at least two components/);
    expect(() => simplexLattice(3, 5)).toThrow(/1 to 4/);
    expect(() => simplexCentroid(7)).toThrow(/six components/);
  });
});

describe('simplex centroid', () => {
  it('has 2^q − 1 points, pure components first', () => {
    for (let q = 2; q <= 5; q++) expect(simplexCentroid(q)).toHaveLength(2 ** q - 1);
    const three = simplexCentroid(3);
    expect(three.slice(0, 3)).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(three[three.length - 1]).toEqual(overallCentroid(3));
  });

  it('puts the axial checks inside the simplex, not on its edges', () => {
    const axial = axialBlends(3);
    expect(axial).toHaveLength(3);
    for (const row of axial) expect(row.every((x) => x > 0)).toBe(true);
    expect(axial[0][0]).toBeCloseTo((1 / 3 + 1) / 2, 10);
  });

  it('drops a blend that is already in the list', () => {
    const rows = dedupeBlends([...simplexLattice(3, 2), overallCentroid(3), overallCentroid(3)]);
    expect(rows).toHaveLength(7);
  });
});

describe('lower bounds', () => {
  const low = [0.2, 0.1, 0]; // never less than 20 % of the first, 10 % of the second

  it('maps a pseudo-component back to the real proportion and round-trips', () => {
    const real = fromPseudo([1, 0, 0], low);
    expect(real[0]).toBeCloseTo(0.9, 10); // 0.2 + 1 × 0.7
    expect(real[1]).toBeCloseTo(0.1, 10);
    expect(real.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(toPseudo(real, low)).toEqual(expect.arrayContaining([expect.closeTo(1, 10)]));
    const back = toPseudo(fromPseudo([0.25, 0.5, 0.25], low), low);
    expect(back[0]).toBeCloseTo(0.25, 10);
    expect(back[1]).toBeCloseTo(0.5, 10);
  });

  it('says when the lower bounds leave nothing to vary', () => {
    const bad = checkBounds({ low: [0.6, 0.5, 0] }, ['A', 'B', 'C']);
    expect(bad.ok).toBe(false);
    expect(bad.problems[0]).toMatch(/leaves nothing to vary/);
    const good = checkBounds({ low }, ['A', 'B', 'C']);
    expect(good.ok).toBe(true);
    expect(good.span).toBeCloseTo(0.7, 10);
  });

  it('catches an upper bound below the lower one', () => {
    const check = checkBounds({ low, high: [0.1, null, null] }, ['Gellan', 'DDM', 'Water']);
    expect(check.ok).toBe(false);
    expect(check.problems.join(' ')).toMatch(/Gellan/);
  });

  it('points at the blends that break an upper bound', () => {
    const rows = simplexLattice(3, 1);
    expect(outOfBounds(rows, { low: [0, 0, 0], high: [0.6, null, null] })).toEqual([0]);
    expect(outOfBounds(rows, { low: [0, 0, 0] })).toEqual([]);
  });
});

describe('the Scheffé model', () => {
  it('has no constant, and the published number of terms', () => {
    const terms = mixtureTerms(3, 'quadratic', ['Gellan', 'DDM', 'Water']);
    expect(terms.every((t) => t.powers.some((p) => p > 0))).toBe(true);
    expect(terms.map((t) => t.label)).toEqual([
      'Gellan',
      'DDM',
      'Water',
      'Gellan × DDM',
      'Gellan × Water',
      'DDM × Water',
    ]);
    expect(termsNeeded(3, 'linear')).toBe(3);
    expect(termsNeeded(3, 'quadratic')).toBe(6);
    expect(termsNeeded(3, 'special-cubic')).toBe(7);
    expect(termsNeeded(4, 'special-cubic')).toBe(14);
  });

  it('picks the biggest model the blends can support, keeping one spare', () => {
    expect(biggestModel(3, 3)).toBe('linear');
    expect(biggestModel(3, 6)).toBe('linear'); // six terms, six blends: no residual left
    expect(biggestModel(3, 7)).toBe('quadratic');
    expect(biggestModel(3, 8)).toBe('special-cubic');
    expect(biggestModel(4, 10)).toBe('linear');
    expect(biggestModel(4, 11)).toBe('quadratic');
  });

  it('reads a blending coefficient the way a paper would', () => {
    expect(blendingReading('Gellan', 42, false)).toMatch(/pure component/);
    expect(blendingReading('Gellan × DDM', 12, true)).toMatch(/synergism/);
    expect(blendingReading('Gellan × DDM', -12, true)).toMatch(/antagonism/);
    expect(blendingReading('Gellan × DDM', 0, true)).toMatch(/additively/);
  });

  it('writes the equation with no constant in front', () => {
    const terms = mixtureTerms(2, 'quadratic', ['A', 'B']);
    const eq = mixtureEquation('Viscosity', terms, [10, 20, -4]);
    expect(eq).toBe('Viscosity = 10·A + 20·B − 4·A·B');
  });

  it('summarises the design in one line', () => {
    expect(mixtureSummary('lattice', 3, 2, 6, { centroid: false, axial: false })).toBe(
      'Simplex lattice {3, 2} · 3 components · 6 blends',
    );
    expect(mixtureSummary('centroid', 3, 2, 10, { centroid: true, axial: true })).toMatch(/axial check blends/);
  });
});
