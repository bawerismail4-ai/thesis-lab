import { useEffect, useState } from 'react';
import { Hall360, type HallSpot } from '../ui/Hall360';
import { CampusMap, readWingLabels, writeWingLabels } from '../ui/CampusMap';
import { usePictures, usePortraits } from '../ui/usePortraits';
import { usePrefs } from '../ui/store';
import { go } from '../ui/router';
import { HALL_DOORS as DOORS } from '../lab/hall';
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

/**
 * The two people who open this lab, and the door each one comes in by.
 *
 * There is nobody in this app. There were two drawn faces here, one on each
 * card, and they are gone: an app that nobody else can see does not need to
 * put a likeness of anyone on its first screen, and a drawing of a person is
 * still a person standing in a laboratory that is meant to be empty. The
 * door tells you whose it is, which is all that was ever needed.
 */
export const PEOPLE = {
  researcher: {
    name: 'Dr. Bawar',
    role: 'Researcher',
    door: 'left',
    line: 'The notebook is yours. Everything opens, and everything can be written in.',
  },
  supervisor: {
    name: 'Dr. Huner',
    role: 'Supervisor',
    door: 'right',
    line: 'Everything opens for reading. Messages, meetings and tasks, and the supervision forms can be written in.',
  },
} as const;
export type Who = keyof typeof PEOPLE;

/**
 * Whether this page has already let somebody in.
 *
 * Unlocking walks you into the hall - but only the first time the app is
 * opened. The app also locks itself after a while of not being touched, and
 * being thrown back to the front door in the middle of writing up a batch,
 * losing the screen you were on, would be a punishment rather than a
 * welcome. A page load is a fresh arrival; a re-unlock is not.
 */
let arrived = false;


