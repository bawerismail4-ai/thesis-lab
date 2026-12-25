import { describe, expect, it } from 'vitest';
import { FACTS, HOLD, MEDIA, SSF, WORKING } from '../src/templates/suma-concentration';
import { SUMA_SOURCES, sumaSource } from '../src/templates/suma-sources';
import { SUMA_SECTION } from '../src/templates/suma-section';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';
import { HOLD_HOURS } from '../src/calc/preform';

describe('the sources behind the chapter', () => {
  it('cites something real for every claim, with a note saying what it says', () => {
    for (const s of SUMA_SOURCES) {
      expect(s.short.trim().length, `${s.id} short`).toBeGreaterThan(5);
      expect(s.full.trim().length, `${s.id} full`).toBeGreaterThan(30);
      expect(s.note, `${s.id} has no note saying what it actually says`).toBeTruthy();
      expect(s.note!.trim().length, `${s.id} note`).toBeGreaterThan(40);
    }
    expect(new Set(SUMA_SOURCES.map((s) => s.id)).size).toBe(SUMA_SOURCES.length);
  });

  it('resolves every source every step and test points at', () => {
    const all = [...SSF, ...WORKING].flatMap((s) => s.sources)
      .concat(HOLD.flatMap((t) => t.sources))
      .concat(FACTS.flatMap((f) => f.sources))
      .concat(MEDIA.flatMap((m) => m.sources));
    for (const id of all) {
      expect(sumaSource(id), `${id} is cited but not defined`).toBeTruthy();
    }
  });

  it('marks as reasoned the thresholds no source states', () => {
    const r = sumaSource('reasoned-suma')!;
    expect(r.kind).toBe('reasoned');
    expect(r.full).toMatch(/not a value read out of any one of them/i);
  });

  it('keeps the label figures labelled, not dressed up as literature', () => {
    for (const id of ['fda-succinate-label', 'fda-nasal-label', 'fda-equivalence', 'pms-monograph']) {
      expect(sumaSource(id)!.kind, id).toBe('label');
    }
    expect(sumaSource('usp-gn-530')!.kind).toBe('guideline');
  });
});

describe('what the labels actually say', () => {
  it('states the salt-to-base factor from the label, not from a calculation', () => {
    const mw = FACTS.find((f) => f.id === 'mw')!;
    expect(mw.meaning).toMatch(/8\.4 mg of sumatriptan succinate equivalent to 6 mg of sumatriptan/);
    expect(mw.meaning).toMatch(/28\.0 mg/);
    expect(mw.meaning).toMatch(/14\.3 mg/);
    expect(mw.grade).toBe('label');
  });

  it('says plainly that the published solubility figures disagree', () => {
    const s = FACTS.find((f) => f.id === 'salt-solubility')!;
    expect(s.meaning).toMatch(/cannot both be right/i);
    expect(s.meaning).toMatch(/expectation to check, not a specification to meet/i);
  });

  it('carries the cold figure, which is the one that decides the concentration', () => {
    const c = FACTS.find((f) => f.id === 'cold')!;
    expect(c.value).toMatch(/101/);
    expect(c.value).toMatch(/54/);
    expect(c.meaning).toMatch(/block its own actuator/i);
  });

  it('records that the FDA nasal labels contradict each other about the base', () => {
    const b = FACTS.find((f) => f.id === 'base')!;
    expect(b.meaning).toMatch(/cannot both be right/i);
    expect(b.meaning).toMatch(/four hundred times less/i);
    const src = sumaSource('fda-nasal-base-solubility')!;
    expect(src.note).toMatch(/Two of the three nasal labels/i);
  });

  it('names the benchmark and why the marketed product uses a different salt', () => {
    const bm = FACTS.find((f) => f.id === 'benchmark')!;
    expect(bm.value).toMatch(/20 mg base in 100 µL/);
    expect(bm.value).toMatch(/742 mOsmol/);
    expect(bm.meaning).toMatch(/280 mg\/mL/);
    expect(bm.meaning).toMatch(/sulfuric acid/i);
  });

  it('gives the nose precedent for not chasing isotonicity', () => {
    const o = FACTS.find((f) => f.id === 'osmolality')!;
    expect(o.value).toMatch(/291/);
    expect(o.value).toMatch(/742/);
    expect(o.meaning).toMatch(/no pass mark|choice, not a requirement/i);
  });

  it('warns that the drug brings its own acidity', () => {
    const a = FACTS.find((f) => f.id === 'own-acid')!;
    expect(a.value).toMatch(/4\.5 to 5\.3/);
    expect(a.meaning).toMatch(/overwhelm a weak buffer/i);
  });
});

