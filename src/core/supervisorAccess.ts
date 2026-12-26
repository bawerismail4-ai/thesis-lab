// Dr. Huner's own way in.
//
// The notebook has one key, made from the researcher's passcode. The
// supervisor gets a passcode of his own that opens the same notebook on the
// researcher's devices, and a copy of the notebook that he can carry on his
// own device. In both cases the notebook is opened for READING: he can write
// in the parts that belong to the two of them (messages, meetings and tasks,
// supervision forms), and nothing else accepts a change.
//
// How the first one works: the researcher's passcode is locked away under the
// supervisor's, exactly as the paper recovery key does it. The stored block is
// useless without the supervisor's passcode, and it is thrown away when the
// researcher changes theirs.
//
// What this is not: a wall inside the encryption. Whoever can open the
// notebook can read all of it. The limit on writing is kept by the app.

import { DEFAULT_ITERATIONS, decryptBytes, deriveKey, encryptBytes, fromB64, makeVerifier, randomBytes, toB64 } from './crypto';
import type { Op } from './vault';
import type { RecoveryBlob } from './recovery';

export type Role = 'researcher' | 'supervisor';

/** The sections the supervisor may write in. */
export const SHARED_SECTIONS = ['supervisor', 'meetings', 'supervision'];

export class ReadOnlyError extends Error {
  constructor() {
    super('This part is for reading. Dr. Huner can write in messages, meetings and tasks, and supervision forms.');
    this.name = 'ReadOnlyError';
  }
}

/** Whether the supervisor may make these changes. Nothing may be deleted. */
export function supervisorMay(ops: Op[], colOf: (id: string) => string | undefined): boolean {
  return ops.every((op) => {
    if ('del' in op) return false;
    const was = colOf(op.put.id);
    return SHARED_SECTIONS.includes(op.put.col) && (was === undefined || SHARED_SECTIONS.includes(was));
  });
}

/** Lock the researcher's passcode away under the supervisor's. */
export async function lockUnder(
  passcode: string,
  supervisorPasscode: string,
  iterations = DEFAULT_ITERATIONS,
  now = Date.now(),
): Promise<RecoveryBlob> {
  const salt = randomBytes(16);
  const key = await deriveKey(supervisorPasscode, salt, iterations);
  const sealed = await encryptBytes(key, new TextEncoder().encode(passcode));
  return { v: 1, salt: toB64(salt), iterations, iv: toB64(sealed.iv), ct: toB64(sealed.ct), createdAt: now };
}

/** The researcher's passcode, or null when the supervisor's is wrong. */
export async function openUnder(blob: RecoveryBlob, supervisorPasscode: string): Promise<string | null> {
  try {
    const key = await deriveKey(supervisorPasscode, fromB64(blob.salt), blob.iterations);
    const plain = await decryptBytes(key, { iv: fromB64(blob.iv), ct: fromB64(blob.ct).slice().buffer });
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

/** A key of its own for a copy that leaves with the supervisor. */
export async function newCopyKey(supervisorPasscode: string, iterations = DEFAULT_ITERATIONS) {
  const salt = randomBytes(16);
  const key = await deriveKey(supervisorPasscode, salt, iterations);
  return { key, meta: { salt, iterations, verifier: await makeVerifier(key) } };
}
