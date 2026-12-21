// Choosing which messages go into a message file, and taking in one that
// arrives. The locking itself is in messageFile.ts; this is the part that
// knows about the conversation on this device.

import type { Rec } from '../core/types';
import type { Vault } from '../core/vault';
import { absorb, type AbsorbResult } from './absorb';
import { payloadFor, type ChatPayload, type SizeLimits } from './chat';
import { MAX_FILE_ATTACHMENT, MAX_FILE_MESSAGE } from './messageFile';

/** Written on a message once it has been put into a file, so it is not sent twice. */
export const FILED_KEY = '_filed';

export const FILE_LIMITS: SizeLimits = { perFile: MAX_FILE_ATTACHMENT, perMessage: MAX_FILE_MESSAGE };

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const byAge = (a: Rec, b: Rec) => a.createdAt - b.createdAt;

/** Everything this device wrote itself \u2013 never the other person's words. */
export function myMessages(recs: Rec[]): Rec[] {
  return recs.filter((r) => str(r.data.who) === 'Me' && !r.data._in).sort(byAge);
}

/** The ones that have not gone out yet, by the internet or in a file. */
export function notHandedOver(recs: Rec[]): Rec[] {
  return myMessages(recs).filter((r) => !r.data._sent && !r.data[FILED_KEY]);
}

export interface PackPlan {
  payloads: ChatPayload[];
  /** Files left out because they are too big, by name. */
  tooBig: string[];
  /** Roughly how large the file will be, in bytes. */
  size: number;
}

/** Turns chosen messages into the shape that goes inside a file. */
export async function buildPayloads(
  v: Vault,
  recs: Rec[],
  device: string,
  side?: 'a' | 'b',
): Promise<PackPlan> {
  const payloads: ChatPayload[] = [];
  const tooBig: string[] = [];
  let size = 0;
  for (const rec of recs) {
    const { payload, problem } = await payloadFor(v, rec, device, side, FILE_LIMITS);
    tooBig.push(...problem.tooBig);
    size += JSON.stringify(payload).length;
    payloads.push(payload);
  }
  return { payloads, tooBig, size };
}

/** Notes that these messages have been put into a file. */
export async function markHandedOver(v: Vault, recs: Rec[], at = Date.now()): Promise<void> {
  for (const rec of recs) {
    const now = v.get(rec.id);
    if (!now) continue;
    await v.quietPut({ ...now, data: { ...now.data, [FILED_KEY]: at } });
  }
}

export interface ImportSummary {
  added: number;
  updated: number;
  deleted: number;
  /** Already here, nothing to do. */
  already: number;
  /** Written by this very device, so skipped. */
  mine: number;
}

export function summaryText(s: ImportSummary): string {
  const bits: string[] = [];
  if (s.added) bits.push(`${s.added} new message${s.added > 1 ? 's' : ''}`);
  if (s.updated) bits.push(`${s.updated} corrected`);
  if (s.deleted) bits.push(`${s.deleted} taken back`);
  if (s.already) bits.push(`${s.already} already here`);
  if (s.mine) bits.push(`${s.mine} written on this device`);
  if (!bits.length) return 'Nothing to add: the file was empty.';
  return `${bits.join(', ')}.`;
}

/** Files every message of an opened file into the conversation. */
export async function absorbPayloads(
  v: Vault,
  payloads: ChatPayload[],
  ctx: { col: string; device: string; side?: 'a' | 'b' },
): Promise<ImportSummary> {
  const out: ImportSummary = { added: 0, updated: 0, deleted: 0, already: 0, mine: 0 };
  const count: Record<AbsorbResult, keyof ImportSummary | null> = {
    added: 'added',
    updated: 'updated',
    deleted: 'deleted',
    older: 'already',
    missing: 'already',
    mine: 'mine',
  };
  // Oldest first, so a reply lands after the message it answers and can find it.
  const inOrder = [...payloads].sort((a, b) => (a.created ?? a.at) - (b.created ?? b.at));
  for (const payload of inOrder) {
    const what = await absorb(v, payload, ctx);
    const key = count[what];
    if (key) out[key] += 1;
  }
  return out;
}
