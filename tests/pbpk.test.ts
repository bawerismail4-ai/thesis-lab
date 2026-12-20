import { describe, expect, it } from 'vitest';
import { BLOOD_CELLS, HUMAN, RAT, scaleSpecies } from '../src/calc/physiology';
import {
  anatomy,
  flatKp,
  logD,
  predictKp,
  predictKpRodgers,
  predictPartitioning,
  sensitivity,
  suggestedKpMethod,
  simulate,
  type DrugParameters,
} from '../src/calc/pbpk';

const totalVolume = (species = HUMAN) => {
  const a = anatomy(species);
  return Object.values(a.volumes).reduce((s, v) => s + v, 0) + a.bloodVolume;
};

const inert = (species = HUMAN): DrugParameters => ({
  name: 'Inert tracer',
  fuP: 1,
  bloodPlasma: 1,
  intrinsicClearance: 0,
  renalClearance: 0,
  kp: flatKp(species, 1),
});

describe('anatomy', () => {
  it('turns fractions into litres and litres per hour', () => {
    const a = anatomy(HUMAN);
    expect(a.cardiacOutput).toBeCloseTo(390, 6);
    expect(a.bloodVolume).toBeCloseTo(0.079 * 70, 6);
    expect(a.venous + a.arterial).toBeCloseTo(a.bloodVolume, 9);
    // every organ got a volume and a flow
    for (const t of HUMAN.tissues) {
      expect(a.volumes[t.id]).toBeGreaterThan(0);
      expect(a.flows[t.id]).toBeGreaterThan(0);
    }
  });

  it('the flows leaving the heart add up to the cardiac output', () => {
    const a = anatomy(HUMAN);
    const systemic = HUMAN.tissues.filter((t) => t.id !== 'lung').reduce((s, t) => s + a.flows[t.id], 0);
    expect(systemic / a.cardiacOutput).toBeCloseTo(1, 2);
  });

  it('scales a body allometrically', () => {
    const child = scaleSpecies(HUMAN, 20);
    expect(child.bodyWeight).toBe(20);
    expect(child.cardiacOutput).toBeCloseTo(390 * (20 / 70) ** 0.75, 6);
    expect(child.tissues[0].volumeFraction).toBe(HUMAN.tissues[0].volumeFraction);
  });
});

describe('the solver', () => {
  it('keeps the whole dose accounted for', () => {
    const out = simulate(HUMAN, { ...inert(), intrinsicClearance: 600, renalClearance: 5 }, { ivBolus: 100 }, { hours: 24 });
    expect(out).not.toBeNull();
    expect(out!.massBalanceError).toBeLessThan(1e-5);
  });

  it('spreads an inert dose evenly through the body', () => {
    const out = simulate(HUMAN, inert(), { ivBolus: 100 }, { hours: 60, outputPoints: 121 });
    expect(out).not.toBeNull();
    const expected = 100 / totalVolume();
    expect(out!.plasma[out!.plasma.length - 1]).toBeCloseTo(expected, 6);
    for (const tissue of out!.tissues) {
      expect(tissue.concentration[tissue.concentration.length - 1]).toBeCloseTo(expected, 6);
    }
    // nothing was eliminated, so nothing left the body
    expect(out!.eliminated[out!.eliminated.length - 1]).toBeCloseTo(0, 9);
  });

  it('parks a tissue at Kp times the plasma concentration', () => {
    const drug = inert();
    drug.kp = { ...drug.kp, brain: 4, adipose: 20 };
    const out = simulate(HUMAN, drug, { ivBolus: 100 }, { hours: 400, outputPoints: 201 })!;
    const last = (id: string) => {
      const t = out.tissues.find((x) => x.id === id)!;
      return t.concentration[t.concentration.length - 1];
    };
    const plasma = out.plasma[out.plasma.length - 1];
    expect(last('brain') / plasma).toBeCloseTo(4, 3);
    expect(last('adipose') / plasma).toBeCloseTo(20, 2);
    expect(last('muscle') / plasma).toBeCloseTo(1, 3);
  });
});

