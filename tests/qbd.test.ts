import { describe, expect, it } from 'vitest';
import { checkCriterion, judge, perSample, ruleText, summarise, usedCriteria, type Criterion } from '../src/calc/qbd';

const gelTemp: Criterion = {
  id: 'c1', attribute: 'Gelation temperature', rule: 'between', min: 28, max: 34, unit: '°C',
  source: 'Nasal in situ gels gel between body and room temperature', critical: true,
};
const content: Criterion = { id: 'c2', attribute: 'Drug content', rule: 'min', min: 95, unit: '%' };
const clear: Criterion = { id: 'c3', attribute: 'Appearance', rule: 'contains', text: 'clear' };

describe('judging one value', () => {
  it('handles the range, minimum and maximum rules', () => {
    expect(judge(gelTemp, 32)).toBe('pass');
    expect(judge(gelTemp, 26)).toBe('fail');
    expect(judge(content, 94.8)).toBe('fail');
    expect(judge(content, 99.2)).toBe('pass');
    expect(judge({ id: 'x', attribute: 'pH', rule: 'max', max: 7 }, 6.4)).toBe('pass');
  });
  it('handles text rules', () => {
    expect(judge(clear, 'Clear, colourless gel')).toBe('pass');
    expect(judge(clear, 'Slightly turbid')).toBe('fail');
  });
  it('says "unknown" when there is no result or no target', () => {
    expect(judge(gelTemp, null)).toBe('unknown');
    expect(judge({ id: 'x', attribute: 'y', rule: 'none' }, 5)).toBe('unknown');
    expect(judge(gelTemp, 'not a number')).toBe('unknown');
  });
  it('writes the target in words', () => {
    expect(ruleText(gelTemp)).toBe('28 to 34 °C');
    expect(ruleText(content)).toBe('at least 95 %');
    expect(ruleText(clear)).toBe('mentions “clear”');
  });
});

describe('checking batches against a criterion', () => {
  const samples = [
    { id: 'f1', label: 'F1', value: 26 },
    { id: 'f2', label: 'F2', value: 32 },
    { id: 'f3', label: 'F3', value: null },
  ];
  it('counts passes, fails and missing results', () => {
    const r = checkCriterion(gelTemp, samples);
    expect([r.pass, r.fail, r.unknown]).toEqual([1, 1, 1]);
    expect(r.verdict).toBe('fail');
  });
  it('passes only when nothing fails', () => {
    expect(checkCriterion(gelTemp, [{ id: 'f2', label: 'F2', value: 32 }]).verdict).toBe('pass');
    expect(checkCriterion(gelTemp, [{ id: 'f3', label: 'F3', value: null }]).verdict).toBe('unknown');
  });
  it('summarises a whole criteria list, flagging critical failures', () => {
    const results = [checkCriterion(gelTemp, samples), checkCriterion(content, [{ id: 'f2', label: 'F2', value: 99 }])];
    expect(summarise(results)).toEqual({ pass: 1, fail: 1, unknown: 0, criticalFail: 1, met: 1, total: 2 });
  });
  it('shows how each batch did', () => {
    const results = [checkCriterion(gelTemp, samples), checkCriterion(content, samples.map((s) => ({ ...s, value: 97 })))];
    const rows = perSample(results);
    expect(rows.find((r) => r.label === 'F2')).toEqual({ id: 'f2', label: 'F2', pass: 2, fail: 0, unknown: 0 });
    expect(rows.find((r) => r.label === 'F1')).toEqual({ id: 'f1', label: 'F1', pass: 1, fail: 1, unknown: 0 });
  });
  it('ignores rows with no attribute name', () => {
    expect(usedCriteria({ type: 'criteria', rows: [gelTemp, { id: 'z', attribute: '  ', rule: 'none' }] })).toHaveLength(1);
  });
});
