// The backup bar that sits on every screen.
//
// One tap saves an encrypted backup: on a phone that offers sharing it goes
// into the share sheet (Files, iCloud Drive, Mail, AirDrop); everywhere else
// it downloads. The bar is quiet for the first three days, amber to seven and
// red after that, so the colour alone says whether anything needs doing.
import { useState } from 'react';
import { backupBanner, BACKUP_DANGER_DAYS, BACKUP_WARN_DAYS } from '../core/storage';
import { useBackupStatus } from './protection';
import { oneTapBackup } from './shareBackup';
import { useVault } from './store';

export { BACKUP_DANGER_DAYS, BACKUP_WARN_DAYS };

export function BackupBar() {
  const v = useVault();
  const status = useBackupStatus();
  const [busy, setBusy] = useState(false);
  if (status.last === undefined) return null;
  const bar = backupBanner({ lastBackupAt: status.last, records: v.allUserRecords().length });
  if (bar.level === 'none') return null;

  const save = async () => {
    setBusy(true);
    try {
      await oneTapBackup();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`backup-bar ${bar.level}`} role={bar.alert ? 'alert' : undefined}>
      <span className="backup-bar-text">
        {bar.level === 'danger' ? '🔴' : bar.level === 'warn' ? '🟠' : '💾'} {bar.text}
      </span>
      <button className="small" onClick={save} disabled={busy}>
        {busy ? 'Saving…' : 'Back up now'}
      </button>
      <a className="small backup-bar-more" href="#/backup">
        More
      </a>
    </div>
  );
}
