import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import {
  BACKUP_FORMAT_VERSION,
  backupHasRecovery,
  createBackup,
  openBackup,
  passcodeFromBackupRecovery,
  readBackupHeader,
  restoreBackup,
} from '../src/core/backup';
import { newRecoveryCode } from '../src/core/recovery';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`rec-${++n}`));

/**
 * Rebuild a backup file the way version 1 of the app wrote them: same
 * encrypted payload, a header that says version 1 and carries no recovery
 * block. Used to prove old files still restore.
 */
function downgradeToV1(bytes: Uint8Array): Uint8Array {
  const { header, body } = readBackupHeader(bytes);
  const old = { ...header, version: 1 };
  delete old.recovery;
  const json = new TextEncoder().encode(JSON.stringify(old));
  const out = new Uint8Array(12 + json.byteLength + body.byteLength);
  out.set(new TextEncoder().encode('TLBACKUP'), 0);
  new DataView(out.buffer).setUint32(8, json.byteLength);
  out.set(json, 12);
  out.set(body, 12 + json.byteLength);
  return out;
}

describe('the recovery key on a real notebook', () => {
  it('opens the notebook when the passcode has been forgotten', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    await v.create('batches', { title: 'F1' });
    const code = newRecoveryCode();
    expect(await v.createRecovery('gel-2026!', code, IT)).toBe(true);
    v.lock();

    expect(await v.unlock('something else')).toBe(false);
    expect(await v.unlockWithRecovery(code)).toBe('gel-2026!');
    expect(v.unlocked).toBe(true);
    expect(v.allUserRecords().some((r) => r.data.title === 'F1')).toBe(true);
  });

  it('refuses to make one without the current passcode', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    expect(await v.createRecovery('wrong', newRecoveryCode(), IT)).toBe(false);
    expect(await v.hasRecovery()).toBe(false);
  });

  it('gives nothing to a wrong code', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    await v.createRecovery('gel-2026!', newRecoveryCode(), IT);
    v.lock();
    expect(await v.unlockWithRecovery(newRecoveryCode())).toBeNull();
    expect(v.unlocked).toBe(false);
  });

  it('can be thrown away', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    const code = newRecoveryCode();
    await v.createRecovery('gel-2026!', code, IT);
    await v.clearRecovery();
    expect(await v.hasRecovery()).toBe(false);
    expect(await v.unlockWithRecovery(code)).toBeNull();
  });

  it('is thrown away when the passcode changes, so it cannot mislead', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    const code = newRecoveryCode();
    await v.createRecovery('gel-2026!', code, IT);
    expect(await v.changePasscode('gel-2026!', 'new-one-2027', IT)).toBe(true);
    expect(await v.hasRecovery()).toBe(false);
    v.lock();
    expect(await v.unlockWithRecovery(code)).toBeNull();
    expect(await v.unlock('new-one-2027')).toBe(true);
  });

  it('is never stored in a readable form', async () => {
    const v = freshVault();
    await v.setup('tri-pt-an-99', IT);
    await v.createRecovery('tri-pt-an-99', newRecoveryCode(), IT);
    const blob = await v.recovery();
    expect(JSON.stringify(blob)).not.toContain('tri-pt-an-99');
  });
});

describe('backups and the recovery key', () => {
  it('carries the recovery block, so a backup can be opened from paper', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    await v.create('batches', { title: 'F1' });
    const code = newRecoveryCode();
    await v.createRecovery('gel-2026!', code, IT);

    const { bytes } = await createBackup(v);
    expect(readBackupHeader(bytes).header.version).toBe(BACKUP_FORMAT_VERSION);
    expect(backupHasRecovery(bytes)).toBe(true);
    expect(await passcodeFromBackupRecovery(bytes, code)).toBe('gel-2026!');
    expect(await passcodeFromBackupRecovery(bytes, newRecoveryCode())).toBeNull();

    // and that passcode really opens the file
    const found = (await passcodeFromBackupRecovery(bytes, code))!;
    const { snapshot } = await openBackup(bytes, found);
    expect(snapshot.records.some((r) => r.data.title === 'F1')).toBe(true);
  });

  it('leaves the block out when there is no recovery key', async () => {
    const v = freshVault();
    await v.setup('gel-2026!', IT);
    const { bytes } = await createBackup(v);
    expect(backupHasRecovery(bytes)).toBe(false);
    expect(await passcodeFromBackupRecovery(bytes, newRecoveryCode())).toBeNull();
  });

  it('still restores a backup written by the old version of the app', async () => {
    const source = freshVault();
    await source.setup('old-pass', IT);
    await source.create('batches', { title: 'Made before the update' });
    const { bytes } = await createBackup(source);
    const old = downgradeToV1(bytes);
    expect(readBackupHeader(old).header.version).toBe(1);
    expect(readBackupHeader(old).header.recovery).toBeUndefined();

    const target = freshVault();
    await target.setup('other-pass', IT);
    const info = await restoreBackup(target, old, 'old-pass');
    expect(info.records).toBe(1);
    expect(target.allUserRecords().some((r) => r.data.title === 'Made before the update')).toBe(true);
    target.lock();
    expect(await target.unlock('old-pass')).toBe(true);
  });

  it('refuses a backup from a future version of the app, with a clear message', async () => {
    const v = freshVault();
    await v.setup('p', IT);
    const { bytes } = await createBackup(v);
    const { header, body } = readBackupHeader(bytes);
    const json = new TextEncoder().encode(JSON.stringify({ ...header, version: 99 }));
    const out = new Uint8Array(12 + json.byteLength + body.byteLength);
    out.set(new TextEncoder().encode('TLBACKUP'), 0);
    new DataView(out.buffer).setUint32(8, json.byteLength);
    out.set(json, 12);
    out.set(body, 12 + json.byteLength);
    expect(() => readBackupHeader(out)).toThrow(/newer version/);
  });
});
