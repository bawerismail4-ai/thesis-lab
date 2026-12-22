// The bench timers on screen: the bar that follows you around the app, the
// buttons that start one from a step, and the page that shows them all.
//
// Nothing here counts down by itself. Every second the screen simply asks the
// clock again what is left, so a timer is right after the phone has been in a
// pocket for an hour.

import { useEffect, useState } from 'react';
import {
  COL_TIMER,
  addSeconds,
  durationWords,
  formatLeft,
  fraction,
  msOverdue,
  parseDuration,
  pauseTimer,
  restartTimer,
  resumeTimer,
  ringing,
  sortTimers,
  startTimer,
  timerFromRec,
  timerRecId,
  timerState,
  timesInText,
  timerToRec,
  writeAlarmEnds,
  type Timer,
  type TimerFrom,
} from '../core/timers';
import { href } from './router';
import { toast, useVault, vault } from './store';
import type { Vault } from '../core/vault';
import { Icon } from './Icon';

/** Every timer kept in the vault, in the order they should be looked at. */
export function allTimers(v: Vault, now = Date.now()): Timer[] {
  const list = v
    .list(COL_TIMER)
    .map(timerFromRec)
    .filter((t): t is Timer => !!t);
  return sortTimers(list, now);
}

async function save(t: Timer, v: Vault = vault) {
  await v.quietPut(timerToRec(t));
  writeAlarmEnds(allTimers(v));
}

async function remove(t: Timer, v: Vault = vault) {
  await v.quietDelete(timerRecId(t.id));
  writeAlarmEnds(allTimers(v));
}

/** Start one, from anywhere. */
export async function beginTimer(label: string, seconds: number, from?: TimerFrom) {
  const t = startTimer(label, seconds, from);
  await save(t);
  toast(`Timer started: ${label} — ${durationWords(seconds)}`);
  return t;
}

/**
 * Redraws once a second while anything is running, so the numbers move.
 * When nothing is running it stops asking, and the screen stays still.
 */
function useTick(active: boolean) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [active]);
}

/** A short sound, made on the device — no file is fetched. */
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, now + i * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.35 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.35 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.35);
      osc.stop(now + i * 0.35 + 0.3);
    }
    setTimeout(() => void ctx.close(), 1500);
  } catch {
    // no sound available: the bar and the buzz still say so
  }
}

/** A buzz, where the device has one. */
function buzz() {
  try {
    navigator.vibrate?.([200, 100, 200, 100, 400]);
  } catch {
    // not available
  }
}

/**
 * A system notification, where the browser allows it and permission has been
 * given. Nothing leaves the device: this is the phone's own notification.
 */
function notify(label: string) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    new Notification('Timer finished', { body: label, tag: 'thesis-lab-timer', icon: 'icons/icon-192.png' });
  } catch {
    // not available
  }
}

