import { expect } from 'vitest';
import { inflateRawSync } from 'node:zlib';
import { crc32 } from '../src/export/zip';

const text = (b: Uint8Array) => new TextDecoder().decode(b);

export interface ZipFile {
  path: string;
  body: Uint8Array;
  method: number;
  raw: number;
}

/** Reads an archive back the way a real unzipper does: from the directory. */
export function readZip(bytes: Uint8Array): ZipFile[] {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Find the end-of-central-directory record, which is last.
  let end = -1;
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('no end of central directory');
  const count = dv.getUint16(end + 10, true);
  let at = dv.getUint32(end + 16, true);
  const out: ZipFile[] = [];
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(at, true) !== 0x02014b50) throw new Error('bad directory entry');
    const method = dv.getUint16(at + 10, true);
    const crc = dv.getUint32(at + 16, true);
    const packed = dv.getUint32(at + 20, true);
    const raw = dv.getUint32(at + 24, true);
    const nameLen = dv.getUint16(at + 28, true);
    const localAt = dv.getUint32(at + 42, true);
    const path = text(bytes.subarray(at + 46, at + 46 + nameLen));
    // Now go to the local header and read the bytes it points at.
    if (dv.getUint32(localAt, true) !== 0x04034b50) throw new Error('bad local header');
    const lNameLen = dv.getUint16(localAt + 26, true);
    const lExtraLen = dv.getUint16(localAt + 28, true);
    const start = localAt + 30 + lNameLen + lExtraLen;
    const stored = bytes.subarray(start, start + packed);
    const body = method === 8 ? new Uint8Array(inflateRawSync(stored)) : stored;
    expect(crc32(body)).toBe(crc);
    expect(body.length).toBe(raw);
    out.push({ path, body, method, raw });
    at += 46 + nameLen + dv.getUint16(at + 30, true) + dv.getUint16(at + 32, true);
  }
  return out;
}
