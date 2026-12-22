// What happens when a notebook is full: hundreds of photographs, thousands of
// entries. These tests hold on to the decisions that keep that workable —
// small copies of pictures for lists, one copy of a photograph in memory at a
// time, and no second copy of a huge backup on the device.

import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault, collectFileIds } from '../src/core/vault';
import { createBackup, packSnapshot, unpackSnapshot, restoreBackup } from '../src/core/backup';
import { KEEP_LIMIT_BYTES, keepBackup, keepCopyQuietly, lastKeepSkip, whyNotKept } from '../src/core/backupStore';
import type { Snapshot } from '../src/core/vault';
import type { FileRef } from '../src/core/types';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`scale-${++n}`));

function snapOf(files: { id: string; bytes: Uint8Array }[]): Snapshot {
  return { records: [], history: [], ledger: [], files };
}

describe('packing a snapshot', () => {
  it('writes the files end to end and reads them back', () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([9, 9]);
    const packed = packSnapshot(snapOf([{ id: 'a', bytes: a }, { id: 'b', bytes: b }]));
    const back = unpackSnapshot(packed);
    expect(back.files.map((f) => f.id)).toEqual(['a', 'b']);
    expect([...back.files[0].bytes]).toEqual([1, 2, 3]);
    expect([...back.files[1].bytes]).toEqual([9, 9]);
  });

  it('leaves the snapshot alone unless it is asked to let go', () => {
    const snap = snapOf([{ id: 'a', bytes: new Uint8Array([1, 2, 3]) }]);
    packSnapshot(snap);
    expect(snap.files[0].bytes.byteLength).toBe(3);
  });

  it('lets each picture go as soon as it is packed, when asked', () => {
    const snap = snapOf([
      { id: 'a', bytes: new Uint8Array([1, 2, 3]) },
      { id: 'b', bytes: new Uint8Array([4, 5]) },
    ]);
    const packed = packSnapshot(snap, true);
    expect(snap.files.every((f) => f.bytes.byteLength === 0)).toBe(true);
    // and the packed block still holds everything
    const back = unpackSnapshot(packed);
    expect([...back.files[0].bytes]).toEqual([1, 2, 3]);
    expect([...back.files[1].bytes]).toEqual([4, 5]);
  });

  it('gives views into the block rather than copies of it', () => {
    const packed = packSnapshot(snapOf([{ id: 'a', bytes: new Uint8Array([7, 7, 7]) }]));
    const back = unpackSnapshot(packed);
    expect(back.files[0].bytes.buffer).toBe(packed.buffer);
  });
});

describe('a backup of a notebook with files in it', () => {
  it('still opens again after the packing lets the pictures go', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const ref = await v.putFile(new Uint8Array([5, 6, 7, 8]), 'photo.jpg', 'image/jpeg');
    await v.create('preformulation', { test: 'Solubility', photos: [ref] as never });
    const { bytes, info } = await createBackup(v);
    expect(info.files).toBe(1);
    expect(info.records).toBe(1);

    const v2 = freshVault();
    await v2.setup('other kettle maple otter', IT);
    const back = await restoreBackup(v2, bytes, 'violet kettle maple otter');
    expect(back.files).toBe(1);
    const got = await v2.fileUrl({ fileId: ref.fileId, name: 'photo.jpg', mime: 'image/jpeg', size: 4 });
    expect(got).toBeTruthy();
  });
});

