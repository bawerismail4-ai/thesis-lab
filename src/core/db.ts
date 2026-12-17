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

export class ThesisDB extends Dexie {
  records!: Table<SealedRow, string>;
  files!: Table<SealedRow, string>;
  history!: Table<HistoryRow, number>;
  meta!: Table<MetaRow, string>;

  constructor(name = 'thesis-lab') {
    super(name);
    this.version(1).stores({
      records: 'id',
      files: 'id',
      history: '++seq',
      meta: 'key',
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
