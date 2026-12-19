// Unsaved work, kept safe while the app is open.
//
// If the app locks itself while you are in the middle of writing, or you tap
// away by accident, what you typed is held here and put back when you return.
// It is kept in memory only: nothing unencrypted is ever written to the device,
// and closing the app clears it.

import type { Rec } from '../core/types';

const drafts = new Map<string, Rec['data']>();

export function draftKey(sectionId: string, recordId?: string): string {
  return recordId ? `r:${recordId}` : `new:${sectionId}`;
}

export function keepDraft(key: string, data: Rec['data']) {
  drafts.set(key, data);
}

export function peekDraft(key: string): Rec['data'] | undefined {
  return drafts.get(key);
}

export function dropDraft(key: string) {
  drafts.delete(key);
}

export function dropAllDrafts() {
  drafts.clear();
}

/** True when the two versions of a record differ in any field. */
export function differs(a: Rec['data'], b: Rec['data']): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = a[k];
    const y = b[k];
    if (x === y) continue;
    const empty = (v: unknown) => v == null || v === '' || (Array.isArray(v) && v.length === 0);
    if (empty(x) && empty(y)) continue;
    if (JSON.stringify(x) !== JSON.stringify(y)) return true;
  }
  return false;
}
