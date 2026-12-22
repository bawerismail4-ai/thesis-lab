// Keeping the last few backups on the device, and checking that a backup
// really can be opened.
//
// A backup file is already encrypted with the passcode that was in use when it
// was made, so keeping one in the database adds no risk: without that passcode
// it is a block of noise. Keeping several means a mistake made on Tuesday can
// still be undone on Friday — a single backup that was overwritten this
// morning is no protection against a batch deleted yesterday.

import type { BackupRow, ThesisDB } from './db';
import { openBackup, type BackupInfo } from './backup';
import type { Snapshot } from './vault';
import { COL_SCHEMA, COL_SETTINGS, type Rec, type SectionSchema } from './types';
import { collectFileIds } from './vault';

export interface KeptBackup {
  id: string;
  createdAt: number;
  size: number;
  records: number;
  files: number;
  how: 'manual' | 'auto' | 'safety';
  savedTo?: string;
}

const strip = ({ bytes: _bytes, ...rest }: BackupRow): KeptBackup => rest;

/** An id that sorts by time and is readable in a file name. */
export function backupId(createdAt: number, suffix = ''): string {
  const d = new Date(createdAt);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}` +
    (suffix ? `-${suffix}` : '')
  );
}

/**
 * Which kept backups to throw away, newest kept first.
 *
 * It is not simply "the newest N": one backup from each of the last few days
 * is far more useful than five from this afternoon. So the newest `keep` are
 * kept, and on top of that the newest backup of each of the last `keepDays`
 * separate days, so there is always something to go back to.
 */
export function toPrune(list: KeptBackup[], keep: number, keepDays = 7): string[] {
  const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
  // Safety copies, taken just before the app changed how data is stored, are
  // never thrown away automatically. They are the only way back if a change
  // of that kind went wrong, and there are only ever a handful of them.
  const safety = new Set(sorted.filter((b) => b.how === 'safety').map((b) => b.id));
  const keptIds = new Set(sorted.slice(0, Math.max(1, keep)).map((b) => b.id));
  const dayOf = (t: number) => new Date(t).toDateString();
  const seenDays = new Set<string>();
  for (const b of sorted) {
    const day = dayOf(b.createdAt);
    if (seenDays.has(day)) continue;
    seenDays.add(day);
    if (seenDays.size <= keepDays) keptIds.add(b.id);
  }
  return sorted.filter((b) => !keptIds.has(b.id) && !safety.has(b.id)).map((b) => b.id);
}

export async function listKeptBackups(db: ThesisDB): Promise<KeptBackup[]> {
  const rows = await db.backups.toArray();
  return rows.sort((a, b) => b.createdAt - a.createdAt).map(strip);
}

export async function getKeptBackup(db: ThesisDB, id: string): Promise<Uint8Array | null> {
  const row = await db.backups.get(id);
  return row ? new Uint8Array(row.bytes) : null;
}

export async function deleteKeptBackup(db: ThesisDB, id: string): Promise<void> {
  await db.backups.delete(id);
}

/**
 * How big a backup may be before the app stops keeping a copy of it on the
 * device.
 *
 * The rolling copies are a safety net for a save that goes wrong, not a place
 * to store the notebook twice. A notebook full of photographs makes a backup
 * of hundreds of megabytes, and several copies of that would fill a phone and
 * make every backup crawl — on one test a 156 MB copy never finished being
 * written at all. Above this size the file is still made and still saved
 * wherever the user puts it; only the extra copy on the device is skipped,
 * and the user is told so.
 */
export const KEEP_LIMIT_BYTES = 48 * 1024 * 1024;

/** Why a backup of this size is not being copied onto the device, if it is not. */
export async function whyNotKept(size: number): Promise<string | null> {
  if (size > KEEP_LIMIT_BYTES) {
    return (
      `This backup is ${Math.round(size / 1e6)} MB, which is too big to keep a second copy of on this ` +
      'device. The file itself is fine — save it to your Files, a cloud drive or a USB stick.'
    );
  }
  try {
    const est = await navigator.storage?.estimate?.();
    const free = (est?.quota ?? 0) - (est?.usage ?? 0);
    if (est?.quota && free < size * 2) {
      return (
        'There is not enough free space on this device to keep a second copy of this backup. ' +
        'The file itself is fine — save it somewhere outside the device.'
      );
    }
  } catch {
    // no way to ask: go ahead and try
  }
  return null;
}

/**
 * Put a finished backup file into the rolling store and prune the old ones.
 *
 * Returns null when the copy was deliberately skipped, with the reason in
 * `skipped`; the backup itself is unaffected either way.
 */
export async function keepBackup(
  db: ThesisDB,
  bytes: Uint8Array,
  info: BackupInfo,
  how: 'manual' | 'auto' | 'safety',
  keep: number,
  savedTo?: string,
): Promise<KeptBackup | null> {
  const why = await whyNotKept(bytes.byteLength);
  if (why) {
    lastSkip = why;
    return null;
  }
  lastSkip = null;
  const copy = bytes.slice();
  const row: BackupRow = {
    id: backupId(info.createdAt, how === 'manual' ? '' : how),
    createdAt: info.createdAt,
    bytes: copy.buffer as ArrayBuffer,
    size: bytes.byteLength,
    records: info.records,
    files: info.files,
    how,
    ...(savedTo ? { savedTo } : {}),
  };
  await db.backups.put(row);
  const gone = toPrune(await listKeptBackups(db), keep);
  if (gone.length) await db.backups.bulkDelete(gone);
  return strip(row);
}

/**
 * Keep a copy without ever holding anything up.
 *
 * The saved file is the real backup; the copy on the device is a convenience.
 * So a copy that is too big, too slow, or that fails outright must not stop
 * the app getting on with its work, and must not be reported as a failed
 * backup to somebody who has in fact got their file.
 */
export async function keepCopyQuietly(
  db: ThesisDB,
  bytes: Uint8Array,
  info: BackupInfo,
  how: 'manual' | 'auto' | 'safety',
  keep: number,
  savedTo?: string,
  waitMs = 60_000,
): Promise<'kept' | 'skipped' | 'slow' | 'failed'> {
  try {
    const done = await Promise.race([
      keepBackup(db, bytes, info, how, keep, savedTo).then((r) => (r ? ('kept' as const) : ('skipped' as const))),
      new Promise<'slow'>((r) => setTimeout(() => r('slow'), waitMs)),
    ]);
    return done;
  } catch {
    return 'failed';
  }
}

let lastSkip: string | null = null;

/** The reason the last backup was not copied onto the device, if it was not. */
export function lastKeepSkip(): string | null {
  return lastSkip;
}

// ---------------------------------------------------------------------------
// Checking a backup without restoring it
// ---------------------------------------------------------------------------

export interface VerifyReport {
  ok: boolean;
  createdAt: number;
  /** User records, not counting templates and settings. */
  records: number;
  files: number;
  sections: number;
  /** Section name → how many entries are in it. */
  perSection: { name: string; count: number }[];
  bytes: number;
  /** Anything that looks wrong. Empty when the backup is sound. */
  problems: string[];
}

/**
 * The checks that can be made once a backup is decrypted. Kept separate from
 * the decryption so it can be tested on a snapshot directly.
 */
export function inspectSnapshot(snap: Snapshot): Omit<VerifyReport, 'ok' | 'createdAt' | 'bytes'> {
  const problems: string[] = [];
  const schemas = snap.records.filter((r) => r.col === COL_SCHEMA).map((r) => r.data as unknown as SectionSchema);
  const user = snap.records.filter((r) => !r.col.startsWith('_'));

  const names = new Map(schemas.map((s) => [s.id, s.name]));
  const counts = new Map<string, number>();
  for (const r of user) counts.set(r.col, (counts.get(r.col) ?? 0) + 1);
  const perSection = [...counts.entries()]
    .map(([col, count]) => ({ name: names.get(col) ?? col, count }))
    .sort((a, b) => b.count - a.count);

  if (schemas.length === 0) problems.push('No sections are in the backup. It may be from a very old version.');
  if (!snap.records.some((r) => r.col === COL_SETTINGS)) problems.push('The settings record is missing.');

  // Every record must look like a record.
  const bad = snap.records.filter((r: Rec) => !r.id || !r.col || typeof r.data !== 'object' || r.data === null);
  if (bad.length) problems.push(`${bad.length} entr${bad.length === 1 ? 'y is' : 'ies are'} damaged.`);

  // Every section a record belongs to should exist.
  const orphan = [...counts.keys()].filter((col) => !names.has(col));
  if (orphan.length) {
    problems.push(`${orphan.length} section${orphan.length === 1 ? '' : 's'} named by entries ${orphan.length === 1 ? 'is' : 'are'} missing from the backup.`);
  }

  // Every photograph and attachment mentioned must actually be in the file.
  const have = new Set(snap.files.map((f) => f.id));
  const wanted = new Set<string>();
  for (const r of snap.records) collectFileIds(r.data, wanted);
  const missing = [...wanted].filter((id) => !have.has(id));
  if (missing.length) problems.push(`${missing.length} photo${missing.length === 1 ? '' : 's'} or file${missing.length === 1 ? '' : 's'} named by an entry ${missing.length === 1 ? 'is' : 'are'} not in the backup.`);

  const empty = snap.files.filter((f) => f.bytes.byteLength === 0);
  if (empty.length) problems.push(`${empty.length} stored file${empty.length === 1 ? ' is' : 's are'} empty.`);

  return { records: user.length, files: snap.files.length, sections: schemas.length, perSection, problems };
}

/**
 * Open a backup with its passcode and report what is inside. Nothing on this
 * device is read, changed or replaced: this only proves the file can still be
 * opened and that what is in it hangs together.
 */
export async function verifyBackup(bytes: Uint8Array, passcode: string): Promise<VerifyReport> {
  const { header, snapshot } = await openBackup(bytes, passcode);
  const found = inspectSnapshot(snapshot);
  return { ...found, ok: found.problems.length === 0, createdAt: header.createdAt, bytes: bytes.byteLength };
}
