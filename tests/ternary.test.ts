import { describe, expect, it } from 'vitest';
import { mixtureDesign, type DesignValue, type Factor } from '../src/calc/doe';
import { fitResponse } from '../src/calc/rsm';
import { ternaryBest, ternaryContours, ternaryGrid, ternaryXY, type Blend } from '../src/calc/ternary';
import { contourLevels } from '../src/calc/surface';

const components: Factor[] = [
  { id: 'g', name: 'Gellan', unit: '%', low: 0, high: null },
  { id: 'd', name: 'DDM', unit: '%', low: 0, high: null },
  { id: 'm', name: 'Mannitol', unit: '%', low: 0, high: null },
];

// y is highest at pure gellan, with a positive blend between gellan and DDM.
const truth = (x: number[]) => 10 * x[0] + 4 * x[1] + 2 * x[2] + 12 * x[0] * x[1];

function fitOf(fn: (x: number[]) => number) {
  const design: DesignValue = {
    type: 'centroid',
    centerPoints: 0,
    alpha: 'rotatable',
    total: 100,
    factors: components,
    responses: [{ id: 'y', name: 'Viscosity', unit: 'Pa·s' }],
    runs: mixtureDesign('centroid', 3, { axial: true }).map((r) => ({ ...r, values: [fn(r.coded)] })),
  };
  return fitResponse(design, 0, 'mix-quadratic')!;
}

describe('the triangle grid', () => {
  const grid = ternaryGrid(fitOf(truth), 3, [0, 1, 2], {}, 10);

  it('covers the whole triangle with points that add up to the batch', () => {
    expect(grid.points).toHaveLength(((10 + 1) * (10 + 2)) / 2); // 66
    for (const p of grid.points) expect(p[0] + p[1] + p[2]).toBeCloseTo(1, 10);
    expect(grid.span).toBe(1);
  });

  it('fills the triangle with little triangles and no gaps', () => {
    // n² little triangles: n upward in the bottom row down to 1 at the top,
    // plus the downward ones between them.
    expect(grid.triangles).toHaveLength(100);
    const area = (t: { corners: [Blend, Blend, Blend] }) => {
      const [a, b, c] = t.corners.map((p) => ternaryXY(p, [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]));
      return Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
    };
    const total = grid.triangles.reduce((s, t) => s + area(t), 0);
    expect(total).toBeCloseTo(0.5, 10); // the whole unit triangle
  });

  it('predicts the corners as the pure components', () => {
    const corners = grid.points
      .map((p, i) => ({ p, v: grid.values[i] }))
      .filter(({ p }) => p.some((x) => x === 1));
    expect(corners).toHaveLength(3);
    expect(corners.map((c) => Math.round(c.v)).sort((a, b) => a - b)).toEqual([2, 4, 10]);
  });

  it('finds the best blend in the triangle', () => {
    const best = ternaryBest(grid)!;
    expect(best.value).toBeGreaterThan(10); // better than gellan on its own
    expect(best.blend[2]).toBeCloseTo(0, 6); // no mannitol in it
    expect(ternaryBest(grid, 'min')!.value).toBeCloseTo(2, 6); // pure mannitol
  });

  it('holds the other components steady when there are more than three', () => {
    const four = ternaryGrid(fitOf(truth), 4, [0, 1, 2], { 3: 0.2 }, 6);
    expect(four.span).toBeCloseTo(0.8, 10);
    for (const p of four.points) expect(p[0] + p[1] + p[2]).toBeCloseTo(1, 10);
  });
});

describe('the contour lines', () => {
  const grid = ternaryGrid(fitOf(truth), 3, [0, 1, 2], {}, 20);

  it('draws a closed set of segments for every level inside the range', () => {
    const levels = contourLevels(grid.min, grid.max, 6);
    const segments = ternaryContours(grid, levels);
    expect(segments.length).toBeGreaterThan(20);
    for (const s of segments) {
      expect(s.from[0] + s.from[1] + s.from[2]).toBeCloseTo(1, 8);
      expect(s.to[0] + s.to[1] + s.to[2]).toBeCloseTo(1, 8);
      expect(levels).toContain(s.level);
    }
  });

  it('draws nothing for a level the surface never reaches', () => {
    expect(ternaryContours(grid, [grid.max + 100])).toEqual([]);
  });
});

describe('placing a blend on the page', () => {
  const corners = [
    { x: 50, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 },
  ];

  it('puts each pure component at its own corner and the centroid in the middle', () => {
    expect(ternaryXY([1, 0, 0], corners)).toEqual({ x: 50, y: 0 });
    expect(ternaryXY([0, 1, 0], corners)).toEqual({ x: 0, y: 100 });
    expect(ternaryXY([0, 0, 1], corners)).toEqual({ x: 100, y: 100 });
    const mid = ternaryXY([1 / 3, 1 / 3, 1 / 3], corners);
    expect(mid.x).toBeCloseTo(50, 10);
    expect(mid.y).toBeCloseTo(200 / 3, 10);
  });
});
