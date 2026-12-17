// Small lab calculators. Pure maths, checked by automated tests.

/** C1·V1 = C2·V2. Give any three, get the fourth. */
export function dilution(args: { c1?: number; v1?: number; c2?: number; v2?: number }): number | null {
  const { c1, v1, c2, v2 } = args;
  const ok = (x?: number) => typeof x === 'number' && Number.isFinite(x);
  if (ok(c1) && ok(v1) && ok(c2)) return c2 === 0 ? null : (c1! * v1!) / c2!;
  if (ok(c1) && ok(v1) && ok(v2)) return v2 === 0 ? null : (c1! * v1!) / v2!;
  if (ok(c2) && ok(v2) && ok(v1)) return v1 === 0 ? null : (c2! * v2!) / v1!;
  if (ok(c2) && ok(v2) && ok(c1)) return c1 === 0 ? null : (c2! * v2!) / c1!;
  return null;
}

/** Grams of solute needed for a % w/w or % w/v preparation. */
export function massForPercent(percent: number, totalAmount: number): number {
  return (percent / 100) * totalAmount;
}

/** The percentage that a mass represents in a total. */
export function percentFromMass(mass: number, totalAmount: number): number {
  return totalAmount === 0 ? NaN : (mass / totalAmount) * 100;
}

/** Convert between % w/v, mg/mL and µg/mL. */
export const PERCENT_TO_MG_PER_ML = 10; // 1 % w/v = 10 mg/mL
export function percentToMgPerMl(p: number): number {
  return p * PERCENT_TO_MG_PER_ML;
}
export function mgPerMlToPercent(m: number): number {
  return m / PERCENT_TO_MG_PER_ML;
}

/** Mass (g) of a substance for a wanted molar concentration. */
export function massForMolarity(molarity: number, volumeLitres: number, molecularWeight: number): number {
  return molarity * volumeLitres * molecularWeight;
}

/** Henderson–Hasselbalch: ratio of salt (base) to acid for a wanted pH. */
export function saltAcidRatio(pH: number, pKa: number): number {
  return 10 ** (pH - pKa);
}

export interface BufferPart {
  name: string;
  /** grams for the whole batch */
  grams: number;
  /** grams per litre, for reference */
  gramsPerLitre: number;
}

export interface BufferRecipe {
  id: string;
  name: string;
  note: string;
  /** components as grams per litre of finished buffer */
  perLitre: { name: string; gramsPerLitre: number }[];
  finish: string;
}

// Standard compositions used in nasal in situ gel work.
export const BUFFER_RECIPES: BufferRecipe[] = [
  {
    id: 'snf',
    name: 'Simulated nasal fluid (SNF), pH 6.4',
    note: 'Common release/permeation medium for nasal formulations.',
    perLitre: [
      { name: 'Sodium chloride (NaCl)', gramsPerLitre: 8.77 },
      { name: 'Potassium chloride (KCl)', gramsPerLitre: 2.98 },
      { name: 'Calcium chloride dihydrate (CaCl₂·2H₂O)', gramsPerLitre: 0.59 },
    ],
    finish: 'Dissolve in about 900 mL purified water, adjust to pH 6.4, make up to 1 L.',
  },
  {
    id: 'pbs74',
    name: 'Phosphate buffered saline (PBS), pH 7.4',
    note: 'Standard physiological buffer.',
    perLitre: [
      { name: 'Sodium chloride (NaCl)', gramsPerLitre: 8.0 },
      { name: 'Potassium chloride (KCl)', gramsPerLitre: 0.2 },
      { name: 'Disodium hydrogen phosphate (Na₂HPO₄)', gramsPerLitre: 1.44 },
      { name: 'Potassium dihydrogen phosphate (KH₂PO₄)', gramsPerLitre: 0.24 },
    ],
    finish: 'Dissolve in about 800 mL purified water, adjust to pH 7.4, make up to 1 L.',
  },
  {
    id: 'pb64',
    name: 'Phosphate buffer, pH 6.4 (USP)',
    note: 'Phosphate buffer at nasal pH.',
    perLitre: [
      { name: 'Potassium dihydrogen phosphate (KH₂PO₄)', gramsPerLitre: 9.07 },
      { name: 'Disodium hydrogen phosphate (Na₂HPO₄)', gramsPerLitre: 2.38 },
    ],
    finish: 'Dissolve separately, mix, check pH 6.4 and make up to 1 L.',
  },
  {
    id: 'acetate46',
    name: 'Acetate buffer, pH 4.6',
    note: 'For solubility and stability work at acidic pH.',
    perLitre: [
      { name: 'Sodium acetate trihydrate', gramsPerLitre: 5.44 },
      { name: 'Glacial acetic acid (mL)', gramsPerLitre: 2.4 },
    ],
    finish: 'Dissolve, adjust to pH 4.6, make up to 1 L.',
  },
  {
    id: 'hcl01',
    name: '0.1 N hydrochloric acid',
    note: 'For acid-stage or solubility studies.',
    perLitre: [{ name: 'Concentrated HCl (mL, ~37 %)', gramsPerLitre: 8.5 }],
    finish: 'Add the acid to about 900 mL purified water, then make up to 1 L.',
  },
];

export function scaleRecipe(recipe: BufferRecipe, volumeMl: number): BufferPart[] {
  const f = volumeMl / 1000;
  return recipe.perLitre.map((p) => ({ name: p.name, gramsPerLitre: p.gramsPerLitre, grams: p.gramsPerLitre * f }));
}

/** Amount of stock solution and diluent for a wanted strength. */
export function stockDilution(stockConc: number, wantedConc: number, finalVolume: number): { stock: number; diluent: number } | null {
  if (stockConc <= 0 || wantedConc < 0 || finalVolume <= 0 || wantedConc > stockConc) return null;
  const stock = (wantedConc * finalVolume) / stockConc;
  return { stock, diluent: finalVolume - stock };
}

/** Drug content as a percentage of the label (theoretical) amount. */
export function percentOfLabel(measured: number, theoretical: number): number {
  return theoretical === 0 ? NaN : (measured / theoretical) * 100;
}

/** Steady-state flux and permeability from a permeation run. */
export function flux(amountPermeated: number, area: number, time: number): number {
  return area === 0 || time === 0 ? NaN : amountPermeated / (area * time);
}
export function permeabilityCoefficient(fluxValue: number, donorConcentration: number): number {
  return donorConcentration === 0 ? NaN : fluxValue / donorConcentration;
}
