import { useCallback, useEffect, useState } from 'react';
import { live } from '../net/live';
import { dropAllDrafts } from '../ui/drafts';
import { backupDate, backupFileName, createBackup, restoreBackup, BackupError } from '../core/backup';
import {
  deleteKeptBackup,
  getKeptBackup,
  keepCopyQuietly,
  lastKeepSkip,
  listKeptBackups,
  verifyBackup,
  type KeptBackup,
  type VerifyReport,
} from '../core/backupStore';
import { chooseFolder, folderPermission, rememberFolder, rememberedFolder, supportsFolder } from '../core/folder';
import { AUTO_EVERY_HOURS, runAutoBackup } from '../ui/autoBackup';
import { formatBytes, pickFile, saveFile } from '../ui/files';
import { timeAgo } from '../ui/components';
import { toast, usePrefs, vault } from '../ui/store';
import { keepStrong } from '../ui/strengthen';
import { useBackupStatus } from '../ui/protection';
import { ProtectionCard } from '../ui/ProtectionCard';
import { MergeReview } from '../ui/MergeReview';
import { OpenExportCard } from '../ui/OpenExportCard';
import { go } from '../ui/router';
import { Icon } from '../ui/Icon';

export { useBackupStatus } from '../ui/protection';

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

// ---------------------------------------------------------------------------
// Automatic backup to a folder
// ---------------------------------------------------------------------------

