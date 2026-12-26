import { createContext, useContext, useSyncExternalStore, useState, useCallback } from 'react';
import { setRecordResolver } from '../core/records';
import { Vault } from '../core/vault';
import { loadPrefs, savePrefs, type Prefs } from '../core/prefs';

export const vault = new Vault();

// So that a record titled by a LINK - "which sample is this?" on gelation in
// nasal fluid and on spray performance - shows the sample's name rather than
// its identifier, everywhere a title is drawn.
setRecordResolver({
  rec: (id) => vault.get(id),
  schema: (col) => vault.schema(col),
});

/** Re-render whenever the vault changes. */
export function useVault(): Vault {
  useSyncExternalStore(vault.subscribe, vault.getVersion);
  return vault;
}

// ----- preferences -----
export function usePrefsState() {
  const [prefs, set] = useState<Prefs>(loadPrefs);
  const setPrefs = useCallback((p: Partial<Prefs>) => {
    set((old) => {
      const next = { ...old, ...p };
      savePrefs(next);
      return next;
    });
  }, []);
  return { prefs, setPrefs };
}

export const PrefsContext = createContext<ReturnType<typeof usePrefsState> | null>(null);
export function usePrefs() {
  const c = useContext(PrefsContext);
  if (!c) throw new Error('PrefsContext missing');
  return c;
}

// ----- small notification ("toast") with optional Undo -----
export interface Toast {
  id: number;
  text: string;
  undo?: boolean;
  kind?: 'ok' | 'error';
}
type ToastListener = (t: Toast | null) => void;
let toastListener: ToastListener | null = null;
let toastSeq = 0;
export function onToast(fn: ToastListener) {
  toastListener = fn;
}
export function toast(text: string, opts: { undo?: boolean; kind?: 'ok' | 'error' } = {}) {
  toastListener?.({ id: ++toastSeq, text, ...opts });
}

// When Dr. Huner is the one reading, a change that is not his to make is
// refused by the vault itself. Without this the screen would simply not change
// and he would think the app had failed.
vault.onRefused = (e) => toast(e.message, { kind: 'error' });
