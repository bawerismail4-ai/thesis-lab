/**
 * Retiring Spot measurements, and where the partition coefficient went.
 *
 * Spot measurements was the app's very first section, from when the whole of
 * preformulation was one free-form box. It survived the rewrite under a new
 * name on the grounds that it still did one job no stage did. That stopped
 * being true: of the eight studies it named, seven had been given a
 * purpose-built stage, so keeping it meant half a set of DSC traces could end
 * up in one place and half in the other, with no way to know which set was
 * complete.
 *
 * The eighth, the partition coefficient, had genuinely nowhere else. It is in
 * the pH profile now, which is where an ionisable drug's partition belongs:
 * log P describes the free base, log D describes what is in the bottle, and
 * for a base those are different numbers at every pH.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import { templateLibrary } from '../src/templates/library';
import { leftovers, removable, holdingWork, removeEmpty } from '../src/core/retired';
import type { SectionSchema } from '../src/core/types';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`spot-${Date.now()}-${n++}`));

/** Spot measurements, exactly as an older notebook still holds it. */
const OLD: SectionSchema = {
  id: 'preformulation',
  name: 'Spot measurements',
  icon: '⚗️',
  group: 'Methods',
  titleField: 'test',
  dateField: 'date',
  order: 40,
  fields: [
    { id: 'test', label: 'Study', type: 'select', options: ['Melting point', 'Partition coefficient', 'DSC'] },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'values', label: 'Measurements', type: 'replicates' },
    { id: 'result', label: 'Result / interpretation', type: 'longtext' },
  ],
};

describe('it is gone from a new notebook', () => {
  it('is not a section the app ships any more', () => {
    expect(DEFAULT_SECTIONS.find((s) => s.id === 'preformulation')).toBeFalsy();
    expect(templateLibrary().find((s) => s.id === 'preformulation')).toBeFalsy();
  });

  it('leaves a new notebook with nothing to tidy', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    expect(leftovers(v).map((l) => l.id)).not.toContain('preformulation');
  });
});

describe('an older notebook that still has it', () => {
  it('is told what it is, and where the work went', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(OLD, 'an older notebook');

    const found = leftovers(v).find((l) => l.id === 'preformulation')!;
    expect(found, 'the app recognises it').toBeTruthy();
    expect(found.name).toBe('Spot measurements');
    // The reason has to be checkable against the student's own memory, not a
    // bare assertion that it was a duplicate.
    expect(found.why).toMatch(/Materials as received/);
    expect(found.why).toMatch(/partition coefficient/i);
    expect(found.why).toMatch(/pH profile/);
    expect(found.replacedBy).toBe('pre-ph');
  });

  it('is offered for removal only while it is empty', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(OLD, 'an older notebook');
    expect(removable(leftovers(v)).map((l) => l.id)).toContain('preformulation');

    await v.create('preformulation', { test: 'Melting point', result: '169 °C' }, 'a measurement');
    const all = leftovers(v);
    expect(removable(all).map((l) => l.id), 'not once something is in it').not.toContain('preformulation');
    expect(holdingWork(all).map((l) => l.id)).toContain('preformulation');
    expect(holdingWork(all).find((l) => l.id === 'preformulation')!.count).toBe(1);
  });

  it('refuses to remove it even when asked directly, if a measurement is in it', async () => {
    // This is the rule that matters. Losing a student's measurements to tidy
    // a menu would be the worst thing this app could do, so the removal
    // re-reads the count itself rather than trusting the caller.
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(OLD, 'an older notebook');
    const rec = await v.create('preformulation', { test: 'Partition coefficient', result: 'log P -1.3' }, 'a measurement');

    const removed = await removeEmpty(v, ['preformulation']);
    expect(removed, 'nothing was removed').toBe(0);
    expect(v.schema('preformulation'), 'the section is still there').toBeTruthy();
    expect(v.get(rec.id), 'and so is the measurement').toBeTruthy();
  });

  it('goes quietly when it is empty, and one undo brings it back', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(OLD, 'an older notebook');
    expect(await removeEmpty(v, ['preformulation'])).toBe(1);
    expect(v.schema('preformulation')).toBeFalsy();
    await v.undo();
    expect(v.schema('preformulation'), 'undo puts it back').toBeTruthy();
  });
});

describe('the partition coefficient, in its new home', () => {
  const ph = () => templateLibrary().find((s) => s.id === 'pre-ph')!;

  it('is asked for in the pH profile and nowhere else', () => {
    const asks = templateLibrary().filter((s) => s.fields.some((f) => /^log[PD]/.test(f.id)));
    expect(asks.map((s) => s.id)).toEqual(['pre-ph']);
  });

  it('asks for the free base and for what is actually in the bottle', () => {
    const ids = ph().fields.map((f) => f.id);
    // log P is the molecule; log D is the molecule at your pH. For a base
    // they are different numbers, and only one of them predicts absorption.
    expect(ids).toContain('logP');
    expect(ids).toContain('logDCurve');
    const curve = ph().fields.find((f) => f.id === 'logDCurve')!;
    expect(curve.type).toBe('series');
    expect(curve.xLabel).toBe('pH');
  });

  it('makes you say how the number was obtained', () => {
    // Shake-flask, HPLC and a calculated value do not agree, and a reader
    // cannot tell them apart from the number alone.
    const m = ph().fields.find((f) => f.id === 'partitionMethod')!;
    expect(m.type).toBe('select');
    expect(m.options).toEqual(
      expect.arrayContaining(['Shake-flask, octanol/water', 'HPLC retention', 'Calculated', 'Taken from the literature']),
    );
    // A literature value needs a paper, not a remembered figure.
    expect(m.help).toMatch(/references/i);
  });

  it('asserts no partition value of its own', () => {
    // The app must never put a number in the student's thesis that it cannot
    // source. The help says what to EXPECT of a hydrophilic base; it does
    // not state a log P for sumatriptan as though it had read it somewhere.
    const text = ph()
      .fields.filter((f) => /^log[PD]|^partition/.test(f.id))
      .map((f) => `${f.label} ${f.help ?? ''}`)
      .join(' ');
    expect(text).not.toMatch(/log ?P (?:is|of|=)\s*-?\d/i);
    expect(text).toMatch(/hydrophilic base/i);
  });

  it('says why the drug needs an enhancer, which is the point of measuring it', () => {
    const text = ph().fields.map((f) => f.help ?? '').join(' ');
    expect(text).toMatch(/DDM|enhancer/);
    // And the section's own description tells you the trade-off, because a
    // basic drug's best solubility and best permeation are at opposite ends.
    expect(ph().description).toMatch(/dissolves the most drug is usually the pH that lets the least of it cross/i);
  });
});
