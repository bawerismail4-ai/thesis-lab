import { describe, expect, it } from 'vitest';
import { WORKED_EXAMPLES, workedExample, workedExamplesFor, workedExampleText } from '../src/calc/workedExamples';
import { shotWeight } from '../src/calc/nasal';

describe('worked examples', () => {
  it('covers every calculator the thesis needs', () => {
    const ids = WORKED_EXAMPLES.map((e) => e.id);
    for (const want of [
      'osmolarity',
      'tonicity-evalue',
      'evalue-from-liso',
      'buffer',
      'dilution',
      'percent-to-mg',
      'spray-dose',
      'shot-weight',
      'flux-papp',
    ]) {
      expect(ids).toContain(want);
    }
  });

  it('has no repeated ids', () => {
    const ids = WORKED_EXAMPLES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const e of WORKED_EXAMPLES) {
    describe(e.id, () => {
      it('agrees with the calculator in the app', () => {
        const checks = e.run();
        expect(checks.length).toBeGreaterThan(0);
        for (const c of checks) {
          expect(Number.isFinite(c.got), `${c.label} is not a number`).toBe(true);
          expect(Math.abs(c.got - c.expected), `${c.label}: app says ${c.got}, the example says ${c.expected}`).toBeLessThanOrEqual(c.tolerance);
        }
      });

      it('shows its inputs, its working, an answer, a unit check and a source', () => {
        expect(e.title.length).toBeGreaterThan(10);
        expect(e.purpose.length).toBeGreaterThan(20);
        expect(e.inputs.length).toBeGreaterThan(0);
        expect(e.steps.length).toBeGreaterThan(1);
        expect(e.answer.length).toBeGreaterThan(10);
        expect(e.source.length).toBeGreaterThan(20);
      });

      it('ends its unit check with a tick, so the units really were followed through', () => {
        expect(e.unitCheck).toContain('\u2714');
      });

      it('prints as plain text with every part in it', () => {
        const t = workedExampleText(e);
        expect(t).toContain(e.title);
        expect(t).toContain('What goes in:');
        expect(t).toContain('Working:');
        expect(t).toContain(`Answer: ${e.answer}`);
        expect(t).toContain('Unit check:');
        expect(t).toContain('Source:');
        for (const s of e.steps) expect(t).toContain(s);
      });
    });
  }

  it('finds an example by id and by calculator', () => {
    expect(workedExample('dilution')?.calculator).toBe('Dilution');
    expect(workedExample('nothing-like-this')).toBeUndefined();
    const tonicity = workedExamplesFor('Tonicity');
    expect(tonicity.map((e) => e.id)).toEqual(['tonicity-evalue', 'evalue-from-liso']);
  });

  it('never claims a calculated figure is a measured one', () => {
    const osm = workedExample('osmolarity')!;
    expect(osm.caution).toMatch(/not osmolality measured/i);
  });
});

describe('shot weight', () => {
  const six = [101.2, 99.4, 100.1, 98.7, 102.3, 99.8];

  it('works out the mean, the sample SD and the RSD by hand', () => {
    const r = shotWeight({ weightsMg: six })!;
    expect(r.n).toBe(6);
    expect(r.mean).toBeCloseTo(100.25, 10);
    // sqrt(8.455 / 5)
    expect(r.sd).toBeCloseTo(Math.sqrt(1.691), 10);
    expect(r.rsd).toBeCloseTo((Math.sqrt(1.691) / 100.25) * 100, 10);
    expect(r.min).toBe(98.7);
    expect(r.max).toBe(102.3);
  });

  it('turns mass into volume and into drug delivered', () => {
    const r = shotWeight({ weightsMg: six, densityMgPerUl: 1, concentrationMgPerMl: 200 })!;
    expect(r.volumeUl).toBeCloseTo(100.25, 10);
    expect(r.drugPerActuationMg).toBeCloseTo(20.05, 10);
  });

  it('leaves volume and dose empty when no density is given', () => {
    const r = shotWeight({ weightsMg: six })!;
    expect(r.volumeUl).toBeNull();
    expect(r.drugPerActuationMg).toBeNull();
  });

  it('passes a set that is inside the band', () => {
    const r = shotWeight({ weightsMg: six })!;
    expect(r.uniform).toBe(true);
    expect(r.note).toContain('uniform');
  });

  it('fails a set with one shot outside the band and says what to do', () => {
    const r = shotWeight({ weightsMg: [100, 100, 100, 70, 100, 100] })!;
    expect(r.uniform).toBe(false);
    expect(r.note).toContain('1 shot outside');
    expect(r.note).toMatch(/Re-prime the pump/);
  });

  it('fails a set whose RSD is too wide even with every shot inside the band', () => {
    const r = shotWeight({ weightsMg: [100, 110, 90, 108, 92, 100], rsdLimit: 6 })!;
    expect(r.percentOfMean.every((p) => Math.abs(p - 100) <= 15)).toBe(true);
    expect(r.rsd).toBeGreaterThan(6);
    expect(r.uniform).toBe(false);
    expect(r.note).toContain('RSD is above 6 %');
  });

  it('honours limits set by the laboratory', () => {
    const r = shotWeight({ weightsMg: [100, 100, 100, 70, 100, 100], bandPercent: 35 })!;
    expect(r.uniform).toBe(false); // the band passes now, but the RSD does not
    expect(r.bandPercent).toBe(35);
  });

  it('reports each shot as a percentage of the mean', () => {
    const r = shotWeight({ weightsMg: [90, 110] })!;
    expect(r.percentOfMean[0]).toBeCloseTo(90, 10);
    expect(r.percentOfMean[1]).toBeCloseTo(110, 10);
  });

  it('refuses fewer than two weighings, and ignores nonsense ones', () => {
    expect(shotWeight({ weightsMg: [100] })).toBeNull();
    expect(shotWeight({ weightsMg: [] })).toBeNull();
    expect(shotWeight({ weightsMg: [100, 0, -5, Number.NaN] })).toBeNull();
    const r = shotWeight({ weightsMg: [100, 102, -5] })!;
    expect(r.n).toBe(2);
  });
});
