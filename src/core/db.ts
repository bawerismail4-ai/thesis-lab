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
  /** How it was made: by hand, or by the automatic backup. */
  how: 'manual' | 'auto';
  /** Where a copy of it also went, if anywhere. */
  savedTo?: string;
}

export class ThesisDB extends Dexie {
  records!: Table<SealedRow, string>;
  files!: Table<SealedRow, string>;
  history!: Table<HistoryRow, number>;
  meta!: Table<MetaRow, string>;
  backups!: Table<BackupRow, string>;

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