describe('clearance', () => {
  const drug: DrugParameters = {
    name: 'Test drug',
    fuP: 0.2,
    bloodPlasma: 1,
    intrinsicClearance: 200,
    renalClearance: 3,
    kp: flatKp(HUMAN, 2),
  };

  it('reaches the steady state the well-stirred model predicts', () => {
    const out = simulate(HUMAN, drug, { infusionRate: 10, infusionHours: 2000 }, { hours: 2000, outputPoints: 401 })!;
    const arterialPlasma = out.bloodArterial[out.bloodArterial.length - 1] / drug.bloodPlasma;
    expect(arterialPlasma).toBeCloseTo(10 / out.systemicClearance, 6);
  });

  it('gives an area under the curve of dose over clearance', () => {
    const out = simulate(HUMAN, drug, { ivBolus: 100 }, { hours: 400, outputPoints: 401 })!;
    expect(out.arterialPlasmaAuc).toBeCloseTo(100 / out.systemicClearance, 6);
    // and essentially all of it has been cleared by then
    expect(out.eliminated[out.eliminated.length - 1]).toBeCloseTo(100, 6);
  });

  it('gets the area right however coarse the output grid is', () => {
    const coarse = simulate(HUMAN, drug, { ivBolus: 100 }, { hours: 400, outputPoints: 11 })!;
    const fine = simulate(HUMAN, drug, { ivBolus: 100 }, { hours: 400, outputPoints: 4001 })!;
    expect(coarse.plasmaAuc).toBeCloseTo(fine.plasmaAuc, 9);
    expect(coarse.arterialPlasmaAuc).toBeCloseTo(fine.arterialPlasmaAuc, 9);
  });

  it('cannot clear faster than the blood can deliver', () => {
    const out = simulate(HUMAN, { ...drug, intrinsicClearance: 1e9, renalClearance: 0 }, { ivBolus: 100 }, { hours: 48 })!;
    const liverFlow = anatomy(HUMAN).flows.liver + anatomy(HUMAN).flows.gut + anatomy(HUMAN).flows.spleen;
    expect(out.systemicClearance).toBeLessThanOrEqual(liverFlow * 1.0001);
    expect(out.systemicClearance).toBeCloseTo(liverFlow, 3);
  });

  it('matches a one-compartment curve when the drug is cleared slowly', () => {
    // with elimination much slower than distribution the whole body behaves as
    // one well-mixed compartment, which is the textbook limiting case
    const simple: DrugParameters = { ...inert(), fuP: 1, intrinsicClearance: 0, renalClearance: 0.5, kp: flatKp(HUMAN, 1) };
    const out = simulate(HUMAN, simple, { ivBolus: 100 }, { hours: 400, outputPoints: 1601 })!;
    const v = totalVolume();
    const k = out.systemicClearance / v;
    for (const t of [24, 72, 168, 336]) {
      const i = out.times.findIndex((x) => Math.abs(x - t) < 1e-9);
      const ideal = (100 / v) * Math.exp(-k * t);
      expect(Math.abs(out.plasma[i] / ideal - 1)).toBeLessThan(0.01);
    }
  });

  it('shows the distribution phase a one-compartment fit would miss', () => {
    const fast: DrugParameters = { ...inert(), fuP: 1, intrinsicClearance: 0, renalClearance: 10, kp: flatKp(HUMAN, 1) };
    const out = simulate(HUMAN, fast, { ivBolus: 100 }, { hours: 400, outputPoints: 1601 })!;
    // the slowly perfused tissues lag behind, so they sit above the blood late on
    const muscle = out.tissues.find((t) => t.id === 'muscle')!;
    const late = out.times.findIndex((x) => Math.abs(x - 24) < 1e-9);
    expect(late).toBeGreaterThan(0);
    expect(muscle.concentration[late]).toBeGreaterThan(out.plasma[late]);
    // yet the area under the curve is still exactly dose over clearance
    expect(out.arterialPlasmaAuc).toBeCloseTo(100 / out.systemicClearance, 6);
  });
});

