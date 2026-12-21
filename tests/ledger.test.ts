import { describe, it, expect } from 'vitest';
import {
  GENESIS,
  activity,
  checkRecord,
  digestRecord,
  hashEntry,
  lastEntryFor,
  ledgerRows,
  linkEntry,
  problemText,
  verifyChain,
  type LedgerEntry,
} from '../src/core/ledger';
import type { Rec } from '../src/core/types';

const T0 = 1_700_000_000_000;
const rec = (id: string, data: Rec['data'], col = 'notebook'): Rec => ({
  id,
  col,
  createdAt: T0,
  updatedAt: T0,
  data,
});

async function chain(
  items: { label: string; recordId: string; col?: string; op?: LedgerEntry['op']; after?: Rec | null }[],
): Promise<LedgerEntry[]> {
  const out: LedgerEntry[] = [];
  let previous: LedgerEntry | undefined;
  for (const [i, it] of items.entries()) {
    const e = await linkEntry(previous, {
      at: T0 + i * 1000,
      label: it.label,
      recordId: it.recordId,
      col: it.col ?? 'notebook',
      op: it.op ?? 'put',
      digest: it.after ? await digestRecord(it.after) : null,
    });
    out.push(e);
    previous = e;
  }
  return out;
}

const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);

describe('building the chain', () => {
  it('starts from a known point, so the first entry cannot be swapped out', async () => {
    const [first] = await chain([{ label: 'Created', recordId: 'r1', after: rec('r1', { title: 'F3' }) }]);
    expect(first.seq).toBe(1);
    expect(first.prev).toBe(GENESIS);
    expect(first.hash).toHaveLength(64);
  });

  it('points each entry at the one before it', async () => {
    const c = await chain([
      { label: 'Created', recordId: 'r1' },
      { label: 'Edited', recordId: 'r1' },
      { label: 'Deleted', recordId: 'r1', op: 'delete' },
    ]);
    expect(c[1].prev).toBe(c[0].hash);
    expect(c[2].prev).toBe(c[1].hash);
    expect(c.map((e) => e.seq)).toEqual([1, 2, 3]);
  });

  it('gives two different changes two different hashes', async () => {
    const a = await chain([{ label: 'Created', recordId: 'r1' }]);
    const b = await chain([{ label: 'Created', recordId: 'r2' }]);
    expect(a[0].hash).not.toBe(b[0].hash);
  });

  it('fingerprints the record it wrote', async () => {
    const d1 = await digestRecord(rec('r1', { ph: 6.4 }));
    const d2 = await digestRecord(rec('r1', { ph: 6.5 }));
    expect(d1).not.toBe(d2);
    expect(d1).toBe(await digestRecord(rec('r1', { ph: 6.4 })));
  });

  it('records nothing for a deletion but the fact of it', async () => {
    const [e] = await chain([{ label: 'Deleted', recordId: 'r1', op: 'delete' }]);
    expect(e.digest).toBeNull();
    expect(e.op).toBe('delete');
  });
});

describe('checking the chain', () => {
  const sample = () =>
    chain([
      { label: 'Created “F3”', recordId: 'r1', after: rec('r1', { title: 'F3' }) },
      { label: 'pH written down', recordId: 'r1', after: rec('r1', { title: 'F3', ph: 6.4 }) },
      { label: 'Created “F4”', recordId: 'r2', after: rec('r2', { title: 'F4' }) },
    ]);

  it('says so when nothing has been touched', async () => {
    const r = await verifyChain(await sample());
    expect(r.ok).toBe(true);
    expect(r.entries).toBe(3);
    expect(r.problem).toEqual({ kind: 'ok' });
    expect(problemText(r.problem, date)).toMatch(/Nothing has been altered or removed/);
  });

  it('copes with an empty chain', async () => {
    const r = await verifyChain([]);
    expect(r.ok).toBe(true);
    expect(r.entries).toBe(0);
    expect(problemText(r.problem, date)).toMatch(/Nothing has been written down yet/);
  });

  it('catches an entry that was edited afterwards', async () => {
    const c = await sample();
    c[1] = { ...c[1], label: 'pH written down (and changed later)' };
    const r = await verifyChain(c);
    expect(r.ok).toBe(false);
    expect(r.problem?.kind).toBe('changed');
    expect(problemText(r.problem, date)).toMatch(/is not what it was when it was written/);
  });

  it('catches a value quietly rewritten in an entry', async () => {
    const c = await sample();
    c[1] = { ...c[1], digest: await digestRecord(rec('r1', { title: 'F3', ph: 7.9 })) };
    const r = await verifyChain(c);
    expect(r.ok).toBe(false);
    expect(r.problem?.kind).toBe('changed');
  });

  it('catches an entry that was removed from the middle', async () => {
    const c = await sample();
    const without = [c[0], c[2]];
    const r = await verifyChain(without);
    expect(r.ok).toBe(false);
    // The numbering jumps, which is the first thing noticed.
    expect(r.problem?.kind).toBe('missing');
    expect(problemText(r.problem, date)).toMatch(/Change 2 is missing/);
  });

  it('catches an entry put in another one’s place, numbering and all', async () => {
    const c = await sample();
    const forged = await linkEntry(c[0], {
      at: T0 + 1000,
      label: 'pH written down',
      recordId: 'r1',
      col: 'notebook',
      op: 'put',
      digest: await digestRecord(rec('r1', { title: 'F3', ph: 7.9 })),
    });
    // The forged entry is self-consistent, but what follows no longer links to it.
    const r = await verifyChain([c[0], forged, c[2]]);
    expect(r.ok).toBe(false);
    expect(r.problem?.kind).toBe('unlinked');
    expect(problemText(r.problem, date)).toMatch(/does not follow on from the change before it/);
  });

  it('catches the last entry being dropped only when something followed it', async () => {
    const c = await sample();
    // Dropping the newest entry leaves a chain that is still whole; that is
    // the honest limit of a chain kept on one device, and the app says so.
    expect((await verifyChain(c.slice(0, 2))).ok).toBe(true);
  });

  it('names the first break, not the last', async () => {
    const c = await chain([
      { label: 'one', recordId: 'r1' },
      { label: 'two', recordId: 'r1' },
      { label: 'three', recordId: 'r1' },
      { label: 'four', recordId: 'r1' },
    ]);
    c[1] = { ...c[1], label: 'TWO' };
    c[3] = { ...c[3], label: 'FOUR' };
    const r = await verifyChain(c);
    expect(r.problem).toMatchObject({ kind: 'changed', seq: 2 });
  });

  it('says when the chain starts and ends', async () => {
    const r = await verifyChain(await sample());
    expect(r.from).toBe(T0);
    expect(r.to).toBe(T0 + 2000);
  });
});

