// Rheology: the flow models, the thixotropy measures and the oscillatory
// numbers a nasal in situ gel is judged on.
//
// Everything here is plain arithmetic on the numbers your rheometer or
// viscometer gives you. Nothing is downloaded and nothing is sent anywhere.
//
// UNITS, FIXED THROUGHOUT
//   shear rate   gamma, per second (1/s)
//   shear stress tau, pascals (Pa)
//   viscosity    eta, pascal-seconds (Pa.s); 1 Pa.s = 1000 mPa.s = 1000 cP
//   moduli       G' and G'', pascals (Pa)
// If your instrument reports centipoise, divide by 1000 before entering.

import { linearFit } from './regression';
import { nelderMead } from './optimise';

export interface FlowPoint {
  /** Shear rate, 1/s. */
  shear: number;
  /** Shear stress, Pa. */
  stress: number;
}

export type FlowModelId = 'newtonian' | 'power' | 'bingham' | 'herschel' | 'casson';

export interface FlowFit {
  id: FlowModelId;
  name: string;
  equation: string;
  /** Named parameters, in the order they appear in the equation. */
  params: { key: string; label: string; value: number; unit: string }[];
  r2: number;
  /** Root mean square error on stress, Pa. */
  rmse: number;
  /** Corrected Akaike information criterion: smaller is better. */
  aicc: number;
  /** Number of fitted parameters. */
  k: number;
  n: number;
  /** Predicted stress at each measured shear rate, for the overlay plot. */
  predicted: FlowPoint[];
  /** Plain-language reading of what the fit means. */
  note: string;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

/** Clean a set of flow points: finite, positive shear rate, sorted. */
export function cleanFlow(points: readonly FlowPoint[]): FlowPoint[] {
  return points
    .filter((p) => Number.isFinite(p.shear) && Number.isFinite(p.stress) && p.shear > 0)
    .map((p) => ({ shear: p.shear, stress: p.stress }))
    .sort((a, b) => a.shear - b.shear);
}

/** Apparent viscosity at each point: eta = tau / gamma. */
export function apparentViscosity(points: readonly FlowPoint[]): { shear: number; eta: number }[] {
  return cleanFlow(points).map((p) => ({ shear: p.shear, eta: p.stress / p.shear }));
}

function score(points: FlowPoint[], predict: (g: number) => number, k: number) {
  const obs = points.map((p) => p.stress);
  const pred = points.map((p) => predict(p.shear));
  const ybar = mean(obs);
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < obs.length; i++) {
    ssRes += (obs[i] - pred[i]) ** 2;
    ssTot += (obs[i] - ybar) ** 2;
  }
  const n = obs.length;
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  const rmse = Math.sqrt(ssRes / n);
  // Corrected AIC for least squares. Two guards: the residual sum is floored
  // relative to the spread of the data, so that two models which both fit
  // perfectly are separated by their number of parameters rather than by
  // rounding noise, and the small-sample correction is only applied when it
  // is defined.
  const floor = ssTot > 0 ? ssTot * 1e-12 : 1e-30;
  const base = n * Math.log(Math.max(ssRes, floor) / n) + 2 * k;
  const denom = n - k - 1;
  const aicc = denom > 0 ? base + (2 * k * (k + 1)) / denom : base;
  return { r2, rmse, aicc, n, predicted: points.map((p) => ({ shear: p.shear, stress: predict(p.shear) })) };
}

function fitNewtonian(points: FlowPoint[]): FlowFit | null {
  // tau = eta * gamma, forced through the origin.
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += p.shear * p.stress;
    den += p.shear * p.shear;
  }
  if (den <= 0) return null;
  const eta = num / den;
  const sc = score(points, (g) => eta * g, 1);
  return {
    id: 'newtonian',
    name: 'Newtonian',
    equation: 'tau = eta x gamma',
    params: [{ key: 'eta', label: 'Viscosity', value: eta, unit: 'Pa.s' }],
    ...sc,
    k: 1,
    note: 'Viscosity is the same at every shear rate. A nasal in situ gel that fits this best is not shear thinning, which usually means the polymer level is too low to build structure.',
  };
}

