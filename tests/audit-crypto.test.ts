/**
 * The security properties themselves, checked by behaviour rather than by
 * reading the code: a unique IV every time, authentication that catches a
 * single flipped byte, a key that cannot be read out, and a wrong passcode
 * that fails rather than returning something.
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ITERATIONS,
  OLD_ITERATIONS,
  decryptBytes,
  deriveKey,
  encryptBytes,
  randomBytes,
} from '../src/core/crypto';

/** Bytes as hex, without Node's Buffer. */
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

const IT = 1000; // the real 2,000,000 would take minutes per call

describe('the passcode stretching', () => {
  it('is set well above the current OWASP floor for PBKDF2-SHA-256', () => {
    expect(DEFAULT_ITERATIONS).toBeGreaterThanOrEqual(600_000);
    expect(DEFAULT_ITERATIONS).toBe(2_000_000);
    expect(OLD_ITERATIONS).toBeGreaterThanOrEqual(600_000);
  });

  it('gives a different key for a different salt, so two notebooks never share one', async () => {
    const pass = 'violet kettle maple otter';
    const s1 = randomBytes(16);
    const s2 = randomBytes(16);
    expect(hex(s1) === hex(s2)).toBe(false);
    const k1 = await deriveKey(pass, s1, IT);
    const k2 = await deriveKey(pass, s2, IT);
    const data = new TextEncoder().encode('gellan 0.5 % w/v');
    const a = await encryptBytes(k1, data);
    await expect(decryptBytes(k2, a)).rejects.toThrow();
  });

  it('cannot be exported from the browser once derived', async () => {
    const key = await deriveKey('violet kettle maple otter', randomBytes(16), IT);
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  it('treats the same passcode typed in different Unicode forms as the same', async () => {
    // "é" composed vs decomposed: the same passcode to a person.
    const salt = randomBytes(16);
    const k1 = await deriveKey('caf\u00e9 kettle', salt, IT);
    const k2 = await deriveKey('cafe\u0301 kettle', salt, IT);
    const sealed = await encryptBytes(k1, new TextEncoder().encode('x'));
    await expect(decryptBytes(k2, sealed)).resolves.toBeDefined();
  });
});

describe('AES-GCM, as used', () => {
  const data = new TextEncoder().encode('Batch F7: 0.45 % gellan, 0.125 % DDM');

  it('never repeats an IV, even encrypting identical data', async () => {
    const key = await deriveKey('violet kettle maple otter', randomBytes(16), IT);
    const seen = new Set<string>();
    const cts = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const s = await encryptBytes(key, data);
      expect(s.iv.length).toBe(12); // 96 bits, the size GCM is specified for
      seen.add(hex(s.iv));
      cts.add(hex(new Uint8Array(s.ct)));
    }
    expect(seen.size).toBe(50);
    expect(cts.size).toBe(50); // identical input, 50 different ciphertexts
  });

  it('refuses a single flipped byte of ciphertext', async () => {
    const key = await deriveKey('violet kettle maple otter', randomBytes(16), IT);
    const sealed = await encryptBytes(key, data);
    const bytes = new Uint8Array(sealed.ct);
    for (const at of [0, Math.floor(bytes.length / 2), bytes.length - 1]) {
      const bad = bytes.slice();
      bad[at]! ^= 0x01;
      await expect(decryptBytes(key, { iv: sealed.iv, ct: bad.buffer })).rejects.toThrow();
    }
  });

  it('refuses a flipped byte of the IV', async () => {
    const key = await deriveKey('violet kettle maple otter', randomBytes(16), IT);
    const sealed = await encryptBytes(key, data);
    const iv = sealed.iv.slice();
    iv[5]! ^= 0x01;
    await expect(decryptBytes(key, { iv, ct: sealed.ct })).rejects.toThrow();
  });

  it('refuses the wrong passcode instead of returning rubbish', async () => {
    const salt = randomBytes(16);
    const right = await deriveKey('violet kettle maple otter', salt, IT);
    const wrong = await deriveKey('violet kettle maple otteR', salt, IT);
    const sealed = await encryptBytes(right, data);
    await expect(decryptBytes(wrong, sealed)).rejects.toThrow();
    const back = await decryptBytes(right, sealed);
    expect(new TextDecoder().decode(back)).toBe('Batch F7: 0.45 % gellan, 0.125 % DDM');
  });

  it('carries a 16-byte authentication tag, so the ciphertext is longer than the data', async () => {
    const key = await deriveKey('violet kettle maple otter', randomBytes(16), IT);
    const sealed = await encryptBytes(key, data);
    expect(sealed.ct.byteLength).toBe(data.byteLength + 16);
  });
});

describe('the random source', () => {
  it('is the browser CSPRNG and does not repeat', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(hex(randomBytes(16)));
    expect(seen.size).toBe(200);
  });

  it('produces bytes spread across the whole range', () => {
    const b = randomBytes(20000);
    const buckets = new Array(16).fill(0);
    for (const x of b) buckets[x >> 4]!++;
    // every sixteenth of the range should appear roughly 1250 times
    for (const count of buckets) expect(count).toBeGreaterThan(1000);
  });
});
