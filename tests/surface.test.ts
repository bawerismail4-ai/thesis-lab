import { describe, expect, it } from 'vitest';
import { contourLevels, contourSegments, heatColour, surfaceGrid, surfacePatches } from '../src/calc/surface';
import { modelTerms, type ResponseFit } from '../src/calc/rsm';
import type { Factor } from '../src/calc/doe';

const factors: Factor[] = [
  { id: 'a', name: 'Poloxamer', unit: '%', low: 16, high: 20 },
  { id: 'b', name: 'HPMC', unit: '%', low: 0.2, high: 0.6 },
];

/** A made-up fit: z = 30 − 4·A + 2·B (a tilted plane). */
const plane = {
  terms: modelTerms(2, 'linear', ['Poloxamer', 'HPMC']),
  coefficients: [30, -4, 2],
} as unknown as ResponseFit;

describe('the response surface grid', () => {
  it('covers the design space in real units', () => {
    const g = surfaceGrid(plane, factors, 0, 1, {}, 5);
    expect(g.xs).toEqual([-1, -0.5, 0, 0.5, 1]);
    expect(g.xActual[0]).toBe(16); // coded −1 is 16 %
    expect(g.xActual[4]).toBe(20);
    expect(g.yActual[0]).toBeCloseTo(0.2, 10);
    expect(g.z).toHaveLength(5);
    expect(g.z[0]).toHaveLength(5);
  });

  it('predicts the right value at each corner', () => {
    const g = surfaceGrid(plane, factors, 0, 1, {}, 3);
    // z = 30 − 4A + 2B: at A=−1, B=−1 → 32; at A=+1, B=+1 → 28
    expect(g.z[0][0]).toBeCloseTo(32, 10);
    expect(g.z[2][2]).toBeCloseTo(28, 10);
    expect(g.min).toBeCloseTo(24, 10); // A=+1, B=−1
    expect(g.max).toBeCloseTo(36, 10); // A=−1, B=+1
  });
});

describe('contour lines', () => {
  it('chooses round numbers for the levels', () => {
    expect(contourLevels(24, 36, 6)).toEqual([24, 26, 28, 30, 32, 34, 36]);
    expect(contourLevels(0.12, 0.38, 5)).toEqual([0.15, 0.2, 0.25, 0.3, 0.35]);
    expect(contourLevels(5, 5)).toEqual([]);
  });

  it('draws a straight line across a tilted plane', () => {
    const g = surfaceGrid(plane, factors, 0, 1, {}, 11);
    const segs = contourSegments(g, 30);
    expect(segs.length).toBeGreaterThan(5);
    // every point sits inside the picture
    for (const s of segs) {
      for (const v of [s.x1, s.y1, s.x2, s.y2]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('finds no line for a level outside the surface', () => {
    const g = surfaceGrid(plane, factors, 0, 1, {}, 11);
    expect(contourSegments(g, 99)).toEqual([]);
  });

  it('follows a curved surface', async () => {
    const { modelTerms: mt } = await import('../src/calc/rsm');
    const bowl = { terms: mt(2, 'quadratic', ['A', 'B']), coefficients: [10, 0, 0, 0, 5, 5] } as unknown as ResponseFit;
    const g = surfaceGrid(bowl, factors, 0, 1, {}, 21);
    expect(g.z[10][10]).toBeCloseTo(10, 6); // the bottom of the bowl, at the centre
    const ring = contourSegments(g, 12.5);
    expect(ring.length).toBeGreaterThan(20); // a closed ring, many little pieces
  });
});

describe('the 3D view', () => {
  it('makes patches that paint back to front', () => {
    const g = surfaceGrid(plane, factors, 0, 1, {}, 9);
    const patches = surfacePatches(g, { width: 100, height: 100 });
    expect(patches).toHaveLength(64); // 8 × 8 little squares
    expect(patches[0].points).toHaveLength(4);
    const depths = patches.map((p) => Math.min(...p.points.map((q) => q.z)));
    expect([...depths].sort((a, b) => a - b)).toEqual(depths); // already sorted
    for (const p of patches) {
      for (const q of p.points) {
        expect(Number.isFinite(q.x)).toBe(true);
        expect(Number.isFinite(q.y)).toBe(true);
      }
    }
  });

  it('gives colours from low to high', () => {
    expect(heatColour(0)).toBe('rgb(49, 93, 160)');
    expect(heatColour(1)).toBe('rgb(196, 76, 61)');
    expect(heatColour(0.5)).toBe('rgb(238, 238, 224)');
    expect(heatColour(-5)).toBe(heatColour(0)); // out of range is clamped
  });
});
