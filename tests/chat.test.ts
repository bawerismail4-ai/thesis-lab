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
  const setup = async (side?: 'a' | 'b') => {
    const { ThesisDB } = await import('../src/core/db');
    const { Vault } = await import('../src/core/vault');
    const { ChatSync } = await import('../src/net/chat');
    const v = new Vault(new ThesisDB(`chat-${Math.random()}`));
    await v.setup('pass1234', 1000);
    const link = { code: newCode(), myName: 'Me', peerName: 'Supervisor', createdAt: Date.now(), side };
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

  it('keeps what kind of message it is, and what it answers', async () => {
    const { v, sync, keys } = await setup();
    const first = { ...payload('Which buffer for the release study?'), mid: 'q1', device: 'device-theirs', kind: 'Question' };
    for (const ev of partEvents(keys, first.mid, await seal(first, keys))) sync.receive(ev);
    await sync.settled();
    const answer = {
      ...payload('Simulated nasal fluid at pH 5.5'),
      mid: 'a1',
      device: 'device-theirs',
      kind: 'Decision',
      replyTo: 'q1',
    };
    for (const ev of partEvents(keys, answer.mid, await seal(answer, keys))) sync.receive(ev);
    await sync.settled();
    const got = v.list('supervisor');
    expect(got).toHaveLength(2);
    const question = got.find((r) => r.data._mid === 'q1')!;
    const decision = got.find((r) => r.data._mid === 'a1')!;
    expect(question.data.kind).toBe('Question');
    expect(decision.data.kind).toBe('Decision');
    // The reply points at the record id this device gave the question.
    expect(decision.data.replyTo).toBe(question.id);
    expect(decision.data._replyToMid).toBe('q1');
  });

  it('remembers what a reply answers even when it arrives first', async () => {
    const { v, sync, keys } = await setup();
    const answer = { ...payload('Simulated nasal fluid'), mid: 'a2', device: 'device-theirs', replyTo: 'q2' };
    for (const ev of partEvents(keys, answer.mid, await seal(answer, keys))) sync.receive(ev);
    await sync.settled();
    const early = v.list('supervisor')[0];
    expect(early.data.replyTo).toBe(''); // nothing to point at yet
    expect(early.data._replyToMid).toBe('q2'); // but the trail is kept
    const question = { ...payload('Which buffer?'), mid: 'q2', device: 'device-theirs' };
    for (const ev of partEvents(keys, question.mid, await seal(question, keys))) sync.receive(ev);
    await sync.settled();
    const { parentOf } = await import('../src/core/conversation');
    const all = v.list('supervisor');
    const found = parentOf(all.find((r) => r.data._mid === 'a2')!, all);
    expect(found?.data._mid).toBe('q2');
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

describe('the live chat cannot be tampered with', () => {
  const setup = async (side?: 'a' | 'b') => {
    const { ThesisDB } = await import('../src/core/db');
    const { Vault } = await import('../src/core/vault');
    const { ChatSync } = await import('../src/net/chat');
    const v = new Vault(new ThesisDB(`chat2-${Math.random()}`));
    await v.setup('pass1234', 1000);
    const link = { code: newCode(), myName: 'Me', peerName: 'Supervisor', createdAt: Date.now(), side };
    const sync = new ChatSync(v, link, 'supervisor', 'device-mine');
    const keys = await sync.prepare();
    const deliver = async (body: ChatPayload) => {
      for (const ev of partEvents(keys, body.mid, await seal(body, keys))) sync.receive(ev);
      await sync.settled();
    };
    return { v, sync, keys, link, deliver };
  };

  it('ignores parts signed by anyone else, even with the right room name', async () => {
    const { v, sync, keys } = await setup();
    const stranger = await deriveKeys(newCode());
    const body = { ...payload('real message'), device: 'device-theirs' };
    const real = partEvents(keys, body.mid, await seal(body, keys));
    // A stranger who saw the room name on a relay sends a junk part with the same number first.
    const junk = signEvent(stranger.seed, [['d', keys.room], ['m', body.mid], ['k', '0'], ['n', String(real.length)]], 'junk');
    sync.receive(junk);
    for (const ev of real) sync.receive(ev);
    sync.receive(junk); // and again after
    await sync.settled();
    expect(v.list('supervisor').map((r) => r.data.text)).toEqual(['real message']);
  });

  it('does not bring back a message I deleted when the relay sends it again', async () => {
    const { v, deliver } = await setup();
    const body = { ...payload('please delete me'), device: 'device-theirs' };
    await deliver(body);
    const [rec] = v.list('supervisor');
    await v.remove(rec.id);
    await deliver(body);
    expect(v.list('supervisor')).toHaveLength(0);
  });

  it('keeps arriving messages off my undo list', async () => {
    const { v, deliver } = await setup();
    await v.create('notebook', { title: 'my own entry' });
    await deliver({ ...payload('hello'), device: 'device-theirs' });
    await v.undo(); // undoes my own entry, not the message that came in
    expect(v.list('notebook')).toHaveLength(0);
    expect(v.list('supervisor')).toHaveLength(1);
  });

  it('shows my other device’s messages as mine, the other person’s as theirs', async () => {
    const { v, deliver } = await setup('a');
    await deliver({ ...payload('from my laptop'), mid: 'x1', device: 'my-laptop', side: 'a' });
    await deliver({ ...payload('from my supervisor'), mid: 'x2', device: 'their-phone', side: 'b' });
    const who = Object.fromEntries(v.list('supervisor').map((r) => [r.data.text, r.data.who]));
    expect(who).toEqual({ 'from my laptop': 'Me', 'from my supervisor': 'Supervisor' });
  });

  it('shows the time in this device’s own time zone', async () => {
    const { v, deliver } = await setup();
    const created = new Date(2026, 2, 4, 9, 7).getTime(); // local 09:07
    await deliver({ ...payload('morning'), device: 'device-theirs', created, time: '23:59', date: '1999-01-01' });
    const [rec] = v.list('supervisor');
    expect(rec.data.time).toBe('09:07');
    expect(rec.data.date).toBe('2026-03-04');
  });

  it('never sends notes written before the link, or messages that came in', async () => {
    const { waitingToSend } = await import('../src/net/chat');
    const link = { createdAt: 1000 };
    const rec = (id: string, createdAt: number, data: Record<string, unknown>) =>
      ({ id, col: 'supervisor', createdAt, updatedAt: createdAt, data }) as never;
    const out = waitingToSend(
      [
        rec('old', 500, { who: 'Me', text: 'private note from before' }),
        rec('new', 1500, { who: 'Me', text: 'question' }),
        rec('sent', 1600, { who: 'Me', text: 'done', _sent: 1700 }),
        rec('in', 1800, { who: 'Me', text: 'from my laptop', _in: true }),
        rec('theirs', 1900, { who: 'Supervisor', text: 'written down by me' }),
      ],
      link,
    );
    expect(out.map((r: { id: string }) => r.id)).toEqual(['new']);
  });

  it('refuses to keep thousands of half-arrived messages in memory', async () => {
    const { MAX_OPEN_MESSAGES } = await import('../src/net/chat');
    const keys = await deriveKeys(newCode());
    const box = new PartBox();
    for (let i = 0; i < MAX_OPEN_MESSAGES + 50; i++) {
      box.add(signEvent(keys.seed, [['d', keys.room], ['m', 'm' + i], ['k', '0'], ['n', '2']], 'x'));
    }
    expect(box.waiting).toBe(MAX_OPEN_MESSAGES);
  });
});
