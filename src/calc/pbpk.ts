// A whole-body physiologically based model: the body as a set of organs, each
// fed by its own blood flow, with the drug moving in and out according to how
// strongly it partitions into that tissue.
//
// Perfusion-limited, which is the usual assumption for a small molecule that
// crosses membranes easily. Elimination happens in the liver (intrinsic
// clearance, well-stirred) and the kidney (renal clearance).
//
// A model is only as good as the numbers put into it. Everything here is a
// prediction to be checked against measurement, never a replacement for it.

import {
  BLOOD_CELLS,
  PH_INTRACELLULAR,
  PH_PLASMA,
  PLASMA_COMPOSITION,
  type Species,
  type TissueSpec,
} from './physiology';

export interface DrugParameters {
  name: string;
  /** Unbound fraction in plasma. */
  fuP: number;
  /** Blood-to-plasma concentration ratio. */
  bloodPlasma: number;
  /** Intrinsic hepatic clearance of unbound drug, L/h (whole liver). */
  intrinsicClearance: number;
  /** Renal clearance of plasma, L/h. */
  renalClearance: number;
  /** Tissue-to-plasma partition coefficients, by tissue id. */
  kp: Record<string, number>;
}

export interface Dosing {
  /** Intravenous bolus straight into the venous blood. */
  ivBolus?: number;
  /** Intravenous infusion: amount per hour, and for how long. */
  infusionRate?: number;
  infusionHours?: number;
  /** Nasal dose placed in the nasal cavity. */
  nasalDose?: number;
  /** First-order absorption from the nose into the blood, 1/h. */
  nasalKa?: number;
  /** Mucociliary clearance out of the nose (swallowed), 1/h. */
  mucociliaryK?: number;
  /** Direct nose-to-brain transfer, 1/h. Set to zero to leave it out. */
  noseToBrainK?: number;
  /** Fraction of the swallowed drug that is later absorbed from the gut. */
  swallowedAbsorbed?: number;
}

export interface SimulationOptions {
  hours: number;
  /** How many points to report (the solver takes its own steps). */
  outputPoints?: number;
  /** Largest step the solver may take, h. */
  maxStep?: number;
  tolerance?: number;
}

export interface TissueResult {
  id: string;
  name: string;
  concentration: number[];
  auc: number;
  cmax: number;
  tmax: number;
}

export interface Simulation {
  times: number[];
  /** Plasma concentration, the one that is measured. */
  plasma: number[];
  bloodVenous: number[];
  bloodArterial: number[];
  tissues: TissueResult[];
  /** What is left in the nose, and what the mucociliary escalator removed. */
  nasalRemaining: number[];
  swallowed: number[];
  eliminated: number[];
  plasmaAuc: number;
  /** Area under the arterial plasma curve: the one that equals dose over clearance. */
  arterialPlasmaAuc: number;
  plasmaCmax: number;
  plasmaTmax: number;
  brainAuc: number;
  brainPlasmaRatio: number;
  /** Clearance implied by the model, L/h, and the dose that reached the blood. */
  systemicClearance: number;
  bioavailability: number;
  /** Largest drift in total drug over the run, as a fraction of the dose. */
  massBalanceError: number;
  note: string;
}

const tissueIds = (species: Species) => species.tissues.filter((t) => t.id !== 'lung').map((t) => t.id);

/** Volumes and flows in real units for this species and body weight. */
export function anatomy(species: Species): {
  volumes: Record<string, number>;
  flows: Record<string, number>;
  bloodVolume: number;
  venous: number;
  arterial: number;
  cardiacOutput: number;
} {
  const volumes: Record<string, number> = {};
  const flows: Record<string, number> = {};
  for (const t of species.tissues) {
    volumes[t.id] = t.volumeFraction * species.bodyWeight;
    flows[t.id] = t.flowFraction * species.cardiacOutput;
  }
  const bloodVolume = species.bloodVolumeFraction * species.bodyWeight;
  return {
    volumes,
    flows,
    bloodVolume,
    venous: bloodVolume * species.venousShare,
    arterial: bloodVolume * (1 - species.venousShare),
    cardiacOutput: species.cardiacOutput,
  };
}

// ---------------- partition coefficients ----------------

