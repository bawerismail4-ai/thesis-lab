import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { createBackup, restoreBackup, BackupError } from '../src/core/backup';

// Fewer key-derivation rounds keep the tests fast; the app uses 2 000 000.
const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`test-${++n}`));

describe('passcode and encryption', () => {
  it('sets up, locks and unlocks only with the right passcode', async () => {
    const v = freshVault();
    expect(await v.isSetUp()).toBe(false);
    await v.setup('correct horse', IT);
    expect(v.unlocked).toBe(true);
    expect(v.schemas().length).toBeGreaterThan(5);
    await v.create('notebook', { title: 'Gel batch F3', date: '2026-12-01' });
    v.lock();
    expect(v.unlocked).toBe(false);
    expect(v.allUserRecords()).toHaveLength(0);
    expect(await v.unlock('wrong')).toBe(false);
    expect(await v.unlock('correct horse')).toBe(true);
    expect(v.allUserRecords().map((r) => r.data.title)).toEqual(['Gel batch F3']);
  });

  it('stores no readable text on the device', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'SECRET-SUMATRIPTAN-NOTE' });
    const rows = await v.db.records.toArray();
    const all = rows.map((r) => new TextDecoder().decode(r.ct)).join('');
    expect(all).not.toContain('SECRET');
    expect(all).not.toContain('notebook');
  });

  it('changes the passcode and keeps the data', async () => {
    const v = freshVault();
    await v.setup('old-pass', IT);
    const f = await v.putFile(new Uint8Array([1, 2, 3]), 'a.bin', 'application/octet-stream');
    await v.create('library', { title: 'Poloxamer gels review', files: [f] });
    expect(await v.changePasscode('nope', 'new-pass', IT)).toBe(false);
    expect(await v.changePasscode('old-pass', 'new-pass', IT)).toBe(true);
    v.lock();
    expect(await v.unlock('old-pass')).toBe(false);
    expect(await v.unlock('new-pass')).toBe(true);
    expect(v.list('library')[0].data.title).toBe('Poloxamer gels review');
    expect(new Uint8Array((await v.getFileBytes(f.fileId))!)).toEqual(new Uint8Array([1, 2, 3]));
  });
});

describe('version history and undo', () => {
  it('undoes create, edit and delete', async () => {
    const v = freshVault();
    await v.setup('pw', IT);
    const r = await v.create('batches', { code: 'F1' });
    const r2 = await v.update(r, { code: 'F1-renamed' });
    expect(v.historyFor(r.id)).toHaveLength(2);
    await v.remove(r.id);
    expect(v.get(r.id)).toBeUndefined();
    expect(await v.undo()).toBe('Deleted');
    expect(v.get(r.id)?.data.code).toBe('F1-renamed');
    await v.undo();
    expect(v.get(r.id)?.data.code).toBe('F1');
    await v.undo();
    expect(v.get(r.id)).toBeUndefined();
    expect(r2.id).toBe(r.id);
    // undo survives locking
    await v.create('batches', { code: 'F2' });
    v.lock();
    await v.unlock('pw');
    await v.undo();
    expect(v.list('batches')).toHaveLength(0);
  });

  it('undoes a whole section deletion in one step', async () => {
    const v = freshVault();
    await v.setup('pw', IT);
    await v.create('meetings', { title: 'A' });
    await v.create('meetings', { title: 'B' });
    await v.removeSection('meetings');
    expect(v.schema('meetings')).toBeUndefined();
    expect(v.list('meetings')).toHaveLength(0);
    await v.undo();
    expect(v.schema('meetings')?.name).toBe('Meetings & tasks');
    expect(v.list('meetings')).toHaveLength(2);
  });
});

describe('backup and restore', () => {
  it('moves all data, files and history to another device', async () => {
    const a = freshVault();
    await a.setup('thesis-2026', IT);
    await a.create('batches', { code: 'F7', composition: 'Poloxamer 407 18 %\nHPMC 0.5 %' });
    const photo = new Uint8Array(5000).map((_, i) => i % 251);
    const ref = await a.putFile(photo, 'gel.jpg', 'image/jpeg');
    await a.create('notebook', { title: 'Gelation test', photos: [ref] });
    const s = a.schema('batches')!;
    await a.saveSchema({ ...s, name: 'My batches' });
    const { bytes, info } = await createBackup(a, 1_700_000_000_000);
    expect(info).toMatchObject({ records: 2, files: 1 });
    // the file itself contains no readable data
    const text = new TextDecoder().decode(bytes);
    expect(text).not.toContain('Poloxamer');
    expect(text).not.toContain('My batches');

    // a new, empty device
    const b = freshVault();
    await expect(restoreBackup(b, bytes, 'wrong')).rejects.toBeInstanceOf(BackupError);
    const res = await restoreBackup(b, bytes, 'thesis-2026');
    expect(res.records).toBe(2);
    expect(b.unlocked).toBe(true);
    expect(b.schema('batches')?.name).toBe('My batches');
    expect(b.list('batches')[0].data.composition).toContain('HPMC');
    const got = new Uint8Array((await b.getFileBytes(ref.fileId))!);
    expect(got).toEqual(photo);
    expect(await b.getMeta('lastBackupAt')).toBe(1_700_000_000_000);
    // history came along: undo the template rename on the new device
    await b.undo();
    expect(b.schema('batches')?.name).toBe('Formulation batches');
    // the restored device unlocks with the backup's passcode
    b.lock();
    expect(await b.unlock('thesis-2026')).toBe(true);
  });

  it('replaces existing data on restore', async () => {
    const a = freshVault();
    await a.setup('aaa', IT);
    await a.create('library', { title: 'From A' });
    const { bytes } = await createBackup(a);
    const b = freshVault();
    await b.setup('bbb', IT);
    await b.create('library', { title: 'Only on B' });
    await restoreBackup(b, bytes, 'aaa');
    expect(b.list('library').map((r) => r.data.title)).toEqual(['From A']);
    b.lock();
    expect(await b.unlock('bbb')).toBe(false);
    expect(await b.unlock('aaa')).toBe(true);
  });

  it('rejects files that are not backups or are damaged', async () => {
    const b = freshVault();
    await expect(restoreBackup(b, new TextEncoder().encode('hello world, not a backup'), 'x')).rejects.toThrow(
      'not a Thesis Lab backup',
    );
    const a = freshVault();
    await a.setup('aaa', IT);
    const { bytes } = await createBackup(a);
    const broken = bytes.slice(0, bytes.length - 10);
    await expect(restoreBackup(b, broken, 'aaa')).rejects.toThrow('damaged');
  });
});

