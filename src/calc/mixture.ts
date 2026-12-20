// Mixture designs: simplex-lattice and simplex-centroid, with Scheffé models.
//
// WHY A MIXTURE IS DIFFERENT
// In an ordinary design you can set each factor on its own. In a mixture you
// cannot: the components are proportions of one formulation and they must add
// up to the whole. Raise the gellan and something else has to come down. So the
// factors are not independent, the design is a simplex rather than a cube, and
// the model has no constant term — the components themselves carry it.
//
// WHAT COMES OUT
// Scheffé's canonical polynomials:
//   linear          y = Σ bi·xi
//   quadratic       y = Σ bi·xi + Σ bij·xi·xj
//   special cubic   y = Σ bi·xi + Σ bij·xi·xj + Σ bijk·xi·xj·xk
// bi is the response at the pure component i. bij above zero means the pair
// blends better than the straight line between them (synergism); below zero,
// worse (antagonism). That reading is the point of the whole exercise.

import type { Term } from './rsm';

export type MixtureDesignType = 'lattice' | 'centroid';
export type MixtureModel = 'linear' | 'quadratic' | 'special-cubic';

export const MIXTURE_MODEL_NAMES: Record<MixtureModel, string> = {
  linear: 'Linear (Scheffé)',
  quadratic: 'Quadratic (Scheffé)',
  'special-cubic': 'Special cubic (Scheffé)',
};

const almost = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** Every way of splitting `m` whole parts between `q` components. */
function compositions(q: number, m: number): number[][] {
  if (q === 1) return [[m]];
  const out: number[][] = [];
  for (let i = m; i >= 0; i--) for (const rest of compositions(q - 1, m - i)) out.push([i, ...rest]);
  return out;
}

/**
 * Simplex-lattice {q, m}: every blend whose components are whole multiples of
 * 1/m. Degree 1 gives the pure components, degree 2 adds the binary 50:50
 * blends, degree 3 the thirds, and so on.
 */
export function simplexLattice(q: number, m: number): number[][] {
  if (q < 2) throw new Error('A mixture design needs at least two components.');
  if (m < 1 || m > 4) throw new Error('The degree of a simplex lattice must be 1 to 4.');
  return compositions(q, m).map((row) => row.map((n) => n / m));
}

/**
 * Simplex-centroid: the pure components, then every equal blend of two, of
 * three, and so on up to the blend of all of them. 2^q − 1 points.
 */
export function simplexCentroid(q: number): number[][] {
  if (q < 2) throw new Error('A mixture design needs at least two components.');
  if (q > 6) throw new Error('A simplex-centroid design is limited to six components here.');
  const out: number[][] = [];
  for (let mask = 1; mask < 2 ** q; mask++) {
    const members: number[] = [];
    for (let i = 0; i < q; i++) if ((mask >> i) & 1) members.push(i);
    const row = Array(q).fill(0);
    for (const i of members) row[i] = 1 / members.length;
    out.push(row);
  }
  // Pure components first, then pairs, then triples…
  return out.sort((a, b) => a.filter((x) => x > 0).length - b.filter((x) => x > 0).length);
}

/** The overall centroid: equal parts of everything. */
export function overallCentroid(q: number): number[] {
  return Array(q).fill(1 / q);
}

/**
 * Axial check blends: one point per component, halfway between the overall
 * centroid and that component's vertex. They sit inside the simplex rather
 * than on its edges, which is exactly where a model fitted only to the edges
 * is least tested. Adding them is what lets you check the fit.
 */
export function axialBlends(q: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < q; i++) {
    const row = Array(q).fill((1 / q) / 2);
    row[i] = (1 / q + 1) / 2;
    out.push(row);
  }
  return out;
}