describe('the media', () => {
  it('includes water as the check on the method, and the vehicle as the real answer', () => {
    const ids = MEDIA.map((m) => m.id);
    expect(ids).toContain('water');
    expect(ids).toContain('snf');
    expect(ids).toContain('vehicle');
    const w = MEDIA.find((m) => m.id === 'water')!;
    expect(w.why).toMatch(/something is wrong with your method/i);
    const v = MEDIA.find((m) => m.id === 'vehicle')!;
    expect(v.why).toMatch(/the one people skip/i);
    expect(v.why).toMatch(/does not transfer to solubility in a gel/i);
  });

  it('shares its simulated nasal fluid recipe with the gellan chapter', () => {
    const snf = MEDIA.find((m) => m.id === 'snf')!;
    for (const n of ['8.77 mg/mL', '2.98 mg/mL', '0.59 mg/mL']) {
      expect(snf.recipe).toContain(n);
    }
  });

  it('tests at the marketed product’s own pH as well as the precedent’s', () => {
    expect(MEDIA.some((m) => m.recipe.includes('5.5'))).toBe(true);
    expect(MEDIA.some((m) => m.name.includes('6.4'))).toBe(true);
  });
});

describe('the shake-flask procedure', () => {
  it('is written out, with a source and a reason for every step', () => {
    expect(SSF.length).toBeGreaterThanOrEqual(8);
    for (const s of [...SSF, ...WORKING]) {
      expect(s.sources.length, `${s.id} has no source`).toBeGreaterThan(0);
      expect(s.body.trim().length, `${s.id} body`).toBeGreaterThan(80);
      expect(s.why.trim().length, `${s.id} why`).toBeGreaterThan(50);
    }
  });

  it('starts by deciding the basis, before the balance', () => {
    expect(SSF[0].id).toBe('ssf-plan');
    expect(SSF[0].title).toMatch(/before you touch the balance/i);
    expect(SSF[0].pitfall).toMatch(/clinical literature quote the dose as BASE/);
  });

  it('insists on solid left over, which is what makes it a solubility', () => {
    const e = SSF.find((s) => s.id === 'ssf-excess')!;
    expect(e.why).toMatch(/lower bound dressed up as a result/i);
    expect(e.pitfall).toMatch(/excess is grams, not milligrams/i);
  });

  it('demands equilibrium be shown rather than assumed', () => {
    const eq = SSF.find((s) => s.id === 'ssf-equilibrium')!;
    expect(eq.body).toMatch(/1, 6, 24 and 48 hours/);
    expect(eq.why).toMatch(/demonstrate equilibrium rather than assume/i);
    expect(eq.pitfall).toMatch(/rises then falls/i);
  });

  it('names both ways phase separation goes wrong, in both directions', () => {
    const sep = SSF.find((s) => s.id === 'ssf-separate')!;
    expect(sep.why).toMatch(/overstate solubility/i);
    expect(sep.why).toMatch(/adsorb drug and understate/i);
    expect(sep.pitfall).toMatch(/solubility of the syringe/i);
  });

  it('puts a number on filter loss instead of leaving it in every result', () => {
    const fl = SSF.find((s) => s.id === 'ssf-filterloss')!;
    expect(fl.why).toMatch(/five to fifteen per cent/i);
    expect(fl.why).toMatch(/every filtered sample/i);
  });
});

describe('choosing the working concentration', () => {
  it('works from the volume anatomy allows, not from preference', () => {
    const n = WORKING.find((s) => s.id === 'work-need')!;
    expect(n.body).toMatch(/100 to 140 microlitres/);
    expect(n.pitfall).toMatch(/cannot fix a solubility shortfall by spraying more/i);
  });

  it('asks for headroom and picks the concentration at the cold end', () => {
    const m = WORKING.find((s) => s.id === 'work-margin')!;
    expect(m.why).toMatch(/95 % of saturation is not a formulation/i);
    expect(m.why).toMatch(/supersaturated/i);
  });

  it('measures the pH before buffering, not after', () => {
    const p = WORKING.find((s) => s.id === 'work-ph')!;
    expect(p.title).toMatch(/before you buffer/i);
    expect(p.why).toMatch(/strongest acid-base system in the bottle/i);
  });
});