function AutoBackupCard({ onChanged }: { onChanged: () => void }) {
  const { prefs, setPrefs } = usePrefs();
  const [folderName, setFolderName] = useState<string | null>(null);
  const [perm, setPerm] = useState<'granted' | 'prompt' | 'denied' | null>(null);
  const [lastAuto, setLastAuto] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const can = supportsFolder();

  const refresh = useCallback(async () => {
    const dir = await rememberedFolder(vault);
    setFolderName(dir?.name ?? null);
    setPerm(dir ? await folderPermission(dir) : null);
    setLastAuto((await vault.getMeta<number>('lastAutoBackupAt')) ?? null);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const pick = async () => {
    const dir = await chooseFolder();
    if (!dir) return;
    await rememberFolder(vault, dir);
    setPrefs({ autoBackup: true });
    await refresh();
    toast(`Backups will be written to “${dir.name}”.`);
  };

  const reconnect = async () => {
    const dir = await rememberedFolder(vault);
    if (!dir) return;
    const p = await folderPermission(dir, true);
    setPerm(p);
    if (p !== 'granted') toast('The browser did not give permission to that folder.', { kind: 'error' });
  };

  const forget = async () => {
    await rememberFolder(vault, null);
    setPrefs({ autoBackup: false });
    await refresh();
  };

  const runNow = async () => {
    setBusy(true);
    try {
      // Make one whether or not it is due, so the button always does something.
      await vault.setMeta('lastBackupAt', 0);
      const r = await runAutoBackup(vault, prefs);
      if (r.ran) toast(r.savedTo ? `Backup written to the folder as ${r.savedTo}.` : 'Backup kept on this device.');
      else if (r.why === 'no-folder-permission') toast('Reconnect the folder first.', { kind: 'error' });
      else toast(`Automatic backup did not run: ${r.error ?? r.why}`, { kind: 'error' });
      await refresh();
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  if (!can) {
    return (
      <div className="card">
        <h2><Icon glyph={"\u1f501"} label="Automatic backup" /> Automatic backup</h2>
        <p className="small muted">
          This browser cannot be given a folder to write into — that is a Chrome and Edge feature on a laptop, and
          Safari on iPhone does not have it. On this device the app still keeps the last {prefs.keepBackups} backups in
          the list below, and reminds you to save one out to Files or iCloud Drive with the button above.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2><Icon glyph={"\u1f501"} label="Automatic backup to a folder" /> Automatic backup to a folder</h2>
      {!folderName ? (
        <>
          <p className="small muted">
            Choose a folder once — Documents, a Dropbox or OneDrive folder, or a USB stick — and the app writes an
            encrypted backup there by itself, at most once every {AUTO_EVERY_HOURS} hours and only when something has
            changed. Nothing is sent over the internet: the file is written straight to that folder on this computer.
          </p>
          <button className="primary" onClick={pick}>
            Choose a backup folder…
          </button>
        </>
      ) : (
        <>
          <p>
            Writing to <strong>{folderName}</strong>{' '}
            <span className={`chip ${perm === 'granted' ? 'ok' : 'warn'}`}>
              {perm === 'granted' ? 'connected' : 'needs reconnecting'}
            </span>
          </p>
          {perm !== 'granted' && (
            <p className="small muted">
              Browsers forget folder permission when the tab closes. One tap gives it back; nothing is lost in the
              meantime because the backups are also kept on the device.
            </p>
          )}
          <p className="small muted">
            {lastAuto ? `Last automatic backup: ${timeAgo(lastAuto)}.` : 'No automatic backup has run yet.'} Keeping the
            last {prefs.keepBackups} and one from each of the last two weeks.
          </p>
          <label className="field">
            <span className="lbl">Keep this many recent backups</span>
            <input
              type="number"
              min={2}
              max={30}
              value={prefs.keepBackups}
              onChange={(e) => setPrefs({ keepBackups: Math.min(30, Math.max(2, Number(e.target.value) || 5)) })}
              style={{ maxWidth: '6rem' }}
            />
          </label>
          <div className="row">
            {perm !== 'granted' && (
              <button className="primary" onClick={reconnect}>
                Reconnect the folder
              </button>
            )}
            <button onClick={runNow} disabled={busy || perm !== 'granted'}>
              {busy ? 'Writing…' : 'Back up to the folder now'}
            </button>
            <button onClick={pick}>Change folder…</button>
            <button className="danger" onClick={forget}>
              Stop using a folder
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The backups kept on this device
// ---------------------------------------------------------------------------

function KeptBackupsCard({ reloadKey, onRestore }: { reloadKey: number; onRestore: (bytes: Uint8Array) => void }) {
  const [list, setList] = useState<KeptBackup[] | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [pass, setPass] = useState('');
  const [report, setReport] = useState<{ id: string; report?: VerifyReport; error?: string } | null>(null);

  useEffect(() => {
    void listKeptBackups(vault.db).then(setList);
  }, [reloadKey]);

  const reload = () => void listKeptBackups(vault.db).then(setList);

  const check = async (id: string) => {
    const bytes = await getKeptBackup(vault.db, id);
    if (!bytes) return;
    try {
      setReport({ id, report: await verifyBackup(bytes, pass) });
    } catch (e) {
      setReport({ id, error: e instanceof BackupError ? e.message : (e as Error).message });
    }
  };

  if (!list) return null;

  return (
    <div className="card">
      <h2><Icon glyph={"\u1f5c2\ufe0f"} label="Backups kept on this device" /> Backups kept on this device</h2>
      {list.length === 0 ? (
        <p className="small muted">
          None yet. Every backup you make is also kept here, so you can go back to an earlier one if something is
          deleted by mistake. They are encrypted with the passcode that was in use when each was made.
        </p>
      ) : (
        <>
          <p className="small muted">
            These are copies kept inside the app, which protects against a mistake but not against losing the device.
            Save at least one out to Files, a cloud folder or a USB stick as well.
          </p>
          <ul className="list">
            {list.map((b) => (
              <li key={b.id}>
                <div>
                  <strong>{new Date(b.createdAt).toLocaleString()}</strong>{' '}
                  <span className="chip">
                    {b.how === 'auto' ? 'automatic' : b.how === 'safety' ? 'safety copy' : 'by hand'}
                  </span>
                  <div className="small muted">
                    {b.records} entries · {b.files} files · {formatBytes(b.size)} · {timeAgo(b.createdAt)}
                    {b.savedTo ? ` · also written to the folder as ${b.savedTo}` : ''}
                  </div>
                </div>
                <div className="row" style={{ marginTop: '0.4rem' }}>
                  <button
                    onClick={() => {
                      setChecking(b.id);
                      setReport(null);
                      setPass('');
                    }}
                  >
                    Verify…
                  </button>
                  <button
                    onClick={async () => {
                      const bytes = await getKeptBackup(vault.db, b.id);
                      if (bytes) await saveFile(bytes, backupFileName(b.createdAt), 'application/octet-stream');
                    }}
                  >
                    Save a copy out
                  </button>
                  <button
                    onClick={async () => {
                      const bytes = await getKeptBackup(vault.db, b.id);
                      if (bytes) onRestore(bytes);
                    }}
                  >
                    Use for restore
                  </button>
                  <button
                    className="danger"
                    onClick={async () => {
                      if (!window.confirm('Delete this kept backup? The others are not affected.')) return;
                      await deleteKeptBackup(vault.db, b.id);
                      reload();
                    }}
                  >
                    Delete
                  </button>
                </div>
                {checking === b.id && (
                  <form
                    className="banner info"
                    style={{ marginTop: '0.5rem' }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void check(b.id);
                    }}
                  >
                    <div style={{ flex: '1 1 14rem' }}>
                      <label className="field" style={{ margin: 0 }}>
                        <span className="lbl">Passcode that was in use for this backup</span>
                        <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
                      </label>
                      <p className="small muted" style={{ margin: '0.35rem 0 0' }}>
                        Verifying opens the backup and checks it from end to end. Nothing on this device is changed.
                      </p>
                    </div>
                    <button className="primary" type="submit" disabled={!pass}>
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChecking(null);
                        setReport(null);
                      }}
                    >
                      Close
                    </button>
                  </form>
                )}
                {report?.id === b.id && (
                  <div
                    className={`banner ${report.error || !report.report?.ok ? 'warn' : 'ok'}`}
                    style={{ marginTop: '0.5rem' }}
                  >
                    {report.error ? (
                      <div>✗ {report.error}</div>
                    ) : (
                      <div>
                        {report.report!.ok
                          ? '✓ This backup opens correctly and everything in it hangs together.'
                          : '⚠ This backup opens, but something is not right.'}
                        <div className="small">
                          {report.report!.records} entries in {report.report!.sections} sections, {report.report!.files}{' '}
                          photos and files, {formatBytes(report.report!.bytes)}.
                        </div>
                        {report.report!.perSection.length > 0 && (
                          <div className="small muted">
                            {report
                              .report!.perSection.slice(0, 6)
                              .map((x) => `${x.name}: ${x.count}`)
                              .join(' · ')}
                          </div>
                        )}
                        {report.report!.problems.map((p) => (
                          <div className="small" key={p}>
                            • {p}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function BackupPage() {
  const s = useBackupStatus();
  const { prefs } = usePrefs();
  const [busy, setBusy] = useState(false);
  const [restoreBytes, setRestoreBytes] = useState<Uint8Array | null>(null);
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [mode, setMode] = useState<'ask' | 'merge' | 'replace'>('ask');
  const [stage, setStage] = useState('');
  const [prepared, setPrepared] = useState<{
    bytes: Uint8Array;
    createdAt: number;
    records: number;
    files: number;
  } | null>(null);

  const prepare = async () => {
    setBusy(true);
    setStage('Starting');
    try {
      const { bytes, info } = await createBackup(vault, Date.now(), (st) =>
        setStage(st.total ? `${st.what} (${st.done} of ${st.total})` : st.what),
      );
      setStage('Keeping a copy on this device');
      // Keep a copy on the device straight away: if the save is cancelled, or
      // the phone's Share sheet goes wrong, the copy is still here.
      //
      // This must never hold up the file the user is waiting for. A very large
      // copy can take a long time to write, or stall altogether, so the wait
      // is capped: past it the backup is handed over anyway and the user is
      // told that the extra copy was skipped.
      const kept = await keepCopyQuietly(vault.db, bytes, info, 'manual', prefs.keepBackups);
      setReloadKey((n) => n + 1);
      setPrepared({ bytes, ...info });
      if (kept === 'slow') {
        toast(
          'Your backup is ready. Keeping an extra copy on this device was taking too long, so it was left out — save the file now.',
          { kind: 'error' },
        );
      } else if (kept === 'failed') {
        toast('Your backup is ready, but no extra copy could be kept on this device. Save the file now.', {
          kind: 'error',
        });
      } else if (kept === 'skipped') {
        toast(lastKeepSkip() ?? 'Your backup is ready. No extra copy was kept on this device.', { kind: 'error' });
      }
    } catch (e) {
      toast(`Backup failed: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
      setStage('');
    }
  };

  const chooseBackupFile = async () => {
    setErr('');
    const [f] = await pickFile();
    if (!f) return;
    const bytes = new Uint8Array(await f.arrayBuffer());
    try {
      backupDate(bytes);
      setMode('ask');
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
      await keepStrong(vault, pass);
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
      <ProtectionCard />
      {s.overdue && (
        <div className="banner warn">
          <div>Your last backup is older than {s.reminderDays} days. Make a new one now.</div>
        </div>
      )}
      <div className="card">
        <h2><Icon glyph={"\u1f4be"} label="Make a backup" /> Make a backup</h2>
        <p>
          <BackupStatusText />
        </p>
        <p className="small muted">
          The backup is a single file, encrypted with your current passcode. It contains everything: entries, photos,
          files, sections, templates and change history. Keep it somewhere safe outside this device (Files / iCloud
          Drive / Google Drive, email it to yourself, or a USB stick).
        </p>
        {!prepared ? (
          <>
            <button className="primary" disabled={busy} onClick={prepare}>
              {busy ? 'Preparing…' : '1. Prepare backup'}
            </button>
            {busy && stage && (
              <p className="small muted" role="status" style={{ marginTop: '0.4rem' }}>
                {stage}… A notebook full of photographs takes a while; leave this screen open.
              </p>
            )}
          </>
        ) : (
          <div className="banner info">
            <div>
              Backup ready: {prepared.records} items, {prepared.files} files, {formatBytes(prepared.bytes.byteLength)}. A
              copy is already kept on this device.
            </div>
            <button
              className="primary"
              onClick={async () => {
                if (await saveBackup(prepared.bytes, prepared.createdAt)) {
                  setPrepared(null);
                  setReloadKey((n) => n + 1);
                }
              }}
            >
              2. Save backup file
            </button>
          </div>
        )}
      </div>

      <AutoBackupCard onChanged={() => setReloadKey((n) => n + 1)} />

      <OpenExportCard />

      <KeptBackupsCard
        reloadKey={reloadKey}
        onRestore={(bytes) => {
          setErr('');
          setMode('ask');
          setRestoreBytes(bytes);
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        }}
      />

      <div className="card">
        <h2><Icon glyph={"\u1f4c2"} label="Restore from a backup" /> Restore from a backup</h2>
        <p className="small muted">
          Two ways to use a backup. <strong>Add what is missing</strong> brings in entries this device does not have
          and leaves everything else alone — use this to put the phone’s work and the laptop’s work together.{' '}
          <strong>Replace everything</strong> wipes this device and puts the backup in its place — use this on a new
          or emptied device.
        </p>
        {!restoreBytes ? (
          <button onClick={chooseBackupFile}>Choose backup file…</button>
        ) : (
          <>
            <p>
              Backup from <strong>{new Date(backupDate(restoreBytes)).toLocaleString()}</strong> (
              {formatBytes(restoreBytes.byteLength)})
            </p>
            {mode === 'ask' && (
              <div className="row">
                <button className="primary" onClick={() => setMode('merge')}>
                  Add what is missing (recommended)
                </button>
                <button onClick={() => setMode('replace')}>Replace everything…</button>
                <button onClick={() => setRestoreBytes(null)}>Cancel</button>
              </div>
            )}
            {mode === 'merge' && (
              <MergeReview
                bytes={restoreBytes}
                onCancel={() => {
                  setRestoreBytes(null);
                  setMode('ask');
                  setReloadKey((n) => n + 1);
                }}
              />
            )}
            {mode === 'replace' && (
              <form onSubmit={doRestore}>
                <div className="banner warn">
                  <div>
                    <strong>All current data on this device is replaced.</strong> Anything entered here since the
                    backup was made is lost. After restoring, this device uses the passcode of the backup.
                  </div>
                </div>
                <label className="field">
                  <span className="lbl">Passcode used for this backup</span>
                  <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
                </label>
                <div className="row">
                  <button className="primary" type="submit" disabled={busy || !pass}>
                    {busy ? 'Restoring…' : 'Restore and replace'}
                  </button>
                  <button type="button" onClick={() => setMode('ask')} disabled={busy}>
                    Back
                  </button>
                </div>
              </form>
            )}
          </>
        )}
        {err && <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{err}</p>}
      </div>
    </div>
  );
}
