import { checkVerifier, deriveKey, encryptBytes, decryptBytes, fromB64, toB64 } from './crypto';
import type { VaultMeta } from './db';
import type { Change, Rec } from './types';
import type { Snapshot, Vault } from './vault';

// Backup file layout (one binary file, fully encrypted):
//   "TLBACKUP" (8 bytes) | header length (4 bytes) | header (JSON, readable)
//   | encrypted payload (AES-GCM, key from the passcode + salt in the header)
// The readable header only says when the backup was made and how to derive
// the key. Everything else is inside the encrypted payload.

const MAGIC = 'TLBACKUP';
export const BACKUP_FORMAT_VERSION = 1;
const enc = new TextEncoder();
const dec = new TextDecoder();

interface Header {
  format: 'thesis-lab-backup';
  version: number;
  createdAt: number;
  salt: string;
  iterations: number;
  verifier: { iv: string; ct: string };
  iv: string;
}

interface PayloadIndex {
  records: Rec[];
  history: Change[];
  files: { id: string; offset: number; length: number }[];
}

export interface BackupInfo {
  createdAt: number;
  records: number;
  files: number;
}

function u32(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n);
  return b;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((s, p) => s + p.byteLength, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  return out;
}

export function packSnapshot(snap: Snapshot): Uint8Array {
  let offset = 0;
  const files = snap.files.map((f) => {
    const e = { id: f.id, offset, length: f.bytes.byteLength };
    offset += f.bytes.byteLength;
    return e;
  });
  const index: PayloadIndex = { records: snap.records, history: snap.history, files };
  const json = enc.encode(JSON.stringify(index));
  return concat([u32(json.byteLength), json, ...snap.files.map((f) => f.bytes)]);
}

export function unpackSnapshot(buf: Uint8Array): Snapshot {
  const len = new DataView(buf.buffer, buf.byteOffset).getUint32(0);
  const index = JSON.parse(dec.decode(buf.subarray(4, 4 + len))) as PayloadIndex;
  const base = 4 + len;
  return {
    records: index.records,
    history: index.history ?? [],
    files: index.files.map((f) => ({ id: f.id, bytes: buf.slice(base + f.offset, base + f.offset + f.length) })),
  };
}

/** Make an encrypted backup of everything, using the current passcode. */
export async function createBackup(vault: Vault, now = Date.now()): Promise<{ bytes: Uint8Array; info: BackupInfo }> {
  const meta = await vault.meta();
  const snap = await vault.snapshot();
  const payload = packSnapshot(snap);
  const sealed = await encryptBytes(vault.currentKey(), payload);
  const header: Header = {
    format: 'thesis-lab-backup',
    version: BACKUP_FORMAT_VERSION,
    createdAt: now,
    salt: toB64(meta.salt),
    iterations: meta.iterations,
    verifier: { iv: toB64(meta.verifier.iv), ct: toB64(meta.verifier.ct) },
    iv: toB64(sealed.iv),
  };
  const h = enc.encode(JSON.stringify(header));
  const bytes = concat([enc.encode(MAGIC), u32(h.byteLength), h, new Uint8Array(sealed.ct)]);
  return {
    bytes,
    info: { createdAt: now, records: snap.records.filter((r) => !r.col.startsWith('_')).length, files: snap.files.length },
  };
}

export class BackupError extends Error {}

function readHeader(bytes: Uint8Array): { header: Header; body: Uint8Array } {
  if (bytes.byteLength < 12 || dec.decode(bytes.subarray(0, 8)) !== MAGIC) {
    throw new BackupError('This is not a Thesis Lab backup file.');
  }
  const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(8);
  let header: Header;
  try {
    header = JSON.parse(dec.decode(bytes.subarray(12, 12 + len)));
  } catch {
    throw new BackupError('The backup file is damaged.');
  }
  if (header.format !== 'thesis-lab-backup') throw new BackupError('This is not a Thesis Lab backup file.');
  if (!Number.isInteger(header.iterations) || header.iterations < 1000 || header.iterations > 10_000_000) {
    throw new BackupError('The backup file is damaged.');
  }
  if (header.version > BACKUP_FORMAT_VERSION) {
    throw new BackupError('This backup was made by a newer version of the app. Please update the app first.');
  }
  return { header, body: bytes.subarray(12 + len) };
}

export function backupDate(bytes: Uint8Array): number {
  return readHeader(bytes).header.createdAt;
}

/**
 * Open a backup with its passcode and replace all data on this device.
 * Afterwards the passcode of this device is the backup's passcode.
 */
export async function restoreBackup(vault: Vault, bytes: Uint8Array, passcode: string): Promise<BackupInfo> {
  const { header, body } = readHeader(bytes);
  const salt = fromB64(header.salt);
  const key = await deriveKey(passcode, salt, header.iterations);
  const verifier = { iv: fromB64(header.verifier.iv), ct: fromB64(header.verifier.ct).slice().buffer };
  if (!(await checkVerifier(key, verifier))) {
    throw new BackupError('Wrong passcode for this backup. Use the passcode that was active when the backup was made.');
  }
  let payload: ArrayBuffer;
  try {
    payload = await decryptBytes(key, { iv: fromB64(header.iv), ct: body.slice().buffer });
  } catch {
    throw new BackupError('The backup file is damaged or incomplete.');
  }
  const snap = unpackSnapshot(new Uint8Array(payload));
  const meta: VaultMeta = { salt, iterations: header.iterations, verifier };
  await vault.replaceAll(snap, key, meta);
  await vault.setMeta('lastBackupAt', header.createdAt);
  return {
    createdAt: header.createdAt,
    records: snap.records.filter((r) => !r.col.startsWith('_')).length,
    files: snap.files.length,
  };
}

export function backupFileName(t = Date.now()): string {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `thesis-lab-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.tlbackup`;
}
