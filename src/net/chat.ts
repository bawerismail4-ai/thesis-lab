// Live conversation with your supervisor.
//
// How it works, in plain words: every message is locked on this device with the
// key that comes out of the pairing link, cut into small parts, and handed to
// public relay servers. Your supervisor's app collects the parts and unlocks
// them with the same key. The servers only ever hold sealed bytes: they cannot
// read the text, see the pictures, or tell who the two people are.
//
// Only this one conversation travels. Every other section — batches, results,
// notebook — never leaves the device.

import type { Vault } from '../core/vault';
import type { FileRef, Rec } from '../core/types';
import { newId } from '../core/id';
import type { ChatKeys, ChatLink } from './link';
import { deriveKeys } from './link';
import { DEFAULT_RELAYS, KIND, MAX_PART, RelayPool, publicKey, signEvent, type PoolStatus, type RelayEvent } from './nostr';

/** The biggest single attachment that can be sent (bytes, before locking). */
export const MAX_ATTACHMENT = 900_000;
/** The biggest message in total. */
export const MAX_MESSAGE = 1_400_000;
/** Most parts one message may be cut into. */
export const MAX_PARTS = 72;
/** Most half-arrived messages kept in memory at once. */
export const MAX_OPEN_MESSAGES = 200;
/** How many handled messages are remembered (so deleted ones do not come back). */
export const MAX_REMEMBERED = 5000;
/** Pause between parts, so relays do not see it as flooding. */
export const PART_GAP_MS = 700;

export interface ChatAttachment {
  field: string; // which field it belongs to (pictures, files, voice notes)
  name: string;
  mime: string;
  data: string; // base64
}

export interface ChatPayload {
  v: 1;
  mid: string;
  device: string;
  /** Which end of the conversation wrote it ('a' made the link, 'b' joined). */
  side?: 'a' | 'b';
  /** Last change, for telling a correction from an older copy. */
  at: number;
  /** When it was first written, shown in each reader's own time zone. */
  created?: number;
  date?: string;
  time?: string;
  text: string;
  topic?: string[];
  /** Message, Question, Decision or Action. */
  kind?: string;
  /** The mid of the message this one answers, so a reply survives the trip. */
  replyTo?: string;
  needsReply?: boolean;
  deleted?: boolean;
  files: ChatAttachment[];
}

// ---------- base64 that copes with big files ----------

export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const bin = atob(text);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------- locking and cutting into parts ----------

/** Locks one message and cuts it into parts small enough for a relay. */
export async function seal(payload: ChatPayload, keys: ChatKeys): Promise<string[]> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(payload));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, keys.contentKey, plain));
  const body = new Uint8Array(iv.length + sealed.length);
  body.set(iv);
  body.set(sealed, iv.length);
  const text = toBase64(body);
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += MAX_PART) parts.push(text.slice(i, i + MAX_PART));
  return parts;
}

/** Puts the parts back together and unlocks them. */
export async function open(parts: string[], keys: ChatKeys): Promise<ChatPayload | null> {
  try {
    const body = fromBase64(parts.join(''));
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: body.subarray(0, 12) },
      keys.contentKey,
      body.subarray(12),
    );
    const payload = JSON.parse(new TextDecoder().decode(plain)) as ChatPayload;
    return payload && payload.v === 1 && typeof payload.mid === 'string' ? payload : null;
  } catch {
    return null; // not ours, or damaged
  }
}

export function partEvents(keys: ChatKeys, mid: string, parts: string[], at = Date.now()): RelayEvent[] {
  return parts.map((part, i) =>
    signEvent(
      keys.seed,
      [
        ['d', keys.room],
        ['m', mid],
        ['k', String(i)],
        ['n', String(parts.length)],
      ],
      part,
      at + i, // keeps the order stable
    ),
  );
}

const tagOf = (ev: RelayEvent, name: string) => ev.tags.find((t) => t[0] === name)?.[1] ?? '';

/** Collects the parts of messages until each one is complete. */
export class PartBox {
  private boxes = new Map<string, { total: number; parts: Map<number, string>; at: number }>();

