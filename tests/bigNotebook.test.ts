import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { searchText } from '../src/core/records';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`big-${++n}`));

describe('a notebook with a great many entries', () => {
  it('hands back the same list until something is written', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.create('notebook', { title: 'One' });
    const a = v.list('notebook');
    const b = v.list('notebook');
    expect(b).toBe(a); // the very same array, so the screen need not think again
    await v.create('notebook', { title: 'Two' });
    const c = v.list('notebook');
    expect(c).not.toBe(a);
    expect(c.map((r) => r.data.title).sort()).toEqual(['One', 'Two']);
  });

  it('keeps each section apart, and notices a deletion', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const note = await v.create('notebook', { title: 'Note' });
    await v.create('batches', { name: 'F1' });
    expect(v.list('notebook')).toHaveLength(1);
    expect(v.list('batches')).toHaveLength(1);
    await v.remove(note.id, 'gone');
    expect(v.list('notebook')).toHaveLength(0);
    expect(v.list('batches')).toHaveLength(1);
  });

  it('finds every one of three thousand entries, and quickly', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const schema = v.schema('notebook')!;
    // Written straight in, because three thousand separate saves would spend
    // the whole test encrypting.
    const body = schema.fields.find((f) => f.type === 'longtext' && f.id !== schema.titleField)!.id;
    const now = Date.now();
    const many = Array.from({ length: 3000 }, (_, i) => ({
      put: {
        id: `r${i}`,
        col: 'notebook',
        createdAt: now,
        updatedAt: now,
        data: { [schema.titleField]: `Run ${i} gellan`, [body]: i % 2 ? 'viscosity rose' : 'clear solution' },
      },
    }));
    await v.apply(many, 'Seeded');
    expect(v.list('notebook')).toHaveLength(3000);

    const hunt = (word: string) =>
      v.list('notebook').filter((r) => searchText(r, schema, v).includes(word)).length;
    expect(hunt('gellan')).toBe(3000);
    expect(hunt('viscosity')).toBe(1500);

    // The second look must do no work at all, because the text of each entry
    // is worked out once and then remembered.
    //
    // This used to be a stopwatch: the second pass had to finish within a
    // millisecond of the first. At this size both passes take about one
    // millisecond, so what it really measured was how busy the machine was,
    // and on a loaded shared runner the cached pass came out SLOWER than the
    // uncached one and the whole build failed. Nothing was wrong with the
    // cache.
    //
    // Count instead of timing. A link field is the one part of an entry's
    // searchable text that has to go back to the notebook to be read, so
    // counting those reads says exactly how many entries were worked out
    // afresh: three thousand the first time, none the second.
    const linked = await v.create('notebook', { [schema.titleField]: 'Standard gellan stock' });
    const link = schema.fields.find((f) => f.type === 'link');
    if (link) {
      const withLink = v
        .list('notebook')
        .filter((r) => r.id.startsWith('r'))
        .map((r) => ({ put: { ...r, data: { ...r.data, [link.id]: linked.id } } }));
      await v.apply(withLink, 'Linked');
    }

    let reads = 0;
    const realGet = v.get.bind(v);
    v.get = ((id: string) => {
      reads += 1;
      return realGet(id);
    }) as typeof v.get;
    try {
      hunt('clear');
      const first = reads;
      reads = 0;
      hunt('clear');
      const again = reads;
      if (link) expect(first).toBeGreaterThan(0);
      expect(again).toBe(0);
    } finally {
      v.get = realGet;
    }
  });

  it('works out an entry\u2019s searchable text again once it changes', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    const schema = v.schema('notebook')!;
    const rec = await v.create('notebook', { [schema.titleField]: 'Mannitol run' });
    expect(searchText(v.get(rec.id)!, schema, v)).toContain('mannitol');
    await v.update(v.get(rec.id)!, { [schema.titleField]: 'Trehalose run' }, 'Renamed');
    expect(searchText(v.get(rec.id)!, schema, v)).toContain('trehalose');
    expect(searchText(v.get(rec.id)!, schema, v)).not.toContain('mannitol');
  });
});
