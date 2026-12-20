import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault, type Snapshot } from '../src/core/vault';
import { createBackup } from '../src/core/backup';
import {
  applyMerge,
  choose,
  chooseAllConflicts,
  describeValue,
  fieldChanges,
  mergeSummary,
  planMerge,
  planMergeFromFile,
  recordTitle,
} from '../src/core/merge';
import { COL_SCHEMA, type FieldDef, type Rec, type SectionSchema } from '../src/core/types';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`merge-${++n}`));

const rec = (id: string, data: Rec['data'], updatedAt = 1000, col = 'batches'): Rec => ({
  id,
  col,
  createdAt: 500,
  updatedAt,
  data,
});

const FIELDS: FieldDef[] = [
  { id: 'title', label: 'Batch code', type: 'text' },
  { id: 'ph', label: 'pH', type: 'number' },
  { id: 'note', label: 'Notes', type: 'longtext' },
];

const schemaRec = (): Rec => ({
  id: '_schema:batches',
  col: COL_SCHEMA,
  createdAt: 1,
  updatedAt: 1,
  data: {
    id: 'batches',
    name: 'Batches',
    icon: '🧪',
    fields: FIELDS,
    titleField: 'title',
    order: 1,
  } as unknown as SectionSchema as unknown as Rec['data'],
});

const snap = (records: Rec[], files: Snapshot['files'] = []): Snapshot => ({ records, history: [], files });

describe('planMerge sorts records into four piles', () => {
  const device = [schemaRec(), rec('a', { title: 'F1', ph: 6.2 }), rec('b', { title: 'F2', ph: 6.0 })];
  const backup = snap([
    schemaRec(),
    rec('a', { title: 'F1', ph: 6.2 }), // identical
    rec('c', { title: 'F3', ph: 5.8 }), // only in the backup
    rec('b', { title: 'F2', ph: 6.4 }, 2000), // changed, backup is newer
  ]);

  it('counts added, kept, same and conflict', () => {
    const p = planMerge(device, backup);
    expect(p.counts.added).toBe(1);
    expect(p.counts.kept).toBe(0); // nothing in this fixture is on the device only
    expect(p.counts.same).toBe(2); // the shared entry and the section setup
    expect(p.counts.conflict).toBe(1);
  });

  it('calls a record that is only in the backup "added"', () => {
    const p = planMerge(device, backup);
    const c = p.items.find((i) => i.id === 'c')!;
    expect(c.kind).toBe('added');
    expect(c.choice).toBe('backup');
    expect(c.title).toBe('F3');
    expect(c.section).toBe('🧪 Batches');
  });

  it('leaves a record that is only on this device alone', () => {
    const only = planMerge([...device, rec('z', { title: 'Local only' })], backup);
    const z = only.items.find((i) => i.id === 'z')!;
    expect(z.kind).toBe('kept');
    expect(z.choice).toBe('device');
  });

  it('marks an identical record as "same" and does nothing with it', () => {
    const p = planMerge(device, backup);
    expect(p.items.find((i) => i.id === 'a')!.kind).toBe('same');
  });

  it('pre-selects the side that was saved later for a conflict', () => {
    const p = planMerge(device, backup);
    const b = p.items.find((i) => i.id === 'b')!;
    expect(b.kind).toBe('conflict');
    expect(b.newer).toBe('backup');
    expect(b.choice).toBe('backup');
  });

  it('keeps this device when this device was saved later', () => {
    const newerHere = [schemaRec(), rec('b', { title: 'F2', ph: 7.1 }, 9000)];
    const p = planMerge(newerHere, backup);
    const b = p.items.find((i) => i.id === 'b')!;
    expect(b.newer).toBe('device');
    expect(b.choice).toBe('device');
  });

  it('keeps this device when both were saved at the same moment', () => {
    const tie = [schemaRec(), rec('b', { title: 'F2', ph: 7.1 }, 2000)];
    const p = planMerge(tie, backup);
    expect(p.items.find((i) => i.id === 'b')!.newer).toBe('tie');
    expect(p.items.find((i) => i.id === 'b')!.choice).toBe('device');
  });

  it('puts conflicts at the top of the list', () => {
    const p = planMerge(device, backup);
    expect(p.items[0].kind).toBe('conflict');
  });

  it('counts photos and files the backup has and this device does not', () => {
    const withFile = snap(
      [rec('d', { photos: [{ fileId: 'f1', name: 'gel.jpg', mime: 'image/jpeg', size: 10 }] })],
      [{ id: 'f1', bytes: new Uint8Array([1, 2, 3]) }],
    );
    expect(planMerge([], withFile).newFiles).toBe(1);
    expect(planMerge([], withFile, ['f1']).newFiles).toBe(0);
  });
});