/** log D at a given pH, from log P and the strongest ionisable group. */
export function logD(logP: number, pKa: number | undefined, kind: 'acid' | 'base' | 'neutral', pH = 7.4): number {
  if (pKa === undefined || kind === 'neutral') return logP;
  const exponent = kind === 'base' ? pKa - pH : pH - pKa;
  return logP - Math.log10(1 + 10 ** exponent);
}

/**
 * Tissue-to-plasma partition coefficients by the Poulin & Theil method: the
 * drug divides between the fat, the phospholipid and the water of each
 * tissue, in proportion to how it divides between oil and water.
 */
export function predictKp(
  species: Species,
  drug: { logP: number; pKa?: number; kind: 'acid' | 'base' | 'neutral'; fuP: number },
  pH = 7.4,
): Record<string, number> {
  const neutralFraction = 10 ** (logD(drug.logP, drug.pKa, drug.kind, pH) - drug.logP);
  const pow = 10 ** drug.logP;
  // olive-oil:water partitioning, which fits adipose better than octanol does
  const oil = 10 ** (1.115 * drug.logP - 1.35);
  const fuP = Math.min(1, Math.max(1e-6, drug.fuP));
  // Poulin & Theil take tissue binding as about half of plasma binding
  const fuT = 1 / (1 + ((1 - fuP) / fuP) * 0.5);
  const plasmaSide = (p: number) =>
    p * (PLASMA_COMPOSITION.neutralLipid + 0.3 * PLASMA_COMPOSITION.phospholipid) +
    (PLASMA_COMPOSITION.water + 0.7 * PLASMA_COMPOSITION.phospholipid);
  const out: Record<string, number> = {};
  for (const t of species.tissues) {
    const adipose = t.id === 'adipose';
    const p = adipose ? oil : pow;
    const tissueSide = p * (t.neutralLipid + 0.3 * t.phospholipid) + (t.water + 0.7 * t.phospholipid);
    const binding = adipose ? 1 / fuP : fuP / fuT;
    out[t.id] = (tissueSide / plasmaSide(p)) * binding * neutralFraction + (1 - neutralFraction) * (t.water / PLASMA_COMPOSITION.water);
  }
  return out;
}

export type KpMethod = 'poulin' | 'rodgers';

export interface KpPrediction {
  kp: Record<string, number>;
  method: KpMethod;
  /** Only for Rodgers and Rowland: how strongly the cation binds. */
  acidicPhospholipidBinding?: number;
  bloodCellPartition?: number;
  note: string;
}

export interface DrugChemistry {
  logP: number;
  pKa?: number;
  kind: 'acid' | 'base' | 'neutral';
  fuP: number;
  /** Needed by the Rodgers and Rowland method. */
  bloodPlasma?: number;
}

/**
 * Rodgers and Rowland, for a moderate-to-strong base (pKa about 7 or more).
 *
 * The idea: a base is protonated inside the cell, where the pH is lower, so
 * more of it is trapped there than the pH of plasma would suggest; and the
 * cation sticks to the acidic phospholipid of the membranes. How strongly it
 * sticks is not guessed — it is worked backwards from the measured
 * blood-to-plasma ratio, because red cells are a tissue whose partitioning
 * you can actually measure. The same binding constant is then used for every
 * organ, scaled by that organ's acidic phospholipid content.
 *
 * This matters for a drug like a 5-HT1 agonist: Poulin and Theil, which only
 * counts fat and water, predicts almost no tissue uptake for a strongly basic
 * amine, while this method accounts for the binding that actually drives it.
 */
