// Device preferences that are not secret and are needed before unlocking
// (so the lock screen already has the right theme and text size).

export interface Prefs {
  theme: 'light' | 'dark' | 'system';
  /** 'serif' is the bundled Times-like font; 'sans' is the plain system font. */
  font: 'serif' | 'sans';
  fontScale: number; // 0.875 … 1.375
  autoLockMinutes: number;
  backupReminderDays: number;
  /** Correct spelling and spacing automatically while you type. */
  autocorrect: boolean;
  /** Warn this many days before a material expires. */
  expiryWarnDays: number;
  /** Write a backup to the chosen folder by itself, when the browser allows it. */
  autoBackup: boolean;
  /** How many of the most recent backups to keep on the device. */
  keepBackups: number;
  /** Bench mode: big targets, strong contrast, the screen kept awake. */
  bench: boolean;
  /** In bench mode, hold off the automatic lock while the screen is kept awake. */
  benchNoLock: boolean;
  /** Cover the screen while the app is in the background, so the app switcher shows nothing. */
  privacyBlur: boolean;
  /** Show the panic button, and let two presses of Escape lock the app at once. */
  panicLock: boolean;
  /** Lock the moment the app goes into the background, without waiting for the minutes above. */
  lockWhenHidden: boolean;
  /**
   * Keep the untouched picture from the camera as well as the smaller one the
   * app stores. Off by default: a phone picture is about ten times bigger than
   * the stored copy, and a notebook full of them fills the device and makes
   * backups slow. Turn it on for pictures that must be kept exactly as taken.
   */
  keepOriginals: boolean;
  /**
   * The balance in the laboratory, so the weighing sheet can tell you when an
   * amount is too small for it. Kept per device, not in the notebook: the
   * balance belongs to the bench, not to the data.
   */
  balanceReadability: number;
  /** Its repeatability as a standard deviation in milligrams, if measured. */
  balanceRepeatability: number | null;
}

const KEY = 'thesis-lab-prefs';
const DEFAULTS: Prefs = { theme: 'system', font: 'serif', fontScale: 1, autoLockMinutes: 5, backupReminderDays: 7, expiryWarnDays: 30, autocorrect: true, autoBackup: false, keepBackups: 5, bench: false, benchNoLock: false, privacyBlur: true, panicLock: false, lockWhenHidden: false, keepOriginals: false, balanceReadability: 0.1, balanceRepeatability: null };

export function loadPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // storage full or private mode: the choice still applies until the app closes
  }
  applyPrefs(p);
}

export function applyPrefs(p: Prefs) {
  const root = document.documentElement;
  const dark =
    p.theme === 'dark' || (p.theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.font = p.font ?? 'serif';
  root.dataset.bench = p.bench ? 'on' : 'off';
  root.style.fontSize = `${p.fontScale * 100}%`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121a26' : '#ffffff');
}
