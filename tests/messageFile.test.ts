import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import type { ChatPayload } from '../src/net/chat';
import {
  MAX_FILE_ATTACHMENT,
  MAX_FILE_MESSAGE,
  MESSAGE_FILE_APP,
  MessageFileError,
  isFileCode,
  messageFileName,
  newFileCode,
  openMessageFile,
  packMessages,
  readMessageFile,
  tidyFileCode,
} from '../src/net/messageFile';
import {
  FILED_KEY,
  absorbPayloads,
  buildPayloads,
  markHandedOver,
  myMessages,
  notHandedOver,
  summaryText,
} from '../src/net/offlineMessages';
import { MAX_ATTACHMENT, MAX_MESSAGE } from '../src/net/chat';

const IT = 1000; // the app uses 2 000 000; fewer rounds keep the tests quick
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`msgfile-${++n}`));

const payload = (over: Partial<ChatPayload> = {}): ChatPayload => ({
  v: 1,
  mid: 'm1',
  device: 'their-phone',
  side: 'b',
  at: 1_700_000_000_000,
  created: 1_700_000_000_000,
  date: '2026-12-01',
  time: '09:30',
  text: 'Try 0.4 % gellan next',
  topic: ['gelation'],
  files: [],
  ...over,
});

describe('the code on a message file', () => {
  it('makes a code you can read out loud', () => {
    const code = newFileCode();
    expect(code).toMatch(/^[a-z0-9]{4}(-[a-z0-9]{4}){3}$/);
    expect(tidyFileCode(code)).toHaveLength(16);
    expect(newFileCode()).not.toBe(code);
  });

  it('forgives the look-alike letters and the dashes', () => {
    expect(tidyFileCode(' AB-CD ef GH ')).toBe('abcdefgh');
    expect(tidyFileCode('oil')).toBe('011');
    expect(isFileCode('abc')).toBe(false);
    expect(isFileCode('abcd-efgh')).toBe(true);
  });
});

describe('locking and unlocking a message file', () => {
  it('goes there and back with the same code', async () => {
    const bytes = await packMessages([payload(), payload({ mid: 'm2', text: 'And book the rheometer' })], 'abcd-efgh-jkmn-pqrs', IT);
    const back = await openMessageFile(bytes, 'abcd efgh jkmn pqrs');
    expect(back).toHaveLength(2);
    expect(back[0].text).toBe('Try 0.4 % gellan next');
    expect(back[1].mid).toBe('m2');
  });

  it('says plainly when the code is wrong', async () => {
    const bytes = await packMessages([payload()], 'abcd-efgh-jkmn-pqrs', IT);
    await expect(openMessageFile(bytes, 'abcd-efgh-jkmn-pqrt')).rejects.toThrow(/code does not open this file/i);
  });

  it('tells no one anything from the outside of the file', async () => {
    const bytes = await packMessages([payload({ text: 'secret result: 94.2 % release' })], 'abcd-efgh-jkmn-pqrs', IT);
    const text = new TextDecoder().decode(bytes);
    expect(text).not.toContain('94.2');
    expect(text).not.toContain('gellan');
    expect(text).not.toContain('Supervisor');
    expect(text).not.toContain('2026-12-01');
    const outside = JSON.parse(text);
    // Only the bare minimum needed to open it later.
    expect(Object.keys(outside).sort()).toEqual(['app', 'data', 'iv', 'kdf', 'v']);
    expect(outside.app).toBe(MESSAGE_FILE_APP);
  });

  it('knows a file that is not one of ours', () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(() => readMessageFile(enc('hello'))).toThrow(MessageFileError);
    expect(() => readMessageFile(enc('{"app":"something-else"}'))).toThrow(/not a message file/i);
    expect(() => readMessageFile(enc('{"app":"thesis-lab-messages","v":99}'))).toThrow(/newer version/i);
    expect(() => readMessageFile(enc('{"app":"thesis-lab-messages","v":1}'))).toThrow(/damaged/i);
    expect(() =>
      readMessageFile(enc('{"app":"thesis-lab-messages","v":1,"kdf":{"salt":"aa","iterations":5},"iv":"aa","data":"aa"}')),
    ).toThrow(/damaged/i);
  });

  it('spots a file that has been tampered with', async () => {
    const bytes = await packMessages([payload()], 'abcd-efgh-jkmn-pqrs', IT);
    const file = JSON.parse(new TextDecoder().decode(bytes));
    const flipped = file.data[0] === 'A' ? 'B' : 'A';
    file.data = flipped + file.data.slice(1);
    const bad = new TextEncoder().encode(JSON.stringify(file));
    await expect(openMessageFile(bad, 'abcd-efgh-jkmn-pqrs')).rejects.toThrow(MessageFileError);
  });

  it('refuses an empty file and a code that is too short', async () => {
    await expect(packMessages([], 'abcd-efgh-jkmn-pqrs', IT)).rejects.toThrow(/nothing to send/i);
    await expect(packMessages([payload()], 'abc', IT)).rejects.toThrow(/too short/i);
  });

  it('names the file by the day', () => {
    // A .json name so email and AirDrop never refuse it.
    expect(messageFileName(Date.UTC(2026, 11, 21, 12))).toMatch(/^thesis-message-2026-12-\d\d\.json$/);
  });

  it('allows bigger attachments than the relays do', () => {
    expect(MAX_FILE_ATTACHMENT).toBeGreaterThan(MAX_ATTACHMENT);
    expect(MAX_FILE_MESSAGE).toBeGreaterThan(MAX_MESSAGE);
  });
});