/** Ask once for permission to show notifications. Safe to call when unsupported. */
export async function askForAlarms(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

export function alarmsState(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Rings once for each timer that has just finished. */
function useAlarm(timers: Timer[]) {
  const [rung, setRung] = useState<string[]>([]);
  useEffect(() => {
    const now = Date.now();
    const due = timers.filter((t) => ringing(t, now) && !rung.includes(t.id));
    if (!due.length) return;
    setRung((old) => [...old, ...due.map((t) => t.id)]);
    beep();
    buzz();
    for (const t of due) notify(t.label);
  }, [timers, rung]);
}

/** The bar across the bottom of every screen while timers are running. */
export function TimerBar() {
  const v = useVault();
  const timers = allTimers(v);
  useTick(timers.some((t) => timerState(t) === 'running'));
  useAlarm(timers);
  // The bar is fixed to the bottom of the window, so the page needs room
  // underneath it: without this it covers the last button on a short page.
  const showing = timers.length > 0;
  useEffect(() => {
    document.body.classList.toggle('has-timer-bar', showing);
    return () => document.body.classList.remove('has-timer-bar');
  }, [showing]);
  if (!timers.length) return null;

  const now = Date.now();
  const rang = timers.filter((t) => ringing(t, now));
  const shown = (rang.length ? rang : timers).slice(0, 2);

  return (
    <div className={`timer-bar${rang.length ? ' ringing' : ''}`}>
      {shown.map((t) => (
        <div className="timer-bar-item" key={t.id}>
          <span className="timer-left">{ringing(t, now) ? 'Time!' : formatLeft(Math.max(0, t.endsAt - now))}</span>
          <span className="timer-label">{t.label}</span>
          {ringing(t, now) ? (
            <button className="primary small" onClick={() => void save({ ...t, seen: true })}>
              Got it
            </button>
          ) : (
            <button className="ghost small" onClick={() => void save(pauseTimer(t))}>
              Pause
            </button>
          )}
        </div>
      ))}
      <a className="btn ghost small" href="#/timers">
        {timers.length > shown.length ? `All ${timers.length}` : 'Timers'}
      </a>
    </div>
  );
}

/** One timer, drawn in full, for the timers page. */
function TimerCard({ t }: { t: Timer }) {
  const now = Date.now();
  const state = timerState(t, now);
  const late = msOverdue(t, now);
  const pct = Math.round(fraction(t, now) * 100);

  return (
    <div className={`timer-card${ringing(t, now) ? ' ringing' : ''}`}>
      <div className="spread">
        <div>
          <div className="timer-big">{state === 'done' ? 'Time!' : formatLeft(t.pausedLeft ?? t.endsAt - now)}</div>
          <div className="item-title">{t.label}</div>
          <div className="small muted">
            Set for {durationWords(t.seconds)}
            {state === 'paused' && ' · paused'}
            {state === 'done' && late > 60_000 && ` · ${formatLeft(late)} ago`}
            {t.from?.stepText && ` · step: ${t.from.stepText}`}
          </div>
          {t.from && (
            <a className="small" href={href('s', t.from.col, 'r', t.from.recId)}>
              Go to the step →
            </a>
          )}
        </div>
      </div>
      <div className="timer-track" aria-hidden="true">
        <div className="timer-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="row wrap">
        {state === 'running' && (
          <button className="ghost" onClick={() => void save(pauseTimer(t))}>
            ⏸ Pause
          </button>
        )}
        {state === 'paused' && (
          <button className="primary" onClick={() => void save(resumeTimer(t))}>
            ▶️ Carry on
          </button>
        )}
        {state === 'done' && !t.seen && (
          <button className="primary" onClick={() => void save({ ...t, seen: true })}>
            ✓ Got it
          </button>
        )}
        <button className="ghost" onClick={() => void save(addSeconds(t, 60))}>
          +1 min
        </button>
        <button className="ghost" onClick={() => void save(addSeconds(t, 300))}>
          +5 min
        </button>
        <button className="ghost" onClick={() => void save(restartTimer(t))}>
          ↻ Again
        </button>
        <button className="ghost danger" onClick={() => void remove(t)}>
          Remove
        </button>
      </div>
    </div>
  );
}

/** The ⏱ button that sits on a step, with the lengths the step mentions. */
export function StepTimerButtons({ label, text, from }: { label: string; text: string; from: TimerFrom }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const suggestions = timesInText(text);

  const start = async (seconds: number) => {
    await beginTimer(label, seconds, from);
    setOpen(false);
    setCustom('');
  };

  if (!open) {
    return (
      <button className="ghost small" onClick={() => setOpen(true)} title="Start a timer for this step">
        ⏱ Timer
      </button>
    );
  }

  const asked = parseDuration(custom);
  return (
    <div className="step-timer">
      <div className="row wrap">
        {suggestions.map((s) => (
          <button key={s.seconds} className="primary small" onClick={() => void start(s.seconds)}>
            {s.text}
          </button>
        ))}
        {[300, 900, 1800].map((s) => (
          <button key={s} className="ghost small" onClick={() => void start(s)}>
            {durationWords(s)}
          </button>
        ))}
      </div>
      <div className="row">
        <input
          className="small"
          placeholder="or type it: 90 s, 5 min, 1:30"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && asked) void start(asked);
          }}
        />
        <button className="primary small" disabled={!asked} onClick={() => asked && void start(asked)}>
          Start
        </button>
        <button className="ghost small" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      {custom.trim() && !asked && <p className="small muted">Type a length such as 90 s, 5 min or 1:30.</p>}
    </div>
  );
}

