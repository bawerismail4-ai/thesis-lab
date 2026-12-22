import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { BackupError, createBackup, packSnapshot } from '../src/core/backup';
import {
  backupId,
  deleteKeptBackup,
  getKeptBackup,
  inspectSnapshot,
  keepBackup,
  listKeptBackups,
  toPrune,
  verifyBackup,
  type KeptBackup,
} from '../src/core/backupStore';
import type { Snapshot } from '../src/core/vault';
import { COL_SCHEMA, COL_SETTINGS, type Rec } from '../src/core/types';

/** keepBackup returns null only when it decides not to keep a copy; these are all small. */
function must<T>(x: T | null): T {
  if (!x) throw new Error('the backup was not kept');
  return x;
}

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`bstore-${++n}`));
const DAY = 86_400_000;

const kept = (id: string, createdAt: number): KeptBackup => ({
  id,
  createdAt,
  size: 100,
  records: 1,
  files: 0,
  how: 'manual',
});

describe('which kept backups to throw away', () => {
  it('keeps everything while there are few', () => {
    const list = [kept('a', 3), kept('b', 2), kept('c', 1)];
    expect(toPrune(list, 5)).toEqual([]);
  });

  it('keeps the newest N when they are all from the same day', () => {
    const t = Date.UTC(2026, 5, 1, 9);
    const list = [0, 1, 2, 3, 4, 5].map((i) => kept(`b${i}`, t + i * 3600_000));
    // newest 3 kept, plus the newest of that one day (already among them)
    expect(toPrune(list, 3).sort()).toEqual(['b0', 'b1', 'b2']);
  });

  it('also keeps one backup from each of the last few days', () => {
    const t = Date.UTC(2026, 5, 10, 9);
    const today = [0, 1, 2, 3].map((i) => kept(`today${i}`, t + i * 3600_000));
    const older = [1, 2, 3, 4].map((d) => kept(`day-${d}`, t - d * DAY));
    const gone = toPrune([...today, ...older], 2);
    // the four older days survive even though the newest two are today's
    for (const d of [1, 2, 3, 4]) expect(gone).not.toContain(`day-${d}`);
    expect(gone).toContain('today0');
  });

  it('drops days beyond the window', () => {
    const t = Date.UTC(2026, 5, 10, 9);
    const list = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => kept(`day-${d}`, t - d * DAY));
    const gone = toPrune(list, 2, 7);
    expect(gone).toEqual(['day-7', 'day-8', 'day-9']);
  });

  it('never throws everything away', () => {
    const list = [kept('only', 5)];
    expect(toPrune(list, 0)).toEqual([]);
  });
});

describe('ids for kept backups', () => {
  it('sorts by time and is readable', () => {
    const a = backupId(Date.UTC(2026, 0, 2, 3, 4, 5));
    const b = backupId(Date.UTC(2026, 0, 2, 3, 4, 6));
    expect(a < b).toBe(true);
    expect(a).toMatch(/^\d{4}-\d{2}-\d{2}T\d{6}$/);
    expect(backupId(Date.now(), 'auto')).toMatch(/-auto$/);
  });
});

describe('keeping backups on the device', () => {
  it('stores a backup and lists it without its bytes', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'F3' });
    const { bytes, info } = await createBackup(v);
    const row = must(await keepBackup(v.db, bytes, info, 'manual', 5));
    expect(row.records).toBe(info.records);
    const list = await listKeptBackups(v.db);
    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty('bytes');
    const back = await getKeptBackup(v.db, row.id);
    expect(back).toEqual(bytes);
  });

  it('prunes as new ones arrive, newest first in the list', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'F3' });
    const t0 = Date.UTC(2026, 2, 1, 9);
    for (let i = 0; i < 6; i++) {
      const { bytes, info } = await createBackup(v, t0 + i * 3600_000);
      await keepBackup(v.db, bytes, info, 'auto', 3);
    }
    const list = await listKeptBackups(v.db);
    expect(list).toHaveLength(3);
    expect(list[0].createdAt).toBeGreaterThan(list[1].createdAt);
    expect(list.every((b) => b.how === 'auto')).toBe(true);
  });

  it('can delete one by hand', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const { bytes, info } = await createBackup(v);
    const row = must(await keepBackup(v.db, bytes, info, 'manual', 5));
    await deleteKeptBackup(v.db, row.id);
    expect(await listKeptBackups(v.db)).toHaveLength(0);
    expect(await getKeptBackup(v.db, row.id)).toBe(null);
  });

  it('a kept backup is unreadable without the passcode', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'SECRET-SUMATRIPTAN' });
    const { bytes, info } = await createBackup(v);
    await keepBackup(v.db, bytes, info, 'manual', 5);
    const rows = await v.db.backups.toArray();
    const text = new TextDecoder().decode(rows[0].bytes);
    expect(text).not.toContain('SECRET');
    expect(text).not.toContain('notebook');
  });
});

