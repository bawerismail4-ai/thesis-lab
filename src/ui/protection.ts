// How safe the data is, for the screens that show it.
//
// Two facts come together here: how old the last backup is (kept in the
// vault's plain meta) and whether the browser has promised to keep this app's
// storage. core/storage.ts turns them into one badge and two sentences.

import { useEffect, useState } from 'react';
import { protection, requestPersistence, storageFacts, type Protection, type StorageFacts } from '../core/storage';
import { usePrefs, useVault } from './store';

export interface BackupStatus {
  /** undefined while it is still being read, null when there has never been one. */
  last: number | null | undefined;
  ageDays: number;
  overdue: boolean;
  reminderDays: number;
}

export function useBackupStatus(): BackupStatus {
  const v = useVault();
  const { prefs } = usePrefs();
  const [last, setLast] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    v.getMeta<number>('lastBackupAt').then((t) => setLast(t ?? null));
  }, [v, v.version]);
  const ageDays = last ? (Date.now() - last) / 86_400_000 : Infinity;
  const hasData = v.allUserRecords().length > 0;
  return {
    last,
    ageDays,
    overdue: last !== undefined && hasData && ageDays > prefs.backupReminderDays,
    reminderDays: prefs.backupReminderDays,
  };
}

/**
 * The whole picture: the backup age, what the browser says about the storage,
 * and the one-line verdict. Asks for persistent storage the first time, which
 * is harmless to repeat and usually granted silently.
 */
export function useProtection(): { facts: StorageFacts | null; verdict: Protection | null; refresh: () => void } {
  const v = useVault();
  const backup = useBackupStatus();
  const { prefs } = usePrefs();
  const [facts, setFacts] = useState<StorageFacts | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      await requestPersistence();
      const f = await storageFacts();
      if (alive) setFacts(f);
    })();
    return () => {
      alive = false;
    };
  }, [tick]);

  const records = v.allUserRecords().length;
  const verdict =
    facts && backup.last !== undefined
      ? protection({
          persistence: facts.persistence,
          lastBackupAt: backup.last,
          records,
          reminderDays: prefs.backupReminderDays,
          autoBackup: prefs.autoBackup,
        })
      : null;

  return { facts, verdict, refresh: () => setTick((n) => n + 1) };
}
