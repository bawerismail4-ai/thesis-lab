import { useEffect, useState } from 'react';
import { live } from '../net/live';
import { dropAllDrafts } from '../ui/drafts';
import { backupDate, backupFileName, createBackup, restoreBackup, BackupError } from '../core/backup';
import { formatBytes, pickFile, saveFile } from '../ui/files';
import { timeAgo } from '../ui/components';
import { toast, usePrefs, useVault, vault } from '../ui/store';
import { go } from '../ui/router';

export function useBackupStatus() {
  const v = useVault();
  const { prefs } = usePrefs();
  const [last, setLast] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    v.getMeta<number>('lastBackupAt').then((t) => setLast(t ?? null));
  }, [v, v.version]);
  const ageDays = last ? (Date.now() - last) / 86_400_000 : Infinity;
  const hasData = v.allUserRecords().length > 0;
  return {
    last,
    ageDays,
    overdue: last !== undefined && hasData && ageDays > prefs.backupReminderDays,
    reminderDays: prefs.backupReminderDays,
  };
}

export function BackupStatusText() {
  const s = useBackupStatus();
  if (s.last === undefined) return null;
  if (s.last === null) return <span>No backup made yet.</span>;
  return (
    <span>
      Last backup: <strong>{timeAgo(s.last)}</strong> ({new Date(s.last).toLocaleString()})
    </span>
  );
}

/** Step 2 of a backup: save the prepared file (a fresh tap, which phones require for sharing). */
async function saveBackup(bytes: Uint8Array, createdAt: number): Promise<boolean> {
  try {
    const res = await saveFile(bytes, backupFileName(createdAt), 'application/octet-stream');
    if (res === 'cancelled') {
      toast('Backup not saved (cancelled).');
      return false;
    }
    await vault.setMeta('lastBackupAt', createdAt);
    toast('Backup saved. Keep the file somewhere safe.');
    return true;
  } catch (e) {
    toast(`Could not save: ${(e as Error).message}`, { kind: 'error' });
    return false;
  }
}

export function BackupPage() {
  const s = useBackupStatus();
  const [busy, setBusy] = useState(false);
  const [restoreBytes, setRestoreBytes] = useState<Uint8Array | null>(null);
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [prepared, setPrepared] = useState<{ bytes: Uint8Array; createdAt: number; records: number; files: number } | null>(null);

  const prepare = async () => {
    setBusy(true);
    try {
      const { bytes, info } = await createBackup(vault);
      setPrepared({ bytes, ...info });
    } catch (e) {
      toast(`Backup failed: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const chooseFile = async () => {
    setErr('');
    const [f] = await pickFile();
    if (!f) return;
    const bytes = new Uint8Array(await f.arrayBuffer());
    try {
      backupDate(bytes);
      setRestoreBytes(bytes);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const doRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreBytes) return;
    if (!window.confirm('Restoring REPLACES all data on this device with the backup. Continue?')) return;
    setBusy(true);
    setErr('');
    try {
      const info = await restoreBackup(vault, restoreBytes, pass);
      dropAllDrafts();
      await live.restart(vault);
      toast(`Restored ${info.records} items and ${info.files} files.`);
      setRestoreBytes(null);
      setPass('');
      go('#/');
    } catch (x) {
      setErr(x instanceof BackupError ? x.message : `Restore failed: ${(x as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Backup</h1>
      {s.overdue && (
        <div className="banner warn">
          <div>Your last backup is older than {s.reminderDays} days. Make a new one now.</div>
        </div>
      )}
      <div className="card">
        <h2>💾 Make a backup</h2>
        <p>
          <BackupStatusText />
        </p>
        <p className="small muted">
          The backup is a single file, encrypted with your current passcode. It contains everything: entries, photos,
          files, sections, templates and change history. Keep it somewhere safe outside this device (Files / iCloud
          Drive / Google Drive, email it to yourself, or a USB stick).
        </p>
        {!prepared ? (
          <button className="primary" disabled={busy} onClick={prepare}>
            {busy ? 'Preparing…' : '1. Prepare backup'}
          </button>
        ) : (
          <div className="banner info">
            <div>
              Backup ready: {prepared.records} items, {prepared.files} files, {formatBytes(prepared.bytes.byteLength)}.
            </div>
            <button
              className="primary"
              onClick={async () => {
                if (await saveBackup(prepared.bytes, prepared.createdAt)) setPrepared(null);
              }}
            >
              2. Save backup file
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h2>📂 Restore a backup</h2>
        <p className="small muted">
          Use this to move your data to another device, or to go back to an earlier backup.{' '}
          <strong>All current data on this device is replaced.</strong> After restoring, this device uses the passcode
          of the backup.
        </p>
        {!restoreBytes ? (
          <button onClick={chooseFile}>Choose backup file…</button>
        ) : (
          <form onSubmit={doRestore}>
            <p>
              Backup from <strong>{new Date(backupDate(restoreBytes)).toLocaleString()}</strong> ({formatBytes(restoreBytes.byteLength)})
            </p>
            <label className="field">
              <span className="lbl">Passcode used for this backup</span>
              <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
            </label>
            <div className="row">
              <button className="primary" type="submit" disabled={busy || !pass}>
                {busy ? 'Restoring…' : 'Restore and replace'}
              </button>
              <button type="button" onClick={() => setRestoreBytes(null)} disabled={busy}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {err && <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{err}</p>}
      </div>
    </div>
  );
}
