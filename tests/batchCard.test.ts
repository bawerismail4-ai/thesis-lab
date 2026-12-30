// The batch card, and the week in review.
//
// Both put a page in front of someone else - a supervisor at a meeting, a
// reader of the thesis - so the thing they must never do is say more than
// the notebook holds. These check that: what is unjudged is named as
// unjudged, what has no source cannot condemn a batch, and a quiet week is
// reported as a quiet week.

import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { batchCard, batchCards } from '../src/core/batchCard';
import { weekReport, weekTitle } from '../src/core/week';
import type { Criterion } from '../src/calc/qbd';
import type { SectionSchema } from '../src/core/types';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`card-${++n}`));

const batches: SectionSchema = {
  id: 'batches',
  name: 'Formulation batches',
  icon: '🧪',
  titleField: 'name',
  fields: [
    { id: 'name', label: 'Name', type: 'text' },
    { id: 'gellan', label: 'Gellan gum', type: 'number', unit: '% w/v' },
    { id: 'ddm', label: 'DDM', type: 'number', unit: '% w/v' },
    { id: 'notes', label: 'Notes', type: 'textarea' },
  ],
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
  id: `c${++n}`,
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
  await v.saveSchema(targets);
  await v.create('targets', { name: 'Targets', rows: { type: 'criteria', rows: criteria } as never });
  const f1 = await v.create('batches', { name: 'F1', gellan: 0.4, ddm: 0.125, notes: '' });
  return { v, f1 };
}

describe('the batch card', () => {
  it('lists what went into the batch, and leaves out the fields left blank', async () => {
    const { v, f1 } = await setup([crit({})]);
    const card = batchCard(v, f1.id)!;
    const labels = card.composition.map((l) => l.label);
    expect(labels).toContain('Gellan gum');
    expect(labels).toContain('DDM');
    // "Notes" was left empty, so it is not presented as part of the recipe.
    expect(labels).not.toContain('Notes');
  });

  it('carries the unit with the amount, never the bare number', async () => {
    const { v, f1 } = await setup([crit({})]);
    const card = batchCard(v, f1.id)!;
    const gellan = card.composition.find((l) => l.label === 'Gellan gum')!;
    expect(gellan.value).toContain('0.4');
    expect(gellan.unit).toBe('% w/v');
  });

  it('reports a test that was run, with what it had to meet and where that came from', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'F1 gel', batch: f1.id, result: 18 });
    const card = batchCard(v, f1.id)!;
    const row = card.results.find((r) => r.attribute === 'Gel strength')!;
    expect(row.verdict).toBe('pass');
    expect(row.source).toContain('Gu et al.');
  });

  it('names a test that has not been done rather than leaving a silent gap', async () => {
    const { v, f1 } = await setup([crit({}), crit({ section: 'spray', attribute: 'Shot weight' })]);
    await v.create('gelation', { label: 'F1 gel', batch: f1.id, result: 18 });
    const card = batchCard(v, f1.id)!;
    expect(card.notYet.join(' ')).toMatch(/Spray performance/);
  });

  it('says a criterion with no source does not block, and does not fail the batch on it', async () => {
    const { v, f1 } = await setup([crit({ source: undefined, min: 100 })]);
    await v.create('gelation', { label: 'F1 gel', batch: f1.id, result: 18 });
    const card = batchCard(v, f1.id)!;
    const row = card.results.find((r) => r.attribute === 'Gel strength')!;
    expect(row.source).toMatch(/no source/i);
    expect(card.stopped).toBeFalsy();
  });

  it('gives nothing at all for a batch id that is not there', async () => {
    const { v } = await setup([crit({})]);
    expect(batchCard(v, 'no-such-batch')).toBeNull();
  });

  it('makes one card per batch, and no more', async () => {
    const { v } = await setup([crit({})]);
    await v.create('batches', { name: 'F2', gellan: 0.6, ddm: 0.125, notes: '' });
    expect(batchCards(v)).toHaveLength(2);
  });
});

describe('the week in review', () => {
  it('reports a week with nothing in it as a week with nothing in it', async () => {
    const { v } = await setup([crit({})]);
    // Look at a week long before anything was written.
    const longAgo = new Date(2020, 0, 8).getTime();
    const r = weekReport(v, 0, longAgo);
    expect(r.entries).toHaveLength(0);
    expect(r.bySection).toHaveLength(0);
    expect(weekTitle(r)).toBeTruthy();
  });

  it('counts an entry in the week it was written, not the week it was last touched', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'F1 gel', batch: f1.id, result: 18 });
    const now = Date.now();
    expect(weekReport(v, 0, now).entries.length).toBeGreaterThan(0);
    // A week earlier, that entry had not been written yet.
    expect(weekReport(v, 1, now).entries).toHaveLength(0);
  });

  it('groups what was written by the section it went into', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'a', batch: f1.id, result: 11 });
    await v.create('gelation', { label: 'b', batch: f1.id, result: 12 });
    await v.create('spray', { label: 'c', batch: f1.id, result: 13 });
    const r = weekReport(v, 0, Date.now());
    const by = new Map(r.bySection.map((s) => [s.section, s.n]));
    expect(by.get('Gelation screen')).toBe(2);
    expect(by.get('Spray performance')).toBe(1);
  });

  it('never counts more in the sections than it counts in total', async () => {
    const { v, f1 } = await setup([crit({})]);
    await v.create('gelation', { label: 'a', batch: f1.id, result: 11 });
    await v.create('spray', { label: 'c', batch: f1.id, result: 13 });
    const r = weekReport(v, 0, Date.now());
    expect(r.bySection.reduce((s, x) => s + x.n, 0)).toBe(r.entries.length);
  });
});
