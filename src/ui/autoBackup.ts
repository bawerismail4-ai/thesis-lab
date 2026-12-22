// The automatic backup, as it runs in the app.
//
// Every few minutes, and whenever the app is unlocked, it asks one question:
// is there anything new since the last backup, and has enough time passed?
// If so it makes a backup, keeps it in the rolling store on the device, and —
// where the browser allows a folder to be chosen — writes a copy there too.
//
// It never asks the person anything and it never sends anything anywhere.

import { createBackup, backupFileName } from '../core/backup';
import { keepCopyQuietly } from '../core/backupStore';
import {
  deleteFromFolder,
  dueForAutoBackup,
  folderFileNames,
  folderFilesToPrune,
  folderPermission,
  rememberedFolder,
  writeToFolder,
} from '../core/folder';
import type { Vault } from '../core/vault';
import type { Prefs } from '../core/prefs';

export const AUTO_EVERY_HOURS = 6;

export interface AutoResult {
  ran: boolean;
  /** Why it did not run, for the status line. */
  why?: 'not-due' | 'locked' | 'no-folder-permission' | 'failed';
  savedTo?: string;
  error?: string;
}

/**
 * Run one round of the automatic backup. Safe to call often: it does nothing
 * unless a backup is actually due.
 */
export async function runAutoBackup(vault: Vault, prefs: Prefs, now = Date.now()): Promise<AutoResult> {
  if (!vault.unlocked) return { ran: false, why: 'locked' };
  const lastBackupAt = (await vault.getMeta<number>('lastBackupAt')) ?? null;
  if (!dueForAutoBackup({ lastBackupAt, lastChangeAt: vault.lastChangeAt(), everyHours: AUTO_EVERY_HOURS, now })) {
    return { ran: false, why: 'not-due' };
  }

  // The folder is optional: without one the backup is still kept on the device,
  // which already protects against a mistake, though not against losing it.
  const dir = await rememberedFolder(vault);
  let savedTo: string | undefined;
  if (dir) {
    if ((await folderPermission(dir)) !== 'granted') return { ran: false, why: 'no-folder-permission' };
  }

  try {
    const { bytes, info } = await createBackup(vault, now);
    if (dir) {
      const name = backupFileName(now).replace('.tlbackup', '-auto.tlbackup');
      await writeToFolder(dir, name, bytes);
      savedTo = name;
      const gone = folderFilesToPrune(await folderFileNames(dir), prefs.keepBackups);
      for (const g of gone) await deleteFromFolder(dir, g).catch(() => undefined);
    }
    await keepCopyQuietly(vault.db, bytes, info, 'auto', prefs.keepBackups, savedTo);
    await vault.setMeta('lastBackupAt', now);
    await vault.setMeta('lastAutoBackupAt', now);
    return { ran: true, savedTo };
  } catch (e) {
    return { ran: false, why: 'failed', error: (e as Error).message };
  }
}
