import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { buildDraft, readAnswers, saveAnswer, markWritten, checkGuideline } from '../src/thesis/draft';
import { HMU_2023 } from '../src/thesis/guideline';
import { spellSmallNumbers } from '../src/thesis/numbers';
import { hasHole } from '../src/thesis/pen';
import type { SectionSchema } from '../src/core/types';
import type { ScreeningValue } from '../src/calc/preform';
import type { GateValue } from '../src/calc/gate';

const PASS = 'violet kettle maple otter';
const IT = 1000;
let n = 0;
let v: Vault;

const ladder: SectionSchema = {
  id: 'ladder-test',
  name: 'Polymer concentration ladder',
  icon: 'flask',
  order: 10,
  titleField: 'title',
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'grid', label: 'The ladder', type: 'screening' },
  ],
};

const plain: SectionSchema = {
  id: 'plain-test',
  name: 'Viscosity of the final gel',
  icon: 'flask',
  order: 20,
  titleField: 'title',
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'visc', label: 'Apparent viscosity', type: 'number', unit: 'mPa\u00b7s' },
  ],
};

function grid(): ScreeningValue {
  return {
    type: 'screening',
    shape: 'ladder',
    varying: 'Polymer concentration',
    unit: '% w/v',
    columns: [
      { id: 'gel', label: 'Gelation grade', kind: 'grade', scaleId: 'gelation' },
      { id: 'visc', label: 'Viscosity', kind: 'number', unit: 'mPa\u00b7s' },
    ],
    rows: [
      { id: 'r1', label: '0.2 % w/v', obs: { gel: 1, visc: 4.2 } },
      { id: 'r2', label: '0.4 % w/v', obs: { gel: 3, visc: 48.1 } },
      { id: 'r3', label: '0.6 % w/v', obs: { gel: 4, visc: 212 } },
    ],
    rule: { wording: 'Gels on contact', clauses: [{ columnId: 'gel', test: 'atLeast', against: 3 }] },
  };
}

beforeEach(async () => {
  v = new Vault(new ThesisDB(`writer-${++n}`));
  await v.setup(PASS, IT);
  await v.unlock(PASS);
});

