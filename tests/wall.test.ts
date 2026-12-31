// The results wall: gathered from the entries, and only from the entries.
//
// The wall is the one screen that puts a number beside a spread without being
// asked, so it is the one most likely to be copied straight into a thesis.
// These checks hold it to that: the mean is the mean of what was recorded,
// a single reading never grows a spread, and a field nobody has filled in
// never appears with a figure against it.

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { resultWall, summarise } from '../src/core/wall';
import { fmt } from '../src/calc/stats';
import type { SectionSchema } from '../src/core/types';

const IT = 1000;
const PASS = 'violet kettle maple otter';

const section: SectionSchema = {
  id: 'rheo',
  name: 'Rheology',
  icon: '🌀',
  group: 'Evaluation',
  fields: [
    { id: 'title', label: 'Batch', type: 'text' },
    { id: 'visc', label: 'Viscosity', type: 'number', unit: 'Pa·s' },
    { id: 'reps', label: 'Shot weight', type: 'replicates', unit: 'mg' },
    { id: 'note', label: 'Notes', type: 'longtext' },
    { id: 'ph', label: 'pH', type: 'number' },
  ],
  titleField: 'title',
  order: 10,
};

let n = 0;
async function freshVault(): Promise<Vault> {
  const v = new Vault(new ThesisDB(`wall-${++n}`));
  await v.setup(PASS, IT);
  return v;
}

async function withSection(): Promise<Vault> {
  const v = await freshVault();
  await v.saveSchema(section);
  // The vault reads its sections from meta; prove the section is really there
  // before anything is measured in it.
  expect(v.schemas().some((s) => s.id === 'rheo')).toBe(true);
  return v;
}

