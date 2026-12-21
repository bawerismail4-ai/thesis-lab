import { describe, it, expect } from 'vitest';
import {
  addDeviation,
  allDeviations,
  deviationCount,
  deviationRows,
  deviationText,
  deviationsOf,
  editUsedStep,
  mattering,
  newDeviation,
  removeDeviation,
  updateDeviation,
  IMPACT_WORDS,
  type Deviation,
} from '../src/core/deviations';
import { stepsText, type StepsValue } from '../src/calc/steps';
import type { Vault } from '../src/core/vault';
import type { Rec, SectionSchema } from '../src/core/types';

const T0 = 1_700_000_000_000;

const steps = (): StepsValue => ({
  type: 'steps',
  rows: [
    { text: 'Hydrate the gellan at 90 °C' },
    { text: '' }, // a blank row the editor keeps
    { text: 'Cool to 40 °C and add the drug' },
    { text: '' },
  ],
});

const dev = (text: string, extra: Partial<Deviation> = {}) => newDeviation(text, extra, T0);

describe('writing down what was done differently', () => {
  it('puts it on the right step, counting blank rows out', () => {
    const v = addDeviation(steps(), 1, dev('Cooled to 45 °C, not 40'));
    // The second *used* step is row 2 of the stored rows.
    expect(v.rows[0].deviations).toBeUndefined();
    expect(v.rows[2].deviations).toHaveLength(1);
    expect(v.rows[2].deviations?.[0].text).toBe('Cooled to 45 °C, not 40');
  });

  it('keeps more than one on the same step', () => {
    let v = addDeviation(steps(), 0, dev('Bath read 92 °C'));
    v = addDeviation(v, 0, dev('Used lot B'));
    expect(deviationCount(v)).toBe(2);
  });

  it('counts them all across the procedure', () => {
    let v = addDeviation(steps(), 0, dev('a'));
    v = addDeviation(v, 1, dev('b'));
    expect(deviationCount(v)).toBe(2);
    expect(deviationCount(steps())).toBe(0);
    expect(deviationCount(null)).toBe(0);
  });

  it('changes one without touching the others', () => {
    let v = addDeviation(steps(), 0, dev('first'));
    const second = dev('second');
    v = addDeviation(v, 0, second);
    v = updateDeviation(v, 0, { ...second, text: 'second, corrected' });
    expect(v.rows[0].deviations?.map((d) => d.text)).toEqual(['first', 'second, corrected']);
  });

  it('takes one away', () => {
    const d = dev('a mistake');
    let v = addDeviation(steps(), 0, d);
    v = removeDeviation(v, 0, d.id);
    expect(deviationCount(v)).toBe(0);
  });

  it('gives each one its own id', () => {
    expect(dev('a').id).not.toBe(dev('a').id);
  });

  it('starts at “might affect the result”, the honest default', () => {
    expect(dev('x').impact).toBe('maybe');
  });
});

describe('editing a step by its number on screen', () => {
  it('ignores blank rows when counting', () => {
    const v = editUsedStep(steps(), 1, (s) => ({ ...s, done: true }));
    expect(v.rows[2].done).toBe(true);
    expect(v.rows[0].done).toBeUndefined();
  });
});

describe('putting it in words', () => {
  it('reads as a sentence', () => {
    expect(deviationText(dev('Cooled to 45 °C', { sample: 'F3', why: 'the bath overshot' }))).toBe(
      'Cooled to 45 °C — on F3 — because the bath overshot',
    );
  });

  it('says when it was judged to matter', () => {
    expect(deviationText(dev('Left overnight', { impact: 'yes' }))).toContain('does affect the result');
    // "might affect" is the default, so it is not repeated in every line.
    expect(deviationText(dev('Left overnight'))).toBe('Left overnight');
  });

  it('lists them with the step they belong to', () => {
    let v = addDeviation(steps(), 0, dev('a'));
    v = addDeviation(v, 1, dev('b'));
    expect(deviationsOf(v).map((d) => [d.step, d.stepText])).toEqual([
      [1, 'Hydrate the gellan at 90 °C'],
      [2, 'Cool to 40 °C and add the drug'],
    ]);
  });
});

describe('the search finds them', () => {
  it('includes the difference in the text the search reads', () => {
    const v = addDeviation(steps(), 0, dev('Bath read 92 °C', { sample: 'F3', why: 'the thermostat drifts' }));
    const text = stepsText(v);
    expect(text).toContain('done differently: Bath read 92 °C');
    expect(text).toContain('on F3');
    expect(text).toContain('because the thermostat drifts');
  });
});

describe('gathering every difference in the app', () => {
  const schema: SectionSchema = {
    id: 'procs',
    name: 'Procedures',
    icon: '📋',
    titleField: 'title',
    order: 1,
    fields: [
      { id: 'title', label: 'Title', type: 'text' },
      { id: 'steps', label: 'Steps', type: 'steps' },
    ],
  };

  const fakeVault = (recs: Rec[]) =>
    ({
      schemas: () => [schema],
      schema: (id: string) => (id === 'procs' ? schema : undefined),
      list: (col: string) => recs.filter((r) => r.col === col),
      get: (id: string) => recs.find((r) => r.id === id),
    }) as unknown as Vault;

  const procedure = (id: string, title: string, value: StepsValue): Rec => ({
    id,
    col: 'procs',
    createdAt: T0,
    updatedAt: T0,
    data: { title, steps: value },
  });

  it('finds them in every procedure, newest first', () => {
    const a = addDeviation(steps(), 0, newDeviation('older', {}, T0));
    const b = addDeviation(steps(), 1, newDeviation('newer', {}, T0 + 1000));
    const found = allDeviations(fakeVault([procedure('r1', 'Gel preparation', a), procedure('r2', 'HPLC assay', b)]));
    expect(found.map((d) => d.dev.text)).toEqual(['newer', 'older']);
    expect(found[0].procedure).toBe('HPLC assay');
    expect(found[0].step).toBe(2);
    expect(found[0].col).toBe('procs');
    expect(found[0].recId).toBe('r2');
  });

  it('finds none when nothing was done differently', () => {
    expect(allDeviations(fakeVault([procedure('r1', 'Gel preparation', steps())]))).toEqual([]);
  });

  it('picks out the ones that were said to matter', () => {
    const v = addDeviation(
      addDeviation(steps(), 0, newDeviation('small', { impact: 'none' }, T0)),
      1,
      newDeviation('big', { impact: 'yes' }, T0),
    );
    const found = allDeviations(fakeVault([procedure('r1', 'Gel preparation', v)]));
    expect(mattering(found).map((d) => d.dev.text)).toEqual(['big']);
  });

  it('makes rows for the printed table', () => {
    const v = addDeviation(steps(), 0, newDeviation('Bath read 92 °C', { sample: 'F3', impact: 'yes' }, T0));
    const rows = deviationRows(allDeviations(fakeVault([procedure('r1', 'Gel preparation', v)])), () => '21 Dec 2026');
    expect(rows).toEqual([
      ['21 Dec 2026', 'Gel preparation · step 1', 'F3', 'Bath read 92 °C — on F3 — (does affect the result)', IMPACT_WORDS.yes],
    ]);
  });
});
