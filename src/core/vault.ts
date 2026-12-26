import {
  DEFAULT_ITERATIONS,
  checkVerifier,
  decryptBytes,
  decryptJSON,
  deriveKey,
  encryptBytes,
  encryptJSON,
  makeVerifier,
  randomBytes,
} from './crypto';
import { ThesisDB, readVaultMeta, type HistoryRow, type SealedRow, type VaultMeta } from './db';
import type { Track, TrackMeta } from './music';
import { newId } from './id';
import {
  checkRecord,
  digestRecord,
  linkEntry,
  verifyChain,
  type ChainResult,
  type LedgerEntry,
  type LedgerOp,
} from './ledger';
import {
  COL_SCHEMA,
  COL_SECRET,
  COL_SETTINGS,
  SETTINGS_ID,
  type AppSettings,
  type Change,
  type FileRef,
  type Rec,
  type SectionSchema,
} from './types';
import { defaultRecords } from '../templates/defaults';
import { makeRecovery, openRecovery, type RecoveryBlob } from './recovery';
import { ReadOnlyError, lockUnder, openUnder, supervisorMay, type Role } from './supervisorAccess';

const MAX_HISTORY = 3000;

export type Op = { put: Rec } | { del: string };

/** A stored row that could not be read back. */
export interface DamagedRow {
  table: 'records' | 'history' | 'ledger' | 'files';
  id: string;
}

export interface Snapshot {
  records: Rec[];
  history: Change[];
  files: { id: string; bytes: Uint8Array }[];
  /** The tamper-evident ledger. Absent in backups made before it existed. */
  ledger?: LedgerEntry[];
}

/**
 * The vault holds the decryption key and the decrypted data in memory while
 * the app is unlocked. Locking forgets both. Every write is encrypted before
 * it touches the device's storage.
 */
export class Vault {
  readonly db: ThesisDB;
  private key: CryptoKey | null = null;
  private records = new Map<string, Rec>();
  private history: (Change & { seq: number })[] = [];
  /** The append-only chain. Never pruned, never rewritten. */
  private ledger: LedgerEntry[] = [];
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  /**
   * Temporary links to decrypted files, so a picture shown twice is only
   * decrypted once.
   *
   * A link holds the whole picture in the browser's memory until it is let
   * go, so these cannot simply pile up: a notebook with five hundred
   * photographs would otherwise fill the memory of a phone just by being
   * looked through. Each link is counted while something is showing it, and
   * once nothing is, it is let go after a short grace period (long enough
   * that going back to the entry you just left does not decrypt it again).
   * There is also a ceiling on the total: past it, the links nothing is
   * holding are let go, oldest first.
   */
  private fileUrls = new Map<string, { url: string; bytes: number; holders: number; idleSince: number }>();
  private fileUrlBytes = 0;
  /** How much of the browser's memory decrypted pictures may take up. */
  private readonly fileUrlBudget = 48 * 1024 * 1024;
  /** How long a picture nothing is showing is kept, in milliseconds. */
  private readonly fileUrlGrace = 30_000;
  version = 0;
  /** Who opened the notebook. The supervisor reads everything and writes only in the shared sections. */
  role: Role = 'researcher';
  /** Told when a change was turned away because the supervisor has the notebook open. */
  onRefused: ((e: ReadOnlyError) => void) | null = null;

  constructor(db = new ThesisDB()) {
    this.db = db;
  }

  // ---------- subscription (for React) ----------
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
  /**
   * Rows that would not decrypt when the notebook was opened. Normally empty.
   * See selfCheck() in core/selfCheck.ts, which turns this into a sentence.
   */
  damaged: DamagedRow[] = [];

  /** One section's records, kept until the next write. See list(). */
  private lists = new Map<string, Rec[]>();
  private listsAt = -1;

  private emit() {
    this.version++;
    this.listeners.forEach((f) => f());
  }

