import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { Vault } from '../src/core/vault';
import { ThesisDB } from '../src/core/db';
import {
  groupBy,
  guessFromName,
  looksLikeAudio,
  nextInList,
  sizeText,
  sortTracks,
  type Track,
} from '../src/core/music';
import { builtInQueue, seedFor } from '../src/audio/player';

const PASS = 'violet kettle maple otter';
const IT = 1000;
let n = 0;
const fresh = () => new Vault(new ThesisDB('music-' + ++n));

const T = (over: Partial<Track> = {}): Track => ({
  id: 'x',
  title: 'A song',
  singer: 'Someone',
  language: 'Other',
  category: 'Other',
  mime: 'audio/mpeg',
  addedAt: 0,
  size: 1,
  ...over,
});

describe('guessing a title and a singer from a file name', () => {
  it('reads the common "number - singer - title" shape', () => {
    expect(guessFromName('03 - Ciwan Haco - Dilbere.mp3')).toEqual({
      title: 'Dilbere',
      singer: 'Ciwan Haco',
    });
  });

  it('reads "singer - title" too', () => {
    expect(guessFromName('Fairuz - Li Beirut.m4a')).toEqual({
      title: 'Li Beirut',
      singer: 'Fairuz',
    });
  });

  it('drops a track number when there is no singer to be had', () => {
    expect(guessFromName('07 Shahram Nazeri.flac')).toEqual({
      title: 'Shahram Nazeri',
      singer: '',
    });
  });

  it('handles an en dash, which is what a lot of software writes', () => {
    expect(guessFromName('Zara \u2013 Elfida.mp3').singer).toBe('Zara');
  });

  it('never gives an empty title, whatever it is handed', () => {
    for (const name of ['.mp3', '   .wav', 'x', '--.ogg']) {
      expect(guessFromName(name).title.length).toBeGreaterThan(0);
    }
  });
});

describe('telling audio from everything else', () => {
  it('believes the type when there is one', () => {
    expect(looksLikeAudio('whatever', 'audio/mpeg')).toBe(true);
  });

  it('falls back to the name, because files copied off a computer often have no type', () => {
    expect(looksLikeAudio('song.mp3', '')).toBe(true);
    expect(looksLikeAudio('SONG.FLAC', '')).toBe(true);
  });

  it('says no to things that are not music', () => {
    expect(looksLikeAudio('notes.txt', 'text/plain')).toBe(false);
    expect(looksLikeAudio('results.xlsx', '')).toBe(false);
    expect(looksLikeAudio('photo.jpg', 'image/jpeg')).toBe(false);
  });
});

describe('the playlists', () => {
  const lib = [
    T({ id: '1', language: 'Kurdish', singer: 'Ciwan Haco', title: 'B' }),
    T({ id: '2', language: 'Kurdish', singer: 'Ciwan Haco', title: 'A' }),
    T({ id: '3', language: 'Arabic', singer: 'Fairuz' }),
    T({ id: '4', language: 'Other', singer: '' }),
  ];

  it('groups by language, biggest group first', () => {
    const g = groupBy(lib, 'language');
    expect(g[0].key).toBe('Kurdish');
    expect(g[0].tracks).toHaveLength(2);
    expect(g.map((x) => x.key)).toContain('Arabic');
  });

  it('groups by singer, and says so when there is no singer', () => {
    const g = groupBy(lib, 'singer');
    expect(g.map((x) => x.key)).toContain('Unknown singer');
  });

  it('sorts within a group by singer and then by title', () => {
    const g = groupBy(lib, 'language').find((x) => x.key === 'Kurdish')!;
    expect(g.tracks.map((t) => t.title)).toEqual(['A', 'B']);
  });

  it('an empty library groups into nothing rather than falling over', () => {
    expect(groupBy([], 'language')).toEqual([]);
    expect(sortTracks([])).toEqual([]);
  });
});

describe('what plays next', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('goes round in order, and wraps at the end', () => {
    expect(nextInList(list, 'a', false)?.id).toBe('b');
    expect(nextInList(list, 'c', false)?.id).toBe('a');
  });

  it('starts at the top when what is playing is not in the list', () => {
    expect(nextInList(list, 'gone', false)?.id).toBe('a');
  });

  it('shuffling never picks the song that is already playing', () => {
    // "Next" that plays the same song again looks broken, however random it
    // honestly is.
    for (let roll = 0; roll < 1; roll += 0.01) {
      expect(nextInList(list, 'b', true, () => roll)?.id).not.toBe('b');
    }
  });

  it('a roll of exactly 1 does not fall off the end', () => {
    expect(nextInList(list, 'b', true, () => 1)).not.toBeNull();
  });

  it('one song repeats, and no songs give nothing', () => {
    expect(nextInList([{ id: 'only' }], 'only', true)?.id).toBe('only');
    expect(nextInList([], null, false)).toBeNull();
  });
});