export function predictKpRodgers(species: Species, drug: DrugChemistry): KpPrediction {
  const pKa = drug.pKa ?? 0;
  const fuP = Math.min(1, Math.max(1e-6, drug.fuP));
  const bp = drug.bloodPlasma && drug.bloodPlasma > 0 ? drug.bloodPlasma : 1;
  const ht = species.haematocrit;
  // how far the base is protonated inside a cell and in plasma
  const inCell = 1 + 10 ** (pKa - PH_INTRACELLULAR);
  const inPlasma = 1 + 10 ** (pKa - PH_PLASMA);
  const p = 10 ** drug.logP;
  // olive oil fits fat better than octanol does
  const oil = 10 ** (1.115 * drug.logP - 1.35);
  const lipid = (neutralLipid: number, phospholipid: number, partition: number) =>
    (partition * neutralLipid + (0.3 * partition + 0.7) * phospholipid) / inPlasma;

  // what the red cells tell us
  const bloodCellPartition = (bp - (1 - ht)) / (ht * fuP);
  const explained =
    (inCell / inPlasma) * BLOOD_CELLS.intracellularWater +
    lipid(BLOOD_CELLS.neutralLipid, BLOOD_CELLS.phospholipid, p);
  const binding =
    (bloodCellPartition - explained) * (inPlasma / (BLOOD_CELLS.acidicPhospholipid * 10 ** (pKa - PH_INTRACELLULAR)));
  const used = Math.max(0, binding);

  const kp: Record<string, number> = {};
  for (const t of species.tissues) {
    const partition = t.id === 'adipose' ? oil : p;
    const kpu =
      t.extracellularWater +
      (inCell / inPlasma) * t.intracellularWater +
      (used * t.acidicPhospholipid * 10 ** (pKa - PH_INTRACELLULAR)) / inPlasma +
      lipid(t.neutralLipid, t.phospholipid, partition);
    kp[t.id] = kpu * fuP;
  }
  const note =
    binding < 0
      ? `A blood-to-plasma ratio of ${bp} is lower than the water and fat alone would give, so no binding to acidic phospholipid is assumed. Check the ratio and the unbound fraction.`
      : `Binding constant to acidic phospholipid worked back from a blood-to-plasma ratio of ${bp}: ${binding.toPrecision(4)} (red-cell to unbound-plasma partition ${bloodCellPartition.toPrecision(4)}).`;
  return { kp, method: 'rodgers', acidicPhospholipidBinding: used, bloodCellPartition, note };
}

/**
 * Picks the method that suits the drug: Rodgers and Rowland for a base with a
 * pKa of 7 or more, Poulin and Theil for everything else, which is what those
 * papers themselves recommend.
 */
export function suggestedKpMethod(drug: DrugChemistry): KpMethod {
  return drug.kind === 'base' && (drug.pKa ?? 0) >= 7 ? 'rodgers' : 'poulin';
}

/** Runs whichever method was asked for, and says what it did. */
export function predictPartitioning(species: Species, drug: DrugChemistry, method: KpMethod): KpPrediction {
  if (method === 'rodgers' && drug.kind === 'base' && (drug.pKa ?? 0) > 0) return predictKpRodgers(species, drug);
  return {
    kp: predictKp(species, drug),
    method: 'poulin',
    note:
      method === 'rodgers'
        ? 'The Rodgers and Rowland method here covers bases with a pKa, so this drug was done by Poulin and Theil instead.'
        : 'Partition coefficients by Poulin and Theil: how the drug divides between the fat, the phospholipid and the water of each tissue.',
  };
}

/** Everything the same: a body with no preference for any tissue. */
export function flatKp(species: Species, value = 1): Record<string, number> {
  return Object.fromEntries(species.tissues.map((t) => [t.id, value]));
}

// ---------------- the model ----------------

/**
 * The state vector:
 *   0                     venous blood
 *   1                     arterial blood
 *   2                     lung
 *   3 … 3+n-1             the other tissues, in the order `tissueIds` gives
 *   then: what is left in the nose, what was swallowed, what has been cleared
 *
 * Every term in a perfusion-limited model is first order, so the whole system
 * is linear: dy/dt = A·y + b. That lets the solver use the matrix exponential,
 * which is exact at any step length and does not fall apart when one organ is
 * much faster than the rest (a very high intrinsic clearance, for instance).
 */
interface Layout {
  ids: string[];
  size: number;
  nose: number;
  swallowed: number;
  eliminated: number;
}

function layoutOf(species: Species): Layout {
  const ids = tissueIds(species);
  const nose = 3 + ids.length;
  return { ids, size: nose + 3, nose, swallowed: nose + 1, eliminated: nose + 2 };
}

