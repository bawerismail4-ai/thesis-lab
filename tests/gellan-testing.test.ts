import { describe, expect, it } from 'vitest';
import { GELLAN_SOURCES, gellanSource } from '../src/templates/gellan-sources';
import { ALL_TESTS, LADDER, OBSERVE, PREP, RUNGS, SNF_PROCEDURE, SPRAY } from '../src/templates/gellan-testing';
import { SNF_STRENGTHS, SNF_TIMES } from '../src/calc/preform';
import { GELLAN_SECTION, SNF_SECTION } from '../src/templates/gellan-section';
import {
  DEFAULT_PREFORM_IDS,
  PREFORM_GROUP,
  PREFORM_VIEWS,
  inPreform,
  isPreformRoute,
  preformTabs,
} from '../src/core/preform-hub';
import { inQbd } from '../src/core/qbd-hub';
import { inUv } from '../src/core/uv-hub';
import { inLibrary } from '../src/core/library';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

function sec(id: string, group?: string, name = id): SectionSchema {
  return { id, name, icon: '', description: '', titleField: 't', dateField: 'd', order: 1, fields: [], group };
}
function vaultWith(...sections: SectionSchema[]): Vault {
  return { schemas: () => sections } as unknown as Vault;
}

describe('the gellan ladder', () => {
  it('runs 0.1 to 1.0 in ten rungs, with nothing missing or repeated', () => {
    expect(LADDER).toEqual({ from: 0.1, to: 1.0, step: 0.1, unit: '% w/v' });
    expect(RUNGS).toHaveLength(10);
    const pcs = RUNGS.map((r) => r.pc);
    expect(new Set(pcs).size).toBe(10);
    for (let i = 0; i < 10; i++) expect(pcs[i]).toBeCloseTo(0.1 * (i + 1), 10);
  });

  it('cites nothing that is not in the source list', () => {
    const ids = new Set(GELLAN_SOURCES.map((s) => s.id));
    const bad: string[] = [];
    for (const r of RUNGS) for (const id of r.sources) if (!ids.has(id)) bad.push(`rung ${r.pc} -> ${id}`);
    for (const p of PREP) for (const id of p.sources) if (!ids.has(id)) bad.push(`${p.id} -> ${id}`);
    for (const t of ALL_TESTS) for (const id of t.sources) if (!ids.has(id)) bad.push(`${t.id} -> ${id}`);
    expect(bad).toEqual([]);
  });

  it('leaves no rung, step or test without a source', () => {
    expect(RUNGS.filter((r) => !r.sources.length)).toEqual([]);
    expect(PREP.filter((p) => !p.sources.length).map((p) => p.id)).toEqual([]);
    expect(ALL_TESTS.filter((t) => !t.sources.length).map((t) => t.id)).toEqual([]);
  });

  it('gives every source a DOI or an address, or excuses it', () => {
    for (const s of GELLAN_SOURCES) {
      const checkable = !!s.doi || !!s.url;
      const excused = s.kind === 'reasoned' || /Pharmacop/i.test(s.full) || /United States Pharmacopeia/i.test(s.full);
      expect(checkable || excused, `${s.short} cannot be opened or excused`).toBe(true);
    }
  });

  it('says what each source actually contains, not just where to find it', () => {
    // A bare citation asks the reader to take on trust that it supports the
    // claim. This is also how a wrong citation gets caught.
    for (const s of GELLAN_SOURCES) {
      expect(s.note?.trim().length ?? 0, `${s.short} has no note`).toBeGreaterThan(30);
    }
  });

  it('brackets the published window at both ends rather than only covering it', () => {
    // The published nasal formulations sit between 0.2 and 0.5 % w/v:
    // Galgatte used 0.2 to 0.4, the salbutamol work 0.2 to 0.5, the
    // gastrodin work 0.5. A ladder that covers only that window cannot show
    // where the behaviour changes, so it must reach past both ends.
    const WINDOW = { low: 0.2, high: 0.5 };
    const pcs = RUNGS.map((r) => r.pc);
    expect(Math.min(...pcs), 'reaches below the published window').toBeLessThan(WINDOW.low);
    expect(Math.max(...pcs), 'reaches above it').toBeGreaterThan(WINDOW.high);
    // And every rung inside the window is backed by one of those papers,
    // rather than resting on reasoning where real data exists.
    for (const r of RUNGS.filter((x) => x.pc >= WINDOW.low && x.pc <= WINDOW.high)) {
      expect(r.sources.filter((s) => s !== 'reasoned-gellan').length, `rung ${r.pc}`).toBeGreaterThan(0);
    }
  });

  it('marks the rungs beyond the literature as reasoned, not cited', () => {
    // 0.6 and above is past anything found published for a nasal in situ
    // gel, and must not borrow a citation to look sourced.
    for (const r of RUNGS.filter((x) => x.pc >= 0.6 && x.pc < 0.9)) {
      expect(r.sources, `rung ${r.pc}`).toContain('reasoned-gellan');
    }
  });
});

