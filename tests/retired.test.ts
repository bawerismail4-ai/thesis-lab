/**
 * Sections the app replaced, which stay in an existing notebook for ever.
 *
 * These tests care most about one thing: that nothing holding work is ever
 * removed. A menu that needs tidying is a small problem; a lost measurement
 * is not.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { createBackup, restoreBackup } from '../src/core/backup';
import {
  RETIRED,
  holdingWork,
  leftovers,
  removable,
  removeEmpty,
  type Leftover,
} from '../src/core/retired';
import { templateLibrary } from '../src/templates/library';
import { allProcedures } from '../src/templates/procedures';
import type { Rec, SectionSchema } from '../src/core/types';
import { schemaRecId, type Op } from '../src/core/vault';

function sec(id: string, name = id): SectionSchema {
  return { id, name, icon: '', description: '', titleField: 't', dateField: 'd', order: 1, fields: [] };
}

/** A vault holding the given sections and records, recording what it writes. */
function fakeVault(sections: SectionSchema[], recs: Rec[] = []) {
  const written: { ops: Op[]; label: string }[] = [];
  const v = {
    schemas: () => sections,
    schema: (id: string) => sections.find((s) => s.id === id),
    list: (col: string) => recs.filter((r) => r.col === col),
    apply: async (ops: Op[], label: string) => {
      written.push({ ops, label });
    },
  } as unknown as Vault;
  return { v, written };
}
const rec = (col: string, id = `r-${col}`): Rec => ({ id, col, createdAt: 1, updatedAt: 1, data: {} });