describe('the plain-language diff', () => {
  it('names the fields that read differently, with their labels', () => {
    const d = rec('a', { title: 'F1', ph: 6.2, note: 'clear' });
    const b = rec('a', { title: 'F1', ph: 6.6, note: 'slightly hazy' }, 2000);
    const ch = fieldChanges(d, b, FIELDS);
    expect(ch.map((c) => c.label)).toEqual(['pH', 'Notes']);
    expect(ch[0].device).toBe('6.2');
    expect(ch[0].backup).toBe('6.6');
  });

  it('counts every changed field even when only a few are listed', () => {
    const many: Rec['data'] = {};
    const other: Rec['data'] = {};
    for (let i = 0; i < 20; i++) {
      many['f' + i] = i;
      other['f' + i] = i + 1;
    }
    const p = planMerge([rec('a', many)], snap([rec('a', other, 2000)]));
    const item = p.items[0];
    expect(item.changedFields).toBe(20);
    expect(item.changes.length).toBeLessThanOrEqual(8);
  });

  it('describes values a person can read', () => {
    expect(describeValue(undefined)).toBe('empty');
    expect(describeValue('')).toBe('empty');
    expect(describeValue(true)).toBe('ticked');
    expect(describeValue(false)).toBe('not ticked');
    expect(describeValue(6.2)).toBe('6.2');
    expect(describeValue(['a', 'b'])).toBe('a, b');
    expect(describeValue({ rows: [1, 2, 3] })).toBe('a table with 3 rows');
    expect(describeValue({ steps: [1] })).toBe('1 step');
    expect(describeValue('x'.repeat(200))).toMatch(/…$/);
  });

  it('names a record the way the user named it', () => {
    expect(recordTitle(rec('a', { title: 'F7 gellan' }), FIELDS, 'title')).toBe('F7 gellan');
    expect(recordTitle(rec('a', {}), FIELDS, 'title')).toBe('Untitled entry');
    expect(recordTitle(schemaRec(), [], undefined)).toMatch(/Batches/);
  });
});

describe('choosing what happens', () => {
  const device = [rec('b', { title: 'F2', ph: 6.0 })];
  const backup = snap([rec('b', { title: 'F2', ph: 6.4 }, 2000)]);

  it('lets a single conflict be switched back to this device', () => {
    const p = planMerge(device, backup);
    expect(p.items[0].choice).toBe('backup');
    const q = choose(p, 'b', 'device');
    expect(q.items[0].choice).toBe('device');
    expect(p.items[0].choice).toBe('backup'); // the old plan is untouched
  });

  it('can set every conflict at once', () => {
    const p = chooseAllConflicts(planMerge(device, backup), 'device');
    expect(p.items.every((i) => i.choice === 'device')).toBe(true);
  });

  it('never changes what happens to records that are not conflicts', () => {
    const p = chooseAllConflicts(planMerge([], snap([rec('c', { title: 'F3' })])), 'device');
    expect(p.items[0].kind).toBe('added');
    expect(p.items[0].choice).toBe('backup');
  });

  it('says in one sentence what will happen, and promises no deletion', () => {
    const s = mergeSummary(planMerge(device, backup));
    expect(s).toMatch(/0 entries will be added/);
    expect(s).toMatch(/1 of 1 differences will be taken from the backup/);
    expect(s).toMatch(/nothing on this device will be deleted/);
  });
});

