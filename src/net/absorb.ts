// Taking a message that was written somewhere else and putting it into the
// conversation on this device.
//
// The same few lines serve both ways a message can arrive: through the relay
// servers, and through an encrypted file sent by email or AirDrop. Keeping one
// copy of the rule means a message that comes by file is filed in exactly the
// same way as one that comes over the internet, and is tested once.

import { newId } from '../core/id';
import type { FileRef, Rec } from '../core/types';
import type { Vault } from '../core/vault';
import { FILE_FIELDS, fromBase64, localDateTime, type ChatPayload } from './chat';

export interface AbsorbContext {
  /** Which section the conversation lives in. */
  col: string;
  /** This device's own name, so my own words coming back are ignored. */
  device: string;
  /** Which end of the conversation this device is, if the apps are linked. */
  side?: 'a' | 'b';
}

export type AbsorbResult = 'mine' | 'older' | 'deleted' | 'missing' | 'updated' | 'added';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** The record id this device gave a message, found by its conversation id. */
export function localIdFor(v: Vault, col: string, mid: string): string {
  const r = v.list(col).find((x) => str(x.data._mid) === mid || x.id === mid);
  return r?.id ?? '';
}

/**
 * Files one message away. Returns what happened, so the screen can say how
 * many were new and how many were already here.
 */
export async function absorb(v: Vault, payload: ChatPayload, ctx: AbsorbContext): Promise<AbsorbResult> {
  if (payload.device === ctx.device) return 'mine'; // my own words, already here
  const existing = v.list(ctx.col).find((r) => str(r.data._mid) === payload.mid);
  if (payload.deleted) {
    if (!existing) return 'missing';
    await v.quietDelete(existing.id);
    return 'deleted';
  }
  if (existing && Number(existing.data._at ?? 0) >= payload.at) return 'older';
  const byField: Record<string, FileRef[]> = {};
  for (const file of payload.files ?? []) {
    if (!FILE_FIELDS.includes(file.field)) continue;
    const ref = await v.putFile(fromBase64(file.data), String(file.name).slice(0, 200), String(file.mime));
    (byField[file.field] ??= []).push(ref);
  }
  // Same side = my own other device; otherwise the other person.
  const who = ctx.side && payload.side === ctx.side ? 'Me' : 'Supervisor';
  const when = payload.created
    ? localDateTime(payload.created)
    : { date: payload.date ?? '', time: payload.time ?? '' };
  const data: Rec['data'] = {
    who,
    text: String(payload.text ?? ''),
    date: when.date,
    time: when.time,
    topic: Array.isArray(payload.topic) ? payload.topic.map(String) : [],
    kind: payload.kind ? String(payload.kind) : 'Message',
    // Find the message this one answers, if it is already here. The id it came
    // with is kept either way, so a reply that arrives before the message it
    // answers still finds it later.
    replyTo: payload.replyTo ? localIdFor(v, ctx.col, String(payload.replyTo)) : '',
    _replyToMid: payload.replyTo ? String(payload.replyTo) : '',
    needsReply: payload.needsReply === true,
    photos: byField.photos ?? [],
    files: byField.files ?? [],
    voice: byField.voice ?? [],
    _mid: payload.mid,
    _at: payload.at,
    _in: true,
  };
  const now = Date.now();
  if (existing) {
    await v.quietPut({ ...existing, updatedAt: now, data: { ...existing.data, ...data } });
    return 'updated';
  }
  await v.quietPut({ id: newId(), col: ctx.col, createdAt: payload.created ?? now, updatedAt: now, data });
  return 'added';
}