describe('writing a thesis from the notebook', () => {
  it('writes nothing at all for work that has not been done', async () => {
    // The single most important property. A paragraph about an experiment
    // with no readings would be fiction, however well it read.
    await v.saveSchema(plain);
    const draft = buildDraft(v);
    expect(draft.placed).toHaveLength(0);
  });

  it('writes a section the moment that one piece of work is finished', async () => {
    await v.saveSchema(ladder);
    await v.saveSchema(plain);
    await v.create('ladder-test', { title: 'Run one', grid: grid() });
    // Nothing recorded in the other section yet.
    const draft = buildDraft(v);
    const units = draft.units.filter((u) => u.passages.length > 0);
    expect(units).toHaveLength(1);
    expect(units[0]!.unit.id).toBe('ladder-test');
    // And it produced both a methods and a results passage.
    expect(draft.placed.map((p) => p.part).sort()).toEqual(['methods', 'results']);
  });

  it('puts methods in chapter two and results in chapter three, as HMU numbers them', async () => {
    // Not three and four. This is the mistake the guideline would have cost.
    await v.saveSchema(ladder);
    await v.create('ladder-test', { title: 'Run one', grid: grid() });
    const draft = buildDraft(v);
    const methods = draft.placed.find((p) => p.part === 'methods')!;
    const results = draft.placed.find((p) => p.part === 'results')!;
    expect(methods.chapter).toBe(2);
    expect(methods.number).toBe('2.1');
    expect(results.chapter).toBe(3);
    expect(results.number).toBe('3.1');
    expect(methods.chapterTitle).toContain('MATERIALS AND METHODS');
  });

  it('reports the real numbers, and only the real numbers', async () => {
    await v.saveSchema(plain);
    await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    await v.create('plain-test', { title: 'Batch B', visc: 51.3 });
    const draft = buildDraft(v);
    const results = draft.placed.find((p) => p.part === 'results')!;
    const text = results.paragraphs.join(' ');
    expect(text).toContain('49.7');  // the mean of the two
    expect(text).toContain('mPa\u00b7s');
    // Nothing invented: no third batch exists anywhere in the prose.
    expect(text).not.toContain('Batch C');
  });

  it('asks a question instead of inventing what the records do not hold', async () => {
    await v.saveSchema(plain);
    await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    const draft = buildDraft(v);
    // The instrument is never in the records, so it is asked for.
    const asked = draft.open.map((g) => g.question).join(' ');
    expect(asked).toMatch(/instrument/i);
    // And the sentence carries a visible hole rather than a plausible lie.
    const methods = draft.placed.find((p) => p.part === 'methods')!;
    expect(hasHole(methods.paragraphs.join(' '))).toBe(true);
  });

  it('completes the sentence once the question is answered', async () => {
    await v.saveSchema(plain);
    await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    const before = buildDraft(v);
    const gap = before.open.find((g) => /instrument/i.test(g.question))!;
    await saveAnswer(v, gap.id, 'a Brookfield DV2T viscometer, spindle 62');

    const after = buildDraft(v);
    const methods = after.placed.find((p) => p.part === 'methods')!.paragraphs.join(' ');
    expect(methods).toContain('Brookfield DV2T viscometer, spindle 62');
    expect(after.open.find((g) => g.id === gap.id)).toBeUndefined();
  });

  it('keeps an answer against the same question across rebuilds', async () => {
    await v.saveSchema(plain);
    await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    const gap = buildDraft(v).open[0]!;
    await saveAnswer(v, gap.id, 'kept');
    // Another entry arrives; the question keeps its identity.
    await v.create('plain-test', { title: 'Batch B', visc: 50 });
    expect(readAnswers(v)[gap.id]).toBe('kept');
    expect(buildDraft(v).open.find((g) => g.id === gap.id)).toBeUndefined();
  });

  it('states the finding of a ladder against its own written rule', async () => {
    await v.saveSchema(ladder);
    await v.create('ladder-test', { title: 'Run one', grid: grid() });
    const results = buildDraft(v).placed.find((p) => p.part === 'results')!;
    const text = results.paragraphs.join(' ');
    // 0.4 and 0.6 pass the rule of grade at least 3; 0.2 does not.
    expect(text).toMatch(/0\.4/);
    expect(text).toMatch(/0\.6/);
  });

  it('makes a table of the grid, titled above it as HMU asks', async () => {
    await v.saveSchema(ladder);
    await v.create('ladder-test', { title: 'Run one', grid: grid() });
    const results = buildDraft(v).placed.find((p) => p.part === 'results')!;
    expect(results.exhibits).toHaveLength(1);
    const t = results.exhibits[0]!;
    expect(t.kind).toBe('table');
    expect(t.label).toBe('Table 3.1');
    expect(t.rows).toHaveLength(3);
    expect(HMU_2023.tableCaption).toBe('above');
  });

  it('notices when the readings change after a passage was written', async () => {
    await v.saveSchema(plain);
    const rec = await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    const first = buildDraft(v);
    const unit = first.units[0]!;
    await markWritten(v, 'plain-test', unit.readiness.fingerprint ?? '');

    // A correction at the bench.
    await v.update(rec, { ...rec.data, visc: 52.4 });
    const after = buildDraft(v);
    expect(after.units[0]!.readiness.state).toBe('stale');
    expect(after.units[0]!.readiness.why).toMatch(/changed/i);
  });

  it('cites nothing when the library is empty, rather than inventing a source', async () => {
    await v.saveSchema(plain);
    await v.create('plain-test', { title: 'Batch A', visc: 48.1 });
    const draft = buildDraft(v);
    expect(draft.references).toHaveLength(0);
  });

  it('checks the guideline rules it can actually count', async () => {
    const checks = checkGuideline(v, HMU_2023);
    const refs = checks.find((c) => /50 references/.test(c.what))!;
    expect(refs.ok).toBe(false);
    expect(refs.clause).toBe('2.9');
  });
});

describe('HMU clause 2.14: numerals one to nine written out', () => {
  it('spells out a count', () => {
    expect(spellSmallNumbers('There were 3 batches.')).toBe('There were three batches.');
  });

  it('leaves a measurement as a numeral', () => {
    // "five mL" is not how any scientific writing sets out a quantity, and
    // the same guideline asks for results as absolute numbers with units.
    expect(spellSmallNumbers('A 5 mL sample was taken.')).toBe('A 5 mL sample was taken.');
    expect(spellSmallNumbers('Held at 4 °C.')).toBe('Held at 4 °C.');
    expect(spellSmallNumbers('A 2 h hold.')).toBe('A 2 h hold.');
  });

  it('never breaks a decimal apart', () => {
    // This produced "0.four", which a spell checker would not catch and an
    // examiner would.
    expect(spellSmallNumbers('0.4 % w/v')).toBe('0.4 % w/v');
    expect(spellSmallNumbers('from 0.2 to 0.6 % w/v')).toBe('from 0.2 to 0.6 % w/v');
    expect(spellSmallNumbers('a mean of 6.58')).toBe('a mean of 6.58');
  });

  it('spells a bare count range, but leaves one with units', () => {
    // The rule is about numerals in the text, so a count is spelled.
    expect(spellSmallNumbers('from 1 to 9 levels')).toBe('from one to nine levels');
    // A quantity keeps its numeral, whichever end of the range it is.
    expect(spellSmallNumbers('from 2 h to 6 h')).toBe('from 2 h to 6 h');
  });

  it('leaves numbers that name something', () => {
    expect(spellSmallNumbers('shown in Table 3.1')).toBe('shown in Table 3.1');
    expect(spellSmallNumbers('at pH 6')).toBe('at pH 6');
    expect(spellSmallNumbers('grade 3 or above')).toBe('grade 3 or above');
    expect(spellSmallNumbers('(n = 3)')).toBe('(n = 3)');
  });

  it('leaves numbers above nine alone', () => {
    expect(spellSmallNumbers('There were 12 batches.')).toBe('There were 12 batches.');
  });

  it('capitalises one that opens a sentence', () => {
    expect(spellSmallNumbers('3 batches were made.')).toBe('Three batches were made.');
  });
});