describe('making each rung', () => {
  it('agrees with three papers on the temperature and admits they differ on the time', () => {
    const water = PREP.find((p) => p.id === 'water')!;
    expect(water.why).toMatch(/90 .C/);
    expect(water.sources).toEqual(
      expect.arrayContaining(['galgatte-2014', 'gastrodin-gellan', 'salbutamol-gellan']),
    );
    const hold = PREP.find((p) => p.id === 'hold')!;
    expect(hold.why).toMatch(/agrees on the temperature and not on the time/i);
    expect(hold.body).toMatch(/record what you actually used/i);
  });

  it('insists on making up to volume cold, which is what fixes the concentration', () => {
    const plan = PREP.find((p) => p.id === 'plan')!;
    expect(plan.why).toMatch(/not per 100 g and not per 100 mL of water/i);
    expect(plan.pitfall).toMatch(/volumetric flask/i);
    const makeup = PREP.find((p) => p.id === 'makeup')!;
    expect(makeup.body).toMatch(/make up to the mark/i);
  });

  it('tells you to discard a rung with fisheyes rather than rescue it', () => {
    const d = PREP.find((p) => p.id === 'disperse')!;
    expect(d.pitfall).toMatch(/discard and remake/i);
    expect(d.pitfall).toMatch(/no longer know the concentration/i);
  });

  it('treats a rung that sets solid in the beaker as a result, not a failure', () => {
    const cool = PREP.find((p) => p.id === 'cool')!;
    expect(cool.pitfall).toMatch(/real and reportable result/i);
    expect(cool.pitfall).toMatch(/do not reheat it/i);
  });

  it('holds every rung to the same resting time, so the ladder measures concentration', () => {
    const rest = PREP.find((p) => p.id === 'rest')!;
    expect(rest.why).toMatch(/measuring time as well as concentration/i);
    expect(rest.pitfall).toMatch(/same water for all ten/i);
  });
});

