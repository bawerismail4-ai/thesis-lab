// Who is in the middle of writing something.
//
// Unsaved work lives in memory only — nothing unencrypted is ever written to
// the device — so anything that reloads the page throws it away. The update
// bar needs to know, so that it can warn instead of quietly costing somebody
// the paragraph they were typing.

import { useEffect, useSyncExternalStore } from 'react';

const open = new Set<string>();
// A narrower set: editors holding something the student would actually miss.
//
// `open` goes true the moment an editor differs from what is saved, and a NEW
// entry differs immediately because its date is filled in for you. That is the
// right signal for the update bar, which must not reload the page under
// anybody. It is the wrong signal for asking "leave anyway?" on the way out:
// asked every single time a blank form is opened and closed, the question
// stops being read, and then one day it is dismissed over real work.
const worthKeeping = new Set<string>();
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

export function setWorthKeeping(key: string, yes: boolean) {
  const had = worthKeeping.has(key);
  if (yes) worthKeeping.add(key);
  else worthKeeping.delete(key);
  if (had !== worthKeeping.has(key)) changed();
}

export function clearUnsaved(key: string) {
  setUnsaved(key, false);
  setWorthKeeping(key, false);
}

export function hasUnsavedWork(): boolean {
  return open.size > 0;
}

export function workWorthKeeping(): boolean {
  return worthKeeping.size > 0;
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

/**
 * True only while something is held that the student would mind losing.
 *
 * Use this before asking them a question; use useUnsavedWork for deciding
 * whether it is safe to throw the page away.
 */
export function useWorkWorthKeeping(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => worthKeeping.size > 0,
    () => false,
  );
}

/** For an editor: say whether what it holds is unsaved, and tidy up on the way out. */
export function useUnsavedMark(key: string, dirty: boolean, keepable = dirty) {
  useEffect(() => {
    setUnsaved(key, dirty);
  }, [key, dirty]);
  useEffect(() => {
    setWorthKeeping(key, keepable);
  }, [key, keepable]);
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
  worthKeeping.clear();
  changed();
}
