import { DEFAULT_ITERATIONS, checkVerifier, deriveKey, encryptBytes, decryptBytes, fromB64, toB64 } from './crypto';
import type { VaultMeta } from './db';
import type { Change, Rec } from './types';
import type { Snapshot, Vault } from './vault';
import { openRecovery, type RecoveryBlob } from './recovery';
import type { LedgerEntry } from './ledger';
import { newCopyKey } from './supervisorAccess';
import { COL_SECRET } from './types';

// Backup file layout (one binary file, fully encrypted):
//   "TLBACKUP" (8 bytes) | header length (4 bytes) | header (JSON, readable)
//   | encrypted payload (AES-GCM, key from the passcode + salt in the header)
// The readable header only says when the backup was made and how to derive
// the key. Everything else is inside the encrypted payload.

const MAGIC = 'TLBACKUP';
/**
 * 1 - the original layout.
 * 2 - the same, plus an optional `recovery` block in the readable header, so a
 *     backup can also be opened with the paper recovery key.
 * 3 - the same again, plus the tamper-evident ledger inside the encrypted
 *     payload, so the chain of changes survives moving to another device.
 *
 * Versions 1 and 2 still restore exactly as before — a file without a ledger
 * simply restores without one — and nothing has been re-encrypted. The
 * encryption itself has not changed since version 1.
 */
export const BACKUP_FORMAT_VERSION = 3;
/**
 * 4 - a copy made for the supervisor, locked with the supervisor's passcode
 *     and marked so that it opens for reading. It has a number of its own so
 *     that an app from before this existed refuses it, instead of opening it
 *     as if it were the researcher's.
 */
export const SUPERVISOR_COPY_VERSION = 4;
const enc = new TextEncoder();
const dec = new TextDecoder();

export interface BackupHeader {
  format: 'thesis-lab-backup';
  version: number;
  createdAt: number;
  salt: string;
  iterations: number;
  verifier: { iv: string; ct: string };
  iv: string;
  /** Only in version 2 and later, and only when a recovery key exists. */
  recovery?: RecoveryBlob;
}