function fitPower(points: FlowPoint[]): FlowFit | null {
  const usable = points.filter((p) => p.stress > 0);
  if (usable.length < 3) return null;
  const fit = linearFit(usable.map((p) => Math.log(p.shear)), usable.map((p) => Math.log(p.stress)));
  if (!fit) return null;
  const n = fit.slope;
  const K = Math.exp(fit.intercept);
  const sc = score(points, (g) => K * Math.pow(g, n), 2);
  return {
    id: 'power',
    name: 'Power law (Ostwald-de Waele)',
    equation: 'tau = K x gamma^n',
    params: [
      { key: 'K', label: 'Consistency index K', value: K, unit: 'Pa.s^n' },
      { key: 'n', label: 'Flow behaviour index n', value: n, unit: '' },
    ],
    ...sc,
    k: 2,
    note:
      n < 0.95
        ? `n = ${n.toFixed(3)}, below 1, so the material is shear thinning: it is thinner the harder it is sheared. That is what lets a gel be sprayed and then sit still.`
        : n > 1.05
          ? `n = ${n.toFixed(3)}, above 1, so the material is shear thickening. That is unusual here and worth checking before you report it.`
          : `n = ${n.toFixed(3)}, close to 1, so the flow is nearly Newtonian over this range.`,
  };
}

function fitBingham(points: FlowPoint[]): FlowFit | null {
  if (points.length < 3) return null;
  const fit = linearFit(points.map((p) => p.shear), points.map((p) => p.stress));
  if (!fit) return null;
  const tau0 = fit.intercept;
  const etaP = fit.slope;
  const sc = score(points, (g) => tau0 + etaP * g, 2);
  return {
    id: 'bingham',
    name: 'Bingham plastic',
    equation: 'tau = tau0 + etaP x gamma',
    params: [
      { key: 'tau0', label: 'Yield stress tau0', value: tau0, unit: 'Pa' },
      { key: 'etaP', label: 'Plastic viscosity', value: etaP, unit: 'Pa.s' },
    ],
    ...sc,
    k: 2,
    note:
      tau0 > 0
        ? `A yield stress of ${tau0.toFixed(2)} Pa: nothing flows until that stress is exceeded. Above zero this is what keeps a gel in place on the mucosa.`
        : 'The fitted yield stress is at or below zero, which has no physical meaning. Read that as no measurable yield stress over this range, not as a negative one.',
  };
}

function fitCasson(points: FlowPoint[]): FlowFit | null {
  const usable = points.filter((p) => p.stress > 0);
  if (usable.length < 3) return null;
  const fit = linearFit(usable.map((p) => Math.sqrt(p.shear)), usable.map((p) => Math.sqrt(p.stress)));
  if (!fit) return null;
  const tau0 = fit.intercept ** 2 * Math.sign(fit.intercept);
  const etaInf = fit.slope ** 2;
  const predict = (g: number) => (Math.sqrt(Math.max(tau0, 0)) + Math.sqrt(etaInf * g)) ** 2;
  const sc = score(points, predict, 2);
  return {
    id: 'casson',
    name: 'Casson',
    equation: 'sqrt(tau) = sqrt(tau0) + sqrt(etaInf x gamma)',
    params: [
      { key: 'tau0', label: 'Casson yield stress', value: tau0, unit: 'Pa' },
      { key: 'etaInf', label: 'Casson viscosity', value: etaInf, unit: 'Pa.s' },
    ],
    ...sc,
    k: 2,
    note: 'The Casson model suits materials that yield gradually rather than sharply. It is the model used for chocolate and for blood, and it often fits a weakly structured gel better than Bingham.',
  };
}

