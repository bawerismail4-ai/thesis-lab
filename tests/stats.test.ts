import { describe, expect, it } from 'vitest';
import { fmt, mean, meanSdText, rsd, sd, sem, summarize } from '../src/calc/stats';

describe('descriptive statistics', () => {
  it('mean of replicate pH readings', () => {
    expect(mean([6.1, 6.2, 6.3])).toBeCloseTo(6.2, 10);
  });

  it('sample SD (n − 1) matches textbook value', () => {
    // Classic example: 2,4,4,4,5,5,7,9 → sample SD = 2.138
    expect(sd([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.13809, 4);
  });

  it('SD of triplicate drug content', () => {
    // 98.2, 99.1, 97.6 → mean 98.3, SD 0.7550
    expect(mean([98.2, 99.1, 97.6])).toBeCloseTo(98.3, 10);
    expect(sd([98.2, 99.1, 97.6])).toBeCloseTo(0.75498, 4);
  });

  it('RSD and SEM', () => {
    expect(rsd([10, 12, 14])).toBeCloseTo(16.6667, 3);
    expect(sem([10, 12, 14])).toBeCloseTo(1.1547, 4);
  });

  it('ignores empty cells and handles too few values', () => {
    expect(mean([1, NaN, 3])).toBe(2);
    expect(Number.isNaN(sd([5]))).toBe(true);
    expect(Number.isNaN(mean([]))).toBe(true);
    expect(summarize([3, 1, 2])).toMatchObject({ n: 3, min: 1, max: 3, mean: 2, sd: 1 });
  });

  it('formats results for display', () => {
    expect(fmt(6.23456)).toBe('6.235');
    expect(meanSdText([6.1, 6.2, 6.3])).toBe('6.2 ± 0.1 (n = 3)');
    expect(meanSdText([32.5, 33.1, 32.8], '°C')).toBe('32.8 ± 0.3 °C (n = 3)');
    expect(meanSdText([])).toBe('–');
  });
});
