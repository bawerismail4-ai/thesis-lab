import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { deriveKeys, newCode } from '../src/net/link';
import { KIND, MAX_PART, publicKey, signEvent, verifyEvent } from '../src/net/nostr';
import { MAX_PARTS, PartBox, open, partEvents, seal, toBase64, fromBase64, type ChatPayload } from '../src/net/chat';

const payload = (text: string, files: ChatPayload['files'] = []): ChatPayload => ({
  v: 1,
  mid: 'm1',
  device: 'device-a',
  at: 1_700_000_000_000,
  date: '2026-03-04',
  time: '14:05',
  text,
  topic: ['gelation'],
  needsReply: true,
  files,
});

describe('relay events', () => {
  it('signs and checks an event', async () => {
    const keys = await deriveKeys(newCode());
    const ev = signEvent(keys.seed, [['d', keys.room]], 'hello');
    expect(ev.kind).toBe(KIND);
    expect(ev.pubkey).toBe(publicKey(keys.seed));
    expect(verifyEvent(ev)).toBe(true);
    expect(verifyEvent({ ...ev, content: 'tampered' })).toBe(false);
    const flipped = (ev.sig[0] === 'f' ? '0' : 'f') + ev.sig.slice(1); // always a different signature
    expect(verifyEvent({ ...ev, sig: flipped })).toBe(false);
  });

  it('uses a kind relays keep instead of replacing', () => {
    expect(KIND).toBeGreaterThanOrEqual(1000);
    expect(KIND).toBeLessThan(10_000);
  });
});

describe('sealing a message', () => {
  it('locks and unlocks with the same link', async () => {
    const keys = await deriveKeys(newCode());
    const parts = await seal(payload('How did the gelation test go?'), keys);
    const back = await open(parts, keys);
    expect(back?.text).toBe('How did the gelation test go?');
    expect(back?.topic).toEqual(['gelation']);
    expect(back?.needsReply).toBe(true);
  });

  it('cannot be read with another link', async () => {
    const mine = await deriveKeys(newCode());
    const theirs = await deriveKeys(newCode());
    const parts = await seal(payload('private'), mine);
    expect(await open(parts, theirs)).toBeNull();
  });

  it('never puts the plain text on the wire', async () => {
    const keys = await deriveKeys(newCode());
    const parts = await seal(payload('mucoadhesion 12.4 N'), keys);
    expect(parts.join('')).not.toContain('mucoadhesion');
  });

  it('cuts big messages into parts a relay accepts', async () => {
    const keys = await deriveKeys(newCode());
    const picture = toBase64(new Uint8Array(400_000).fill(7));
    const parts = await seal(payload('photo', [{ field: 'photos', name: 'gel.jpg', mime: 'image/jpeg', data: picture }]), keys);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.length).toBeLessThanOrEqual(MAX_PARTS);
    for (const part of parts) expect(part.length).toBeLessThanOrEqual(MAX_PART);
    const back = await open(parts, keys);
    expect(back?.files[0].name).toBe('gel.jpg');
    expect(fromBase64(back!.files[0].data).length).toBe(400_000);
  });
});

describe('collecting parts', () => {
  it('puts parts back together whatever order they arrive in', async () => {
    const keys = await deriveKeys(newCode());
    const parts = await seal(payload('x'.repeat(60_000)), keys);
    const events = partEvents(keys, 'm1', parts);
    expect(events.length).toBeGreaterThan(1);
    const box = new PartBox();
    const shuffled = [...events].reverse();
    let whole: { parts: string[] } | null = null;
    for (const ev of shuffled) whole = box.add(ev) ?? whole;
    expect(whole).not.toBeNull();
    expect((await open(whole!.parts, keys))?.text).toHaveLength(60_000);
    expect(box.waiting).toBe(0);
  });

  it('ignores the same part twice and waits for the rest', async () => {
    const keys = await deriveKeys(newCode());
    const parts = await seal(payload('y'.repeat(40_000)), keys);
    const events = partEvents(keys, 'm2', parts);
    const box = new PartBox();
    expect(box.add(events[0])).toBeNull();
    expect(box.add(events[0])).toBeNull();
    expect(box.waiting).toBe(1);
    const whole = events.slice(1).map((e) => box.add(e)).filter(Boolean);
    expect(whole).toHaveLength(1);
  });

  it('refuses events with silly part numbers', async () => {
    const keys = await deriveKeys(newCode());
    const ev = signEvent(keys.seed, [['d', keys.room], ['m', 'm3'], ['k', '0'], ['n', '9999']], 'junk');
    expect(new PartBox().add(ev)).toBeNull();
  });

  it('forgets half-arrived messages after an hour', async () => {
    const keys = await deriveKeys(newCode());
    const parts = await seal(payload('z'.repeat(40_000)), keys);
    const box = new PartBox();
    box.add(partEvents(keys, 'm4', parts)[0]);
    expect(box.waiting).toBe(1);
    box.tidy(Date.now() + 3_700_000);
    expect(box.waiting).toBe(0);
  });
});