export function LockScreen() {
  const [mode, setMode] = useState<'loading' | 'setup' | 'unlock'>('loading');
  const [who, setWho] = useState<Who | null>(null);
  const [canSupervise, setCanSupervise] = useState(false);
  /** The door that was actually touched, as opposed to the one assumed. */
  const [picked, setPicked] = useState<Who | null>(null);
  /**
   * Whether you have walked in yet.
   *
   * The app opens outside, on the campus, and you go in through the
   * entrance - a house is entered from the outside, not stepped into. Once
   * you are in the hall you stay there: going back out to the garden every
   * time a passcode is mistyped would be a punishment, not a view.
   */
  const [inside, setInside] = useState(readInside);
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
  // The doors themselves, where they actually are on the wall. Touching one
  // is how you say who you are - which is the whole reason the hall has two.
  //
  // Both are shown whenever the app is locked, even though on a device with
  // only one person the passcode box is already waiting: a door you cannot
  // touch is a picture of a door, and this hall was asked for so that
  // signing in means walking up to your own. It costs nothing - the box is
  // already there, so touching the door is a choice, not an extra step.
  const pictures = usePictures();

  // You arrive outside, the way you arrive at a building: the whole campus
  // in front of you, then the door, then your own door. Standing in the
  // entrance before you have walked up to it was the wrong way round.
  if (!inside) return <Arrive onIn={() => setInside(true)} />;

  const spots: HallSpot[] =
    mode === 'unlock'
      ? (['researcher', 'supervisor'] as Who[]).map((k) => ({
          id: k,
          ...DOORS[k],
          label: PEOPLE[k].role,
          disabled: k === 'supervisor' && !canSupervise,
        }))
      : [];

  return (
    <Hall360
      base={`${import.meta.env.BASE_URL}hall/`}
      // Looking a little up: the name over each door is eleven metres up a
      // twenty-four metre wall, and level with the floor it sits right on
      // the top edge of the picture.
      pitch0={17}
      spots={spots}
      pictures={pictures}
      onPick={(id) => {
        setWho(id as Who);
        setPicked(id as Who);
      }}
      look={picked ? DOORS[picked] : null}
    >
      <div className="lock on-hall">
        <div className="card">
          <h1 style={{ textAlign: 'center' }}>Bawar&rsquo;s Lab</h1>
          <p className="muted small" style={{ textAlign: 'center', marginTop: '-0.3rem' }}>
            You are in the entrance. Drag to look around, or touch your door.
          </p>
          {mode === 'setup' && <Setup />}
          {mode === 'unlock' && !who && <Choose canSupervise={canSupervise} onPick={setWho} />}
          {mode === 'unlock' && who && (
            <Unlock
              who={who}
              onErased={() => setMode('setup')}
              onBack={
                canSupervise
                  ? () => {
                      setWho(null);
                      setPicked(null);
                    }
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </Hall360>
  );
}

/**
 * Whether you have already walked in.
 *
 * Opening the app puts you outside, on the campus, the way you arrive at a
 * building. Refreshing the page in a tab you already came in by does not:
 * you did not leave, so you should not be back on the lawn. That is what
 * session storage is - it lasts as long as the tab and no longer - and it
 * is also how a test, or anyone who would rather skip the walk, can start
 * at the door.
 */
const INSIDE_KEY = 'thesis-lab-inside';

function readInside(): boolean {
  try {
    return sessionStorage.getItem(INSIDE_KEY) === '1';
  } catch {
    // A browser with storage switched off: you simply arrive outside, which
    // is where the app means to start anyway.
    return false;
  }
}

function keepInside() {
  try {
    sessionStorage.setItem(INSIDE_KEY, '1');
  } catch {
    // As above. The screen still works; a refresh just walks you in again.
  }
}

/**
 * Outside, before you go in.
 *
 * The whole campus is the structural formula of the drug, and it is the
 * first thing the app shows: you walk up to a building before you are
 * standing in its entrance. Nothing here needs the notebook open, so it is
 * drawn with the passcode still untyped - one picture, already on the
 * device, and a way in.
 */
function Arrive({ onIn }: { onIn: () => void }) {
  const [sky, setSky] = useState<'day' | 'dusk' | 'night'>('dusk');
  const [ready, setReady] = useState(false);
  const [wings, setWings] = useState(readWingLabels);

  const walkIn = () => {
    keepInside();
    onIn();
  };

  return (
    <div className="arrive">
      {/*
        The campus you can actually move in.

        This used to be one <img>, nailed to the screen. It is the first
        thing the app ever shows, full width, and it did not move - which
        on an iPad is indistinguishable from an app that has frozen. It is
        the same component the Outside page uses now, so pinching, dragging
        and the zoom buttons all work here, before anything is unlocked.

        No pins: there is nothing to open until you are in. The wing names
        are offered, because knowing which arm of the molecule is which is
        the one thing worth reading from the doorstep.
      */}
      <CampusMap
        sky={sky}
        fill
        wings={wings}
        onReady={() => setReady(true)}
        label="The campus from the air, before you go in. Drag to move, pinch or use the buttons to zoom."
      >
        <button
          type="button"
          className={`btn small arrive-names${wings ? ' primary' : ''}`}
          aria-pressed={wings}
          onClick={() => {
            setWings(!wings);
            writeWingLabels(!wings);
          }}
        >
          {wings ? 'Hide the names' : 'Name the wings'}
        </button>
      </CampusMap>
      <div className="arrive-over">
        <div className="arrive-card">
          <h1>Bawar&rsquo;s Lab</h1>
          <p className="muted small">
            The plan of this site is the structural formula of sumatriptan succinate, drawn to scale and then built.
            The entrance is at the core, between the two wings.
          </p>
          {/*
            Never disabled. The picture is over half a megabyte, and on a
            slow connection the first visit would otherwise be a black
            screen with a dead button on it - which reads as broken rather
            than as loading. The way in is open from the first moment; the
            line below says what is still coming.
          */}
          <button type="button" className="btn primary arrive-in" onClick={walkIn}>
            Go in
          </button>
          {!ready && <p className="small muted arrive-wait">Bringing the campus into view…</p>}
          <div className="arrive-sky">
            {(['day', 'dusk', 'night'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`btn small ${sky === k ? 'primary' : ''}`}
                onClick={() => setSky(k)}
              >
                {k === 'day' ? 'Day' : k === 'dusk' ? 'Dusk' : 'Night'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Who is at the door. */
/**
 * The face on a door card: the picture hanging in that frame, or nothing.
 *
 * There used to be a drawn door here, and before that a drawn face. Neither
 * is wanted: what belongs above a door is the person whose door it is, and
 * if no picture has been chosen yet then the name does the job on its own
 * rather than a shape standing in for one.
 */
function Face({ who, small }: { who: Who; small?: boolean }) {
  const { urls } = usePortraits();
  const src = urls[who];
  if (!src) return null;
  return <img className={`who-face${small ? ' small' : ''}`} src={src} alt="" draggable={false} />;
}

function Choose({ canSupervise, onPick }: { canSupervise: boolean; onPick: (who: Who) => void }) {
  return (
    <>
      <p className="muted" style={{ textAlign: 'center' }}>
        Touch your door, or choose it here.
      </p>
      <div className="who">
        {(['researcher', 'supervisor'] as Who[]).map((k) => {
          const p = PEOPLE[k];
          const off = k === 'supervisor' && !canSupervise;
          return (
            <button key={k} type="button" className={`who-card door-${p.door}`} disabled={off} onClick={() => onPick(k)}>
              <Face who={k} />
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
  const { prefs } = usePrefs();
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
      if (!arrived) {
        arrived = true;
        if (prefs.arrive === 'hall') go('#/hall');
      }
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
        <Face who={who} small />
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
  const { prefs } = usePrefs();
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
      // Setting a passcode opens the notebook too, so this is an arrival
      // like any other and walks you into the hall.
      if (!arrived) {
        arrived = true;
        if (prefs.arrive === 'hall') go('#/hall');
      }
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
