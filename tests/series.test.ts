import { describe, expect, it } from 'vitest';
import { emptySeries, isSeries, maxReplicates, seriesLast, seriesMax, seriesStats } from '../src/calc/series';

const release = [
  { t: 0, v: [0, 0, 0] },
  { t: 1, v: [22.4, 21.8, 23.1] },
  { t: 2, v: [38.9, 40.2, 39.4] },
  { t: 4, v: [61.3, 60.1, 62.5] },
  { t: 8, v: [88.6, 90.2, 89.1] },
];

describe('release / permeation profiles', () => {
  it('gives mean and SD at each time point, in time order', () => {
    const s = seriesStats([...release].reverse());
    expect(s.map((p) => p.t)).toEqual([0, 1, 2, 4, 8]);
    expect(s[1].mean).toBeCloseTo(22.433, 3);
    expect(s[1].sd).toBeCloseTo(0.6506, 4);
    expect(s[4].n).toBe(3);
  });

  it('ignores empty cells and time points with no values', () => {
    const s = seriesStats([
      { t: 0, v: [0, null, null] },
      { t: 1, v: [null, null, null] },
      { t: 2, v: [50, 52] },
      { t: null, v: [99] },
    ]);
    expect(s.map((p) => p.t)).toEqual([0, 2]);
    expect(s[1].n).toBe(2);
    expect(s[1].mean).toBe(51);
  });

  it('finds the highest and the final value', () => {
    expect(seriesMax(release)!.mean).toBeCloseTo(89.3, 6);
    expect(seriesLast(release)!.t).toBe(8);
    expect(seriesMax([])).toBeNull();
    expect(seriesLast(undefined)).toBeNull();
  });

  it('builds and recognises an empty profile', () => {
    const e = emptySeries([0, 1, 2], 3);
    expect(e).toHaveLength(3);
    expect(maxReplicates(e)).toBe(3);
    expect(seriesStats(e)).toHaveLength(0);
    expect(isSeries(e)).toBe(true);
    expect(isSeries([1, 2, 3])).toBe(false);
    expect(isSeries('text')).toBe(false);
  });
});
