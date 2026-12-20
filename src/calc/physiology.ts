// Reference physiology for the whole-body model.
//
// IMPORTANT: these are the figures most often quoted in the PBPK literature
// (Brown et al. 1997 for the species averages, ICRP 89 for human organ
// masses). They are a starting point, not a measurement of your animals.
// Every value is editable in the app, and anything you report should cite
// the source you actually used.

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
}

export interface Species {
  id: string;
  name: string;
  bodyWeight: number; // kg
  cardiacOutput: number; // L/h
  bloodVolumeFraction: number;
  /** Share of the blood that sits on the venous side. */
  venousShare: number;
  tissues: TissueSpec[];
  source: string;
}

/**
 * Tissue composition for predicting partition coefficients (Poulin & Theil).
 * The same composition is used for both species, as those papers do.
 */
const COMPOSITION: Record<string, { neutralLipid: number; phospholipid: number; water: number }> = {
  adipose: { neutralLipid: 0.853, phospholipid: 0.0016, water: 0.144 },
  bone: { neutralLipid: 0.0174, phospholipid: 0.0015, water: 0.439 },
  brain: { neutralLipid: 0.0391, phospholipid: 0.0015, water: 0.77 },
  gut: { neutralLipid: 0.0375, phospholipid: 0.0124, water: 0.718 },
  heart: { neutralLipid: 0.0115, phospholipid: 0.0166, water: 0.758 },
  kidney: { neutralLipid: 0.0207, phospholipid: 0.0162, water: 0.783 },
  liver: { neutralLipid: 0.0348, phospholipid: 0.0252, water: 0.751 },
  lung: { neutralLipid: 0.003, phospholipid: 0.009, water: 0.811 },
  muscle: { neutralLipid: 0.0238, phospholipid: 0.0072, water: 0.76 },
  skin: { neutralLipid: 0.0284, phospholipid: 0.0111, water: 0.718 },
  spleen: { neutralLipid: 0.0201, phospholipid: 0.0198, water: 0.788 },
  rest: { neutralLipid: 0.035, phospholipid: 0.01, water: 0.72 },
};

/** Composition of plasma, the other half of every partition coefficient. */
export const PLASMA_COMPOSITION = { neutralLipid: 0.0035, phospholipid: 0.00225, water: 0.945 };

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
