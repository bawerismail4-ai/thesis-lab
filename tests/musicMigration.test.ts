import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { Vault } from '../src/core/vault';
import { DB_VERSION, ThesisDB } from '../src/core/db';
import { createBackup, restoreBackup } from '../src/core/backup';

const PASS = 'violet kettle maple otter';
const IT = 1000;

/**
 * The database as it was before the music table was added: versions 1 to 3
 * and nothing else. Opening a notebook written by that build with this one
 * is what every existing user will do the first time they update, and it has
 * to be uneventful.
 */
class OldDB extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(1).stores({ records: 'id', files: 'id', history: '++seq', meta: 'key' });
    this.version(2).stores({ backups: 'id, createdAt' });
    this.version(3).stores({ ledger: '++seq' });
  }
}

describe('updating a notebook written before there was any music', () => {
  it('the version was raised, which is the rule for adding a table', () => {
    expect(DB_VERSION).toBeGreaterThanOrEqual(4);
  });

  it('opens, and everything that was in it is still in it', async () => {
    const name = 'migrate-' + Math.random().toString(36).slice(2);

    // Written by the old build.
    const before = new Vault(new OldDB(name) as unknown as ThesisDB);
    await before.setup(PASS, IT);
    await before.create('notebook', { title: 'Batch F3, gelation at 32.4' }, 'first');
    const { bytes: backup } = await createBackup(before);
    before.lock();
    (before as unknown as { db: Dexie }).db.close();

    // Opened by this one.
    const after = new Vault(new ThesisDB(name));
    expect(await after.unlock(PASS)).toBe(true);
    const recs = after.list('notebook');
    expect(recs).toHaveLength(1);
    expect(recs[0].data.title).toBe('Batch F3, gelation at 32.4');

    // And the music table is there and usable, which it was not before.
    const t = await after.addTrack(new Uint8Array(8), {
      title: 'Dilbere',
      singer: 'Ciwan Haco',
      language: 'Kurdish',
      category: 'Folk',
      mime: 'audio/mpeg',
    });
    expect((await after.tracks()).map((x) => x.id)).toEqual([t.id]);

    // The backup made by the old build still restores, which is the promise
    // that matters most: the encryption was not touched.
    const fresh = new Vault(new ThesisDB('restored-' + name));
    await restoreBackup(fresh, backup, PASS);
    expect(await fresh.unlock(PASS)).toBe(true);
    expect(fresh.list('notebook')[0].data.title).toBe('Batch F3, gelation at 32.4');
  });
});