describe('which messages go in the file', () => {
  const rec = (id: string, data: Record<string, unknown>) => ({
    id,
    col: 'supervisor',
    createdAt: Number(id.slice(1)),
    updatedAt: 1,
    data: { who: 'Me', text: id, ...data },
  });

  it('takes only what I wrote and have not handed over', () => {
    const all = [
      rec('r1', {}),
      rec('r2', { _sent: 5 }),
      rec('r3', { [FILED_KEY]: 7 }),
      rec('r4', { who: 'Supervisor', _in: true }),
      rec('r5', {}),
    ];
    expect(myMessages(all).map((r) => r.id)).toEqual(['r1', 'r2', 'r3', 'r5']);
    expect(notHandedOver(all).map((r) => r.id)).toEqual(['r1', 'r5']);
  });
});

describe('a message file between two devices', () => {
  it('carries words and a picture from one app to the other', async () => {
    const mine = freshVault();
    await mine.setup('my pass', IT);
    const theirs = freshVault();
    await theirs.setup('their pass', IT);

    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
    const ref = await mine.putFile(png, 'gel.png', 'image/png');
    const written = await mine.create('supervisor', {
      who: 'Me',
      text: 'Here is the gel at 30 minutes',
      date: '2026-12-01',
      time: '09:30',
      photos: [ref],
      kind: 'Question',
      needsReply: true,
    });

    const waiting = notHandedOver(mine.list('supervisor'));
    expect(waiting).toHaveLength(1);
    const plan = await buildPayloads(mine, waiting, 'my-phone', 'a');
    expect(plan.tooBig).toEqual([]);
    const code = newFileCode();
    const bytes = await packMessages(plan.payloads, code, IT);
    await markHandedOver(mine, waiting);
    expect(mine.get(written.id)?.data[FILED_KEY]).toBeGreaterThan(0);
    // It is not offered a second time.
    expect(notHandedOver(mine.list('supervisor'))).toHaveLength(0);

    // ... sent by email, opened on the other device ...
    const payloads = await openMessageFile(bytes, code);
    const summary = await absorbPayloads(theirs, payloads, { col: 'supervisor', device: 'their-laptop', side: 'b' });
    expect(summary.added).toBe(1);
    expect(summaryText(summary)).toBe('1 new message.');

    const got = theirs.list('supervisor');
    expect(got).toHaveLength(1);
    expect(got[0].data.text).toBe('Here is the gel at 30 minutes');
    // The other device sees it as the supervisor's words, not its own.
    expect(got[0].data.who).toBe('Supervisor');
    expect(got[0].data.kind).toBe('Question');
    expect(got[0].data.needsReply).toBe(true);
    // The picture travelled too, byte for byte.
    const photos = got[0].data.photos as { fileId: string; name: string }[];
    expect(photos).toHaveLength(1);
    expect(photos[0].name).toBe('gel.png');
    expect(new Uint8Array((await theirs.getFileBytes(photos[0].fileId))!)).toEqual(png);
  });

  it('opening the same file twice adds nothing the second time', async () => {
    const mine = freshVault();
    await mine.setup('my pass', IT);
    const theirs = freshVault();
    await theirs.setup('their pass', IT);
    await mine.create('supervisor', { who: 'Me', text: 'One message', date: '2026-12-01', time: '09:30' });
    const waiting = notHandedOver(mine.list('supervisor'));
    const plan = await buildPayloads(mine, waiting, 'my-phone', 'a');
    const bytes = await packMessages(plan.payloads, 'abcd-efgh-jkmn-pqrs', IT);

    const ctx = { col: 'supervisor', device: 'their-laptop', side: 'b' as const };
    const first = await absorbPayloads(theirs, await openMessageFile(bytes, 'abcd-efgh-jkmn-pqrs'), ctx);
    const second = await absorbPayloads(theirs, await openMessageFile(bytes, 'abcd-efgh-jkmn-pqrs'), ctx);
    expect(first.added).toBe(1);
    expect(second.added).toBe(0);
    expect(second.already).toBe(1);
    expect(theirs.list('supervisor')).toHaveLength(1);
  });

  it('a corrected message replaces the older copy', async () => {
    const theirs = freshVault();
    await theirs.setup('their pass', IT);
    const ctx = { col: 'supervisor', device: 'their-laptop', side: 'b' as const };
    await absorbPayloads(theirs, [payload({ text: 'first try', at: 100 })], ctx);
    const after = await absorbPayloads(theirs, [payload({ text: 'corrected', at: 200 })], ctx);
    expect(after.updated).toBe(1);
    expect(theirs.list('supervisor')).toHaveLength(1);
    expect(theirs.list('supervisor')[0].data.text).toBe('corrected');
  });

  it('skips a file made on this very device', async () => {
    const v = freshVault();
    await v.setup('pass', IT);
    const ctx = { col: 'supervisor', device: 'my-phone', side: 'a' as const };
    const summary = await absorbPayloads(v, [payload({ device: 'my-phone' })], ctx);
    expect(summary.mine).toBe(1);
    expect(v.list('supervisor')).toHaveLength(0);
  });

  it('keeps a reply pointing at the message it answers', async () => {
    const v = freshVault();
    await v.setup('pass', IT);
    const ctx = { col: 'supervisor', device: 'their-laptop', side: 'b' as const };
    // The reply comes first in the file; sorting by when they were written fixes that.
    const summary = await absorbPayloads(
      v,
      [
        payload({ mid: 'm2', text: 'Yes, 0.4 %', created: 200, at: 200, replyTo: 'm1' }),
        payload({ mid: 'm1', text: 'Which gellan level?', created: 100, at: 100 }),
      ],
      ctx,
    );
    expect(summary.added).toBe(2);
    const first = v.list('supervisor').find((r) => r.data._mid === 'm1')!;
    const reply = v.list('supervisor').find((r) => r.data._mid === 'm2')!;
    expect(reply.data.replyTo).toBe(first.id);
  });

  it('says in plain words what the file did', () => {
    expect(summaryText({ added: 2, updated: 1, deleted: 0, already: 3, mine: 0 })).toBe(
      '2 new messages, 1 corrected, 3 already here.',
    );
    expect(summaryText({ added: 0, updated: 0, deleted: 0, already: 0, mine: 0 })).toBe(
      'Nothing to add: the file was empty.',
    );
  });
});
