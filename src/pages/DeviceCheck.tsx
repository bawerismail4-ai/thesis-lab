import { useEffect, useState } from 'react';
import {
  DEVICE_CHECKS,
  checkReportText,
  describeDevice,
  emptyRecord,
  progressOf,
  stateOf,
  type CheckState,
  type DeviceCheckItem,
  type DeviceCheckRecord,
} from '../core/deviceCheck';
import { appVersion } from '../calc/reporting';
import { saveFile } from '../ui/files';
import { toast, vault } from '../ui/store';
import { Icon } from '../ui/Icon';

const META_KEY = 'deviceCheck';

/**
 * The one screen the machines cannot fill in.
 *
 * Everything else is proved on every build by tests and by a browser walking
 * through the app. This page is the short list of things that can only be
 * proved by the person holding the phone — and it keeps the answers, so that
 * "did I ever check that the timer survives the screen locking?" has an
 * answer six months later.
 *
 * The answers are kept on this device only, in the per-device settings, and
 * never travel in a backup: they describe the phone, not the work.
 */
/**
 * "Am I on the newest version, and if not, get it."
 *
 * The app asks by itself now - at startup, every half hour, and whenever it
 * comes back to the front (see core/swUpdate.ts). This button is for the
 * moment when somebody says a new version exists and you want to know, right
 * now, whether this device has it. It also SAYS WHICH VERSION IS RUNNING,
 * which is the one fact you need to answer that question at all.
 */
function UpdateCard() {
  const [state, setState] = useState<'idle' | 'asking' | 'newest' | 'found' | 'nosw' | 'offline'>('idle');

  const ask = async () => {
    if (!navigator.onLine) return setState('offline');
    setState('asking');
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return setState('nosw');
    await reg.update();
    // After update() the new worker, if there is one, is installing or waiting.
    setState(reg.installing || reg.waiting ? 'found' : 'newest');
  };

  const said: Record<string, string> = {
    newest: 'This device is already on the newest version.',
    found: 'A new version is downloading. When it is ready, a bar appears at the top saying "Update available" — tap Restart now.',
    nosw: 'This browser is not keeping an offline copy, so you are always on the newest version.',
    offline: 'No network, so there is nothing to ask. Try again when you are back on Wi-Fi.',
    asking: 'Asking\u2026',
  };

  return (
    <div className="card">
      <h3>The version on this device</h3>
      <p className="kv">
        <span>Running now</span>
        <strong>{appVersion()}</strong>
      </p>
      <p className="small muted">
        The app checks for a new version by itself: when it opens, every half hour, and each time you
        come back to it. A phone app is frozen rather than closed, so that last one is the one that
        matters on an iPhone.
      </p>
      <div className="row">
        <button className="primary" onClick={() => void ask()} disabled={state === 'asking'}>
          Check for a new version now
        </button>
        <a className="btn" href="#/whats-new">
          What changed?
        </a>
      </div>
      {state !== 'idle' && (
        <p className={`small ${state === 'found' ? 'ok' : state === 'offline' ? 'warn' : 'muted'}`} role="status">
          {said[state]}
        </p>
      )}
      <p className="small muted">
        Still stuck on an old version on an iPhone? Delete the icon from the Home Screen, open the
        address in Safari, and add it again. Your notebook is on the device and is not touched by
        this &mdash; but take a backup first if you want to be certain.
      </p>
    </div>
  );
}

export function DeviceCheckPage() {
  const [rec, setRec] = useState<DeviceCheckRecord | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    void (async () => {
      const saved = await vault.getMeta<DeviceCheckRecord>(META_KEY);
      if (!alive) return;
      const start = saved ?? emptyRecord(Date.now(), appVersion(), describeDevice());
      setRec(start);
      const ns: Record<string, string> = {};
      for (const [id, r] of Object.entries(start.results)) if (r.note) ns[id] = r.note;
      setNotes(ns);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const save = async (next: DeviceCheckRecord) => {
    setRec(next);
    await vault.setMeta(META_KEY, next);
  };

  const answer = async (item: DeviceCheckItem, state: CheckState) => {
    if (!rec) return;
    const note = notes[item.id]?.trim();
    const results = { ...rec.results };
    if (state === 'untested') delete results[item.id];
    else results[item.id] = { state, at: Date.now(), ...(note ? { note } : {}) };
    await save({ ...rec, results, version: appVersion(), device: rec.device ?? describeDevice() });
  };

  if (!rec) return <p className="muted">Loading…</p>;
  const p = progressOf(rec);

  return (
    <div>
      <h1><Icon glyph={"\u1f4f1"} label="Device check" /> Device check</h1>
      <div className={`card check-summary ${p.failed ? 'warn' : p.done ? 'ok' : ''}`}>
        <h2>{p.done && !p.failed ? '✓ This device has been checked' : 'What only you can check'}</h2>
        <p>
          The sums, the screens and the backup format are tested by machine every time the app is built. These{' '}
          {p.total} things are different: they need a real phone in a real hand. Work down the list once on each device
          you use, and say what happened. The answers stay on this device.
        </p>
        <p className="check-line">{p.line}</p>
        {p.criticalLeft.length > 0 && (
          <p className="small">
            Still to try, and the ones that matter most: {p.criticalLeft.map((id) => DEVICE_CHECKS.find((c) => c.id === id)!.title).join(', ')}.
          </p>
        )}
        <p className="small muted">
          {rec.device ?? describeDevice()} · app version {rec.version ?? appVersion()}
        </p>
        <UpdateCard />
        <div className="row">
          <button
            onClick={async () => {
              const text = checkReportText(rec);
              await saveFile(new TextEncoder().encode(text), 'device-check.txt', 'text/plain');
            }}
          >
            Save this list as a text file
          </button>
          <button
            className="danger"
            onClick={async () => {
              if (!window.confirm('Clear every answer and start the check again on this device?')) return;
              setNotes({});
              await save(emptyRecord(Date.now(), appVersion(), describeDevice()));
              toast('The check was cleared. Start again whenever you like.');
            }}
          >
            Start again
          </button>
        </div>
      </div>

      {DEVICE_CHECKS.map((c) => {
        const state = stateOf(rec, c.id);
        return (
          <div key={c.id} className={`card check-item ${state}`}>
            <h2>
              {state === 'worked' ? '✓' : state === 'failed' ? '✗' : '⬜'} {c.title}
              {c.critical && <span className="chip warn">important</span>}
            </h2>
            <p className="small muted">{c.why}</p>
            <ol className="check-steps">
              {c.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <p>
              <strong>You should see:</strong> {c.expect}
            </p>
            {c.ifNot && (
              <p className="small muted">
                <strong>If it does not:</strong> {c.ifNot}
              </p>
            )}
            <label className="field">
              <span className="lbl">What happened (only needed if something went wrong)</span>
              <textarea
                rows={2}
                value={notes[c.id] ?? ''}
                onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
                placeholder="e.g. the camera opened but the photo never appeared"
              />
            </label>
            <div className="row">
              <button className="primary" onClick={() => answer(c, 'worked')}>
                It worked
              </button>
              <button className="danger" onClick={() => answer(c, 'failed')}>
                It did not work
              </button>
              {state !== 'untested' && (
                <button onClick={() => answer(c, 'untested')}>Clear this answer</button>
              )}
            </div>
            {state !== 'untested' && rec.results[c.id]?.at && (
              <p className="small muted">
                Answered {new Date(rec.results[c.id]!.at!).toLocaleString()}
                {rec.results[c.id]?.note ? ` — ${rec.results[c.id]!.note}` : ''}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
