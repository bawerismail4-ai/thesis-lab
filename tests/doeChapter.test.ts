/**
 * The DoE chapter: the three parts, what carries into it from the decision
 * gate, and the duplicate it finally removes.
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DOE_IDS,
  DOE_GROUPS,
  DOE_STAGES,
  DOE_VIEWS,
  doeTabs,
  inDoe,
  inStage,
  isDoeRoute,
  stageOf,
  activeStage,
  stageSections,
} from '../src/core/doe-hub';
import { inQbd } from '../src/core/qbd-hub';
import { inPreform } from '../src/core/preform-hub';
import { inLibrary } from '../src/core/library';
import { MENU_HOMES } from '../src/core/menu-tidy';
import { templateLibrary } from '../src/templates/library';
import {
  FIELD_MAP,
  NEW_SECTION,
  OLD_SECTION,
  converted,
  mergeMethods,
  planMerge,
} from '../src/core/merge-methods';
import { carriesForward } from '../src/core/carry';
import type { Rec, SectionSchema } from '../src/core/types';
import { schemaRecId, type Op, type Vault } from '../src/core/vault';

function sec(id: string, group?: string): SectionSchema {
  return { id, name: id, icon: '', description: '', titleField: 't', dateField: 'd', order: 1, fields: [], group };
}
function vaultWith(...sections: SectionSchema[]): Vault {
  return { schemas: () => sections } as unknown as Vault;
}

describe('the three parts of the chapter', () => {
  it('has exactly the three the thesis keeps separate', () => {
    expect(DOE_STAGES).toEqual(['batches', 'evaluation', 'analysis']);
    expect(Object.values(DOE_GROUPS)).toEqual(['Formulation batches', 'Evaluation', 'Analysis']);
    expect(DOE_VIEWS).toHaveLength(3);
  });

  it('takes in the sections an older notebook has no heading for', () => {
    for (const stage of DOE_STAGES) {
      for (const id of DEFAULT_DOE_IDS[stage]) {
        expect(inStage(stage)(sec(id)), id).toBe(true);
        expect(stageOf(sec(id)), id).toBe(stage);
      }
    }
  });

  it('lets a heading move a section between the parts, with no code', () => {
    // The whole point of using plain menu headings: typing one of the three
    // names in Add / edit sections moves a section, and typing anything else
    // takes it out of the chapter entirely.
    expect(stageOf(sec('eval-ph', 'Analysis'))).toBe('analysis');
    expect(stageOf(sec('batches', 'Evaluation'))).toBe('evaluation');
    expect(inDoe(sec('eval-ph', 'Preformulation'))).toBe(false);
  });

  it('ignores stray spaces in a heading typed by hand', () => {
    expect(inStage('analysis')(sec('x', '  Analysis  '))).toBe(true);
  });

  it('does not claim a section another hub already has', () => {
    // A section in two hubs would be hidden from the menu twice and reachable
    // from two strips.
    for (const s of templateLibrary()) {
      const hubs = [inDoe(s), inQbd(s), inPreform(s), inLibrary(s)].filter(Boolean).length;
      expect(hubs, `${s.id} is in ${hubs} hubs`).toBeLessThan(2);
    }
  });

  it('shows the strip on the chapter and on its sections, and nowhere else', () => {
    const v = vaultWith(sec('batches'), sec('eval-ph'), sec('design'), sec('notebook'));
    expect(isDoeRoute(v, ['doe'])).toBe(true);
    expect(isDoeRoute(v, ['s', 'eval-ph'])).toBe(true);
    expect(isDoeRoute(v, ['s', 'notebook'])).toBe(false);
    expect(isDoeRoute(v, ['dashboard'])).toBe(false);
  });

  it('puts the three parts in the strip and NOTHING else', () => {
    // Twenty sections in the strip made it five lines of small text with the
    // three parts lost inside it, and "Formulation batches" appeared twice -
    // once as a part, once as the section of the same name. The sections are
    // listed inside the part they belong to instead.
    const v = vaultWith(sec('batches'), sec('eval-ph'), sec('notebook'));
    const labels = doeTabs(v).map((t) => t.label);
    expect(labels).toEqual(Object.values(DOE_GROUPS));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('still lights up the right part when you are inside one of its sections', () => {
    const v = vaultWith(sec('batches'), sec('eval-ph'), sec('design'));
    expect(activeStage(v, ['s', 'eval-ph'], 'batches')).toBe('evaluation');
    expect(activeStage(v, ['s', 'design'], 'batches')).toBe('analysis');
    // On the chapter itself it is whichever tab is open.
    expect(activeStage(v, ['doe'], 'analysis')).toBe('analysis');
    // And nowhere else.
    expect(activeStage(v, ['s', 'notebook'], 'batches')).toBeUndefined();
  });

  it('keeps the strip above a section of the chapter, so there is a way back', () => {
    const v = vaultWith(sec('batches'), sec('eval-ph'), sec('notebook'));
    expect(isDoeRoute(v, ['s', 'eval-ph'])).toBe(true);
    expect(isDoeRoute(v, ['s', 'notebook'])).toBe(false);
  });

  it('lists each part on its own', () => {
    const v = vaultWith(sec('batches'), sec('eval-ph'), sec('design'));
    expect(stageSections(v, 'batches').map((s) => s.id)).toEqual(['batches']);
    expect(stageSections(v, 'evaluation').map((s) => s.id)).toEqual(['eval-ph']);
    expect(stageSections(v, 'analysis').map((s) => s.id)).toEqual(['design']);
  });
});

describe('where the templates file the chapter', () => {
  const byId = new Map(templateLibrary().map((s) => [s.id, s]));

  it('files the batches, the evaluation and the design under the three headings', () => {
    expect(byId.get('batches')!.group).toBe('Formulation batches');
    expect(byId.get('design')!.group).toBe('Analysis');
    for (const id of DEFAULT_DOE_IDS.evaluation) {
      const s = byId.get(id);
      if (s) expect(s.group, id).toBe('Evaluation');
    }
  });

  it('agrees with the button that files an existing notebook', () => {
    expect(MENU_HOMES.batches).toBe('Formulation batches');
    expect(MENU_HOMES.design).toBe('Analysis');
  });

  it('gives every evaluation section a place in the chapter', () => {
    // A measurement section outside the chapter is one the design cannot see.
    for (const s of templateLibrary()) {
      if (!s.id.startsWith('eval-')) continue;
      expect(stageOf(s), s.id).toBe('evaluation');
    }
  });
});

describe('the batch record', () => {
  const batches = templateLibrary().find((s) => s.id === 'batches')!;
  const has = (id: string) => batches.fields.find((f) => f.id === id);

  it('carries its own copy of the preparation, loadable from the written procedure', () => {
    const prep = has('preparation')!;
    expect(prep.type).toBe('steps');
    expect(prep.fromProcedure).toBe('gellan-gel');
    expect(prep.help).toMatch(/never rewrites a batch that was already made/);
  });

  it('records the things that decide whether the batch worked at all', () => {
    // Each of these is in the preparation procedure's own list of critical
    // parameters, which is why they are fields rather than prose.
    expect(has('water')!.options).toContain('Tap water');
    expect(has('water')!.help).toMatch(/divalent cations/i);
    expect(has('hydrationTemp')!.unit).toBe('°C');
    expect(has('standing')!.unit).toBe('h');
    expect(has('standing')!.help).toMatch(/fresh batch/);
  });

  it('records handling and storage, not only how it was made', () => {
    expect(has('storage')!.options).toContain('2–8 °C (refrigerated)');
    expect(has('storage')!.options).toContain('40 °C / 75 % RH');
    expect(has('light')).toBeTruthy();
    expect(has('container')).toBeTruthy();
    expect(has('useBy')!.type).toBe('date');
    expect(has('retained')!.type).toBe('checkbox');
  });

  it('can be traced back to the gate and forward to the design', () => {
    expect(has('fromGate')).toBeTruthy();
    expect(has('designRun')!.linkTo).toBe('design');
    expect(has('reference')!.linkTo).toBe('library');
    expect(has('procedure')!.linkTo).toBe('procedures');
  });

  it('has somewhere to write down what went wrong', () => {
    expect(has('deviations')!.help).toMatch(/not the same as a batch with none/);
  });
});

describe('what carries forward from the gate', () => {
  it('carries what passed and what passed on condition, and nothing else', () => {
    expect(carriesForward('carry')).toBe(true);
    expect(carriesForward('conditional')).toBe(true);
    expect(carriesForward('reject')).toBe(false);
    // Undecided is not a pass. A formulation with an unmeasured critical
    // attribute has not been judged, and making a batch of it would quietly
    // turn "not yet known" into "good enough".
    expect(carriesForward('undecided')).toBe(false);
  });
});

describe('the duplicate the app finally loses', () => {
  const from: SectionSchema = {
    ...sec(OLD_SECTION),
    fields: [
      { id: 'name', label: 'Method name', type: 'text' },
      { id: 'version', label: 'Version', type: 'text' },
      { id: 'purpose', label: 'Purpose', type: 'longtext' },
      { id: 'materials', label: 'Materials', type: 'longtext' },
      { id: 'steps', label: 'Steps', type: 'longtext' },
      { id: 'changes', label: 'What changed', type: 'longtext' },
    ],
  };
  const rec = (data: Rec['data']): Rec => ({ id: 'r1', col: OLD_SECTION, createdAt: 10, updatedAt: 20, data });

  it('sends every field of the old section somewhere real', () => {
    for (const f of from.fields) {
      if (f.id === 'steps') continue; // handled on its own, below
      expect(FIELD_MAP[f.id], f.id).toBeTruthy();
    }
  });

  it('moves the record into the newer section, keeping when it was written', () => {
    const out = converted(rec({ name: 'UV assay', version: '2', purpose: 'Measure drug' }), from);
    expect(out.col).toBe(NEW_SECTION);
    expect(out.data.name).toBe('UV assay');
    expect(out.data.version).toBe('2');
    expect(out.data.objective).toBe('Measure drug');
    expect(out.createdAt).toBe(10);
    expect(out.id).not.toBe('r1');
  });

  it('keeps the old steps as text rather than guessing where a step ends', () => {
    // A paragraph is not numbered steps. Splitting it by guesswork would put
    // a wrong instruction in a method, which is worse than plain text.
    const out = converted(rec({ steps: 'Weigh it. Heat it to 90 C. Cool it.' }), from);
    expect(out.data.scope).toMatch(/Weigh it\. Heat it to 90 C\. Cool it\./);
    expect(out.data.scope).toMatch(/old Methods & protocols section/);
    expect(out.data.steps).toBeUndefined();
  });

  it('drops nothing that had a value, and invents nothing that did not', () => {
    const out = converted(rec({ name: 'A', purpose: '', materials: 'Gellan' }), from);
    expect(out.data.materials).toBe('Gellan');
    expect(out.data.objective).toBeUndefined();
    expect(Object.keys(out.data).sort()).toEqual(['materials', 'name']);
  });

  it('is gone from the templates, so a new notebook never sees both', () => {
    expect(templateLibrary().find((s) => s.id === OLD_SECTION)).toBeUndefined();
    expect(templateLibrary().find((s) => s.id === NEW_SECTION)).toBeTruthy();
  });

  it('leaves no field pointing at the section that went', () => {
    for (const s of templateLibrary()) {
      for (const f of s.fields) {
        expect(f.linkTo, `${s.id}.${f.id}`).not.toBe(OLD_SECTION);
      }
    }
  });
});

describe('the evaluation gap the literature showed', () => {
  const residence = templateLibrary().find((s) => s.id === 'eval-residence');

  it('has a section for the claim the whole in situ gel idea rests on', () => {
    expect(residence).toBeTruthy();
    expect(stageOf(residence!)).toBe('evaluation');
  });

  it('asks which of the three approaches was used, and does not treat them as equal', () => {
    const how = residence!.fields.find((f) => f.id === 'approach')!;
    expect(how.options).toHaveLength(4);
    expect(how.help).toMatch(/scintigraphy/i);
    expect(how.help).toMatch(/measures release and calls it retention/);
  });

  it('insists on a control, because a retention figure alone says nothing', () => {
    const c = residence!.fields.find((f) => f.id === 'control')!;
    expect(c.options).toContain('The drug solution without polymer');
    expect(c.options).toContain('No control');
    expect(c.help).toMatch(/says nothing/);
  });

  it('records the curve, not just one number off it', () => {
    const r = residence!.fields.find((f) => f.id === 'retained')!;
    expect(r.type).toBe('series');
    expect(r.xUnit).toBe('min');
    expect(residence!.fields.find((f) => f.id === 'halfLife')!.help).toMatch(/curve is the evidence/);
  });
});

describe('moving the methods across in an existing notebook', () => {
  const oldSchema: SectionSchema = {
    ...sec(OLD_SECTION),
    name: 'Methods & protocols',
    fields: [
      { id: 'name', label: 'Method name', type: 'text' },
      { id: 'purpose', label: 'Purpose', type: 'longtext' },
      { id: 'steps', label: 'Steps', type: 'longtext' },
    ],
  };
  const newSchema: SectionSchema = { ...sec(NEW_SECTION), name: 'Experimental steps' };

  /** A vault with just the parts the merge touches, recording what it wrote. */
  function fakeVault(schemas: SectionSchema[], recs: Rec[]) {
    const written: { ops: Op[]; label: string }[] = [];
    const v = {
      schema: (id: string) => schemas.find((s) => s.id === id),
      list: (col: string) => recs.filter((r) => r.col === col),
      apply: async (ops: Op[], label: string) => {
        written.push({ ops, label });
      },
    } as unknown as Vault;
    return { v, written };
  }
  const rec = (id: string, data: Rec['data']): Rec => ({
    id,
    col: OLD_SECTION,
    createdAt: 1,
    updatedAt: 2,
    data,
  });

  it('offers nothing to a notebook that never had the old section', () => {
    const { v } = fakeVault([newSchema], []);
    const plan = planMerge(v);
    expect(plan.possible).toBe(false);
    expect(plan.why).toMatch(/no Methods & protocols section/);
  });

  it('refuses to move methods into a section that is not there', () => {
    // Moving them into nothing would lose them.
    const { v } = fakeVault([oldSchema], [rec('a', { name: 'UV assay' })]);
    const plan = planMerge(v);
    expect(plan.possible).toBe(false);
    expect(plan.why).toMatch(/Add "Experimental steps"/);
  });

  it('offers the move, and counts what would move, when both are there', () => {
    const { v } = fakeVault([oldSchema, newSchema], [rec('a', {}), rec('b', {})]);
    const plan = planMerge(v);
    expect(plan.possible).toBe(true);
    expect(plan.records).toHaveLength(2);
  });

  it('is offered even when there is nothing written down, so the duplicate still goes', () => {
    const { v } = fakeVault([oldSchema, newSchema], []);
    expect(planMerge(v).possible).toBe(true);
  });

  it('writes the replacement before deleting the original, in one go', async () => {
    const { v, written } = fakeVault([oldSchema, newSchema], [rec('a', { name: 'UV assay' })]);
    const n = await mergeMethods(v);
    expect(n).toBe(1);
    expect(written).toHaveLength(1); // one write, so one undo puts it all back
    const ops = written[0].ops;
    const putAt = ops.findIndex((o) => 'put' in o);
    const delAt = ops.findIndex((o) => 'del' in o && o.del === 'a');
    expect(putAt).toBeGreaterThanOrEqual(0);
    expect(putAt).toBeLessThan(delAt);
  });

  it('takes the old section away with the records, not before them', async () => {
    const { v, written } = fakeVault([oldSchema, newSchema], [rec('a', { name: 'A' })]);
    await mergeMethods(v);
    const ops = written[0].ops;
    expect(ops[ops.length - 1]).toEqual({ del: schemaRecId(OLD_SECTION) });
    expect(written[0].label).toMatch(/1 method moved into Experimental steps/);
  });

  it('says in the history what happened, in words, and in the plural', async () => {
    const { v, written } = fakeVault([oldSchema, newSchema], [rec('a', {}), rec('b', {})]);
    await mergeMethods(v);
    expect(written[0].label).toMatch(/2 methods moved into Experimental steps/);
  });

  it('does nothing at all when it cannot be done safely', async () => {
    const { v, written } = fakeVault([oldSchema], [rec('a', {})]);
    expect(await mergeMethods(v)).toBe(0);
    expect(written).toHaveLength(0);
  });
});
