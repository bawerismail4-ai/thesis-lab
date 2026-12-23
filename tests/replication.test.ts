import { describe, expect, it } from 'vitest';
import {
  independentN,
  judgeReplication,
  sameSourceWarning,
  sentenceFor,
} from '../src/calc/replication';

describe('what n really is', () => {
  it('counts separate preparations as independent', () => {
    expect(independentN('batches', 3, 'betweenFormulations')).toBe(3);
  });

  it('counts three samples of one batch as ONE preparation', () => {
    // The entire point. Three aliquots of one gel is one preparation, however
    // many times it is measured.
    expect(independentN('samples', 3, 'betweenFormulations')).toBe(1);
    expect(independentN('readings', 6, 'betweenFormulations')).toBe(1);
  });

  it('counts every reading when the question is about that one batch', () => {
    // Asking "is this batch uniform" - samples are exactly the right thing.
    expect(independentN('samples', 3, 'withinOneBatch')).toBe(3);
    expect(independentN('readings', 6, 'withinOneBatch')).toBe(6);
  });

  it('counts nothing when there is nothing', () => {
    expect(independentN('batches', 0, 'betweenFormulations')).toBe(0);
  });
});

describe('judging a comparison between formulations', () => {
  it('is happy with separate preparations on both sides', () => {
    const v = judgeReplication(
      [
        { name: 'F1', count: 3, kind: 'batches' },
        { name: 'F2', count: 3, kind: 'batches' },
      ],
      'betweenFormulations',
    );
    expect(v.state).toBe('ok');
    expect(v.reportedN).toEqual([3, 3]);
  });

  it('stops a comparison built on samples from one batch, and explains', () => {
    const v = judgeReplication(
      [
        { name: 'F1', count: 3, kind: 'samples' },
        { name: 'F2', count: 3, kind: 'samples' },
      ],
      'betweenFormulations',
    );
    expect(v.state).toBe('collapse');
    expect(v.reportedN).toEqual([1, 1]);
    expect(v.message).toMatch(/not independent preparations/);
    expect(v.message).toMatch(/examiners look for/);
    expect(v.message).toMatch(/Prepare the formulation again/);
  });

  it('catches the mixed case, where only one side is nested', () => {
    const v = judgeReplication(
      [
        { name: 'F1', count: 3, kind: 'batches' },
        { name: 'F2', count: 3, kind: 'readings' },
      ],
      'betweenFormulations',
    );
    expect(v.state).toBe('collapse');
    expect(v.message).toMatch(/F2/);
    expect(v.message).not.toMatch(/F1 \(/);
  });

  it('asks before reporting anything when the kind was never said', () => {
    const v = judgeReplication(
      [
        { name: 'F1', count: 3, kind: 'unstated' },
        { name: 'F2', count: 3, kind: 'batches' },
      ],
      'betweenFormulations',
    );
    expect(v.state).toBe('ask');
    expect(v.message).toMatch(/changes what n is/);
  });

  it('says one preparation is not enough to talk about spread', () => {
    const v = judgeReplication([{ name: 'F1', count: 1, kind: 'batches' }], 'betweenFormulations');
    expect(v.state).toBe('tooFew');
  });

  it('has nothing to say about no numbers at all', () => {
    expect(judgeReplication([], 'betweenFormulations').state).toBe('tooFew');
    expect(judgeReplication([{ name: 'F1', count: 0, kind: 'batches' }], 'betweenFormulations').state)
      .toBe('tooFew');
  });
});

describe('judging a question about one batch', () => {
  it('does not nag when samples are exactly the right thing', () => {
    const v = judgeReplication(
      [{ name: 'Content uniformity', count: 10, kind: 'samples' }],
      'withinOneBatch',
    );
    expect(v.state).toBe('ok');
    expect(v.reportedN).toEqual([10]);
    expect(v.message).toMatch(/right way round/);
  });

  it('still reports every reading as counting', () => {
    const v = judgeReplication(
      [{ name: 'Injection repeatability', count: 6, kind: 'readings' }],
      'withinOneBatch',
    );
    expect(v.reportedN).toEqual([6]);
  });
});

describe('the sentence for the methods section', () => {
  it('says plainly what the numbers were', () => {
    const s = sentenceFor(
      [
        { name: 'F1', count: 3, kind: 'batches' },
        { name: 'F2', count: 3, kind: 'samples' },
      ],
      'betweenFormulations',
    );
    expect(s).toMatch(/F1: n = 3 independently prepared batches/);
    expect(s).toMatch(/F2: 3 samples taken from a single batch \(n = 1 preparation\)/);
  });

  it('adds the caveat when the work was within one batch', () => {
    const s = sentenceFor([{ name: 'Uniformity', count: 10, kind: 'samples' }], 'withinOneBatch');
    expect(s).toMatch(/not a measure of batch-to-batch reproducibility/);
  });

  it('is empty when there is nothing to say', () => {
    expect(sentenceFor([], 'betweenFormulations')).toBe('');
  });
});

describe('comparing a batch with itself', () => {
  it('notices when both columns come from the same entry', () => {
    const w = sameSourceWarning('rec123|ph', 'rec123|viscosity');
    expect(w).toMatch(/same entry/);
    expect(w).toMatch(/not between formulations/);
  });

  it('says nothing when they are different entries', () => {
    expect(sameSourceWarning('rec123|ph', 'rec456|ph')).toBeUndefined();
  });

  it('says nothing when the numbers were typed rather than pulled', () => {
    expect(sameSourceWarning(undefined, 'rec456|ph')).toBeUndefined();
    expect(sameSourceWarning(undefined, undefined)).toBeUndefined();
  });
});
