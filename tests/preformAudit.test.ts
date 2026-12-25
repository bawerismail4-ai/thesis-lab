// The five subsections added after auditing the chapter against Ph. Eur.
// 0676, Ph. Eur. 5.1.4, USP <51> and the FDA nasal guidance, plus the two
// duplicates the audit found and removed.

import { describe, expect, it } from 'vitest';
import { AET_DAYS, AET_ORGANISMS } from '../src/calc/preform';
import { inPreform } from '../src/core/preform-hub';
import { MICRO_SOURCES, microSource } from '../src/templates/micro-sources';
import {
  BINDING_SECTION,
  CONTAINER_SECTION,
  HANDOVER_SECTION,
  PH_SECTION,
} from '../src/templates/interaction-sections';
import { MICRO_SECTION } from '../src/templates/micro-section';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';
import { templateLibrary } from '../src/templates/library';
import { allProcedures } from '../src/templates/procedures';

const NEW = [BINDING_SECTION, PH_SECTION, CONTAINER_SECTION, MICRO_SECTION, HANDOVER_SECTION];

describe('the duplicates the audit found', () => {
  it('no longer has a second gellan section hiding under Evaluation', () => {
    // "Gellan solutions" described itself as "the polymer on its own, before
    // any drug" - which is exactly what Gellan testing does, one menu group
    // away. Two sections asking for the same readings is how a notebook ends
    // up with half the ladder in each.
    const ids = templateLibrary().map((t) => t.id);
    expect(ids).not.toContain('eval-gellan');
    expect(ids).toContain('pre-gellan');
  });

  it('leaves the gellan ladder in exactly one place', () => {
    const components = PREFORM_SECTIONS.find((s) => s.id === 'pre-components')!;
    // The ladder field stays - the enhancer and the tonicity agent need one -
    // but it must no longer offer gellan, or the same ten rungs get entered
    // twice.
    const ladder = components.fields.find((f) => f.id === 'ladder')!;
    expect(ladder.help).toMatch(/Gellan solutions: the ladder/);
    const component = components.fields.find((f) => f.id === 'component')!;
    expect(component.options).not.toContain('Gellan gum');
  });
});

describe('every new subsection is a proper section', () => {
  it('belongs to Preformulation and is reachable from the hub', () => {
    for (const s of NEW) {
      expect(s.group, s.id).toBe('Preformulation');
      expect(inPreform(s), `${s.id} is not in the hub`).toBe(true);
      expect(PREFORM_SECTIONS.some((p) => p.id === s.id), `${s.id} not registered`).toBe(true);
      expect(templateLibrary().some((t) => t.id === s.id), `${s.id} not offered`).toBe(true);
    }
  });

  it('has a title field and a date field that exist', () => {
    for (const s of NEW) {
      expect(s.fields.some((f) => f.id === s.titleField), `${s.id} titleField`).toBe(true);
      if (s.dateField) expect(s.fields.some((f) => f.id === s.dateField), `${s.id} dateField`).toBe(true);
    }
  });

  it('gives no field a duplicate id', () => {
    for (const s of NEW) {
      const ids = s.fields.map((f) => f.id);
      expect(new Set(ids).size, `${s.id} repeats a field id`).toBe(ids.length);
    }
  });
});