describe('keeping a copy on the device', () => {
  it('refuses to keep a copy of a very large backup, and says why', async () => {
    const why = await whyNotKept(KEEP_LIMIT_BYTES + 1);
    expect(why).toMatch(/too big to keep a second copy/i);
    expect(why).toMatch(/save it/i);
  });

  it('is happy with an ordinary backup', async () => {
    expect(await whyNotKept(2_000_000)).toBeNull();
  });

  it('skips the copy rather than writing it, and remembers the reason', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const big = new Uint8Array(KEEP_LIMIT_BYTES + 10);
    const kept = await keepBackup(v.db, big, { createdAt: Date.now(), records: 1, files: 0 }, 'manual', 5);
    expect(kept).toBeNull();
    expect(lastKeepSkip()).toMatch(/too big/i);
    expect(await v.db.backups.count()).toBe(0);
  });

  it('reports a skipped copy without pretending the backup failed', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const big = new Uint8Array(KEEP_LIMIT_BYTES + 10);
    expect(await keepCopyQuietly(v.db, big, { createdAt: Date.now(), records: 1, files: 0 }, 'manual', 5)).toBe(
      'skipped',
    );
  });

  it('keeps an ordinary copy as before', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const small = new Uint8Array(1000);
    expect(await keepCopyQuietly(v.db, small, { createdAt: Date.now(), records: 1, files: 0 }, 'manual', 5)).toBe(
      'kept',
    );
    expect(await v.db.backups.count()).toBe(1);
  });

  it('gives up waiting rather than holding the backup up for ever', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const slowDb = {
      backups: {
        put: () => new Promise(() => {}), // never finishes, like the stall we measured
        toArray: () => Promise.resolve([]),
        bulkDelete: () => Promise.resolve(),
      },
    } as unknown as typeof v.db;
    const t0 = Date.now();
    const out = await keepCopyQuietly(
      slowDb,
      new Uint8Array(1000),
      { createdAt: Date.now(), records: 1, files: 0 },
      'manual',
      5,
      undefined,
      50,
    );
    expect(out).toBe('slow');
    expect(Date.now() - t0).toBeLessThan(5000);
  });

  it('says a copy failed rather than throwing', async () => {
    const brokenDb = {
      backups: {
        put: () => Promise.reject(new Error('disk full')),
        toArray: () => Promise.resolve([]),
        bulkDelete: () => Promise.resolve(),
      },
    } as unknown as ThesisDB;
    expect(
      await keepCopyQuietly(brokenDb, new Uint8Array(10), { createdAt: Date.now(), records: 1, files: 0 }, 'manual', 5),
    ).toBe('failed');
  });
});

describe('the small copies that lists show', () => {
  it('counts a photograph, its small copy and its original as part of the entry', () => {
    const ref: FileRef = {
      fileId: 'f1',
      name: 'photo.jpg',
      mime: 'image/jpeg',
      size: 100,
      thumbId: 't1',
      thumbSize: 9,
      originalId: 'o1',
      originalSize: 3000,
    };
    const ids = collectFileIds({ photos: [ref] }, new Set());
    expect([...ids].sort()).toEqual(['f1', 'o1', 't1']);
  });

  it('is happy with a photograph that has no small copy (taken before they existed)', () => {
    const ref: FileRef = { fileId: 'f1', name: 'photo.jpg', mime: 'image/jpeg', size: 100 };
    expect([...collectFileIds({ photos: [ref] }, new Set())]).toEqual(['f1']);
  });

  it('keeps the small copies and the originals through a backup and a restore', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const main = await v.putFile(new Uint8Array([1, 2, 3, 4]), 'photo.jpg', 'image/jpeg');
    const thumb = await v.putFile(new Uint8Array([1, 2]), 'thumb-photo.jpg', 'image/jpeg');
    const orig = await v.putFile(new Uint8Array([1, 2, 3, 4, 5, 6]), 'original-photo.jpg', 'image/jpeg');
    const ref: FileRef = { ...main, thumbId: thumb.fileId, thumbSize: thumb.size, originalId: orig.fileId, originalSize: orig.size };
    await v.create('preformulation', { test: 'Solubility', photos: [ref] as never });
    const { bytes, info } = await createBackup(v);
    expect(info.files).toBe(3);

    const v2 = freshVault();
    await v2.setup('other kettle maple otter', IT);
    await restoreBackup(v2, bytes, 'violet kettle maple otter');
    for (const id of [main.fileId, thumb.fileId, orig.fileId]) {
      expect(await v2.fileUrl({ fileId: id, name: 'x', mime: 'image/jpeg', size: 0 })).toBeTruthy();
    }
  });

  it('does not tidy away a small copy or an original when clearing unused files', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const main = await v.putFile(new Uint8Array([1, 2, 3, 4]), 'photo.jpg', 'image/jpeg');
    const thumb = await v.putFile(new Uint8Array([1, 2]), 'thumb-photo.jpg', 'image/jpeg');
    const orig = await v.putFile(new Uint8Array([9, 9, 9]), 'original-photo.jpg', 'image/jpeg');
    const loose = await v.putFile(new Uint8Array([7]), 'nobody-points-at-me.jpg', 'image/jpeg');
    const ref: FileRef = { ...main, thumbId: thumb.fileId, thumbSize: thumb.size, originalId: orig.fileId, originalSize: orig.size };
    await v.create('preformulation', { test: 'Solubility', photos: [ref] as never });
    // The tidy-up runs when the app opens; here it is called straight.
    await (
      v as unknown as { removeUnusedFiles: (r: unknown[], h: unknown[]) => Promise<number> }
    ).removeUnusedFiles(v.allRecords(), []);
    const left = (await v.db.files.toArray()).map((f) => f.id).sort();
    expect(left).toEqual([main.fileId, orig.fileId, thumb.fileId].sort());
    expect(left).not.toContain(loose.fileId);
  });
});

