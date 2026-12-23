import { describe, expect, it } from 'vitest';
import {
  batchShelfLife,
  judgeStability,
  poolability,
  POOL_ALPHA,
  type BatchSeries,
} from '../src/calc/stabilityConditions';

const T = [0, 3, 6, 9, 12];

/*
 * The numbers below scatter the way an HPLC assay scatters - a few tenths of
 * a per cent either side of the trend. Fixtures that sat exactly on their
 * lines made every intercept difference infinitely significant and the F
 * tests 0/0, which says something about the fixtures and nothing about the
 * code.
 */

/** Three batches losing content at the same rate from the same level. */
const alike: BatchSeries[] = [
  { label: 'B1', times: T, values: [100.2, 99.3, 98.6, 97.5, 96.9] },
  { label: 'B2', times: T, values: [100.0, 99.5, 98.3, 97.8, 96.6] },
  { label: 'B3', times: T, values: [100.3, 99.2, 98.7, 97.6, 97.0] },
];

/** One batch degrading far faster than the others. */
const differentRates: BatchSeries[] = [
  { label: 'B1', times: T, values: [100.2, 99.3, 98.6, 97.5, 96.9] },
  { label: 'B2', times: T, values: [100.0, 99.5, 98.3, 97.8, 96.6] },
  { label: 'B3', times: T, values: [100.1, 97.6, 95.3, 92.5, 90.4] },
];

/** Same rate, different starting assay. */
const differentLevels: BatchSeries[] = [
  { label: 'B1', times: T, values: [100.2, 99.3, 98.6, 97.5, 96.9] },
  { label: 'B2', times: T, values: [97.1, 96.2, 95.6, 94.4, 93.9] },
  { label: 'B3', times: T, values: [100.3, 99.2, 98.7, 97.6, 97.0] },
];

describe('the poolability test ICH Q1E asks for', () => {
  it('uses 0.25, not 0.05', () => {
    // High on purpose: with three batches a test at 0.05 would pass almost
    // anything, which is the opposite of what the test is for.
    expect(POOL_ALPHA).toBe(0.25);
  });

  it('combines batches that behave alike', () => {
    const r = poolability(alike);
    expect(r.verdict).toBe('poolAll');
    expect(r.slopes!.p).toBeGreaterThan(0.25);
    expect(r.message).toMatch(/may be combined/);
  });

  it('refuses to combine batches losing content at different rates', () => {
    const r = poolability(differentRates);
    expect(r.verdict).toBe('doNotPool');
    expect(r.slopes!.p).toBeLessThan(0.25);
    expect(r.message).toMatch(/shortest of the individual batch estimates/);
  });

  it('allows the slopes but not the intercepts when only the levels differ', () => {
    const r = poolability(differentLevels);
    expect(r.verdict).toBe('poolSlopesOnly');
    expect(r.slopes!.p).toBeGreaterThan(0.25);
    expect(r.intercepts!.p).toBeLessThan(0.25);
  });

  it('counts the degrees of freedom the way the nested models do', () => {
    // 3 batches x 5 points = 15 readings. Slopes: (k-1, N-2k) = (2, 9).
    const r = poolability(alike);
    expect(r.slopes).toEqual(expect.objectContaining({ df1: 2, df2: 9 }));
  });

  it('says there is nothing to pool when there is one batch', () => {
    expect(poolability([alike[0]]).verdict).toBe('tooFew');
    expect(poolability([alike[0]]).message).toMatch(/nothing to pool/);
  });

  it('ignores a batch with too few time points rather than failing', () => {
    const r = poolability([...alike, { label: 'B4', times: [0], values: [100] }]);
    expect(r.verdict).toBe('poolAll');
    expect(r.slopes!.df2).toBe(9);
  });

  it('refuses numbers that sit exactly on their lines', () => {
    // Not a real stability result: either idealised or the same column twice.
    const perfect = [
      { label: 'A', times: T, values: [100, 99, 98, 97, 96] },
      { label: 'B', times: T, values: [100, 99, 98, 97, 96] },
    ];
    const r = poolability(perfect);
    expect(r.verdict).toBe('tooFew');
    expect(r.message).toMatch(/Real assay data always scatters/);
    expect(r.slopes).toBeNull();
  });

  it('refuses when every reading is at the same time', () => {
    const flat = [
      { label: 'A', times: [6, 6, 6], values: [99, 98, 97] },
      { label: 'B', times: [6, 6, 6], values: [99, 98, 97] },
    ];
    expect(poolability(flat).verdict).toBe('tooFew');
  });
});

