import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DB_VERSION, ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { backupBanner, BACKUP_DANGER_DAYS, BACKUP_WARN_DAYS } from '../src/core/storage';
import { persistenceNote } from '../src/ui/storageCheck';
import { safetyBackup, safetyBackupAfterUpgrade, SCHEMA_SEEN_KEY } from '../src/core/safety';
import { selfCheck, looksLikeRecord } from '../src/core/selfCheck';
import { listKeptBackups, toPrune, type KeptBackup } from '../src/core/backupStore';
import { openBackup } from '../src/core/backup';
import type { Rec } from '../src/core/types';
import { readFileSync } from 'node:fs';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`safe-${++n}`));

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 20, 12, 0, 0);

// ---------------------------------------------------------------------------
// The "last backup" bar
// ---------------------------------------------------------------------------

describe('the last-backup bar', () => {
  const bar = (lastBackupAt: number | null, records = 5) => backupBanner({ lastBackupAt, records, now: NOW });

  it('says nothing at all when there is nothing to lose', () => {
    expect(bar(null, 0).level).toBe('none');
    expect(bar(NOW, 0).level).toBe('none');
  });

  it('is red, and shouts, when no backup has ever been made', () => {
    const b = bar(null);
    expect(b.level).toBe('danger');
    expect(b.alert).toBe(true);
    expect(b.text).toBe('No backup yet');
  });

  it('counts in whole days and says them in words', () => {
    expect(bar(NOW).text).toBe('Last backup: today');
    expect(bar(NOW - DAY).text).toBe('Last backup: yesterday');
    expect(bar(NOW - 2 * DAY).text).toBe('Last backup: 2 days ago');
    expect(bar(NOW - 9 * DAY).text).toBe('Last backup: 9 days ago');
  });

  it('turns amber on the third day and red on the seventh', () => {
    expect(bar(NOW - 2.99 * DAY).level).toBe('ok');
    expect(bar(NOW - BACKUP_WARN_DAYS * DAY).level).toBe('warn');
    expect(bar(NOW - 6.99 * DAY).level).toBe('warn');
    expect(bar(NOW - BACKUP_DANGER_DAYS * DAY).level).toBe('danger');
    expect(bar(NOW - 30 * DAY).level).toBe('danger');
  });

  it('only raises an alarm once it is red', () => {
    expect(bar(NOW).alert).toBe(false);
    expect(bar(NOW - 4 * DAY).alert).toBe(false);
    expect(bar(NOW - 8 * DAY).alert).toBe(true);
  });

  it('never reports a backup from the future as days old', () => {
    expect(bar(NOW + DAY).days).toBe(0);
    expect(bar(NOW + DAY).level).toBe('ok');
  });
});

// ---------------------------------------------------------------------------
// What the app says about the browser's promise
// ---------------------------------------------------------------------------

describe('what the app says about automatic clean-up', () => {
  it('says nothing when the data is safe', () => {
    expect(persistenceNote('persisted').warning).toBe('');
  });

  it('warns, in plain words, when the browser would not promise', () => {
    const w = persistenceNote('not-persisted').warning;
    expect(w.length).toBeGreaterThan(40);
    expect(w).toMatch(/backup/i);
    expect(w).not.toMatch(/quota|navigator|API|persist\(\)/);
  });

  it('is honest when the browser will not say either way', () => {
    const w = persistenceNote('unsupported').warning;
    expect(w.length).toBeGreaterThan(20);
    expect(w).toMatch(/backup/i);
  });
});

// ---------------------------------------------------------------------------
// The safety copy taken before anything is rewritten
// ---------------------------------------------------------------------------

describe('the safety backup', () => {
  it('is made, opened again and kept, and the counts agree', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    await v.create('notebook', { title: 'Batch F1' });
    await v.create('notebook', { title: 'Batch F2' });

    const res = await safetyBackup(v, 'a passphrase of several words');
    expect(res.ok).toBe(true);
    expect(res.message).toMatch(/opened again successfully/);
    expect(res.kept?.how).toBe('safety');

    // It really is a backup of this notebook, not an empty file.
    const { snapshot } = await openBackup(res.bytes!, 'a passphrase of several words');
    expect(snapshot.records.filter((r) => r.col === 'notebook')).toHaveLength(2);

    const kept = await listKeptBackups(v.db);
    expect(kept).toHaveLength(1);
    expect(kept[0].records).toBe(2);
  });

  it('refuses, and says so, when the file cannot be opened again', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    await v.create('notebook', { title: 'Batch F1' });

    const res = await safetyBackup(v, 'the wrong passcode entirely');
    expect(res.ok).toBe(false);
    expect(res.message).toMatch(/could not be/i);
    expect(res.message).toMatch(/Nothing has been changed/);
    expect(await listKeptBackups(v.db)).toHaveLength(0);
  });

  it('is never thrown away by the rolling clear-out', () => {
    const row = (id: string, day: number, how: KeptBackup['how']): KeptBackup => ({
      id,
      createdAt: NOW - day * DAY,
      size: 10,
      records: 1,
      files: 0,
      how,
    });
    const list = [
      row('safety-old', 400, 'safety'),
      ...Array.from({ length: 20 }, (_, i) => row(`hand-${i}`, i * 0.01, 'manual')),
    ];
    const gone = toPrune(list, 3);
    expect(gone.length).toBeGreaterThan(0);
    expect(gone).not.toContain('safety-old');
  });
});

