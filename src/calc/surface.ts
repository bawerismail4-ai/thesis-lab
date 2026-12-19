// The two figures a DoE chapter is expected to show: a contour map and a 3D
// response surface. Both are worked out here as plain numbers and drawn as
// SVG, so they print sharply in the thesis and work with no internet.

import { predict, type ResponseFit } from './rsm';
import { actualValue, type Factor } from './doe';

export interface SurfaceGrid {
  /** Coded values along each axis. */
  xs: number[];
  ys: number[];
  /** z[row][col], row = y index, col = x index. */
  z: number[][];
  min: number;
  max: number;
  /** The real amounts the axes stand for. */
  xActual: (number | null)[];
  yActual: (number | null)[];
}

/**
 * Works out the predicted response over two factors, with the others held at
 * the value given (the centre by default).
 */
export function surfaceGrid(
  fit: ResponseFit,
  factors: Factor[],
  xIndex: number,
  yIndex: number,
  held: Record<number, number> = {},
  steps = 25,
  range = 1,
): SurfaceGrid {
  const axis = Array.from({ length: steps }, (_, i) => -range + (2 * range * i) / (steps - 1));
  const z: number[][] = [];
  let min = Infinity;
  let max = -Infinity;
  for (const y of axis) {
    const row: number[] = [];
    for (const x of axis) {
      const coded = factors.map((_, i) => (i === xIndex ? x : i === yIndex ? y : (held[i] ?? 0)));
      const v = predict(fit.terms, fit.coefficients, coded);
      row.push(v);
      if (v < min) min = v;
      if (v > max) max = v;
    }
    z.push(row);
  }
  return {
    xs: axis,
    ys: axis,
    z,
    min,
    max,
    xActual: axis.map((c) => actualValue(factors[xIndex], c)),
    yActual: axis.map((c) => actualValue(factors[yIndex], c)),
  };
}

/** Evenly spaced contour levels, rounded to numbers people would choose. */
export function contourLevels(min: number, max: number, wanted = 8): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [];
  const raw = (max - min) / Math.max(1, wanted);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const build = (step: number): number[] => {
    const first = Math.ceil(min / step - 1e-9) * step;
    const out: number[] = [];
    for (let i = 0; first + i * step <= max + step * 1e-9; i++) {
      out.push(Number((first + i * step).toPrecision(12)));
      if (out.length > 400) break;
    }
    return out;
  };
  // Try the step sizes people actually use and keep the one that lands
  // closest to the number of lines asked for.
  let best: number[] = [];
  let bestMiss = Infinity;
  for (const m of [1, 2, 2.5, 5, 10]) {
    const levels = build(m * mag);
    const miss = Math.abs(levels.length - wanted);
    if (miss < bestMiss) {
      bestMiss = miss;
      best = levels;
    }
  }
  return best;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * The lines of one contour level, found by marching squares: in every little
 * square of the grid, the places where the surface crosses that height are
 * joined up. Coordinates come back as 0…1 across the grid.
 */