describe('what the ledger says about one record', () => {
  it('agrees when the record is as it was left', async () => {
    const r1 = rec('r1', { title: 'F3', ph: 6.4 });
    const c = await chain([{ label: 'Saved', recordId: 'r1', after: r1 }]);
    expect(await checkRecord(c, r1, 'r1')).toBe('matches');
  });

  it('notices a record changed behind the app’s back', async () => {
    const r1 = rec('r1', { title: 'F3', ph: 6.4 });
    const c = await chain([{ label: 'Saved', recordId: 'r1', after: r1 }]);
    expect(await checkRecord(c, rec('r1', { title: 'F3', ph: 7.9 }), 'r1')).toBe('altered');
  });

  it('notices a deleted record that is still there', async () => {
    const c = await chain([
      { label: 'Saved', recordId: 'r1', after: rec('r1', { title: 'F3' }) },
      { label: 'Deleted', recordId: 'r1', op: 'delete' },
    ]);
    expect(await checkRecord(c, rec('r1', { title: 'F3' }), 'r1')).toBe('deleted-but-present');
    expect(await checkRecord(c, null, 'r1')).toBe('gone');
  });

  it('says plainly when a record is older than the ledger', async () => {
    expect(await checkRecord([], rec('r1', {}), 'r1')).toBe('unlogged');
  });

  it('finds the last thing said about a record', async () => {
    const c = await chain([
      { label: 'one', recordId: 'r1' },
      { label: 'two', recordId: 'r2' },
      { label: 'three', recordId: 'r1' },
    ]);
    expect(lastEntryFor(c, 'r1')?.label).toBe('three');
    expect(lastEntryFor(c, 'nope')).toBeUndefined();
  });
});

describe('reading the ledger', () => {
  it('counts what each section has seen, busiest-recent first', async () => {
    const c = await chain([
      { label: 'a', recordId: 'r1', col: 'notebook' },
      { label: 'b', recordId: 'r2', col: 'batches' },
      { label: 'c', recordId: 'r3', col: 'batches' },
    ]);
    expect(activity(c)).toEqual([
      { col: 'batches', changes: 2, last: T0 + 2000 },
      { col: 'notebook', changes: 1, last: T0 },
    ]);
  });

  it('makes short rows for the printed table', async () => {
    const c = await chain([{ label: 'Created “F3”', recordId: 'r1', after: rec('r1', { title: 'F3' }) }]);
    const rows = ledgerRows(c, date);
    expect(rows).toHaveLength(1);
    expect(rows[0][0]).toBe('1');
    expect(rows[0][2]).toBe('Created “F3”');
    expect(rows[0][5]).toHaveLength(12);
  });

  it('prints only the most recent entries when there are many', async () => {
    const many = await chain(Array.from({ length: 50 }, (_, i) => ({ label: `change ${i}`, recordId: 'r1' })));
    expect(ledgerRows(many, date, 10)).toHaveLength(10);
    expect(ledgerRows(many, date, 10)[0][2]).toBe('change 40');
  });

  it('hashes the same entry to the same value every time', async () => {
    const body = { seq: 1, at: T0, label: 'x', recordId: 'r1', col: 'c', op: 'put' as const, digest: null, prev: GENESIS };
    expect(await hashEntry(body)).toBe(await hashEntry({ ...body }));
  });
});
