import { describe, expect, it } from 'vitest';
import { KNOWLEDGE, checkNumber, historyStats, knowledgeFor, rangeText, worst } from '../src/core/checking';
import type { Criterion } from '../src/calc/qbd';
import type { FieldDef } from '../src/core/types';

const ph: FieldDef = { id: 'ph', label: 'pH', type: 'number' };
const gelTemp: FieldDef = { id: 'gelTemp', label: 'Gelation temperature', type: 'number', unit: '°C' };
const released: FieldDef = { id: 'rel', label: 'Drug released', type: 'number', unit: '%' };
const osmo: FieldDef = { id: 'osm', label: 'Osmolality', type: 'number', unit: 'mOsm/kg' };
const free: FieldDef = { id: 'x', label: 'Operator initials', type: 'number' };

describe('what the app knows about a measurement', () => {
  it('recognises the measurements this thesis makes', () => {
    expect(knowledgeFor(ph)?.id).toBe('ph');
    expect(knowledgeFor(gelTemp)?.id).toBe('gel-temp');
    expect(knowledgeFor(released)?.id).toBe('percent');
    expect(knowledgeFor(osmo)?.id).toBe('osmolality');
  });
  it('says nothing about a field it knows nothing about', () => {
    expect(knowledgeFor(free)).toBeUndefined();
    expect(checkNumber({ field: free, value: 99999 })).toEqual([]);
  });
  it('every rule it knows has a possible or a usual range', () => {
    for (const k of KNOWLEDGE) expect(k.possible ?? k.usual).toBeTruthy();
  });
});

describe('writing a range the way a person would', () => {
  it('names both ends once, with the unit', () => {
    expect(rangeText({ min: 28, max: 34 }, '°C')).toBe('28 to 34 °C');
    expect(rangeText({ min: 0 }, '%')).toBe('at least 0 %');
    expect(rangeText({ max: 14 })).toBe('at most 14');
    expect(rangeText({})).toBe('');
  });
});

describe('numbers that cannot be real', () => {
  it('catches a pH of 64', () => {
    const c = checkNumber({ field: ph, value: 64 });
    expect(c[0].level).toBe('warn');
    expect(c[0].because).toBe('impossible');
    expect(c[0].text).toMatch(/decimal point/);
    expect(c[0].text).toMatch(/0 to 14/);
  });
  it('catches a negative percentage of drug released', () => {
    expect(checkNumber({ field: released, value: -40 })[0].because).toBe('impossible');
  });
  it('says nothing about an ordinary value', () => {
    expect(checkNumber({ field: ph, value: 6.4 })).toEqual([]);
    expect(checkNumber({ field: gelTemp, value: 32.5 })).toEqual([]);
    expect(checkNumber({ field: released, value: 98.2 })).toEqual([]);
  });
});

describe('numbers that are possible but surprising', () => {
  it('notices a pH that is possible but strange for the nose', () => {
    const c = checkNumber({ field: ph, value: 9.2 });
    expect(c).toHaveLength(1);
    expect(c[0].level).toBe('notice');
    expect(c[0].text).toMatch(/4\.5/);
  });
  it('notices a gel that sets at room temperature', () => {
    const c = checkNumber({ field: gelTemp, value: 21 });
    expect(c[0].level).toBe('notice');
    expect(c[0].text).toMatch(/32/);
  });
  it('lets a slightly-over-100 % recovery through with only a notice', () => {
    expect(checkNumber({ field: released, value: 102 })).toEqual([]);
    expect(checkNumber({ field: released, value: 118 })[0].level).toBe('notice');
  });
  it('does not repeat itself when a value is impossible', () => {
    const c = checkNumber({ field: ph, value: 64 });
    expect(c.filter((x) => x.because === 'unusual')).toHaveLength(0);
  });
});

describe('your own acceptance criteria', () => {
  const target: Criterion = {
    id: 'c1',
    attribute: 'Gelation temperature',
    rule: 'between',
    min: 28,
    max: 34,
    unit: '°C',
    critical: true,
  };
  it('warns when a value misses the target you set', () => {
    const c = checkNumber({ field: gelTemp, value: 36, targets: [target] });
    expect(c[0].level).toBe('warn');
    expect(c[0].because).toBe('target');
    expect(c[0].text).toMatch(/28 to 34/);
    expect(c[0].text).toMatch(/critical/);
  });
  it('says nothing when the target is met', () => {
    expect(checkNumber({ field: gelTemp, value: 32, targets: [target] })).toEqual([]);
  });
});

describe('comparing with your last few entries', () => {
  const history = [32.1, 31.8, 32.4, 32.0, 31.9];

  it('spots a misplaced decimal point', () => {
    const c = checkNumber({ field: gelTemp, value: 3.2, history });
    expect(c.some((x) => x.because === 'history' && /decimal point/.test(x.text))).toBe(true);
  });
  it('spots one zero too many, and says so in plain words', () => {
    const c = checkNumber({ field: gelTemp, value: 320, history });
    const h = c.find((x) => x.because === 'history')!;
    expect(h.text).toMatch(/ten times/);
    expect(h.text).toMatch(/decimal point/);
  });

  it('says "a tenth of" rather than a fraction', () => {
    const c = checkNumber({ field: gelTemp, value: 3.2, history });
    expect(c.find((x) => x.because === 'history')!.text).toMatch(/a tenth of/);
  });
  it('notices a value far outside the spread of the others', () => {
    const c = checkNumber({ field: gelTemp, value: 37.5, history });
    expect(c.some((x) => x.because === 'history' && /last 5 entries/.test(x.text))).toBe(true);
  });
  it('says nothing about a value in line with the others', () => {
    expect(checkNumber({ field: gelTemp, value: 32.2, history })).toEqual([]);
  });
  it('needs at least three earlier values before it compares', () => {
    const c = checkNumber({ field: gelTemp, value: 3.2, history: [32.1, 31.8] });
    expect(c.some((x) => x.because === 'history')).toBe(false);
    expect(historyStats([1, 2])).toBeNull();
    expect(historyStats([1, 2, 3])?.n).toBe(3);
  });
  it('only looks at the last five', () => {
    const c = checkNumber({ field: gelTemp, value: 32.2, history: [...history, 1, 1, 1, 1, 1] });
    expect(c).toEqual([]);
  });
  it('summarises a short history correctly', () => {
    const h = historyStats([2, 4, 6])!;
    expect(h.median).toBe(4);
    expect(h.mean).toBe(4);
    expect(h.min).toBe(2);
    expect(h.max).toBe(6);
    expect(h.sd).toBeCloseTo(2, 6);
  });
});

describe('putting it together', () => {
  it('reports the strongest thing it found', () => {
    expect(worst([])).toBeNull();
    expect(worst([{ level: 'notice', because: 'unusual', text: '' }])).toBe('notice');
    expect(
      worst([
        { level: 'notice', because: 'unusual', text: '' },
        { level: 'warn', because: 'target', text: '' },
      ]),
    ).toBe('warn');
  });
  it('can say several things at once about one number', () => {
    const target: Criterion = { id: 'c', attribute: 'pH', rule: 'between', min: 5.5, max: 6.5 };
    const c = checkNumber({ field: ph, value: 9.2, targets: [target], history: [6.1, 6.2, 6.0, 6.15, 6.05] });
    expect(c.length).toBeGreaterThanOrEqual(2);
    expect(c.map((x) => x.because)).toContain('target');
  });
});
