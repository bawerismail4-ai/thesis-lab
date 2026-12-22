// The cover that hides the screen while the app is in the background, and the
// panic button that locks it at once.

import { useEffect, useRef } from 'react';
import { usePrefs, vault } from './store';
import { DoublePress, UNCOVER_DELAY_MS, setCovered, shouldCover } from './privacy';
import { Glyph } from './Glyph';

/** Locks the app at once and leaves the dashboard showing behind the lock screen. */
export function panicNow() {
  setCovered(true);
  if (location.hash !== '#/' && location.hash !== '') location.hash = '#/';
  vault.lock();
  // The lock screen has nothing on it worth hiding, so the cover can go.
  setTimeout(() => setCovered(false), UNCOVER_DELAY_MS);
}

export function PrivacyCover() {
  const { prefs } = usePrefs();
  const timer = useRef(0);
  useEffect(() => {
    const cover = () => {
      window.clearTimeout(timer.current);
      setCovered(shouldCover(prefs, vault.unlocked, true));
    };
    const uncover = () => {
      // A short wait, so a phone that fires "visible" a moment before it really
      // draws the screen still hands back a covered picture to the switcher.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCovered(false), UNCOVER_DELAY_MS);
    };
    const onVisibility = () => (document.hidden ? cover() : uncover());
    window.addEventListener('blur', cover);
    window.addEventListener('pagehide', cover);
    window.addEventListener('focus', uncover);
    document.addEventListener('visibilitychange', onVisibility);
    if (!prefs.privacyBlur) setCovered(false);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener('blur', cover);
      window.removeEventListener('pagehide', cover);
      window.removeEventListener('focus', uncover);
      document.removeEventListener('visibilitychange', onVisibility);
      setCovered(false);
    };
  }, [prefs]);

  useEffect(() => {
    if (!prefs.panicLock) return;
    const twice = new DoublePress();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (twice.press(Date.now())) panicNow();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prefs.panicLock]);

  return (
    <div className="privacy-cover" aria-hidden="true">
      <span className="mark"><Glyph name="lock" size={34} /></span>
      <span className="name">Thesis Lab</span>
      <span className="small muted">Hidden while the app is in the background</span>
    </div>
  );
}

export function PanicButton() {
  const { prefs } = usePrefs();
  if (!prefs.panicLock) return null;
  return (
    <button
      className="panic-btn"
      onClick={panicNow}
      title="Lock now and hide this page"
      aria-label="Panic: lock now and hide this page"
    >
      <Glyph name="alert" />
    </button>
  );
}