function fitHerschel(points: FlowPoint[], seed?: { tau0: number; K: number; n: number }): FlowFit | null {
  if (points.length < 4) return null;
  const power = fitPower(points);
  const bingham = fitBingham(points);
  const start = [
    seed?.tau0 ?? Math.max(bingham?.params[0].value ?? 0, 0),
    seed?.K ?? (power?.params[0].value ?? 1),
    seed?.n ?? (power?.params[1].value ?? 0.5),
  ];
  const cost = (p: number[]) => {
    const [tau0, K, n] = p;
    if (!Number.isFinite(tau0) || !Number.isFinite(K) || !Number.isFinite(n)) return 1e12;
    if (K <= 0 || n <= 0 || n > 3 || tau0 < 0) return 1e12;
    let ss = 0;
    for (const pt of points) ss += (pt.stress - (tau0 + K * Math.pow(pt.shear, n))) ** 2;
    return ss;
  };
  const out = nelderMead(cost, start, { maxIterations: 4000 });
  const [tau0, K, n] = out.parameters;
  if (!Number.isFinite(tau0) || !Number.isFinite(K) || !Number.isFinite(n)) return null;
  const sc = score(points, (g) => tau0 + K * Math.pow(g, n), 3);
  return {
    id: 'herschel',
    name: 'Herschel-Bulkley',
    equation: 'tau = tau0 + K x gamma^n',
    params: [
      { key: 'tau0', label: 'Yield stress tau0', value: tau0, unit: 'Pa' },
      { key: 'K', label: 'Consistency index K', value: K, unit: 'Pa.s^n' },
      { key: 'n', label: 'Flow behaviour index n', value: n, unit: '' },
    ],
    ...sc,
    k: 3,
    note: `A yield stress of ${tau0.toFixed(2)} Pa together with shear thinning (n = ${n.toFixed(3)}). This is the model that usually describes an ion-triggered gel best, because it has both the yield stress that holds it on the mucosa and the thinning that lets it spray.`,
  };
}

export interface FlowAnalysis {
  points: FlowPoint[];
  viscosity: { shear: number; eta: number }[];
  fits: FlowFit[];
  /** The fit with the smallest corrected AIC. */
  best: FlowFit | null;
  /** Viscosity at a low and a high shear rate, read off the measured data. */
  lowShear: { shear: number; eta: number } | null;
  highShear: { shear: number; eta: number } | null;
  /** Low-shear viscosity divided by high-shear viscosity. Above 1 means shear thinning. */
  thinningRatio: number | null;
  warnings: string[];
}

/** Fit every flow model to one up-curve and say which describes it best. */
export function analyseFlow(raw: readonly FlowPoint[]): FlowAnalysis {
  const points = cleanFlow(raw);
  const warnings: string[] = [];
  if (points.length < 4) warnings.push('Fewer than four usable points. Fit a flow model to at least six, spread over at least two decades of shear rate.');
  if (points.some((p) => p.stress < 0)) warnings.push('Some stresses are negative. Check the instrument zero and the units.');
  const span = points.length ? points[points.length - 1].shear / points[0].shear : 0;
  if (points.length >= 2 && span < 10) warnings.push('The shear rates cover less than one decade. A flow model fitted over so narrow a range should not be extrapolated.');

  const fits = [fitNewtonian(points), fitPower(points), fitBingham(points), fitCasson(points), fitHerschel(points)].filter(
    (f): f is FlowFit => f !== null,
  );
  const best = fits.length ? fits.reduce((a, b) => (b.aicc < a.aicc ? b : a)) : null;
  const vis = apparentViscosity(points);
  const lowShear = vis.length ? vis[0] : null;
  const highShear = vis.length ? vis[vis.length - 1] : null;
  const thinningRatio = lowShear && highShear && highShear.eta > 0 ? lowShear.eta / highShear.eta : null;

  return { points, viscosity: vis, fits, best, lowShear, highShear, thinningRatio, warnings };
}

// ---------------------------------------------------------------------------
// Thixotropy
// ---------------------------------------------------------------------------

export interface HysteresisResult {
  /** Area under the up curve, Pa/s. */
  upArea: number;
  /** Area under the down curve, Pa/s. */
  downArea: number;
  /** Up minus down. Positive means thixotropic: structure was broken by shearing. */
  area: number;
  /** The loop area as a percentage of the up-curve area. */
  percent: number;
  reading: string;
}

function trapezoid(points: FlowPoint[]): number {
  const p = cleanFlow(points);
  let a = 0;
  for (let i = 1; i < p.length; i++) a += ((p[i].stress + p[i - 1].stress) / 2) * (p[i].shear - p[i - 1].shear);
  return a;
}