  /** Returns the parts in order once a message is whole, otherwise null. */
  add(ev: RelayEvent): { mid: string; parts: string[]; at: number } | null {
    const mid = tagOf(ev, 'm');
    const total = Number(tagOf(ev, 'n'));
    const index = Number(tagOf(ev, 'k'));
    if (!mid || !Number.isInteger(total) || total < 1 || total > MAX_PARTS) return null;
    if (!Number.isInteger(index) || index < 0 || index >= total) return null;
    let box = this.boxes.get(mid);
    if (!box) {
      if (this.boxes.size >= MAX_OPEN_MESSAGES) return null; // something is flooding: ignore
      box = { total, parts: new Map(), at: ev.created_at * 1000 };
      this.boxes.set(mid, box);
    }
    box.parts.set(index, ev.content);
    if (box.parts.size < box.total) return null;
    this.boxes.delete(mid);
    return { mid, parts: [...box.parts.entries()].sort((a, b) => a[0] - b[0]).map(([, p]) => p), at: box.at };
  }

  /** Forgets half-arrived messages older than an hour. */
  tidy(now = Date.now()) {
    for (const [mid, box] of this.boxes) if (now - box.at > 3_600_000) this.boxes.delete(mid);
  }

  get waiting(): number {
    return this.boxes.size;
  }
}

// ---------- turning records into messages and back ----------

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const refs = (v: unknown): FileRef[] => (Array.isArray(v) ? (v as FileRef[]).filter((r) => r && typeof r === 'object' && 'fileId' in r) : []);

/** Which record fields carry files, so they travel too. */
export const FILE_FIELDS = ['photos', 'files', 'voice'];

export interface SendProblem {
  tooBig: string[]; // names of files that are too large
}

/** The id a message is known by on both devices. */
function midOf(rec: Rec | undefined): string | undefined {
  if (!rec) return undefined;
  return str(rec.data._mid) || rec.id;
}

export async function payloadFor(
  v: Vault,
  rec: Rec,
  device: string,
  side?: 'a' | 'b',
): Promise<{ payload: ChatPayload; problem: SendProblem }> {
  const tooBig: string[] = [];
  const files: ChatAttachment[] = [];
  let total = 0;
  for (const field of FILE_FIELDS) {
    for (const ref of refs(rec.data[field])) {
      const bytes = await v.getFileBytes(ref.fileId);
      if (!bytes) continue;
      if (bytes.byteLength > MAX_ATTACHMENT || total + bytes.byteLength > MAX_MESSAGE) {
        tooBig.push(ref.name);
        continue;
      }
      total += bytes.byteLength;
      files.push({ field, name: ref.name, mime: ref.mime, data: toBase64(new Uint8Array(bytes)) });
    }
  }
  const payload: ChatPayload = {
    v: 1,
    mid: str(rec.data._mid) || rec.id,
    device,
    side,
    at: rec.updatedAt,
    created: rec.createdAt,
    date: str(rec.data.date),
    time: str(rec.data.time),
    text: str(rec.data.text),
    topic: Array.isArray(rec.data.topic) ? (rec.data.topic as string[]) : [],
    kind: str(rec.data.kind) || undefined,
    // A reply points at the other message by its conversation id, not by the
    // record id, which is different on each device.
    replyTo: midOf(v.get(str(rec.data.replyTo))),
    needsReply: rec.data.needsReply === true,
    files,
  };
  return { payload, problem: { tooBig } };
}

/** How many relay parts a message will need (so the app can warn first). */
export async function partCount(payload: ChatPayload, keys: ChatKeys): Promise<number> {
  return (await seal(payload, keys)).length;
}

/**
 * My messages that still have to go out: only what I wrote after the link was
 * made (older notes were private), never messages that came in, never the
 * supervisor's words I wrote down myself.
 */
export function waitingToSend(recs: Rec[], link: Pick<ChatLink, 'createdAt'>): Rec[] {
  return recs
    .filter((r) => str(r.data.who) === 'Me' && !r.data._sent && !r.data._in && r.createdAt >= link.createdAt)
    .sort((a, b) => a.createdAt - b.createdAt);
}