/** The whole timers page. */
export function TimersPage() {
  const v = useVault();
  const timers = allTimers(v);
  useTick(timers.some((t) => timerState(t) === 'running'));
  useAlarm(timers);
  const [label, setLabel] = useState('');
  const [length, setLength] = useState('');
  const [perm, setPerm] = useState(alarmsState());
  const asked = parseDuration(length);
  const now = Date.now();
  const done = timers.filter((t) => timerState(t, now) === 'done');

  return (
    <>
      <section className="card">
        <h2><Icon glyph={"\u23f1"} label="Timers" /> Timers</h2>
        <p className="small muted">
          As many at once as the bench needs. Each one is kept as the time it ends at, so it is still right after the
          phone has locked, after the app has been closed, and after a day in a pocket.
        </p>
        <div className="field">
          <label htmlFor="timer-label">What is it for</label>
          <input
            id="timer-label"
            placeholder="e.g. F3 — hold at 34 °C"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="timer-length">How long</label>
          <input
            id="timer-length"
            placeholder="90 s, 5 min, 1:30, 2 h"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && asked) {
                void beginTimer(label || 'Timer', asked);
                setLabel('');
                setLength('');
              }
            }}
          />
          <p className="small muted">A number on its own is read as minutes.</p>
        </div>
        <div className="row wrap">
          {[60, 300, 900, 1800, 3600].map((s) => (
            <button key={s} className="ghost" onClick={() => void beginTimer(label || durationWords(s), s)}>
              {durationWords(s)}
            </button>
          ))}
          <button
            className="primary"
            disabled={!asked}
            onClick={() => {
              if (!asked) return;
              void beginTimer(label || 'Timer', asked);
              setLabel('');
              setLength('');
            }}
          >
            Start
          </button>
        </div>
      </section>

      {perm !== 'granted' && (
        <section className="card">
          <h3>Let the timer tell you when you are in another app</h3>
          {perm === 'unsupported' || perm === 'denied' ? (
            <p className="small muted">
              This browser will not show notifications for the app{perm === 'denied' ? ' (you turned them off)' : ''}.
              The timers still work: the bar at the bottom shows them, and the app beeps and buzzes while it is open.
              On an iPhone, notifications only work when the app has been added to the Home Screen.
            </p>
          ) : (
            <>
              <p className="small muted">
                The phone will show its own notification when a timer finishes. Nothing is sent anywhere — it is your
                device telling you.
              </p>
              <button
                className="primary"
                onClick={async () => {
                  setPerm(await askForAlarms());
                }}
              >
                Allow notifications
              </button>
            </>
          )}
        </section>
      )}

      {timers.length === 0 ? (
        <section className="card">
          <p className="muted">No timers running. Start one above, or press <strong>⏱ Timer</strong> on any step of a procedure.</p>
        </section>
      ) : (
        <section className="card">
          <div className="spread">
            <h3>Running now</h3>
            {done.length > 1 && (
              <button
                className="ghost small"
                onClick={async () => {
                  for (const t of done) await remove(t);
                }}
              >
                Clear the finished ones
              </button>
            )}
          </div>
          <div className="timer-list">
            {timers.map((t) => (
              <TimerCard key={t.id} t={t} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