describe('nasal dosing', () => {
  const drug: DrugParameters = {
    name: 'Nasal drug',
    fuP: 0.3,
    bloodPlasma: 1,
    intrinsicClearance: 150,
    renalClearance: 2,
    kp: { ...flatKp(HUMAN, 2), brain: 3 },
  };

  it('only the absorbed share reaches the blood', () => {
    const out = simulate(
      HUMAN,
      drug,
      { nasalDose: 10, nasalKa: 1.2, mucociliaryK: 0.8 },
      { hours: 400, outputPoints: 401 },
    )!;
    const expectedF = 1.2 / (1.2 + 0.8);
    expect(out.bioavailability).toBeCloseTo(expectedF, 5);
    expect(out.arterialPlasmaAuc).toBeCloseTo((expectedF * 10) / out.systemicClearance, 6);
  });

  it('swallowed drug can still be picked up from the gut', () => {
    const plain = simulate(HUMAN, drug, { nasalDose: 10, nasalKa: 1, mucociliaryK: 1 }, { hours: 500 })!;
    const swallowedToo = simulate(
      HUMAN,
      drug,
      { nasalDose: 10, nasalKa: 1, mucociliaryK: 1, swallowedAbsorbed: 0.5 },
      { hours: 500 },
    )!;
    expect(swallowedToo.plasmaAuc).toBeGreaterThan(plain.plasmaAuc);
    expect(swallowedToo.bioavailability).toBeGreaterThan(plain.bioavailability);
  });

  it('a direct nose-to-brain route favours the brain over the blood', () => {
    const without = simulate(HUMAN, drug, { nasalDose: 10, nasalKa: 1, mucociliaryK: 0.5 }, { hours: 500 })!;
    const withRoute = simulate(
      HUMAN,
      drug,
      { nasalDose: 10, nasalKa: 1, mucociliaryK: 0.5, noseToBrainK: 0.5 },
      { hours: 500 },
    )!;
    expect(withRoute.brainPlasmaRatio).toBeGreaterThan(without.brainPlasmaRatio);
    expect(withRoute.tissues.find((t) => t.id === 'brain')!.cmax).toBeGreaterThan(
      without.tissues.find((t) => t.id === 'brain')!.cmax,
    );
    // the brain is not a dead end: what goes in there washes back into the
    // blood, so the plasma curve rises too — just by less than the brain does
    const brainGain =
      withRoute.brainAuc / without.brainAuc;
    expect(brainGain).toBeGreaterThan(withRoute.plasmaAuc / without.plasmaAuc);
  });

  it('refuses to run without a dose', () => {
    expect(simulate(HUMAN, drug, {}, { hours: 24 })).toBeNull();
  });
});

describe('partition coefficients', () => {
  it('log D drops below log P for an ionised base', () => {
    expect(logD(2, 9.4, 'base')).toBeCloseTo(2 - Math.log10(1 + 10 ** 2), 9);
    expect(logD(2, 3.4, 'acid')).toBeCloseTo(2 - Math.log10(1 + 10 ** 4), 9);
    expect(logD(2, undefined, 'neutral')).toBe(2);
    expect(logD(2, 7.4, 'base')).toBeCloseTo(2 - Math.log10(2), 9);
  });

  it('predicts the biggest partition into fat', () => {
    const kp = predictKp(HUMAN, { logP: 3, kind: 'neutral', fuP: 0.1 });
    for (const t of HUMAN.tissues) expect(kp[t.id]).toBeGreaterThan(0);
    expect(kp.adipose).toBeGreaterThan(kp.muscle);
    expect(kp.adipose).toBeGreaterThan(kp.brain);
    expect(kp.brain).toBeGreaterThan(kp.bone);
  });

  it('a water-loving drug stays near one', () => {
    const kp = predictKp(HUMAN, { logP: -1, kind: 'neutral', fuP: 1 });
    expect(kp.muscle).toBeGreaterThan(0.5);
    expect(kp.muscle).toBeLessThan(1.2);
  });

  it('a flat table is all the same value', () => {
    const kp = flatKp(RAT, 2.5);
    expect(Object.values(kp).every((v) => v === 2.5)).toBe(true);
    expect(Object.keys(kp).length).toBe(RAT.tissues.length);
  });
});

