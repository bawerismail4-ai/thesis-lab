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
 * The picture that hangs in one of the two frames in the entrance hall.
 *
 * Stored as it was chosen, not encrypted, and never put in a backup. See
 * the note on version 5 of the database for why, and the note on this app
 * being published for why it is not in the repository: this site is public,
 * so a face rendered into the hall would be a permanent public address
 * carrying it, and one of the two faces is not ours to publish.
 */
export interface PortraitRow {
  /** 'researcher' or 'supervisor': which frame it hangs in. */
  id: string;
  /** The picture itself, as it was chosen, scaled down to fit a frame. */
  image: Blob;
  /** What it was called, so the screen can say what is hanging there. */
  name: string;
  addedAt: number;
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
export const DB_VERSION = 5;

export class ThesisDB extends Dexie {
  records!: Table<SealedRow, string>;
  files!: Table<SealedRow, string>;
  history!: Table<HistoryRow, number>;
  meta!: Table<MetaRow, string>;
  backups!: Table<BackupRow, string>;
  ledger!: Table<LedgerRow, number>;
  music!: Table<MusicRow, string>;
  portraits!: Table<PortraitRow, string>;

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
    // Version 5 adds the two portraits that hang in the entrance hall. They
    // are the one thing in this database that is NOT encrypted, and the
    // reason is plain: the hall is the sign-in screen, so a picture in it
    // has to be drawn before anybody has typed a passcode, and a key that
    // exists before the passcode is not a key. They never leave the device
    // and they are not in a backup. A face is not a result, and anyone who
    // can read this database can already see the phone it is on.
    this.version(5).stores({
      portraits: 'id',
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
