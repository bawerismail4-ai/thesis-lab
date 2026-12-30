/**
 * Does a number come back exactly as it was typed?
 *
 * A thesis lives or dies on this. A reading of 0.1050 that comes back as 0.105
 * has lost a significant figure; one that comes back as 0.10500000000000001
 * has gained a false one; 1e-7 stored as 0 is a result thrown away. This puts
 * awkward values through the whole round trip - encrypt, store, lock, unlock,
 * decrypt - and insists on getting the same thing back.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { createBackup, restoreBackup } from '../src/core/backup';
import type { SeriesValue } from '../src/calc/series';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`fidelity-${++n}`));

const AWKWARD = {
  trailingZero: 0.105,
  manyDecimals: 0.1234567890123,
  verySmall: 1e-7,
  veryLarge: 123456789.987654,
  negative: -273.15,
  zero: 0,
  pointOne: 0.1,
  thirdish: 1 / 3,
  almostHalf: 0.49999999999999994,
  epsilon: Number.EPSILON,
  maxSafe: Number.MAX_SAFE_INTEGER,
};

describe('numbers survive the round trip exactly', () => {
  it('through encrypt, store, lock and unlock', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const made = await v.create('notebook', { title: 'Awkward numbers', ...AWKWARD });
    v.lock();
    expect(await v.unlock('violet kettle maple otter')).toBe(true);
    const back = v.allRecords().find((r) => r.id === made.id)!;
    for (const [k, want] of Object.entries(AWKWARD)) {
      expect(back.data[k], k).toBe(want); // exactly, not approximately
    }
  });

  it('through a backup and a restore onto an empty device', async () => {
    const a = freshVault();
    await a.setup('violet kettle maple otter', IT);
    await a.create('notebook', { title: 'Awkward numbers', ...AWKWARD });
    // The backup is sealed with the notebook's own key, so no passcode here.
    const bytes = (await createBackup(a)).bytes;

    const b = freshVault();
    await b.setup('something else entirely', IT);
    await restoreBackup(b, bytes, 'violet kettle maple otter');
    const back = b.allUserRecords().find((r) => r.data.title === 'Awkward numbers')!;
    expect(back).toBeDefined();
    for (const [k, want] of Object.entries(AWKWARD)) {
      expect(back.data[k], k).toBe(want);
    }
  });

  it('keeps text exactly, including the characters a thesis actually uses', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const texts = {
      micro: '12.5 µg/mL',
      degree: 'Stored at 4 °C ± 2 °C',
      plusminus: '0.45 ± 0.03 Pa·s',
      greek: 'λz = 0.304 h⁻¹, τ = 2.1 Pa',
      percent: '0.5 % w/v',
      dash: 'Gellan 0.1–1.0 % w/v',
      quotes: 'the “clear gel” rung',
      arabic: 'سوماتريبتان',
      kurdish: 'ژیلان',
      emojiish: 'grade 3 \u2713',
      newlines: 'line one\nline two\n\nline four',
      tabs: 'a\tb\tc',
    };
    const made = await v.create('notebook', { title: 'Characters', ...texts });
    v.lock();
    await v.unlock('violet kettle maple otter');
    const back = v.allRecords().find((r) => r.id === made.id)!;
    for (const [k, want] of Object.entries(texts)) expect(back.data[k], k).toBe(want);
  });

  it('keeps a long series of readings in order, with its nulls', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    // A gelation time course: a missing reading is missing, not a zero.
    const series: SeriesValue = [
      { t: 0, v: [0, 0, 0] },
      { t: 5, v: [1, 2, null] },
      { t: 15, v: [2.5, 2.5, 3] },
      { t: 60, v: [4, null, 4] },
    ];
    const made = await v.create('notebook', { title: 'Series', profile: series });
    v.lock();
    await v.unlock('violet kettle maple otter');
    const back = v.allRecords().find((r) => r.id === made.id)!;
    expect(back.data.profile).toEqual(series);
    const rows = back.data.profile as SeriesValue;
    expect(rows[1]!.v[2]).toBeNull(); // not 0
    expect(rows.map((r) => r.t)).toEqual([0, 5, 15, 60]); // order kept
  });

  it('does not confuse an empty string, a zero and a missing value', async () => {
    const v = freshVault();
    await v.setup('violet kettle maple otter', IT);
    const made = await v.create('notebook', { title: 'Empties', a: '', b: 0, c: null, d: false });
    v.lock();
    await v.unlock('violet kettle maple otter');
    const back = v.allRecords().find((r) => r.id === made.id)!;
    expect(back.data.a).toBe('');
    expect(back.data.b).toBe(0);
    expect(back.data.c).toBeNull();
    expect(back.data.d).toBe(false);
  });
});