describe('sensitivity analysis', () => {
  it('ranks the parameters the answer actually depends on', () => {
    const drug: DrugParameters = {
      name: 'Nasal drug',
      fuP: 0.3,
      bloodPlasma: 1,
      intrinsicClearance: 150,
      renalClearance: 2,
      kp: { ...flatKp(HUMAN, 2), brain: 3 },
    };
    const rows = sensitivity(
      HUMAN,
      drug,
      { nasalDose: 10, nasalKa: 1, mucociliaryK: 0.5, noseToBrainK: 0.2 },
      { hours: 200, outputPoints: 201 },
      'plasmaAuc',
    );
    expect(rows.length).toBeGreaterThan(5);
    // sorted strongest first
    for (let i = 1; i < rows.length; i++) {
      expect(Math.abs(rows[i - 1].effect)).toBeGreaterThanOrEqual(Math.abs(rows[i].effect));
    }
    const clearance = rows.find((r) => r.parameter === 'Intrinsic hepatic clearance')!;
    expect(clearance.high).toBeLessThan(clearance.low); // more clearance, less exposure
    const brainKp = rows.find((r) => r.parameter === 'Brain partition coefficient')!;
    expect(Math.abs(brainKp.effect)).toBeLessThan(Math.abs(clearance.effect));
  });
});

describe('the rat', () => {
  it('runs with the same code and gives a faster curve', () => {
    const drug: DrugParameters = {
      name: 'Test drug',
      fuP: 0.3,
      bloodPlasma: 1,
      intrinsicClearance: 2,
      renalClearance: 0.05,
      kp: flatKp(RAT, 2),
    };
    const rat = simulate(RAT, drug, { ivBolus: 0.5 }, { hours: 24, outputPoints: 241 })!;
    expect(rat.massBalanceError).toBeLessThan(1e-5);
    expect(rat.plasmaCmax).toBeGreaterThan(0);
    expect(rat.tissues.length).toBe(RAT.tissues.length);
  });
});

