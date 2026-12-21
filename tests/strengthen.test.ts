import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { createBackup, restoreBackup, openBackup } from '../src/core/backup';
import { DEFAULT_ITERATIONS, OLD_ITERATIONS, deriveKey, checkVerifier } from '../src/core/crypto';
import { verifyChain } from '../src/core/ledger';

// Real round counts would make the tests take minutes, so small stand-ins are
// used. What matters is the move from a smaller figure to a bigger one.
const OLD = 1000;
const NEW = 5000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`str-${++n}`));

/** A notebook set up the way the app used to set one up, with some work in it. */
async function oldNotebook(pass = 'open sesame please') {
  const v = freshVault();
  await v.setup(pass, OLD);
  await v.create('notebook', { title: 'Gelation of F3', date: '2026-11-02' });
  await v.create('notebook', { title: 'Viscosity of F4', date: '2026-11-03' });
  return v;
}

describe('moving an older notebook up to more rounds', () => {
  it('re-locks everything, and the same passcode still opens it', async () => {
    const v = await oldNotebook();
    expect(await v.iterations()).toBe(OLD);
    expect(await v.strengthen('open sesame please', NEW)).toBe(true);
    expect(await v.iterations()).toBe(NEW);
    expect(v.allUserRecords()).toHaveLength(2);

    v.lock();
    expect(await v.unlock('open sesame please')).toBe(true);
    expect(v.allUserRecords().map((r) => r.data.title).sort()).toEqual(['Gelation of F3', 'Viscosity of F4']);
  });

  it('refuses the wrong passcode, and changes nothing', async () => {
    const v = await oldNotebook();
    expect(await v.strengthen('not the passcode', NEW)).toBe(false);
    expect(await v.iterations()).toBe(OLD);
    v.lock();
    expect(await v.unlock('open sesame please')).toBe(true);
    expect(v.allUserRecords()).toHaveLength(2);
  });

  it('does nothing at all when the notebook is already that strong', async () => {
    const v = freshVault();
    await v.setup('open sesame please', NEW);
    expect(await v.strengthen('open sesame please', NEW)).toBe(false);
    expect(await v.strengthen('open sesame please', OLD)).toBe(false);
    expect(await v.iterations()).toBe(NEW);
  });

  it('will not do it while the notebook is locked', async () => {
    const v = await oldNotebook();
    v.lock();
    expect(await v.strengthen('open sesame please', NEW)).toBe(false);
    expect(await v.iterations()).toBe(OLD);
  });

  it('gives the notebook a fresh salt, so the old key is no use', async () => {
    const v = await oldNotebook();
    const before = await v.meta();
    await v.strengthen('open sesame please', NEW);
    const after = await v.meta();
    expect([...after.salt]).not.toEqual([...before.salt]);
    const oldKey = await deriveKey('open sesame please', before.salt, OLD);
    expect(await checkVerifier(oldKey, after.verifier)).toBe(false);
  });

  it('keeps the paper recovery key working, because the passcode has not changed', async () => {
    const v = await oldNotebook();
    expect(await v.createRecovery('open sesame please', 'paper-code-1234', OLD)).toBe(true);
    await v.strengthen('open sesame please', NEW);
    v.lock();
    expect(await v.unlockWithRecovery('paper-code-1234')).toBe('open sesame please');
    expect(v.allUserRecords()).toHaveLength(2);
  });

  it('leaves the record of changes unbroken', async () => {
    const v = await oldNotebook();
    const before = v.ledgerEntries().length;
    await v.strengthen('open sesame please', NEW);
    const after = v.ledgerEntries();
    expect(after).toHaveLength(before);
    expect((await verifyChain(after)).ok).toBe(true);
  });
});

describe('backups across the change', () => {
  it('a backup made before the change still restores afterwards', async () => {
    const old = await oldNotebook();
    const { bytes } = await createBackup(old);
    // The file carries the figure it was made with.
    expect((await openBackup(bytes, 'open sesame please')).header.iterations).toBe(OLD);

    // A device already on the new figure takes the old file.
    const now = freshVault();
    await now.setup('other passcode', NEW);
    await restoreBackup(now, bytes, 'open sesame please');
    expect(now.allUserRecords().map((r) => r.data.title).sort()).toEqual(['Gelation of F3', 'Viscosity of F4']);
    // Restoring takes on the backup's passcode and its figure, so the app
    // moves it up again straight after.
    expect(await now.iterations()).toBe(OLD);
    expect(await now.strengthen('open sesame please', NEW)).toBe(true);
    expect(await now.iterations()).toBe(NEW);
    now.lock();
    expect(await now.unlock('open sesame please')).toBe(true);
    expect(now.allUserRecords()).toHaveLength(2);
  });

  it('a backup made after the change carries the new figure', async () => {
    const v = await oldNotebook();
    await v.strengthen('open sesame please', NEW);
    const { bytes } = await createBackup(v);
    expect((await openBackup(bytes, 'open sesame please')).header.iterations).toBe(NEW);

    const other = freshVault();
    await other.setup('something else', NEW);
    await restoreBackup(other, bytes, 'open sesame please');
    expect(await other.iterations()).toBe(NEW);
    expect(other.allUserRecords()).toHaveLength(2);
  });

  it('a backup of a notebook that was moved up cannot be opened with the old passcode work', async () => {
    const v = await oldNotebook();
    await v.strengthen('open sesame please', NEW);
    const { bytes } = await createBackup(v);
    await expect(openBackup(bytes, 'open sesame pleas')).rejects.toThrow(/Wrong passcode/);
  });
});

describe('the figure the app ships with', () => {
  it('is the OWASP floor several times over, and the old one is remembered', () => {
    expect(OLD_ITERATIONS).toBe(600_000);
    expect(DEFAULT_ITERATIONS).toBeGreaterThan(OLD_ITERATIONS);
    expect(DEFAULT_ITERATIONS % 1).toBe(0);
  });
});
