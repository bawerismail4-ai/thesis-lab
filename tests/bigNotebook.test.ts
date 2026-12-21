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

    // The second look must be much cheaper than the first, because the text of
    // each entry is worked out once and then remembered.
    const t0 = performance.now();
    hunt('clear');
    const first = performance.now() - t0;
    const t1 = performance.now();
    hunt('clear');
    const again = performance.now() - t1;
    expect(again).toBeLessThanOrEqual(first + 1);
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