describe('the gelation test in simulated nasal fluid', () => {
  it('varies fluid strength and time, because one without the other answers nothing', () => {
    expect(SNF_STRENGTHS).toEqual([25, 50, 75, 100]);
    // Times run out to an hour and no further.
    expect(SNF_TIMES.map((t) => t.label)).toEqual(['30 s', '1 min', '2 min', '5 min', '15 min', '30 min', '60 min']);
    expect(new Set(SNF_TIMES.map((t) => t.id)).size).toBe(SNF_TIMES.length);
  });

  it('is written out as a procedure, not left as a field to fill in', () => {
    expect(SNF_PROCEDURE.length).toBeGreaterThanOrEqual(8);
    for (const s of SNF_PROCEDURE) {
      expect(s.sources.length, `${s.id} has no source`).toBeGreaterThan(0);
      expect(s.body.trim().length, `${s.id} body`).toBeGreaterThan(80);
      expect(s.why.trim().length, `${s.id} why`).toBeGreaterThan(40);
    }
  });

  it('gives the nasal fluid recipe, and makes you date the batch', () => {
    const make = SNF_PROCEDURE.find((s) => s.id === 'snf-make')!;
    expect(make.body).toMatch(/8.77 mg\/mL/);
    expect(make.body).toMatch(/2.98 mg\/mL/);
    expect(make.body).toMatch(/0.59 mg\/mL/);
    expect(make.body).toMatch(/date made/i);
    expect(make.pitfall).toMatch(/calcium chloride last/i);
  });

  it('runs at 34 °C, as the sumatriptan precedent did', () => {
    const warm = SNF_PROCEDURE.find((s) => s.id === 'snf-warm')!;
    expect(warm.body).toMatch(/34 .C/);
    expect(warm.sources).toContain('galgatte-2014');
  });

  it('fixes the endpoint and the rule before the first tube', () => {
    const w = SNF_PROCEDURE.find((s) => s.id === 'snf-write')!;
    expect(w.body).toMatch(/30 seconds with the tube held at 90 degrees/i);
    expect(w.why).toMatch(/written after the numbers are in is a story/i);
    expect(w.pitfall).toMatch(/no published grading scale/i);
  });

  it('treats not gelling by an hour as an answer, not a tube to leave overnight', () => {
    const stop = SNF_PROCEDURE.find((s) => s.id === 'snf-stop')!;
    expect(stop.body).toMatch(/not left .*overnight|Do not leave it overnight/i);
    expect(stop.why).toMatch(/carried the dose away/i);
    expect(stop.pitfall).toMatch(/most misleading number/i);
  });

  it('warns about the two ways this test is quietly ruined', () => {
    // Stirring on, and tilting a set tube until it breaks.
    const mix = SNF_PROCEDURE.find((s) => s.id === 'snf-mix')!;
    expect(mix.pitfall).toMatch(/Continued stirring breaks the gel/i);
    const grade = SNF_PROCEDURE.find((s) => s.id === 'snf-grade')!;
    expect(grade.pitfall).toMatch(/each tilt is itself a small experiment/i);
  });

  it('says in the procedure that the whole thing is one grid per batch', () => {
    const grade = SNF_PROCEDURE.find((s) => s.id === 'snf-grade')!;
    expect(grade.body).toMatch(/one grid per batch/i);
    expect(grade.body).toMatch(/rather than thirty separate entries/i);
  });
});

