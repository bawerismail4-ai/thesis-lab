import { useEffect, useState } from 'react';
import { backupHasRecovery, passcodeFromBackupRecovery, restoreBackup, BackupError } from '../core/backup';
import { looksLikeRecoveryCode } from '../core/recovery';
import { DEFAULT_ITERATIONS } from '../core/crypto';
import { MIN_CHARS, MIN_WORDS } from '../core/passcode';
import { PasscodeMeter, SuggestPassphrase, passcodeRule, strength } from '../ui/PasscodeMeter';
import { dropAllDrafts } from '../ui/drafts';
import { pickFile } from '../ui/files';
import { vault } from '../ui/store';
import { keepStrong, roundsText } from '../ui/strengthen';
import { ensurePersistence } from '../ui/storageCheck';
import { finishedWhileAway } from '../core/timers';



// Wrong-passcode pauses survive closing and reopening the app.
const TRIES_KEY = 'thesis-lab-unlock-tries';
interface Tries {
  fails: number;
  waitUntil: number;
}
function readTries(): Tries {
  try {
    const t = JSON.parse(localStorage.getItem(TRIES_KEY) ?? '') as Tries;
    if (Number.isFinite(t.fails) && Number.isFinite(t.waitUntil)) return t;
  } catch {
    // nothing stored yet
  }
  return { fails: 0, waitUntil: 0 };
}
function saveTries(t: Tries) {
  try {
    if (t.fails === 0) localStorage.removeItem(TRIES_KEY);
    else localStorage.setItem(TRIES_KEY, JSON.stringify(t));
  } catch {
    // private mode: the pause then only lasts while the page is open
  }
}

/** Seconds to wait after a given number of wrong tries (none for the first four). */
export function pauseAfter(fails: number): number {
  return fails < 5 ? 0 : Math.min(300, 15 * 2 ** (fails - 5));
}

/** The two people who open this lab, and the face shown on each card. */
export const PEOPLE = {
  researcher: {
    name: 'Dr. Bawar',
    role: 'Researcher',
    face: 'lab/face-bawar.jpg',
    line: 'The notebook is yours. Everything opens, and everything can be written in.',
  },
  supervisor: {
    name: 'Dr. Huner',
    role: 'Supervisor',
    face: 'lab/face-huner.jpg',
    line: 'Everything opens for reading. Messages, meetings and tasks, and the supervision forms can be written in.',
  },
} as const;
export type Who = keyof typeof PEOPLE;

export function LockScreen() {
  const [mode, setMode] = useState<'loading' | 'setup' | 'unlock'>('loading');
  const [who, setWho] = useState<Who | null>(null);
  const [canSupervise, setCanSupervise] = useState(false);
  useEffect(() => {
    vault.isSetUp().then((s) => setMode(s ? 'unlock' : 'setup'));
    void (async () => {
      if (await vault.isSupervisorDevice()) {
        setCanSupervise(true);
        setWho('supervisor');
        return;
      }
      // Two doors only once there are two people: until Dr. Huner has been
      // given a passcode on this device, asking who is at the door would be a
      // question with one answer.
      if (await vault.supervisorAccess()) setCanSupervise(true);
      else setWho('researcher');
    })();
  }, []);
  return (
    <div className="lock">
      <div className="card">
        <img className="logo" src="icons/icon-192.png" alt="" />
        <h1 style={{ textAlign: 'center' }}>Bawar&rsquo;s Lab</h1>
        {mode === 'setup' && <Setup />}
        {mode === 'unlock' && !who && <Choose canSupervise={canSupervise} onPick={setWho} />}
        {mode === 'unlock' && who && (
          <Unlock who={who} onErased={() => setMode('setup')} onBack={canSupervise ? () => setWho(null) : undefined} />
        )}
      </div>
    </div>
  );
}