describe('the writer is chosen by the shape of the data, not by the name', () => {
  it('uses the calibration writer wherever there is a curve', async () => {
    await v.saveSchema({
      id: 'any-curve', name: 'Assay calibration in buffer', icon: 'flask', order: 5, titleField: 'title',
      fields: [ { id: 'title', label: 'Title', type: 'text' }, { id: 'cal', label: 'The curve', type: 'calibration' } ],
    } as SectionSchema);
    await v.create('any-curve', {
      title: 'Curve one',
      cal: {
        type: 'calibration', medium: 'phosphate buffer pH 6.4', lambda: 282, unit: 'µg/mL',
        points: [
          { conc: 2, readings: [0.104, 0.102] },
          { conc: 5, readings: [0.252, 0.249] },
          { conc: 10, readings: [0.503, 0.498] },
          { conc: 20, readings: [1.001, 0.997] },
        ],
        placebo: null, analyte: null, limits: { r2: 0.999, backCalculation: 2 },
      },
    });
    const draft = buildDraft(v);
    const results = draft.placed.find((p) => p.part === 'results')!.paragraphs.join(' ');
    // The things a validation report must state, all from the app's own fit.
    expect(results).toMatch(/coefficient of determination/i);
    expect(results).toMatch(/limit of detection/i);
    expect(results).toMatch(/limit of quantification/i);
    const methods = draft.placed.find((p) => p.part === 'methods')!.paragraphs.join(' ');
    expect(methods).toContain('282');
    expect(methods).toContain('phosphate buffer pH 6.4');
    // Fitted on every reading, not on the means - stated, because it matters.
    expect(methods).toMatch(/all 8 individual readings|rather than to the means/);
  });

  it('reports a rejected candidate, not only the survivors', async () => {
    await v.saveSchema({
      id: 'any-gate', name: 'Screening decision', icon: 'flask', order: 6, titleField: 'title',
      fields: [ { id: 'title', label: 'Title', type: 'text' }, { id: 'g', label: 'Gate', type: 'gate' } ],
    } as SectionSchema);
    await v.create('any-gate', {
      title: 'F1',
      g: {
        type: 'gate', candidate: 'F1',
        rows: [
          { id: 'a', attribute: 'Gelation on contact', level: 'critical', rule: 'min', min: 3, value: 4 },
          { id: 'b', attribute: 'Shot weight', level: 'high', rule: 'range', min: 90, max: 110, value: 101, unit: 'mg' },
        ],
      } as unknown as GateValue,
    });
    await v.create('any-gate', {
      title: 'F2',
      g: {
        type: 'gate', candidate: 'F2',
        rows: [
          { id: 'a', attribute: 'Gelation on contact', level: 'critical', rule: 'min', min: 3, value: 1 },
          { id: 'b', attribute: 'Shot weight', level: 'high', rule: 'range', min: 90, max: 110, value: 99, unit: 'mg' },
        ],
      } as unknown as GateValue,
    });
    const results = buildDraft(v).placed.find((p) => p.part === 'results')!.paragraphs.join(' ');
    // Both appear, and the failure names the attribute that caused it.
    expect(results).toContain('F1');
    expect(results).toContain('F2');
    expect(results).toMatch(/not carried forward/);
    expect(results).toMatch(/Gelation on contact/);
  });

  it('writes something for a plain section nobody designed a writer for', async () => {
    // The floor: a section invented later still gets written.
    await v.saveSchema({
      id: 'invented-later', name: 'Something nobody planned for', icon: 'flask', order: 7, titleField: 'title',
      fields: [ { id: 'title', label: 'Title', type: 'text' }, { id: 'x', label: 'Some measurement', type: 'number', unit: 'kPa' } ],
    } as SectionSchema);
    await v.create('invented-later', { title: 'One', x: 12 });
    const draft = buildDraft(v);
    expect(draft.placed.filter((p) => p.heading === 'Something nobody planned for')).toHaveLength(2);
    expect(draft.placed.find((p) => p.part === 'results')!.paragraphs.join(' ')).toContain('kPa');
  });

  it('covers every section that has entries, leaving none out', async () => {
    for (const id of ['s1', 's2', 's3']) {
      await v.saveSchema({
        id, name: `Section ${id}`, icon: 'flask', order: 1, titleField: 'title',
        fields: [ { id: 'title', label: 'Title', type: 'text' }, { id: 'n', label: 'Reading', type: 'number' } ],
      } as SectionSchema);
      await v.create(id, { title: 'x', n: 1 });
    }
    const draft = buildDraft(v);
    const written = new Set(draft.placed.map((p) => p.unitId));
    expect(written.has('s1')).toBe(true);
    expect(written.has('s2')).toBe(true);
    expect(written.has('s3')).toBe(true);
  });
});