describe('the results wall', () => {
  let v: Vault;
  beforeEach(async () => {
    v = await withSection();
  });

  it('is empty until something is measured', () => {
    const wall = resultWall(v);
    expect(wall.measures).toBe(0);
    expect(wall.readings).toBe(0);
    expect(wall.groups).toEqual([]);
  });

  it('does not count an entry with no numbers in it', async () => {
    await v.create('rheo', { title: 'F1', note: 'Looked fine' });
    expect(resultWall(v).measures).toBe(0);
  });

  it('gathers a number across entries, oldest first', async () => {
    await v.create('rheo', { title: 'F1', visc: 0.21 });
    await v.create('rheo', { title: 'F2', visc: 0.33 });
    await v.create('rheo', { title: 'F3', visc: 0.48 });
    const wall = resultWall(v);
    const visc = wall.groups[0].results.find((r) => r.fieldId === 'visc')!;
    expect(visc.n).toBe(3);
    expect(visc.values).toEqual([0.21, 0.33, 0.48]);
    expect(visc.last).toBe(0.48);
    expect(visc.unit).toBe('Pa·s');
    expect(visc.min).toBe(0.21);
    expect(visc.max).toBe(0.48);
  });

  it('works the mean and spread out from the readings themselves', async () => {
    for (const x of [10, 12, 14]) await v.create('rheo', { title: `b${x}`, visc: x });
    const visc = resultWall(v).groups[0].results.find((r) => r.fieldId === 'visc')!;
    expect(visc.mean).toBeCloseTo(12, 12);
    // Sample standard deviation of 10, 12, 14 is 2.
    expect(visc.sd).toBeCloseTo(2, 12);
  });

  it('gives a single reading no spread at all, and says so', async () => {
    await v.create('rheo', { title: 'only one', visc: 0.4 });
    const visc = resultWall(v).groups[0].results.find((r) => r.fieldId === 'visc')!;
    expect(visc.single).toBe(true);
    expect(visc.sd).toBeUndefined();
    expect(visc.trend).toBeUndefined();
    expect(summarise(visc, fmt)).toContain('measured once');
    expect(resultWall(v).singles).toBe(1);
  });

  it('averages a set of replicates, the way the dashboard does', async () => {
    await v.create('rheo', { title: 'F1', reps: [98, 102, 100] });
    const reps = resultWall(v).groups[0].results.find((r) => r.fieldId === 'reps')!;
    expect(reps.values).toEqual([100]);
    expect(reps.unit).toBe('mg');
  });

  it('says which way a result has moved, and calls noise flat', async () => {
    // Dated, because a direction is only claimed where the order is known -
    // and entries written in the same millisecond have no knowable order.
    const run = async (xs: number[]) => {
      const w = await withSection();
      await w.saveSchema({ ...section, dateField: 'when', fields: [...section.fields, { id: 'when', label: 'Date', type: 'date' }] });
      let d = 1;
      for (const x of xs) await w.create('rheo', { title: `b${x}`, visc: x, when: `2026-03-${String(d++).padStart(2, '0')}` });
      return resultWall(w).groups[0].results.find((r) => r.fieldId === 'visc')!;
    };
    expect((await run([1, 2, 3, 4, 9])).trend).toBe('up');
    expect((await run([9, 4, 3, 2, 1])).trend).toBe('down');
    // Ends where it started, having wandered in between: that is not a trend.
    expect((await run([5, 7, 3, 5])).trend).toBe('flat');
  });

  it('keeps the order of readings written in the same instant', async () => {
    // Three entries written in one instant - what importing a spreadsheet
    // does. Their creation stamps are identical, so the order used to be
    // lost; identifiers now carry the moment they were made, so it is not.
    await Promise.all([
      v.create('rheo', { title: 'i1', visc: 1 }),
      v.create('rheo', { title: 'i2', visc: 5 }),
      v.create('rheo', { title: 'i3', visc: 9 }),
    ]);
    const visc = resultWall(v).groups[0].results.find((r) => r.fieldId === 'visc')!;
    expect(visc.n).toBe(3);
    expect(visc.values).toEqual([1, 5, 9]);
    expect(visc.ordered).toBe(true);
    expect(visc.trend).toBe('up');
    expect(visc.mean).toBeCloseTo(5, 12);
  });

  // The other side of this - readings whose order genuinely is not
  // recoverable - can only arise from entries written before identifiers
  // carried a time. Those cannot be made through the vault any more, so the
  // mechanism behind the fallback is tested where it lives, in tests/id.test.ts
  // ("an identifier from before this scheme carries no time").

  it('skips a field of the right type that nobody has filled in', async () => {
    await v.create('rheo', { title: 'F1', visc: 0.2 });
    const results = resultWall(v).groups[0].results;
    expect(results.map((r) => r.fieldId)).toEqual(['visc']);
    expect(results.some((r) => r.fieldId === 'ph')).toBe(false);
  });

  it('never counts text as a measurement', async () => {
    await v.create('rheo', { title: 'F1', note: '42', visc: 1 });
    const results = resultWall(v).groups[0].results;
    expect(results.some((r) => r.fieldId === 'note')).toBe(false);
  });

  it('counts the totals across every section', async () => {
    await v.create('rheo', { title: 'F1', visc: 1, ph: 6.4 });
    await v.create('rheo', { title: 'F2', visc: 2 });
    const wall = resultWall(v);
    expect(wall.measures).toBe(2); // viscosity and pH
    expect(wall.readings).toBe(3); // two viscosities and one pH
    expect(wall.singles).toBe(1); // the pH
  });

  it('puts the most-measured thing first, so the work shows', async () => {
    await v.create('rheo', { title: 'F1', visc: 1, ph: 7 });
    await v.create('rheo', { title: 'F2', visc: 2 });
    await v.create('rheo', { title: 'F3', visc: 3 });
    expect(resultWall(v).groups[0].results[0].fieldId).toBe('visc');
  });

  it('carries the section and its chapter, so a tile can say where it came from', async () => {
    await v.create('rheo', { title: 'F1', visc: 1 });
    const g = resultWall(v).groups[0];
    expect(g.sectionName).toBe('Rheology');
    expect(g.group).toBe('Evaluation');
    expect(g.results[0].recIds).toHaveLength(1);
  });

  it('orders by the date recorded, not by when an entry was last touched', async () => {
    // Four batches written on one afternoon, then an old one corrected.
    // Both of those used to be able to put the readings in the wrong order:
    // entries made in the same millisecond tied, and editing one moved it to
    // the end - either of which can draw a rising result as a falling one.
    const dated: SectionSchema = { ...section, id: 'dated', dateField: 'when',
      fields: [...section.fields, { id: 'when', label: 'Date', type: 'date' }] };
    await v.saveSchema(dated);
    await v.create('dated', { title: 'C', when: '2026-03-03', visc: 3 });
    await v.create('dated', { title: 'A', when: '2026-03-01', visc: 1 });
    const b = await v.create('dated', { title: 'B', when: '2026-03-02', visc: 2 });
    const g = resultWall(v).groups.find((x) => x.sectionId === 'dated')!;
    expect(g.results[0].values).toEqual([1, 2, 3]);
    expect(g.results[0].trend).toBe('up');

    // Correcting the middle one leaves it in the middle.
    await v.update(b, { ...b.data, title: 'B corrected' });
    const after = resultWall(v).groups.find((x) => x.sectionId === 'dated')!;
    expect(after.results[0].values).toEqual([1, 2, 3]);
  });

  it('draws the same line every time, even with no dates at all', async () => {
    // Entries made in the same millisecond must still come out in one fixed
    // order, or the chart would change shape between two openings of the
    // same notebook.
    await Promise.all([
      v.create('rheo', { title: 'x', visc: 5 }),
      v.create('rheo', { title: 'y', visc: 6 }),
      v.create('rheo', { title: 'z', visc: 7 }),
    ]);
    const once = resultWall(v).groups[0].results[0].values;
    for (let i = 0; i < 5; i++) {
      expect(resultWall(v).groups[0].results[0].values).toEqual(once);
    }
    expect(once).toHaveLength(3);
  });

  it('writes a summary a person can paste into a thesis', async () => {
    for (const x of [10, 12, 14]) await v.create('rheo', { title: `b${x}`, visc: x });
    const visc = resultWall(v).groups[0].results.find((r) => r.fieldId === 'visc')!;
    // fmt counts significant figures, which is right for analytical work:
    // 12 is 12, not 12.00.
    expect(summarise(visc, fmt)).toBe('12 ± 2 Pa·s (n = 3)');
  });
});