describe('microbial quality and the preservative', () => {
  it('asks whether a preservative is needed before asking which one', () => {
    // Ph. Eur. 0676 accepts a product with adequate intrinsic antimicrobial
    // properties, and a single-dose container removes the requirement
    // outright. Both are answers, and the section has to allow them.
    const needed = MICRO_SECTION.fields.find((f) => f.id === 'needed')!;
    expect(needed.options).toContain('No — single dose container');
    expect(needed.options!.some((o) => /preserves itself/.test(o))).toBe(true);
    const verdict = MICRO_SECTION.fields.find((f) => f.id === 'verdict')!;
    expect(verdict.options!.some((o) => /single dose/.test(o))).toBe(true);
    expect(verdict.options!.some((o) => /justified another way/.test(o))).toBe(true);
  });

  it('puts compatibility with the gel before the 28 day challenge', () => {
    // The whole point of the ordering: there is no sense running a four week
    // study on a preservative that has already complexed with the polymer.
    const at = (id: string) => MICRO_SECTION.fields.findIndex((f) => f.id === id);
    expect(at('charge')).toBeGreaterThan(-1);
    expect(at('compatible')).toBeLessThan(at('test'));
    expect(at('charge')).toBeLessThan(at('compatible'));
  });

  it('warns that the usual nasal preservative is the wrong charge', () => {
    const charge = MICRO_SECTION.fields.find((f) => f.id === 'charge')!;
    expect(charge.options).toContain('Cationic');
    expect(charge.help).toMatch(/anionic/i);
    expect(MICRO_SECTION.description).toMatch(/cation/i);
    expect(MICRO_SECTION.description).toMatch(/anion/i);
  });

  it('requires the recovery method to be validated before the test', () => {
    const rv = MICRO_SECTION.fields.find((f) => f.id === 'recoveryValidated')!;
    expect(rv.type).toBe('checkbox');
    expect(rv.help).toMatch(/before the test/i);
    // and a counted inoculum, because every log reduction is relative to it.
    // That now lives inside the microbiology panel, which asks for the count
    // actually RECOVERED at time zero rather than the one you intended.
    // The counts themselves live in the microbiology panel, which asks for
    // what was recovered rather than what was intended. That panel renders
    // its own guidance and does not display this field's help, so the help
    // is kept short on purpose and carries only the limits.
    expect(MICRO_SECTION.fields.find((f) => f.id === 'test')!.type).toBe('micro');
  });

  it('holds the challenge, the limits and the in-use test', () => {
    const byId = new Map(MICRO_SECTION.fields.map((f) => [f.id, f]));
    // counts, criteria and limits all live in the one microbiology panel
    expect(byId.get('test')!.type).toBe('micro');
    expect(byId.get('test')!.help).toMatch(/absent in 1 mL/);
    // short, because the panel does not render it
    expect(byId.get('test')!.help!.length).toBeLessThan(400);
    expect(byId.get('inUse')!.type).toBe('screening');
  });

  it('makes you name one chapter and edition rather than blending two', () => {
    // The European and American tests give different numbers. Picking one is
    // a decision; blending them is an error that looks like thoroughness.
    // The criteria themselves are copied into the microbiology panel, which
    // records which source they came from; this field is where you say so.
    const r = MICRO_SECTION.fields.find((f) => f.id === 'reference')!;
    expect(r.help).toMatch(/Ph\. Eur/);
    expect(r.help).toMatch(/USP/);
    expect(r.help).toMatch(/edition/i);
    expect(r.help).toMatch(/never be mixed|must not be mixed/i);
  });

  it('says plainly which category claim is uncertain', () => {
    // Secondary sources disagree on whether a nasal product is USP Category 1
    // or 2. The app must not present a number it cannot stand behind.
    const s = microSource('usp-51')!;
    expect(s.note).toMatch(/Category 2/);
    expect(s.note).toMatch(/disagree|check/i);
  });

  it('gives every source a note saying what it actually supports', () => {
    expect(MICRO_SOURCES.length).toBeGreaterThanOrEqual(8);
    for (const s of MICRO_SOURCES) {
      expect(s.note, `${s.id} has no note`).toBeTruthy();
      expect(s.note!.length, `${s.id} note is too thin`).toBeGreaterThan(80);
      expect(s.short, s.id).toBeTruthy();
    }
    expect(new Set(MICRO_SOURCES.map((s) => s.id)).size).toBe(MICRO_SOURCES.length);
  });

  it('marks the charge argument as reasoned, not cited', () => {
    // It follows from the charge on the two materials. No paper was found
    // testing this preservative with this polymer, and saying otherwise in a
    // thesis would be a fabricated citation.
    expect(microSource('bkc-anionic')!.kind).toBe('reasoned');
    expect(microSource('gellan-chitosan-pec')!.note).toMatch(/not for a small cationic molecule|polycation/);
  });
});

describe('the preservative challenge', () => {
  it('names the five USP organisms and the stated time points', () => {
    expect(AET_ORGANISMS).toEqual([
      'S. aureus',
      'E. coli',
      'P. aeruginosa',
      'C. albicans',
      'A. brasiliensis',
    ]);
    expect(AET_DAYS).toEqual([0, 7, 14, 28]);
  });

  it('counts day 0, so a reduction has something to be measured from', () => {
    expect(AET_DAYS[0]).toBe(0);
    expect(AET_DAYS).toContain(14);
    expect(AET_DAYS).toContain(28);
  });

  it('uses the purpose-built microbiology panel, not a screening grid', () => {
    // A `micro` field type already existed - challenges, log reductions,
    // per-organism criteria, counts against their limits - and no section
    // used it. A screening grid can store numbers but cannot judge them; the
    // micro panel re-judges from the counts every time it is shown, so a
    // saved report cannot drift from its data.
    const test = MICRO_SECTION.fields.find((f) => f.id === 'test')!;
    expect(test.type).toBe('micro');
    // only the in-use test is still a plain grid
    const grids = MICRO_SECTION.fields.filter((f) => f.type === 'screening');
    expect(grids.map((f) => f.id)).toEqual(['inUse']);
  });
});