/**
 * Hysteresis loop area between the ascending and descending shear ramps.
 * Positive means the material was thinned by shearing and had not recovered
 * by the time the shear rate came back down.
 */
export function hysteresis(up: readonly FlowPoint[], down: readonly FlowPoint[]): HysteresisResult | null {
  const u = cleanFlow(up);
  const d = cleanFlow(down);
  if (u.length < 2 || d.length < 2) return null;
  const upArea = trapezoid(u);
  const downArea = trapezoid(d);
  const area = upArea - downArea;
  const percent = upArea > 0 ? (area / upArea) * 100 : 0;
  const reading =
    percent > 5
      ? `Thixotropic: the loop encloses ${Math.abs(percent).toFixed(1)} % of the up-curve area, so shearing broke structure down faster than it rebuilt. For a nasal spray this is useful, as long as it rebuilds once it has landed.`
      : percent < -5
        ? `The down curve lies above the up curve by ${Math.abs(percent).toFixed(1)} %. That is rheopexy, or more often a sign that the sample was still setting, drying or warming during the run. Check the temperature and the pre-shear before reporting it.`
        : 'No meaningful loop: the up and down curves lie on top of each other, so there is no measurable thixotropy over this ramp.';
  return { upArea, downArea, area, percent, reading };
}

export interface RecoveryPoint {
  /** Seconds from the end of the high-shear interval. */
  t: number;
  /** Viscosity at that moment, Pa.s. */
  eta: number;
}

export interface RecoveryResult {
  /** Mean viscosity in the first, undisturbed interval. */
  baseline: number;
  /** Mean viscosity during the high-shear interval. */
  sheared: number;
  /** How much structure the high shear removed, as a percentage. */
  breakdown: number;
  /** Percentage of the baseline viscosity recovered at each time point. */
  curve: { t: number; percent: number }[];
  /** Percentage recovered at the end of the third interval. */
  finalPercent: number;
  /** Seconds to reach the chosen recovery target, by interpolation. Null if it never does. */
  timeToTarget: number | null;
  target: number;
  reading: string;
}

/**
 * Three-interval thixotropy test: rest, high shear, rest again.
 * Pass the mean viscosity of the first two intervals and the recovery curve.
 */
export function structureRecovery(
  baseline: number,
  sheared: number,
  curve: readonly RecoveryPoint[],
  target = 80,
): RecoveryResult | null {
  if (!(baseline > 0)) return null;
  const pts = curve
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.eta))
    .map((p) => ({ t: p.t, percent: (p.eta / baseline) * 100 }))
    .sort((a, b) => a.t - b.t);
  const breakdown = baseline > 0 ? ((baseline - sheared) / baseline) * 100 : 0;
  const finalPercent = pts.length ? pts[pts.length - 1].percent : 0;
  let timeToTarget: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (a.percent < target && b.percent >= target) {
      timeToTarget = b.percent === a.percent ? b.t : a.t + ((target - a.percent) / (b.percent - a.percent)) * (b.t - a.t);
      break;
    }
  }
  if (timeToTarget === null && pts.length && pts[0].percent >= target) timeToTarget = pts[0].t;
  const reading =
    finalPercent >= target
      ? `Recovered to ${finalPercent.toFixed(0)} % of the resting viscosity${timeToTarget !== null ? `, reaching ${target} % after about ${timeToTarget.toFixed(0)} s` : ''}. A formulation that rebuilds this quickly will hold its place after it is sprayed.`
      : `Only ${finalPercent.toFixed(0)} % of the resting viscosity came back within the measured interval. The gel is sprayable but may run before it sets, so check this against the deposition and the gelling-capacity results.`;
  return { baseline, sheared, breakdown, curve: pts, finalPercent, timeToTarget, target, reading };
}

// ---------------------------------------------------------------------------
// Oscillatory measurements
// ---------------------------------------------------------------------------

export interface OscPoint {
  /** Whatever was swept: frequency (Hz or rad/s), strain (%), temperature (C) or cation concentration (mM). */
  x: number;
  /** Storage modulus, Pa. */
  gPrime: number;
  /** Loss modulus, Pa. */
  gDoublePrime: number;
}