describe('Rodgers and Rowland partitioning', () => {
  // a triptan-like amine: strongly basic, but barely taken up by red cells
  const triptan = { logP: 0.9, pKa: 9.6, kind: 'base' as const, fuP: 0.85, bloodPlasma: 1.1 };
  // a base that really does concentrate in the cells
  const strongBase = { logP: 2, pKa: 9.6, kind: 'base' as const, fuP: 0.5, bloodPlasma: 2 };

  it('is the method suggested for a basic drug', () => {
    expect(suggestedKpMethod(triptan)).toBe('rodgers');
    expect(suggestedKpMethod({ logP: 2, pKa: 4.2, kind: 'acid', fuP: 0.1 })).toBe('poulin');
    expect(suggestedKpMethod({ logP: 2, kind: 'neutral', fuP: 0.1 })).toBe('poulin');
    // a very weak base is not trapped inside cells, so the simpler method stands
    expect(suggestedKpMethod({ logP: 2, pKa: 4, kind: 'base', fuP: 0.5 })).toBe('poulin');
  });

  it('works the binding constant back from the blood-to-plasma ratio', () => {
    const out = predictKpRodgers(HUMAN, strongBase);
    const ht = HUMAN.haematocrit;
    expect(out.bloodCellPartition).toBeCloseTo((2 - (1 - ht)) / (ht * 0.5), 9);
    expect(out.acidicPhospholipidBinding).toBeGreaterThan(0);
    // putting the constant back must reproduce exactly that red-cell partition
    const inCell = 1 + 10 ** (9.6 - 7.0);
    const inPlasma = 1 + 10 ** (9.6 - 7.4);
    const p = 10 ** 2;
    const rebuilt =
      (inCell / inPlasma) * BLOOD_CELLS.intracellularWater +
      (p * BLOOD_CELLS.neutralLipid + (0.3 * p + 0.7) * BLOOD_CELLS.phospholipid) / inPlasma +
      (out.acidicPhospholipidBinding! * BLOOD_CELLS.acidicPhospholipid * 10 ** (9.6 - 7.0)) / inPlasma;
    expect(rebuilt).toBeCloseTo(out.bloodCellPartition!, 8);
    expect(out.note).toMatch(/Binding constant to acidic phospholipid/);
  });

  it('puts more drug where there is more acidic phospholipid', () => {
    const out = predictKpRodgers(HUMAN, strongBase);
    const ap = (id: string) => HUMAN.tissues.find((t) => t.id === id)!.acidicPhospholipid;
    expect(ap('kidney')).toBeGreaterThan(ap('brain'));
    expect(out.kp.kidney).toBeGreaterThan(out.kp.brain);
    expect(out.kp.liver).toBeGreaterThan(out.kp.muscle);
    for (const t of HUMAN.tissues) expect(out.kp[t.id]).toBeGreaterThan(0);
  });

  it('predicts more tissue uptake for a strong base than Poulin and Theil does', () => {
    const poulin = predictKp(HUMAN, strongBase);
    const rodgers = predictKpRodgers(HUMAN, strongBase);
    expect(poulin.kidney).toBeLessThan(1); // fat and water alone say almost none
    expect(rodgers.kp.kidney).toBeGreaterThan(poulin.kidney * 5);
    // and even for the weakly bound triptan it is the larger of the two
    expect(predictKpRodgers(HUMAN, triptan).kp.kidney).toBeGreaterThan(predictKp(HUMAN, triptan).kidney);
  });

  it('assumes no phospholipid binding when the blood says there is none', () => {
    // pH trapping alone already explains a red-cell partition of 1.44, so the
    // measured ratio leaves nothing for phospholipid binding to account for
    const out = predictKpRodgers(HUMAN, triptan);
    expect(out.acidicPhospholipidBinding).toBe(0);
    expect(out.note).toMatch(/no binding to acidic phospholipid/);
    for (const t of HUMAN.tissues) expect(out.kp[t.id]).toBeGreaterThan(0);
  });

  it('rises with the blood-to-plasma ratio and with log P', () => {
    const low = predictKpRodgers(HUMAN, strongBase);
    const high = predictKpRodgers(HUMAN, { ...strongBase, bloodPlasma: 3 });
    expect(high.kp.kidney).toBeGreaterThan(low.kp.kidney);
    const greasy = predictKpRodgers(HUMAN, { ...strongBase, logP: 3.5 });
    expect(greasy.kp.adipose).toBeGreaterThan(low.kp.adipose);
  });

  it('hands a neutral or acidic drug to Poulin and Theil', () => {
    const neutral = { logP: 2, kind: 'neutral' as const, fuP: 0.3 };
    const out = predictPartitioning(HUMAN, neutral, 'rodgers');
    expect(out.method).toBe('poulin');
    expect(out.kp).toEqual(predictKp(HUMAN, neutral));
    expect(out.note).toMatch(/Poulin and Theil/);
  });

  it('drives the whole-body model when it is chosen', () => {
    const out = predictPartitioning(HUMAN, strongBase, 'rodgers');
    expect(out.method).toBe('rodgers');
    const sim = simulate(
      HUMAN,
      { name: 'base', fuP: 0.5, bloodPlasma: 2, intrinsicClearance: 150, renalClearance: 8, kp: out.kp },
      { nasalDose: 5, nasalKa: 1.2, mucociliaryK: 0.6 },
      { hours: 48, outputPoints: 241 },
    );
    expect(sim).not.toBeNull();
    expect(sim!.massBalanceError).toBeLessThan(1e-6);
    expect(sim!.brainAuc).toBeGreaterThan(0);
  });

  it('also works for the rat, with its own haematocrit', () => {
    const out = predictKpRodgers(RAT, strongBase);
    expect(out.bloodCellPartition).toBeCloseTo((2 - (1 - RAT.haematocrit)) / (RAT.haematocrit * 0.5), 9);
    expect(Object.keys(out.kp).length).toBe(RAT.tissues.length);
  });
});
