/**
 * Asking whether there is a new version.
 *
 * A service worker is registered once, when the page loads, and a browser
 * only re-checks it when you navigate. That is fine on a laptop, where you
 * reload all the time. It is NOT fine on a phone: an app on the iPhone Home
 * Screen is frozen when you leave it and RESUMED when you come back, without
 * ever loading the page again. So it never asks, and a new version can sit on
 * the server for weeks while the phone shows the old one. That is a silent
 * failure - nothing looks broken, the app simply stops changing.
 *
 * So the app asks for itself: once at startup, every half hour, and - the one
 * that actually matters on a phone - every time it comes back to the front.
 *
 * Asking costs one small request and only happens when there is a network;
 * offline the check is skipped rather than failed, because being offline is
 * the normal way to use this app, not an error.
 */

/** Just enough of a ServiceWorkerRegistration to ask it, and to fake in a test. */
export interface Updatable {
  update(): Promise<unknown>;
}

/** Half an hour. Long enough to be free, short enough that a fix arrives the same day. */
export const CHECK_EVERY_MS = 30 * 60 * 1000;

export interface UpdateCheckDeps {
  /** Whether there is a network. Offline is normal here, not a fault. */
  online: () => boolean;
  /** Whether the app is in front. A frozen phone app must not poll. */
  visible: () => boolean;
  on: (event: string, fn: () => void) => void;
  off: (event: string, fn: () => void) => void;
  every: (fn: () => void, ms: number) => number;
  stop: (id: number) => void;
  /** Told about every attempt, so a screen can show when it last asked. */
  onCheck?: (at: number, asked: boolean) => void;
  now?: () => number;
}

/**
 * Start asking. Returns the function that stops asking again.
 *
 * `reg` is null when the browser has no service worker at all (a private
 * window, an old browser). Then there is nothing to ask, and nothing to stop.
 */
export function startUpdateChecks(reg: Updatable | null, deps: UpdateCheckDeps): () => void {
  if (!reg) return () => {};
  const now = deps.now ?? (() => Date.now());

  const ask = () => {
    // Offline, or in the background: skip it. A phone that is not in front
    // cannot show a banner anyway, and waking the radio to find out would
    // cost battery for nothing.
    const asked = deps.online() && deps.visible();
    if (asked) void reg.update();
    deps.onCheck?.(now(), asked);
  };

  ask();
  const timer = deps.every(ask, CHECK_EVERY_MS);
  // The one that matters on a phone: coming back to the app IS the navigation
  // the browser would otherwise have checked on.
  const wake = () => {
    if (deps.visible()) ask();
  };
  deps.on('visibilitychange', wake);
  deps.on('online', wake);

  return () => {
    deps.stop(timer);
    deps.off('visibilitychange', wake);
    deps.off('online', wake);
  };
}

/** The deps as they are in a real browser. */
export function browserDeps(onCheck?: (at: number, asked: boolean) => void): UpdateCheckDeps {
  return {
    online: () => navigator.onLine,
    visible: () => document.visibilityState === 'visible',
    on: (e, f) => (e === 'online' ? window : document).addEventListener(e, f),
    off: (e, f) => (e === 'online' ? window : document).removeEventListener(e, f),
    every: (f, ms) => window.setInterval(f, ms),
    stop: (id) => window.clearInterval(id),
    onCheck,
  };
}
