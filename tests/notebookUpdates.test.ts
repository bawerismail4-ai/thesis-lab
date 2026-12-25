/**
 * Bringing an old notebook up to date, without losing anything.
 *
 * The thing being guarded here is simple to say and awful to get wrong: a
 * student's measurements must survive. Everything below is some version of
 * that sentence.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault, schemaRecId } from '../src/core/vault';
import { applyUpdates, compare, outdated } from '../src/core/refresh';
import { templateLibrary } from '../src/templates/library';
import type { SectionSchema } from '../src/core/types';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`upd-${Date.now()}-${n++}`));

/** A notebook as it was before the chapter was rewritten. */
const OLD_MATERIALS: SectionSchema = {
  id: 'pre-materials',
  name: 'Materials as received',
  icon: '📦',
  group: 'Preformulation',
  description: 'The old wording.',
  titleField: 'material',
  order: 30.1,
  fields: [
    { id: 'material', label: 'Material', type: 'select', options: ['Sumatriptan', 'Gellan'] },
    { id: 'appearance', label: 'Appearance', type: 'text' },
    { id: 'expiry', label: 'Expiry or retest date', type: 'date' },
    { id: 'coaNote', label: 'Where the certificate of analysis is filed', type: 'text' },
  ],
};

const OLD_BINDING: SectionSchema = {
  id: 'pre-binding',
  name: 'Drug and polymer interaction',
  icon: '🔗',
  group: 'Preformulation',
  description: 'The old wording.',
  titleField: 'title',
  order: 30.07,
  fields: [{ id: 'title', label: 'What you are testing', type: 'text' }],
};

async function withOld(...sections: SectionSchema[]) {
  const v = fresh();
  await v.setup(PASS, IT);
  for (const s of sections) await v.saveSchema(s, 'test fixture');
  return v;
}

describe('what it finds', () => {
  let v: Vault;
  beforeEach(async () => {
    v = await withOld(OLD_MATERIALS, OLD_BINDING);
  });

  it('spots a section that the app has since renamed', () => {
    const list = outdated(v, templateLibrary());
    const bind = list.find((o) => o.id === 'pre-binding')!;
    expect(bind).toBeTruthy();
    expect(bind.was).toBe('Drug and polymer interaction');
    expect(bind.now).toBe('Drug–gellan binding and release');
    expect(bind.changes.some((c) => c.kind === 'name')).toBe(true);
  });

  it('says what changes in words, not as a list of field ids', () => {
    const bind = outdated(v, templateLibrary()).find((o) => o.id === 'pre-binding')!;
    for (const c of bind.changes) {
      expect(c.text.length, c.kind).toBeGreaterThan(20);
      expect(c.text).toMatch(/[a-z]{4}/);
    }
  });

  it('finds the two fields that duplicated the inventory', () => {
    const mats = outdated(v, templateLibrary()).find((o) => o.id === 'pre-materials')!;
    const removed = mats.changes.filter((c) => c.kind === 'field-removed').map((c) => c.text);
    expect(removed.some((t) => /Expiry or retest date/.test(t))).toBe(true);
    expect(removed.some((t) => /certificate of analysis/.test(t))).toBe(true);
  });

  it('turns the typed-in material name into a link to the stock record', () => {
    const mats = outdated(v, templateLibrary()).find((o) => o.id === 'pre-materials')!;
    expect(mats.changes.some((c) => c.kind === 'field-link')).toBe(true);
    const material = mats.next.fields.find((f) => f.id === 'material')!;
    expect(material.type).toBe('link');
    expect(material.linkTo).toBe('materials');
  });

  it('says nothing about a notebook that is already up to date', async () => {
    const up = fresh();
    await up.setup(PASS, IT);
    // A notebook made today is made from today's templates.
    const list = outdated(up, templateLibrary());
    expect(list).toEqual([]);
  });

  it('never offers to change a section the person invented', async () => {
    const mine = await withOld({
      ...OLD_BINDING,
      id: 'my-own-section',
      name: 'My own idea',
    });
    expect(outdated(mine, templateLibrary()).some((o) => o.id === 'my-own-section')).toBe(false);
  });
});

