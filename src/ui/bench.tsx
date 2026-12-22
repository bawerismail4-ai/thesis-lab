// Bench mode: the app made usable while standing at a fume hood with gloves on.
//
// Everything gets bigger and plainer, the screen is kept awake, numbers are
// typed on a keypad made of buttons the size of a fingertip, and an
// observation can be spoken instead of typed.
//
// Nothing here changes what is stored — only how it is shown and entered.

import { useEffect, useRef, useState } from 'react';
import { usePrefs, toast, vault } from './store';
import { canRecord, VoiceRecorder, voiceFileName } from './recorder';
import type { FileRef } from '../core/types';
import { Glyph } from './Glyph';

/**
 * Keeps the screen on while bench mode is on.
 *
 * The browser drops the lock whenever the page is hidden, so it is asked for
 * again every time the page comes back.
 */
export function useWakeLock(active: boolean) {
  const held = useRef<WakeLockSentinel | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    let dead = false;
    const take = async () => {
      if (!active || dead || document.hidden) return;
      try {
        const lock = await navigator.wakeLock?.request('screen');
        if (!lock) return;
        if (dead) {
          void lock.release();
          return;
        }
        held.current = lock;
        setOn(true);
        lock.addEventListener('release', () => setOn(false));
      } catch {
        // Not allowed, or the battery is low: the rest of bench mode still works.
        setOn(false);
      }
    };
    const back = () => {
      if (!document.hidden) void take();
    };
    void take();
    document.addEventListener('visibilitychange', back);
    return () => {
      dead = true;
      document.removeEventListener('visibilitychange', back);
      void held.current?.release().catch(() => undefined);
      held.current = null;
      setOn(false);
    };
  }, [active]);

  return on;
}

/** Does this browser have a wake lock at all? */
export function canStayAwake(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

/** The button in the top bar. */
export function BenchToggle() {
  const { prefs, setPrefs } = usePrefs();
  return (
    <button
      className={`ghost icon-btn${prefs.bench ? ' on' : ''}`}
      aria-pressed={prefs.bench}
      aria-label={prefs.bench ? 'Leave bench mode' : 'Bench mode'}
      title={prefs.bench ? 'Leave bench mode' : 'Bench mode: big buttons, screen stays awake'}
      onClick={() => {
        setPrefs({ bench: !prefs.bench });
        toast(prefs.bench ? 'Bench mode off' : 'Bench mode on — big buttons, the screen stays awake');
      }}
    >
      <Glyph name="bench" />
    </button>
  );
}

/** A strip across the top while bench mode is on, so it is never on by accident. */
export function BenchBanner() {
  const { prefs, setPrefs } = usePrefs();
  const awake = useWakeLock(prefs.bench);
  if (!prefs.bench) return null;
  return (
    <div className="bench-banner">
      <span>
        <Glyph name="bench" size={18} /> <strong>Bench mode</strong>
        <span className="small"> · {awake ? 'the screen stays awake' : 'the screen may still dim'}</span>
      </span>
      <button className="ghost small" onClick={() => setPrefs({ bench: false })}>
        Leave
      </button>
    </div>
  );
}

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '−'];

/**
 * A keypad of big buttons for typing a number with gloves on.
 *
 * It writes into whatever box asked for it, so the value still goes through
 * the normal field, with its unit, its checks and its mean ± SD.
 */
export function Keypad({ value, onChange, onDone }: { value: string; onChange: (s: string) => void; onDone?: () => void }) {
  const press = (k: string) => {
    if (k === '−') {
      onChange(value.startsWith('-') ? value.slice(1) : '-' + value);
      return;
    }
    if (k === '.' && value.includes('.')) return;
    onChange(value + k);
  };
  return (
    <div className="keypad">
      <div className="keypad-value" aria-live="polite">
        {value || '0'}
      </div>
      <div className="keypad-keys">
        {KEYS.map((k) => (
          <button key={k} type="button" className="keypad-key" onClick={() => press(k)}>
            {k}
          </button>
        ))}
        <button type="button" className="keypad-key" onClick={() => onChange(value.slice(0, -1))} aria-label="Delete">
          ⌫
        </button>
        <button type="button" className="keypad-key" onClick={() => onChange('')}>
          Clear
        </button>
        {onDone && (
          <button type="button" className="keypad-key primary" onClick={onDone}>
            Done
          </button>
        )}
      </div>
    </div>
  );
}

/** The button that opens the keypad under a number box, in bench mode only. */
export function KeypadButton({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const { prefs } = usePrefs();
  const [open, setOpen] = useState(false);
  if (!prefs.bench) return null;
  return (
    <>
      <button type="button" className="ghost small keypad-open" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Hide keypad' : 'Keypad'}
      </button>
      {open && <Keypad value={value} onChange={onChange} onDone={() => setOpen(false)} />}
    </>
  );
}

/**
 * Speak an observation instead of typing it. The recording is encrypted and
 * stored on the device like any other file; nothing is sent anywhere, and
 * nothing is transcribed (there is no service to transcribe it with, and
 * sending the sound away is exactly what this app does not do).
 */
export function VoiceNoteButton({ onAdd }: { onAdd: (f: FileRef) => void }) {
  const [recorder] = useState(() => new VoiceRecorder());
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => () => recorder.cancel(), [recorder]);

  if (!canRecord()) return null;

  const start = async () => {
    setErr('');
    try {
      await recorder.start();
      setSeconds(0);
      setBusy(true);
    } catch {
      setErr('The microphone could not be opened. Check the permission for this app.');
    }
  };

  const stop = async () => {
    setBusy(false);
    try {
      const rec = await recorder.stop();
      if (!rec || rec.bytes.byteLength === 0) return;
      const mime = rec.mime || 'audio/webm';
      const ref = await vault.putFile(new Uint8Array(rec.bytes), voiceFileName(mime), mime);
      onAdd(ref);
      toast('Voice note saved with this entry');
    } catch (x) {
      setErr(`Could not save the recording: ${(x as Error).message}`);
    }
  };

  return (
    <>
      <button type="button" className={busy ? 'danger' : 'ghost'} onClick={() => void (busy ? stop() : start())}>
        {busy ? `Stop (${seconds} s)` : 'Voice note'}
      </button>
      {err && <p className="small" style={{ color: 'var(--danger)' }}>{err}</p>}
    </>
  );
}