describe('verifying a backup', () => {
  it('opens it, counts what is inside, and changes nothing', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'F3' });
    await v.create('notebook', { title: 'F4' });
    const before = v.allUserRecords().length;
    const { bytes } = await createBackup(v, 1_700_000_000_000);

    const r = await verifyBackup(bytes, 'pass1234');
    expect(r.ok).toBe(true);
    expect(r.problems).toEqual([]);
    expect(r.records).toBe(before);
    expect(r.createdAt).toBe(1_700_000_000_000);
    expect(r.sections).toBeGreaterThan(3);
    expect(r.perSection.find((s) => s.count === 2)).toBeTruthy();
    expect(r.bytes).toBe(bytes.byteLength);
    // the device is untouched
    expect(v.allUserRecords()).toHaveLength(before);
    expect(v.unlocked).toBe(true);
  });

  it('refuses the wrong passcode', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const { bytes } = await createBackup(v);
    await expect(verifyBackup(bytes, 'nope')).rejects.toBeInstanceOf(BackupError);
    await expect(verifyBackup(bytes, 'nope')).rejects.toThrow(/Wrong passcode/);
  });

  it('refuses something that is not a backup', async () => {
    await expect(verifyBackup(new TextEncoder().encode('just a text file'), 'x')).rejects.toThrow(/not a Thesis Lab backup/);
  });

  it('notices a damaged file', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'F3' });
    const { bytes } = await createBackup(v);
    const broken = bytes.slice();
    broken[broken.length - 5] ^= 0xff;
    await expect(verifyBackup(broken, 'pass1234')).rejects.toThrow(/damaged/);
  });

  it('counts the photos and files that are in it', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const ref = await v.putFile(new TextEncoder().encode('fake photo bytes'), 'tube.jpg', 'image/jpeg');
    await v.create('notebook', { title: 'F3', photos: [ref] });
    const { bytes } = await createBackup(v);
    const r = await verifyBackup(bytes, 'pass1234');
    expect(r.files).toBe(1);
    expect(r.ok).toBe(true);
  });
});

describe('what the inspection catches', () => {
  const schema = (id: string, name: string): Rec => ({
    id: `schema:${id}`,
    col: COL_SCHEMA,
    createdAt: 1,
    updatedAt: 1,
    data: { id, name, icon: '', fields: [], titleField: 'title', order: 1 } as never,
  });
  const settings: Rec = { id: 'settings', col: COL_SETTINGS, createdAt: 1, updatedAt: 1, data: { phases: [] } as never };
  const entry = (id: string, col: string, data: Rec['data'] = { title: id }): Rec => ({
    id,
    col,
    createdAt: 1,
    updatedAt: 1,
    data,
  });
  const snap = (records: Rec[], files: Snapshot['files'] = []): Snapshot => ({ records, history: [], files });

  it('is happy with a sound snapshot', () => {
    const r = inspectSnapshot(snap([schema('notebook', 'Notebook'), settings, entry('a', 'notebook')]));
    expect(r.problems).toEqual([]);
    expect(r.records).toBe(1);
    expect(r.perSection).toEqual([{ name: 'Notebook', count: 1 }]);
  });

  it('notices there are no sections at all', () => {
    expect(inspectSnapshot(snap([settings])).problems.join(' ')).toMatch(/No sections/);
  });

  it('notices the settings are missing', () => {
    expect(inspectSnapshot(snap([schema('a', 'A')])).problems.join(' ')).toMatch(/settings record is missing/);
  });

  it('notices an entry whose section is not in the backup', () => {
    const r = inspectSnapshot(snap([schema('notebook', 'Notebook'), settings, entry('a', 'ghost')]));
    expect(r.problems.join(' ')).toMatch(/1 section named by entries is missing/);
  });

  it('notices a photo that is named but not stored', () => {
    const rec = entry('a', 'notebook', { photos: [{ fileId: 'f1', name: 'x.jpg', mime: 'image/jpeg', size: 10 }] });
    const r = inspectSnapshot(snap([schema('notebook', 'Notebook'), settings, rec]));
    expect(r.problems.join(' ')).toMatch(/1 photo or file named by an entry is not in the backup/);
  });

  it('notices an empty stored file', () => {
    const r = inspectSnapshot(
      snap([schema('notebook', 'Notebook'), settings], [{ id: 'f1', bytes: new Uint8Array(0) }]),
    );
    expect(r.problems.join(' ')).toMatch(/1 stored file is empty/);
  });

  it('notices a damaged entry', () => {
    const broken = { id: '', col: 'notebook', createdAt: 1, updatedAt: 1, data: null } as unknown as Rec;
    const r = inspectSnapshot(snap([schema('notebook', 'Notebook'), settings, broken]));
    expect(r.problems.join(' ')).toMatch(/damaged/);
  });

  it('survives a snapshot packed and unpacked again', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'F3' });
    const s = await v.snapshot();
    expect(packSnapshot(s).byteLength).toBeGreaterThan(10);
    expect(inspectSnapshot(s).problems).toEqual([]);
  });
});
