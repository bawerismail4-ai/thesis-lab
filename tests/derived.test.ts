import { describe, expect, it } from 'vitest';
import { derivedFrom, derivedMessage } from '../src/calc/derived';
import { checkDraft, draftSummary } from '../src/calc/draftCheck';
import type { RecordedValue } from '../src/calc/draftCheck';

const v = (value: number, where: string, fieldId = 'gelTemp', kind: 'mean' | 'reading' = 'mean'): RecordedValue => ({
  value,
  where,
  fieldId,
  recordId: where,
  kind,
});

/** Three batch means of the same measurement. */
const batches = [v(30.1, 'B1'), v(31.5, 'B2'), v(32.0, 'B3')];

describe('the mean of several recorded means', () => {
  it('is recognised, which is what a results chapter is made of', () => {
    const m = derivedFrom(31.2, batches);
    expect(m?.kind).toBe('meanOfMeans');
    expect(m?.working).toBe('(30.1 + 31.5 + 32) / 3 = 31.2');
  });

  it('shows the working rather than asking to be believed', () => {
    const msg = derivedMessage(derivedFrom(31.2, batches)!);
    expect(msg).toMatch(/the mean of several recorded means/);
    expect(msg).toMatch(/From B1, B2 and B3/);
    expect(msg).toMatch(/can match by coincidence/);
  });

  it('does not mix two different measurements together', () => {
    // The mean of a gelation temperature and a viscosity is not a number.
    const mixed = [v(30, 'B1', 'gelTemp'), v(300, 'B1', 'viscosity')];
    expect(derivedFrom(165, mixed)?.kind).not.toBe('meanOfMeans');
  });
});

describe('the other things a person does with a calculator', () => {
  it('finds a difference', () => {
    const m = derivedFrom(1.9, [v(32.0, 'B3'), v(30.1, 'B1')]);
    expect(m?.kind).toBe('difference');
  });

  it('finds a percentage change', () => {
    // 30.1 to 32.0 is a rise of 6.31 %.
    const m = derivedFrom(6.31, [v(32.0, 'B3'), v(30.1, 'B1')]);
    expect(m?.kind).toBe('percentChange');
    expect(m?.working).toMatch(/\u00d7 100/);
  });

  it('finds one value as a percentage of another', () => {
    const m = derivedFrom(94.1, [v(30.1, 'B1'), v(32.0, 'B3')]);
    expect(m?.kind).toBe('percentOf');
  });

  it('finds the spread between the largest and smallest', () => {
    const m = derivedFrom(1.9, [...batches]);
    expect(['range', 'difference']).toContain(m?.kind);
  });
});

describe('what it will not claim', () => {
  it('says nothing when nothing explains the number', () => {
    expect(derivedFrom(817.3, batches)).toBeUndefined();
  });

  it('says nothing when there is no recorded data at all', () => {
    expect(derivedFrom(31.2, [])).toBeUndefined();
  });

  it('prefers a mean of means over a ratio that happens to come out right', () => {
    // Both would be within tolerance; one is what a chapter actually says.
    const m = derivedFrom(31.2, batches);
    expect(m?.kind).toBe('meanOfMeans');
  });

  it('does not divide by zero', () => {
    expect(() => derivedFrom(5, [v(0, 'A'), v(10, 'B')])).not.toThrow();
  });
});