describe('one batch\u2019s own shelf life', () => {
  it('is found from the one-sided band, not the fitted line', () => {
    const months = batchShelfLife(alike[0], 95);
    expect(months).not.toBeNull();
    // The line alone reaches 95 at about 19 months; the band gets there first.
    expect(months!).toBeLessThan(19);
    expect(months!).toBeGreaterThan(8);
  });

  it('is zero when the band is already past the limit at time nought', () => {
    const bad = { label: 'X', times: T, values: [94.0, 93.1, 92.2, 91.0, 90.1] };
    expect(batchShelfLife(bad, 95)).toBe(0);
  });

  it('is nothing at all when three points are not there', () => {
    expect(batchShelfLife({ label: 'X', times: [0, 3], values: [100, 99] }, 95)).toBeNull();
  });
});

describe('judging a shelf life', () => {
  const base = { batches: 3, lastObserved: 12, shelfLife: 18 };

  it('passes work that meets every condition', () => {
    const v = judgeStability({ ...base, pooled: poolability(alike) });
    expect(v.usable).toBe(true);
    expect(v.headline).toMatch(/Every condition/);
    expect(v.sentence).toBe('');
  });

  it('fails one batch, and says what the number is instead', () => {
    const v = judgeStability({ ...base, batches: 1 });
    expect(v.usable).toBe(false);
    const c = v.conditions.find((x) => x.name === 'At least three batches')!;
    expect(c.state).toBe('failed');
    expect(c.detail).toMatch(/describes that batch, not the product/);
    expect(v.sentence).toMatch(/rests on a single batch/);
  });

  it('cites the guidance each condition comes from', () => {
    const v = judgeStability(base);
    expect(v.conditions.every((c) => c.source)).toBe(true);
    expect(v.conditions.some((c) => /Q1A\(R2\)/.test(c.source!))).toBe(true);
    expect(v.conditions.some((c) => /Q1E/.test(c.source!))).toBe(true);
  });

  describe('the extrapolation rule', () => {
    it('allows twice the observed period', () => {
      const v = judgeStability({ batches: 3, lastObserved: 6, shelfLife: 12 });
      expect(v.conditions.find((c) => c.name === 'Within what the data can support')!.state).toBe('met');
      expect(v.allowed).toBe(12);
    });

    it('but never more than twelve months beyond it', () => {
      // 24 months of data: twice would be 48, the twelve-month cap makes it 36.
      const v = judgeStability({ batches: 3, lastObserved: 24, shelfLife: 40 });
      expect(v.allowed).toBe(36);
      expect(v.conditions.find((c) => c.name === 'Within what the data can support')!.state).toBe('failed');
    });

    it('says how far the data actually reaches', () => {
      const v = judgeStability({ batches: 3, lastObserved: 12, shelfLife: 30 });
      expect(v.allowed).toBe(24);
      const c = v.conditions.find((x) => x.name === 'Within what the data can support')!;
      expect(c.detail).toMatch(/the study only ran to 12/);
      expect(v.sentence).toMatch(/propose no more than 24 months/);
    });
  });

  it('asks for the shortest batch when the batches could not be combined', () => {
    const individual = differentRates.map((b) => ({
      label: b.label,
      months: batchShelfLife(b, 95),
    }));
    const v = judgeStability({
      batches: 3,
      lastObserved: 12,
      shelfLife: 18,
      pooled: poolability(differentRates),
      individual,
    });
    const c = v.conditions.find((x) => x.name === 'The shortest batch decides it')!;
    expect(c.state).toBe('caution');
    expect(c.detail).toMatch(/Shortest is B3/);
    expect(c.detail).toMatch(/against 18 months from the pooled line above/);
    expect(v.sentence).toMatch(/the shortest of them/);
  });

  it('says the shortest once, not twice', () => {
    // Two clauses making the same point read as a stutter on a form someone
    // is copying from.
    const v = judgeStability({
      batches: 3,
      lastObserved: 12,
      shelfLife: 18,
      pooled: poolability(differentRates),
      individual: differentRates.map((b) => ({ label: b.label, months: batchShelfLife(b, 95) })),
    });
    expect(v.sentence.match(/shortest/g)!.length).toBe(1);
  });

  it('applies the extrapolation rule to the number you may actually report', () => {
    // The pooled line says 40 months and may not be used; the shortest batch
    // says 8, which is what the rule has to judge. Judging the pooled figure
    // would wave through an answer nobody is allowed to quote.
    const v = judgeStability({
      batches: 3,
      lastObserved: 12,
      shelfLife: 40,
      pooled: poolability(differentRates),
      individual: [
        { label: 'B1', months: 20 },
        { label: 'B2', months: 18 },
        { label: 'B3', months: 8 },
      ],
    });
    const c = v.conditions.find((x) => x.name === 'Within what the data can support')!;
    expect(c.state).toBe('met');
    expect(c.detail).toMatch(/8 months \(B3, the shortest\)/);
  });

  it('does not ask about pooling at all when there is one batch', () => {
    const v = judgeStability({ batches: 1, lastObserved: 12, shelfLife: 18 });
    expect(v.conditions.some((c) => c.name === 'The batches may be combined')).toBe(false);
  });

  it('asks for the batches to be entered separately when they were not', () => {
    const v = judgeStability({ batches: 3, lastObserved: 12, shelfLife: 18 });
    const c = v.conditions.find((x) => x.name === 'The batches may be combined')!;
    expect(c.state).toBe('unknown');
    expect(c.detail).toMatch(/high on purpose/);
  });

  it('reads as English when several things are wrong at once', () => {
    const v = judgeStability({ batches: 1, lastObserved: 6, shelfLife: 30 });
    expect(v.sentence).toMatch(/^State where this is reported: /);
    expect(v.sentence).toMatch(/ and /);
    expect(v.sentence.endsWith('.')).toBe(true);
    // Not a condition name dropped mid-sentence.
    expect(v.sentence).not.toMatch(/\. [a-z]/);
  });
});