const pad = (n: number) => String(n).padStart(2, '0');
/** A moment as this device's own date and clock time. */
export function localDateTime(ms: number): { date: string; time: string } {
  const d = new Date(ms);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

// ---------- the engine ----------

export interface ChatStatus {
  state: PoolStatus;
  detail: string;
  sending: number;
  waiting: number;
}

export interface ChatSyncOptions {
  relays?: string[];
  onStatus?: (s: ChatStatus) => void;
  onMessage?: () => void;
  onNote?: (text: string) => void;
}

const LAST_SEEN = 'chatLastSeen';
/** Encrypted: message id -> last version handled. */
const REMEMBERED = 'chatSeen';

export class ChatSync {
  private pool: RelayPool | null = null;
  private box = new PartBox();
  private keys: ChatKeys | null = null;
  private sending = 0;
  private state: PoolStatus = 'offline';
  private detail = '';
  private stopped = true;
  private queue: Promise<void> = Promise.resolve();

  /** Waits for everything received so far to be filed away (used by tests). */
  async settled(): Promise<void> {
    await this.queue;
  }

  constructor(
    private v: Vault,
    private link: ChatLink,
    private col: string,
    /** Which device this is, so my own messages coming back are ignored. */
    private device: string,
    private opts: ChatSyncOptions = {},
  ) {}

  private report() {
    this.opts.onStatus?.({ state: this.state, detail: this.detail, sending: this.sending, waiting: this.box.waiting });
  }

  /** Works out the keys without opening any connection. */
  async prepare(): Promise<ChatKeys> {
    this.keys ??= await deriveKeys(this.link.code);
    return this.keys;
  }

  async start() {
    this.stopped = false;
    const keys = await this.prepare();
    const since = ((await this.v.getMeta<number>(LAST_SEEN)) ?? Date.now() - 7 * 86_400_000) / 1000;
    this.pool = new RelayPool(
      this.opts.relays ?? DEFAULT_RELAYS,
      { kinds: [KIND], authors: [publicKey(keys.seed)], '#d': [keys.room], since: Math.floor(since) - 86_400 },
      (ev) => this.receive(ev),
      (state, detail) => {
        const wasOffline = this.state !== 'online';
        this.state = state;
        this.detail = detail;
        this.report();
        if (state === 'online' && wasOffline) void this.sendPending();
      },
    );
    this.pool.start();
    this.report();
  }

  stop() {
    this.stopped = true;
    this.pool?.close();
    this.pool = null;
    this.state = 'offline';
    this.report();
  }

  get online(): boolean {
    return this.state === 'online';
  }

  /** Locks one record and hands it to the relays. */
  async send(rec: Rec): Promise<{ relays: number; problem: SendProblem }> {
    if (!this.keys || !this.pool) return { relays: 0, problem: { tooBig: [] } };
    const { payload, problem } = await payloadFor(this.v, rec, this.device, this.link.side);
    const parts = await seal(payload, this.keys);
    if (parts.length > MAX_PARTS) {
      const tooBig = [...problem.tooBig, 'the whole message'];
      this.opts.onNote?.('This message is too large to send. Remove a picture or file and try again.');
      return { relays: 0, problem: { tooBig } };
    }
    this.sending += 1;
    this.report();
    let best = 0;
    try {
      const events = partEvents(this.keys, payload.mid, parts);
      for (const [i, ev] of events.entries()) {
        const n = await this.pool.publish(ev);
        best = i === 0 ? n : Math.min(best, n);
        if (!best) break; // no relay took this part: try again later
        if (i < events.length - 1) await new Promise((r) => setTimeout(r, PART_GAP_MS));
      }
    } finally {
      this.sending -= 1;
      this.report();
    }
    if (best > 0) {
      // Re-read: the message may have been edited while it was going out.
      const now = this.v.get(rec.id);
      if (now && now.updatedAt <= payload.at) {
        await this.v.quietPut({ ...now, data: { ...now.data, _mid: payload.mid, _sent: Date.now() } });
      } else if (now) {
        await this.v.quietPut({ ...now, data: { ...now.data, _mid: payload.mid } }); // edited: send again later
      }
      await this.remember(payload.mid, payload.at);
    }
    if (problem.tooBig.length) {
      this.opts.onNote?.(`Too large to send (kept on this device only): ${problem.tooBig.join(', ')}`);
    }
    return { relays: best, problem };
  }

  /** The record id this device gave a message, found by its conversation id. */
  private localIdFor(mid: string): string {
    const r = this.v.list(this.col).find((x) => str(x.data._mid) === mid || x.id === mid);
    return r?.id ?? '';
  }

  private async remember(mid: string, at: number) {
    const seen = { ...(this.v.getSecret<Record<string, number>>(REMEMBERED) ?? {}) };
    if ((seen[mid] ?? 0) >= at) return;
    seen[mid] = at;
    const ids = Object.keys(seen);
    if (ids.length > MAX_REMEMBERED) {
      ids
        .sort((a, b) => seen[a] - seen[b])
        .slice(0, ids.length - MAX_REMEMBERED)
        .forEach((id) => delete seen[id]);
    }
    await this.v.setSecret(REMEMBERED, seen);
  }

  private handled(mid: string): number {
    return this.v.getSecret<Record<string, number>>(REMEMBERED)?.[mid] ?? 0;
  }

  /** Tells the other device that a message was taken back. */
  async withdraw(rec: Rec): Promise<void> {
    if (!this.keys || !this.pool) return;
    const mid = str(rec.data._mid);
    if (!mid || !rec.data._sent) return; // never left this device
    const payload: ChatPayload = {
      v: 1,
      mid,
      device: this.device,
      side: this.link.side,
      at: Date.now(),
      text: '',
      deleted: true,
      files: [],
    };
    const parts = await seal(payload, this.keys);
    for (const ev of partEvents(this.keys, mid, parts)) await this.pool.publish(ev);
    await this.remember(mid, payload.at);
  }

  /** Sends anything written while the app was offline. */
  async sendPending() {
    if (this.stopped || !this.online) return;
    const mine = waitingToSend(this.v.list(this.col), this.link).slice(0, 20);
    for (const rec of mine) {
      if (this.stopped) return;
      await this.send(rec);
    }
  }

  /** Takes in one part from a relay. Public so tests can feed it directly. */
  receive(ev: RelayEvent) {
    if (!this.keys || ev.pubkey !== publicKey(this.keys.seed)) return; // not from either of us
    const whole = this.box.add(ev);
    this.box.tidy();
    this.report();
    if (!whole) return;
    // One at a time, so two messages never fight over the same record.
    this.queue = this.queue.then(() => this.merge(whole.parts, whole.at)).catch(() => undefined);
  }

  private async merge(parts: string[], at: number) {
    if (!this.keys) return;
    const payload = await open(parts, this.keys);
    if (!payload) return;
    await this.v.setMeta(LAST_SEEN, Math.max(at, (await this.v.getMeta<number>(LAST_SEEN)) ?? 0));
    if (payload.device === this.device) return; // my own words, already here
    if (this.handled(payload.mid) >= payload.at) return; // seen it (or deleted it here) already
    const existing = this.v.list(this.col).find((r) => str(r.data._mid) === payload.mid);
    if (payload.deleted) {
      if (existing) {
        await this.v.quietDelete(existing.id);
        this.opts.onMessage?.();
      }
      await this.remember(payload.mid, payload.at);
      return;
    }
    if (existing && Number(existing.data._at ?? 0) >= payload.at) {
      await this.remember(payload.mid, payload.at);
      return;
    }
    const byField: Record<string, FileRef[]> = {};
    for (const file of payload.files) {
      if (!FILE_FIELDS.includes(file.field)) continue;
      const ref = await this.v.putFile(fromBase64(file.data), String(file.name).slice(0, 200), String(file.mime));
      (byField[file.field] ??= []).push(ref);
    }
    // Same side = my own other device; otherwise the other person.
    const who = this.link.side && payload.side === this.link.side ? 'Me' : 'Supervisor';
    const when = payload.created ? localDateTime(payload.created) : { date: payload.date ?? '', time: payload.time ?? '' };
    const data: Rec['data'] = {
      who,
      text: String(payload.text ?? ''),
      date: when.date,
      time: when.time,
      topic: Array.isArray(payload.topic) ? payload.topic.map(String) : [],
      kind: payload.kind ? String(payload.kind) : 'Message',
      // Find the message this one answers, if it is already here. The id it
      // came with is kept either way, so a reply that arrives before the
      // message it answers still finds it later.
      replyTo: payload.replyTo ? this.localIdFor(String(payload.replyTo)) : '',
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
      await this.v.quietPut({ ...existing, updatedAt: now, data: { ...existing.data, ...data } });
    } else {
      await this.v.quietPut({ id: newId(), col: this.col, createdAt: payload.created ?? now, updatedAt: now, data });
    }
    await this.remember(payload.mid, payload.at);
    this.opts.onMessage?.();
  }
}

/** A new name for this device, so my own messages coming back are ignored. */
export function newDeviceId(): string {
  return newId();
}
