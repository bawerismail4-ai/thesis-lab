import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { Vault } from '../src/core/vault';
import { ThesisDB } from '../src/core/db';
import { createBackup, restoreBackup, openBackup, packSnapshot, BACKUP_FORMAT_VERSION } from '../src/core/backup';
import { encryptBytes, encryptJSON, deriveKey, toB64 } from '../src/core/crypto';
import { verifyChain } from '../src/core/ledger';

const PASS = 'gel-2026!';
const IT = 1000; // fast key derivation for the tests

let n = 0;
function freshVault() {
  n += 1;
  return new Vault(new ThesisDB(`ledger-test-${n}-${Math.random()}`));
}

async function openedVault() {
  const v = freshVault();
  await v.setup(PASS, IT);
  return v;
}

describe('the ledger as the app actually writes it', () => {
  let v: Vault;
  beforeEach(async () => {
    v = await openedVault();
  });

  it('starts with the app’s own setup written down', async () => {
    const entries = v.ledgerEntries();
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0].seq).toBe(1);
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('adds a link for every change, in order', async () => {
    const before = v.ledgerEntries().length;
    const rec = await v.create('notebook', { title: 'F3' }, 'Created “F3”');
    await v.update(rec, { title: 'F3', ph: 6.4 }, 'pH written down');
    const after = v.ledgerEntries();
    expect(after.length).toBe(before + 2);
    expect(after[after.length - 1].label).toBe('pH written down');
    expect(after[after.length - 1].prev).toBe(after[after.length - 2].hash);
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('writes down a deletion', async () => {
    const rec = await v.create('notebook', { title: 'to go' }, 'Created');
    await v.remove(rec.id, 'Deleted');
    const last = v.ledgerEntries().at(-1)!;
    expect(last.op).toBe('delete');
    expect(last.digest).toBeNull();
  });

  it('writes down changes the app makes on its own, which cannot be undone', async () => {
    const before = v.ledgerEntries().length;
    await v.quietPut({ id: 'x1', col: '_mapping', createdAt: 1, updatedAt: 1, data: { a: 1 } });
    expect(v.ledgerEntries().length).toBe(before + 1);
  });

  it('records an undo as its own change, rather than erasing the trail', async () => {
    const rec = await v.create('notebook', { title: 'F3' }, 'Created “F3”');
    await v.update(rec, { title: 'F3', ph: 6.4 }, 'pH written down');
    const before = v.ledgerEntries().length;
    await v.undo();
    const after = v.ledgerEntries();
    expect(after.length).toBe(before + 1);
    expect(after.at(-1)!.op).toBe('undo');
    expect(after.at(-1)!.label).toBe('Undone: pH written down');
    // The undo list is shorter, the ledger is longer, and the chain still holds.
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('agrees that a record is as the ledger last saw it', async () => {
    const rec = await v.create('notebook', { title: 'F3', ph: 6.4 }, 'Created');
    expect(await v.ledgerCheckRecord(rec.id)).toBe('matches');
  });

  it('notices a record changed in the database behind the app’s back', async () => {
    const rec = await v.create('notebook', { title: 'F3', ph: 6.4 }, 'Created');
    // Reach past the app and rewrite the stored record, as a thief or a bug
    // would: straight into the database, with no change written to the ledger.
    const forged = { ...rec, data: { title: 'F3', ph: 7.9 } };
    await v.db.records.put({ id: rec.id, ...(await encryptJSON(v.currentKey(), forged)) });
    v.lock();
    await v.unlock(PASS);
    expect(await v.ledgerCheckRecord(rec.id)).toBe('altered');
    // The chain itself is untouched — it is the record that no longer matches.
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('keeps the chain through locking and unlocking', async () => {
    await v.create('notebook', { title: 'F3' }, 'Created');
    const length = v.ledgerEntries().length;
    v.lock();
    expect(v.ledgerEntries()).toEqual([]);
    expect(await v.unlock(PASS)).toBe(true);
    expect(v.ledgerEntries().length).toBe(length);
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('keeps the chain through a change of passcode', async () => {
    await v.create('notebook', { title: 'F3' }, 'Created');
    const before = v.ledgerEntries();
    expect(await v.changePasscode(PASS, 'another-one-2026', IT)).toBe(true);
    expect(v.ledgerEntries().map((e) => e.hash)).toEqual(before.map((e) => e.hash));
    expect((await v.checkLedger()).ok).toBe(true);
  });

  it('starts a fresh chain when everything is erased', async () => {
    await v.create('notebook', { title: 'F3' }, 'Created');
    await v.eraseEverything();
    expect(v.ledgerEntries()).toEqual([]);
  });
});

describe('the ledger and backups', () => {
  it('travels with a backup and arrives whole', async () => {
    const a = await openedVault();
    await a.create('notebook', { title: 'F3' }, 'Created “F3”');
    await a.create('notebook', { title: 'F4' }, 'Created “F4”');
    const mine = a.ledgerEntries();
    const { bytes } = await createBackup(a);

    const b = freshVault();
    await restoreBackup(b, bytes, PASS);
    await b.unlock(PASS);
    const theirs = b.ledgerEntries();
    // Everything that was in the backup, plus one entry saying it was restored.
    expect(theirs.slice(0, mine.length).map((e) => e.hash)).toEqual(mine.map((e) => e.hash));
    expect(theirs.at(-1)!.op).toBe('restore');
    expect((await b.checkLedger()).ok).toBe(true);
  });

  it('is written into the backup file itself', async () => {
    const a = await openedVault();
    await a.create('notebook', { title: 'F3' }, 'Created “F3”');
    const { bytes } = await createBackup(a);
    const { snapshot, header } = await openBackup(bytes, PASS);
    expect(header.version).toBe(BACKUP_FORMAT_VERSION);
    expect(snapshot.ledger?.length).toBe(a.ledgerEntries().length);
    expect((await verifyChain(snapshot.ledger ?? [])).ok).toBe(true);
  });

  it('restores a backup made before the ledger existed, and says the chain is empty', async () => {
    const a = await openedVault();
    await a.create('notebook', { title: 'F3' }, 'Created “F3”');
    const old = await backupWithoutLedger(a, 2);

    const b = freshVault();
    const info = await restoreBackup(b, old, PASS);
    expect(info.records).toBeGreaterThan(0);
    await b.unlock(PASS);
    expect(b.list('notebook').map((r) => r.data.title)).toContain('F3');
    // Only the entry recording the restore itself.
    const entries = b.ledgerEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].op).toBe('restore');
    expect((await b.checkLedger()).ok).toBe(true);
  });

  it('restores a version 1 backup too', async () => {
    const a = await openedVault();
    await a.create('notebook', { title: 'older still' }, 'Created');
    const old = await backupWithoutLedger(a, 1);
    const b = freshVault();
    await restoreBackup(b, old, PASS);
    await b.unlock(PASS);
    expect(b.list('notebook').map((r) => r.data.title)).toContain('older still');
  });
});

/**
 * Rebuilds a backup file the way an older version of the app wrote it: the
 * same encryption, the same records and history, no ledger, and the older
 * version number in the header.
 */
async function backupWithoutLedger(v: Vault, version: 1 | 2): Promise<Uint8Array> {
  const meta = await v.meta();
  const snap = await v.snapshot();
  const payload = packSnapshot({ records: snap.records, history: snap.history, files: snap.files });
  const key = await deriveKey(PASS, meta.salt, meta.iterations);
  const sealed = await encryptBytes(key, payload);
  const header = {
    format: 'thesis-lab-backup',
    version,
    createdAt: Date.now(),
    salt: toB64(meta.salt),
    iterations: meta.iterations,
    verifier: { iv: toB64(meta.verifier.iv), ct: toB64(meta.verifier.ct) },
    iv: toB64(sealed.iv),
  };
  const enc = new TextEncoder();
  const h = enc.encode(JSON.stringify(header));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, h.byteLength);
  const ct = new Uint8Array(sealed.ct);
  const magic = enc.encode('TLBACKUP');
  const out = new Uint8Array(magic.length + 4 + h.length + ct.length);
  out.set(magic, 0);
  out.set(len, magic.length);
  out.set(h, magic.length + 4);
  out.set(ct, magic.length + 4 + h.length);
  return out;
}