describe('the evaluation battery', () => {
  it('covers everything the user named, and the literature tests too', () => {
    const ids = ALL_TESTS.map((t) => t.id);
    for (const t of ['appearance', 'ph', 'osmolality', 'sol-viscosity', 'gelation-capacity', 'gelation-time', 'gel-viscosity', 'gel-strength', 'mucoadhesion', 'drainage']) {
      expect(ids, `evaluation: ${t}`).toContain(t);
    }
    // The sprayability tests asked for by name, plus the ones the guidance adds.
    for (const t of ['priming', 'shot-weight', 'spray-pattern', 'plume', 'droplet', 'tail-off', 'number-actuations', 'weight-loss']) {
      expect(ids, `sprayability: ${t}`).toContain(t);
    }
  });

  it('quotes the FDA numbers exactly, where the guidance gives them', () => {
    const shot = SPRAY.find((t) => t.id === 'shot-weight')!;
    expect(shot.criteria).toMatch(/±15 percent of the target weight/);
    expect(shot.criteria).toMatch(/±10 percent of the target weight/);
    const pattern = SPRAY.find((t) => t.id === 'spray-pattern')!;
    expect(pattern.criteria).toMatch(/1\.00-1\.30/);
    const drop = SPRAY.find((t) => t.id === 'droplet')!;
    expect(drop.records).toMatch(/D10, D50, D90/);
    expect(drop.records).toMatch(/below 10 /);
  });

  it('says plainly that the guidance sets no prime count, so one must be measured', () => {
    // The commonest shortcut in a student nasal project is to copy a prime
    // count from a paper. The guidance requires the study instead.
    const p = SPRAY.find((t) => t.id === 'priming')!;
    expect(p.criteria).toMatch(/number of sprays recommended to prime or reprime/i);
    expect(p.criteria).toMatch(/sets no number/i);
    expect(p.caution).toMatch(/no standard prime count to copy/i);
  });

  it('covers low fill weight through the tail-off study, as the guidance does', () => {
    const t = SPRAY.find((x) => x.id === 'tail-off')!;
    expect(t.criteria).toMatch(/until no more sprays are possible/i);
    expect(t.criteria).toMatch(/target fill and any proposed overfill/i);
    // The student can weigh rather than assay, and the guidance allows it.
    expect(t.criteria).toMatch(/replaced by pump delivery testing for solution formulations/i);
  });

  it('refuses to name a spray-pattern distance the guidance does not name', () => {
    const p = SPRAY.find((t) => t.id === 'spray-pattern')!;
    expect(p.caution).toMatch(/does not name a collection distance/i);
    expect(p.caution).toMatch(/optimal discriminatory capability/i);
    // And warns that the dye itself changes what is being tested.
    expect(p.caution).toMatch(/adding dye changes the formulation/i);
  });

  it('tells you to declare an unmeasured droplet size rather than estimate one', () => {
    const d = SPRAY.find((t) => t.id === 'droplet')!;
    expect(d.caution).toMatch(/an invented number costs you everything/i);
    expect(d.caution).toMatch(/below 10 /);
  });

  it('keeps the two judged tests honest with a second observer and a written endpoint', () => {
    const cap = OBSERVE.find((t) => t.id === 'gelation-capacity')!;
    expect(cap.how).toMatch(/second person grade the same vials/i);
    expect(cap.caution).toMatch(/judgement, not a measurement/i);
    const time = OBSERVE.find((t) => t.id === 'gelation-time')!;
    expect(time.caution).toMatch(/define the endpoint or this test is worthless/i);
  });

  it('will not let a viscosity be reported without the conditions that produced it', () => {
    const sol = OBSERVE.find((t) => t.id === 'sol-viscosity')!;
    expect(sol.how).toMatch(/a viscosity without them is not a measurement/i);
    expect(sol.caution).toMatch(/shear-thinning/i);
  });

  it('quotes published figures as orientation and never as a specification', () => {
    const str = OBSERVE.find((t) => t.id === 'gel-strength')!;
    expect(str.criteria).toMatch(/not as a specification/i);
    expect(str.caution).toMatch(/do not copy an acceptance limit/i);
    const vis = OBSERVE.find((t) => t.id === 'gel-viscosity')!;
    expect(vis.criteria).toMatch(/the spread the literature shows, not a specification/i);
  });

  it('ties every test to a quality attribute, so none of it is busywork', () => {
    for (const t of ALL_TESTS) {
      expect(t.serves.length, `${t.id} serves nothing`).toBeGreaterThan(0);
      expect(t.answers.trim().length, `${t.id} answers`).toBeGreaterThan(20);
    }
  });
});