  /** Run writes one at a time so they never overlap. */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.queue.then(fn, fn);
    this.queue = p.catch(() => undefined);
    return p;
  }

  // ---------- lock / unlock ----------
  get unlocked() {
    return this.key !== null;
  }

  async isSetUp(): Promise<boolean> {
    return (await readVaultMeta(this.db)) !== null;
  }

  async setup(passcode: string, iterations = DEFAULT_ITERATIONS): Promise<void> {
    if (await this.isSetUp()) throw new Error('Already set up');
    const salt = randomBytes(16);
    const key = await deriveKey(passcode, salt, iterations);
    const verifier = await makeVerifier(key);
    await this.db.meta.put({ key: 'vault', value: { salt, iterations, verifier } satisfies VaultMeta });
    this.key = key;
    this.records.clear();
    this.history = [];
    this.ledger = [];
    const now = Date.now();
    await this.writeOps(
      defaultRecords(now).map((r) => ({ put: r })),
      'Initial setup',
      false,
    );
    this.emit();
  }

  async unlock(passcode: string): Promise<boolean> {
    const meta = await readVaultMeta(this.db);
    if (!meta) return false;
    const key = await deriveKey(passcode, meta.salt, meta.iterations);
    if (!(await checkVerifier(key, meta.verifier))) return false;
    this.role = (await this.isSupervisorDevice()) ? 'supervisor' : 'researcher';
    await this.loadWithKey(key);
    return true;
  }

  private async loadWithKey(key: CryptoKey) {
    // Anything that will not decrypt is set aside rather than allowed to stop
    // the whole notebook from opening. The passcode has already been checked
    // against the verifier by this point, so a row that fails here is a
    // damaged row, not a wrong passcode. What was set aside is reported by
    // selfCheck() so it can be said out loud instead of silently lost.
    const damaged: DamagedRow[] = [];
    const rows = await this.db.records.toArray();
    const recs: Rec[] = [];
    for (const r of rows) {
      try {
        recs.push(await decryptJSON<Rec>(key, r));
      } catch {
        damaged.push({ table: 'records', id: r.id });
      }
    }
    const hrows = await this.db.history.orderBy('seq').toArray();
    const hist: (Change & { seq: number })[] = [];
    for (const h of hrows) {
      try {
        hist.push({ ...(await decryptJSON<Change>(key, h)), seq: h.seq! });
      } catch {
        damaged.push({ table: 'history', id: String(h.seq) });
      }
    }
    const lrows = await this.db.ledger.orderBy('seq').toArray();
    this.ledger = [];
    for (const l of lrows) {
      try {
        this.ledger.push(await decryptJSON<LedgerEntry>(key, l));
      } catch {
        damaged.push({ table: 'ledger', id: String(l.seq) });
      }
    }
    this.damaged = damaged;
    // Tidy up encrypted files nothing refers to any more (deleted photos,
    // pictures picked and then not saved). Done before the app opens, so no
    // form can be holding one of them.
    // If anything was set aside, the tidy-up is skipped: a photo that belongs
    // to a record we could not read would otherwise look unreferenced and be
    // deleted, turning a problem that can be repaired into one that cannot.
    if (damaged.length === 0) await this.removeUnusedFiles(recs, hist);
    this.key = key;
    this.records = new Map(recs.map((r) => [r.id, r]));
    this.history = hist;
    this.emit();
  }

  /** Deletes stored files that no record and no undo step refers to. */
  private async removeUnusedFiles(recs: Rec[], hist: Change[]): Promise<number> {
    const used = new Set<string>();
    for (const r of recs) collectFileIds(r.data, used);
    for (const h of hist) {
      if (h.before) collectFileIds(h.before.data, used);
      if (h.after) collectFileIds(h.after.data, used);
    }
    const stored = (await this.db.files.toCollection().primaryKeys()) as string[];
    const unused = stored.filter((id) => !used.has(id));
    if (unused.length) await this.db.files.bulkDelete(unused);
    return unused.length;
  }

  lock() {
    this.key = null;
    this.role = 'researcher';
    this.records.clear();
    this.history = [];
    this.ledger = [];
    this.forgetFileUrls();
    this.emit();
  }

  private requireKey(): CryptoKey {
    if (!this.key) throw new Error('Locked');
    return this.key;
  }

  // ---------- reading ----------
  get(id: string): Rec | undefined {
    return this.records.get(id);
  }

  /**
   * Everything in one section.
   *
   * The answer is remembered until something is written, so that a screen with
   * thousands of entries does not walk the whole notebook again on every
   * keystroke. The array handed back is shared: read it, do not change it.
   */
  list(col: string): Rec[] {
    if (this.listsAt !== this.version) {
      this.lists.clear();
      this.listsAt = this.version;
    }
    const had = this.lists.get(col);
    if (had) return had;
    const out: Rec[] = [];
    for (const r of this.records.values()) if (r.col === col) out.push(r);
    this.lists.set(col, out);
    return out;
  }

  /** Every record, the app's own setup records included. Used by the merge. */
  allRecords(): Rec[] {
    return [...this.records.values()];
  }

  allUserRecords(): Rec[] {
    return [...this.records.values()].filter((r) => !r.col.startsWith('_'));
  }

  /**
   * When anything was last written, or null when the notebook is empty.
   * Used to decide whether an automatic backup would hold anything new.
   */
  lastChangeAt(): number | null {
    let t = 0;
    for (const r of this.records.values()) if (r.updatedAt > t) t = r.updatedAt;
    return t || null;
  }

  schemas(): SectionSchema[] {
    return this.list(COL_SCHEMA)
      .map((r) => r.data as unknown as SectionSchema)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  }

  schema(id: string): SectionSchema | undefined {
    const r = this.records.get(schemaRecId(id));
    return r ? (r.data as unknown as SectionSchema) : undefined;
  }

  settings(): AppSettings {
    const r = this.records.get(SETTINGS_ID);
    return (r?.data as unknown as AppSettings) ?? { phases: [] };
  }

  // ---------- writing ----------
  private async writeOps(ops: Op[], label: string, recordHistory = true): Promise<void> {
    const key = this.requireKey();
    if (this.role === 'supervisor' && !supervisorMay(ops, (id) => this.records.get(id)?.col)) this.refuse();
    const group = newId();
    const at = Date.now();
    const changes: Change[] = [];
    const puts: SealedRow[] = [];
    const dels: string[] = [];
    for (const op of ops) {
      if ('put' in op) {
        const before = this.records.get(op.put.id) ?? null;
        changes.push({ group, at, label, recordId: op.put.id, before, after: op.put });
        const s = await encryptJSON(key, op.put);
        puts.push({ id: op.put.id, ...s });
      } else {
        const before = this.records.get(op.del) ?? null;
        if (!before) continue;
        changes.push({ group, at, label, recordId: op.del, before, after: null });
        dels.push(op.del);
      }
    }
    const hrows: HistoryRow[] = recordHistory
      ? await Promise.all(changes.map((c) => encryptJSON(key, c)))
      : [];
    // Every change is chained into the ledger, whether or not it can be
    // undone: a change the app makes on its own is still a change.
    const entries = await this.chainEntries(
      changes.map((c) => ({
        at,
        label,
        recordId: c.recordId,
        col: (c.after ?? c.before)?.col ?? '',
        op: (c.after ? 'put' : 'delete') as LedgerOp,
        after: c.after,
      })),
    );
    const lrows = await Promise.all(entries.map((e) => encryptJSON(key, e)));
    let seqs: number[] = [];
    await this.db.transaction('rw', this.db.records, this.db.history, this.db.ledger, async () => {
      if (puts.length) await this.db.records.bulkPut(puts);
      if (dels.length) await this.db.records.bulkDelete(dels);
      if (hrows.length) seqs = (await this.db.history.bulkAdd(hrows, { allKeys: true })) as number[];
      if (lrows.length) await this.db.ledger.bulkAdd(lrows);
    });
    this.ledger.push(...entries);
    for (const op of ops) {
      if ('put' in op) this.records.set(op.put.id, op.put);
      else this.records.delete(op.del);
    }
    if (recordHistory) {
      changes.forEach((c, i) => this.history.push({ ...c, seq: seqs[i] }));
      await this.pruneHistory();
    }
    this.emit();
  }

  /**
   * Builds the next few links of the chain, each pointing at the one before.
   * Never removes anything: the ledger only ever grows.
   */
  private async chainEntries(
    items: { at: number; label: string; recordId: string; col: string; op: LedgerOp; after: Rec | null }[],
  ): Promise<LedgerEntry[]> {
    const out: LedgerEntry[] = [];
    let previous = this.ledger[this.ledger.length - 1];
    for (const it of items) {
      const entry = await linkEntry(previous, {
        at: it.at,
        label: it.label,
        recordId: it.recordId,
        col: it.col,
        op: it.op,
        digest: it.after ? await digestRecord(it.after) : null,
      });
      out.push(entry);
      previous = entry;
    }
    return out;
  }

  private async pruneHistory() {
    if (this.history.length <= MAX_HISTORY) return;
    const drop = this.history.splice(0, this.history.length - MAX_HISTORY);
    await this.db.history.bulkDelete(drop.map((h) => h.seq));
  }

  /** Apply several changes as one step (undone together). */
  apply(ops: Op[], label: string): Promise<void> {
    return this.serial(() => this.writeOps(ops, label));
  }

  async create(col: string, data: Rec['data'], label?: string): Promise<Rec> {
    const now = Date.now();
    const rec: Rec = { id: newId(), col, createdAt: now, updatedAt: now, data };
    await this.apply([{ put: rec }], label ?? 'Created');
    return rec;
  }

  async update(rec: Rec, data: Rec['data'], label?: string): Promise<Rec> {
    const next: Rec = { ...rec, data, updatedAt: Date.now() };
    await this.apply([{ put: next }], label ?? 'Edited');
    return next;
  }

  remove(id: string, label?: string): Promise<void> {
    return this.apply([{ del: id }], label ?? 'Deleted');
  }

  saveSchema(s: SectionSchema, label = 'Section template changed'): Promise<void> {
    const id = schemaRecId(s.id);
    const old = this.records.get(id);
    const now = Date.now();
    const rec: Rec = {
      id,
      col: COL_SCHEMA,
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
      data: s as unknown as Rec['data'],
    };
    return this.apply([{ put: rec }], label);
  }

  /** Remove a section and everything in it (one undo step). */
  removeSection(id: string): Promise<void> {
    const ops: Op[] = this.list(id).map((r) => ({ del: r.id }));
    ops.push({ del: schemaRecId(id) });
    return this.apply(ops, `Section "${this.schema(id)?.name ?? id}" deleted`);
  }

  saveSettings(s: AppSettings): Promise<void> {
    const old = this.records.get(SETTINGS_ID);
    const now = Date.now();
    return this.apply(
      [
        {
          put: {
            id: SETTINGS_ID,
            col: COL_SETTINGS,
            createdAt: old?.createdAt ?? now,
            updatedAt: now,
            data: s as unknown as Rec['data'],
          },
        },
      ],
      'Settings changed',
    );
  }

  // ---------- history & undo ----------
  lastChange(): Change | undefined {
    return this.history[this.history.length - 1];
  }

  recentChanges(limit = 50): Change[] {
    const out: Change[] = [];
    const seen = new Set<string>();
    for (let i = this.history.length - 1; i >= 0 && out.length < limit; i--) {
      const h = this.history[i];
      if (seen.has(h.group)) continue;
      seen.add(h.group);
      out.push(h);
    }
    return out;
  }

  historyFor(recordId: string): Change[] {
    return this.history.filter((h) => h.recordId === recordId).reverse();
  }

  private refuse(): never {
    const e = new ReadOnlyError();
    this.onRefused?.(e);
    throw e;
  }

  /** Undo the most recent change (or group of changes). Returns its label. */
  undo(): Promise<string | null> {
    return this.serial(async () => {
      // The last change may well be the researcher's.
      if (this.role === 'supervisor') this.refuse();
      const last = this.history[this.history.length - 1];
      if (!last) return null;
      const key = this.requireKey();
      const group = this.history.filter((h) => h.group === last.group);
      const puts: SealedRow[] = [];
      const dels: string[] = [];
      for (const c of [...group].reverse()) {
        if (c.before) puts.push({ id: c.recordId, ...(await encryptJSON(key, c.before)) });
        else dels.push(c.recordId);
      }
      await this.db.transaction('rw', this.db.records, this.db.history, async () => {
        if (dels.length) await this.db.records.bulkDelete(dels);
        if (puts.length) await this.db.records.bulkPut(puts);
        await this.db.history.bulkDelete(group.map((g) => g.seq));
      });
      for (const c of [...group].reverse()) {
        if (c.before) this.records.set(c.recordId, c.before);
        else this.records.delete(c.recordId);
      }
      this.history = this.history.filter((h) => h.group !== last.group);
      // Undoing removes the step from the undo list, but not from the ledger:
      // the ledger records that the undo happened, as its own change.
      const at = Date.now();
      const entries = await this.chainEntries(
        [...group].reverse().map((c) => ({
          at,
          label: `Undone: ${c.label}`,
          recordId: c.recordId,
          col: (c.before ?? c.after)?.col ?? '',
          op: 'undo' as LedgerOp,
          after: c.before,
        })),
      );
      await this.db.ledger.bulkAdd(await Promise.all(entries.map((e) => encryptJSON(key, e))));
      this.ledger.push(...entries);
      this.emit();
      return last.label;
    });
  }

  // ---------- files (photos, PDFs) ----------
  async putFile(bytes: ArrayBuffer | Uint8Array, name: string, mime: string): Promise<FileRef> {
    const key = this.requireKey();
    const id = newId();
    const s = await encryptBytes(key, bytes);
    await this.db.files.put({ id, ...s });
    return { fileId: id, name, mime, size: bytes.byteLength };
  }

  /**
   * Store a file under an id it already has, encrypted with this device's key.
   * Used by the merge restore, where records coming from a backup still point
   * at the file ids the other device gave them.
   */
  async putFileWithId(id: string, bytes: ArrayBuffer | Uint8Array): Promise<void> {
    const key = this.requireKey();
    const s = await encryptBytes(key, bytes);
    await this.db.files.put({ id, ...s });
  }

  /** Whether a file with this id is already stored here. */
  async hasFile(id: string): Promise<boolean> {
    return (await this.db.files.get(id)) !== undefined;
  }

  async getFileBytes(fileId: string): Promise<ArrayBuffer | null> {
    const key = this.requireKey();
    const row = await this.db.files.get(fileId);
    return row ? decryptBytes(key, row) : null;
  }

  // ---------- music you added yourself ----------
  //
  // Kept in its own table and left out of backups on purpose: see the note
  // on MusicRow in db.ts. Encrypted with the same key as everything else,
  // and in two parts, so that listing the library decrypts a few hundred
  // bytes per song rather than a few megabytes.

  async addTrack(bytes: ArrayBuffer | Uint8Array, meta: TrackMeta): Promise<Track> {
    const key = this.requireKey();
    const id = newId();
    const audio = await encryptBytes(key, bytes);
    const info = await encryptJSON(key, meta);
    const row = {
      id,
      addedAt: Date.now(),
      size: bytes.byteLength,
      miv: info.iv,
      mct: info.ct,
      iv: audio.iv,
      ct: audio.ct,
    };
    await this.db.music.put(row);
    this.emit();
    return { id, addedAt: row.addedAt, size: row.size, ...meta };
  }

  /** Everything in the library, without decrypting any audio. */
  async tracks(): Promise<Track[]> {
    const key = this.requireKey();
    const rows = await this.db.music.toArray();
    const out: Track[] = [];
    for (const r of rows) {
      try {
        const meta = (await decryptJSON(key, { iv: r.miv, ct: r.mct })) as TrackMeta;
        out.push({ id: r.id, addedAt: r.addedAt, size: r.size, ...meta });
      } catch {
        // A row that will not open is a row from a different passcode or a
        // damaged one. Skipping it is right: the library is not the thesis,
        // and refusing to show the rest because of one song would be worse.
      }
    }
    return out;
  }

  async trackBytes(id: string): Promise<ArrayBuffer | null> {
    const key = this.requireKey();
    const row = await this.db.music.get(id);
    return row ? decryptBytes(key, { iv: row.iv, ct: row.ct }) : null;
  }

  /** Change the title, singer, language or kind. The audio is not touched. */
  async updateTrack(id: string, patch: Partial<TrackMeta>): Promise<void> {
    const key = this.requireKey();
    const row = await this.db.music.get(id);
    if (!row) return;
    const meta = (await decryptJSON(key, { iv: row.miv, ct: row.mct })) as TrackMeta;
    const info = await encryptJSON(key, { ...meta, ...patch });
    await this.db.music.put({ ...row, miv: info.iv, mct: info.ct });
    this.emit();
  }

  async removeTrack(id: string): Promise<void> {
    this.requireKey();
    await this.db.music.delete(id);
    this.emit();
  }

  /** What the library is costing in storage, for the screen to say plainly. */
  async musicSize(): Promise<{ count: number; bytes: number }> {
    const rows = await this.db.music.toArray();
    return { count: rows.length, bytes: rows.reduce((a, r) => a + r.size, 0) };
  }

  /** The ids of every file stored here. */
  async fileIds(): Promise<string[]> {
    return this.db.files.toCollection().primaryKeys() as Promise<string[]>;
  }

  /**
   * A temporary in-memory link to show a decrypted file (forgotten on lock).
   *
   * Pass `hold` when something on the screen is going to keep showing it, and
   * call releaseFileUrl when that something goes away.
   */
  async fileUrl(ref: FileRef, hold = false): Promise<string | null> {
    const cached = this.fileUrls.get(ref.fileId);
    if (cached) {
      if (hold) cached.holders += 1;
      cached.idleSince = Date.now();
      return cached.url;
    }
    const bytes = await this.getFileBytes(ref.fileId);
    if (!bytes) return null;
    const url = URL.createObjectURL(new Blob([bytes], { type: ref.mime }));
    this.fileUrls.set(ref.fileId, { url, bytes: bytes.byteLength, holders: hold ? 1 : 0, idleSince: Date.now() });
    this.fileUrlBytes += bytes.byteLength;
    this.trimFileUrls();
    return url;
  }

  /** Say that nothing is showing this file any more. */
  releaseFileUrl(fileId: string) {
    const held = this.fileUrls.get(fileId);
    if (!held) return;
    held.holders = Math.max(0, held.holders - 1);
    held.idleSince = Date.now();
    if (held.holders === 0) {
      setTimeout(() => {
        const still = this.fileUrls.get(fileId);
        if (still && still.holders === 0 && Date.now() - still.idleSince >= this.fileUrlGrace - 50) {
          this.dropFileUrl(fileId);
        }
      }, this.fileUrlGrace);
    }
  }

  private dropFileUrl(fileId: string) {
    const held = this.fileUrls.get(fileId);
    if (!held) return;
    URL.revokeObjectURL(held.url);
    this.fileUrls.delete(fileId);
    this.fileUrlBytes -= held.bytes;
  }

  /** Over the ceiling, let go of what nothing is showing, oldest first. */
  private trimFileUrls() {
    if (this.fileUrlBytes <= this.fileUrlBudget) return;
    const idle = [...this.fileUrls.entries()]
      .filter(([, v]) => v.holders === 0)
      .sort((a, b) => a[1].idleSince - b[1].idleSince);
    for (const [id] of idle) {
      if (this.fileUrlBytes <= this.fileUrlBudget) return;
      this.dropFileUrl(id);
    }
  }

  private forgetFileUrls() {
    this.fileUrls.forEach((v) => URL.revokeObjectURL(v.url));
    this.fileUrls.clear();
    this.fileUrlBytes = 0;
  }

  /** How much memory the pictures on the screen are taking up, in bytes. */
  pictureMemory(): { bytes: number; files: number; held: number } {
    let held = 0;
    this.fileUrls.forEach((v) => (held += v.holders > 0 ? 1 : 0));
    return { bytes: this.fileUrlBytes, files: this.fileUrls.size, held };
  }

  // ---------- passcode, snapshot, restore ----------
  async verifyPasscode(passcode: string): Promise<boolean> {
    const meta = await readVaultMeta(this.db);
    if (!meta) return false;
    return checkVerifier(await deriveKey(passcode, meta.salt, meta.iterations), meta.verifier);
  }

  async meta(): Promise<VaultMeta> {
    const m = await readVaultMeta(this.db);
    if (!m) throw new Error('Not set up');
    return m;
  }

  /** The key currently in use (needed to encrypt a backup). */
  currentKey(): CryptoKey {
    return this.requireKey();
  }

  /**
   * Everything, decrypted, for a backup.
   *
   * The photographs are unlocked a few at a time rather than all at once: a
   * notebook can hold hundreds, and starting hundreds of decryptions in the
   * same breath makes a phone stutter and tells the person nothing about how
   * far it has got. `onProgress` is called as each batch finishes, so the
   * screen can say what is happening.
   */
  async snapshot(onProgress?: (done: number, total: number) => void): Promise<Snapshot> {
    const key = this.requireKey();
    const frows = await this.db.files.toArray();
    const files: { id: string; bytes: Uint8Array }[] = [];
    const batch = 24;
    for (let i = 0; i < frows.length; i += batch) {
      const part = await Promise.all(
        frows.slice(i, i + batch).map(async (f) => ({ id: f.id, bytes: new Uint8Array(await decryptBytes(key, f)) })),
      );
      files.push(...part);
      onProgress?.(files.length, frows.length);
    }
    return {
      records: [...this.records.values()],
      history: this.history.map(({ seq: _seq, ...c }) => c),
      files,
      ledger: [...this.ledger],
    };
  }

  /**
   * Replace all data on this device with a snapshot, encrypted with the
   * given key and passcode settings. Used by restore and passcode change.
   */
  replaceAll(snap: Snapshot, key: CryptoKey, meta: VaultMeta, note?: { label: string; op: LedgerOp }): Promise<void> {
    return this.serial(async () => {
      const recRows = await Promise.all(snap.records.map(async (r) => ({ id: r.id, ...(await encryptJSON(key, r)) })));
      // The photographs are locked a batch at a time, and each one is let go
      // as soon as its locked copy exists. Doing them all at once would mean
      // holding every picture twice over — plain and locked — which is what
      // makes a restore run out of memory on a phone.
      const fileRows: { id: string; iv: Uint8Array; ct: ArrayBuffer }[] = [];
      const fileBatch = 24;
      for (let i = 0; i < snap.files.length; i += fileBatch) {
        const part = await Promise.all(
          snap.files.slice(i, i + fileBatch).map(async (f) => {
            const row = { id: f.id, ...(await encryptBytes(key, f.bytes)) };
            f.bytes = NO_BYTES; // the plain picture is not needed again
            return row;
          }),
        );
        fileRows.push(...part);
      }
      const hist = snap.history.slice(-MAX_HISTORY);
      const histRows = await Promise.all(hist.map((h) => encryptJSON(key, h)));
      // The ledger travels with the data. Changing the passcode re-encrypts it
      // and leaves the chain itself untouched, because the chain is over what
      // the entries say, not over how they are stored. A restore takes on the
      // backup's chain and then records that the restore happened.
      this.ledger = [...(snap.ledger ?? [])];
      const extra = note ? await this.chainEntries([{ at: Date.now(), label: note.label, recordId: '', col: '', op: note.op, after: null }]) : [];
      const ledgerRows = await Promise.all([...this.ledger, ...extra].map((e) => encryptJSON(key, e)));
      let seqs: number[] = [];
      await this.db.transaction(
        'rw',
        [this.db.records, this.db.files, this.db.history, this.db.meta, this.db.ledger],
        async () => {
          await this.db.records.clear();
          await this.db.files.clear();
          await this.db.history.clear();
          await this.db.ledger.clear();
          await this.db.records.bulkPut(recRows);
          await this.db.files.bulkPut(fileRows);
          seqs = (await this.db.history.bulkAdd(histRows, { allKeys: true })) as number[];
          if (ledgerRows.length) await this.db.ledger.bulkAdd(ledgerRows);
          await this.db.meta.put({ key: 'vault', value: meta });
        },
      );
      this.ledger.push(...extra);
      this.forgetFileUrls();
      this.key = key;
      this.records = new Map(snap.records.map((r) => [r.id, r]));
      this.history = hist.map((h, i) => ({ ...h, seq: seqs[i] }));
      this.emit();
    });
  }

  // ---------- the tamper-evident ledger ----------
  /** Every entry of the chain, oldest first. */
  ledgerEntries(): LedgerEntry[] {
    return [...this.ledger];
  }

  /** Walks the chain and reports the first break, if there is one. */
  checkLedger(): Promise<ChainResult> {
    return verifyChain(this.ledger);
  }

  /** Does what is stored now match what the ledger last saw of it? */
  ledgerCheckRecord(recordId: string) {
    return checkRecord(this.ledger, this.records.get(recordId) ?? null, recordId);
  }

  // ---------- the paper recovery key ----------

  /** The stored recovery blob, if a recovery key was ever made. Readable while locked. */
  async recovery(): Promise<RecoveryBlob | null> {
    return ((await this.db.meta.get('recovery'))?.value as RecoveryBlob | undefined) ?? null;
  }

  async hasRecovery(): Promise<boolean> {
    return (await this.recovery()) !== null;
  }

  /**
   * Make a recovery key for the passcode in use. The code is shown once and
   * written on paper; only its encrypted form is kept here.
   */
  async createRecovery(passcode: string, code: string, iterations = DEFAULT_ITERATIONS): Promise<boolean> {
    if (!(await this.verifyPasscode(passcode))) return false;
    await this.db.meta.put({ key: 'recovery', value: await makeRecovery(passcode, code, iterations) });
    this.emit();
    return true;
  }

  /** Throw the recovery key away, so only the passcode opens the notebook. */
  async clearRecovery(): Promise<void> {
    await this.db.meta.delete('recovery');
    this.emit();
  }

  /** The passcode this recovery code unlocks, or null. Works while locked. */
  async passcodeFromRecovery(code: string): Promise<string | null> {
    const blob = await this.recovery();
    if (!blob) return null;
    const pass = await openRecovery(blob, code);
    if (pass === null) return null;
    return (await this.verifyPasscode(pass)) ? pass : null;
  }

  /** Open the notebook with the paper code instead of the passcode. */
  async unlockWithRecovery(code: string): Promise<string | null> {
    const pass = await this.passcodeFromRecovery(code);
    if (pass === null) return null;
    return (await this.unlock(pass)) ? pass : null;
  }

  /**
   * Lock the notebook again with more rounds, without changing the passcode.
   *
   * The key itself comes from the passcode, so more rounds means a different
   * key, which means everything has to be written out again under it. That is
   * done in one go: either the whole notebook moves across or none of it does,
   * so an interrupted upgrade leaves the old passcode working exactly as before.
   *
   * Returns true when it did the work, false when there was nothing to do (the
   * notebook is already at that strength) or the passcode was wrong. The
   * paper recovery key is left alone, because it holds the passcode, which has
   * not changed.
   */
  async strengthen(passcode: string, iterations = DEFAULT_ITERATIONS): Promise<boolean> {
    const meta = await readVaultMeta(this.db);
    if (!meta || meta.iterations >= iterations) return false;
    if (!this.unlocked) return false;
    if (!(await checkVerifier(await deriveKey(passcode, meta.salt, meta.iterations), meta.verifier))) return false;
    const snap = await this.snapshot();
    const salt = randomBytes(16);
    const key = await deriveKey(passcode, salt, iterations);
    const verifier = await makeVerifier(key);
    await this.replaceAll(snap, key, { salt, iterations, verifier });
    return true;
  }

  /** How many rounds this device's passcode is protected with. */
  async iterations(): Promise<number | null> {
    return (await readVaultMeta(this.db))?.iterations ?? null;
  }

  async changePasscode(oldPass: string, newPass: string, iterations = DEFAULT_ITERATIONS): Promise<boolean> {
    if (this.role === 'supervisor' && !(await this.isSupervisorDevice())) this.refuse();
    if (!(await this.verifyPasscode(oldPass))) return false;
    const snap = await this.snapshot();
    const salt = randomBytes(16);
    const key = await deriveKey(newPass, salt, iterations);
    const verifier = await makeVerifier(key);
    await this.replaceAll(snap, key, { salt, iterations, verifier });
    // The paper key still holds the old passcode, which no longer opens
    // anything, so it is thrown away rather than left there to mislead.
    await this.db.meta.delete('recovery');
    // The supervisor's way in holds it too, and has to be given again.
    await this.db.meta.delete('supervisor');
    return true;
  }

  // ---------- the supervisor's own passcode ----------
  /** Whether this device holds a copy that was made for the supervisor. */
  async isSupervisorDevice(): Promise<boolean> {
    return (await this.db.meta.get('reader'))?.value === true;
  }

  async supervisorAccess(): Promise<{ createdAt: number } | null> {
    const b = (await this.db.meta.get('supervisor'))?.value as RecoveryBlob | undefined;
    return b ? { createdAt: b.createdAt } : null;
  }

  /** Give the supervisor a passcode. False when the researcher's own is wrong. */
  async allowSupervisor(passcode: string, supervisorPasscode: string, iterations = DEFAULT_ITERATIONS): Promise<boolean> {
    if (this.role === 'supervisor') this.refuse();
    if (!(await this.verifyPasscode(passcode))) return false;
    if (passcode === supervisorPasscode) throw new Error('The two passcodes must be different.');
    await this.setMeta('supervisor', await lockUnder(passcode, supervisorPasscode, iterations));
    return true;
  }

  async stopSupervisor(): Promise<void> {
    if (this.role === 'supervisor') this.refuse();
    await this.db.meta.delete('supervisor');
    this.emit();
  }

  /** Open the notebook for the supervisor. Works while locked. */
  async unlockAsSupervisor(supervisorPasscode: string): Promise<boolean> {
    if (await this.isSupervisorDevice()) return this.unlock(supervisorPasscode);
    const blob = (await this.db.meta.get('supervisor'))?.value as RecoveryBlob | undefined;
    const pass = blob && (await openUnder(blob, supervisorPasscode));
    const meta = await readVaultMeta(this.db);
    if (!pass || !meta) return false;
    const key = await deriveKey(pass, meta.salt, meta.iterations);
    if (!(await checkVerifier(key, meta.verifier))) return false;
    this.role = 'supervisor';
    await this.loadWithKey(key);
    return true;
  }

  /** Delete everything on this device (cannot be undone). */
  async eraseEverything(): Promise<void> {
    this.lock();
    await this.db.transaction(
      'rw',
      [this.db.records, this.db.files, this.db.history, this.db.meta, this.db.ledger, this.db.music],
      async () => {
        await this.db.records.clear();
        await this.db.files.clear();
        await this.db.history.clear();
        await this.db.meta.clear();
        await this.db.ledger.clear();
        // The music too. "Delete everything on this device" has to mean
        // everything, and music is the one thing here that a backup would
        // not bring back, because it is deliberately never in one.
        await this.db.music.clear();
      },
    );
    this.ledger = [];
    this.emit();
  }

  // ---------- secrets kept inside the vault (encrypted, no undo history) ----------
  /** A small secret such as the supervisor link. Locked like everything else. */
  getSecret<T>(key: string): T | undefined {
    return this.records.get(secretRecId(key))?.data.value as T | undefined;
  }

  async setSecret(key: string, value: unknown): Promise<void> {
    const id = secretRecId(key);
    const old = this.records.get(id);
    if (value === undefined) {
      if (old) await this.serial(() => this.writeOps([{ del: id }], 'Secret removed', false));
      return;
    }
    const now = Date.now();
    const rec: Rec = {
      id,
      col: COL_SECRET,
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
      data: { value } as unknown as Rec['data'],
    };
    await this.serial(() => this.writeOps([{ put: rec }], 'Secret saved', false));
  }

  // ---------- plain meta (not secret) ----------
  async getMeta<T>(key: string): Promise<T | undefined> {
    return (await this.db.meta.get(key))?.value as T | undefined;
  }
  async setMeta(key: string, value: unknown) {
    await this.db.meta.put({ key, value });
    this.emit();
  }
  async deleteMeta(key: string) {
    await this.db.meta.delete(key);
  }

  /** Changes made by the app itself (e.g. a message arriving): kept, encrypted, but not put on the undo list. */
  async quietPut(rec: Rec): Promise<void> {
    await this.serial(() => this.writeOps([{ put: rec }], 'Background change', false));
  }

  async quietDelete(id: string): Promise<void> {
    if (!this.records.has(id)) return;
    await this.serial(() => this.writeOps([{ del: id }], 'Background change', false));
  }
}

const NO_BYTES = new Uint8Array(0);

/** Every stored-file id mentioned anywhere inside a value. */
export function collectFileIds(value: unknown, into: Set<string>, depth = 0): Set<string> {
  if (depth > 12 || value == null || typeof value !== 'object') return into;
  if (Array.isArray(value)) {
    for (const v of value) collectFileIds(v, into, depth + 1);
    return into;
  }
  const o = value as Record<string, unknown>;
  // A photograph can carry two more files with it: the small copy shown in
  // lists, and the untouched original when the user asked to keep it. Both
  // belong to the entry, so both are backed up and neither is tidied away.
  if (typeof o.fileId === 'string') into.add(o.fileId);
  if (typeof o.thumbId === 'string') into.add(o.thumbId);
  if (typeof o.originalId === 'string') into.add(o.originalId);
  for (const v of Object.values(o)) collectFileIds(v, into, depth + 1);
  return into;
}

export function secretRecId(key: string) {
  return `secret:${key}`;
}

export function schemaRecId(sectionId: string) {
  return `schema:${sectionId}`;
}