/** Builds A and b. `infusing` says whether the pump is still running. */
function systemMatrix(
  drug: DrugParameters,
  dosing: Dosing,
  anat: ReturnType<typeof anatomy>,
  layout: Layout,
  infusing: boolean,
): { a: number[][]; b: number[] } {
  const { volumes, flows, venous, arterial, cardiacOutput } = anat;
  const { ids, size, nose, swallowed, eliminated } = layout;
  const bp = drug.bloodPlasma > 0 ? drug.bloodPlasma : 1;
  const kpOf = (id: string) => (drug.kp[id] && drug.kp[id] > 0 ? drug.kp[id] : 1);
  const a: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const b = new Array<number>(size).fill(0);

  // how much blood concentration one unit of amount in a tissue produces
  const outPer = (id: string) => (1 / volumes[id]) * (bp / kpOf(id));
  const index: Record<string, number> = {};
  ids.forEach((id, i) => (index[id] = 3 + i));

  // lung: takes the whole venous return, hands it on as arterial blood
  a[2][0] += cardiacOutput / venous;
  a[2][2] -= cardiacOutput * outPer('lung');
  a[1][2] += cardiacOutput * outPer('lung');
  a[1][1] -= cardiacOutput / arterial;

  const liver = index.liver;
  const qLiverIn = flows.liver + flows.gut + flows.spleen;

  for (const id of ids) {
    const i = index[id];
    const q = flows[id];
    if (id === 'liver') {
      // the hepatic artery, plus everything draining from the gut and spleen
      a[i][1] += flows.liver / arterial;
      a[i][i] -= qLiverIn * outPer('liver');
      continue;
    }
    a[i][1] += q / arterial;
    a[i][i] -= q * outPer(id);
    if (id === 'gut' || id === 'spleen') a[liver][i] += q * outPer(id);
    else a[0][i] += q * outPer(id);
  }
  a[0][liver] += qLiverIn * outPer('liver');
  a[0][0] -= cardiacOutput / venous;

  // hepatic elimination, well-stirred: intrinsic clearance works on the
  // unbound drug inside the liver
  const hepatic = (drug.intrinsicClearance * drug.fuP) / (kpOf('liver') * volumes.liver);
  if (hepatic > 0) {
    a[liver][liver] -= hepatic;
    a[eliminated][liver] += hepatic;
  }

  // renal clearance, defined against the plasma arriving at the kidney and
  // never faster than the blood can deliver it
  const kidney = index.kidney;
  if (kidney !== undefined && drug.renalClearance > 0) {
    const renal = Math.min(drug.renalClearance, flows.kidney * bp) / bp / arterial;
    a[kidney][1] -= renal;
    a[eliminated][1] += renal;
  }

  // the nose: absorbed into the blood, swept away by the cilia, and the
  // optional direct route along the olfactory and trigeminal nerves
  const ka = Math.max(0, dosing.nasalKa ?? 0);
  const kmc = Math.max(0, dosing.mucociliaryK ?? 0);
  const kdb = Math.max(0, dosing.noseToBrainK ?? 0);
  if (ka + kmc + kdb > 0) {
    a[nose][nose] -= ka + kmc + kdb;
    a[0][nose] += ka;
    a[swallowed][nose] += kmc;
    if (index.brain !== undefined) a[index.brain][nose] += kdb;
  }
  // what was swallowed can still be absorbed from the gut
  const kGut = Math.max(0, dosing.swallowedAbsorbed ?? 0);
  if (kGut > 0 && index.gut !== undefined) {
    a[swallowed][swallowed] -= kGut;
    a[index.gut][swallowed] += kGut;
  }

  if (infusing && (dosing.infusionRate ?? 0) > 0) b[0] += dosing.infusionRate as number;
  return { a, b };
}

/**
 * exp(M·h) by scaling and squaring with a Taylor series. The matrix is small,
 * so this costs nothing and is accurate to the last digit of a double.
 */
function matrixExponential(m: number[][], h: number): number[][] {
  const n = m.length;
  let norm = 0;
  for (let i = 0; i < n; i++) {
    let row = 0;
    for (let j = 0; j < n; j++) row += Math.abs(m[i][j]);
    norm = Math.max(norm, row);
  }
  const scaled = norm * Math.abs(h);
  const squarings = scaled > 0.5 ? Math.ceil(Math.log2(scaled / 0.5)) : 0;
  const step = h / 2 ** squarings;
  const identity = (): number[][] =>
    Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const multiply = (x: number[][], y: number[][]) => {
    const out = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < n; k++) {
        const v = x[i][k];
        if (v === 0) continue;
        for (let j = 0; j < n; j++) out[i][j] += v * y[k][j];
      }
    }
    return out;
  };
  let result = identity();
  let term = identity();
  for (let k = 1; k <= 24; k++) {
    const next = multiply(term, m).map((row) => row.map((v) => (v * step) / k));
    term = next;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) result[i][j] += term[i][j];
  }
  for (let s = 0; s < squarings; s++) result = multiply(result, result);
  return result;
}

