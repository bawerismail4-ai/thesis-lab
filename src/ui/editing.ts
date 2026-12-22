// Who is in the middle of writing something.
//
// Unsaved work lives in memory only — nothing unencrypted is ever written to
// the device — so anything that reloads the page throws it away. The update
// bar needs to know, so that it can warn instead of quietly costing somebody
// the paragraph they were typing.

import { useEffect, useSyncExternalStore } from 'react';

const open = new Set<string>();
const listeners = new Set<() => void>();

function changed() {
  for (const l of listeners) l();
}

export function setUnsaved(key: string, dirty: boolean) {
  const had = open.has(key);
  if (dirty) open.add(key);
  else open.delete(key);
  if (had !== open.has(key)) changed();
}

export function clearUnsaved(key: string) {
  setUnsaved(key, false);
}

export function hasUnsavedWork(): boolean {
  return open.size > 0;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** True while anything on the screen has unsaved changes. */
export function useUnsavedWork(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open.size > 0,
    () => false,
  );
}

/** For an editor: say whether what it holds is unsaved, and tidy up on the way out. */
export function useUnsavedMark(key: string, dirty: boolean) {
  useEffect(() => {
    setUnsaved(key, dirty);
  }, [key, dirty]);
  useEffect(
    () => () => {
      clearUnsaved(key);
    },
    [key],
  );
}

/** Only for tests: start again with nothing open. */
export function forgetUnsaved() {
  open.clear();
  changed();
}
