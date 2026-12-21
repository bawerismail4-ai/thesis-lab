// The message file: the way to write to your supervisor with no internet at all.
//
// It holds the same messages the live chat would send, locked with a code you
// agree between you, and saved as an ordinary small file. You send it however
// you like \u2013 email, AirDrop, a memory stick \u2013 and the other app opens it with
// the code. Nothing is uploaded and no server is involved.
//
// The file says nothing about who wrote it, who it is for, when it was made or
// what is inside: only that it is a Thesis Lab message file. Everything else is
// inside the locked part.

import { DEFAULT_ITERATIONS, deriveKey, fromB64, randomBytes, toB64 } from '../core/crypto';
import type { ChatPayload } from './chat';

/** What the first line of the file says, so a wrong file is spotted at once. */
export const MESSAGE_FILE_APP = 'thesis-lab-messages';
export const MESSAGE_FILE_VERSION = 1;

/** Letters and digits that cannot be mistaken for each other when read out. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** How big one file may be, before locking: generous, since nothing is relayed. */
export const MAX_FILE_ATTACHMENT = 8_000_000;
/** How big everything in one message file may be together. */
export const MAX_FILE_MESSAGE = 20_000_000;

export interface MessageFile {
  app: typeof MESSAGE_FILE_APP;
  v: number;
  kdf: { salt: string; iterations: number };
  iv: string;
  data: string;
}

/** What is inside, once it is unlocked. */
export interface MessageBundle {
  v: number;
  messages: ChatPayload[];
}

export class MessageFileError extends Error {}

/**
 * A code for a file sent to someone you are not linked with: sixteen letters
 * and digits in groups of four, about 79 bits. It is slow to try codes against
 * the file, because the key is worked out with 2 000 000 rounds.
 */
export function newFileCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const code = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return (code.match(/.{1,4}/g) ?? []).join('-');
}

/** Letters and digits only, in lower case: how the code is read everywhere. */
export function tidyFileCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/[oil]/g, (c) => ({ o: '0', i: '1', l: '1' })[c] ?? c);
}

/** Short enough to be a slip of the finger rather than a code. */
export function isFileCode(raw: string): boolean {
  return tidyFileCode(raw).length >= 8;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Locks a set of messages into one file. */
export async function packMessages(
  messages: ChatPayload[],
  code: string,
  iterations = DEFAULT_ITERATIONS,
): Promise<Uint8Array> {
  if (!messages.length) throw new MessageFileError('There is nothing to send yet.');
  if (!isFileCode(code)) throw new MessageFileError('That code is too short.');
  const salt = randomBytes(16);
  const key = await deriveKey(tidyFileCode(code), salt, iterations);
  const iv = randomBytes(12);
  const bundle: MessageBundle = { v: MESSAGE_FILE_VERSION, messages };
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    enc.encode(JSON.stringify(bundle)),
  );
  const file: MessageFile = {
    app: MESSAGE_FILE_APP,
    v: MESSAGE_FILE_VERSION,
    kdf: { salt: toB64(salt), iterations },
    iv: toB64(iv),
    data: toB64(ct),
  };
  return enc.encode(JSON.stringify(file));
}

/** Checks the outside of a file without needing the code. */
export function readMessageFile(bytes: Uint8Array): MessageFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(dec.decode(bytes));
  } catch {
    throw new MessageFileError('That is not a message file. Pick the file your supervisor sent you.');
  }
  const file = parsed as MessageFile;
  if (!file || typeof file !== 'object' || file.app !== MESSAGE_FILE_APP) {
    throw new MessageFileError('That is not a message file. Pick the file your supervisor sent you.');
  }
  if (typeof file.v !== 'number' || file.v > MESSAGE_FILE_VERSION) {
    throw new MessageFileError('That file was made by a newer version of the app. Update this app and try again.');
  }
  if (!file.kdf || typeof file.kdf.salt !== 'string' || typeof file.iv !== 'string' || typeof file.data !== 'string') {
    throw new MessageFileError('That message file is damaged. Ask for it to be sent again.');
  }
  const rounds = Number(file.kdf.iterations);
  if (!Number.isFinite(rounds) || rounds < 1000 || rounds > 5_000_000) {
    throw new MessageFileError('That message file is damaged. Ask for it to be sent again.');
  }
  return file;
}

/** Unlocks a file with the code. */
export async function openMessageFile(bytes: Uint8Array, code: string): Promise<ChatPayload[]> {
  const file = readMessageFile(bytes);
  const key = await deriveKey(tidyFileCode(code), fromB64(file.kdf.salt), Number(file.kdf.iterations));
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(file.iv) as BufferSource },
      key,
      fromB64(file.data) as BufferSource,
    );
  } catch {
    throw new MessageFileError('That code does not open this file. Check it letter by letter and try again.');
  }
  let bundle: MessageBundle;
  try {
    bundle = JSON.parse(dec.decode(plain)) as MessageBundle;
  } catch {
    throw new MessageFileError('That message file is damaged. Ask for it to be sent again.');
  }
  const messages = Array.isArray(bundle?.messages) ? bundle.messages : [];
  const good = messages.filter((m) => m && typeof m === 'object' && typeof m.mid === 'string' && m.v === 1);
  if (!good.length) throw new MessageFileError('That file opened, but there were no messages in it.');
  return good;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** What the saved file is called. */
export function messageFileName(t = Date.now()): string {
  const d = new Date(t);
  // A .json name on purpose: every phone, laptop and mail server already knows
  // what to do with it, so AirDrop and email never refuse it. What is inside is
  // locked, so the plain name gives nothing away.
  return `thesis-message-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}