describe('inside the drift check', () => {
  const recorded = batches;

  it('no longer calls a worked-out number missing', () => {
    // Nothing is recorded near 25.6, so the arithmetic is the only thing
    // that explains it - and it does, exactly.
    const far = [v(20.0, 'B1'), v(31.2, 'B2')];
    const [c] = checkDraft('The mean of the two batches was 25.6 \u00b0C.', far);
    expect(c.state).toBe('derived');
    expect(c.message).toMatch(/\(20 \+ 31.2\) \/ 2/);
  });

  it('still calls a real typo missing', () => {
    const [c] = checkDraft('The mean gelation temperature was 81.7 \u00b0C.', recorded);
    expect(c.state).toBe('unmatched');
  });

  it('still prefers a value that was actually recorded', () => {
    const [c] = checkDraft('Batch B2 gelled at 31.5 \u00b0C.', recorded);
    expect(c.state).toBe('found');
  });

  it('still catches a number that drifted from the one recorded', () => {
    // 31.6 against a recorded 31.5: close enough to be the same measurement,
    // and no derivation lands nearer, so it is still reported as drift.
    const [c] = checkDraft('Batch B2 gelled at 31.6 \u00b0C.', recorded);
    expect(c.state).toBe('drifted');
    expect(c.match?.where).toBe('B2');
  });

  it('reports the drift first when a recorded value is close by', () => {
    // 31.2 is both the exact mean of the three AND within tolerance of
    // batch B2's 31.5. The recorded value wins, because a number that has
    // drifted from a real measurement is the thing worth catching; the
    // arithmetic is added to the message rather than replacing it.
    const [c] = checkDraft('The mean across the three batches was 31.2 \u00b0C.', recorded);
    expect(c.state).toBe('drifted');
    expect(c.match?.where).toBe('B2');
    expect(c.message).toMatch(/It is also exactly the mean of several recorded means/);
    expect(c.message).toMatch(/may be a coincidence or may be where it came from/);
    expect(c.derived?.kind).toBe('meanOfMeans');
  });

  it('prefers the recorded value when that fits better', () => {
    const [c] = checkDraft('Batch B3 gelled at 32.0 \u00b0C.', recorded);
    expect(c.state).toBe('found');
  });

  it('counts the worked-out ones separately in the summary', () => {
    const far = [v(20.0, 'B1'), v(31.2, 'B2')];
    const checks = checkDraft(
      'The mean of the two was 25.6 \u00b0C. Batch B2 gelled at 31.2 \u00b0C. The limit is 817.3 \u00b0C.',
      far,
    );
    expect(draftSummary(checks)).toMatch(/1 worked out from it/);
  });
});

/**
 * The regression that nearly shipped: with enough numbers in a notebook, some
 * pair of them has a ratio or a difference near almost any value. A loose
 * match therefore let "worked out from your data" explain away a genuine
 * mistake, which is worse than the unmatched message it replaced. A derived
 * number must now come out exactly to the precision it was written at.
 */
describe('a derivation has to be exact, not merely close', () => {
  const recorded = [
    v(32.8, 'reading 1', 'mp', 'reading'),
    v(32.9, 'the mean', 'mp'),
    v(33.0, 'reading 3', 'mp', 'reading'),
    v(165, 'literature', 'lit'),
  ];

  it('still reports a drifted number as drifted', () => {
    // 32.4 is near the recorded 32.9 and near several coincidental
    // combinations, but is exactly none of them.
    const [c] = checkDraft('The melting point was 32.4 \u00b0C.', recorded);
    expect(c.state).toBe('drifted');
  });

  it('accepts a derivation that comes out exactly', () => {
    // The mean of 32.8 and 33.0 is 32.9 to one decimal place.
    const [c] = checkDraft('The two readings averaged 32.9 \u00b0C.', recorded);
    expect(['found', 'derived']).toContain(c.state);
  });

  it('does not accept a rounded number as worked out', () => {
    // (30.1 + 31.5 + 32.0) / 3 is 31.2. Written as "31" it is within
    // rounding - and so is a great deal else, which is the whole problem.
    // The app says it cannot check this rather than claiming it is fine.
    const [c] = checkDraft('The mean was about 31 \u00b0C.', batches);
    expect(c.state).not.toBe('derived');
  });
});

/**
 * The second half of the same lesson. Exactness alone was not enough: with a
 * few hundred recorded values, every pair of them gives tens of thousands of
 * candidates, and at that scale an exact hit to one decimal place happens by
 * chance. The search is therefore confined to values of the SAME
 * measurement, which is also what a thesis actually quotes.
 */
describe('it only compares like with like', () => {
  it('does not build a number out of two unrelated measurements', () => {
    const mixed = [
      v(32.9, 'melting point', 'mp'),
      v(165, 'viscosity', 'visc'),
      v(98.9, 'assay', 'assay'),
    ];
    // 165 - 32.9 = 132.1, and 165 / 32.9 x 100 = 501.5. Neither is a number
    // anybody computes, so neither should be offered as an explanation.
    expect(derivedFrom(132.1, mixed)).toBeUndefined();
    expect(derivedFrom(501.5, mixed)).toBeUndefined();
  });

  it('still compares two readings of the same measurement', () => {
    const assay = [
      v(100.2, 'month 0', 'assay'),
      v(96.4, 'month 12', 'assay'),
    ];
    // The drop over storage is exactly the kind of number a chapter states.
    expect(derivedFrom(3.8, assay)?.kind).toBe('difference');
  });

  it('does not search a field with an unreasonable number of values', () => {
    // A long series would reintroduce the combinatorial problem on its own.
    const many = Array.from({ length: 200 }, (_, i) => v(100 + i * 0.37, `t${i}`, 'series'));
    const start = Date.now();
    derivedFrom(7.77, many);
    expect(Date.now() - start).toBeLessThan(500);
  });
});
