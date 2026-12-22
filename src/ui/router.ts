import { useSyncExternalStore } from 'react';

// Tiny "#/path?x=y" router. Using the part after # means the app works
// from any folder (GitHub Pages) and offline.

export interface Route {
  path: string[];
  query: URLSearchParams;
}

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [p, q = ''] = h.split('?');
  return { path: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) };
}

let current = parse();
const subs = new Set<() => void>();

// How many screens deep into the app we are since it was opened.
//
// This is what tells Back whether there is anywhere to go back TO. The browser
// cannot be asked - history.length counts pages from before the app was even
// opened, and going back into those would take the student out of their
// notebook. So the app counts its own moves: nothing before the app opened is
// ever somewhere Back will take you.
let depth = 0;
const depthSubs = new Set<() => void>();
const notifyDepth = () => depthSubs.forEach((f) => f());

window.addEventListener('hashchange', () => {
  const was = current;
  current = parse();
  // An <a href="#/..."> click does not pass through go(), and nor does the
  // browser's own Back. Count the forward moves here so that both kinds of
  // navigation are treated the same; a move that changes nothing is not one.
  if (was.path.join('/') !== current.path.join('/') || was.query.toString() !== current.query.toString()) {
    if (!goingBack) {
      depth++;
      notifyDepth();
    }
  }
  goingBack = false;
  subs.forEach((f) => f());
  window.scrollTo(0, 0);
});

let goingBack = false;

/** True when the app itself has somewhere to go back to. */
export function useCanGoBack(): boolean {
  return useSyncExternalStore(
    (f) => {
      depthSubs.add(f);
      return () => depthSubs.delete(f);
    },
    () => depth > 0,
    () => false,
  );
}

/**
 * The screen one level up from this one, for when there is no history.
 *
 * Opening a link to an entry straight from a backup, a search result on a
 * fresh load, or the app restarting all leave the student on a deep screen
 * with nothing behind them. Going "up" is the honest answer there: out of the
 * entry to its section, out of the section to the dashboard.
 */
export function parentOf(path: string[]): string {
  if (path[0] === 's' && path[1]) {
    // An entry or a new entry belongs to its section.
    if (path[2]) return href('s', path[1]);
    return '#/';
  }
  if (path.length > 1) return href(...path.slice(0, -1));
  return '#/';
}

/**
 * Go back one screen.
 *
 * Uses the real browser history where the app has made a move, so Back lands
 * exactly where the student came from - including the place they were scrolled
 * to - rather than on a guess. With no history, it goes up a level instead.
 */
export function back(path: string[]) {
  if (depth > 0) {
    depth--;
    notifyDepth();
    goingBack = true;
    history.back();
    return;
  }
  go(parentOf(path), true);
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => current,
  );
}

export function href(...parts: (string | number)[]): string {
  return '#/' + parts.map((p) => encodeURIComponent(String(p))).join('/');
}

export function go(to: string, replace = false) {
  if (replace) {
    history.replaceState(null, '', to);
    current = parse();
    subs.forEach((f) => f());
    window.scrollTo(0, 0);
  } else {
    const was = window.location.hash;
    window.location.hash = to.replace(/^#/, '');
    // A link to the screen you are already on adds nothing to go back to.
    if (window.location.hash !== was) {
      depth++;
      notifyDepth();
    }
  }
}