describe('what the app keeps in memory while pictures are on the screen', () => {
  it('lets a picture go once nothing is showing it', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const ref = await v.putFile(new Uint8Array(1000), 'photo.jpg', 'image/jpeg');
    await v.fileUrl(ref, true);
    expect(v.pictureMemory().files).toBe(1);
    expect(v.pictureMemory().held).toBe(1);
    v.releaseFileUrl(ref.fileId);
    expect(v.pictureMemory().held).toBe(0);
  });

  it('decrypts a picture once however many times it is asked for', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const ref = await v.putFile(new Uint8Array(1000), 'photo.jpg', 'image/jpeg');
    const a = await v.fileUrl(ref);
    const b = await v.fileUrl(ref);
    expect(a).toBe(b);
    expect(v.pictureMemory().files).toBe(1);
  });

  it('forgets every picture when the app locks', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const ref = await v.putFile(new Uint8Array(1000), 'photo.jpg', 'image/jpeg');
    await v.fileUrl(ref, true);
    expect(v.pictureMemory().bytes).toBeGreaterThan(0);
    v.lock();
    expect(v.pictureMemory().bytes).toBe(0);
    expect(v.pictureMemory().files).toBe(0);
  });
});

describe('the untouched camera picture, when it is kept', () => {
  it('goes into the plain-formats folder beside the stored one', async () => {
    const { openExport } = await import('../src/export/openData');
    const { readZip } = await import('./unzip');
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const main = await v.putFile(new Uint8Array([1, 2, 3, 4]), 'gel.jpg', 'image/jpeg');
    const orig = await v.putFile(new Uint8Array([9, 9, 9, 9, 9, 9, 9, 9]), 'original-gel.jpg', 'image/jpeg');
    const thumb = await v.putFile(new Uint8Array([2, 2]), 'thumb-gel.jpg', 'image/jpeg');
    const ref: FileRef = {
      ...main,
      thumbId: thumb.fileId,
      thumbSize: thumb.size,
      originalId: orig.fileId,
      originalSize: orig.size,
    };
    await v.create('preformulation', { test: 'Solubility', photos: [ref] as never });
    const res = await openExport(v);
    const names = readZip(res.bytes).map((f) => f.path);
    expect(names.some((n) => /files\/gel.*\.jpg$/.test(n))).toBe(true);
    expect(names.some((n) => /-original\.jpg$/.test(n))).toBe(true);
    // the list copy is not worth exporting
    expect(names.some((n) => /thumb-/.test(n))).toBe(false);
  });
});
