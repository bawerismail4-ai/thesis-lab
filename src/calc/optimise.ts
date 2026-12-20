// A small general-purpose fitter. Nelder-Mead walks a simplex downhill with
// no derivatives, which suits pharmacokinetic curves: few parameters, noisy
// data, and sums of exponentials that no closed-form solution covers.

export interface FitOptions {
  maxIterations?: number;
  tolerance?: number;
  /** Lower and upper bounds, one pair per parameter. */
  lower?: number[];
  upper?: number[];
  /** First step away from the starting guess, as a fraction. */
  step?: number;
}

export interface FitOutcome {
  parameters: number[];
  value: number;
  iterations: number;
  converged: boolean;
}

const clampTo = (x: number[], lower?: number[], upper?: number[]) =>
  x.map((v, i) => {
    const lo = lower?.[i] ?? -Infinity;
    const hi = upper?.[i] ?? Infinity;
    return Math.min(hi, Math.max(lo, v));
  });

/** Minimises `cost` starting from `start`. */
export function nelderMead(cost: (p: number[]) => number, start: number[], opts: FitOptions = {}): FitOutcome {
  const n = start.length;
  const maxIterations = opts.maxIterations ?? 4000;
  const tolerance = opts.tolerance ?? 1e-10;
  const step = opts.step ?? 0.1;
  const score = (p: number[]) => {
    const v = cost(clampTo(p, opts.lower, opts.upper));
    return Number.isFinite(v) ? v : 1e300;
  };

  // the starting simplex: the guess, then one point moved along each axis
  let simplex: { p: number[]; v: number }[] = [{ p: [...start], v: score(start) }];
  for (let i = 0; i < n; i++) {
    const p = [...start];
    p[i] = p[i] !== 0 ? p[i] * (1 + step) : step;
    simplex.push({ p, v: score(p) });
  }

  let iterations = 0;
  let converged = false;
  for (; iterations < maxIterations; iterations++) {
    simplex.sort((a, b) => a.v - b.v);
    const best = simplex[0];
    const worst = simplex[n];
    const spread = Math.abs(worst.v - best.v) / (Math.abs(best.v) + Math.abs(worst.v) + 1e-300);
    if (spread < tolerance) {
      converged = true;
      break;
    }
    // the centre of every point but the worst
    const centre = Array.from({ length: n }, (_, i) => simplex.slice(0, n).reduce((s, x) => s + x.p[i], 0) / n);
    const move = (factor: number) => centre.map((c, i) => c + factor * (c - worst.p[i]));

    const reflected = move(1);
    const rv = score(reflected);
    if (rv < simplex[0].v) {
      const expanded = move(2);
      const ev = score(expanded);
      simplex[n] = ev < rv ? { p: expanded, v: ev } : { p: reflected, v: rv };
      continue;
    }
    if (rv < simplex[n - 1].v) {
      simplex[n] = { p: reflected, v: rv };
      continue;
    }
    const contracted = move(-0.5);
    const cv = score(contracted);
    if (cv < worst.v) {
      simplex[n] = { p: contracted, v: cv };
      continue;
    }
    // nothing helped: pull every point in towards the best one
    simplex = simplex.map((x, i) =>
      i === 0 ? x : { p: x.p.map((v, j) => best.p[j] + 0.5 * (v - best.p[j])), v: 0 },
    );
    for (let i = 1; i <= n; i++) simplex[i].v = score(simplex[i].p);
  }
  simplex.sort((a, b) => a.v - b.v);
  return {
    parameters: clampTo(simplex[0].p, opts.lower, opts.upper),
    value: simplex[0].v,
    iterations,
    converged,
  };
}

/**
 * Runs the fit again from a few scattered starting points and keeps the best,
 * so one unlucky guess does not decide the answer.
 */
export function fitFromSeveralStarts(
  cost: (p: number[]) => number,
  starts: number[][],
  opts: FitOptions = {},
): FitOutcome {
  let best: FitOutcome | null = null;
  for (const start of starts) {
    const out = nelderMead(cost, start, opts);
    // a second pass from where the first finished shakes off a false floor
    const again = nelderMead(cost, out.parameters, opts);
    const take = again.value < out.value ? again : out;
    if (!best || take.value < best.value) best = take;
  }
  return best ?? { parameters: starts[0] ?? [], value: NaN, iterations: 0, converged: false };
}