describe('drug and polymer interaction', () => {
  it('is honest that no paper was found for this pair', () => {
    expect(BINDING_SECTION.description).toMatch(/No study .* was found|not found/i);
    expect(BINDING_SECTION.description).toMatch(/chitosan/);
  });

  it('insists the membrane is checked with drug alone first', () => {
    // Otherwise adsorption to the filter is reported as binding to the
    // polymer, and the two have completely different consequences.
    const f = BINDING_SECTION.fields.find((f) => f.id === 'membraneBlank')!;
    expect(f.type).toBe('checkbox');
    expect(f.help).toMatch(/adsorption|adsorb/i);
  });

  it('asks whether the drug itself gels the polymer', () => {
    const f = BINDING_SECTION.fields.find((f) => f.id === 'drugTriggers')!;
    expect(f.options).toContain('Gels in the bottle');
    expect(f.help).toMatch(/cation/i);
  });

  it('carries the bound fraction across pH, where the effect switches off', () => {
    const f = BINDING_SECTION.fields.find((f) => f.id === 'phSeries')!;
    expect(f.type).toBe('series');
    expect(f.xLabel).toBe('pH');
  });

  it('asks for a viscosity-matched control before claiming slower release', () => {
    expect(BINDING_SECTION.fields.find((f) => f.id === 'releaseCompare')!.help).toMatch(
      /matched viscosity|matched control/i,
    );
  });
});

describe('container and device compatibility', () => {
  it('always measures against a control held alongside', () => {
    const f = CONTAINER_SECTION.fields.find((f) => f.id === 'control')!;
    expect(f.help).toMatch(/glass/i);
    expect(CONTAINER_SECTION.fields.find((f) => f.id === 'adsorbed')!.unit).toBe('%');
  });

  it('remembers that a surfactant changes what sticks', () => {
    const f = CONTAINER_SECTION.fields.find((f) => f.id === 'withSurfactant')!;
    expect(f.type).toBe('checkbox');
    expect(f.help).toMatch(/surfactant/i);
  });

  it('checks the gel still gels after contact', () => {
    expect(CONTAINER_SECTION.fields.find((f) => f.id === 'gelUnchanged')!.options).toContain(
      'No longer gels',
    );
  });

  it('records the pulls as a grid rather than a field per time point', () => {
    expect(CONTAINER_SECTION.fields.find((f) => f.id === 'pulls')!.type).toBe('screening');
  });
});

describe('the pH profile', () => {
  it('keeps solubility and stability as two separate curves', () => {
    const sol = PH_SECTION.fields.find((f) => f.id === 'solubilityCurve')!;
    const sta = PH_SECTION.fields.find((f) => f.id === 'stabilityCurve')!;
    expect(sol.type).toBe('series');
    expect(sta.type).toBe('series');
    expect(sol.xLabel).toBe('pH');
    expect(sta.xLabel).toBe('pH');
    expect(sol.unit).toBe('mg/mL');
    expect(sta.unit).toBe('% remaining');
  });

  it('allows the two optima to be in different places', () => {
    const ids = PH_SECTION.fields.map((f) => f.id);
    expect(ids).toContain('phMax');
    expect(ids).toContain('phStable');
    expect(ids).toContain('chosen');
    const v = PH_SECTION.fields.find((f) => f.id === 'verdict')!;
    expect(v.options!.some((o) => /compromise/i.test(o))).toBe(true);
    expect(v.options!.some((o) => /No pH satisfies both/.test(o))).toBe(true);
  });

  it('holds ionic strength constant, because salt is never neutral here', () => {
    expect(PH_SECTION.fields.find((f) => f.id === 'ionicStrength')!.help).toMatch(/salt/i);
  });

  it('asks whether the gel survives the pH that was chosen', () => {
    expect(PH_SECTION.fields.find((f) => f.id === 'gelAtChosen')!.options).toContain('No');
  });
});