/**
 * One propagator for a step of length h, as an (n+1)×(n+1) matrix acting on
 * the state with a 1 appended — that is how a constant input is carried.
 */
function propagator(a: number[][], b: number[], h: number): number[][] {
  const n = a.length;
  const m = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) m[i][j] = a[i][j];
    m[i][n] = b[i];
  }
  return matrixExponential(m, h);
}

const applyPropagator = (p: number[][], y: number[]) => {
  const n = y.length;
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = p[i][n];
    for (let j = 0; j < n; j++) sum += p[i][j] * y[j];
    out[i] = sum;
  }
  return out;
};

/**
 * Adds one extra state per concentration whose derivative is that
 * concentration, so the areas under the curves come out of the same exact
 * solution instead of a trapezoid over whatever grid was asked for. An area
 * under a curve that starts with an intravenous spike is otherwise badly
 * underestimated unless the grid is absurdly fine.
 */
function withIntegrators(
  a: number[][],
  b: number[],
  concentrations: { state: number; volume: number }[],
): { a: number[][]; b: number[] } {
  const n = a.length;
  const total = n + concentrations.length;
  const big: number[][] = Array.from({ length: total }, () => new Array<number>(total).fill(0));
  const rhs = new Array<number>(total).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) big[i][j] = a[i][j];
    rhs[i] = b[i];
  }
  concentrations.forEach((c, k) => {
    big[n + k][c.state] = 1 / c.volume;
  });
  return { a: big, b: rhs };
}