export interface OscAnalysis {
  points: (OscPoint & { tanDelta: number; state: 'liquid' | 'gel' })[];
  /** Where G' and G'' cross, by linear interpolation on the sweep variable. */
  crossover: number | null;
  /** G' at the crossover. */
  crossoverModulus: number | null;
  /** The end of the linear viscoelastic region: the last x where G' is still within tolerance of the plateau. */
  linearLimit: number | null;
  /** Mean G' over the plateau used for the linear-region test. */
  plateau: number | null;
  reading: string;
  warnings: string[];
}

/**
 * Read an oscillatory sweep: tan delta at every point, the G'/G'' crossover,
 * and where the linear viscoelastic region ends.
 *
 * `label` names the swept variable so the reading reads properly, e.g.
 * 'strain (%)', 'temperature (C)' or 'calcium (mM)'.
 */
export function analyseOscillation(raw: readonly OscPoint[], label = 'the swept variable', tolerance = 0.05): OscAnalysis {
  const warnings: string[] = [];
  const pts = raw
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.gPrime) && Number.isFinite(p.gDoublePrime))
    .sort((a, b) => a.x - b.x)
    .map((p) => ({
      ...p,
      tanDelta: p.gPrime > 0 ? p.gDoublePrime / p.gPrime : Number.POSITIVE_INFINITY,
      state: (p.gPrime > p.gDoublePrime ? 'gel' : 'liquid') as 'liquid' | 'gel',
    }));
  if (pts.length < 3) warnings.push('Fewer than three usable points. A sweep needs enough points either side of the crossover to interpolate it.');
  if (pts.some((p) => p.gPrime <= 0 || p.gDoublePrime <= 0)) warnings.push('Some moduli are zero or negative, which usually means the signal was below the instrument torque limit. Those points cannot be interpreted.');

  let crossover: number | null = null;
  let crossoverModulus: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const da = a.gPrime - a.gDoublePrime;
    const db = b.gPrime - b.gDoublePrime;
    if (da === 0) {
      crossover = a.x;
      crossoverModulus = a.gPrime;
      break;
    }
    if (da * db < 0) {
      const f = da / (da - db);
      crossover = a.x + f * (b.x - a.x);
      crossoverModulus = a.gPrime + f * (b.gPrime - a.gPrime);
      break;
    }
  }

  // Linear viscoelastic region: take the first few points as the plateau and
  // find where G' first falls outside the tolerance band.
  let plateau: number | null = null;
  let linearLimit: number | null = null;
  if (pts.length >= 4) {
    const head = pts.slice(0, Math.max(3, Math.round(pts.length * 0.2)));
    plateau = mean(head.map((p) => p.gPrime));
    for (const p of pts) {
      if (plateau > 0 && Math.abs(p.gPrime - plateau) / plateau > tolerance) break;
      linearLimit = p.x;
    }
  }

  const last = pts[pts.length - 1];
  const first = pts[0];
  const reading = !pts.length
    ? 'No usable points.'
    : crossover !== null
      ? `G' and G'' cross at ${crossover.toPrecision(3)} on ${label}. Below that the sample is liquid-like (G'' above G'); above it the sample is gel-like (G' above G''). That crossing is the gel point, and it is the number to quote.`
      : first.state === 'gel' && last.state === 'gel'
        ? `G' stays above G'' across the whole sweep, so the sample is gel-like throughout. If you were looking for a gel point, start the sweep lower on ${label}.`
        : first.state === 'liquid' && last.state === 'liquid'
          ? `G'' stays above G' across the whole sweep, so the sample never gelled. Either the trigger is too weak or the sweep did not go far enough on ${label}.`
          : 'The moduli cross more than once, or the data are too noisy to find a single crossing. Plot them before quoting a gel point.';

  return { points: pts, crossover, crossoverModulus, linearLimit, plateau, reading, warnings };
}

// ---------------------------------------------------------------------------
// Putting it in nasal terms
// ---------------------------------------------------------------------------

