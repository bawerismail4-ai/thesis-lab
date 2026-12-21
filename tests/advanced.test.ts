import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { CHAT_ENABLED_KEY, CHAT_WARNING, chatEnabled, setChatEnabled } from '../src/ui/advanced';
import { createBackup, restoreBackup } from '../src/core/backup';

const IT = 1000;
const PASS = 'a passphrase of several words';
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`adv-${++n}`));

describe('the supervisor conversation is off until it is asked for', () => {
  it('is off on a brand-new notebook', async () => {
    const v = freshVault();
    await v.setup(PASS, IT);
    expect(await chatEnabled(v)).toBe(false);
    expect(await v.getMeta(CHAT_ENABLED_KEY)).toBeUndefined();
  });

  it('can be switched on and off again', async () => {
    const v = freshVault();
    await v.setup(PASS, IT);
    await setChatEnabled(v, true);
    expect(await chatEnabled(v)).toBe(true);
    await setChatEnabled(v, false);
    expect(await chatEnabled(v)).toBe(false);
  });

  it('survives locking and unlocking the same device', async () => {
    const v = freshVault();
    await v.setup(PASS, IT);
    await setChatEnabled(v, true);
    v.lock();
    expect(await v.unlock(PASS)).toBe(true);
    expect(await chatEnabled(v)).toBe(true);
  });

  it('does NOT travel in a backup to another device', async () => {
    // The whole point: restoring your notebook onto a new phone must not
    // quietly switch the internet on there.
    const from = freshVault();
    await from.setup(PASS, IT);
    await from.create('notebook', { title: 'Gelation of F3' });
    await setChatEnabled(from, true);
    const { bytes } = await createBackup(from);

    const onto = freshVault();
    await onto.setup(PASS, IT);
    await restoreBackup(onto, bytes, PASS);
    expect(onto.allUserRecords().some((r) => r.data.title === 'Gelation of F3')).toBe(true);
    expect(await chatEnabled(onto)).toBe(false);
  });

  it('does not travel even when the other device had it on', async () => {
    const from = freshVault();
    await from.setup(PASS, IT);
    const { bytes } = await createBackup(from);

    const onto = freshVault();
    await onto.setup(PASS, IT);
    await setChatEnabled(onto, true);
    await restoreBackup(onto, bytes, PASS);
    // Restoring must not change this device's own answer either way; it is
    // the device's decision, not the backup's.
    expect(await chatEnabled(onto)).toBe(true);
  });
});

describe('what the warning says', () => {
  it('names the one exception, and what it does not cover', () => {
    expect(CHAT_WARNING).toMatch(/the one exception/);
    expect(CHAT_WARNING).toMatch(/relay/);
    expect(CHAT_WARNING).toMatch(/encrypted end to end/);
    expect(CHAT_WARNING).toMatch(/never go through it/);
  });

  it('admits what the relays can still see', () => {
    expect(CHAT_WARNING).toMatch(/cannot read them/);
    expect(CHAT_WARNING).toMatch(/do see that a device is connected/);
  });

  it('says that switching it on sends nothing by itself', () => {
    expect(CHAT_WARNING).toMatch(/Nothing is sent until you also create or join a link/);
  });

  it('promises nothing it cannot keep', () => {
    expect(CHAT_WARNING).not.toMatch(/\banonymous\b|\buntraceable\b|\bcompletely private\b/i);
  });
});