interface PayloadIndex {
  records: Rec[];
  history: Change[];
  files: { id: string; offset: number; length: number }[];
  /** Version 3 and later. Older backups have none, and restore without one. */
  ledger?: LedgerEntry[];
  /** Version 4: this is the supervisor's copy. Inside the locked part, so it cannot be edited away. */
  reader?: true;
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

/**
 * Lay a whole snapshot out as one block of bytes: a short index, then every
 * file end to end.
 *
 * With `release`, each photograph is let go as soon as it has been copied
 * into the block. That matters on a phone: a notebook with five hundred
 * photographs is well over a hundred megabytes, and holding the pictures
 * twice over — once decrypted, once packed — is what makes a backup run out
 * of memory. The snapshot is left empty afterwards, so only pass `release`
 * when nothing else is going to read it.
 */
export function packSnapshot(snap: Snapshot, release = false, reader = false): Uint8Array {
  let offset = 0;
  const files = snap.files.map((f) => {
    const e = { id: f.id, offset, length: f.bytes.byteLength };
    offset += f.bytes.byteLength;
    return e;
  });
  const index: PayloadIndex = { records: snap.records, history: snap.history, files, ledger: snap.ledger ?? [] };
  if (reader) index.reader = true;
  const json = enc.encode(JSON.stringify(index));
  const head = u32(json.byteLength);
  const total = head.byteLength + json.byteLength + offset;
  const out = new Uint8Array(total);
  out.set(head, 0);
  out.set(json, head.byteLength);
  let at = head.byteLength + json.byteLength;
  for (let i = 0; i < snap.files.length; i++) {
    const f = snap.files[i];
    out.set(f.bytes, at);
    at += f.bytes.byteLength;
    if (release) f.bytes = EMPTY;
  }
  return out;
}

const EMPTY = new Uint8Array(0);

export function unpackSnapshot(buf: Uint8Array): Snapshot & { reader?: true } {
  const len = new DataView(buf.buffer, buf.byteOffset).getUint32(0);
  const index = JSON.parse(dec.decode(buf.subarray(4, 4 + len))) as PayloadIndex;
  const base = 4 + len;
  return {
    records: index.records,
    history: index.history ?? [],
    ledger: index.ledger ?? [],
    ...(index.reader ? { reader: true as const } : {}),
    // Views into the block, not copies of it: copying every picture out would
    // double the memory a restore needs at its worst moment. The block itself
    // is let go once the pictures have been locked away again.
    files: index.files.map((f) => ({ id: f.id, bytes: buf.subarray(base + f.offset, base + f.offset + f.length) })),
  };
}

/** Make an encrypted backup of everything, using the current passcode. */
/** What a backup is doing at the moment, in words a person can read. */
export type BackupStage = { what: string; done?: number; total?: number };

export async function createBackup(
  vault: Vault,
  now = Date.now(),
  onStage?: (stage: BackupStage) => void,
): Promise<{ bytes: Uint8Array; info: BackupInfo }> {
  const meta = await vault.meta();
  onStage?.({ what: 'Collecting your entries and photographs' });
  const snap = await vault.snapshot((done, total) =>
    onStage?.({ what: 'Collecting your entries and photographs', done, total }),
  );
  onStage?.({ what: 'Putting it all together' });
  // The counts are taken before packing, because packing empties the snapshot
  // to keep only one copy of the photographs in memory at a time.
  const info: BackupInfo = {
    createdAt: now,
    records: snap.records.filter((r) => !r.col.startsWith('_')).length,
    files: snap.files.length,
  };
  // A backup of the supervisor's copy is still the supervisor's copy.
  const reader = await vault.isSupervisorDevice();
  const payload = packSnapshot(snap, true, reader);
  onStage?.({ what: 'Locking it with your passcode' });
  const sealed = await encryptBytes(vault.currentKey(), payload);
  onStage?.({ what: 'Finishing the file' });
  const header: BackupHeader = {
    format: 'thesis-lab-backup',
    version: reader ? SUPERVISOR_COPY_VERSION : BACKUP_FORMAT_VERSION,
    createdAt: now,
    salt: toB64(meta.salt),
    iterations: meta.iterations,
    verifier: { iv: toB64(meta.verifier.iv), ct: toB64(meta.verifier.ct) },
    iv: toB64(sealed.iv),
  };
  // If a paper recovery key exists, the backup carries it too: a backup file
  // whose passcode has been forgotten is no better than no backup at all.
  const rec = await vault.recovery();
  if (rec) header.recovery = rec;
  const h = enc.encode(JSON.stringify(header));
  const bytes = concat([enc.encode(MAGIC), u32(h.byteLength), h, new Uint8Array(sealed.ct)]);
  return { bytes, info };
}

/**
 * A copy of the notebook for the supervisor's own device.
 *
 * It is locked with the supervisor's passcode, not the researcher's, so
 * neither has to know the other's. What is only the researcher's business
 * stays behind: the pairing keys of the chat, and the undo history, which
 * holds everything that was ever written and taken back.
 */
export async function createSupervisorCopy(
  vault: Vault,
  supervisorPasscode: string,
  iterations = DEFAULT_ITERATIONS,
  now = Date.now(),
): Promise<{ bytes: Uint8Array; info: BackupInfo }> {
  const snap = await vault.snapshot();
  snap.records = snap.records.filter((r) => r.col !== COL_SECRET);
  snap.history = [];
  const info: BackupInfo = { createdAt: now, ...countSnapshot(snap) };
  const { key, meta } = await newCopyKey(supervisorPasscode, iterations);
  const sealed = await encryptBytes(key, packSnapshot(snap, true, true));
  const header: BackupHeader = {
    format: 'thesis-lab-backup',
    version: SUPERVISOR_COPY_VERSION,
    createdAt: now,
    salt: toB64(meta.salt),
    iterations,
    verifier: { iv: toB64(meta.verifier.iv), ct: toB64(meta.verifier.ct) },
    iv: toB64(sealed.iv),
  };
  const h = enc.encode(JSON.stringify(header));
  return { bytes: concat([enc.encode(MAGIC), u32(h.byteLength), h, new Uint8Array(sealed.ct)]), info };
}

export class BackupError extends Error {}

/** Read and check the readable part of a backup file. Throws BackupError if it is not one. */
export function readBackupHeader(bytes: Uint8Array): { header: BackupHeader; body: Uint8Array } {
  if (bytes.byteLength < 12 || dec.decode(bytes.subarray(0, 8)) !== MAGIC) {
    throw new BackupError('This is not a Thesis Lab backup file.');
  }
  const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(8);
  let header: BackupHeader;
  try {
    header = JSON.parse(dec.decode(bytes.subarray(12, 12 + len)));
  } catch {
    throw new BackupError('The backup file is damaged.');
  }
  if (header.format !== 'thesis-lab-backup') throw new BackupError('This is not a Thesis Lab backup file.');
  if (!Number.isInteger(header.iterations) || header.iterations < 1000 || header.iterations > 10_000_000) {
    throw new BackupError('The backup file is damaged.');
  }
  if (header.version > SUPERVISOR_COPY_VERSION) {
    throw new BackupError('This backup was made by a newer version of the app. Please update the app first.');
  }
  return { header, body: bytes.subarray(12 + len) };
}

export function backupDate(bytes: Uint8Array): number {
  return readBackupHeader(bytes).header.createdAt;
}

/**
 * Open a backup with its passcode and replace all data on this device.
 * Afterwards the passcode of this device is the backup's passcode.
 */
/**
 * Open a backup file with its passcode and hand back what is inside, without
 * touching anything on this device. Used by restore, by "Verify backup" and
 * by the merge restore.
 */
export async function openBackup(
  bytes: Uint8Array,
  passcode: string,
): Promise<{ header: BackupHeader; key: CryptoKey; snapshot: Snapshot & { reader?: true } }> {
  const { header, body } = readBackupHeader(bytes);
  const key = await deriveKey(passcode, fromB64(header.salt), header.iterations);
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
  let snapshot: Snapshot & { reader?: true };
  try {
    snapshot = unpackSnapshot(new Uint8Array(payload));
  } catch {
    throw new BackupError('The backup file is damaged: the contents could not be read.');
  }
  return { header, key, snapshot };
}

/**
 * The passcode a backup file's paper recovery key unlocks, or null when the
 * file has no recovery block or the code is wrong. Nothing is written.
 */
export async function passcodeFromBackupRecovery(bytes: Uint8Array, code: string): Promise<string | null> {
  const { header } = readBackupHeader(bytes);
  if (!header.recovery) return null;
  return openRecovery(header.recovery, code);
}

/** Whether this backup file can also be opened with a paper recovery key. */
export function backupHasRecovery(bytes: Uint8Array): boolean {
  return readBackupHeader(bytes).header.recovery !== undefined;
}

/** How many of a snapshot's records and files a person would recognise. */
export function countSnapshot(snap: Snapshot): { records: number; files: number } {
  return { records: snap.records.filter((r) => !r.col.startsWith('_')).length, files: snap.files.length };
}

/**
 * Open a backup with its passcode and replace all data on this device.
 * Afterwards the passcode of this device is the backup's passcode.
 */
export async function restoreBackup(vault: Vault, bytes: Uint8Array, passcode: string): Promise<BackupInfo> {
  const { header, key, snapshot } = await openBackup(bytes, passcode);
  const meta: VaultMeta = {
    salt: fromB64(header.salt),
    iterations: header.iterations,
    verifier: { iv: fromB64(header.verifier.iv), ct: fromB64(header.verifier.ct).slice().buffer },
  };
  await vault.replaceAll(snapshot, key, meta, {
    label: `Everything replaced from a backup made ${new Date(header.createdAt).toISOString().slice(0, 10)}`,
    op: 'restore',
  });
  // The file decides whose device this is from now on.
  if (snapshot.reader) await vault.setMeta('reader', true);
  else await vault.deleteMeta('reader');
  await vault.deleteMeta('supervisor');
  vault.role = snapshot.reader ? 'supervisor' : 'researcher';
  await vault.setMeta('lastBackupAt', header.createdAt);
  return { createdAt: header.createdAt, ...countSnapshot(snapshot) };
}

export function supervisorCopyName(t = Date.now()): string {
  return backupFileName(t).replace('thesis-lab-backup', 'bawars-lab-for-dr-huner');
}

export function backupFileName(t = Date.now()): string {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `thesis-lab-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.tlbackup`;
}