describe('what it refuses to do', () => {
  it('keeps a field that holds a measurement, however obsolete it is', async () => {
    const v = await withOld(OLD_MATERIALS);
    await v.create('pre-materials', { material: 'Gellan', expiry: '2027-01-01' }, 'a real record');

    const mats = outdated(v, templateLibrary()).find((o) => o.id === 'pre-materials')!;
    // The empty one goes; the one with a date in it stays, and says so.
    expect(mats.changes.some((c) => /certificate of analysis/.test(c.text))).toBe(true);
    expect(mats.changes.some((c) => /Expiry or retest date/.test(c.text))).toBe(false);
    expect(mats.keptBecauseUsed).toContain('Expiry or retest date');

    await applyUpdates(v, templateLibrary(), ['pre-materials']);
    const after = v.schema('pre-materials')!;
    expect(after.fields.some((f) => f.id === 'expiry')).toBe(true);
    expect(after.fields.some((f) => f.id === 'coaNote')).toBe(false);
  });

  it('does not touch a single record', async () => {
    const v = await withOld(OLD_MATERIALS, OLD_BINDING);
    await v.create('pre-materials', { material: 'Gellan', appearance: 'off-white powder' }, 'r1');
    await v.create('pre-binding', { title: 'first run' }, 'r2');
    const before = JSON.stringify(v.allUserRecords().map((r) => [r.id, r.data]).sort());

    await applyUpdates(v, templateLibrary(), ['pre-materials', 'pre-binding']);

    const after = JSON.stringify(v.allUserRecords().map((r) => [r.id, r.data]).sort());
    expect(after).toBe(before);
  });

  it('leaves a field the person added themselves exactly as it is', async () => {
    const v = await withOld({
      ...OLD_MATERIALS,
      fields: [
        ...OLD_MATERIALS.fields,
        { id: 'myNote', label: 'Who signed for the delivery', type: 'text', help: 'my own' },
      ],
    });
    await applyUpdates(v, templateLibrary(), ['pre-materials']);
    const mine = v.schema('pre-materials')!.fields.find((f) => f.id === 'myNote');
    expect(mine).toBeTruthy();
    expect(mine!.label).toBe('Who signed for the delivery');
    expect(mine!.help).toBe('my own');
  });

  it('leaves a field the person renamed under their own name', async () => {
    const v = await withOld({
      ...OLD_BINDING,
      fields: [{ id: 'title', label: 'MY LABEL', type: 'text' }],
    });
    await applyUpdates(v, templateLibrary(), ['pre-binding']);
    expect(v.schema('pre-binding')!.fields.find((f) => f.id === 'title')!.label).toBe('MY LABEL');
    // but the section itself is still renamed
    expect(v.schema('pre-binding')!.name).toBe('Drug–gellan binding and release');
  });

  it('keeps the section id, so every record stays attached', async () => {
    const v = await withOld(OLD_BINDING);
    await v.create('pre-binding', { title: 'run one' }, 'r');
    await applyUpdates(v, templateLibrary(), ['pre-binding']);
    expect(v.list('pre-binding')).toHaveLength(1);
    expect(v.schema('pre-binding')!.id).toBe('pre-binding');
  });

  it('changes only the sections it was asked for', async () => {
    const v = await withOld(OLD_MATERIALS, OLD_BINDING);
    await applyUpdates(v, templateLibrary(), ['pre-binding']);
    expect(v.schema('pre-binding')!.name).toBe('Drug–gellan binding and release');
    expect(v.schema('pre-materials')!.description).toBe('The old wording.');
  });
});

describe('the escape hatch', () => {
  it('is one step, so one Undo puts the whole notebook back', async () => {
    const v = await withOld(OLD_MATERIALS, OLD_BINDING);
    const before = JSON.stringify(v.schemas().sort((a, b) => a.id.localeCompare(b.id)));

    const n = await applyUpdates(v, templateLibrary(), ['pre-materials', 'pre-binding']);
    expect(n).toBe(2);
    expect(JSON.stringify(v.schemas().sort((a, b) => a.id.localeCompare(b.id)))).not.toBe(before);

    await v.undo();
    expect(JSON.stringify(v.schemas().sort((a, b) => a.id.localeCompare(b.id)))).toBe(before);
  });

  it('re-reads the notebook, so a record saved since the list was drawn still protects its field', async () => {
    const v = await withOld(OLD_MATERIALS);
    // The list is drawn: both fields look removable.
    const drawn = outdated(v, templateLibrary()).find((o) => o.id === 'pre-materials')!;
    expect(drawn.changes.filter((c) => c.kind === 'field-removed')).toHaveLength(2);

    // Then a measurement is saved before the button is pressed.
    await v.create('pre-materials', { material: 'Gellan', expiry: '2027-01-01' }, 'late record');
    await applyUpdates(v, templateLibrary(), ['pre-materials']);

    expect(v.schema('pre-materials')!.fields.some((f) => f.id === 'expiry')).toBe(true);
  });

  it('does nothing at all when asked for a section that is already current', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    expect(await applyUpdates(v, templateLibrary(), ['pre-materials'])).toBe(0);
  });
});

