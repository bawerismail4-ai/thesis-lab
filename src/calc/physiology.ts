// Reference physiology for the whole-body model.
//
// IMPORTANT: these are the figures most often quoted in the PBPK literature
// (Brown et al. 1997 for the species averages, ICRP 89 for human organ
// masses, and the tissue-composition tables of Poulin & Theil and of
// Rodgers & Rowland for the lipid, water and acidic-phospholipid contents).
// They are a starting point, not a measurement of your animals. Partition
// coefficients worked out from them are predictions: the app lets you type in
// measured values instead, and anything you report should cite the source you
// actually used and say that the rest were predicted.

export interface TissueSpec {
  id: string;
  name: string;
  /** Volume as a fraction of body weight (L per kg, taking 1 L = 1 kg). */
  volumeFraction: number;
  /** Blood flow as a fraction of cardiac output. */
  flowFraction: number;
  /** Tissue composition, for predicting partition coefficients. */
  neutralLipid: number;
  phospholipid: number;
  water: number;
  /** Water outside the cells, as a fraction of tissue weight. */
  extracellularWater: number;
  /** Water inside the cells, where a base is trapped by the lower pH. */
  intracellularWater: number;
  /** Acidic phospholipid, mg per g of tissue: what cations bind to. */
  acidicPhospholipid: number;
}

export interface Species {
  id: string;
  name: string;
  bodyWeight: number; // kg
  cardiacOutput: number; // L/h
  bloodVolumeFraction: number;
  /** Share of the blood that sits on the venous side. */
  venousShare: number;
  /** Fraction of the blood that is red cells. */
  haematocrit: number;
  tissues: TissueSpec[];
  source: string;
}

/**
 * Tissue composition for predicting partition coefficients (Poulin & Theil).
 * The same composition is used for both species, as those papers do.
 */
type Composition = Omit<TissueSpec, 'id' | 'name' | 'volumeFraction' | 'flowFraction'>;

const COMPOSITION: Record<string, Composition> = {
  adipose: { neutralLipid: 0.853, phospholipid: 0.0016, water: 0.144, extracellularWater: 0.135, intracellularWater: 0.017, acidicPhospholipid: 0.4 },
  bone: { neutralLipid: 0.0174, phospholipid: 0.0015, water: 0.439, extracellularWater: 0.1, intracellularWater: 0.346, acidicPhospholipid: 0.67 },
  brain: { neutralLipid: 0.0391, phospholipid: 0.0015, water: 0.77, extracellularWater: 0.162, intracellularWater: 0.62, acidicPhospholipid: 0.4 },
  gut: { neutralLipid: 0.0375, phospholipid: 0.0124, water: 0.718, extracellularWater: 0.282, intracellularWater: 0.475, acidicPhospholipid: 2.41 },
  heart: { neutralLipid: 0.0115, phospholipid: 0.0166, water: 0.758, extracellularWater: 0.32, intracellularWater: 0.456, acidicPhospholipid: 2.25 },
  kidney: { neutralLipid: 0.0207, phospholipid: 0.0162, water: 0.783, extracellularWater: 0.273, intracellularWater: 0.483, acidicPhospholipid: 5.03 },
  liver: { neutralLipid: 0.0348, phospholipid: 0.0252, water: 0.751, extracellularWater: 0.161, intracellularWater: 0.573, acidicPhospholipid: 4.56 },
  lung: { neutralLipid: 0.003, phospholipid: 0.009, water: 0.811, extracellularWater: 0.336, intracellularWater: 0.446, acidicPhospholipid: 3.91 },
  muscle: { neutralLipid: 0.0238, phospholipid: 0.0072, water: 0.76, extracellularWater: 0.118, intracellularWater: 0.63, acidicPhospholipid: 1.53 },
  skin: { neutralLipid: 0.0284, phospholipid: 0.0111, water: 0.718, extracellularWater: 0.382, intracellularWater: 0.291, acidicPhospholipid: 1.32 },
  spleen: { neutralLipid: 0.0201, phospholipid: 0.0198, water: 0.788, extracellularWater: 0.207, intracellularWater: 0.579, acidicPhospholipid: 3.18 },
  rest: { neutralLipid: 0.035, phospholipid: 0.01, water: 0.72, extracellularWater: 0.2, intracellularWater: 0.5, acidicPhospholipid: 1.5 },
};