/** Runs the model. */
export function simulate(
  species: Species,
  drug: DrugParameters,
  dosing: Dosing,
  opts: SimulationOptions,
): Simulation | null {
  const anat = anatomy(species);
  const layout = layoutOf(species);
  const { ids, size, nose: noseIndex, swallowed: swallowedIndex, eliminated: eliminatedIndex } = layout;
  if (!ids.includes('liver') || !ids.includes('brain')) return null;
  const hours = opts.hours > 0 ? opts.hours : 24;
  const points = Math.max(10, Math.min(5000, opts.outputPoints ?? 241));

  const y0 = new Array<number>(size).fill(0);
  y0[0] = Math.max(0, dosing.ivBolus ?? 0);
  y0[noseIndex] = Math.max(0, dosing.nasalDose ?? 0);
  const infusionRate = Math.max(0, dosing.infusionRate ?? 0);
  const infusionHours = Math.max(0, dosing.infusionHours ?? 0);
  const infused = infusionRate * Math.min(infusionHours, hours);
  const totalDose = y0[0] + y0[noseIndex] + infused;
  if (!(totalDose > 0)) return null;

  const grid = Array.from({ length: points }, (_, i) => (hours * i) / (points - 1));
  const step = grid[1] - grid[0];
  // the order the areas under the curves come back in
  const concentrations = [
    { state: 0, volume: anat.venous },
    { state: 1, volume: anat.arterial },
    { state: 2, volume: anat.volumes.lung },
    ...ids.map((id, i) => ({ state: 3 + i, volume: anat.volumes[id] })),
  ];
  const running = withIntegrators(...(() => {
    const m = systemMatrix(drug, dosing, anat, layout, true);
    return [m.a, m.b, concentrations] as const;
  })());
  const stopped = withIntegrators(...(() => {
    const m = systemMatrix(drug, dosing, anat, layout, false);
    return [m.a, m.b, concentrations] as const;
  })());
  // the matrices never change, so one propagator per phase covers every step
  const whileRunning = infusionRate > 0 ? propagator(running.a, running.b, step) : null;
  const whileStopped = propagator(stopped.a, stopped.b, step);

  const start = [...y0, ...concentrations.map(() => 0)];
  const recorded: number[][] = [[...start]];
  let y = [...start];
  for (let i = 1; i < grid.length; i++) {
    const from = grid[i - 1];
    const to = grid[i];
    const pumpStops = infusionRate > 0 && infusionHours > from && infusionHours < to;
    if (pumpStops) {
      y = applyPropagator(propagator(running.a, running.b, infusionHours - from), y);
      y = applyPropagator(propagator(stopped.a, stopped.b, to - infusionHours), y);
    } else if (infusionRate > 0 && to <= infusionHours + 1e-12) {
      y = applyPropagator(whileRunning as number[][], y);
    } else {
      y = applyPropagator(whileStopped, y);
    }
    recorded.push([...y]);
  }

  const given = (time: number) => y0[0] + y0[noseIndex] + infusionRate * Math.min(time, infusionHours);
  let worstDrift = 0;
  recorded.forEach((state, i) => {
    const inBody = state.slice(0, size).reduce((s, v) => s + v, 0);
    worstDrift = Math.max(worstDrift, Math.abs(inBody - given(grid[i])) / totalDose);
  });
  const areaOf = (state: number) => {
    const k = concentrations.findIndex((c) => c.state === state);
    return recorded[recorded.length - 1][size + k];
  };

  const bp = drug.bloodPlasma > 0 ? drug.bloodPlasma : 1;
  const bloodVenous = recorded.map((s) => s[0] / anat.venous);
  const bloodArterial = recorded.map((s) => s[1] / anat.arterial);
  const plasma = bloodVenous.map((c) => c / bp);
  const tissues: TissueResult[] = [
    { id: 'lung', name: 'Lung', concentration: recorded.map((s) => s[2] / anat.volumes.lung), auc: 0, cmax: 0, tmax: 0 },
    ...ids.map((id, i) => ({
      id,
      name: species.tissues.find((t) => t.id === id)?.name ?? id,
      concentration: recorded.map((s) => s[3 + i] / anat.volumes[id]),
      auc: 0,
      cmax: 0,
      tmax: 0,
    })),
  ];
  tissues.forEach((tissue, i) => {
    tissue.auc = areaOf(i === 0 ? 2 : 3 + i - 1);
    let best = 0;
    tissue.concentration.forEach((c, i) => {
      if (c > tissue.concentration[best]) best = i;
    });
    tissue.cmax = tissue.concentration[best];
    tissue.tmax = grid[best];
  });
  const brain = tissues.find((t) => t.id === 'brain') as TissueResult;
  const plasmaAuc = areaOf(0) / bp;
  const arterialPlasmaAuc = areaOf(1) / bp;
  let peak = 0;
  plasma.forEach((c, i) => {
    if (c > plasma[peak]) peak = i;
  });
  const last = recorded[recorded.length - 1];
  const eliminatedTotal = last[eliminatedIndex];
  const reachedBlood = totalDose - last[noseIndex] - last[swallowedIndex];
  const qLiver = anat.flows.liver + anat.flows.gut + anat.flows.spleen;
  const fuBlood = drug.fuP / bp;
  const hepaticBlood =
    drug.intrinsicClearance > 0 ? (qLiver * fuBlood * drug.intrinsicClearance) / (qLiver + fuBlood * drug.intrinsicClearance) : 0;
  const renal = Math.min(drug.renalClearance, anat.flows.kidney * bp);
  const systemicClearance = hepaticBlood * bp + renal;

  const warnings: string[] = [];
  if (plasma[plasma.length - 1] > plasma[peak] * 0.2)
    warnings.push('The curve has not come down by the end of the run, so treat the area under it as incomplete — simulate for longer.');
  if (worstDrift > 1e-6) warnings.push(`The amounts drifted by ${(worstDrift * 100).toPrecision(2)} % of the dose, which should not happen; please report it.`);

  return {
    times: grid,
    plasma,
    bloodVenous,
    bloodArterial,
    tissues,
    nasalRemaining: recorded.map((s) => s[noseIndex]),
    swallowed: recorded.map((s) => s[swallowedIndex]),
    eliminated: recorded.map((s) => s[eliminatedIndex]),
    plasmaAuc,
    arterialPlasmaAuc,
    plasmaCmax: plasma[peak],
    plasmaTmax: grid[peak],
    brainAuc: brain.auc,
    brainPlasmaRatio: plasmaAuc > 0 ? brain.auc / plasmaAuc : NaN,
    systemicClearance,
    bioavailability: reachedBlood / totalDose,
    massBalanceError: worstDrift,
    note:
      `Predicted plasma Cmax ${plasma[peak].toPrecision(4)} at ${grid[peak].toPrecision(3)} h, area under the plasma curve ${plasmaAuc.toPrecision(4)}, brain-to-plasma exposure ${(brain.auc / plasmaAuc).toPrecision(3)}.` +
      ` ${((eliminatedTotal / totalDose) * 100).toFixed(1)} % of the dose was cleared within ${hours} h.` +
      (warnings.length ? ` ${warnings.join(' ')}` : '') +
      ' These are predictions from the numbers you entered, not measurements.',
  };
}