/** Who is at the door. */
function Choose({ canSupervise, onPick }: { canSupervise: boolean; onPick: (who: Who) => void }) {
  return (
    <>
      <p className="muted" style={{ textAlign: 'center' }}>Who is opening the lab?</p>
      <div className="who">
        {(['researcher', 'supervisor'] as Who[]).map((k) => {
          const p = PEOPLE[k];
          const off = k === 'supervisor' && !canSupervise;
          return (
            <button key={k} type="button" className="who-card" disabled={off} onClick={() => onPick(k)}>
              <img src={p.face} alt="" />
              <b>{p.name}</b>
              <small>{p.role}</small>
              {off && <small className="muted">No passcode yet. It is given in Settings.</small>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Unlock({ who, onErased, onBack }: { who: Who; onErased: () => void; onBack?: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [fails, setFails] = useState(() => readTries().fails);
  const [hasRecovery, setHasRecovery] = useState(false);
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  useEffect(() => {
    vault.hasRecovery().then(setHasRecovery);
  }, []);
  const [slow, setSlow] = useState(false);
  const [waitUntil, setWaitUntil] = useState(() => readTries().waitUntil);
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
    // The passcode is put through two million rounds on purpose. Measured on a
    // phone-sized context with the processor slowed six times, the whole
    // unlock is about 0.9 s, of which the key work is roughly 0.35 s. Under
    // 0.4 s nobody notices a wait; past it, silence looks like a hung app, so
    // say what is happening. The message goes away by itself when the
    // notebook opens and this screen is replaced.
    const tellThem = setTimeout(() => setSlow(true), 400);
    let ok = false;
    try {
      ok = who === 'supervisor' ? await vault.unlockAsSupervisor(pass) : await vault.unlock(pass);
    } catch (x) {
      clearTimeout(tellThem);
      setSlow(false);
      setBusy(false);
      setErr(`The passcode is right, but the data could not be opened: ${(x as Error).message}. Restore your latest backup.`);
      return;
    }
    clearTimeout(tellThem);
    setSlow(false);
    setBusy(false);
    if (ok) {
      saveTries({ fails: 0, waitUntil: 0 });
      if (who === 'researcher') void keepStrong(vault, pass);
      void ensurePersistence(vault);
      return;
    }
    const f = fails + 1;
    const until = pauseAfter(f) ? Date.now() + pauseAfter(f) * 1000 : 0;
    setFails(f);
    setWaitUntil(until);
    setNow(Date.now());
    saveTries({ fails: f, waitUntil: until });
    setPass('');
    setErr('Wrong passcode.');
  };

  const useRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeBusy(true);
    setCodeErr('');
    try {
      const found = await vault.unlockWithRecovery(code);
      if (found === null) {
        setCodeErr('That recovery key does not match this device. Check it letter by letter.');
      } else {
        saveTries({ fails: 0, waitUntil: 0 });
        void keepStrong(vault, found);
      }
    } catch (x) {
      setCodeErr(`Could not open: ${(x as Error).message}`);
    } finally {
      setCodeBusy(false);
    }
  };

  const erase = async () => {
    const typed = window.prompt(
      'This deletes ALL data on this device. It cannot be undone.\nYou can then restore a backup file.\n\nType ERASE to confirm.',
    );
    if (typed?.trim().toUpperCase() === 'ERASE') {
      await vault.eraseEverything();
      dropAllDrafts();
      saveTries({ fails: 0, waitUntil: 0 });
      onErased();
    }
  };

  return (
    <form onSubmit={submit}>
      <TimersFinished />
      <div className="who-you">
        <img src={PEOPLE[who].face} alt="" />
        <div>
          <b>{PEOPLE[who].name}</b>
          <small>{PEOPLE[who].role}</small>
        </div>
      </div>
      <p className="muted small" style={{ textAlign: 'center' }}>{PEOPLE[who].line}</p>
      <p className="muted" style={{ textAlign: 'center' }}>
        Enter {who === 'supervisor' ? 'the supervisor passcode' : 'your passcode'} to unlock.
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
      {onBack && (
        <button type="button" className="full" onClick={onBack}>
          Someone else
        </button>
      )}
      {slow && (
        <div className="working" role="status">
          <div className="working-bar" aria-hidden="true">
            <span />
          </div>
          <p className="small muted">
            Working out the key. Your passcode is put through {roundsText(DEFAULT_ITERATIONS)} rounds every time, which
            takes about a second on a phone — that slowness is what makes guessing it expensive.
          </p>
        </div>
      )}
      <details style={{ marginTop: '1.25rem' }}>
        <summary className="muted small">Forgot the passcode?</summary>
        {hasRecovery ? (
          <>
            <p className="small" style={{ marginTop: '0.5rem' }}>
              You made a recovery key and wrote it on paper. Type it here — capital letters, dashes and spaces do not
              matter.
            </p>
            <label className="field">
              <span className="lbl">Recovery key</span>
              <input
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                value={code}
                onChange={(ev) => setCode(ev.target.value)}
              />
            </label>
            {codeErr && <p style={{ color: 'var(--danger)' }}>{codeErr}</p>}
            <button
              type="button"
              className="primary full"
              disabled={codeBusy || !looksLikeRecoveryCode(code)}
              onClick={useRecovery}
            >
              {codeBusy ? 'Checking…' : 'Unlock with the recovery key'}
            </button>
          </>
        ) : (
          <p className="small" style={{ marginTop: '0.5rem' }}>
            The passcode cannot be recovered: that is what keeps your data safe. You can erase this device and restore
            your latest backup file (you will need the passcode that was used for that backup).
          </p>
        )}
        <p className="small muted" style={{ marginTop: '0.75rem' }}>
          Last resort: erase this device and start again from a backup file.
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
  const [weakAck, setWeakAck] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [restoreFile, setRestoreFile] = useState<Uint8Array | null>(null);
  const weak = p1.length > 0 && strength(p1, DEFAULT_ITERATIONS).score <= 1;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const rule = passcodeRule(p1);
    if (!rule.ok) return setErr(rule.reason);
    if (p1 !== p2) return setErr('The two passcodes are different.');
    if (!ack) return setErr('Please tick the box to confirm.');
    if (weak && !weakAck) return setErr('This passcode is easy to guess. Tick the second box, or choose a better one.');
    setBusy(true);
    setErr('');
    try {
      await vault.setup(p1);
      // First run: ask the browser to keep this app's data before anything is
      // written into it. The answer is shown in Settings either way.
      void ensurePersistence(vault);
    } catch (x) {
      setBusy(false);
      setErr(`Could not set up: ${(x as Error).message}`);
    }
  };

  if (restoreFile) return <RestoreOnNewDevice bytes={restoreFile} onCancel={() => setRestoreFile(null)} />;

  return (
    <form onSubmit={create}>
      <p className="muted">Welcome! Choose a passcode. It locks the app and encrypts everything you save on this device.</p>
      <label className="field">
        <span className="lbl">New passcode</span>
        <input
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          value={p1}
          onChange={(e) => setP1(e.target.value)}
        />
        <span className="help">
          At least {MIN_CHARS} characters, or {MIN_WORDS} ordinary words with spaces between them. Words win: they are
          easier to remember and harder to guess.
        </span>
      </label>
      <PasscodeMeter value={p1} />
      <SuggestPassphrase
        onPick={(phrase) => {
          setP1(phrase);
          setP2(phrase);
          setShow(true);
          setErr('');
        }}
      />
      <label className="check">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        <span className="small">Show it while I type (so I can copy it onto paper correctly)</span>
      </label>
      <label className="field">
        <span className="lbl">Type it again</span>
        <input
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          value={p2}
          onChange={(e) => setP2(e.target.value)}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
        <span className="small">I understand that if I forget this passcode, my data cannot be recovered.</span>
      </label>
      {weak && (
        <label className="check">
          <input type="checkbox" checked={weakAck} onChange={(e) => setWeakAck(e.target.checked)} />
          <span className="small">
            I understand this passcode is easy to guess, and I am choosing it anyway.
          </span>
        </label>
      )}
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
        Restore from backup file
      </button>
    </form>
  );
}

function RestoreOnNewDevice({ bytes, onCancel }: { bytes: Uint8Array; onCancel: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const hasRecovery = (() => {
    try {
      return backupHasRecovery(bytes);
    } catch {
      return false;
    }
  })();

  const useRecovery = async () => {
    setCodeErr('');
    setBusy(true);
    try {
      const found = await passcodeFromBackupRecovery(bytes, code);
      if (found === null) setCodeErr('That recovery key does not match this backup file.');
      else {
        setPass(found);
        setCodeErr('');
      }
    } finally {
      setBusy(false);
    }
  };
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await restoreBackup(vault, bytes, pass);
      dropAllDrafts();
      // A backup made before the rounds went up carries the old figure with
      // it, so the notebook is moved up again straight away.
      void keepStrong(vault, pass);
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
      {hasRecovery && (
        <details style={{ marginTop: '1.25rem' }}>
          <summary className="muted small">Forgot that passcode?</summary>
          <p className="small" style={{ marginTop: '0.5rem' }}>
            This backup was made while a recovery key existed. Type the key from your paper sheet and the passcode is
            filled in for you.
          </p>
          <label className="field">
            <span className="lbl">Recovery key</span>
            <input
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          {codeErr && <p style={{ color: 'var(--danger)' }}>{codeErr}</p>}
          <button type="button" disabled={busy || !looksLikeRecoveryCode(code)} onClick={useRecovery}>
            Use the recovery key
          </button>
        </details>
      )}
    </form>
  );
}

/**
 * "A timer has finished" on the lock screen.
 *
 * Only the end times are kept outside the encrypted store, never the names, so
 * this can say that something is due without saying what the experiment is.
 */
function TimersFinished() {
  const [n, setN] = useState(() => finishedWhileAway());
  useEffect(() => {
    const t = setInterval(() => setN(finishedWhileAway()), 5000);
    return () => clearInterval(t);
  }, []);
  if (n < 1) return null;
  return (
    <div className="banner warn" style={{ marginBottom: '0.75rem' }}>
      <div>
        <strong>
          ⏱ {n} timer{n === 1 ? '' : 's'} finished.
        </strong>
        <div className="small">Unlock to see which.</div>
      </div>
    </div>
  );
}
