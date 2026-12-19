// The pairing link that connects your app to your supervisor's app.
//
// The link holds one secret code. Everything else is worked out from it:
// the hidden "room" name the two apps listen on, and the key that locks every
// message. The code never leaves your two devices, so the relay servers that
// pass the messages on only ever see sealed blocks of bytes.

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alike letters

export interface ChatLink {
  /** The shared secret. Anyone who has it can read the conversation. */
  code: string;
  /** What this device calls itself. */
  myName: string;
  /** What this device calls the other person. */
  peerName: string;
  createdAt: number;
  /**
   * Which end of the conversation this is: 'a' made the link, 'b' joined it.
   * Two devices of the same person share a side, so each shows the other's
   * messages as “Me”.
   */
  side?: 'a' | 'b';
}

/** A fresh code: 26 letters and digits, about 128 bits of secret. */
export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(26));
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function tidyCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/[oil]/g, (c) => ({ o: '0', i: '1', l: '1' })[c] ?? c);
}

export function isCode(raw: string): boolean {
  return tidyCode(raw).length >= 20;
}

/** Groups the code in blocks of six so it can be read out loud. */
export function prettyCode(code: string): string {
  return (code.match(/.{1,6}/g) ?? []).join('-');
}

async function hkdf(code: string, info: string, bytes: number): Promise<ArrayBuffer> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'HKDF', false, ['deriveBits']);
  return crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new TextEncoder().encode('thesis-lab/chat/v1'),
      info: new TextEncoder().encode(info),
    },
    material,
    bytes * 8,
  );
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export interface ChatKeys {
  /** Signing seed for the relay protocol (both devices share it). */
  seed: Uint8Array;
  /** The key every message is locked with. */
  contentKey: CryptoKey;
  /** The hidden room name messages are tagged with. */
  room: string;
}

/** Works the room name and the keys out of the code. */
export async function deriveKeys(code: string): Promise<ChatKeys> {
  const [seed, keyBits, roomBits] = await Promise.all([
    hkdf(code, 'relay-identity', 32),
    hkdf(code, 'message-key', 32),
    hkdf(code, 'room', 16),
  ]);
  return {
    seed: new Uint8Array(seed),
    contentKey: await crypto.subtle.importKey('raw', keyBits, 'AES-GCM', false, ['encrypt', 'decrypt']),
    room: 'tl1' + hex(roomBits),
  };
}

/** The link you send your supervisor. */
export function inviteUrl(code: string, base = location.href): string {
  const url = new URL(base);
  url.hash = `#/supervisor?join=${code}`;
  return url.toString();
}

/** Reads a code out of a pasted link, or out of the code itself. */
export function codeFromText(text: string): string | null {
  const fromUrl = /[?&]join=([a-z0-9]+)/i.exec(text);
  const candidate = fromUrl ? fromUrl[1] : text;
  const code = tidyCode(candidate);
  return isCode(code) ? code : null;
}
