/**
 * The one player, shared by every screen.
 *
 * It is a single object rather than something a screen owns, for the obvious
 * reason: music that stopped every time you moved from the notebook to the
 * calculator would be worse than no music. Moving between screens in this
 * app does not reload the page, so one object that outlives the screens is
 * all it takes.
 *
 * WHAT IT WILL NOT DO
 *
 * It will not start on its own. Not when the app opens, not when you unlock
 * it, not after an update. Sound coming out of a phone unasked is a bad
 * surprise anywhere and a serious one in a quiet laboratory or a library, so
 * it plays when you press play and at no other time.
 *
 * It will not keep playing while the app is locked. The lock exists so that
 * somebody holding your phone learns nothing; music carrying on behind the
 * lock screen tells them the app is open and what you listen to, and would
 * go on telling them for as long as the battery lasted.
 */

import { Engine, audioAvailable } from './engine';
import { PIECES, piece } from './pieces';
import { nextInList, type Track } from '../core/music';

export type Kind = 'piece' | 'track';

export interface Playing {
  id: string;
  kind: Kind;
  name: string;
  by: string;
}

export interface PlayerState {
  playing: Playing | null;
  volume: number;
  shuffle: boolean;
  /** Said out loud on the screen when sound could not be started. */
  problem: string | null;
}

type Listener = () => void;

/**
 * Where the player gets your own music. Given to it once the app is
 * unlocked and taken away again the moment it locks, so that a locked app
 * holds no way to read a file.
 */
export type TrackSource = {
  bytes: (id: string) => Promise<ArrayBuffer | null>;
  all: () => Promise<Track[]>;
};

class Player {
  private engine = new Engine();
  private listeners = new Set<Listener>();
  private v = 0;
  private source: TrackSource | null = null;
  private state: PlayerState = { playing: null, volume: 0.35, shuffle: false, problem: null };
  /** Which list "next" moves through: what was on screen when you pressed play. */
  private queue: Playing[] = [];

  subscribe = (f: Listener) => {
    this.listeners.add(f);
    return () => {
      this.listeners.delete(f);
    };
  };

  getVersion = () => this.v;

  get(): PlayerState {
    return this.state;
  }

  /** Tell the player where your own music lives. Done once, after unlocking. */
  connect(source: TrackSource | null) {
    this.source = source;
  }

  private emit() {
    this.v++;
    this.listeners.forEach((f) => f());
  }

  private set(patch: Partial<PlayerState>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  setVolume(volume: number) {
    const v = Math.max(0, Math.min(1, volume));
    this.engine.setVolume(v);
    this.set({ volume: v });
  }

  setShuffle(shuffle: boolean) {
    this.set({ shuffle });
  }

  /**
   * Start something. Must be called from a tap or a click: browsers refuse
   * to let a page make a sound otherwise, and refuse it silently.
   */
  async play(what: Playing, queue?: Playing[]): Promise<void> {
    if (!audioAvailable()) {
      this.set({ problem: 'This browser will not let a page play sound.' });
      return;
    }
    if (queue) this.queue = queue;
    if (!this.queue.some((q) => q.id === what.id && q.kind === what.kind)) {
      this.queue = [what, ...this.queue];
    }
    this.engine.setVolume(this.state.volume);

    if (what.kind === 'piece') {
      const p = piece(what.id);
      if (!p) {
        this.set({ problem: 'That piece is not in this version of the app.' });
        return;
      }
      const ok = await this.engine.playPiece(p, seedFor(p.id));
      this.set(ok ? { playing: what, problem: null } : { problem: couldNotStart });
      return;
    }

    const src = this.source;
    if (!src) {
      this.set({ problem: 'Your own music is only available once the app is unlocked.' });
      return;
    }
    let bytes: ArrayBuffer | null = null;
    try {
      bytes = await src.bytes(what.id);
    } catch {
      bytes = null;
    }
    if (!bytes) {
      this.set({ problem: 'That file could not be read back from this device.' });
      return;
    }
    let track: Track | undefined;
    try {
      track = (await src.all()).find((t) => t.id === what.id);
    } catch {
      // The library could not be listed - the app locked while this was in
      // flight, most likely. The browser can usually work the type out from
      // the bytes, so carry on rather than refusing to play.
    }
    const ok = await this.engine.playFile(new Uint8Array(bytes), track?.mime ?? '');
    if (!ok) {
      this.set({
        problem:
          'This browser would not play that file. Most will play MP3 and M4A; some will not play FLAC or OGG.',
      });
      return;
    }
    const el = this.engine.fileElement;
    // When a song ends, go on to the next rather than stopping dead. A
    // built-in piece never ends, so this is only ever for your own music.
    if (el) el.onended = () => void this.next();
    this.set({ playing: what, problem: null });
  }

  /** Play, or stop if something is already playing. */
  async toggle(what: Playing, queue?: Playing[]): Promise<void> {
    const now = this.state.playing;
    if (now && now.id === what.id && now.kind === what.kind) {
      this.stop();
      return;
    }
    await this.play(what, queue);
  }

  /**
   * How loud the sound coming out is, 0 to 1, measured from the output
   * itself. Null while one of your own files is playing, which goes through
   * the browser's own player instead.
   *
   * This exists because of a real failure: the music played at a fifteenth
   * of the level it should have, and there was no way on the screen to tell
   * that from it not playing at all. A moving bar answers the question the
   * person is actually asking, which is "is this thing working?"
   */
  level(): number | null {
    return this.engine.level();
  }

  /** How far through one of your own files you are. Null for a piece. */
  elapsed(): { at: number; of: number } | null {
    const el = this.engine.fileElement;
    if (!el) return null;
    return { at: el.currentTime, of: isFinite(el.duration) ? el.duration : 0 };
  }

  async next(): Promise<void> {
    const now = this.state.playing;
    if (!now) return;
    const list = this.queue.length ? this.queue : builtInQueue();
    const n = nextInList(
      list.map((q) => ({ ...q, id: `${q.kind}:${q.id}` })),
      `${now.kind}:${now.id}`,
      this.state.shuffle,
    );
    if (!n) return;
    await this.play({ ...n, id: n.id.slice(n.kind.length + 1) });
  }

  stop() {
    this.engine.stop();
    this.set({ playing: null });
  }

  /** Called when the app locks. Stops, and forgets where your music is. */
  lock() {
    this.engine.stop();
    this.source = null;
    this.queue = [];
    this.set({ playing: null, problem: null });
  }

  /** Let the audio hardware go entirely. For the tests and for closing down. */
  async shutdown() {
    this.queue = [];
    await this.engine.close();
    this.set({ playing: null });
  }
}

const couldNotStart =
  'The browser would not start the sound. On a phone this usually means the screen was not touched first \u2014 press play again.';

/** Every built-in piece, as a list to move through. */
export function builtInQueue(): Playing[] {
  return PIECES.map((p) => ({ id: p.id, kind: 'piece' as const, name: p.name, by: 'Built in' }));
}

/**
 * A fixed number per piece, so that a piece sounds the same each time you
 * come back to it. Different pieces get different numbers, so they do not
 * all wander along the same line in different modes.
 */
function seedFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  }
  return (h >>> 0) % 100000;
}

export const player = new Player();
export { seedFor };