export interface SensitivityRow {
  parameter: string;
  low: number;
  high: number;
  /** Change in the chosen output, as a percentage, for a ±change in input. */
  effect: number;
}

/**
 * Turns each parameter up and down in turn and reports which ones the answer
 * actually depends on — the first thing to show when a model is questioned.
 */
export function sensitivity(
  species: Species,
  drug: DrugParameters,
  dosing: Dosing,
  opts: SimulationOptions,
  target: 'plasmaAuc' | 'brainAuc' | 'plasmaCmax' | 'brainPlasmaRatio' = 'plasmaAuc',
  change = 0.2,
): SensitivityRow[] {
  const base = simulate(species, drug, dosing, opts);
  if (!base) return [];
  const baseValue = base[target];
  const rows: SensitivityRow[] = [];
  const run = (d: DrugParameters, s: Species = species, dose: Dosing = dosing) => {
    const out = simulate(s, d, dose, opts);
    return out ? out[target] : NaN;
  };
  const record = (name: string, low: number, high: number) => {
    const effect = Number.isFinite(low) && Number.isFinite(high) && baseValue !== 0 ? ((high - low) / baseValue) * 100 : NaN;
    rows.push({ parameter: name, low, high, effect });
  };

  record(
    'Unbound fraction in plasma',
    run({ ...drug, fuP: drug.fuP * (1 - change) }),
    run({ ...drug, fuP: Math.min(1, drug.fuP * (1 + change)) }),
  );
  record(
    'Intrinsic hepatic clearance',
    run({ ...drug, intrinsicClearance: drug.intrinsicClearance * (1 - change) }),
    run({ ...drug, intrinsicClearance: drug.intrinsicClearance * (1 + change) }),
  );
  if (drug.renalClearance > 0) {
    record(
      'Renal clearance',
      run({ ...drug, renalClearance: drug.renalClearance * (1 - change) }),
      run({ ...drug, renalClearance: drug.renalClearance * (1 + change) }),
    );
  }
  record(
    'Brain partition coefficient',
    run({ ...drug, kp: { ...drug.kp, brain: (drug.kp.brain ?? 1) * (1 - change) } }),
    run({ ...drug, kp: { ...drug.kp, brain: (drug.kp.brain ?? 1) * (1 + change) } }),
  );
  record(
    'Blood-to-plasma ratio',
    run({ ...drug, bloodPlasma: drug.bloodPlasma * (1 - change) }),
    run({ ...drug, bloodPlasma: drug.bloodPlasma * (1 + change) }),
  );
  if ((dosing.nasalKa ?? 0) > 0) {
    record(
      'Nasal absorption rate',
      run(drug, species, { ...dosing, nasalKa: (dosing.nasalKa ?? 0) * (1 - change) }),
      run(drug, species, { ...dosing, nasalKa: (dosing.nasalKa ?? 0) * (1 + change) }),
    );
  }
  if ((dosing.mucociliaryK ?? 0) > 0) {
    record(
      'Mucociliary clearance',
      run(drug, species, { ...dosing, mucociliaryK: (dosing.mucociliaryK ?? 0) * (1 - change) }),
      run(drug, species, { ...dosing, mucociliaryK: (dosing.mucociliaryK ?? 0) * (1 + change) }),
    );
  }
  if ((dosing.noseToBrainK ?? 0) > 0) {
    record(
      'Direct nose-to-brain transfer',
      run(drug, species, { ...dosing, noseToBrainK: (dosing.noseToBrainK ?? 0) * (1 - change) }),
      run(drug, species, { ...dosing, noseToBrainK: (dosing.noseToBrainK ?? 0) * (1 + change) }),
    );
  }
  return rows.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
}

/** Tissue list without the lung, in the order the model holds them. */
export function modelTissues(species: Species): TissueSpec[] {
  return species.tissues;
}
