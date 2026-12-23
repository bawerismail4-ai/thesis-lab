import { describe, expect, it } from 'vitest';
import {
  checkDraft,
  draftSummary,
  isRoundingOf,
  numbersInDraft,
  type RecordedValue,
} from '../src/calc/draftCheck';

const rec = (value: number, where: string, unit?: string): RecordedValue => ({
  value,
  unit,
  where,
  recordId: 'r1',
  fieldId: 'f1',
  kind: 'mean',
});

describe('pulling numbers out of prose', () => {
  it('finds a number and the unit written after it', () => {
    const [n] = numbersInDraft('The gelation temperature was 32.4 °C.');
    expect(n.value).toBe(32.4);
    expect(n.unit).toBe('°C');
    expect(n.decimals).toBe(1);
  });

  it('keeps the number exactly as written', () => {
    // 0.50 claims two decimals; reporting it back as 0.5 would lose that.
    const [n] = numbersInDraft('Gellan gum was used at 0.50 % w/v.');
    expect(n.text).toBe('0.50');
    expect(n.decimals).toBe(2);
  });

  it('keeps the sentence, so the student can find it', () => {
    const [n] = numbersInDraft('First. The viscosity was 240 mPa·s at 25 °C. Last.');
    expect(n.context).toBe('The viscosity was 240 mPa·s at 25 °C.');
  });

  it('does not treat an English word after a number as a unit', () => {
    const [n] = numbersInDraft('A total of 12.5 and some more.');
    expect(n.unit).toBeUndefined();
  });

  it('ignores the app\u2019s own citation and figure markers', () => {
    // [[fig: 1]] carries a 1 that is not data.
    const ns = numbersInDraft('As shown [[fig: 12]] and [[cite: gellan 2019]], it gelled at 32.4 °C.');
    expect(ns.map((n) => n.value)).toEqual([32.4]);
  });

  it('reads scientific notation', () => {
    const ns = numbersInDraft('The flux was 1.2e-3 mg/cm²/h.');
    expect(ns[0].value).toBeCloseTo(0.0012, 12);
  });
});

describe('numbers not worth checking', () => {
  it('leaves figure, table and chapter numbers alone', () => {
    const checks = checkDraft('See Figure 4 and Table 12 in Chapter 3.', [rec(4, 'something')]);
    expect(checks).toHaveLength(0);
  });

  it('leaves years alone', () => {
    expect(checkDraft('Reported in 2019 by the same group.', [rec(2019, 'x')])).toHaveLength(0);
  });

  it('leaves small whole numbers in prose alone', () => {
    // "the three batches" must not become a finding.
    expect(checkDraft('All 3 batches gelled.', [rec(3, 'x')])).toHaveLength(0);
  });

  it('but does check a small whole number that carries a unit', () => {
    const checks = checkDraft('The dose was 5 mg.', [rec(5, 'the dose', 'mg')]);
    expect(checks).toHaveLength(1);
    expect(checks[0].state).toBe('found');
  });
});

describe('checking a chapter against the notebook', () => {
  it('confirms a number that matches', () => {
    const c = checkDraft('Gelation occurred at 32.4 °C.', [
      rec(32.4, 'the mean gelation temperature of F3', '°C'),
    ]);
    expect(c[0].state).toBe('found');
    expect(c[0].message).toMatch(/Matches the mean gelation temperature of F3/);
  });

  it('accepts a number written rounded', () => {
    // "about 33 °C" for 32.9 is correct English, not an error.
    const c = checkDraft('Gelation occurred at 33 °C.', [rec(32.9, 'the mean', '°C')]);
    expect(c[0].state).toBe('found');
    expect(c[0].message).toMatch(/rounded as written/);
  });

  it('catches the number that drifted between drafts', () => {
    // The whole point: written in March, remade in May, chapter never updated.
    const c = checkDraft('Gelation occurred at 32.4 °C.', [rec(32.9, 'the mean for F3', '°C')]);
    expect(c[0].state).toBe('drifted');
    expect(c[0].message).toMatch(/chapter says 32\.4 °C/);
    expect(c[0].message).toMatch(/the mean for F3 is 32\.9 °C/);
    expect(c[0].message).toMatch(/written before the data changed/);
  });

  it('says plainly that a number from the literature cannot be checked', () => {
    const c = checkDraft('Others reported 145.8 mPa·s.', [rec(32.9, 'the mean', '°C')]);
    expect(c[0].state).toBe('unmatched');
    expect(c[0].message).toMatch(/not in your recorded data/);
    expect(c[0].message).toMatch(/That is often fine/);
  });

  it('prefers a recorded value whose unit agrees', () => {
    const c = checkDraft('The pH was 6.40.', [
      rec(6.38, 'the viscosity', 'Pa·s'),
      rec(6.4, 'the mean pH', ''),
    ]);
    expect(c[0].match?.where).toBe('the mean pH');
    expect(c[0].state).toBe('found');
  });

  it('says so when there is nothing recorded yet', () => {
    const c = checkDraft('Gelation occurred at 32.4 °C.', []);
    expect(c[0].state).toBe('unchecked');
    expect(c[0].message).toMatch(/Nothing has been recorded yet/);
  });

  it('will not pair two numbers that are merely in the same range', () => {
    // 5 % apart is the limit; 240 and 180 are different measurements.
    const c = checkDraft('The viscosity was 240 mPa·s.', [rec(180, 'the mean', 'mPa·s')]);
    expect(c[0].state).toBe('unmatched');
  });
});

