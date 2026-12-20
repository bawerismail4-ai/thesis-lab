// The triangle plot a mixture chapter is built around.
//
// A contour map has two axes at right angles, which is wrong for a mixture:
// the components are proportions of one batch, so the space they live in is a
// triangle (a simplex), not a square. Every point inside the triangle is a
// blend whose three parts add up to the whole; a corner is that component on
// its own, an edge is a blend of two with none of the third.
//
// Everything here works in barycentric coordinates — the three proportions
// themselves — and leaves the drawing to the component that uses it.

import { predict, type ResponseFit } from './rsm';

/** A point of the triangle: the three proportions, which add up to one. */
export type Blend = [number, number, number];

export interface TernaryTriangle {
  /** The three corners of this little triangle, in proportions. */
  corners: [Blend, Blend, Blend];
  /** The predicted response at its middle, for the colour. */
  value: number;
}

export interface TernaryGrid {
  steps: number;
  /** Every lattice point, row by row. */
  points: Blend[];
  /** The predicted response at each lattice point. */
  values: number[];
  triangles: TernaryTriangle[];
  min: number;
  max: number;
  /** The share of the batch left for the three components on show. */
  span: number;
}

/**
 * Predict the response across the triangle of three components.
 *
 * `idx` picks the three components to draw. In a mixture of more than three,
 * the rest are held at the proportions in `held` (their centroid value by
 * default), and the three on show share whatever is left — which is why the
 * corner of a four-component plot is not pure, and the plot says so.
 */
export function ternaryGrid(
  fit: ResponseFit,
  q: number,
  idx: [number, number, number],
  held: Record<number, number> = {},
  steps = 24,
): TernaryGrid {
  const n = Math.max(4, Math.min(60, Math.round(steps)));
  const others = Array.from({ length: q }, (_, i) => i).filter((i) => !idx.includes(i));
  const fixed = new Map<number, number>();
  let used = 0;
  for (const i of others) {
    const v = held[i] ?? 1 / q;
    fixed.set(i, v);
    used += v;
  }
  const span = Math.max(0, 1 - used);

  const full = (b: Blend): number[] => {
    const row = Array(q).fill(0);
    for (const [i, v] of fixed) row[i] = v;
    idx.forEach((i, j) => {
      row[i] = b[j] * span;
    });
    return row;
  };

  // The lattice: (i, j) with i + j ≤ n, so a = i/n, b = j/n and c the rest.
  const index = (i: number, j: number) => (i * (2 * n + 3 - i)) / 2 + j;
  const points: Blend[] = [];
  const values: number[] = [];
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n - i; j++) {
      const b: Blend = [i / n, j / n, (n - i - j) / n];
      points.push(b);
      values.push(predict(fit.terms, fit.coefficients, full(b)));
    }
  }

  const triangles: TernaryTriangle[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i; j++) {
      const a = index(i, j);
      const b = index(i + 1, j);
      const c = index(i, j + 1);
      triangles.push({
        corners: [points[a], points[b], points[c]],
        value: (values[a] + values[b] + values[c]) / 3,
      });
      if (i + j + 2 <= n) {
        const d = index(i + 1, j + 1);
        triangles.push({
          corners: [points[b], points[c], points[d]],
          value: (values[b] + values[c] + values[d]) / 3,
        });
      }
    }
  }

  const finite = values.filter((v) => Number.isFinite(v));
  return {
    steps: n,
    points,
    values,
    triangles,
    min: finite.length ? Math.min(...finite) : 0,
    max: finite.length ? Math.max(...finite) : 0,
    span,
  };
}

export interface TernarySegment {
  level: number;
  from: Blend;
  to: Blend;
}

/**
 * The contour lines, found by walking every little triangle and joining the
 * two edges the level crosses. On a triangle the response is taken as flat, so
 * a level crosses exactly two of its three edges — which makes the lines exact
 * for the mesh and keeps the arithmetic to one interpolation per edge.
 */
export function ternaryContours(grid: TernaryGrid, levels: number[]): TernarySegment[] {
  const out: TernarySegment[] = [];
  const n = grid.steps;
  const index = (i: number, j: number) => (i * (2 * n + 3 - i)) / 2 + j;
  const cells: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i; j++) {
      cells.push([index(i, j), index(i + 1, j), index(i, j + 1)]);
      if (i + j + 2 <= n) cells.push([index(i + 1, j), index(i, j + 1), index(i + 1, j + 1)]);
    }
  }
  const mid = (p: Blend, qq: Blend, t: number): Blend => [
    p[0] + (qq[0] - p[0]) * t,
    p[1] + (qq[1] - p[1]) * t,
    p[2] + (qq[2] - p[2]) * t,
  ];
  for (const level of levels) {
    for (const cell of cells) {
      const vs = cell.map((i) => grid.values[i]);
      if (!vs.every((v) => Number.isFinite(v))) continue;
      const hits: Blend[] = [];
      for (let e = 0; e < 3; e++) {
        const a = e;
        const b = (e + 1) % 3;
        const va = vs[a];
        const vb = vs[b];
        if ((va < level && vb >= level) || (vb < level && va >= level)) {
          hits.push(mid(grid.points[cell[a]], grid.points[cell[b]], (level - va) / (vb - va)));
        }
      }
      if (hits.length === 2) out.push({ level, from: hits[0], to: hits[1] });
    }
  }
  return out;
}

/**
 * Where a blend sits inside a triangle drawn on screen. The first component is
 * the top corner, the second the bottom left, the third the bottom right.
 */
export function ternaryXY(b: Blend, corners: { x: number; y: number }[]): { x: number; y: number } {
  return {
    x: b[0] * corners[0].x + b[1] * corners[1].x + b[2] * corners[2].x,
    y: b[0] * corners[0].y + b[1] * corners[1].y + b[2] * corners[2].y,
  };
}

/** The highest point of the triangle, for the marker and the caption. */
export function ternaryBest(grid: TernaryGrid, goal: 'max' | 'min' = 'max'): { blend: Blend; value: number } | null {
  let best: { blend: Blend; value: number } | null = null;
  grid.points.forEach((b, i) => {
    const v = grid.values[i];
    if (!Number.isFinite(v)) return;
    if (!best || (goal === 'max' ? v > best.value : v < best.value)) best = { blend: b, value: v };
  });
  return best;
}