describe('the list itself', () => {
  it('names only sections the app really has stopped shipping', () => {
    // An entry for a section that still exists would tell a student to move
    // their work out of a section that is perfectly current.
    const live = new Set(templateLibrary().map((s) => s.id));
    for (const r of RETIRED) expect(live.has(r.id), `${r.id} is still a template`).toBe(false);
  });

  it('points every replacement at a section that exists', () => {
    // "Now done by X" is useless if X is not there to go to.
    const live = new Set(templateLibrary().map((s) => s.id));
    for (const r of RETIRED) {
      if (r.replacedBy) expect(live.has(r.replacedBy), `${r.id} -> ${r.replacedBy}`).toBe(true);
    }
  });

  it('does not confuse a section with a procedure of the same name', () => {
    // 'gellan-gel' is a written procedure, not a section. Listing it here
    // would offer to remove something that was never a section at all.
    const procedures = new Set(allProcedures().map((p) => p.id));
    for (const r of RETIRED) expect(procedures.has(r.id), r.id).toBe(false);
  });

  it('says in words what replaced each one and why', () => {
    for (const r of RETIRED) {
      expect(r.name.length, r.id).toBeGreaterThan(0);
      expect(r.nowDoneBy.length, r.id).toBeGreaterThan(0);
      expect(r.why.length, r.id).toBeGreaterThan(40);
    }
  });

  it('lists each id once', () => {
    const ids = RETIRED.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('what a notebook is told', () => {
  it('tells a notebook made today nothing at all', () => {
    const { v } = fakeVault(templateLibrary());
    expect(leftovers(v)).toEqual([]);
  });

  it('finds the ones an older notebook kept', () => {
    const { v } = fakeVault([sec('eval-sol-gel'), sec('eval-gel-time', 'Gelation time'), sec('notebook')]);
    const found = leftovers(v);
    expect(found).toHaveLength(1);
    expect(found[0].schema.id).toBe('eval-gel-time');
    expect(found[0].nowDoneBy).toBe('Ion-triggered gelation');
  });

  it('counts what is inside each one, because that decides what may happen to it', () => {
    const { v } = fakeVault(
      [sec('eval-gel-time'), sec('eval-gel-temp')],
      [rec('eval-gel-time', 'a'), rec('eval-gel-time', 'b')],
    );
    const by = new Map(leftovers(v).map((l) => [l.schema.id, l.count]));
    expect(by.get('eval-gel-time')).toBe(2);
    expect(by.get('eval-gel-temp')).toBe(0);
  });

  it('says whether the replacement is actually in the notebook', () => {
    const withIt = fakeVault([sec('eval-gel-time'), sec('eval-sol-gel')]);
    expect(leftovers(withIt.v)[0].replacementPresent).toBe(true);
    const without = fakeVault([sec('eval-gel-time')]);
    expect(leftovers(without.v)[0].replacementPresent).toBe(false);
  });

  it('splits the empty ones from the ones holding work', () => {
    const { v } = fakeVault([sec('eval-gel-time'), sec('eval-gel-temp')], [rec('eval-gel-time')]);
    const all: Leftover[] = leftovers(v);
    expect(removable(all).map((l) => l.schema.id)).toEqual(['eval-gel-temp']);
    expect(holdingWork(all).map((l) => l.schema.id)).toEqual(['eval-gel-time']);
  });
});

describe('removing them', () => {
  it('removes the empty ones in one write, so one undo brings them back', async () => {
    const { v, written } = fakeVault([sec('eval-gel-time'), sec('eval-gel-temp')]);
    const n = await removeEmpty(v, ['eval-gel-time', 'eval-gel-temp']);
    expect(n).toBe(2);
    expect(written).toHaveLength(1);
    expect(written[0].ops).toEqual([
      { del: schemaRecId('eval-gel-time') },
      { del: schemaRecId('eval-gel-temp') },
    ]);
  });

  it('REFUSES to remove one that has anything in it, even when asked to', async () => {
    // The screen does not offer it, but the screen could be wrong, or a
    // record could have been typed in the meantime. This is the guard that
    // actually matters.
    const { v, written } = fakeVault([sec('eval-gel-time')], [rec('eval-gel-time')]);
    expect(await removeEmpty(v, ['eval-gel-time'])).toBe(0);
    expect(written).toHaveLength(0);
  });

  it('removes the empty ones and leaves the full one alone, in the same call', async () => {
    const { v, written } = fakeVault(
      [sec('eval-gel-time'), sec('eval-gel-temp')],
      [rec('eval-gel-time')],
    );
    expect(await removeEmpty(v, ['eval-gel-time', 'eval-gel-temp'])).toBe(1);
    expect(written[0].ops).toEqual([{ del: schemaRecId('eval-gel-temp') }]);
  });

  it('will not remove a section that is not on the retired list', async () => {
    // Otherwise this becomes a way to delete any section by id.
    const { v, written } = fakeVault([sec('eval-ph'), sec('notebook')]);
    expect(await removeEmpty(v, ['eval-ph', 'notebook'])).toBe(0);
    expect(written).toHaveLength(0);
  });

  it('ignores an id the notebook does not have', async () => {
    const { v, written } = fakeVault([sec('eval-gel-time')]);
    expect(await removeEmpty(v, ['eval-gel-temp'])).toBe(0);
    expect(written).toHaveLength(0);
  });

  it('says in the history what it did', async () => {
    const { v, written } = fakeVault([sec('eval-gel-time')]);
    await removeEmpty(v, ['eval-gel-time']);
    expect(written[0].label).toBe('1 replaced section removed');
  });
});

/* ------------------------------------------------------------------------ */

/**
 * The whole thing on a real notebook: an old notebook is backed up, the
 * backup is restored into a fresh one, and the replaced sections are found
 * and removed. This is the path the student is actually on - their notebook
 * predates every one of these changes - so it is worth doing for real rather
 * than against a stub.
 */
describe('end to end, on a real vault', () => {
  const IT = 1000;
  let n = 0;
  const freshVault = () => new Vault(new ThesisDB(`retired-${++n}`));

  /** A section as an older version of the app wrote it into the notebook. */
  const oldSchema = (id: string, name: string): SectionSchema => ({
    id,
    name,
    icon: '⏱️',
    group: 'Evaluation',
    description: 'From an older version of the app.',
    titleField: 'batchLabel',
    dateField: 'date',
    order: 74,
    fields: [
      { id: 'batchLabel', label: 'Batch', type: 'text' },
      { id: 'date', label: 'Date', type: 'date' },
    ],
  });

  async function oldNotebook() {
    const v = freshVault();
    await v.setup('pass1234', IT);
    await v.saveSchema(oldSchema('eval-gel-time', 'Gelation time'), 'old section');
    await v.saveSchema(oldSchema('eval-gel-temp', 'Gelation temperature'), 'old section');
    await v.saveSchema(oldSchema('eval-gellan', 'Gellan solutions'), 'old section');
    // One of them has a measurement in it. That one must survive everything.
    await v.create('eval-gel-time', { batchLabel: 'F3', date: '2026-11-02' });
    return v;
  }

  it('finds exactly the three the app replaced, and nothing else', async () => {
    const v = await oldNotebook();
    const found = leftovers(v);
    expect(found.map((l) => l.schema.id).sort()).toEqual([
      'eval-gel-temp',
      'eval-gel-time',
      'eval-gellan',
    ]);
    // The sections a current notebook has are untouched by this.
    expect(found.some((l) => l.schema.id === 'notebook')).toBe(false);
  });

  it('survives a backup and restore, which is how this notebook moves between devices', async () => {
    const old = await oldNotebook();
    const { bytes } = await createBackup(old);

    const fresh = freshVault();
    await fresh.setup('other-passcode', IT);
    await restoreBackup(fresh, bytes, 'pass1234');

    const found = leftovers(fresh);
    expect(found.map((l) => l.schema.id).sort()).toEqual([
      'eval-gel-temp',
      'eval-gel-time',
      'eval-gellan',
    ]);
    expect(found.find((l) => l.schema.id === 'eval-gel-time')!.count).toBe(1);
  });

  it('removes the two empty ones and keeps the one holding a measurement', async () => {
    const v = await oldNotebook();
    const n0 = v.schemas().length;
    const removed = await removeEmpty(
      v,
      leftovers(v).map((l) => l.schema.id), // ask for all three on purpose
    );
    expect(removed).toBe(2);
    expect(v.schemas().length).toBe(n0 - 2);
    // The one with work in it is still there, with its record.
    expect(v.schema('eval-gel-time')).toBeTruthy();
    expect(v.list('eval-gel-time')).toHaveLength(1);
    expect(v.schema('eval-gel-temp')).toBeUndefined();
    expect(v.schema('eval-gellan')).toBeUndefined();
  });

  it('can be undone in one step, because it was one write', async () => {
    const v = await oldNotebook();
    await removeEmpty(v, ['eval-gel-temp', 'eval-gellan']);
    expect(v.schema('eval-gel-temp')).toBeUndefined();
    await v.undo();
    expect(v.schema('eval-gel-temp')).toBeTruthy();
    expect(v.schema('eval-gellan')).toBeTruthy();
  });

  it('has nothing to say about a notebook set up today', async () => {
    const v = freshVault();
    await v.setup('pass1234', IT);
    expect(leftovers(v)).toEqual([]);
  });
});
