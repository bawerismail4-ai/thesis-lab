// Saving a backup in one tap.
//
// The Backup page has a deliberate two-step flow (prepare, then save) because
// a phone will only open the share sheet from a fresh tap. This is the short
// way for the bar on every screen: it makes the file and hands it straight to
// whatever the device offers. If the share sheet refuses because the tap is no
// longer "fresh" enough, saveFile falls back to an ordinary download, which
// needs no such permission.
import { backupFileName, createBackup } from '../core/backup';
import { keepBackup } from '../core/backupStore';
import { loadPrefs } from '../core/prefs';
import { saveFile } from './files';
import { toast, vault } from './store';

export async function oneTapBackup(): Promise<'saved' | 'cancelled' | 'failed'> {
  try {
    const { bytes, info } = await createBackup(vault);
    const res = await saveFile(bytes, backupFileName(info.createdAt), 'application/octet-stream');
    if (res === 'cancelled') {
      toast('Backup not saved (cancelled).');
      return 'cancelled';
    }
    await vault.setMeta('lastBackupAt', info.createdAt);
    // A copy also stays on the device, so there is something to fall back on
    // even if the file never reached the place it was shared to.
    try {
      await keepBackup(vault.db, bytes, info, 'manual', loadPrefs().keepBackups);
    } catch {
      /* the device copy is a convenience; the saved file is the real backup */
    }
    toast(res === 'shared' ? 'Backup shared. Keep the file somewhere safe.' : 'Backup saved to your downloads.');
    return 'saved';
  } catch (e) {
    toast(`Could not make the backup: ${(e as Error).message}`, { kind: 'error' });
    return 'failed';
  }
}