describe('the built-in list', () => {
  it('offers every piece', () => {
    expect(builtInQueue().length).toBeGreaterThan(5);
    expect(builtInQueue().every((q) => q.kind === 'piece')).toBe(true);
  });

  it('a piece sounds the same each time you come back to it', () => {
    expect(seedFor('rast')).toBe(seedFor('rast'));
  });

  it('but different pieces do not all wander along the same line', () => {
    const seeds = new Set(builtInQueue().map((q) => seedFor(q.id)));
    expect(seeds.size).toBe(builtInQueue().length);
  });
});

describe('music on the device', () => {
  let v: Vault;
  beforeEach(async () => {
    v = fresh();
    await v.setup(PASS, IT);
  });

  const bytes = (n: number) => new Uint8Array(n).fill(7);

  it('is stored, listed and read back', async () => {
    const t = await v.addTrack(bytes(64), {
      title: 'Dilbere',
      singer: 'Ciwan Haco',
      language: 'Kurdish',
      category: 'Folk',
      mime: 'audio/mpeg',
    });
    const list = await v.tracks();
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('Dilbere');
    expect(list[0].size).toBe(64);
    const back = await v.trackBytes(t.id);
    expect(new Uint8Array(back!)).toEqual(bytes(64));
  });

  it('the title and the singer are encrypted, not sitting in the open', async () => {
    // Somebody who takes this phone should learn no more about what is
    // listened to than about what was measured.
    await v.addTrack(bytes(8), {
      title: 'Dilbere',
      singer: 'Ciwan Haco',
      language: 'Kurdish',
      category: 'Folk',
      mime: 'audio/mpeg',
    });
    const raw = JSON.stringify(await v.db.music.toArray());
    expect(raw).not.toContain('Dilbere');
    expect(raw).not.toContain('Ciwan');
    expect(raw).not.toContain('Kurdish');
  });

  it('the audio is encrypted too', async () => {
    const marker = new Uint8Array([0x49, 0x44, 0x33, 0x41, 0x42, 0x43]);
    await v.addTrack(marker, {
      title: 'x',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    const row = (await v.db.music.toArray())[0];
    const stored = new Uint8Array(row.ct);
    // The encrypted bytes must not simply begin with what went in.
    expect(stored.slice(0, marker.length)).not.toEqual(marker);
  });

  it('the title can be changed without touching the audio', async () => {
    const t = await v.addTrack(bytes(32), {
      title: 'Untitled',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    await v.updateTrack(t.id, { title: 'Li Beirut', singer: 'Fairuz', language: 'Arabic' });
    const list = await v.tracks();
    expect(list[0].title).toBe('Li Beirut');
    expect(list[0].language).toBe('Arabic');
    expect(new Uint8Array((await v.trackBytes(t.id))!)).toEqual(bytes(32));
  });

  it('changing a track that is not there does nothing, rather than throwing', async () => {
    await expect(v.updateTrack('no-such-track', { title: 'x' })).resolves.toBeUndefined();
  });

  it('is removed when you remove it', async () => {
    const t = await v.addTrack(bytes(16), {
      title: 'x',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    await v.removeTrack(t.id);
    expect(await v.tracks()).toEqual([]);
    expect(await v.trackBytes(t.id)).toBeNull();
  });

  it('cannot be read at all once the app is locked', async () => {
    const t = await v.addTrack(bytes(16), {
      title: 'x',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    v.lock();
    await expect(v.tracks()).rejects.toThrow();
    await expect(v.trackBytes(t.id)).rejects.toThrow();
  });

  it('says what it is costing in storage', async () => {
    await v.addTrack(bytes(1000), {
      title: 'a',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    await v.addTrack(bytes(2000), {
      title: 'b',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    expect(await v.musicSize()).toEqual({ count: 2, bytes: 3000 });
  });

  it('IS NOT IN A BACKUP, which is the whole reason it has its own table', async () => {
    // A backup is copied about, sent to yourself and kept for years. A
    // backup that is four hundred megabytes of songs is a backup that does
    // not get made, and then the results are the thing that is lost.
    await v.create('notebook', { title: 'A real result' }, 'first');
    await v.addTrack(new Uint8Array(5000).fill(9), {
      title: 'Dilbere',
      singer: 'Ciwan Haco',
      language: 'Kurdish',
      category: 'Folk',
      mime: 'audio/mpeg',
    });
    const snap = await v.snapshot();
    const text = JSON.stringify(snap);
    expect(text).toContain('A real result');
    expect(text).not.toContain('Dilbere');
    expect(text).not.toContain('Ciwan');
    expect(snap.files).toHaveLength(0);
  });

  it('and deleting everything really does delete it', async () => {
    await v.addTrack(bytes(16), {
      title: 'x',
      singer: '',
      language: 'Other',
      category: 'Other',
      mime: 'audio/mpeg',
    });
    await v.eraseEverything();
    expect(await v.db.music.count()).toBe(0);
  });
});

describe('sizes in words', () => {
  it('reads the way a person would say it', () => {
    expect(sizeText(900)).toBe('900 B');
    expect(sizeText(2048)).toBe('2 KB');
    expect(sizeText(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
