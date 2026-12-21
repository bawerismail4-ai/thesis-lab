// Encryption helpers built only on the browser's Web Crypto API.
// - A key is derived from the passcode with PBKDF2 (SHA-256, many rounds),
//   so guessing passcodes is slow.
// - Data is encrypted with AES-GCM (256-bit), which also detects tampering.

/**
 * How many rounds of PBKDF2 stand between a guessed passcode and the data.
 *
 * Every round has to be done again for every guess, so this is what makes
 * guessing slow. It was 600 000 (the figure OWASP recommends as a floor); on a
 * modern processor, which does SHA-256 in hardware, that is only about a tenth
 * of a second, so it was raised. A notebook locked with the old figure is
 * re-locked with this one the first time it is opened — see Vault.strengthen.
 */
export const DEFAULT_ITERATIONS = 2_000_000;

/** What the app used before. Notebooks made then are moved up to the figure above. */
export const OLD_ITERATIONS = 600_000;
const VERIFIER_TEXT = 'thesis-lab:passcode-ok';

const enc = new TextEncoder();
const dec = new TextDecoder();

export interface Sealed {
  iv: Uint8Array;
  ct: ArrayBuffer;
}

export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

export async function deriveKey(
  passcode: string,
  salt: Uint8Array,
  iterations = DEFAULT_ITERATIONS,
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(passcode.normalize('NFC')), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBytes(key: CryptoKey, data: Uint8Array | ArrayBuffer): Promise<Sealed> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, data as BufferSource);
  return { iv, ct };
}

export async function decryptBytes(key: CryptoKey, sealed: Sealed): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv as BufferSource }, key, sealed.ct);
}

export async function encryptJSON(key: CryptoKey, value: unknown): Promise<Sealed> {
  return encryptBytes(key, enc.encode(JSON.stringify(value)));
}

export async function decryptJSON<T>(key: CryptoKey, sealed: Sealed): Promise<T> {
  return JSON.parse(dec.decode(await decryptBytes(key, sealed))) as T;
}

/** A small encrypted known text, used to check a passcode without storing it. */
export function makeVerifier(key: CryptoKey): Promise<Sealed> {
  return encryptBytes(key, enc.encode(VERIFIER_TEXT));
}

export async function checkVerifier(key: CryptoKey, v: Sealed): Promise<boolean> {
  try {
    return dec.decode(await decryptBytes(key, v)) === VERIFIER_TEXT;
  } catch {
    return false;
  }
}

// Base64 helpers (used to put binary values inside JSON headers).
export function toB64(b: Uint8Array | ArrayBuffer): string {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromB64(s: string): Uint8Array {
  const bin = atob(s);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
