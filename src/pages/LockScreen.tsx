import { useEffect, useState } from 'react';
import { restoreBackup, BackupError } from '../core/backup';
import { pickFile } from '../ui/files';
import { vault } from '../ui/store';

const MIN_LEN = 6;

export function LockScreen() {
  const [mode, setMode] = useState<'loading' | 'setup' | 'unlock'>('loading');
  useEffect(() => {
    vault.isSetUp().then((s) => setMode(s ? 'unlock' : 'setup'));
  }, []);
  return (
    <div className="lock">
      <div className="card">
        <img className="logo" src="icons/icon-192.png" alt="" />
        <h1 style={{ textAlign: 'center' }}>Thesis Lab</h1>
        {mode === 'setup' && <Setup />}
        {mode === 'unlock' && <Unlock onErased={() => setMode('setup')} />}
      </div>
    </div>
  );
}

function Unlock({ onErased }: { onErased: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [fails, setFails] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (waitUntil <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [waitUntil]);
  const waiting = waitUntil > now;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pass || busy || waiting) return;
    setBusy(true);
    setErr('');
    const ok = await vault.unlock(pass);
    setBusy(false);
    if (!ok) {
      const f = fails + 1;
      setFails(f);
      setPass('');
      setErr('Wrong passcode.');
      if (f >= 5) {
        setWaitUntil(Date.now() + Math.min(300, 15 * 2 ** (f - 5)) * 1000);
        setNow(Date.now());
      }
    }
  };

  const erase = async () => {
    const typed = window.prompt(
      'This deletes ALL data on this device. It cannot be undone.\nYou can then restore a backup file.\n\nType ERASE to confirm.',
    );
    if (typed?.trim().toUpperCase() === 'ERASE') {
      await vault.eraseEverything();
      onErased();
    }
  };

  return (
    <form onSubmit={submit}>
      <p className="muted" style={{ textAlign: 'center' }}>
        Enter your passcode to unlock.
      </p>
      <label className="field">
        <span className="lbl">Passcode</span>
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          disabled={waiting}
        />
      </label>
      {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
      {waiting && <p className="muted">Too many attempts. Try again in {Math.ceil((waitUntil - now) / 1000)} s.</p>}
      <button className="primary full" type="submit" disabled={busy || waiting || !pass}>
        {busy ? 'Unlocking…' : 'Unlock'}
      </button>
      <details style={{ marginTop: '1.25rem' }}>
        <summary className="muted small">Forgot the passcode?</summary>
        <p className="small" style={{ marginTop: '0.5rem' }}>
          The passcode cannot be recovered: that is what keeps your data safe. You can erase this device and restore your
          latest backup file (you will need the passcode that was used for that backup).
        </p>
        <button type="button" className="danger" onClick={erase}>
          Erase this device…
        </button>
      </details>
    </form>
  );
}

function Setup() {
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [restoreFile, setRestoreFile] = useState<Uint8Array | null>(null);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (p1.length < MIN_LEN) return setErr(`Use at least ${MIN_LEN} characters.`);
    if (p1 !== p2) return setErr('The two passcodes are different.');
    if (!ack) return setErr('Please tick the box to confirm.');
    setBusy(true);
    await vault.setup(p1);
  };

  if (restoreFile) return <RestoreOnNewDevice bytes={restoreFile} onCancel={() => setRestoreFile(null)} />;

  return (
    <form onSubmit={create}>
      <p className="muted">Welcome! Choose a passcode. It locks the app and encrypts everything you save on this device.</p>
      <label className="field">
        <span className="lbl">New passcode</span>
        <input type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} />
        <span className="help">At least {MIN_LEN} characters. Longer is safer.</span>
      </label>
      <label className="field">
        <span className="lbl">Type it again</span>
        <input type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
        <span className="small">I understand that if I forget this passcode, my data cannot be recovered.</span>
      </label>
      {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
      <button className="primary full" type="submit" disabled={busy}>
        {busy ? 'Setting up…' : 'Create passcode'}
      </button>
      <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '1.25rem 0' }} />
      <p className="small muted">Moving from another device? Restore a backup file instead.</p>
      <button
        type="button"
        className="full"
        onClick={async () => {
          const [f] = await pickFile();
          if (f) setRestoreFile(new Uint8Array(await f.arrayBuffer()));
        }}
      >
        📂 Restore from backup file
      </button>
    </form>
  );
}

function RestoreOnNewDevice({ bytes, onCancel }: { bytes: Uint8Array; onCancel: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await restoreBackup(vault, bytes, pass);
    } catch (x) {
      setErr(x instanceof BackupError ? x.message : `Restore failed: ${(x as Error).message}`);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={go}>
      <p>Enter the passcode that was used when this backup was made. It becomes the passcode on this device.</p>
      <label className="field">
        <span className="lbl">Backup passcode</span>
        <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} />
      </label>
      {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={busy || !pass}>
          {busy ? 'Restoring…' : 'Restore'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy}>
          Back
        </button>
      </div>
    </form>
  );
}