// ---------------------------------------------------------------------------
// A migration that fails must change nothing
// ---------------------------------------------------------------------------

describe('a migration that fails half way', () => {
  it('leaves the notebook exactly as it was, with nothing lost', async () => {
    const pass = 'a passphrase of several words';
    const v = freshVault();
    await v.setup(pass, IT);
    for (let i = 1; i <= 8; i++) await v.create('notebook', { title: `Batch F${i}`, date: '2026-11-02' });
    const before = v.allUserRecords().map((r) => r.data.title).sort();

    // Break the very last write the migration makes. Dexie rolls the whole
    // transaction back when a write inside it throws.
    const realPut = v.db.meta.put.bind(v.db.meta);
    let broke = false;
    v.db.meta.put = ((() => {
      broke = true;
      throw new Error('the device ran out of room');
    }) as unknown) as typeof v.db.meta.put;

    await expect(v.strengthen(pass, 5000)).rejects.toThrow();
    v.db.meta.put = realPut;
    expect(broke).toBe(true);

    // Still on the old round count, and still opens with the same passcode.
    expect(await v.iterations()).toBe(IT);
    v.lock();
    expect(await v.unlock(pass)).toBe(true);
    expect(v.allUserRecords().map((r) => r.data.title).sort()).toEqual(before);
    expect(v.damaged).toHaveLength(0);
  });

  it('can still be restored from the safety copy afterwards', async () => {
    const pass = 'a passphrase of several words';
    const v = freshVault();
    await v.setup(pass, IT);
    await v.create('notebook', { title: 'Batch F1' });
    const safe = await safetyBackup(v, pass);
    expect(safe.ok).toBe(true);

    const realPut = v.db.meta.put.bind(v.db.meta);
    v.db.meta.put = ((() => {
      throw new Error('the device ran out of room');
    }) as unknown) as typeof v.db.meta.put;
    await expect(v.strengthen(pass, 5000)).rejects.toThrow();
    v.db.meta.put = realPut;

    const { snapshot } = await openBackup(safe.bytes!, pass);
    expect(snapshot.records.filter((r) => r.col === 'notebook')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// The check the app runs on itself when it opens
// ---------------------------------------------------------------------------

describe('the check on opening', () => {
  it('knows an entry when it sees one', () => {
    const good: Rec = { id: 'r1', col: 'notebook', data: { title: 'x' }, createdAt: 1, updatedAt: 2 };
    expect(looksLikeRecord(good)).toBe(true);
    expect(looksLikeRecord(null)).toBe(false);
    expect(looksLikeRecord({ ...good, data: null })).toBe(false);
    expect(looksLikeRecord({ ...good, createdAt: 'yesterday' })).toBe(false);
    expect(looksLikeRecord({ ...good, id: undefined })).toBe(false);
  });

  it('says so plainly when everything opened cleanly', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    await v.create('notebook', { title: 'Batch F1' });
    const r = await selfCheck(v);
    expect(r.level).toBe('ok');
    expect(r.headline).toMatch(/opened cleanly/);
    expect(r.advice).toBe('');
    expect(r.counts.damaged).toBe(0);
  });

  it('opens the rest of the notebook when one row will not decrypt', async () => {
    const pass = 'a passphrase of several words';
    const v = freshVault();
    await v.setup(pass, IT);
    await v.create('notebook', { title: 'Batch F1' });
    await v.create('notebook', { title: 'Batch F2' });
    const victim = v.allUserRecords().find((r) => r.data.title === 'Batch F2')!;

    // Scramble one stored row, the way a half-written disk would.
    const row = (await v.db.records.get(victim.id))!;
    await v.db.records.put({ ...row, ct: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer as ArrayBuffer });

    v.lock();
    expect(await v.unlock(pass)).toBe(true);
    expect(v.allUserRecords().map((r) => r.data.title)).toEqual(['Batch F1']);
    expect(v.damaged).toEqual([{ table: 'records', id: victim.id }]);

    const r = await selfCheck(v);
    expect(r.level).toBe('problem');
    expect(r.headline).toMatch(/One thing on this device could not be read/);
    expect(r.advice).toMatch(/Nothing has been deleted/);
    expect(r.advice).toMatch(/Restore your most recent backup/);
    expect(r.details[0]).toMatch(/an entry/);
    expect(r.counts.damaged).toBe(1);
  });

  it('keeps the photographs of a damaged entry instead of tidying them away', async () => {
    const pass = 'a passphrase of several words';
    const v = freshVault();
    await v.setup(pass, IT);
    const ref = await v.putFile(new Uint8Array([9, 9, 9]), 'gel.jpg', 'image/jpeg');
    await v.create('notebook', { title: 'With a photo', photos: [ref] });
    const victim = v.allUserRecords()[0];

    const row = (await v.db.records.get(victim.id))!;
    await v.db.records.put({ ...row, ct: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer as ArrayBuffer });

    v.lock();
    expect(await v.unlock(pass)).toBe(true);
    expect(v.damaged).toHaveLength(1);
    // The photo the unreadable entry pointed at is still there, so restoring
    // a backup of the entry puts everything back.
    expect(await v.hasFile(ref.fileId)).toBe(true);
  });

  it('notices a photograph an entry points at that is no longer there', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    await v.create('notebook', {
      title: 'With a photo',
      photos: [{ fileId: 'f-gone', name: 'gel.jpg', mime: 'image/jpeg', size: 3 }],
    });
    const r = await selfCheck(v);
    expect(r.level).toBe('notice');
    expect(r.headline).toMatch(/missing/);
    expect(r.advice).toMatch(/The writing is all there/);
    expect(r.counts.missingFiles).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// A restore point after the database itself changes shape
// ---------------------------------------------------------------------------

describe('a restore point after the database changes shape', () => {
  const pass = 'a passphrase of several words';

  it('does nothing at all once the current shape has been seen', async () => {
    const v = freshVault();
    await v.setup(pass, IT);
    await v.create('notebook', { title: 'Batch F1' });
    expect(await safetyBackupAfterUpgrade(v, pass, DB_VERSION)).not.toBeNull();
    // Second time round there is nothing new to record.
    expect(await safetyBackupAfterUpgrade(v, pass, DB_VERSION)).toBeNull();
    expect(await listKeptBackups(v.db)).toHaveLength(1);
  });

  it('makes no copy of an empty notebook, but remembers the shape', async () => {
    const v = freshVault();
    await v.setup(pass, IT);
    expect(await safetyBackupAfterUpgrade(v, pass, DB_VERSION)).toBeNull();
    expect(await v.getMeta(SCHEMA_SEEN_KEY)).toBe(DB_VERSION);
    expect(await listKeptBackups(v.db)).toHaveLength(0);
  });

  it('tries again next time if the copy could not be made', async () => {
    const v = freshVault();
    await v.setup(pass, IT);
    await v.create('notebook', { title: 'Batch F1' });
    const bad = await safetyBackupAfterUpgrade(v, 'the wrong passcode entirely', DB_VERSION);
    expect(bad?.ok).toBe(false);
    expect(await v.getMeta(SCHEMA_SEEN_KEY)).toBeUndefined();
    const good = await safetyBackupAfterUpgrade(v, pass, DB_VERSION);
    expect(good?.ok).toBe(true);
    expect(await v.getMeta(SCHEMA_SEEN_KEY)).toBe(DB_VERSION);
  });

  it('only ever adds tables, and never rewrites what is stored', async () => {
    // The promise the comment in db.ts makes, held to by a test: if a future
    // version adds an .upgrade() step that touches rows, this fails, because
    // such a step cannot be taken without a backup first — and a backup
    // cannot be made before the passcode is known.
    const src = readFileSync(new URL('../src/core/db.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/\.upgrade\(/);
    const declared = [...src.matchAll(/this\.version\((\d+)\)/g)].map((m) => Number(m[1]));
    // Not a fixed list: adding a table is allowed, and writing the list out
    // here only meant that adding one broke this test without anything being
    // wrong. What must hold is the shape - every version from 1 upwards,
    // each declared once, in order, with the last one matching DB_VERSION so
    // that a table added without raising the version is caught.
    expect(declared.length).toBeGreaterThanOrEqual(3);
    expect(declared).toEqual(declared.map((_, i) => i + 1));
    expect(Math.max(...declared)).toBe(DB_VERSION);
  });
});