/**
 * Found by opening the bench in a browser rather than by a test: before
 * anything is filled in, the card used to say "every condition is met" over a
 * shelf life computed from a single unlabelled series. A green tick on an
 * empty bench is worse than no card at all.
 */
describe('before the student has said anything', () => {
  const blank = { batches: 0, lastObserved: 12, shelfLife: 15.46 };

  it('does not call an unanswered question a condition that was met', () => {
    const v = judgeStability(blank);
    expect(v.usable).toBe(false);
    expect(v.headline).not.toMatch(/Every condition/);
  });

  it('says what is still unanswered rather than what is wrong', () => {
    const v = judgeStability(blank);
    expect(v.headline).toMatch(/still unanswered/);
    expect(v.headline).toMatch(/at least three batches/);
  });

  it('asks the question in the condition itself', () => {
    const v = judgeStability(blank);
    const three = v.conditions.find((c) => c.name === 'At least three batches')!;
    expect(three.state).toBe('unknown');
    expect(three.detail).toMatch(/Say how many independent batches/);
  });

  it('still asks about pooling when only the count was given', () => {
    // A count with no per-batch readings cannot be tested for poolability,
    // so that condition stays a question rather than becoming a tick.
    const v = judgeStability({ batches: 3, lastObserved: 12, shelfLife: 18 });
    const pooling = v.conditions.find((c) => c.name === 'The batches may be combined')!;
    expect(pooling.state).toBe('unknown');
    expect(v.usable).toBe(false);
  });

  it('says every condition is met once they really are', () => {
    const v = judgeStability({
      batches: 3,
      lastObserved: 12,
      shelfLife: 18,
      pooled: {
        slopes: { F: 0.4, df1: 2, df2: 9, p: 0.68 },
        intercepts: { F: 0.9, df1: 2, df2: 11, p: 0.43 },
        verdict: 'poolAll',
        message: 'The three batches behave alike.',
      },
    });
    expect(v.usable).toBe(true);
    expect(v.headline).toMatch(/Every condition/);
  });

  it('reports a real failure ahead of an unanswered question', () => {
    // One batch is a failure, not a question, so that is the headline.
    const v = judgeStability({ batches: 1, lastObserved: 12, shelfLife: 18 });
    expect(v.headline).toMatch(/not met/);
    expect(v.usable).toBe(false);
  });
});
