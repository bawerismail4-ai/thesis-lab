import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { blockedFrom, detectBatchSection, flowText, followBatches, readyFor, stagesIn } from '../src/core/flow';
import type { Criterion } from '../src/calc/qbd';
import type { SectionSchema } from '../src/core/types';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`flow-${++n}`));

const batches: SectionSchema = {
  id: 'batches',
  name: 'Batches',
  icon: '🧪',
  titleField: 'name',
  fields: [{ id: 'name', label: 'Name', type: 'text' }],
} as SectionSchema;

const stage = (id: string, name: string): SectionSchema =>
  ({
    id,
    name,
    icon: '🔬',
    group: 'Evaluation',
    titleField: 'label',
    fields: [
      { id: 'label', label: 'Sample', type: 'text' },
      { id: 'batch', label: 'Batch', type: 'link', linkTo: 'batches' },
      { id: 'result', label: 'Result', type: 'number', unit: 'g' },
    ],
  }) as SectionSchema;

const targets: SectionSchema = {
  id: 'targets',
  name: 'Quality targets',
  icon: '🎯',
  titleField: 'name',
  fields: [
    { id: 'name', label: 'Name', type: 'text' },
    { id: 'rows', label: 'Criteria', type: 'criteria' },
  ],
} as SectionSchema;

const crit = (over: Partial<Criterion>): Criterion => ({
  id: `c${Math.random()}`,
  attribute: 'Gel strength',
  section: 'gelation',
  field: 'result',
  rule: 'min',
  min: 10,
  unit: 'g',
  source: 'Gu et al. (1988), the gellan cation-gelation study',
  ...over,
});

async function setup(criteria: Criterion[]) {
  const v = fresh();
  await v.setup(PASS, IT);
  await v.saveSchema(batches);
  await v.saveSchema(stage('gelation', 'Gelation screen'));
  await v.saveSchema(stage('spray', 'Spray performance'));
  await v.saveSchema(stage('release', 'Release study'));
  await v.saveSchema(targets);
  await v.create('targets', { name: 'Targets', rows: { type: 'criteria', rows: criteria } as never });
  const f1 = await v.create('batches', { name: 'F1' });
  const f2 = await v.create('batches', { name: 'F2' });
  return { v, f1, f2 };
}

describe('finding the stages a batch passes through', () => {
  it('counts a section as a stage when it records results against a batch', async () => {
    const { v } = await setup([crit({})]);
    const found = stagesIn(v).map((s) => s.id);
    expect(found).toContain('gelation');
    expect(found).toContain('spray');
    expect(found).not.toContain('batches');
    expect(found).not.toContain('targets');
  });

  it('attaches each criterion to the stage it judges', async () => {
    const { v } = await setup([crit({}), crit({ section: 'spray', attribute: 'Shot weight' })]);
    const byId = new Map(stagesIn(v).map((s) => [s.id, s]));
    expect(byId.get('gelation')!.criteria).toHaveLength(1);
    expect(byId.get('spray')!.criteria[0]!.attribute).toBe('Shot weight');
    expect(byId.get('release')!.criteria).toHaveLength(0);
  });
});