/** Remove repeats, keeping the first of each. */
export function dedupeBlends(rows: number[][]): number[][] {
  const seen = new Set<string>();
  const out: number[][] = [];
  for (const r of rows) {
    const key = r.map((x) => x.toFixed(6)).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

/** Does every row add up to 1? */
export function blendsAddUp(rows: number[][]): boolean {
  return rows.every((r) => almost(r.reduce((a, b) => a + b, 0), 1));
}

// ---------------------------------------------------------------------------
// Lower bounds and pseudo-components
// ---------------------------------------------------------------------------

export interface MixtureBounds {
  /** Lowest proportion of each component, as a fraction of the mixture. */
  low: number[];
  /** Highest proportion, where one is set. */
  high?: (number | null)[];
}

/**
 * The L-pseudocomponent transform. When every component has a lower bound —
 * you will never make a gel with no gellan at all — the usable region is a
 * smaller simplex inside the big one. The design is built in that smaller
 * simplex and mapped back:  x = L + pseudo × (1 − ΣL).
 */
export function fromPseudo(pseudo: readonly number[], low: readonly number[]): number[] {
  const sumLow = low.reduce((a, b) => a + b, 0);
  const span = 1 - sumLow;
  return pseudo.map((p, i) => low[i] + p * span);
}

export function toPseudo(real: readonly number[], low: readonly number[]): number[] {
  const sumLow = low.reduce((a, b) => a + b, 0);
  const span = 1 - sumLow;
  if (span <= 0) return real.map(() => 0);
  return real.map((x, i) => (x - low[i]) / span);
}

export interface BoundsCheck {
  ok: boolean;
  problems: string[];
  /** How much of the mixture is left to move around once the lower bounds are met. */
  span: number;
}

export function checkBounds(bounds: MixtureBounds, names: string[]): BoundsCheck {
  const problems: string[] = [];
  const sumLow = bounds.low.reduce((a, b) => a + b, 0);
  const span = 1 - sumLow;
  if (bounds.low.some((x) => x < 0)) problems.push('A lower bound cannot be below zero.');
  if (sumLow >= 1) {
    problems.push(
      `The lower bounds add up to ${(sumLow * 100).toFixed(1)} % of the mixture, which leaves nothing to vary. Lower them, or leave a component out of the design and make it the filler.`,
    );
  }
  if (bounds.high) {
    bounds.high.forEach((h, i) => {
      if (h != null && h < bounds.low[i]) problems.push(`${names[i] ?? `Component ${i + 1}`}: the upper bound is below the lower bound.`);
    });
    const sumHigh = bounds.high.reduce((a: number, h, i) => a + (h ?? 1 - sumLow + bounds.low[i]), 0);
    if (sumHigh < 1) problems.push('The upper bounds add up to less than the whole mixture, so no blend can be made. Raise at least one of them.');
  }
  return { ok: problems.length === 0, problems, span };
}

/** Which blends break an upper bound, so you can see them before you make them. */
export function outOfBounds(rows: number[][], bounds: MixtureBounds): number[] {
  if (!bounds.high) return [];
  return rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.some((x, j) => bounds.high?.[j] != null && x > (bounds.high[j] as number) + 1e-9))
    .map(({ i }) => i);
}

// ---------------------------------------------------------------------------
// The Scheffé model
// ---------------------------------------------------------------------------

/**
 * The terms of a Scheffé canonical polynomial. There is deliberately no
 * constant: the linear terms carry it, because the components always add up
 * to one.
 */
export function mixtureTerms(q: number, model: MixtureModel, names?: string[]): Term[] {
  const nm = (i: number) => names?.[i] ?? `X${i + 1}`;
  const terms: Term[] = [];
  for (let i = 0; i < q; i++) {
    const p = Array(q).fill(0);
    p[i] = 1;
    terms.push({ label: nm(i), powers: p });
  }
  if (model === 'quadratic' || model === 'special-cubic') {
    for (let i = 0; i < q; i++) {
      for (let j = i + 1; j < q; j++) {
        const p = Array(q).fill(0);
        p[i] = 1;
        p[j] = 1;
        terms.push({ label: `${nm(i)} × ${nm(j)}`, powers: p });
      }
    }
  }
  if (model === 'special-cubic') {
    for (let i = 0; i < q; i++) {
      for (let j = i + 1; j < q; j++) {
        for (let l = j + 1; l < q; l++) {
          const p = Array(q).fill(0);
          p[i] = 1;
          p[j] = 1;
          p[l] = 1;
          terms.push({ label: `${nm(i)} × ${nm(j)} × ${nm(l)}`, powers: p });
        }
      }
    }
  }
  return terms;
}

/** How many runs a Scheffé model needs before it can be fitted at all. */
export function termsNeeded(q: number, model: MixtureModel): number {
  return mixtureTerms(q, model).length;
}

/**
 * The largest Scheffé model the number of distinct blends can support, with
 * one blend to spare. The spare point is deliberate: a model fitted to exactly
 * as many blends as it has terms passes through every one of them, so R² is 1,
 * there is no residual left to test against, and the ANOVA says nothing. One
 * extra blend — the centroid, usually — is the smallest price for a fit you
 * can actually judge.
 */
export function biggestModel(q: number, points: number): MixtureModel {
  if (points >= termsNeeded(q, 'special-cubic') + 1 && q >= 3) return 'special-cubic';
  if (points >= termsNeeded(q, 'quadratic') + 1) return 'quadratic';
  return 'linear';
}

/**
 * What a fitted coefficient means, in the words you would use in the
 * discussion. `kind` tells the reader whether it is a pure component or a
 * blend, and the sign of a blending coefficient is the whole finding.
 */
export function blendingReading(label: string, coefficient: number, isBlend: boolean): string {
  if (!isBlend) {
    return `${label} on its own gives about ${coefficient.toPrecision(4)}. In a Scheffé model this coefficient is the predicted response for the pure component, so it is read directly rather than as a slope.`;
  }
  if (coefficient > 0) {
    return `${label}: positive, so the two together give more than the straight line between them would — synergism. This is the kind of result that justifies using both rather than more of one.`;
  }
  if (coefficient < 0) {
    return `${label}: negative, so the blend falls below the straight line between the two — antagonism. Worth saying plainly; it is as useful a finding as a positive one.`;
  }
  return `${label}: zero, so the two blend additively, with no interaction to report.`;
}

export function mixtureEquation(responseName: string, terms: Term[], coefficients: number[]): string {
  const parts = terms.map((t, i) => {
    const c = Number(coefficients[i].toPrecision(4));
    const label = t.label.replace(/ × /g, '·');
    return `${c < 0 ? '− ' : i === 0 ? '' : '+ '}${Math.abs(c)}·${label}`;
  });
  return `${responseName} = ${parts.join(' ')}`;
}

/** A sentence saying what the design is, for the run table and the PDF. */
export function mixtureSummary(type: MixtureDesignType, q: number, degree: number, points: number, extras: { centroid: boolean; axial: boolean }): string {
  const name = type === 'lattice' ? `Simplex lattice {${q}, ${degree}}` : 'Simplex centroid';
  const bits = [name, `${q} components`, `${points} blends`];
  if (extras.centroid) bits.push('overall centroid included');
  if (extras.axial) bits.push('axial check blends included');
  return bits.join(' · ');
}