describe('the supervisor link', () => {
  it('is kept locked, travels with a backup, but the device name does not', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.setSecret('chatLink', { code: 'abcdefghijklmnopqrstuvwxyz', myName: 'Me', peerName: 'Supervisor', createdAt: 1 });
    await v.setMeta('chatDevice', 'this-phone');
    expect(v.getSecret<{ code: string }>('chatLink')?.code).toBe('abcdefghijklmnopqrstuvwxyz');
    expect(v.allUserRecords()).toHaveLength(0); // never shows up as thesis data

    // nothing readable on the device
    const rows = await v.db.records.toArray();
    expect(JSON.stringify(rows)).not.toContain('abcdefghijklmnopqrstuvwxyz');

    const { bytes } = await createBackup(v);
    const other = freshVault();
    await other.setup('other-pass', IT);
    await other.setMeta('chatDevice', 'the-laptop');
    await restoreBackup(other, bytes, 'pass1234');
    await other.unlock('pass1234');
    expect(other.getSecret<{ code: string }>('chatLink')?.code).toBe('abcdefghijklmnopqrstuvwxyz');
    expect(await other.getMeta('chatDevice')).toBe('the-laptop'); // still its own device
  });
});

describe('stored files', () => {
  it('removes pictures nothing refers to any more, but keeps ones undo still needs', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const kept = await v.putFile(new Uint8Array([1, 2, 3]), 'kept.jpg', 'image/jpeg');
    const undoable = await v.putFile(new Uint8Array([4, 5, 6]), 'undo.jpg', 'image/jpeg');
    await v.putFile(new Uint8Array([7, 8, 9]), 'never-saved.jpg', 'image/jpeg'); // picked, then form closed
    await v.create('notebook', { title: 'with photo', photos: [kept] });
    const r = await v.create('notebook', { title: 'photo later removed', photos: [undoable] });
    await v.update(r, { title: 'photo later removed', photos: [] });
    expect(await v.db.files.count()).toBe(3);
    v.lock();
    await v.unlock('pass1234');
    expect(await v.db.files.count()).toBe(2); // the never-saved one is gone
    expect(await v.getFileBytes(kept.fileId)).not.toBeNull();
    await v.undo(); // brings the removed photo back – its file must still be there
    expect(await v.getFileBytes(undoable.fileId)).not.toBeNull();
  });
});

describe('your own words for the spell checker', () => {
  it('moves old unencrypted lists into the vault and off the plain table', async () => {
    const { moveWordsIntoVault, myWords, myFixes, addMyFix } = await import('../src/ui/spell');
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.setMeta('myWords', ['sumatriptan']);
    await v.setMeta('myFixes', { sumatripan: 'sumatriptan' });
    await moveWordsIntoVault(v);
    expect(await myWords(v)).toEqual(['sumatriptan']);
    expect(await myFixes(v)).toEqual({ sumatripan: 'sumatriptan' });
    expect(await v.getMeta('myWords')).toBeUndefined();
    expect(await v.getMeta('myFixes')).toBeUndefined();
    await addMyFix(v, 'Poloxamr', 'poloxamer');
    const plain = JSON.stringify(await v.db.meta.toArray());
    expect(plain).not.toContain('sumatriptan');
    expect(plain).not.toContain('poloxamer');
    expect(JSON.stringify(await v.db.records.toArray())).not.toContain('poloxamer');
  });
});

describe('backup header', () => {
  it('refuses a file asking for an absurd number of key rounds', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const { bytes } = await createBackup(v);
    const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(8);
    const header = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + len)));
    header.iterations = 1e12;
    const h = new TextEncoder().encode(JSON.stringify(header));
    const out = new Uint8Array(12 + h.length + (bytes.length - 12 - len));
    out.set(bytes.subarray(0, 8));
    new DataView(out.buffer).setUint32(8, h.length);
    out.set(h, 12);
    out.set(bytes.subarray(12 + len), 12 + h.length);
    await expect(restoreBackup(freshVault(), out, 'pass1234')).rejects.toBeInstanceOf(BackupError);
  });
});
