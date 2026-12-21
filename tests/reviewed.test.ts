import { describe, expect, it } from 'vitest';
import {
  DRAFT_BADGE,
  newRecordedReview,
  recordedReview,
  reviewDateText,
  reviewLine,
  procedureDigest,
  reviewStanding,
  withRecordedReview,
  type RecordedReview,
} from '../src/core/reviewed';
import { APPROVAL_FORMAT, contentDigest, SIGN_KEY, type Approval } from '../src/core/signoff';
import type { FieldValue, Rec } from '../src/core/types';

function proc(data: Record<string, unknown> = {}): Rec {
  return {
    id: 'r1',
    col: 'procedures',
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    data: { title: 'Preparing the gellan solution', steps: ['Weigh the gellan'], ...data } as Record<string, FieldValue>,
  };
}

function approval(rec: Rec, decision: Approval['decision'], name = 'Dr Ahmed', at = Date.UTC(2026, 2, 14)): Approval {
  return {
    format: APPROVAL_FORMAT,
    version: 1,
    recordId: rec.id,
    title: 'Preparing the gellan solution',
    digest: contentDigest(rec),
    decision,
    at,
    signer: { name, publicKey: 'ab'.repeat(32) },
    signature: 'cd'.repeat(32),
  };
}

const withApproval = (rec: Rec, a: Approval): Rec => ({
  ...rec,
  data: { ...rec.data, [SIGN_KEY]: [a] } as unknown as Record<string, FieldValue>,
});

describe('the draft badge', () => {
  it('says exactly what the thesis needs it to say', () => {
    expect(DRAFT_BADGE).toBe('DRAFT \u2014 not validated by supervisor');
  });

  it('is what a brand-new procedure gets', () => {
    const s = reviewStanding(proc());
    expect(s.level).toBe('draft');
    expect(s.badge).toBe(DRAFT_BADGE);
    expect(s.warn).toBe(true);
    expect(s.detail).toMatch(/Do not follow it at the bench/);
  });

  it('is what a missing record gets, rather than silence', () => {
    const s = reviewStanding(undefined);
    expect(s.level).toBe('draft');
    expect(s.badge).toBe(DRAFT_BADGE);
    expect(s.warn).toBe(true);
  });
});

describe('a review you wrote down yourself', () => {
  const base = proc();
  const review = newRecordedReview(base, '  Dr Ahmed  ', '2026-03-14', '  Went through it at the bench  ', 1_700_000_100_000);

  it('trims what was typed and keeps the date as given', () => {
    expect(review.reviewer).toBe('Dr Ahmed');
    expect(review.date).toBe('2026-03-14');
    expect(review.note).toBe('Went through it at the bench');
    expect(review.at).toBe(1_700_000_100_000);
    expect(review.digest).toBe(contentDigest(base));
  });

  it('drops an empty note rather than storing a blank', () => {
    expect(newRecordedReview(base, 'Dr Ahmed', '2026-03-14', '   ').note).toBeUndefined();
  });

  it('shows as reviewed, and says plainly that it is only your own record', () => {
    const rec = { ...base, data: withRecordedReview(base, review) as Record<string, FieldValue> };
    const s = reviewStanding(rec);
    expect(s.level).toBe('recorded');
    expect(s.badge).toBe('Reviewed by Dr Ahmed');
    expect(s.reviewer).toBe('Dr Ahmed');
    expect(s.date).toBe('2026-03-14');
    expect(s.warn).toBe(false);
    expect(s.detail).toMatch(/not a signature the app can check/);
    expect(s.detail).toContain('14 March 2026');
    expect(s.detail).toContain('Went through it at the bench');
  });

  it('falls back to a draft once the procedure is edited', () => {
    const rec = { ...base, data: withRecordedReview(base, review) as Record<string, FieldValue> };
    const edited = { ...rec, data: { ...rec.data, steps: ['Weigh the gellan', 'Add the mannitol'] } as Record<string, FieldValue> };
    const s = reviewStanding(edited);
    expect(s.level).toBe('lapsed');
    expect(s.badge).toContain(DRAFT_BADGE);
    expect(s.badge).toContain('edited since it was reviewed');
    expect(s.warn).toBe(true);
    expect(s.detail).toMatch(/Go through the changes with them again/);
  });

  it('can be taken off again', () => {
    const rec = { ...base, data: withRecordedReview(base, review) as Record<string, FieldValue> };
    expect(recordedReview(rec)).not.toBeNull();
    const cleared = { ...rec, data: withRecordedReview(rec, null) as Record<string, FieldValue> };
    expect(recordedReview(cleared)).toBeNull();
    expect(reviewStanding(cleared).level).toBe('draft');
  });

  it('ignores a half-written review rather than trusting it', () => {
    const rec = proc({ _review: { reviewer: 'Dr Ahmed' } as unknown as RecordedReview });
    expect(recordedReview(rec)).toBeNull();
    expect(reviewStanding(rec).level).toBe('draft');
  });
});

