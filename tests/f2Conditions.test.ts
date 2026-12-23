import { describe, expect, it } from 'vitest';
import { judgeF2, type Condition } from '../src/calc/f2Conditions';

const find = (cs: Condition[], name: string) => cs.find((c) => c.name === name)!;

const twelve = (n: number) => Array(n).fill(12);
const good = {
  reference: [20, 45, 65, 80],
  test: [18, 42, 62, 78],
  times: [10, 20, 30, 45],
  referenceCounts: twelve(4),
  testCounts: twelve(4),
  referenceRsd: [12, 6, 5, 4],
  testRsd: [15, 7, 6, 5],
  referenceBatches: 3,
  testBatches: 3,
  pointsUsed: 4,
};

describe('an f2 that meets every condition', () => {
  const v = judgeF2(good);

  it('says so plainly', () => {
    expect(v.usable).toBe(true);
    expect(v.headline).toMatch(/Every condition the guidance puts on f2 is met/);
  });

  it('marks each condition met, and says where it comes from', () => {
    expect(find(v.conditions, 'Twelve units per profile').state).toBe('met');
    expect(find(v.conditions, 'Twelve units per profile').source).toMatch(/FDA/);
    expect(find(v.conditions, 'Spread within the limits').state).toBe('met');
    expect(find(v.conditions, 'The same sampling times').source).toMatch(/EMA/);
  });

  it('writes the sentence to put beside the f2', () => {
    expect(v.sentence).toMatch(/n = 12 units per profile/);
    expect(v.sentence).toMatch(/4 sampling points used/);
    expect(v.sentence).toMatch(/3 independent batches of the reference/);
  });
});

describe('the spread between vessels', () => {
  it('allows 20 % at the first point and 10 % after', () => {
    const v = judgeF2({ ...good, referenceRsd: [19.9, 9.9, 9.9, 9.9] });
    expect(find(v.conditions, 'Spread within the limits').state).toBe('met');
  });

  it('fails a later point over 10 %, and says what usually causes it', () => {
    const v = judgeF2({ ...good, referenceRsd: [12, 14, 5, 4] });
    const c = find(v.conditions, 'Spread within the limits');
    expect(c.state).toBe('failed');
    expect(c.detail).toMatch(/point 2: 14\.0 % against a limit of 10 %/);
    expect(c.detail).toMatch(/coning, a sinker, the sampling position/);
    expect(v.usable).toBe(false);
  });

  it('fails the first point only above 20 %', () => {
    expect(find(judgeF2({ ...good, testRsd: [21, 6, 5, 4] }).conditions, 'Spread within the limits').state)
      .toBe('failed');
    expect(find(judgeF2({ ...good, testRsd: [20, 6, 5, 4] }).conditions, 'Spread within the limits').state)
      .toBe('met');
  });

  it('says it cannot check the spread of profiles typed in as means', () => {
    const v = judgeF2({ ...good, referenceRsd: undefined, testRsd: undefined });
    const c = find(v.conditions, 'Spread within the limits');
    expect(c.state).toBe('unknown');
    expect(c.detail).toMatch(/Pull them from a saved release study/);
    // Unknown is not failure: the f2 is still usable.
    expect(v.usable).toBe(true);
  });
});

describe('twelve units', () => {
  it('does not refuse six, but says what has to be written', () => {
    // A nasal gel is not an oral tablet; three or six units is normal and the
    // app should say so rather than pretend the guidance covers it.
    const v = judgeF2({ ...good, referenceCounts: Array(4).fill(6), testCounts: Array(4).fill(6) });
    const c = find(v.conditions, 'Twelve units per profile');
    expect(c.state).toBe('caution');
    expect(c.detail).toMatch(/The fewest at any point is 6/);
    expect(c.detail).toMatch(/written for immediate-release oral tablets/);
    expect(c.detail).toMatch(/not a mistake/);
    expect(v.usable).toBe(true);
  });

  it('takes the fewest at any point, not the average', () => {
    const v = judgeF2({ ...good, referenceCounts: [12, 12, 3, 12] });
    expect(find(v.conditions, 'Twelve units per profile').detail).toMatch(/fewest at any point is 3/);
  });
});

