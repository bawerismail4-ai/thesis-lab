// How safe the data on this device is, and asking the browser to keep it.
//
// A web app's storage is normally "best effort": the browser may clear it if
// the device runs low on space, and Safari may clear it if the app has not
// been opened for a few weeks. Asking for *persistent* storage tells the
// browser not to, and it usually says yes once the app has been installed to
// the Home Screen or used a few times.
//
// Nothing here sends anything anywhere. It only asks the browser about this
// device and reports the answer.

export type Persistence = 'persisted' | 'not-persisted' | 'unsupported';

export interface StorageFacts {
  persistence: Persistence;
  /** Bytes used by this app on this device, if the browser will say. */
  usage?: number;
  /** Bytes this app may use, if the browser will say. */
  quota?: number;
}

/** Has the browser already promised to keep this app's data? */
export async function isPersisted(): Promise<Persistence> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) return 'unsupported';
  try {
    return (await navigator.storage.persisted()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'unsupported';
  }
}

/**
 * Ask the browser to keep this app's data. Safe to call more than once: if the
 * answer is already yes, it stays yes. Some browsers decide silently from how
 * much the app is used; others show no prompt at all and simply refuse.
 */
export async function requestPersistence(): Promise<Persistence> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return 'unsupported';
  try {
    if (navigator.storage.persisted && (await navigator.storage.persisted())) return 'persisted';
    return (await navigator.storage.persist()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'unsupported';
  }
}

export async function storageFacts(): Promise<StorageFacts> {
  const persistence = await isPersisted();
  let usage: number | undefined;
  let quota: number | undefined;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usage = est.usage;
      quota = est.quota;
    } catch {
      /* the browser will not say; that is fine */
    }
  }
  return { persistence, usage, quota };
}

// ---------------------------------------------------------------------------
// The judgement, as a plain function so it can be tested without a browser
// ---------------------------------------------------------------------------

export type ProtectionLevel = 'protected' | 'watch' | 'at-risk' | 'empty';

export interface Protection {
  level: ProtectionLevel;
  /** Two or three words for a badge. */
  badge: string;
  /** One sentence saying what is true. */
  headline: string;
  /** One sentence saying what to do about it. */
  advice: string;
  /** True when the app should push the user to back up now. */
  urgent: boolean;
}

export interface ProtectionInput {
  persistence: Persistence;
  /** When the last backup was made, or null if there has never been one. */
  lastBackupAt: number | null;
  /** How many records of the user's own are on the device. */
  records: number;
  /** How many days without a backup counts as too many. */
  reminderDays: number;
  /** Is this device able to write backups to a folder by itself? */
  autoBackup?: boolean;
  now?: number;
}

const days = (ms: number) => ms / 86_400_000;

/**
 * How safe the data is, in one word and two sentences, from three facts:
 * whether the browser has promised to keep the storage, how old the last
 * backup is, and whether there is anything to lose yet.
 */
export function protection(input: ProtectionInput): Protection {
  const now = input.now ?? Date.now();
  const { persistence, lastBackupAt, records, reminderDays } = input;
  const age = lastBackupAt === null ? Infinity : days(now - lastBackupAt);
  const kept = persistence === 'persisted';

  if (records === 0) {
    return {
      level: 'empty',
      badge: 'Nothing to lose yet',
      headline: 'There is nothing in the notebook yet.',
      advice: 'Once you have entered something, come back and make your first backup.',
      urgent: false,
    };
  }

  if (lastBackupAt === null) {
    return {
      level: 'at-risk',
      badge: 'At risk',
      headline: 'You have never made a backup.',
      advice: 'Make one now. Everything is on this one device until you do.',
      urgent: true,
    };
  }

  if (age > reminderDays) {
    return {
      level: 'at-risk',
      badge: 'At risk',
      headline:
        age > reminderDays * 3
          ? `Your last backup is ${Math.round(age)} days old.`
          : `Your last backup is more than ${reminderDays} days old.`,
      advice: input.autoBackup
        ? 'Automatic backup has not run. Open the Backup page and save one by hand.'
        : 'Back up now. Anything entered since then exists only on this device.',
      urgent: true,
    };
  }

  if (!kept) {
    return {
      level: 'watch',
      badge: 'Backed up, storage not pinned',
      headline:
        persistence === 'unsupported'
          ? 'This browser will not promise to keep the data on the device.'
          : 'The browser has not promised to keep the data on this device.',
      advice:
        'Your backup is recent, so nothing would be lost. Install the app to the Home Screen and the browser usually agrees to keep it.',
      urgent: false,
    };
  }

  return {
    level: 'protected',
    badge: 'Protected',
    headline:
      age < 1
        ? 'Backed up today, and the browser has promised to keep the data on this device.'
        : `Backed up ${Math.max(1, Math.round(age))} day${Math.round(age) === 1 ? '' : 's'} ago, and the browser has promised to keep the data on this device.`,
    advice: input.autoBackup
      ? 'Automatic backup is on. Nothing for you to do.'
      : 'Keep making a backup at the end of each laboratory day.',
    urgent: false,
  };
}

/** "1.2 GB free of 8 GB" — only when the browser will say. */
export function spaceLine(f: StorageFacts): string | null {
  if (f.usage === undefined || f.quota === undefined || f.quota === 0) return null;
  const mb = (n: number) => (n >= 1024 * 1024 * 1024 ? `${(n / 1024 ** 3).toFixed(1)} GB` : `${Math.round(n / 1024 ** 2)} MB`);
  const pct = (f.usage / f.quota) * 100;
  const used = pct < 0.1 ? 'under 0.1 %' : `${pct.toFixed(pct < 10 ? 1 : 0)} %`;
  return `Using ${mb(f.usage)} of the ${mb(f.quota)} this browser allows — ${used} of it.`;
}

// ---------------------------------------------------------------------------
// The banner that sits on every screen
// ---------------------------------------------------------------------------

export type BannerLevel = 'none' | 'ok' | 'warn' | 'danger';

export interface BackupBanner {
  level: BannerLevel;
  /** Whole days since the last backup; Infinity when there has never been one. */
  days: number;
  /** The short line shown on the bar. */
  text: string;
  /** Whether the bar should be announced to a screen reader as important. */
  alert: boolean;
}

/** Amber at this many days without a backup. */
export const BACKUP_WARN_DAYS = 3;
/** Red at this many. */
export const BACKUP_DANGER_DAYS = 7;

/**
 * One line about the age of the last backup, for the bar that is on every
 * screen. Quiet for the first three days, amber to seven, red after that, and
 * red straight away when there is work on the device and no backup at all.
 *
 * It is deliberately not silent when all is well: a bar that only appears when
 * something is wrong teaches you to ignore the place it appears in.
 */
export function backupBanner(input: {
  lastBackupAt: number | null;
  records: number;
  now?: number;
}): BackupBanner {
  const now = input.now ?? Date.now();
  if (input.records === 0) return { level: 'none', days: Infinity, text: '', alert: false };
  if (input.lastBackupAt === null) {
    return { level: 'danger', days: Infinity, text: 'No backup yet', alert: true };
  }
  const exact = (now - input.lastBackupAt) / 86_400_000;
  const whole = Math.max(0, Math.floor(exact));
  const when = whole === 0 ? 'today' : whole === 1 ? 'yesterday' : `${whole} days ago`;
  const level: BannerLevel = exact >= BACKUP_DANGER_DAYS ? 'danger' : exact >= BACKUP_WARN_DAYS ? 'warn' : 'ok';
  return {
    level,
    days: whole,
    text: `Last backup: ${when}`,
    alert: level === 'danger',
  };
}
