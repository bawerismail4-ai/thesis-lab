import { describe, expect, it } from 'vitest';
import { differs, draftKey, dropAllDrafts, dropDraft, keepDraft, peekDraft } from '../src/ui/drafts';

describe('unsaved work', () => {
  it('is kept until it is saved or thrown away', () => {
    const key = draftKey('notebook', 'rec1');
    expect(peekDraft(key)).toBeUndefined();
    keepDraft(key, { entry: 'half a sentence' });
    expect(peekDraft(key)).toEqual({ entry: 'half a sentence' });
    dropDraft(key);
    expect(peekDraft(key)).toBeUndefined();
  });

  it('tells a real change from an empty one', () => {
    expect(differs({ a: 'x' }, { a: 'x' })).toBe(false);
    expect(differs({ a: '' }, {})).toBe(false); // empty and missing are the same
    expect(differs({ a: [] }, { a: undefined })).toBe(false);
    expect(differs({ a: 'x' }, { a: 'y' })).toBe(true);
    expect(differs({ photos: [{ fileId: '1', name: 'a.jpg', mime: 'image/jpeg', size: 10 }] }, { photos: [] })).toBe(true);
    expect(differs({}, { entry: 'new text' })).toBe(true);
  });

  it('separates a new entry from an edited one', () => {
    expect(draftKey('notebook')).not.toBe(draftKey('notebook', 'rec1'));
    keepDraft(draftKey('notebook'), { title: 'draft' });
    dropAllDrafts();
    expect(peekDraft(draftKey('notebook'))).toBeUndefined();
  });
});

describe('error messages people can act on', () => {
  it('explains a full device instead of showing a code', async () => {
    const { explainError } = await import('../src/ui/components');
    const quota = new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    expect(explainError(quota, 'save this entry')).toMatch(/no room left/i);
    expect(explainError(quota)).toMatch(/Make a backup/);
    expect(explainError(new Error('Locked'))).toMatch(/Unlock it/);
    expect(explainError(new Error('something odd'), 'save')).toBe('Could not save: something odd');
  });
});
