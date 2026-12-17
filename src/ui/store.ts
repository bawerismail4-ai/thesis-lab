import { createContext, useContext, useSyncExternalStore, useState, useCallback } from 'react';
import { Vault } from '../core/vault';
import { loadPrefs, savePrefs, type Prefs } from '../core/prefs';

export const vault = new Vault();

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
