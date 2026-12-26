import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { BACKUP_FORMAT_VERSION, createBackup, createSupervisorCopy, readBackupHeader, restoreBackup } from '../src/core/backup';
import { ReadOnlyError } from '../src/core/supervisorAccess';

const IT = 1000;
const MINE = 'river candle orbit maple';
const HIS = 'garden silver window hill';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`sup-${++n}`));
let v: Vault;

beforeEach(async () => {
  v = fresh();
  await v.setup(MINE, IT);
  await v.create('batches', { code: 'B1' });
});

describe('the supervisor on the researcher’s device', () => {
  it('has no way in until it is given', async () => {
    v.lock();
    expect(await v.unlockAsSupervisor(HIS)).toBe(false);
    expect(v.unlocked).toBe(false);
  });

  it('is given only with the researcher’s passcode, and never the same one', async () => {
    expect(await v.allowSupervisor('wrong', HIS, IT)).toBe(false);
    expect(await v.supervisorAccess()).toBeNull();
    await expect(v.allowSupervisor(MINE, MINE, IT)).rejects.toThrow('different');
  });

  it('reads everything and writes only what the two share', async () => {
    await v.allowSupervisor(MINE, HIS, IT);
    v.lock();
    expect(await v.unlockAsSupervisor(MINE)).toBe(false);
    expect(await v.unlock(HIS)).toBe(false);
    expect(await v.unlockAsSupervisor(HIS)).toBe(true);
    expect(v.role).toBe('supervisor');
    const batch = v.list('batches')[0];
    expect(batch.data.code).toBe('B1');
    let told = 0;
    v.onRefused = () => told++;
    await expect(v.update(batch, { code: 'B2' })).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(v.create('batches', { code: 'B3' })).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(v.remove(batch.id)).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(v.undo()).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(v.stopSupervisor()).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(v.changePasscode(MINE, 'x', IT)).rejects.toBeInstanceOf(ReadOnlyError);
    // A record cannot be moved into a shared section to get round it.
    await expect(v.apply([{ put: { ...batch, col: 'meetings' } }], 'x')).rejects.toBeInstanceOf(ReadOnlyError);
    expect(told).toBe(7);
    const task = await v.create('meetings', { title: 'Repeat F3' });
    await expect(v.remove(task.id)).rejects.toBeInstanceOf(ReadOnlyError);
    v.lock();
    expect(await v.unlock(MINE)).toBe(true);
    expect(v.role).toBe('researcher');
    expect(v.list('meetings').map((r) => r.data.title)).toContain('Repeat F3');
    expect(v.list('batches')[0].data.code).toBe('B1');
    await v.update(v.list('batches')[0], { code: 'B2' });
  });

  it('ends when it is taken back, and when the researcher’s passcode changes', async () => {
    await v.allowSupervisor(MINE, HIS, IT);
    await v.stopSupervisor();
    v.lock();
    expect(await v.unlockAsSupervisor(HIS)).toBe(false);
    await v.unlock(MINE);
    await v.allowSupervisor(MINE, HIS, IT);
    await v.changePasscode(MINE, 'another long one here', IT);
    expect(await v.supervisorAccess()).toBeNull();
  });
});

describe('the copy for the supervisor’s own device', () => {
  it('opens with the supervisor’s passcode only, for reading', async () => {
    await v.setSecret('pair', 'private');
    const { bytes } = await createSupervisorCopy(v, HIS, IT);
    expect(readBackupHeader(bytes).header.version).toBeGreaterThan(BACKUP_FORMAT_VERSION);
    const his = fresh();
    await expect(restoreBackup(his, bytes, MINE)).rejects.toThrow('Wrong passcode');
    await restoreBackup(his, bytes, HIS);
    expect(his.role).toBe('supervisor');
    expect(his.getSecret('pair')).toBeUndefined();
    expect(his.recentChanges()).toHaveLength(0);
    await expect(his.create('batches', { code: 'X' })).rejects.toBeInstanceOf(ReadOnlyError);
    his.lock();
    expect(await his.unlock(HIS)).toBe(true);
    expect(his.role).toBe('supervisor');
    expect(his.list('batches')[0].data.code).toBe('B1');
    // The researcher's own notebook is untouched by making one.
    expect(v.list('batches')).toHaveLength(1);
    expect(v.getSecret('pair')).toBe('private');
  });

  it('stays the supervisor’s when it is backed up again, and a normal backup makes a device the researcher’s', async () => {
    const his = fresh();
    await restoreBackup(his, (await createSupervisorCopy(v, HIS, IT)).bytes, HIS);
    const again = fresh();
    await restoreBackup(again, (await createBackup(his)).bytes, HIS);
    expect(again.role).toBe('supervisor');
    await restoreBackup(his, (await createBackup(v)).bytes, MINE);
    expect(his.role).toBe('researcher');
    expect(await his.isSupervisorDevice()).toBe(false);
  });
});