describe('rounding', () => {
  it('counts a number written to the precision it claims', () => {
    expect(isRoundingOf({ value: 33, text: '33', decimals: 0, index: 0, context: '' }, 32.9)).toBe(true);
    expect(isRoundingOf({ value: 32.4, text: '32.4', decimals: 1, index: 0, context: '' }, 32.9)).toBe(false);
    expect(isRoundingOf({ value: 32.9, text: '32.9', decimals: 1, index: 0, context: '' }, 32.9)).toBe(true);
  });
});

describe('the one-line summary', () => {
  it('leads with what is wrong', () => {
    const c = checkDraft('It was 32.4 °C, not 99.9 mPa·s, and 6.4 was the pH.', [
      rec(32.9, 'the mean', '°C'),
      rec(6.4, 'the pH'),
    ]);
    const s = draftSummary(c);
    expect(s).toMatch(/^1 number does not match the data/);
    expect(s).toMatch(/1 match/);
    expect(s).toMatch(/1 could not be checked/);
  });

  it('says there is nothing to check when there is not', () => {
    expect(draftSummary([])).toMatch(/No numbers/);
  });
});

describe('quoting the sentence back', () => {
  it('does not end the sentence at a decimal point', () => {
    // "...was 32." would look like the app had misread the number.
    const [n] = numbersInDraft('The melting point was 32.4 °C overall.');
    expect(n.context).toBe('The melting point was 32.4 °C overall.');
  });

  it('does not start the sentence inside a number either', () => {
    const ns = numbersInDraft('It was 32.4 °C, against a literature value of 165.0 °C.');
    expect(ns[1].context).toBe('It was 32.4 °C, against a literature value of 165.0 °C.');
  });

  it('still ends a sentence at a full stop followed by a space', () => {
    const [n] = numbersInDraft('The first. It was 32.4 °C. The last.');
    expect(n.context).toBe('It was 32.4 °C.');
  });
});

describe('choosing which recorded value a chapter meant', () => {
  it('prefers the mean over one reading out of the set', () => {
    // A chapter quotes the mean; being told it disagrees with reading #2 is
    // confusing and usually wrong.
    const c = checkDraft('The melting point was 32.4 °C.', [
      { value: 32.8, where: 'a reading', recordId: 'r', fieldId: 'f', kind: 'reading', unit: '°C' },
      { value: 32.9, where: 'the mean', recordId: 'r', fieldId: 'f', kind: 'mean', unit: '°C' },
    ]);
    expect(c[0].match?.where).toBe('the mean');
  });

  it('still takes a reading when no mean is anywhere near', () => {
    const c = checkDraft('The melting point was 32.8 °C.', [
      { value: 32.8, where: 'a reading', recordId: 'r', fieldId: 'f', kind: 'reading', unit: '°C' },
      { value: 99, where: 'a distant mean', recordId: 'r', fieldId: 'f', kind: 'mean', unit: '°C' },
    ]);
    expect(c[0].match?.where).toBe('a reading');
    expect(c[0].state).toBe('found');
  });
});
