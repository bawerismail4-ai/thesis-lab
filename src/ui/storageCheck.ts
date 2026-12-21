// Asking the browser to keep this app's data, and remembering what it said.
//
// A web app's storage is "best effort" unless the browser promises otherwise.
// The promise is asked for on the very first run, and again whenever the
// notebook is opened, because a browser that refused at first often agrees
// once the app has been installed to the Home Screen or used a few times.
//
// The answer is kept in the device's own meta, which never travels in a
// backup: it is a fact about this device, not about the notebook.
import { requestPersistence, type Persistence } from '../core/storage';
import type { Vault } from '../core/vault';

export const PERSIST_KEY = 'storagePersisted';
export const PERSIST_ASKED_KEY = 'storageAskedAt';

export interface PersistenceNote {
  state: Persistence;
  /** One sentence a person can act on. Empty when all is well. */
  warning: string;
}

export function persistenceNote(state: Persistence): PersistenceNote {
  if (state === 'persisted') return { state, warning: '' };
  if (state === 'unsupported') {
    return {
      state,
      warning:
        'This browser will not promise to keep the data on the device. Nothing is wrong yet, but a backup file is the only thing that makes your work safe.',
    };
  }
  return {
    state,
    warning:
      'The browser has NOT promised to keep this app\u2019s data. It may clear it if the device runs short of space, or if you do not open the app for several weeks. Install the app to the Home Screen and open it a few times \u2014 browsers usually agree then. Until it says yes, keep saving backup files.',
  };
}

/**
 * Ask (or ask again) and write the answer down. Safe to call as often as you
 * like: asking twice never turns a yes into a no.
 */
export async function ensurePersistence(vault: Vault): Promise<Persistence> {
  const state = await requestPersistence();
  try {
    await vault.setMeta(PERSIST_KEY, state);
    await vault.setMeta(PERSIST_ASKED_KEY, Date.now());
  } catch {
    // Writing the note down is a convenience; the answer still stands.
  }
  return state;
}

/** What the browser last said, without asking again. */
export async function lastPersistenceAnswer(vault: Vault): Promise<Persistence | null> {
  return (await vault.getMeta<Persistence>(PERSIST_KEY)) ?? null;
}
