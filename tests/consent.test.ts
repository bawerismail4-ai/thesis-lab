import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import {
  CONSENT_KEY,
  CONSENT_VERSION,
  RELAY_FACTS,
  RELAY_NAMES,
  consentIsCurrent,
  consentLine,
  newConsent,
} from '../src/net/consent';
import { DEFAULT_RELAYS } from '../src/net/nostr';
import { live } from '../src/net/live';
import { createBackup, restoreBackup } from '../src/core/backup';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`consent-${++n}`));

describe('what the relays can see', () => {
  it('says both what they can and what they cannot see', () => {
    expect(RELAY_FACTS.filter((f) => f.kind === 'can').length).toBeGreaterThanOrEqual(3);
    expect(RELAY_FACTS.filter((f) => f.kind === 'cannot').length).toBeGreaterThanOrEqual(3);
    expect(RELAY_FACTS.filter((f) => f.kind === 'care').length).toBeGreaterThanOrEqual(1);
  });

  it('is written in whole sentences a person can read', () => {
    for (const fact of RELAY_FACTS) {
      expect(fact.text.length).toBeGreaterThan(30);
      expect(fact.text.endsWith('.')).toBe(true);
    }
  });

  it('admits the three things that really do leak: size, timing and the address', () => {
    const can = RELAY_FACTS.filter((f) => f.kind === 'can')
      .map((f) => f.text)
      .join(' ')
      .toLowerCase();
    expect(can).toContain('size');
    expect(can).toContain('moment');
    expect(can).toContain('internet address');
    expect(can).toContain('keep');
  });

  it('promises only what the app really does: nothing but the conversation travels', () => {
    const cannot = RELAY_FACTS.filter((f) => f.kind === 'cannot')
      .map((f) => f.text)
      .join(' ')
      .toLowerCase();
    expect(cannot).toContain('stay on this device');
    expect(cannot).toContain('only this one conversation');
  });

  it('names the real servers, taken from the list the app uses', () => {
    expect(RELAY_NAMES).toEqual(DEFAULT_RELAYS.map((r) => r.replace('wss://', '')));
    expect(RELAY_NAMES.length).toBeGreaterThan(0);
    expect(RELAY_NAMES.some((r) => r.includes('://'))).toBe(false);
  });
});

describe('the agreement itself', () => {
  it('counts only when it is the wording that was shown', () => {
    expect(consentIsCurrent(null)).toBe(false);
    expect(consentIsCurrent(undefined)).toBe(false);
    expect(consentIsCurrent(newConsent(1000))).toBe(true);
    expect(consentIsCurrent({ at: 1000, version: CONSENT_VERSION + 1 })).toBe(false);
    expect(consentIsCurrent({ at: 0, version: CONSENT_VERSION })).toBe(false);
  });

  it('says in one line where things stand', () => {
    const dateOf = () => '21 December 2026';
    expect(consentLine(null, dateOf)).toBe('The internet is switched off for this app.');
    expect(consentLine(newConsent(5), dateOf)).toBe('The live chat has been on since 21 December 2026.');
  });
});

describe('nothing connects without it', () => {
  it('starts off, and stays off when a link is restored from a backup', async () => {
    const v = freshVault();
    await v.setup('pass me', IT);
    // A backup made on a device where the chat was running carries the link.
    await v.setSecret('chatLink', { code: 'abcdefghjkmnpqrstuvwxyz23', myName: 'Me', peerName: 'Sup', createdAt: 1, side: 'a' });
    await live.load(v, 'supervisor');
    expect(live.snapshot().allowed).toBe(false);
    expect(live.snapshot().on).toBe(false);
    expect(live.snapshot().status.state).toBe('offline');
    // The link is still there, it is simply not being used.
    expect(live.snapshot().link?.code).toBe('abcdefghjkmnpqrstuvwxyz23');
  });

  it('refuses to make a link before the agreement is given', async () => {
    const v = freshVault();
    await v.setup('pass me', IT);
    await live.load(v, 'supervisor');
    await expect(live.createLink()).rejects.toThrow(/switch the live chat on/i);
    expect(v.getSecret('chatLink')).toBeUndefined();
  });

  it('remembers the agreement, with the day it was given', async () => {
    const v = freshVault();
    await v.setup('pass me', IT);
    await live.load(v, 'supervisor');
    await live.allow(1_700_000_000_000);
    expect(live.snapshot().allowed).toBe(true);
    expect((await v.getMeta<{ at: number }>(CONSENT_KEY))?.at).toBe(1_700_000_000_000);
    // It survives locking and unlocking.
    v.lock();
    expect(await v.unlock('pass me')).toBe(true);
    await live.load(v, 'supervisor');
    expect(live.snapshot().allowed).toBe(true);
  });

  it('keeps the agreement out of the backup, so another device starts off', async () => {
    const v = freshVault();
    await v.setup('pass me', IT);
    await live.load(v, 'supervisor');
    await live.allow();
    await live.createLink();
    const backup = await createBackup(v);

    // A brand new device, restoring that backup.
    const other = freshVault();
    await other.setup('pass me', IT);
    await restoreBackup(other, backup.bytes, 'pass me');
    await live.load(other, 'supervisor');
    // The link came across – the conversation is all there – but the internet
    // stays off until this device is asked.
    expect(other.getSecret('chatLink')).toBeTruthy();
    expect(await other.getMeta(CONSENT_KEY)).toBeUndefined();
    expect(live.snapshot().allowed).toBe(false);
    expect(live.snapshot().on).toBe(false);
  });

  it('switching the internet off again removes both the agreement and the link', async () => {
    const v = freshVault();
    await v.setup('pass me', IT);
    await live.load(v, 'supervisor');
    await live.allow();
    await live.turnOff();
    expect(live.snapshot().allowed).toBe(false);
    expect(live.snapshot().link).toBeNull();
    expect(await v.getMeta(CONSENT_KEY)).toBeUndefined();
    expect(v.getSecret('chatLink')).toBeUndefined();
  });
});
