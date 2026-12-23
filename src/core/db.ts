import Dexie, { type Table } from 'dexie';

// On-device database (IndexedDB). Every row holds only an id and encrypted
// bytes: section names, titles, dates and contents are all inside the
// encrypted part.

export interface SealedRow {
  id: string;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

export interface HistoryRow {
  seq?: number;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

export interface MetaRow {
  key: string;
  value: unknown;
}

/**
 * One entry of the tamper-evident ledger, encrypted like everything else.
 * The chain is over the decrypted contents, so it can be checked once the
 * app is unlocked.
 */
export interface LedgerRow {
  seq?: number;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

/**
 * One kept backup. `bytes` is the finished backup file, which is already
 * encrypted with the passcode that was in use when it was made, so nothing
 * here is readable without that passcode.
 */
export interface BackupRow {
  id: string;
  createdAt: number;
  bytes: ArrayBuffer;
  size: number;
  records: number;
  files: number;
  /**
   * How it was made: by hand, by the automatic backup, or as the safety copy
   * taken just before the app changed something about how data is stored.
   */
  how: 'manual' | 'auto' | 'safety';
  /** Where a copy of it also went, if anywhere. */
  savedTo?: string;
}

/**
 * One piece of music you added yourself.
 *
 * It is kept in its own table, apart from the files that belong to records,
 * for one reason: music must never end up inside a thesis backup. A backup
 * is something you copy to a second device, send to yourself and keep for
 * years, and a backup that is four hundred megabytes of songs is a backup
 * that does not get made. So this table is skipped by the backup entirely,
 * and the screen says so rather than letting you find out.
 *
 * Both halves are encrypted with the same key as everything else. The
 * metadata is sealed separately from the audio so that listing your library
 * does not mean decrypting every song.
 */
export interface MusicRow {
  id: string;
  addedAt: number;
  /** Bytes of audio, before encryption. Plain, so a list can show sizes. */
  size: number;
  /** The title, singer, language and category, encrypted. */
  miv: Uint8Array;
  mct: ArrayBuffer;
  /** The audio itself, encrypted. */
  iv: Uint8Array;
  ct: ArrayBuffer;
}

/** The shape this build expects. Raised whenever a version is added below. */
export const DB_VERSION = 4;

export class ThesisDB extends Dexie {
  records!: Table<SealedRow, string>;
  files!: Table<SealedRow, string>;
  history!: Table<HistoryRow, number>;
  meta!: Table<MetaRow, string>;
  backups!: Table<BackupRow, string>;
  ledger!: Table<LedgerRow, number>;
  music!: Table<MusicRow, string>;

  constructor(name = 'thesis-lab') {
    super(name);
    this.version(1).stores({
      records: 'id',
      files: 'id',
      history: '++seq',
      meta: 'key',
    });
    // Version 2 only adds the kept-backups table. Dexie upgrades an existing
    // database in place; nothing already stored is touched or re-encrypted.
    this.version(2).stores({
      backups: 'id, createdAt',
    });
    // Version 3 only adds the append-only ledger. As before, Dexie upgrades
    // in place: nothing already stored is touched or re-encrypted, and a
    // notebook that was written before this version simply has no ledger
    // entries for its earlier changes, which the check says plainly.
    this.version(3).stores({
      ledger: '++seq',
    });
    // Version 4 only adds the music table, and follows the same rule as the
    // two before it: add a table, never rewrite a row. A notebook written
    // before this version opens with an empty music library and nothing
    // else about it changes.
    this.version(4).stores({
      music: 'id, addedAt',
    });
    // Anything added below must also raise DB_VERSION, and must keep to the
    // same rule: add tables, never rewrite rows. A migration that does rewrite
    // rows has to make a verified backup first, which cannot be done here,
    // because the browser runs this before anyone has typed a passcode.
  }
}

/** Plain (unencrypted) meta keys: only what is needed before unlocking. */
export interface VaultMeta {
  salt: Uint8Array;
  iterations: number;
  verifier: { iv: Uint8Array; ct: ArrayBuffer };
}

export async function readVaultMeta(db: ThesisDB): Promise<VaultMeta | null> {
  const row = await db.meta.get('vault');
  return (row?.value as VaultMeta) ?? null;
}