// ---- filing received messages into the vault ----

describe('messages arriving on this device', () => {
  const setup = async () => {
    const { ThesisDB } = await import('../src/core/db');
    const { Vault } = await import('../src/core/vault');
    const { ChatSync } = await import('../src/net/chat');
    const v = new Vault(new ThesisDB(`chat-${Math.random()}`));
    await v.setup('pass1234', 1000);
    const link = { code: newCode(), myName: 'Me', peerName: 'Supervisor', createdAt: Date.now() };
    const sync = new ChatSync(v, link, 'supervisor', 'device-mine');
    const keys = await sync.prepare();
    return { v, sync, keys, link };
  };

  it('files a message with its picture, and never twice', async () => {
    const { v, sync, keys } = await setup();
    const picture = toBase64(new Uint8Array(1200).fill(3));
    const body = payload('Check the gelation temperature again', [
      { field: 'photos', name: 'gel.jpg', mime: 'image/jpeg', data: picture },
    ]);
    body.device = 'device-theirs';
    const events = partEvents(keys, body.mid, await seal(body, keys));
    for (const ev of events) sync.receive(ev);
    await sync.settled();
    const got = v.list('supervisor');
    expect(got).toHaveLength(1);
    expect(got[0].data.text).toBe('Check the gelation temperature again');
    expect(got[0].data.who).toBe('Supervisor');
    expect(got[0].data.time).toBe('14:05');
    expect((got[0].data.photos as { name: string }[])[0].name).toBe('gel.jpg');
    const bytes = await v.getFileBytes((got[0].data.photos as { fileId: string }[])[0].fileId);
    expect(bytes?.byteLength).toBe(1200);

    for (const ev of events) sync.receive(ev); // the relay sends it again
    await sync.settled();
    expect(v.list('supervisor')).toHaveLength(1);
  });

  it('skips my own messages coming back from the relay', async () => {
    const { v, sync, keys } = await setup();
    const body = { ...payload('my own note'), device: 'device-mine' };
    for (const ev of partEvents(keys, body.mid, await seal(body, keys))) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')).toHaveLength(0);
  });

  it('takes a later correction but not an older copy', async () => {
    const { v, sync, keys } = await setup();
    const first = { ...payload('first wording'), device: 'device-theirs', at: 1000 };
    for (const ev of partEvents(keys, first.mid, await seal(first, keys))) sync.receive(ev);
    await sync.settled();
    const newer = { ...first, text: 'corrected wording', at: 2000 };
    for (const ev of partEvents(keys, newer.mid, await seal(newer, keys))) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')[0].data.text).toBe('corrected wording');
    const older = { ...first, text: 'stale wording', at: 1500 };
    for (const ev of partEvents(keys, older.mid, await seal(older, keys))) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')[0].data.text).toBe('corrected wording');
  });

  it('removes a message the other person withdrew', async () => {
    const { v, sync, keys } = await setup();
    const body = { ...payload('oops'), device: 'device-theirs' };
    for (const ev of partEvents(keys, body.mid, await seal(body, keys))) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')).toHaveLength(1);
    const gone = { ...body, deleted: true, at: body.at + 1 };
    for (const ev of partEvents(keys, gone.mid, await seal(gone, keys))) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')).toHaveLength(0);
  });

  it('ignores parts sealed with another link', async () => {
    const { v, sync, keys } = await setup();
    const other = await deriveKeys(newCode());
    const body = { ...payload('not for us'), device: 'device-theirs' };
    const sealed = await seal(body, other);
    for (const ev of partEvents(keys, body.mid, sealed)) sync.receive(ev);
    await sync.settled();
    expect(v.list('supervisor')).toHaveLength(0);
  });
});