describe('a batch that passes is carried forward', () => {
  it('is ready for the next test once it has met the criteria', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'F1 gel', batch: f1.id, result: 18 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F1')!;
    expect(f.stages[0]!.state).toBe('passed');
    expect(f.stages[1]!.state).toBe('ready');
    expect(readyFor(flows, 'spray').map((x) => x.label)).toContain('F1');
    expect(flowText(f)).toMatch(/ready for Spray performance/);
  });

  it('counts how far it has got', async () => {
    const { v, f1 } = await setup([crit({}), crit({ section: 'spray', attribute: 'Shot weight', min: 90 })]);
    await v.create('gelation', { label: 'a', batch: f1.id, result: 18 });
    await v.create('spray', { label: 'b', batch: f1.id, result: 95 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    expect(flows.find((x) => x.label === 'F1')!.passed).toBe(2);
  });
});

describe('a batch that fails goes no further', () => {
  it('stops at the test it failed, and every later test is blocked', async () => {
    const { v, f2 } = await setup([crit({})]);
    await v.create('gelation', { label: 'F2 gel', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F2')!;
    expect(f.stages[0]!.state).toBe('failed');
    expect(f.stages[1]!.state).toBe('blocked');
    expect(f.stages[2]!.state).toBe('blocked');
    expect(f.stoppedAt!.name).toBe('Gelation screen');
    expect(readyFor(flows, 'spray').map((x) => x.label)).not.toContain('F2');
  });

  it('says which criterion stopped it, and names the source', async () => {
    const { v, f2 } = await setup([crit({})]);
    await v.create('gelation', { label: 'F2 gel', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F2')!;
    expect(f.stages[0]!.reasons.join(' ')).toMatch(/DOES NOT meet it/);
    expect(f.stages[0]!.reasons.join(' ')).toMatch(/Gu et al/);
    expect(blockedFrom(flows, 'release')[0]!.why).toMatch(/F2 failed at Gelation screen, on Gel strength/);
  });

  it('tells the student the thesis has to explain the batch that stopped', async () => {
    const { v, f2 } = await setup([crit({})]);
    await v.create('gelation', { label: 'x', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    expect(flowText(flows.find((x) => x.label === 'F2')!)).toMatch(/the thesis should say so/);
  });

  it('does not block the other batches', async () => {
    const { v, f1, f2 } = await setup([crit({})]);
    await v.create('gelation', { label: 'a', batch: f1.id, result: 18 });
    await v.create('gelation', { label: 'b', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    expect(flows.find((x) => x.label === 'F1')!.stages[1]!.state).toBe('ready');
    expect(flows.find((x) => x.label === 'F2')!.stages[1]!.state).toBe('blocked');
  });
});

describe('a criterion with no source may not stop anything', () => {
  it('is reported but never blocks', async () => {
    const { v, f2 } = await setup([crit({ source: '' })]);
    await v.create('gelation', { label: 'x', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F2')!;
    expect(f.stages[0]!.state).toBe('unjudged');
    expect(f.stages[1]!.state).not.toBe('blocked');
    expect(f.stoppedAt).toBeUndefined();
  });

  it('says why it is not being enforced, and what would make it count', async () => {
    const { v, f2 } = await setup([crit({ source: '   ' })]);
    await v.create('gelation', { label: 'x', batch: f2.id, result: 4 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const said = flows.find((x) => x.label === 'F2')!.stages[0]!.reasons.join(' ');
    expect(said).toMatch(/no source/);
    expect(said).toMatch(/something citable/);
    expect(said).toMatch(/add the reference/);
  });

  it('still blocks on the sourced criterion beside it', async () => {
    const { v, f2 } = await setup([
      crit({ source: '' }),
      crit({ attribute: 'pH', field: 'result', rule: 'between', min: 4.5, max: 6.5, source: 'Nasal tolerance range in the library' }),
    ]);
    await v.create('gelation', { label: 'x', batch: f2.id, result: 9 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F2')!;
    expect(f.stages[0]!.state).toBe('failed');
    expect(f.stoppedBy!.map((c) => c.attribute)).toEqual(['pH']);
  });
});

describe('what counts as not yet passed', () => {
  it('a missing measurement is not a pass', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'x', batch: f1.id });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F1')!;
    expect(f.stages[0]!.state).toBe('incomplete');
    expect(f.stages[0]!.reasons.join(' ')).toMatch(/not a pass/);
    // But an unfinished test does NOT block the next one: tests run side by
    // side, and a measurement not yet taken is not a failure. The next stage
    // warns instead of refusing.
    expect(f.stages[1]!.state).toBe('ready');
    expect(f.stages[1]!.reasons.join(' ')).toMatch(/Gelation screen is not finished/);
    expect(f.stages[1]!.reasons.join(' ')).toMatch(/will not stop you/);
  });

  it('a stage with no criteria at all says so instead of passing', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'a', batch: f1.id, result: 18 });
    await v.create('spray', { label: 'b', batch: f1.id, result: 95 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const sprayed = flows.find((x) => x.label === 'F1')!.stages[1]!;
    expect(sprayed.state).toBe('unjudged');
    expect(sprayed.reasons.join(' ')).toMatch(/No criteria have been set/);
  });
});

describe('details that come up in a real notebook', () => {
  it('takes the mean when the result is a set of replicates', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'x', batch: f1.id, result: [17, 18, 19] as never });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const r = flows.find((x) => x.label === 'F1')!.stages[0]!;
    expect(r.state).toBe('passed');
    expect(r.results[0]!.value).toMatch(/mean of 3/);
  });

  it('uses the newest entry when a test has been repeated', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'first go', batch: f1.id, result: 4 });
    await new Promise((r) => setTimeout(r, 3));
    await v.create('gelation', { label: 'repeat', batch: f1.id, result: 18 });
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    expect(flows.find((x) => x.label === 'F1')!.stages[0]!.state).toBe('passed');
  });

  it('follows the order of tests it is given, not the order sections happen to be in', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'x', batch: f1.id, result: 18 });
    const a = followBatches(v, ['release', 'spray', 'gelation']);
    const named = a.stages.map((s) => s.id).filter((id) => ['release', 'spray', 'gelation'].includes(id));
    expect(named).toEqual(['release', 'spray', 'gelation']);
    // And a section the order says nothing about is not dropped: it keeps its
    // own place after the named ones.
    const b = followBatches(v, ['release']);
    expect(b.stages.map((s) => s.id)[0]).toBe('release');
    expect(b.stages.map((s) => s.id)).toContain('gelation');
  });

  it('copes with a batch nothing has been done to yet', async () => {
    const { v } = await setup([crit({})]);
    const { batches: flows } = followBatches(v, ['gelation', 'spray', 'release']);
    const f = flows.find((x) => x.label === 'F1')!;
    expect(f.stages.every((s) => s.state === 'ready')).toBe(true);
    expect(flowText(f)).toMatch(/ready for Gelation screen/);
  });
});

describe('deciding which sections are steps at all', () => {
  it('finds the batch section by what the tests link to, not by its name', async () => {
    const { v } = await setup([crit({})]);
    // The fixture calls it "Batches"; what identifies it is that the stages
    // point at it.
    expect(detectBatchSection(v)).toBe('batches');
  });

  it('leaves out a section that links to a batch but is not a test', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.saveSchema({
      id: 'notebook-ish',
      name: 'Lab notebook',
      icon: '📓',
      titleField: 'label',
      fields: [
        { id: 'label', label: 'Entry', type: 'text' },
        { id: 'batch', label: 'Batch', type: 'link', linkTo: 'batches' },
      ],
    } as SectionSchema);
    expect(stagesIn(v).map((s) => s.id)).not.toContain('notebook-ish');
    // Unless work has actually been recorded against a batch in it, in which
    // case the student clearly is using it as a step.
    await v.create('notebook-ish', { label: 'x', batch: f1.id });
    expect(stagesIn(v).map((s) => s.id)).toContain('notebook-ish');
  });

  it('keeps a test the batch has not reached yet, so it can be carried into it', async () => {
    const { v } = await setup([crit({})]);
    // "release" has no criteria and no entries at all, and must still be on
    // the board: otherwise there is nothing to carry a passing batch into.
    expect(stagesIn(v).map((s) => s.id)).toContain('release');
  });
});