/** Composition of plasma, the other half of every partition coefficient. */
export const PLASMA_COMPOSITION = { neutralLipid: 0.0035, phospholipid: 0.00225, water: 0.945 };

/**
 * Red cells as the Rodgers and Rowland method counts them. They matter
 * because the measured blood-to-plasma ratio is what fixes how strongly a
 * cation binds to acidic phospholipid; the same binding is then assumed in
 * every tissue. That method works in unbound plasma water throughout, so the
 * plasma lipids do not appear here: they are already inside the unbound
 * fraction you measure.
 */
export const BLOOD_CELLS = {
  intracellularWater: 0.603,
  neutralLipid: 0.0017,
  phospholipid: 0.0029,
  acidicPhospholipid: 0.57,
};
/** pH inside a cell, and in plasma. */
export const PH_INTRACELLULAR = 7.0;
export const PH_PLASMA = 7.4;

const build = (rows: [string, string, number, number][]): TissueSpec[] =>
  rows.map(([id, name, volumeFraction, flowFraction]) => ({
    id,
    name,
    volumeFraction,
    flowFraction,
    ...(COMPOSITION[id] ?? COMPOSITION.rest),
  }));

export const HUMAN: Species = {
  id: 'human',
  name: 'Human (70 kg adult)',
  bodyWeight: 70,
  cardiacOutput: 390, // 6.5 L/min
  bloodVolumeFraction: 0.079,
  venousShare: 0.705,
  haematocrit: 0.45,
  source: 'ICRP 89 organ masses with Brown et al. (1997) blood flows',
  tissues: build([
    ['lung', 'Lung', 0.0076, 1], // the lung takes the whole cardiac output
    ['brain', 'Brain', 0.02, 0.12],
    ['heart', 'Heart', 0.0047, 0.04],
    ['kidney', 'Kidney', 0.0044, 0.19],
    ['liver', 'Liver', 0.0257, 0.065], // hepatic artery only; the gut and spleen drain into it
    ['gut', 'Gut', 0.0171, 0.15],
    ['spleen', 'Spleen', 0.0026, 0.03],
    ['muscle', 'Muscle', 0.4, 0.17],
    ['adipose', 'Adipose', 0.2142, 0.05],
    ['skin', 'Skin', 0.0371, 0.05],
    ['bone', 'Bone', 0.0856, 0.05],
    ['rest', 'Rest of the body', 0.0493, 0.085],
  ]),
};

export const RAT: Species = {
  id: 'rat',
  name: 'Rat (250 g)',
  bodyWeight: 0.25,
  cardiacOutput: 4.98, // 83 mL/min
  bloodVolumeFraction: 0.074,
  venousShare: 0.705,
  haematocrit: 0.46,
  source: 'Brown et al. (1997) rat organ volumes and blood flows',
  tissues: build([
    ['lung', 'Lung', 0.005, 1],
    ['brain', 'Brain', 0.0057, 0.02],
    ['heart', 'Heart', 0.0033, 0.049],
    ['kidney', 'Kidney', 0.0073, 0.141],
    ['liver', 'Liver', 0.0366, 0.021],
    ['gut', 'Gut', 0.027, 0.131],
    ['spleen', 'Spleen', 0.002, 0.01],
    ['muscle', 'Muscle', 0.404, 0.278],
    ['adipose', 'Adipose', 0.07, 0.07],
    ['skin', 'Skin', 0.19, 0.058],
    ['bone', 'Bone', 0.0416, 0.122],
    ['rest', 'Rest of the body', 0.0371, 0.1],
  ]),
};

export const SPECIES: Species[] = [HUMAN, RAT];

/** Scales a species to a different body weight, the usual allometric way. */
export function scaleSpecies(base: Species, bodyWeight: number): Species {
  if (!(bodyWeight > 0)) return base;
  return {
    ...base,
    bodyWeight,
    // cardiac output goes with body weight to the power of three quarters
    cardiacOutput: base.cardiacOutput * (bodyWeight / base.bodyWeight) ** 0.75,
    name: `${base.name.split(' (')[0]} (${bodyWeight} kg)`,
  };
}