describe('what belongs to Preformulation', () => {
  it('takes in the subsections an older notebook has no heading for', () => {
    for (const id of DEFAULT_PREFORM_IDS) expect(inPreform(sec(id))).toBe(true);
    expect(DEFAULT_PREFORM_IDS).toContain('pre-gellan');
  });

  it('lets a heading overrule the default list', () => {
    expect(inPreform(sec('pre-gellan', 'Evaluation'))).toBe(false);
    expect(inPreform(sec('anything', PREFORM_GROUP))).toBe(true);
  });

  it('does not claim a section another hub already has', () => {
    const clash = [...DEFAULT_PREFORM_IDS, 'qbd', 'design', 'uv', 'library', 'materials']
      .map((id) => sec(id))
      .filter((s) => [inPreform(s), inQbd(s), inUv(s), inLibrary(s)].filter(Boolean).length > 1);
    expect(clash).toEqual([]);
  });

  it('shows the three written views in the strip, and the sections nowhere near it', () => {
    expect(PREFORM_VIEWS.map((t) => t.label)).toEqual(['The plan', 'Gellan method', 'Drug concentration']);
    for (const h of PREFORM_VIEWS.map((t) => t.href)) expect(h).toMatch(/^#\/preformulation\?tab=/);
    // Only one view may claim the path, or two tabs light up at once.
    expect(PREFORM_VIEWS.filter((t) => t.match(['preformulation'])).length).toBe(1);

    // Nineteen sections in the strip made it five lines of small text, with
    // "Gellan method" sitting directly above "Gellan testing" and reading as
    // a duplicate of it. The sections are on the plan now, each with a line
    // of its own and a count, which is a better place to choose one from.
    const tabs = preformTabs(vaultWith(sec('pre-gellan', undefined, 'Gellan testing'), sec('batches')));
    expect(tabs.map((t) => t.label)).toEqual(['The plan', 'Gellan method', 'Drug concentration']);
  });

  it('shows the strip on the workbench and its subsections, and nowhere else', () => {
    const v = vaultWith(sec('pre-gellan'), sec('batches'));
    expect(isPreformRoute(v, ['preformulation'])).toBe(true);
    expect(isPreformRoute(v, ['s', 'pre-gellan'])).toBe(true);
    expect(isPreformRoute(v, ['s', 'batches'])).toBe(false);
    expect(isPreformRoute(v, ['uv'])).toBe(false);
  });

  it('keeps the ladder as a screening table, which is what gives a design space', () => {
    // The grid the app reads to work out which concentrations survive the
    // rule. Without it the ladder is a pile of grades rather than a window.
    //
    // It lives in the nasal-fluid section rather than the gellan one now,
    // because the grid is about what happens on contact with nasal fluid,
    // and that test is run on the combination matrices and the design
    // batches as well as on the rungs.
    const grades = SNF_SECTION.fields.find((f) => f.id === 'grades')!;
    expect(grades.type).toBe('screening');
    expect(grades.help).toMatch(/which strengths and times survive/i);
    // And it is ONE table for the batch, not a set of fields repeated per
    // strength and per time point.
    expect(grades.help).toMatch(/in ONE table/);
    expect(grades.help).toMatch(/nothing is entered twice/i);
    for (const t of ['30 s', '60 min']) expect(grades.help).toContain(t);
    expect(SNF_SECTION.fields.find((f) => f.id === 'secondObserver')?.type).toBe('screening');
  });

  it('puts the gellan section under the heading, so it is not listed twice', () => {
    expect(GELLAN_SECTION.group).toBe(PREFORM_GROUP);
    expect(inPreform(GELLAN_SECTION)).toBe(true);
    // And its name differs from the hub's, or the strip would read twice.
    expect(GELLAN_SECTION.name).not.toBe(PREFORM_GROUP);
  });
});

describe('the source list', () => {
  it('finds a source by id and gives nothing for an unknown one', () => {
    expect(gellanSource('fda-nasal-2002')?.kind).toBe('guideline');
    expect(gellanSource('not-a-source')).toBeUndefined();
  });

  it('names the FDA guidance exactly, since every spray number is quoted from it', () => {
    const f = gellanSource('fda-nasal-2002')!;
    expect(f.full).toMatch(/Nasal Spray and Inhalation Solution, Suspension, and Spray Drug Products/);
    expect(f.full).toMatch(/July 2002/);
    expect(f.url).toBe('https://www.fda.gov/media/70857/download');
  });
});