describe('applying a merge to a real vault', () => {
  it('adds the backup’s entries, keeps this device’s, and deletes nothing', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const onlyHere = await v.create('batches', { title: 'Made on the laptop' });
    const shared = await v.create('batches', { title: 'F2', ph: 6.0 });

    // A backup taken from a second device: it has one more entry, and a
    // different pH for the shared one, saved later.
    const other = freshVault();
    await other.setup('pass1234', IT);
    const fromBackup = snap([
      { ...shared, data: { title: 'F2', ph: 6.4 }, updatedAt: shared.updatedAt + 5000 },
      rec('phone-1', { title: 'Made on the phone' }, 9000),
    ]);

    const before = v.allUserRecords().length;
    const plan = planMerge(v.allRecords(), fromBackup, await v.fileIds());
    const result = await applyMerge(v, fromBackup, plan);

    expect(result.added).toBe(1);
    expect(result.replaced).toBe(1);
    expect(v.allUserRecords().length).toBe(before + 1);
    expect(v.get(onlyHere.id)?.data.title).toBe('Made on the laptop');
    expect(v.get('phone-1')?.data.title).toBe('Made on the phone');
    expect(v.get(shared.id)?.data.ph).toBe(6.4);
  });

  it('keeps this device’s version when the conflict is resolved that way', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const shared = await v.create('batches', { title: 'F2', ph: 6.0 });
    const fromBackup = snap([{ ...shared, data: { title: 'F2', ph: 6.4 }, updatedAt: shared.updatedAt + 5000 }]);
    const plan = chooseAllConflicts(planMerge(v.allRecords(), fromBackup), 'device');
    const result = await applyMerge(v, fromBackup, plan);
    expect(result.replaced).toBe(0);
    expect(v.get(shared.id)?.data.ph).toBe(6.0);
  });

  it('brings the photos of the entries it takes, and can be undone', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const fromBackup = snap(
      [rec('withphoto', { title: 'Gel photo', photos: [{ fileId: 'ff1', name: 'g.jpg', mime: 'image/jpeg', size: 3 }] }, 9000)],
      [{ id: 'ff1', bytes: new Uint8Array([9, 8, 7]) }],
    );
    const plan = planMerge(v.allRecords(), fromBackup, await v.fileIds());
    const result = await applyMerge(v, fromBackup, plan);
    expect(result.files).toBe(1);
    expect(new Uint8Array((await v.getFileBytes('ff1'))!)).toEqual(new Uint8Array([9, 8, 7]));
    await v.undo();
    expect(v.get('withphoto')).toBeUndefined();
  });

  it('keeps this device’s passcode, not the backup’s', async () => {
    const v = freshVault();
    await v.setup('here-pass', IT);
    await v.create('batches', { title: 'On this device' });

    const other = freshVault();
    await other.setup('other-pass', IT);
    await other.create('batches', { title: 'On the other device' });
    const { bytes } = await createBackup(other);

    const { snapshot, plan } = await planMergeFromFile(v, bytes, 'other-pass');
    await applyMerge(v, snapshot, plan);
    expect(v.allUserRecords().some((r) => r.data.title === 'On the other device')).toBe(true);

    // Lock and come back with the passcode this device always had.
    v.lock();
    expect(await v.unlock('other-pass')).toBe(false);
    expect(await v.unlock('here-pass')).toBe(true);
    expect(v.allUserRecords().some((r) => r.data.title === 'On the other device')).toBe(true);
  });

  it('refuses the wrong passcode for the backup file', async () => {
    const v = freshVault();
    await v.setup('here-pass', IT);
    const other = freshVault();
    await other.setup('other-pass', IT);
    const { bytes } = await createBackup(other);
    await expect(planMergeFromFile(v, bytes, 'nope')).rejects.toThrow(/Wrong passcode/);
  });

  it('writes nothing while the merge is only being planned', async () => {
    const v = freshVault();
    await v.setup('here-pass', IT);
    await v.create('batches', { title: 'Only entry' });
    const other = freshVault();
    await other.setup('other-pass', IT);
    await other.create('batches', { title: 'Theirs' });
    const { bytes } = await createBackup(other);
    const before = JSON.stringify(v.allUserRecords());
    await planMergeFromFile(v, bytes, 'other-pass');
    expect(JSON.stringify(v.allUserRecords())).toBe(before);
  });
});