describe('what carries into the design', () => {
  it('holds both edges of the gellan range and what set them', () => {
    const ids = HANDOVER_SECTION.fields.map((f) => f.id);
    expect(ids).toContain('gellanLow');
    expect(ids).toContain('gellanHigh');
    expect(HANDOVER_SECTION.fields.find((f) => f.id === 'gellanWhy')!.help).toMatch(/rung/i);
  });

  it('separates the drug amount from the basis it is stated on', () => {
    // Base and succinate differ by a factor of 1.4. A design that records
    // "20 mg" without saying which is a forty per cent dose error waiting.
    expect(HANDOVER_SECTION.fields.find((f) => f.id === 'drugBasis')!.options).toEqual([
      'As the free base',
      'As the succinate salt',
    ]);
  });

  it('asks what was excluded and what is being assumed', () => {
    const ids = HANDOVER_SECTION.fields.map((f) => f.id);
    expect(ids).toContain('excluded');
    expect(ids).toContain('assumptions');
    expect(ids).toContain('responses');
  });

  it('dates the point at which the ranges stopped changing', () => {
    const f = HANDOVER_SECTION.fields.find((f) => f.id === 'locked')!;
    expect(f.type).toBe('date');
    expect(f.help).toMatch(/deviation/i);
  });

  it('comes second to last, just before the gate that uses it', () => {
    const ids = PREFORM_SECTIONS.map((s) => s.id);
    expect(ids[ids.length - 2]).toBe('pre-handover');
    expect(ids[ids.length - 1]).toBe('pre-gate');
  });
});

describe('the microbiology walkthrough now has somewhere to write', () => {
  const micro = allProcedures().find((p) => /preserv|microb/i.test(p.name))!;

  it('exists at all', () => {
    expect(micro, 'no microbiology procedure found').toBeTruthy();
  });

  it('sends its result boxes to the microbial section', () => {
    // Before the audit this walkthrough had ten written steps and not one
    // result box, so none of it could be recorded.
    const withCapture = micro.steps.filter((s) => s.capture);
    expect(withCapture.length).toBeGreaterThanOrEqual(5);
    for (const s of withCapture) expect(s.capture!.into).toBe('pre-micro');
  });

  it('offers only choices the section itself offers', () => {
    const byId = new Map(MICRO_SECTION.fields.map((f) => [f.id, f]));
    for (const s of micro.steps) {
      for (const f of s.capture?.fields ?? []) {
        const target = byId.get(f.id);
        expect(target, `pre-micro has no field ${f.id}`).toBeTruthy();
        if (f.options && target!.options) expect(f.options, f.id).toEqual(target!.options);
      }
    }
  });
});

describe('the traces have somewhere to say what they showed', () => {
  const materials = PREFORM_SECTIONS.find((s) => s.id === 'pre-materials')!;

  it('reads the DSC trace, not just attaches it', () => {
    const ids = materials.fields.map((f) => f.id);
    expect(ids).toContain('dsc');
    expect(ids).toContain('dscOnset');
    expect(ids).toContain('dscRead');
    expect(materials.fields.find((f) => f.id === 'dscOnset')!.unit).toBe('°C');
  });

  it('writes the FTIR bands down before anything is mixed', () => {
    // The compatibility work compares against these. Without them recorded
    // first, "no band shifted" has nothing to be measured against.
    const f = materials.fields.find((f) => f.id === 'ftirBands')!;
    expect(f.type).toBe('longtext');
    expect(f.help).toMatch(/compatibility/i);
    expect(materials.fields.find((f) => f.id === 'ftirMatch')!.options).toContain('Does not match');
  });

  it('asks the one question the diffractogram is for', () => {
    expect(materials.fields.find((f) => f.id === 'xrdForm')!.options!.some((o) => /Amorphous/.test(o))).toBe(
      true,
    );
  });

  it('points at where the certificate of analysis is actually filed', () => {
    // The certificates live in Materials & inventory. This section used to
    // carry a text field for typing the lot reference across by hand; the
    // Material field is a real link to that record now, so the two find each
    // other without anything being copied, and the one warning the old field
    // carried - check the certificate against your own DSC - sits on the DSC
    // onset, which is the number it is about.
    const material = materials.fields.find((f) => f.id === 'material')!;
    expect(material.type).toBe('link');
    expect(material.linkTo).toBe('materials');
    expect(materials.fields.find((f) => f.id === 'coaNote')).toBeUndefined();
    expect(materials.fields.find((f) => f.id === 'dscOnset')!.help).toMatch(
      /certificate.*Materials & inventory/s,
    );
  });
});