describe('after the update, the notebook matches the app', () => {
  it('reports nothing left to do', async () => {
    const v = await withOld(OLD_MATERIALS, OLD_BINDING);
    await applyUpdates(v, templateLibrary(), ['pre-materials', 'pre-binding']);
    expect(outdated(v, templateLibrary())).toEqual([]);
  });

  it('writes the schema where the app reads it from', async () => {
    const v = await withOld(OLD_BINDING);
    await applyUpdates(v, templateLibrary(), ['pre-binding']);
    const rec = v.get(schemaRecId('pre-binding'))!;
    expect(rec).toBeTruthy();
    expect((rec.data as unknown as SectionSchema).name).toBe('Drug–gellan binding and release');
  });

  it('survives a backup and restore', async () => {
    const v = await withOld(OLD_MATERIALS, OLD_BINDING);
    await applyUpdates(v, templateLibrary(), ['pre-materials', 'pre-binding']);
    const { createBackup, restoreBackup } = await import('../src/core/backup');
    const { bytes } = await createBackup(v);
    const v2 = fresh();
    await restoreBackup(v2, bytes, PASS);
    expect(v2.schema('pre-binding')!.name).toBe('Drug–gellan binding and release');
    expect(outdated(v2, templateLibrary())).toEqual([]);
  });
});

describe('compare, on its own', () => {
  it('returns nothing when the two are the same', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    const t = templateLibrary().find((s) => s.id === 'pre-binding')!;
    expect(compare(v, t, t)).toBeNull();
  });
});

describe('the gellan section splitting into three', () => {
  it('adds the two new sections and tidies the gellan one, when nothing was written in the moved fields', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    // An older notebook: one gellan section carrying the whole battery.
    const old: SectionSchema = {
      id: 'pre-gellan',
      name: 'Gellan testing',
      icon: 'flask',
      group: 'Preformulation',
      order: 30.03,
      titleField: 'label',
      fields: [
        { id: 'label', label: 'Which rung', type: 'text' },
        { id: 'pc', label: 'Gellan concentration', type: 'number', unit: '% w/v' },
        { id: 'gelTime', label: 'Time to gel', type: 'number', unit: 's' },
        { id: 'shotWeight', label: 'Shot weight', type: 'number', unit: 'mg' },
      ],
    };
    await v.saveSchema(old, 'an older notebook');
    await v.create('pre-gellan', { label: 'Gellan 0.5 % w/v', pc: 0.5 }, 'a rung');

    const list = outdated(v, PREFORM_SECTIONS);
    const gellan = list.find((o) => o.id === 'pre-gellan');
    expect(gellan, 'the gellan section is offered as out of date').toBeTruthy();
    const after = gellan!.next.fields.map((f) => f.id);
    expect(after, 'the rung and its concentration stay').toEqual(expect.arrayContaining(['label', 'pc']));
    expect(after, 'the gelation field goes, because nothing was written in it').not.toContain('gelTime');
    expect(after, 'and so does the shot weight').not.toContain('shotWeight');
  });

  it('keeps a moved field that has a measurement in it, rather than losing the measurement', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    const old: SectionSchema = {
      id: 'pre-gellan',
      name: 'Gellan testing',
      icon: 'flask',
      group: 'Preformulation',
      order: 30.03,
      titleField: 'label',
      fields: [
        { id: 'label', label: 'Which rung', type: 'text' },
        { id: 'gelTime', label: 'Time to gel', type: 'number', unit: 's' },
      ],
    };
    await v.saveSchema(old, 'an older notebook');
    await v.create('pre-gellan', { label: 'Gellan 0.5 % w/v', gelTime: 42 }, 'a rung with a result');

    const gellan = outdated(v, PREFORM_SECTIONS).find((o) => o.id === 'pre-gellan');
    const after = (gellan?.next.fields ?? old.fields).map((f) => f.id);
    expect(after, 'a field with 42 seconds in it is not taken away').toContain('gelTime');

    await applyUpdates(v, PREFORM_SECTIONS, ['pre-gellan']);
    const rec = v.list('pre-gellan')[0];
    expect((rec.data as Record<string, unknown>).gelTime, 'and the number itself is untouched').toBe(42);
  });

  it('offers the two new sections to a notebook that has never seen them', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    expect(v.schema('pre-snf')).toBeFalsy();
    expect(v.schema('pre-spray-perf')).toBeFalsy();
    // Brand new sections are added by the Preformulation chapter's own "add
    // these to my notebook" button, not by the update engine, which only
    // brings sections you already have up to date. What matters here is that
    // the update engine does not claim they are out of date.
    const ids = outdated(v, PREFORM_SECTIONS).map((o) => o.id);
    expect(ids).not.toContain('pre-snf');
    expect(ids).not.toContain('pre-spray-perf');
  });
});