export interface SprayabilityCheck {
  /** Viscosity at the low-shear rate the gel sees sitting on the mucosa. */
  atRest: number | null;
  /** Viscosity at the high shear rate inside the actuator. */
  inDevice: number | null;
  ratio: number | null;
  verdict: 'sprayable' | 'borderline' | 'too thick' | 'too thin' | 'unknown';
  reading: string;
}

/**
 * Read a fitted flow model at the two shear rates that matter for a nasal
 * spray and say what it means.
 *
 * The rates are yours to set and to justify. The defaults below are the ones
 * commonly used in the nasal literature: about 10 1/s for the gel sitting on
 * the mucosa and several thousand 1/s inside the actuator orifice. Change them
 * to whatever your own device and reference support, and state them.
 */
export function sprayability(
  fit: FlowFit | null,
  opts: { restShear?: number; deviceShear?: number; maxDeviceViscosity?: number; minRestViscosity?: number } = {},
): SprayabilityCheck {
  const restShear = opts.restShear ?? 10;
  const deviceShear = opts.deviceShear ?? 3000;
  const maxDevice = opts.maxDeviceViscosity ?? 0.1;
  const minRest = opts.minRestViscosity ?? 0.1;
  const eta = (g: number): number | null => {
    if (!fit) return null;
    const v = Object.fromEntries(fit.params.map((p) => [p.key, p.value]));
    switch (fit.id) {
      case 'newtonian':
        return v.eta;
      case 'power':
        return (v.K * Math.pow(g, v.n)) / g;
      case 'bingham':
        return (v.tau0 + v.etaP * g) / g;
      case 'casson':
        return (Math.sqrt(Math.max(v.tau0, 0)) + Math.sqrt(v.etaInf * g)) ** 2 / g;
      case 'herschel':
        return (v.tau0 + v.K * Math.pow(g, v.n)) / g;
      default:
        return null;
    }
  };
  const atRest = eta(restShear);
  const inDevice = eta(deviceShear);
  const ratio = atRest !== null && inDevice !== null && inDevice > 0 ? atRest / inDevice : null;
  let verdict: SprayabilityCheck['verdict'] = 'unknown';
  if (atRest !== null && inDevice !== null) {
    if (inDevice > maxDevice) verdict = 'too thick';
    else if (atRest < minRest) verdict = 'too thin';
    else if (ratio !== null && ratio >= 5) verdict = 'sprayable';
    else verdict = 'borderline';
  }
  const reading =
    verdict === 'unknown'
      ? 'Fit a flow model first.'
      : verdict === 'too thick'
        ? `At ${deviceShear} 1/s the viscosity is still ${(inDevice ?? 0).toFixed(3)} Pa.s, above the ${maxDevice} Pa.s you set as the device limit. Expect a jet rather than a spray, or a low shot weight. Check this against the measured droplet size before changing the formulation.`
        : verdict === 'too thin'
          ? `At ${restShear} 1/s the viscosity is only ${(atRest ?? 0).toFixed(3)} Pa.s, below the ${minRest} Pa.s you set as the resting minimum. It will spray well and then run off. Remember this is the pre-gelling liquid: measure it again after contact with simulated nasal fluid before concluding anything.`
          : verdict === 'sprayable'
            ? `Thins from ${(atRest ?? 0).toFixed(3)} Pa.s at ${restShear} 1/s to ${(inDevice ?? 0).toFixed(4)} Pa.s at ${deviceShear} 1/s, a ${(ratio ?? 0).toFixed(1)}-fold drop. That is the behaviour a nasal spray needs: thin while it is being sprayed, thick once it has landed.`
            : `Thins only ${(ratio ?? 0).toFixed(1)}-fold between ${restShear} and ${deviceShear} 1/s. It should spray, but it is close to behaving the same at both rates, so check the shot weight and droplet size rather than relying on the model.`;
  return { atRest, inDevice, ratio, verdict, reading };
}

/** Convert centipoise or millipascal-seconds to pascal-seconds. */
export const cpToPaS = (cp: number) => cp / 1000;
/** Convert pascal-seconds to centipoise. */
export const paSToCp = (pas: number) => pas * 1000;
