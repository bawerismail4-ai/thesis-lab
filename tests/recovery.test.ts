import { describe, expect, it } from 'vitest';
import {
  encodeRecoveryCode,
  looksLikeRecoveryCode,
  makeRecovery,
  newRecoveryCode,
  normalizeRecoveryCode,
  openRecovery,
} from '../src/core/recovery';

const IT = 1000;

describe('the recovery code', () => {
  it('is 32 characters in eight groups of four', () => {
    const c = newRecoveryCode();
    expect(c).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){7}$/);
  });

  it('never uses letters that can be misread as numbers', () => {
    for (let i = 0; i < 50; i++) expect(newRecoveryCode()).not.toMatch(/[ILOU]/);
  });

  it('is different every time', () => {
    const seen = new Set(Array.from({ length: 50 }, () => newRecoveryCode()));
    expect(seen.size).toBe(50);
  });

  it('encodes known bytes the same way every time', () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect(encodeRecoveryCode(bytes)).toBe(encodeRecoveryCode(bytes));
    expect(encodeRecoveryCode(bytes).replace(/-/g, '')).toHaveLength(32);
  });

  it('forgives how it was written down', () => {
    const c = newRecoveryCode();
    const plain = c.replace(/-/g, '');
    expect(normalizeRecoveryCode(c.toLowerCase())).toBe(c);
    expect(normalizeRecoveryCode(plain)).toBe(c);
    expect(normalizeRecoveryCode(plain.replace(/(.{4})/g, '$1 '))).toBe(c);
  });

  it('reads a written O as zero and a written I or l as one', () => {
    expect(normalizeRecoveryCode('OOOO-IIII-llll-0000-1111-2222-3333-4444')).toBe(
      '0000-1111-1111-0000-1111-2222-3333-4444',
    );
  });

  it('leaves Q alone, because Q is a letter codes really use', () => {
    expect(normalizeRecoveryCode('QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ')).toBe(
      'QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ-QQQQ',
    );
  });

  it('knows when a code is the wrong length', () => {
    expect(looksLikeRecoveryCode(newRecoveryCode())).toBe(true);
    expect(looksLikeRecoveryCode('ABCD-EFGH')).toBe(false);
    expect(looksLikeRecoveryCode('')).toBe(false);
  });
});

describe('getting the passcode back', () => {
  it('returns the passcode to whoever has the paper', async () => {
    const code = newRecoveryCode();
    const blob = await makeRecovery('gel-2026!', code, IT);
    expect(await openRecovery(blob, code)).toBe('gel-2026!');
  });

  it('works however the code was typed', async () => {
    const code = newRecoveryCode();
    const blob = await makeRecovery('gel-2026!', code, IT);
    expect(await openRecovery(blob, code.toLowerCase().replace(/-/g, ' '))).toBe('gel-2026!');
  });

  it('gives nothing to a wrong code', async () => {
    const blob = await makeRecovery('gel-2026!', newRecoveryCode(), IT);
    expect(await openRecovery(blob, newRecoveryCode())).toBeNull();
    expect(await openRecovery(blob, 'not a code at all')).toBeNull();
  });

  it('keeps the passcode out of the stored blob', async () => {
    const blob = await makeRecovery('sumatriptan', newRecoveryCode(), IT);
    expect(JSON.stringify(blob)).not.toContain('sumatriptan');
  });

  it('makes a different blob each time, even for the same passcode and code', async () => {
    const code = newRecoveryCode();
    const a = await makeRecovery('same', code, IT);
    const b = await makeRecovery('same', code, IT);
    expect(a.ct).not.toBe(b.ct);
    expect(await openRecovery(a, code)).toBe('same');
    expect(await openRecovery(b, code)).toBe('same');
  });
});
