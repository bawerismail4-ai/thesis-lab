// The paper recovery key.
//
// A forgotten passcode normally means the data is gone: there is no server
// holding a copy and no "reset password" link, because nothing leaves the
// device. That is the price of real encryption, and for a thesis it is a
// frightening price.
//
// The recovery key softens it without weakening anything. The app makes a long
// random code, shows it once, and asks for it to be written on paper. The
// passcode is encrypted with that code and the result is kept on the device
// (and inside backups). Whoever holds the paper can open the notebook; whoever
// does not is exactly where they were before — the code is 160 random bits,
// far beyond guessing.
//
// So the trade is: the data is now as safe as the piece of paper. Keep the
// paper away from the computer, and it is a good trade.

import { DEFAULT_ITERATIONS, decryptBytes, deriveKey, encryptBytes, fromB64, randomBytes, toB64 } from './crypto';

/** Crockford base 32: no I, L, O or U, so nothing can be misread as 1 or 0. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const GROUP = 4;
/** 20 random bytes = 160 bits = 32 characters in eight groups. */
export const RECOVERY_BYTES = 20;

export interface RecoveryBlob {
  v: 1;
  salt: string;
  iterations: number;
  iv: string;
  ct: string;
  createdAt: number;
}

/** Turn random bytes into the code that goes on paper. */
export function encodeRecoveryCode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out.match(new RegExp(`.{1,${GROUP}}`, 'g'))!.join('-');
}

/** A fresh recovery code. */
export function newRecoveryCode(): string {
  return encodeRecoveryCode(randomBytes(RECOVERY_BYTES));
}

/**
 * Accept the code however it was typed: lower case, with or without dashes or
 * spaces, and with the usual slips of the pen (O for zero, I or l for one).
 */
export function normalizeRecoveryCode(input: string): string {
  const cleaned = input
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-Z]/g, '')
    .split('')
    .filter((c) => ALPHABET.includes(c))
    .join('');
  return cleaned.match(new RegExp(`.{1,${GROUP}}`, 'g'))?.join('-') ?? '';
}

/** Whether a typed code is the right length to be one of ours. */
export function looksLikeRecoveryCode(input: string): boolean {
  return normalizeRecoveryCode(input).replace(/-/g, '').length === Math.ceil((RECOVERY_BYTES * 8) / 5);
}

/** Lock the passcode away under the recovery code. */
export async function makeRecovery(
  passcode: string,
  code: string,
  iterations = DEFAULT_ITERATIONS,
  now = Date.now(),
): Promise<RecoveryBlob> {
  const salt = randomBytes(16);
  const key = await deriveKey(normalizeRecoveryCode(code), salt, iterations);
  const sealed = await encryptBytes(key, new TextEncoder().encode(passcode));
  return { v: 1, salt: toB64(salt), iterations, iv: toB64(sealed.iv), ct: toB64(sealed.ct), createdAt: now };
}

/** Get the passcode back from a recovery code, or null if the code is wrong. */
export async function openRecovery(blob: RecoveryBlob, code: string): Promise<string | null> {
  try {
    const key = await deriveKey(normalizeRecoveryCode(code), fromB64(blob.salt), blob.iterations);
    const plain = await decryptBytes(key, { iv: fromB64(blob.iv), ct: fromB64(blob.ct).slice().buffer });
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}