describe('a signature the app can check', () => {
  it('beats a recorded review and names the signer', () => {
    const base = proc();
    const review = newRecordedReview(base, 'You', '2026-01-01');
    const withNote = { ...base, data: withRecordedReview(base, review) as Record<string, FieldValue> };
    const signed = withApproval(withNote, approval(withNote, 'approved'));
    const s = reviewStanding(signed);
    expect(s.level).toBe('signed');
    expect(s.badge).toBe('Validated by Dr Ahmed');
    expect(s.warn).toBe(false);
    expect(s.detail).toMatch(/has checked the signature/);
    expect(s.detail).toContain('14 March 2026');
  });

  it('shows changes asked for, with the comment', () => {
    const base = proc();
    const a = { ...approval(base, 'changes-needed'), comment: 'The gellan must go in hot' };
    const s = reviewStanding(withApproval(base, a));
    expect(s.level).toBe('changes-needed');
    expect(s.badge).toBe('CHANGES ASKED FOR by your supervisor');
    expect(s.warn).toBe(true);
    expect(s.detail).toContain('The gellan must go in hot');
  });

  it('lapses when the text is edited after signing, and asks for a new signature', () => {
    const base = proc();
    const signed = withApproval(base, approval(base, 'approved'));
    const edited = { ...signed, data: { ...signed.data, steps: ['Weigh the gellan', 'Then the drug'] } as Record<string, FieldValue> };
    const s = reviewStanding(edited);
    expect(s.level).toBe('lapsed');
    expect(s.badge).toContain('edited since it was signed');
    expect(s.warn).toBe(true);
    expect(s.detail).toMatch(/Ask them to sign it again/);
  });

  it('does not count the \u201creviewed\u201d note itself as an edit', () => {
    const base = proc();
    const signed = withApproval(base, approval(base, 'approved'));
    const review = newRecordedReview(signed, 'Dr Ahmed', '2026-03-14');
    const both = { ...signed, data: withRecordedReview(signed, review) as Record<string, FieldValue> };
    // The fingerprint leaves the review note out, so writing one down after a
    // signature must not make the signature look stale.
    expect(reviewStanding(both).level).toBe('signed');
  });
});

describe('the fingerprint and the review note', () => {
  it('leaves the note out, so the two files agree about which keys are housekeeping', () => {
    const base = proc();
    const review = newRecordedReview(base, 'Dr Ahmed', '2026-03-14');
    const withNote = { ...base, data: withRecordedReview(base, review) as Record<string, FieldValue> };
    expect(contentDigest(withNote)).toBe(contentDigest(base));
    expect(procedureDigest(withNote)).toBe(contentDigest(base));
  });

  it('still changes when the procedure itself changes', () => {
    const base = proc();
    const edited = { ...base, data: { ...base.data, steps: ['Weigh the gellan', 'Warm the water'] } as Record<string, FieldValue> };
    expect(contentDigest(edited)).not.toBe(contentDigest(base));
  });
});

describe('the one-line form', () => {
  it('is the badge alone for a draft', () => {
    expect(reviewLine(proc())).toBe(DRAFT_BADGE);
  });

  it('carries the name and the date once somebody has looked', () => {
    const base = proc();
    const signed = withApproval(base, approval(base, 'approved'));
    expect(reviewLine(signed)).toBe('Validated by Dr Ahmed (14 March 2026)');
  });
});

describe('dates read as a person would say them', () => {
  it('turns an ISO date into words', () => {
    expect(reviewDateText('2026-03-14')).toBe('14 March 2026');
    expect(reviewDateText('2026-12-01')).toBe('1 December 2026');
  });

  it('leaves anything else alone', () => {
    expect(reviewDateText('sometime in March')).toBe('sometime in March');
  });
});
