// Least-squares fitting, done with plain arithmetic on the device.

export interface LineFit {
  slope: number;
  intercept: number;
  r2: number;
  n: number;
  /** Points actually used (after dropping anything that could not be used). */
  points: { x: number; y: number }[];
}

/** Straight-line fit y = slope·x + intercept, with R². */
export function linearFit(xs: readonly number[], ys: readonly number[]): LineFit | null {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) pts.push({ x: xs[i], y: ys[i] });
  }
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of pts) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, intercept, r2, n, points: pts };
}

/**
 * Solve a set of linear equations (A·x = b) by Gaussian elimination with
 * partial pivoting. Returns null if the equations have no single solution.
 */
export function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col] / m[col][col];
      if (f === 0) continue;
      for (let c = col; c <= n; c++) m[r][c] -= f * m[col][c];
    }
  }
  return m.map((row, i) => row[n] / m[i][i]);
}

/** Invert a square matrix (Gauss-Jordan). Returns null if it cannot be done. */
export function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  const m = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const d = m[col][col];
    for (let c = 0; c < 2 * n; c++) m[col][c] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col];
      if (f === 0) continue;
      for (let c = 0; c < 2 * n; c++) m[r][c] -= f * m[col][c];
    }
  }
  return m.map((row) => row.slice(n));
}

export interface MultiFit {
  /** One coefficient per column of the design matrix (first is the constant). */
  coefficients: number[];
  r2: number;
  adjR2: number;
  n: number;
  /** How many terms (columns) the model has. */
  termCount: number;
  predicted: number[];
  residuals: number[];
  /** Root mean square of the residuals. */
  rmse: number;
  /** (X'X)⁻¹, needed for standard errors and leverage. */
  xtxInv: number[][];
  /** Leverage of each run (the diagonal of the hat matrix). */
  leverage: number[];
}

/**
 * Least-squares fit of y against the columns of X (a constant column must be
 * included by the caller).
 */
export function multipleFit(X: number[][], y: number[]): MultiFit | null {
  const n = y.length;
  const p = X[0]?.length ?? 0;
  if (!n || !p || X.length !== n || n <= p) return null;
  const XtX: number[][] = Array.from({ length: p }, () => Array(p).fill(0));
  const Xty: number[] = Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      Xty[a] += X[i][a] * y[i];
      for (let b = 0; b < p; b++) XtX[a][b] += X[i][a] * X[i][b];
    }
  }
  const coefficients = solveLinearSystem(XtX, Xty);
  if (!coefficients) return null;
  const xtxInv = invertMatrix(XtX);
  if (!xtxInv) return null;
  const leverage = X.map((row) => {
    let h = 0;
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) h += row[a] * xtxInv[a][b] * row[b];
    return h;
  });
  const predicted = X.map((row) => row.reduce((s, v, j) => s + v * coefficients[j], 0));
  const residuals = y.map((v, i) => v - predicted[i]);
  const my = y.reduce((s, v) => s + v, 0) / n;
  const ssTot = y.reduce((s, v) => s + (v - my) ** 2, 0);
  const ssRes = residuals.reduce((s, v) => s + v * v, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
  const df = n - p;
  const adjR2 = ssTot === 0 || df <= 0 ? r2 : 1 - (ssRes / df) / (ssTot / (n - 1));
  return { coefficients, r2, adjR2, n, termCount: p, predicted, residuals, rmse: Math.sqrt(ssRes / n), xtxInv, leverage };
}
