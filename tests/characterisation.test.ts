import { describe, expect, it } from 'vitest';
import {
  TECHNIQUES,
  characterisationIsEmpty,
  characterisationReport,
  characterisationText,
  emptyCharacterisation,
  expectedFor,
  interpret,
  isCharacterisation,
  packFor,
  sumatriptanPacks,
  type CharacterisationValue,
} from '../src/calc/characterisation';

describe('what the app claims to know', () => {
  it('never states an expected value without saying where it came from', () => {
    for (const pack of sumatriptanPacks()) {
      for (const e of pack.expected) {
        const hasRange = e.low != null && e.high != null;
        if (hasRange) {
          expect(e.sources.length, `${pack.technique}/${e.id} has a range but no source`).toBeGreaterThan(0);
        } else {
          // No range means nothing is claimed - and then it must say what to get.
          expect(e.agreement, `${pack.technique}/${e.id}`).toBe('missing');
          expect(e.note, `${pack.technique}/${e.id} must say what to bring`).toBeTruthy();
        }
      }
    }
  });

  it('never states an expected value without the conditions it holds under', () => {
    for (const pack of sumatriptanPacks()) {
      for (const e of pack.expected) {
        expect(e.conditions.trim().length, `${pack.technique}/${e.id}`).toBeGreaterThan(3);
      }
    }
  });

  it('marks a value as disputed when the sources disagree, instead of averaging them away', () => {
    const dsc = packFor('dsc')!.expected.find((e) => e.id === 'dsc-melt')!;
    expect(dsc.agreement).toBe('disputed');
    expect(dsc.sources.length).toBeGreaterThanOrEqual(3);
    // The range spans all three reported values rather than picking one.
    expect(dsc.low!).toBeLessThanOrEqual(165.55);
    expect(dsc.high!).toBeGreaterThanOrEqual(171.97);
    expect(dsc.note).toMatch(/heating rate/);
  });

  it('marks a value as consistent only when several sources agree', () => {
    const ir = packFor('ftir')!.expected.find((e) => e.id === 'ir-so')!;
    expect(ir.agreement).toBe('consistent');
    expect(ir.sources.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps the disputed infrared assignment labelled as disputed rather than picking a side', () => {
    const d = packFor('ftir')!.expected.find((e) => e.id === 'ir-sulfone-disputed')!;
    expect(d.agreement).toBe('disputed');
    expect(d.conditions).toMatch(/DISPUTED/);
    expect(d.note).toMatch(/do not present either assignment as settled/i);
  });

  it('gives the ultraviolet maximum once per solvent, never as one number', () => {
    const uv = packFor('uv')!.expected.filter((e) => e.what === 'Absorption maximum');
    expect(uv.length).toBeGreaterThanOrEqual(3);
    const solvents = uv.map((e) => e.conditions);
    expect(solvents.some((s) => /water/.test(s))).toBe(true);
    expect(solvents.some((s) => /hydrochloric/.test(s))).toBe(true);
    expect(solvents.some((s) => /acetonitrile/.test(s))).toBe(true);
    // And the water value really is far from the acid one, which is the point.
    const water = uv.find((e) => /water/.test(e.conditions))!;
    const acid = uv.find((e) => /hydrochloric/.test(e.conditions))!;
    expect(Math.abs(water.low! - acid.low!)).toBeGreaterThan(50);
  });

  it('admits where it has nothing, and says what to fetch', () => {
    const missing = sumatriptanPacks().flatMap((p) => p.expected.filter((e) => e.agreement === 'missing'));
    expect(missing.length).toBeGreaterThan(0);
    for (const e of missing) {
      expect(e.low).toBeNull();
      expect(e.note!.length).toBeGreaterThan(40);
    }
    // Retention time in particular is a property of the system, not the molecule.
    const rt = packFor('hplc')!.expected.find((e) => e.id === 'hplc-rt')!;
    expect(rt.note).toMatch(/property of your chromatographic system/);
  });

  it('tells the student to run their own standard, in every pack', () => {
    for (const pack of sumatriptanPacks()) {
      const all = [...pack.caveats, ...pack.bring].join(' ').toLowerCase();
      expect(all, pack.technique).toMatch(/reference standard|own standard|your own/);
    }
  });

  it('lists the techniques the project actually uses', () => {
    const ids = TECHNIQUES.map((t) => t.id);
    for (const want of ['uv', 'hplc', 'ftir', 'dsc', 'xrd', 'laser']) expect(ids).toContain(want);
  });
});

describe('reading a measurement against what is published', () => {
  const uvWater = packFor('uv')!.expected.find((e) => e.id === 'uv-water')!;

  it('calls a measurement in range consistent, and names the conditions', () => {
    const r = interpret(uvWater, { expectedId: 'uv-water', value: 282 });
    expect(r.fit).toBe('consistent');
    expect(r.line).toMatch(/consistent with the published/);
    expect(r.line).toMatch(/in water/);
  });

  it('allows the tolerance, because an instrument is not exact', () => {
    expect(interpret(uvWater, { expectedId: 'uv-water', value: 279.5 }).fit).toBe('consistent');
    expect(interpret(uvWater, { expectedId: 'uv-water', value: 270 }).fit).toBe('outside');
  });

  it('never says pass or fail about an identity measurement', () => {
    const out = interpret(uvWater, { expectedId: 'uv-water', value: 230 });
    expect(out.fit).toBe('outside');
    expect(out.line).not.toMatch(/\bfail/i);
    expect(out.line).not.toMatch(/\bpass/i);
    expect(out.line).toMatch(/check that you measured under those same conditions/);
  });

  it('says plainly when there is nothing to compare against', () => {
    const rt = packFor('hplc')!.expected.find((e) => e.id === 'hplc-rt')!;
    const r = interpret(rt, { expectedId: 'hplc-rt', value: 6.2 });
    expect(r.fit).toBe('nothing-to-judge-against');
    expect(r.line).toMatch(/nothing published here to compare it with/);
  });

  it('notices when the conditions typed do not match the ones the range belongs to', () => {
    const r = interpret(uvWater, { expectedId: 'uv-water', value: 282, conditions: 'in 0.1 M hydrochloric acid' });
    expect(r.conditionsMismatch).toBe(true);
    const ok = interpret(uvWater, { expectedId: 'uv-water', value: 282, conditions: 'distilled water' });
    expect(ok.conditionsMismatch).toBe(false);
  });

  it('does not accuse anyone when the conditions were left blank', () => {
    expect(interpret(uvWater, { expectedId: 'uv-water', value: 282 }).conditionsMismatch).toBe(false);
  });

  it('reports nothing measured as nothing measured', () => {
    expect(interpret(uvWater, undefined).fit).toBe('not-measured');
  });
});

describe('the whole characterisation report', () => {
  const filled = (): CharacterisationValue => ({
    ...emptyCharacterisation('uv'),
    subject: 'Sumatriptan succinate, lot A',
    readings: { 'uv-water': { expectedId: 'uv-water', value: 282, conditions: 'water' } },
  });

  it('starts empty and knows it', () => {
    const v = emptyCharacterisation('dsc');
    expect(isCharacterisation(v)).toBe(true);
    expect(characterisationIsEmpty(v)).toBe(true);
    expect(characterisationIsEmpty(filled())).toBe(false);
  });

  it('says everything agrees when it does', () => {
    expect(characterisationReport(filled()).summary).toMatch(/consistent with what is published/);
  });

  it('counts what fell outside, and stops short of a conclusion', () => {
    const v = filled();
    v.readings['uv-water'] = { expectedId: 'uv-water', value: 240 };
    const r = characterisationReport(v);
    expect(r.summary).toMatch(/fall outside the published range/);
    expect(r.summary).toMatch(/not yet a conclusion about the material/);
  });

  it('leads with the missing reference standard, because it outranks everything else', () => {
    expect(characterisationReport(filled()).caveats[0]).toMatch(/own reference standard/);
  });

  it('drops that warning once the standard is recorded', () => {
    const v = filled();
    v.ownStandard = { value: 282, what: 'λmax of the USP standard', at: '2026-12-22' };
    expect(characterisationReport(v).caveats[0]).not.toMatch(/have not recorded/);
  });

  it('warns first about a conditions mismatch, because it invalidates the comparison', () => {
    const v = filled();
    v.readings['uv-water'] = { expectedId: 'uv-water', value: 282, conditions: 'acetonitrile' };
    expect(characterisationReport(v).caveats[0]).toMatch(/do not look like the ones the published range belongs to/);
  });

  it('carries the student\u2019s own added expectations alongside the app\u2019s', () => {
    const v = filled();
    v.extra = [
      {
        id: 'mine',
        what: 'λmax in simulated nasal fluid',
        low: 280,
        high: 284,
        unit: 'nm',
        conditions: 'in simulated nasal fluid',
        sources: ['Measured on our own standard, 22 December'],
        agreement: 'single',
      },
    ];
    expect(expectedFor(v).some((e) => e.id === 'mine')).toBe(true);
    v.readings['mine'] = { expectedId: 'mine', value: 281 };
    expect(characterisationReport(v).interpretations.find((i) => i.expected.id === 'mine')!.fit).toBe('consistent');
  });

  it('writes a results paragraph with the sources under each line', () => {
    const text = characterisationText(filled());
    expect(text).toContain('Ultraviolet spectrophotometry');
    expect(text).toContain('Sumatriptan succinate, lot A');
    expect(text).toContain('Source:');
    expect(text).toContain('Important:');
    expect(text).toContain('Still to bring:');
  });

  it('says in the written report that the sources disagreed, where they did', () => {
    const v = emptyCharacterisation('dsc');
    v.readings['dsc-melt'] = { expectedId: 'dsc-melt', value: 169 };
    expect(characterisationText(v)).toMatch(/sources disagree about this value/);
  });
});
