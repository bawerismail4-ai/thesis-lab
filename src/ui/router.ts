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
window.addEventListener('hashchange', () => {
  current = parse();
  subs.forEach((f) => f());
  window.scrollTo(0, 0);
});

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
  } else window.location.hash = to.replace(/^#/, '');
}
