import { useEffect, useState } from 'react';
import { newRecoveryCode } from '../core/recovery';
import { useBackupStatus } from '../ui/protection';
import { toast, vault } from '../ui/store';
import { timeAgo } from '../ui/components';
import { Icon } from '../ui/Icon';

/**
 * The recovery sheet: one page to print and keep with your thesis papers.
 *
 * It says, in plain words, what happens if the passcode is forgotten or the
 * laptop is lost, and leaves a box for the recovery key to be written in by
 * hand. When a key has just been made, the key is printed in the box instead.
 */

function Boxes({ code }: { code: string | null }) {
  const groups = (code ?? '____-____-____-____-____-____-____-____').split('-');
  return (
    <div className="sheet-key">
      {groups.map((g, i) => (
        <span key={i} className="sheet-key-group">
          {g}
        </span>
      ))}
    </div>
  );
}

export function RecoverySheet({ code, owner }: { code: string | null; owner?: string }) {
  const s = useBackupStatus();
  const today = new Date().toLocaleDateString();
  return (
    <div className="sheet">
      <h2>Thesis Lab — recovery sheet</h2>
      <p className="sheet-sub">
        Printed {today}
        {owner ? ` · ${owner}` : ''}
      </p>

      <h3>What this app does with your data</h3>
      <p>
        Everything you enter is encrypted on this device with your passcode and nothing is sent anywhere. There is no
        company account and no copy on a server. That is what keeps the work private — and it is also why nobody,
        including the person who wrote the app, can open it for you.
      </p>

      <h3>If you forget the passcode</h3>
      <p>
        Without the passcode the data cannot be read, by anyone, ever. There is no reset link. The only two ways back
        are the recovery key below, and a backup file whose passcode you still know.
      </p>

      <h3>Your recovery key</h3>
      <p className="small">
        Write it here if it is not printed. Capital letters; the dashes do not matter. Keep this sheet somewhere the
        laptop is not — a thesis folder, a drawer at home, with your supervisor.
      </p>
      <Boxes code={code} />
      <p className="small">
        Anyone holding this sheet can open the notebook on a device that has your data or one of your backup files.
        Treat it like a spare key to the lab.
      </p>

      <h3>If the device is lost or broken</h3>
      <ol>
        <li>Install Thesis Lab on the new device (open the web address and add it to the Home Screen).</li>
        <li>On the first screen choose “Restore from backup file”.</li>
        <li>Pick your most recent backup file and type the passcode that was in use when it was made.</li>
        <li>If you have forgotten that passcode, use the recovery key above on the same screen.</li>
      </ol>

      <h3>Where my backups are</h3>
      <div className="sheet-fill">
        <span />
        <span />
      </div>
      <p className="small">
        (Write where you keep them: which folder, which cloud drive, which USB stick.)
        {s.last ? ` Last backup when this sheet was printed: ${new Date(s.last).toLocaleString()} (${timeAgo(s.last)}).` : ' No backup had been made when this sheet was printed.'}
      </p>

      <h3>The passcode itself</h3>
      <p className="small">
        Do not write the passcode on this sheet. The recovery key is enough, and the sheet is safer without it.
      </p>
    </div>
  );
}

export function RecoveryPage() {
  const [has, setHas] = useState<boolean | null>(null);
  const [madeAt, setMadeAt] = useState<number | null>(null);
  const [owner, setOwner] = useState<string | undefined>();
  useEffect(() => {
    vault.recovery().then((r) => {
      setHas(r !== null);
      setMadeAt(r?.createdAt ?? null);
    });
    setOwner(vault.settings().author);
  }, []);
  return (
    <div>
      <h1 className="no-print">Recovery sheet</h1>
      <div className="card no-print">
        <p>
          Print this page and keep it with your thesis papers. It explains, for you or for anyone helping you, what to
          do if the passcode is forgotten or a device is lost.
        </p>
        {has === true && (
          <p className="small">
            A recovery key exists on this device{madeAt ? `, made ${timeAgo(madeAt)}` : ''}. The app cannot show it
            again — that is the point of it — so write the one from your first printout into the box, or make a new key
            in Settings.
          </p>
        )}
        {has === false && (
          <p className="small">
            No recovery key yet. You can still print the sheet, but a forgotten passcode would be final. Make one in{' '}
            <a href="#/settings">Settings → Security</a>.
          </p>
        )}
        <button className="primary" onClick={() => window.print()}>
          🖨️ Print this sheet
        </button>
      </div>
      <RecoverySheet code={null} owner={owner} />
    </div>
  );
}

