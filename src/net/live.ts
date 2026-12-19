// Keeps the live link to your supervisor running while the app is open, so
// messages arrive on any page, not only on the conversation page.

import { useSyncExternalStore } from 'react';
import type { Rec } from '../core/types';
import type { Vault } from '../core/vault';
import { chatSectionId } from '../core/detect';
import { toast } from '../ui/store';
import { ChatSync, newDeviceId, type ChatStatus } from './chat';
import { newCode, tidyCode, type ChatLink } from './link';

const LINK_KEY = 'chatLink';
/** Kept outside the backup, so a restored copy is still its own device. */
const DEVICE_KEY = 'chatDevice';

export interface LiveSnapshot {
  link: ChatLink | null;
  status: ChatStatus;
  /** True while the app is set up to sync at all. */
  on: boolean;
}

const offline: ChatStatus = { state: 'offline', detail: '', sending: 0, waiting: 0 };

class Live {
  private sync: ChatSync | null = null;
  private vault: Vault | null = null;
  private col = 'supervisor';
  private device = '';
  private listeners = new Set<() => void>();
  private snap: LiveSnapshot = { link: null, status: offline, on: false };
  private running = '';

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  snapshot = (): LiveSnapshot => this.snap;

  private set(next: Partial<LiveSnapshot>) {
    this.snap = { ...this.snap, ...next };
    this.listeners.forEach((fn) => fn());
  }

  /**
   * Called after unlocking, and whenever the conversation page opens: picks the
   * saved link up again. Doing it twice is harmless.
   */
  async load(v: Vault, col: string) {
    this.vault = v;
    this.col = col;
    const link = v.getSecret<ChatLink>(LINK_KEY) ?? null;
    this.set({ link, on: !!link });
    if (!link) {
      this.running = '';
      return;
    }
    if (this.sync && this.running === `${link.code}|${col}`) return;
    await this.begin(link);
  }

  private async deviceId(): Promise<string> {
    if (this.device) return this.device;
    const v = this.vault;
    if (!v) return newDeviceId();
    let id = await v.getMeta<string>(DEVICE_KEY);
    if (!id) {
      id = newDeviceId();
      await v.setMeta(DEVICE_KEY, id);
    }
    this.device = id;
    return id;
  }

  private async begin(link: ChatLink) {
    this.sync?.stop();
    if (!this.vault) return;
    this.running = `${link.code}|${this.col}`;
    this.sync = new ChatSync(this.vault, link, this.col, await this.deviceId(), {
      onStatus: (status) => this.set({ status }),
      onMessage: () => this.listeners.forEach((fn) => fn()),
      onNote: (text) => toast(text, { kind: 'error' }),
    });
    await this.sync.start();
    void this.sync.sendPending();
  }

  /** After a restore the link may be a different one: start again from what is in the vault now. */
  async restart(v: Vault) {
    this.pause();
    const col = chatSectionId(v);
    if (col) await this.load(v, col);
    else this.set({ link: null, on: false, status: offline });
  }

  /** Makes a brand new link for this conversation. */
  async createLink(myName = 'Me', peerName = 'Supervisor'): Promise<ChatLink> {
    return this.saveLink(newCode(), myName, peerName, 'a');
  }

  /** Uses a link the other person sent. */
  async joinLink(code: string, myName = 'Me', peerName = 'Supervisor'): Promise<ChatLink> {
    return this.saveLink(tidyCode(code), myName, peerName, 'b');
  }

  private async saveLink(code: string, myName: string, peerName: string, side: 'a' | 'b'): Promise<ChatLink> {
    if (!this.vault) throw new Error('Unlock the app first');
    const old = this.vault.getSecret<ChatLink>(LINK_KEY);
    const same = old?.code === code;
    const link: ChatLink = {
      code,
      myName,
      peerName: same ? old.peerName : peerName,
      // Only messages written after this moment are sent: older notes stay private.
      createdAt: same ? old.createdAt : Date.now(),
      side: same && old.side ? old.side : side,
    };
    await this.vault.setSecret(LINK_KEY, link);
    this.set({ link, on: true, status: offline });
    await this.begin(link);
    return link;
  }

  /** Changes what the other person is called on this device. */
  async rename(peerName: string) {
    const link = this.snap.link;
    if (!link || !this.vault) return;
    const next = { ...link, peerName: peerName.trim() || 'Supervisor' };
    await this.vault.setSecret(LINK_KEY, next);
    this.set({ link: next });
  }

  /** Stops syncing. The conversation already on the device stays. */
  async disconnect() {
    this.sync?.stop();
    this.sync = null;
    this.running = '';
    await this.vault?.setSecret(LINK_KEY, undefined);
    this.set({ link: null, on: false, status: offline });
  }

  /**
   * Called when the phone wakes up, the app comes back to the front, or the
   * internet returns. A connection that went to sleep with the phone can look
   * open while it is really dead, so it is replaced.
   */
  private lastWake = 0;
  async wake() {
    const link = this.snap.link;
    if (!link || !this.vault) return;
    if (Date.now() - this.lastWake < 3000) return;
    this.lastWake = Date.now();
    if (this.snap.status.state === 'online') {
      await this.sync?.sendPending();
      return;
    }
    await this.begin(link);
  }

  /** Called when the app locks: stop talking, keep the link. */
  pause() {
    this.sync?.stop();
    this.sync = null;
    this.running = '';
    this.set({ status: offline });
  }

  get online(): boolean {
    return this.snap.status.state === 'online';
  }

  /** Sends one message record, if a link is set up. */
  async send(rec: Rec): Promise<void> {
    if (!this.sync) return;
    await this.sync.send(rec);
  }

  /** Tells the other device a message was taken back. */
  async withdraw(rec: Rec): Promise<void> {
    await this.sync?.withdraw(rec);
  }

  async retryPending(): Promise<void> {
    await this.sync?.sendPending();
  }
}

export const live = new Live();

export function useLive(): LiveSnapshot {
  return useSyncExternalStore(live.subscribe, live.snapshot, live.snapshot);
}