describe('the shape of the profiles', () => {
  it('fails profiles of different lengths', () => {
    const v = judgeF2({ ...good, reference: [20, 45, 65], pointsUsed: 3 });
    const c = find(v.conditions, 'The same sampling times');
    expect(c.state).toBe('failed');
    expect(c.detail).toMatch(/pairs them point by point/);
    expect(v.usable).toBe(false);
  });

  it('fails fewer than three usable points', () => {
    expect(find(judgeF2({ ...good, pointsUsed: 2 }).conditions, 'At least three points').state)
      .toBe('failed');
  });

  it('explains that extra points above 85 % were dropped for you', () => {
    const v = judgeF2({
      ...good,
      reference: [20, 45, 88, 92, 95],
      test: [18, 42, 86, 91, 94],
      times: [10, 20, 30, 45, 60],
      referenceCounts: twelve(5),
      testCounts: twelve(5),
      referenceRsd: [12, 6, 5, 4, 4],
      testRsd: [15, 7, 6, 5, 5],
      pointsUsed: 3,
    });
    const c = find(v.conditions, 'One point above 85 % at most');
    expect(c.detail).toMatch(/3 points are above 85 %/);
    expect(c.detail).toMatch(/the app has already done/);
    expect(c.state).toBe('met');
  });

  it('says f2 is unnecessary when both release 85 % within fifteen minutes', () => {
    const v = judgeF2({
      ...good,
      reference: [90, 95, 97, 98],
      test: [88, 94, 96, 97],
      times: [15, 30, 45, 60],
    });
    const c = find(v.conditions, 'Is f2 needed at all?');
    expect(c.state).toBe('caution');
    expect(c.detail).toMatch(/f2 is unnecessary/);
  });
});

describe('the condition the guidance does not state', () => {
  it('says an f2 from one batch of each is about those two batches', () => {
    const v = judgeF2({ ...good, referenceBatches: 1, testBatches: 1 });
    expect(v.notAboutFormulations).toMatch(/stands for a single batch/);
    expect(v.notAboutFormulations).toMatch(/more than one independent batch of each/);
    expect(find(v.conditions, 'More than one batch of each').state).toBe('caution');
  });

  it('is satisfied by more than one batch of each', () => {
    expect(judgeF2(good).notAboutFormulations).toBeUndefined();
    expect(find(judgeF2(good).conditions, 'More than one batch of each').state).toBe('met');
  });

  it('asks when it has not been told', () => {
    const v = judgeF2({ ...good, referenceBatches: undefined, testBatches: undefined });
    expect(find(v.conditions, 'More than one batch of each').state).toBe('unknown');
    expect(v.headline).toMatch(/cannot be checked/);
  });
});

describe('the headline', () => {
  it('leads with a failure over a caution', () => {
    const v = judgeF2({ ...good, referenceRsd: [12, 14, 5, 4], referenceBatches: 1, testBatches: 1 });
    expect(v.headline).toMatch(/^1 condition is not met/);
  });

  it('leads with a caution over an unknown', () => {
    const v = judgeF2({ ...good, referenceCounts: Array(4).fill(6), testCounts: Array(4).fill(6) });
    expect(v.headline).toMatch(/needs saying when you report it/);
  });
});

describe('the sentence that goes beside the f2', () => {
  const twelve4 = Array(4).fill(12);
  const base = {
    reference: [20, 45, 65, 80],
    test: [18, 42, 62, 78],
    times: [10, 20, 30, 45],
    referenceCounts: twelve4,
    testCounts: twelve4,
    referenceRsd: [12, 6, 5, 4],
    testRsd: [15, 7, 6, 5],
    referenceBatches: 3,
    testBatches: 3,
    pointsUsed: 4,
  };

  it('reads as English, not as a list of condition names', () => {
    const v = judgeF2({ ...base, referenceBatches: 1, testBatches: 1 });
    expect(v.sentence).toMatch(
      /State where this is reported: a single batch of each, so this compares two batches rather than two formulations\.$/,
    );
    // The old failure mode: a condition's label dropped mid-sentence.
    expect(v.sentence).not.toMatch(/\. more than one batch/);
  });

  it('joins two clauses with "and"', () => {
    const v = judgeF2({
      ...base,
      referenceCounts: Array(4).fill(6),
      testCounts: Array(4).fill(6),
      referenceBatches: 1,
      testBatches: 1,
    });
    expect(v.sentence).toMatch(/6 units per profile rather than the twelve/);
    expect(v.sentence).toMatch(/ and a single batch of each/);
  });

  it('names the point where the spread was too wide', () => {
    const v = judgeF2({ ...base, referenceRsd: [12, 14, 5, 22] });
    expect(v.sentence).toMatch(/spread above the limits the guidance sets, at point 2 and point 4/);
  });

  it('says nothing extra when every condition is met', () => {
    expect(judgeF2(base).sentence).not.toMatch(/State where this is reported/);
  });
});

describe('not saying the same thing twice in one card', () => {
  it('keeps the full explanation in the banner and a short note in the row', () => {
    const v = judgeF2({
      reference: [20, 45, 65, 80],
      test: [18, 42, 62, 78],
      referenceBatches: 1,
      testBatches: 1,
      pointsUsed: 4,
    });
    const row = v.conditions.find((c) => c.name === 'More than one batch of each')!;
    expect(row.detail).toBe('1 batch of the reference and 1 of the test. See above.');
    expect(v.notAboutFormulations).toMatch(/stands for a single batch/);
    expect(row.detail).not.toBe(v.notAboutFormulations);
  });
});