/** Settings card: make, replace or remove the paper recovery key. */
export function RecoveryKeyCard() {
  const [has, setHas] = useState<boolean | null>(null);
  const [madeAt, setMadeAt] = useState<number | null>(null);
  const [step, setStep] = useState<'idle' | 'ask' | 'show'>('idle');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [kept, setKept] = useState(false);

  const reload = () =>
    vault.recovery().then((r) => {
      setHas(r !== null);
      setMadeAt(r?.createdAt ?? null);
    });
  useEffect(() => {
    reload();
  }, []);

  const begin = () => {
    setCode(newRecoveryCode());
    setTyped('');
    setPass('');
    setErr('');
    setKept(false);
    setStep('ask');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const ok = await vault.createRecovery(pass, code);
      if (!ok) setErr('That is not the current passcode.');
      else {
        setStep('show');
        await reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the recovery key? A forgotten passcode would then be final.')) return;
    await vault.clearRecovery();
    await reload();
    toast('Recovery key removed.');
  };

  if (step === 'show') {
    const typedOk = typed.replace(/[^0-9a-zA-Z]/g, '').toUpperCase() === code.replace(/-/g, '');
    return (
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
        <h3>Your recovery key</h3>
        <p className="small">
          Write it on paper now. It is shown <strong>once</strong>: the app keeps only a locked copy and cannot show it
          again.
        </p>
        <div className="sheet-key">
          {code.split('-').map((g, i) => (
            <span key={i} className="sheet-key-group">
              {g}
            </span>
          ))}
        </div>
        <label className="field">
          <span className="lbl">Type it back, to be sure it was copied correctly</span>
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} />
          <span className="small">
            I have written it down and will keep it away from this device.
          </span>
        </label>
        <div className="row">
          <button
            className="primary"
            disabled={!typedOk || !kept}
            onClick={() => {
              setStep('idle');
              setCode('');
              setTyped('');
              toast('Recovery key saved. Keep the paper safe.');
            }}
          >
            Done
          </button>
          <a className="btn" href="#/recovery">
            Open the printable sheet
          </a>
        </div>
        {!typedOk && typed.length > 0 && <p className="small muted">Not the same yet — check it letter by letter.</p>}
      </div>
    );
  }

  return (
    <div id="recovery-key" style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
      <h3><Icon glyph={"\u1f511"} label="Recovery key (on paper)" /> Recovery key (on paper)</h3>
      <p className="small">
        Without one, a forgotten passcode means the data is gone for good. A recovery key is a long code you write on
        paper; it opens this device, and any backup made after you create it, without the passcode.
      </p>
      {has === true ? (
        <>
          <p className="small">
            A recovery key is in use{madeAt ? `, made ${timeAgo(madeAt)}` : ''}. Changing your passcode cancels it, and
            you make a new one here.
          </p>
          <div className="row">
            <a className="btn" href="#/recovery">
              🖨️ Recovery sheet
            </a>
            <button onClick={begin}>Make a new key…</button>
            <button className="danger" onClick={remove}>
              Remove
            </button>
          </div>
        </>
      ) : (
        <div className="row">
          <button className="primary" onClick={begin}>
            Make a recovery key…
          </button>
          <a className="btn" href="#/recovery">
            🖨️ Recovery sheet
          </a>
        </div>
      )}
      {step === 'ask' && (
        <form onSubmit={save} style={{ marginTop: '0.75rem' }}>
          <label className="field">
            <span className="lbl">Your current passcode</span>
            <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
            <span className="help">Needed so the key can unlock it later.</span>
          </label>
          {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
          <div className="row">
            <button className="primary" disabled={busy || !pass}>
              {busy ? 'Making…' : 'Make the key'}
            </button>
            <button type="button" onClick={() => setStep('idle')}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