export function contourSegments(grid: SurfaceGrid, level: number): Segment[] {
  const { z } = grid;
  const rows = z.length;
  const cols = z[0]?.length ?? 0;
  const segs: Segment[] = [];
  const pos = (i: number, n: number) => i / (n - 1);
  const between = (a: number, b: number) => (Math.abs(b - a) < 1e-12 ? 0.5 : (level - a) / (b - a));
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const tl = z[r][c];
      const tr = z[r][c + 1];
      const bl = z[r + 1][c];
      const br = z[r + 1][c + 1];
      let state = 0;
      if (tl > level) state |= 8;
      if (tr > level) state |= 4;
      if (br > level) state |= 2;
      if (bl > level) state |= 1;
      if (state === 0 || state === 15) continue;
      const x0 = pos(c, cols);
      const x1 = pos(c + 1, cols);
      const y0 = pos(r, rows);
      const y1 = pos(r + 1, rows);
      const top = { x: x0 + (x1 - x0) * between(tl, tr), y: y0 };
      const bottom = { x: x0 + (x1 - x0) * between(bl, br), y: y1 };
      const left = { x: x0, y: y0 + (y1 - y0) * between(tl, bl) };
      const right = { x: x1, y: y0 + (y1 - y0) * between(tr, br) };
      const line = (a: { x: number; y: number }, b: { x: number; y: number }) =>
        segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      switch (state) {
        case 1:
        case 14:
          line(left, bottom);
          break;
        case 2:
        case 13:
          line(bottom, right);
          break;
        case 3:
        case 12:
          line(left, right);
          break;
        case 4:
        case 11:
          line(top, right);
          break;
        case 5:
          line(left, top);
          line(bottom, right);
          break;
        case 6:
        case 9:
          line(top, bottom);
          break;
        case 7:
        case 8:
          line(left, top);
          break;
        case 10:
          line(left, bottom);
          line(top, right);
          break;
        default:
          break;
      }
    }
  }
  return segs;
}

/** A colour from blue (low) through to red (high), readable in print. */
export function heatRgb(t: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = [
    [0, [49, 93, 160]],
    [0.25, [108, 165, 214]],
    [0.5, [238, 238, 224]],
    [0.75, [233, 164, 96]],
    [1, [196, 76, 61]],
  ];
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (x >= stops[i][0] && x <= stops[i + 1][0]) {
      a = stops[i];
      b = stops[i + 1];
      break;
    }
  }
  const f = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
  const c = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * f));
  return [c[0], c[1], c[2]];
}

/** The same colour written the way CSS wants it. */
export function heatColour(t: number): string {
  const [r, g, b] = heatRgb(t);
  return `rgb(${r}, ${g}, ${b})`;
}

export interface Projected {
  x: number;
  y: number;
  z: number;
}

/**
 * Turns the grid into the four-cornered patches of a 3D surface, seen from a
 * fixed angle, already sorted back-to-front so they paint correctly.
 */
export function surfacePatches(
  grid: SurfaceGrid,
  opts: { width?: number; height?: number; tilt?: number; turn?: number } = {},
): { points: Projected[]; value: number; shade: number }[] {
  const W = opts.width ?? 100;
  const H = opts.height ?? 100;
  const tilt = opts.tilt ?? 0.55;
  const turn = opts.turn ?? 0.78;
  const { z, min, max } = grid;
  const rows = z.length;
  const cols = z[0]?.length ?? 0;
  const span = max - min || 1;
  const project = (cx: number, cy: number, value: number): Projected => {
    const u = cx - 0.5;
    const v = cy - 0.5;
    const h = (value - min) / span;
    const sx = (u * Math.cos(turn) + v * Math.sin(turn)) * W * 0.78;
    const sy = (-u * Math.sin(turn) + v * Math.cos(turn)) * W * 0.78 * tilt - h * H * 0.42;
    return { x: W / 2 + sx, y: H * 0.62 + sy, z: u * Math.sin(turn) - v * Math.cos(turn) };
  };
  const patches: { points: Projected[]; value: number; shade: number }[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const corners = [
        [r, c],
        [r, c + 1],
        [r + 1, c + 1],
        [r + 1, c],
      ] as const;
      const points = corners.map(([rr, cc]) => project(cc / (cols - 1), rr / (rows - 1), z[rr][cc]));
      const value = (z[r][c] + z[r][c + 1] + z[r + 1][c] + z[r + 1][c + 1]) / 4;
      // a little shading from the slope, so the shape reads as a surface
      const slope = Math.abs(z[r][c] - z[r + 1][c + 1]) / span;
      patches.push({ points, value, shade: Math.min(0.35, slope * 1.4) });
    }
  }
  return patches.sort((a, b) => Math.min(...a.points.map((p) => p.z)) - Math.min(...b.points.map((p) => p.z)));
}
