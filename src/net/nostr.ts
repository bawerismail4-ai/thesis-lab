// The small piece of protocol used to pass sealed messages between the two
// apps. It speaks to public relay servers: they store and forward the sealed
// blocks, and can read nothing in them.

import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';

export const DEFAULT_RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom'];

/**
 * The event kind used for chat parts. It has to be a "regular" kind (1000-9999):
 * relays replace events in the 30000+ range that share a tag, which would make
 * every part of a message overwrite the one before it.
 */
export const KIND = 4242;

/** The largest part one event may carry (some relays refuse 64 KB). */
export const MAX_PART = 28_000;

export interface RelayEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h: string) => Uint8Array.from(h.match(/.{2}/g)!.map((x) => parseInt(x, 16)));
const utf8 = (s: string) => new TextEncoder().encode(s);

export function publicKey(seed: Uint8Array): string {
  return hex(schnorr.getPublicKey(seed));
}

/** Builds and signs one event. */
export function signEvent(seed: Uint8Array, tags: string[][], content: string, at = Date.now()): RelayEvent {
  const ev = {
    pubkey: publicKey(seed),
    created_at: Math.floor(at / 1000),
    kind: KIND,
    tags,
    content,
  };
  const id = hex(sha256(utf8(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
  return { ...ev, id, sig: hex(schnorr.sign(unhex(id), seed)) };
}

export function verifyEvent(ev: RelayEvent): boolean {
  try {
    const id = hex(sha256(utf8(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
    return id === ev.id && schnorr.verify(unhex(ev.sig), unhex(ev.id), unhex(ev.pubkey));
  } catch {
    return false;
  }
}

export type PoolStatus = 'offline' | 'connecting' | 'online';

export interface Filter {
  kinds?: number[];
  authors?: string[];
  since?: number;
  limit?: number;
  [tag: `#${string}`]: unknown;
}

/**
 * Keeps a connection to several relays at once: if one is down or slow the
 * others still carry the conversation.
 */
export class RelayPool {
  private sockets = new Map<string, WebSocket>();
  private seen = new Set<string>();
  private closed = false;
  private attempts = new Map<string, number>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private pending = new Map<string, { resolve: (n: number) => void; accepted: Set<string>; timer: ReturnType<typeof setTimeout> }>();

  constructor(
    private urls: string[],
    private filter: Filter,
    private onEvent: (ev: RelayEvent) => void,
    private onStatus: (s: PoolStatus, detail: string) => void = () => undefined,
  ) {}

  get status(): PoolStatus {
    const open = [...this.sockets.values()].filter((s) => s.readyState === WebSocket.OPEN).length;
    if (open) return 'online';
    return this.sockets.size ? 'connecting' : 'offline';
  }

  start() {
    this.closed = false;
    for (const url of this.urls) this.open(url);
    this.report();
  }

  close() {
    this.closed = true;
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.sockets.forEach((s) => {
      try {
        s.close();
      } catch {
        // already gone
      }
    });
    this.sockets.clear();
    this.report();
  }

  /** Sends one event; resolves with how many relays took it. */
  publish(ev: RelayEvent, waitMs = 8000): Promise<number> {
    const text = JSON.stringify(['EVENT', ev]);
    let sent = 0;
    for (const s of this.sockets.values()) {
      if (s.readyState === WebSocket.OPEN) {
        s.send(text);
        sent += 1;
      }
    }
    if (!sent) return Promise.resolve(0);
    return new Promise((resolve) => {
      const entry = {
        resolve,
        accepted: new Set<string>(),
        timer: setTimeout(() => {
          this.pending.delete(ev.id);
          resolve(entry.accepted.size);
        }, waitMs),
      };
      this.pending.set(ev.id, entry);
    });
  }

  private open(url: string) {
    if (this.closed || this.sockets.has(url)) return;
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      this.retry(url);
      return;
    }
    this.sockets.set(url, ws);
    ws.onopen = () => {
      this.attempts.set(url, 0);
      ws.send(JSON.stringify(['REQ', 'tl', this.filter]));
      this.report();
    };
    ws.onmessage = (e) => this.handle(url, String(e.data));
    ws.onerror = () => this.report();
    ws.onclose = () => {
      this.sockets.delete(url);
      this.report();
      this.retry(url);
    };
  }

  private retry(url: string) {
    if (this.closed) return;
    const n = (this.attempts.get(url) ?? 0) + 1;
    this.attempts.set(url, n);
    const wait = Math.min(60_000, 2000 * 2 ** Math.min(n, 5));
    const t = setTimeout(() => {
      this.timers.delete(t);
      this.open(url);
    }, wait);
    this.timers.add(t);
  }

  private handle(url: string, raw: string) {
    let msg: unknown[];
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const [type] = msg as [string];
    if (type === 'EVENT') {
      const ev = msg[2] as RelayEvent;
      if (!ev?.id || this.seen.has(ev.id)) return;
      if (!verifyEvent(ev)) return;
      this.seen.add(ev.id);
      this.onEvent(ev);
      return;
    }
    if (type === 'OK') {
      const [, id, ok] = msg as [string, string, boolean, string];
      const entry = this.pending.get(id);
      if (entry && ok) {
        entry.accepted.add(url);
        if (entry.accepted.size >= Math.min(2, this.sockets.size)) {
          clearTimeout(entry.timer);
          this.pending.delete(id);
          entry.resolve(entry.accepted.size);
        }
      }
    }
  }

  private report() {
    const open = [...this.sockets.values()].filter((s) => s.readyState === WebSocket.OPEN).length;
    this.onStatus(this.status, `${open} of ${this.urls.length} relays`);
  }
}
