// A tamper-evident log of every change.
//
// The app already keeps a history so changes can be undone. That history is
// editable by whatever can reach the database, and undoing throws entries
// away — which is what undo is for, but it means the history cannot answer
// the question "has anything been changed behind my back?".
//
// So, beside it, the app keeps a second record: an append-only ledger in which
// every entry carries the hash of the entry before it. Changing or removing
// any entry breaks every link after it, and the break can be found and named.
// Nothing here can stop someone with the passcode from altering the data; it
// makes the alteration show.
//
// This is not a regulated audit trail and the app does not pretend it is. It
// is the ordinary good practice of being able to say, with evidence, that the
// notebook has not been quietly rewritten.

import type { Rec } from './types';

/** What the chain starts from, so the first entry has something to point at. */
export const GENESIS = '0'.repeat(64);

export type LedgerOp = 'put' | 'delete' | 'undo' | 'restore' | 'erase';

export interface LedgerEntry {
  /** 1, 2, 3 … in the order the changes happened. */
  seq: number;
  at: number;
  /** The same plain-language label the change history shows. */
  label: string;
  recordId: string;
  /** The section the record belongs to, so a reader knows what was touched. */
  col: string;
  op: LedgerOp;
  /** A fingerprint of the record as it stood after this change; null for a deletion. */
  digest: string | null;
  /** The hash of the entry before this one. */
  prev: string;
  /** This entry's own hash, over everything above. */
  hash: string;
}

/** The fields that are hashed, in a fixed order, so the hash is reproducible. */
function canonical(e: Omit<LedgerEntry, 'hash'>): string {
  return JSON.stringify([e.seq, e.at, e.label, e.recordId, e.col, e.op, e.digest, e.prev]);
}

const enc = new TextEncoder();

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

/** A fingerprint of one record, as it stood at that moment. */
export async function digestRecord(rec: Rec): Promise<string> {
  return sha256(JSON.stringify([rec.id, rec.col, rec.createdAt, rec.updatedAt, rec.data]));
}

export async function hashEntry(e: Omit<LedgerEntry, 'hash'>): Promise<string> {
  return sha256(canonical(e));
}

/** Builds the next entry, chained to the one before it. */
export async function linkEntry(
  previous: LedgerEntry | undefined,
  fields: { at: number; label: string; recordId: string; col: string; op: LedgerOp; digest: string | null },
): Promise<LedgerEntry> {
  const body = {
    seq: previous ? previous.seq + 1 : 1,
    prev: previous ? previous.hash : GENESIS,
    ...fields,
  };
  return { ...body, hash: await hashEntry(body) };
}

export type ChainProblem =
  | { kind: 'ok' }
  | { kind: 'changed'; seq: number; at: number; label: string }
  | { kind: 'missing'; seq: number; expected: number }
  | { kind: 'unlinked'; seq: number; at: number; label: string };

export interface ChainResult {
  ok: boolean;
  entries: number;
  /** The first thing found wrong, in plain words, or null when the chain holds. */
  problem: ChainProblem | null;
  /** When the first and last entries were written. */
  from: number | null;
  to: number | null;
}

/**
 * Walks the chain from the start and reports the first break.
 *
 * Three things can be wrong: an entry whose own hash no longer matches its
 * contents (it was edited), an entry whose `prev` does not match the entry
 * before it (one was removed or swapped in), and a gap in the numbering.
 */
export async function verifyChain(entries: LedgerEntry[]): Promise<ChainResult> {
  const result: ChainResult = {
    ok: true,
    entries: entries.length,
    problem: entries.length ? { kind: 'ok' } : null,
    from: entries.length ? entries[0].at : null,
    to: entries.length ? entries[entries.length - 1].at : null,
  };
  let previous: LedgerEntry | undefined;
  for (const e of entries) {
    const expectedSeq = previous ? previous.seq + 1 : 1;
    if (e.seq !== expectedSeq) {
      return { ...result, ok: false, problem: { kind: 'missing', seq: e.seq, expected: expectedSeq } };
    }
    const mine = await hashEntry({
      seq: e.seq,
      at: e.at,
      label: e.label,
      recordId: e.recordId,
      col: e.col,
      op: e.op,
      digest: e.digest,
      prev: e.prev,
    });
    if (mine !== e.hash) {
      return { ...result, ok: false, problem: { kind: 'changed', seq: e.seq, at: e.at, label: e.label } };
    }
    const shouldPointAt = previous ? previous.hash : GENESIS;
    if (e.prev !== shouldPointAt) {
      return { ...result, ok: false, problem: { kind: 'unlinked', seq: e.seq, at: e.at, label: e.label } };
    }
    previous = e;
  }
  return result;
}

/** The break, said in words a reader can act on. */
export function problemText(p: ChainProblem | null, dateOf: (ms: number) => string): string {
  if (!p) return 'Nothing has been written down yet.';
  switch (p.kind) {
    case 'ok':
      return 'Every change links to the one before it. Nothing has been altered or removed.';
    case 'changed':
      return `Change ${p.seq} (“${p.label}”, ${dateOf(p.at)}) is not what it was when it was written. Something altered it afterwards.`;
    case 'unlinked':
      return `Change ${p.seq} (“${p.label}”, ${dateOf(p.at)}) does not follow on from the change before it. An entry was removed or put in its place.`;
    case 'missing':
      return `Change ${p.expected} is missing: the log jumps straight to ${p.seq}.`;
  }
}

/** The last thing the ledger says about one record. */
export function lastEntryFor(entries: LedgerEntry[], recordId: string): LedgerEntry | undefined {
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i].recordId === recordId) return entries[i];
  return undefined;
}

/**
 * Does what is stored now match what the ledger last saw?
 *
 * 'matches' — the record is as the log last recorded it.
 * 'altered' — it is not, and no change was logged: it was edited around the app.
 * 'deleted-but-present' — the log says it was deleted, yet it is still there.
 * 'unlogged' — the ledger has never heard of it (it predates the ledger).
 */
export async function checkRecord(
  entries: LedgerEntry[],
  rec: Rec | null,
  recordId: string,
): Promise<'matches' | 'altered' | 'deleted-but-present' | 'gone' | 'unlogged'> {
  const last = lastEntryFor(entries, recordId);
  if (!last) return rec ? 'unlogged' : 'gone';
  if (last.digest === null) return rec ? 'deleted-but-present' : 'gone';
  if (!rec) return 'gone';
  return (await digestRecord(rec)) === last.digest ? 'matches' : 'altered';
}

/** How many changes each section has seen, newest activity first. */
export function activity(entries: LedgerEntry[]): { col: string; changes: number; last: number }[] {
  const by = new Map<string, { col: string; changes: number; last: number }>();
  for (const e of entries) {
    const row = by.get(e.col) ?? { col: e.col, changes: 0, last: 0 };
    row.changes += 1;
    row.last = Math.max(row.last, e.at);
    by.set(e.col, row);
  }
  return [...by.values()].sort((a, b) => b.last - a.last);
}

/** Rows for the printed table: the chain, in short. */
export function ledgerRows(entries: LedgerEntry[], dateOf: (ms: number) => string, limit = 200): string[][] {
  return entries.slice(-limit).map((e) => [
    String(e.seq),
    dateOf(e.at),
    e.label,
    e.op,
    (e.digest ?? '-').slice(0, 12),
    e.hash.slice(0, 12),
  ]);
}