describe('the enhancer, beyond the critical micelle concentration', () => {
  const comp = PREFORM_SECTIONS.find((s) => s.id === 'pre-components')!;

  it('asks which side of the CMC the formulation sits on', () => {
    const f = comp.fields.find((f) => f.id === 'aboveCmc')!;
    expect(f.options).toContain('Above the CMC');
    expect(f.options).toContain('Below the CMC');
  });

  it('asks what the enhancer does to the gel', () => {
    const f = comp.fields.find((f) => f.id === 'gelEffect')!;
    expect(f.options).toContain('Stops gelling');
    expect(f.options).toContain('Weaker gel');
  });

  it('warns that solubilisation is not dissolution', () => {
    expect(comp.fields.find((f) => f.id === 'solubilityEffect')!.help).toMatch(/micelle/i);
  });

  it('will not take a haemolysis percentage without its two controls', () => {
    const h = comp.fields.find((f) => f.id === 'haemolysis')!;
    expect(h.type).toBe('series');
    expect(h.unit).toBe('% haemolysis');
    expect(comp.fields.find((f) => f.id === 'haemolysisControls')!.help).toMatch(/100|0 %/);
  });

  it('says that no published haemolysis figure was found', () => {
    expect(comp.fields.find((f) => f.id === 'haemolysis')!.help).toMatch(/no published|was found/i);
  });
});

describe('the merges the user asked for', () => {
  const byId = new Map(PREFORM_SECTIONS.map((s) => [s.id, s]));
  // templateLibrary() is every section the app offers, preformulation included.
  const libIds = new Set(templateLibrary().map((s) => s.id));

  it('deletes the two gelation sections that duplicated Gellan testing', () => {
    // "Gelation temperature" admitted in its own description that an
    // ion-triggered gellan gel does not have one, and "Gelation time" was
    // eight fields doing what the nasal fluid time course does per rung.
    expect(libIds.has('eval-gel-temp')).toBe(false);
    expect(libIds.has('eval-gel-time')).toBe(false);
  });

  it('keeps the gelation work that is genuinely different', () => {
    // The rheometer crossover is a real measurement on a real instrument and
    // is not what a vial-inversion grade measures.
    expect(libIds.has('eval-sol-gel')).toBe(true);
    expect(libIds.has('eval-viscosity')).toBe(true);
  });

  it('merges nasal mucosal safety into one section, not two', () => {
    expect(libIds.has('eval-safety')).toBe(false);
    const irr = byId.get('pre-irritation')!;
    expect(irr.name).toBe('Mucosal safety and irritation');
  });

  it('keeps the stage as a field, which was the only real difference', () => {
    const stage = byId.get('pre-irritation')!.fields.find((f) => f.id === 'stage')!;
    expect(stage.options).toContain('Screening a component or a rung');
    expect(stage.options).toContain('The formulation itself');
    // Screening does not stand in for the real study, and the field says so.
    expect(stage.help).toMatch(/does not stand in for/);
  });

  it('brings ciliary beat frequency into the preformulation chapter', () => {
    // This was the gap: beat frequency is THE nasal-specific safety
    // measurement, and it only existed in the section just deleted.
    const ids = byId.get('pre-irritation')!.fields.map((f) => f.id);
    for (const id of ['baseline', 'duringExposure', 'afterWashing', 'recovered']) {
      expect(ids).toContain(id);
    }
  });

  it('asks whether the cilia recovered, not only whether they slowed', () => {
    // A formulation that slows cilia and lets them recover is tolerable; one
    // that does not is not. Only the washing series tells them apart.
    const after = byId.get('pre-irritation')!.fields.find((f) => f.id === 'afterWashing')!;
    expect(after.type).toBe('series');
    expect(after.unit).toBe('% of baseline');
    expect(after.help).toMatch(/come back/);
  });

  it('keeps the enhancer-free group, which is the comparison that proves cause', () => {
    const arm = byId.get('pre-irritation')!.fields.find((f) => f.id === 'arm')!;
    expect(arm.options).toContain('Formulation without the enhancer');
    expect(arm.options).toContain('Benzalkonium chloride (positive control)');
  });

  it('does not collide the histology score with the histology slides', () => {
    // The two sections both had a field called `histology` and they were
    // different types: a score here, a file upload there.
    const f = byId.get('pre-irritation')!.fields;
    expect(f.find((x) => x.id === 'histology')!.type).toBe('files');
    expect(f.find((x) => x.id === 'histologyScore')!.type).toBe('replicates');
  });

  it('leaves no capture panel pointing at a section that no longer exists', () => {
    // Deleting a section silently breaks every bench panel that fed it, and
    // nothing on screen would say so: the reading would simply go nowhere.
    for (const proc of allProcedures()) {
      for (const st of proc.steps) {
        if (!st.capture?.into) continue;
        expect(libIds.has(st.capture.into), `${proc.name}: ${st.capture.into}`).toBe(true);
      }
    }
  });
});