describe('the 24 and 72 hour hold', () => {
  it('looks at clarity, pH, assay, colour, osmolality and the cold', () => {
    const ids = HOLD.map((t) => t.id);
    for (const want of ['hold-clarity', 'hold-ph', 'hold-assay', 'hold-colour', 'hold-osmolality', 'hold-cold']) {
      expect(ids).toContain(want);
    }
    for (const t of HOLD) {
      expect(t.criteria.trim().length, `${t.id} criteria`).toBeGreaterThan(50);
      expect(t.sources.length, `${t.id} sources`).toBeGreaterThan(0);
    }
  });

  it('samples at the hours the compatibility literature uses', () => {
    expect(HOLD_HOURS).toEqual([0, 24, 72]);
    expect(HOLD.find((t) => t.id === 'hold-clarity')!.how).toMatch(/0, 24 and 72 hours/);
  });

  it('gives precipitate no tolerance at all', () => {
    const c = HOLD.find((t) => t.id === 'hold-clarity')!;
    expect(c.criteria).toMatch(/no tolerance to argue about/i);
  });

  it('states the pH limit in units, because 10 % of pH 5.5 is half a unit', () => {
    const p = HOLD.find((t) => t.id === 'hold-ph')!;
    expect(p.criteria).toMatch(/0\.5 units/);
    expect(p.criteria).toMatch(/pH is a logarithm/i);
    expect(p.grade).toBe('reasoned');
  });

  it('compares assay against time zero, not against the intended concentration', () => {
    const a = HOLD.find((t) => t.id === 'hold-assay')!;
    expect(a.how).toMatch(/percentage of the time-zero value/i);
    expect(a.caution).toMatch(/folds your weighing error/i);
  });

  it('keeps the cold challenge, which catches a warm-bench concentration', () => {
    const c = HOLD.find((t) => t.id === 'hold-cold')!;
    expect(c.criteria).toMatch(/do not redissolve on warming fail outright/i);
    expect(c.caution).toMatch(/101 to 54 mg\/mL/);
  });
});

describe('the section that records it', () => {
  it('is one record per medium, under Preformulation, after the gellan ladder', () => {
    expect(SUMA_SECTION.id).toBe('pre-drug');
    expect(SUMA_SECTION.name).toBe('Sumatriptan concentration');
    expect(SUMA_SECTION.group).toBe('Preformulation');
    expect(SUMA_SECTION.titleField).toBe('medium');
    // After the gellan work, which is three sections now: the solutions
    // themselves, what nasal fluid does to them, and whether they spray.
    const ids = PREFORM_SECTIONS.map((s) => s.id);
    expect(ids.indexOf('pre-drug')).toBeGreaterThan(ids.indexOf('pre-gellan'));
    expect(ids.indexOf('pre-drug')).toBe(ids.indexOf('pre-spray-perf') + 1);
  });

  it('holds the whole three-day hold as one grid, not a form per time point', () => {
    const hold = SUMA_SECTION.fields.find((f) => f.id === 'hold')!;
    expect(hold.type).toBe('screening');
    expect(hold.help).toMatch(/in ONE table/);
    expect(hold.help).toMatch(/0, 24 and 72 hours/);
    expect(hold.help).toMatch(/clear when you make it has shown nothing/i);
  });

  it('forces the basis to be recorded, since the whole project depends on it', () => {
    const b = SUMA_SECTION.fields.find((f) => f.id === 'basis')!;
    expect(b.type).toBe('select');
    expect(b.options).toHaveLength(2);
    expect(b.help).toMatch(/1\.400/);
    expect(b.dashboard).toBe(true);
  });

  it('keeps the proof of saturation and the filter loss that pre-solubility held', () => {
    const ids = SUMA_SECTION.fields.map((f) => f.id);
    for (const want of ['solidLeft', 'filterLoss', 'solubility', 'needed', 'equilibrium']) {
      expect(ids, `${want} must survive the move`).toContain(want);
    }
    expect(SUMA_SECTION.fields.find((f) => f.id === 'solidLeft')!.help).toMatch(/only proof the solution was saturated/i);
  });

  it('does not carry a second copy of the UV calibration', () => {
    const ids = SUMA_SECTION.fields.map((f) => f.id);
    // These lived on the old combined section and belong to the UV section now.
    for (const gone of ['lambda', 'linearity', 'r2', 'blankAbs']) {
      expect(ids, `${gone} belongs to the UV section`).not.toContain(gone);
    }
  });

  it('keeps the dashboard short enough to read', () => {
    const dash = SUMA_SECTION.fields.filter((f) => f.dashboard);
    expect(dash.length).toBeLessThanOrEqual(5);
    expect(dash.map((f) => f.id)).toContain('solubility');
    expect(dash.map((f) => f.id)).toContain('verdict');
  });

  it('lets the record be photographed, annotated and sourced', () => {
    const types = SUMA_SECTION.fields.map((f) => f.type);
    expect(types).toContain('photos');
    expect(types).toContain('longtext');
    const ref = SUMA_SECTION.fields.find((f) => f.id === 'reference')!;
    expect(ref.linkTo).toBe('library');
  });

  it('has no duplicate field ids', () => {
    const ids = SUMA_SECTION.fields.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
