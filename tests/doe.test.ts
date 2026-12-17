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
