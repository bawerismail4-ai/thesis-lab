import { useCallback, useEffect, useState } from 'react';
import { formatBytes } from '../ui/files';
import { storageFacts, type StorageFacts } from '../core/storage';
import { ensurePersistence, persistenceNote } from '../ui/storageCheck';
import { useSelfCheck } from '../ui/SelfCheckBar';
import { MIN_CHARS, MIN_WORDS } from '../core/passcode';
import { CHAT_WARNING, setChatEnabled } from '../ui/advanced';
import { useChatEnabled } from '../ui/useAdvanced';
import { live } from '../net/live';
import { PasscodeMeter, SuggestPassphrase, passcodeRule } from '../ui/PasscodeMeter';
import { toast, usePrefs, useVault, vault } from '../ui/store';
import { addMyFix, myFixes, myWords, removeMyFix } from '../ui/spell';
import { BackupStatusText } from './Backup';
import { RecoveryKeyCard } from './Recovery';
import { DEFAULT_ITERATIONS } from '../core/crypto';
import { roundsText } from '../ui/strengthen';

export function SettingsPage() {
  const { prefs, setPrefs } = usePrefs();
  return (
    <div>
      <h1>Settings</h1>

      <ThesisDetails />

      <div className="card">
        <h2>🎨 Appearance</h2>
        <label className="field">
          <span className="lbl">Theme</span>
          <select value={prefs.theme} onChange={(e) => setPrefs({ theme: e.target.value as typeof prefs.theme })}>
            <option value="system">Match this device</option>
            <option value="light">Light (Clean Lab)</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label className="field">
          <span className="lbl">Font</span>
          <select value={prefs.font} onChange={(e) => setPrefs({ font: e.target.value as typeof prefs.font })}>
            <option value="serif">Serif (Times-like) – thesis style</option>
            <option value="sans">Plain device font</option>
          </select>
          <span className="help">The serif font is built into the app, so it also works with no internet.</span>
        </label>
        <label className="field">
          <span className="lbl">Text size: {Math.round(prefs.fontScale * 100)} %</span>
          <input
            type="range"
            min={0.875}
            max={1.375}
            step={0.125}
            value={prefs.fontScale}
            onChange={(e) => setPrefs({ fontScale: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="card">
        <h2>🧤 Bench mode</h2>
        <p className="small muted">
          For working at the bench with gloves on: everything is bigger, the colours are stronger, the screen is kept
          awake, numbers can be typed on a keypad of big buttons, and an observation can be spoken instead of typed.
          Turn it on and off at any time with the 🧤 button at the top of the screen.
        </p>
        <label className="check">
          <input type="checkbox" checked={prefs.bench} onChange={(e) => setPrefs({ bench: e.target.checked })} />
          <span>Bench mode on</span>
        </label>
        <label className="check tall">
          <input
            type="checkbox"
            checked={prefs.benchNoLock}
            onChange={(e) => setPrefs({ benchNoLock: e.target.checked })}
          />
          <span>
            While bench mode is on, do not lock the app by itself
            <span className="help">
              Convenient with wet gloves, and less safe: anyone who picks up the device while bench mode is on can read
              everything. The app still locks when you press 🔒, and bench mode turns itself off at nothing — remember
              to leave it when you leave the bench.
            </span>
          </span>
        </label>
      </div>

      <div className="card">
        <h2>🔒 Security</h2>
        <label className="field">
          <span className="lbl">Lock automatically after</span>
          <select value={prefs.autoLockMinutes} onChange={(e) => setPrefs({ autoLockMinutes: Number(e.target.value) })}>
            {[1, 2, 5, 10, 15, 30, 60].map((m) => (
              <option key={m} value={m}>
                {m} minute{m > 1 ? 's' : ''} without use
              </option>
            ))}
          </select>
          <span className="help">The app also locks when it has been in the background for that long.</span>
        </label>
        <label className="check tall">
          <input
            type="checkbox"
            checked={prefs.lockWhenHidden}
            onChange={(e) => setPrefs({ lockWhenHidden: e.target.checked })}
          />
          <span>
            Lock the moment I leave the app
            <span className="help">
              The strictest setting: the passcode is asked for again as soon as you switch to another app, not after
              the minutes above.
            </span>
          </span>
        </label>
        <PasscodeStrength />
        <ChangePasscode />
        <RecoveryKeyCard />
      </div>

      <div className="card">
        <h2>🕶️ Privacy on screen</h2>
        <label className="check tall">
          <input
            type="checkbox"
            checked={prefs.privacyBlur}
            onChange={(e) => setPrefs({ privacyBlur: e.target.checked })}
          />
          <span>
            Hide the screen while the app is in the background
            <span className="help">
              When you switch to another app, the page is covered. The small picture your phone keeps for the app
              switcher then shows nothing that can be read.
            </span>
          </span>
        </label>
        <label className="check tall">
          <input type="checkbox" checked={prefs.panicLock} onChange={(e) => setPrefs({ panicLock: e.target.checked })} />
          <span>
            Show the panic button
            <span className="help">
              A red 🛑 button in the bottom left of every screen. One press locks the app at once and leaves the
              dashboard showing, so nobody reading over your shoulder sees where you were. On a keyboard, two presses
              of Escape do the same.
            </span>
          </span>
        </label>
      </div>

      <div className="card">
        <h2>💾 Backup reminder</h2>
        <p className="small">
          <BackupStatusText />
        </p>
        <label className="field">
          <span className="lbl">Remind me when the last backup is older than</span>
          <select value={prefs.backupReminderDays} onChange={(e) => setPrefs({ backupReminderDays: Number(e.target.value) })}>
            {[1, 3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d} day{d > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </label>
        <a className="btn" href="#/backup">
          Open backup
        </a>
      </div>

      <div className="card">
        <h2>📷 Photographs</h2>
        <p className="small muted">
          Every photograph is made smaller before it is stored: about 1600 pixels on the long side, which is roughly
          fifteen times smaller than the picture your phone takes and still clear enough to read a label or see a gel.
          A tiny copy is kept beside it so lists and entries can be drawn without loading whole pictures.
        </p>
        <label className="check tall">
          <input
            type="checkbox"
            checked={prefs.keepOriginals}
            onChange={(e) => setPrefs({ keepOriginals: e.target.checked })}
          />
          <span>
            Also keep the untouched picture from the camera
            <span className="help">
              For photographs that must be kept exactly as taken — a measurement read off a screen, anything that
              might be questioned later. It costs about ten times more space per photograph, and makes backups that
              much bigger and slower, so leave it off unless you need it. It applies to photographs taken from now on.
            </span>
          </span>
        </label>
      </div>

      <WritingHelp />

      <div className="card">
        <h2>⏳ Expiry warning</h2>
        <p className="small muted">
          Materials with an expiry date are shown on the dashboard this long before they run out.
        </p>
        <label className="field">
          <span className="lbl">Warn me</span>
          <select value={prefs.expiryWarnDays} onChange={(e) => setPrefs({ expiryWarnDays: Number(e.target.value) })}>
            {[7, 14, 30, 60, 90].map((d) => (
              <option key={d} value={d}>
                {d} days ahead
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="card">
        <h2>🗂 Sections &amp; templates</h2>
        <p className="small muted">Add, rename, reorder or remove sections and their fields.</p>
        <a className="btn" href="#/sections">
          Edit sections &amp; fields
        </a>
      </div>

      <AdvancedCard />
      <StorageInfo />
      <InstallHelp />

      <div className="card">
        <h2>ℹ️ About</h2>
        <p className="small">
          Thesis Lab {__APP_VERSION__}. Works offline. All data stays on this device, encrypted with your passcode (AES-GCM,
          256-bit). No cloud, no analytics, no AI. The app makes no internet connections at all unless you switch on
          the supervisor conversation under Advanced, and even then only your messages travel — never your data.
        </p>
        <a className="btn" href="#/whats-new">
          What changed, and which version this is
        </a>
      </div>
    </div>
  );
}

/** How hard this device makes guessing the passcode. Nothing to set, just to see. */
function PasscodeStrength() {
  const v = useVault();
  const [rounds, setRounds] = useState<number | null>(null);
  useEffect(() => {
    void v.iterations().then(setRounds);
  }, [v, v.version]);
  if (rounds === null) return null;
  const behind = rounds < DEFAULT_ITERATIONS;
  return (
    <p className="small muted">
      Guessing your passcode means doing <strong>{roundsText(rounds)}</strong> rounds of work for every single
      guess.{' '}
      {behind
        ? `This notebook is still on the old figure; it moves up to ${roundsText(DEFAULT_ITERATIONS)} the next time you unlock it.`
        : 'A long passcode of ordinary words is still the best protection there is.'}
    </p>
  );
}

function ChangePasscode() {
  const v = useVault();
  const [open, setOpen] = useState(false);
  const [old, setOld] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!open) return <button onClick={() => setOpen(true)}>Change passcode…</button>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const rule = passcodeRule(p1);
    if (!rule.ok) return setErr(rule.reason);
    if (p1 !== p2) return setErr('The new passcodes are different.');
    setBusy(true);
    const ok = await v.changePasscode(old, p1);
    setBusy(false);
    if (!ok) return setErr('The current passcode is wrong.');
    setOpen(false);
    setOld('');
    setP1('');
    setP2('');
    toast('Passcode changed. Make a new backup: older backups still open with the old passcode.');
  };
  return (
    <form onSubmit={submit} style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
      <label className="field">
        <span className="lbl">Current passcode</span>
        <input type="password" autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} />
      </label>
      <label className="field">
        <span className="lbl">New passcode</span>
        <input type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} />
        <span className="help">
          At least {MIN_CHARS} characters, or {MIN_WORDS} ordinary words with spaces between them.
        </span>
      </label>
      <PasscodeMeter value={p1} />
      <SuggestPassphrase
        onPick={(phrase) => {
          setP1(phrase);
          setP2(phrase);
          toast(`Suggested passphrase: ${phrase} — copy it onto paper before you save.`);
        }}
      />
      <label className="field">
        <span className="lbl">New passcode again</span>
        <input type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
      </label>
      {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
      <div className="row">
        <button className="primary" disabled={busy}>
          {busy ? 'Re-encrypting…' : 'Change passcode'}
        </button>
        <button type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** The one switch that can let anything off this device. */
function AdvancedCard() {
  const v = useVault();
  const on = useChatEnabled();
  const [open, setOpen] = useState(() => new URLSearchParams(location.hash.split('?')[1] ?? '').get('advanced') === '1');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) document.getElementById('advanced')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [open]);

  const flip = async (next: boolean) => {
    setBusy(true);
    try {
      await setChatEnabled(vault, next);
      if (!next) await live.turnOff();
      toast(
        next
          ? 'Supervisor conversation switched on for this device. Nothing is sent until you make a link inside it.'
          : 'Supervisor conversation switched off. Any link it had has been dropped.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card" id="advanced">
      <h2>⚙️ Advanced</h2>
      <p className="small muted">
        Things that are off until you ask for them. The switch below is remembered on this device only: it is not
        carried in a backup, so restoring your notebook onto another phone does not switch it on there.
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)}>Show advanced settings…</button>
      ) : (
        <>
          <h3>💬 Supervisor conversation</h3>
          <div className="banner warn">
            <div>{CHAT_WARNING}</div>
          </div>
          <p className="small">
            Currently: <strong>{on === null ? '…' : on ? 'switched on for this device' : 'switched off'}</strong>.
            {v.unlocked ? '' : ''}
          </p>
          {on ? (
            <button className="danger" disabled={busy} onClick={() => void flip(false)}>
              Switch it off and hide it
            </button>
          ) : (
            <button className="primary" disabled={busy} onClick={() => void flip(true)}>
              Switch it on
            </button>
          )}
        </>
      )}
    </div>
  );
}

function StorageInfo() {
  const [facts, setFacts] = useState<StorageFacts | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    setFacts(await storageFacts());
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const ask = async () => {
    setBusy(true);
    const state = await ensurePersistence(vault);
    await refresh();
    setBusy(false);
    toast(
      state === 'persisted'
        ? 'The browser has promised to keep your data on this device.'
        : 'The browser did not agree. Installing the app to the Home Screen usually helps.',
      { kind: state === 'persisted' ? 'ok' : 'error' },
    );
  };
  const note = facts ? persistenceNote(facts.persistence) : null;
  const word =
    facts?.persistence === 'persisted'
      ? 'Yes — the browser has promised to keep it'
      : facts?.persistence === 'not-persisted'
        ? 'No — the browser has not promised'
        : facts
          ? 'This browser will not say'
          : '…';
  return (
    <div className="card">
      <h2>📦 Storage on this device</h2>
      {facts?.usage != null && (
        <p className="small">
          Using {formatBytes(facts.usage)}
          {facts.quota ? ` of about ${formatBytes(facts.quota)} available` : ''}.
        </p>
      )}
      <p className="small">
        Kept safe from automatic clean-up: <strong>{word}</strong>
      </p>
      {note?.warning && (
        <div className={`banner ${facts?.persistence === 'not-persisted' ? 'warn' : ''}`} style={{ marginTop: '0.5rem' }}>
          <div className="small">{note.warning}</div>
        </div>
      )}
      {facts && facts.persistence !== 'persisted' && (
        <button onClick={ask} disabled={busy}>
          {busy ? 'Asking…' : 'Ask the browser again'}
        </button>
      )}
      <SelfCheckLine />
      <p className="small muted" style={{ marginTop: '0.75rem' }}>
        Browsers can delete the data of websites that are not installed or have not been opened for weeks
        (Safari on iPhone especially). Installing the app and saving a backup file every week is what makes
        your work safe — this promise is only a second line of defence.
      </p>
    </div>
  );
}

/** What the app found when it last looked itself over. */
function SelfCheckLine() {
  const report = useSelfCheck();
  if (!report) return null;
  const mark = report.level === 'ok' ? '✅' : report.level === 'notice' ? '🟠' : '🔴';
  return (
    <p className="small" style={{ marginTop: '0.5rem' }}>
      Check on opening: <strong>{mark} {report.headline}</strong>
      {report.advice ? ` ${report.advice}` : ''}
    </p>
  );
}

function InstallHelp() {
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
  return (
    <div className="card">
      <h2>📱 Install on your device</h2>
      {standalone ? (
        <p className="small">✅ The app is installed and running from your home screen.</p>
      ) : (
        <ul className="small" style={{ paddingLeft: '1.2rem', margin: 0 }}>
          <li>
            <strong>iPhone / iPad (Safari):</strong> tap the Share button (square with arrow) → “Add to Home Screen” → Add.
          </li>
          <li>
            <strong>Android (Chrome):</strong> tap ⋮ → “Install app” (or “Add to Home screen”).
          </li>
          <li>
            <strong>Laptop (Chrome / Edge):</strong> click the install icon at the right end of the address bar.
          </li>
        </ul>
      )}
      <p className="small muted">
        Once it is installed, walk down the <a href="#/device-check">device check</a>: the handful of things only a
        real phone can prove — that it works with no internet, that the camera and the timers behave, that a backup
        really opens again.
      </p>
      <a className="btn" href="#/device-check">
        Open the device check
      </a>
    </div>
  );
}

function ThesisDetails() {
  const v = useVault();
  const cur = v.settings();
  const [d, setD] = useState({
    thesisTitle: cur.thesisTitle ?? '',
    author: cur.author ?? '',
    supervisor: cur.supervisor ?? '',
    institution: cur.institution ?? '',
  });
  const dirty = (Object.keys(d) as (keyof typeof d)[]).some((k) => d[k] !== (cur[k] ?? ''));
  const field = (k: keyof typeof d, label: string) => (
    <label className="field">
      <span className="lbl">{label}</span>
      <input value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
    </label>
  );
  return (
    <div className="card">
      <h2>🎓 Thesis details</h2>
      <p className="small muted">Shown on the dashboard and on PDF reports.</p>
      {field('thesisTitle', 'Thesis title')}
      {field('author', 'Your name')}
      {field('supervisor', 'Supervisor')}
      {field('institution', 'University / department')}
      <button
        className="primary"
        disabled={!dirty}
        onClick={async () => {
          await v.saveSettings({ ...v.settings(), ...d });
          toast('Thesis details saved', { undo: true });
        }}
      >
        {dirty ? 'Save' : 'Saved'}
      </button>
    </div>
  );
}


/** Automatic correction and your own word list. */
function WritingHelp() {
  const { prefs, setPrefs } = usePrefs();
  const [fixes, setFixes] = useState<Record<string, string>>({});
  const [words, setWords] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const reload = () => {
    myFixes(vault).then(setFixes).catch(() => undefined);
    myWords(vault).then(setWords).catch(() => undefined);
  };
  useEffect(reload, []);

  const add = async () => {
    if (!from.trim() || !to.trim()) return;
    await addMyFix(vault, from.trim(), to.trim());
    setFrom('');
    setTo('');
    reload();
    toast('Correction added.');
  };

  return (
    <div className="card">
      <h2>✍️ Writing help</h2>
      <label className="check">
        <input type="checkbox" checked={prefs.autocorrect} onChange={(e) => setPrefs({ autocorrect: e.target.checked })} />
        <span>Correct my spelling automatically when I leave a box</span>
      </label>
      <p className="small muted">
        Common mistypings (including lab words such as “viscocity” or “poloxomer”), double spaces and missing
        capitals are fixed. Links, file names, batch codes and numbers are never touched, and every correction can be
        undone right under the box. For a full check, use <strong>🔤 Check spelling</strong> while editing an entry –
        it uses an English dictionary stored inside the app.
      </p>
      {Object.keys(fixes).length > 0 && (
        <>
          <h3>My corrections</h3>
          <ul className="list">
            {Object.entries(fixes).map(([bad, good]) => (
              <li key={bad}>
                <div className="item spread">
                  <span>
                    {bad} → <strong>{good}</strong>
                  </span>
                  <button
                    className="ghost small"
                    onClick={async () => {
                      await removeMyFix(vault, bad);
                      reload();
                    }}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <label className="field grow">
          <span className="lbl">When I type</span>
          <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="sumatriptane" />
        </label>
        <label className="field grow">
          <span className="lbl">write</span>
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="sumatriptan" />
        </label>
        <button onClick={add}>Add</button>
      </div>
      {words.length > 0 && (
        <p className="small muted">
          Words you told the checker to accept: {words.join(', ')}.
        </p>
      )}
    </div>
  );
}
