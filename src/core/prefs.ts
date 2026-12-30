// Device preferences that are not secret and are needed before unlocking
// (so the lock screen already has the right theme and text size).

import type { BackdropArt, BackdropStrength } from '../ui/Backdrop';

export interface Prefs {
  theme: 'light' | 'dark' | 'system';
  /**
   * The typeface. 'serif' is Tinos, the bundled Times-like font the app ships
   * with; 'sans' is whatever the device uses for its own screens. The rest are
   * bundled too - nothing is ever fetched from a font service.
   */
  font:
    | 'serif' | 'sans' | 'source' | 'lora' | 'plex' | 'inter'
    | 'cormorant' | 'garamond' | 'spectral' | 'manrope' | 'jost' | 'dmsans';
  /** Which light palette. 'lab' is the white-and-soft-blue the app ships with. */
  palette: 'lab' | 'graphite' | 'oxford' | 'instrument' | 'burgundy' | 'navy' | 'linen';
  /** Which dark palette, chosen separately from the light one. */
  dark: 'midnight' | 'carbon' | 'ink' | 'dusk' | 'claret' | 'admiral' | 'noir';
  /** Icons drawn inside the app, the emoji, or no icons at all. */
  icons: 'line' | 'symbol' | 'none';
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
  /** What the app opens on: the campus outside, the 3D laboratory, or the plain dashboard. */
  home: 'outside' | 'dashboard';
  /**
   * What unlocking does.
   *
   * 'hall' puts you in the entrance hall for a moment, standing in the room,
   * and you walk on through a door. 'work' goes straight to whatever home is
   * - for the days when you only want to write down a weight. Either way the
   * hall is still what you sign in through; this is only about afterwards.
   */
  arrive: 'hall' | 'work';
  /** What is drawn behind the page, if anything. */
  backdrop: BackdropArt;
  /** How strongly it is drawn. */
  backdropStrength: BackdropStrength;
  /** Music: off until it is asked for, and off again every time the app is locked. */
  music: boolean;
  /** How loud, 0 to 1. */
  musicVolume: number;
  /** Which built-in piece, or the id of one of your own tracks. */
  musicTrack: string;
  /** Play the whole list in a random order rather than in turn. */
  musicShuffle: boolean;
}

const KEY = 'thesis-lab-prefs';
export const DEFAULTS: Prefs = { theme: 'dark', font: 'manrope', palette: 'lab', dark: 'carbon', icons: 'line', fontScale: 1, autoLockMinutes: 5, backupReminderDays: 7, expiryWarnDays: 30, autocorrect: true, autoBackup: false, keepBackups: 5, bench: false, benchNoLock: false, privacyBlur: true, panicLock: false, lockWhenHidden: false, keepOriginals: false, balanceReadability: 0.1, balanceRepeatability: null, home: 'outside', arrive: 'hall', backdrop: 'gellan', backdropStrength: 'soft', music: false, musicVolume: 0.65, musicTrack: 'junction', musicShuffle: false };

export function loadPrefs(): Prefs {
  try {
    const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Prefs;
    const moved = migrate(saved);
    // A migration that is not written down happens once and is then undone by
    // the next launch, because what is on disk has not changed - and the flag
    // that says "already moved" HAS, so it never runs again either. Write it
    // back here rather than through savePrefs, which also touches the page and
    // may run before there is a page to touch.
    if (moved !== saved) {
      try {
        localStorage.setItem(KEY, JSON.stringify(moved));
      } catch {
        // storage full or private mode: the move holds until the app closes
      }
    }
    return moved;
  } catch {
    return { ...DEFAULTS };
  }
}

/**
 * Carry a preference saved by an older version forward.
 *
 * Initials in a tinted square were offered for a while and then withdrawn -
 * they read as a filing cabinet rather than a notebook. Anyone who chose them
 * gets the drawn icons instead, which is what they were reaching for. Dropping
 * the option without this would leave their app with no icons at all and no
 * clue why.
 *
 * The 3D lab was the third home screen, and it has been retired: its five
 * floors are now twelve rooms of the campus, each rendered far better than
 * the building ever was. An app that still has 'lab' saved would open on a
 * screen that no longer exists, so it is moved to the campus - which is the
 * same place, built properly.
 *
 * The home screen is the other one. The campus outside is now the front door,
 * but a preference saved before it existed cannot have said so, so an app
 * that has been used for months would keep opening on the old screen and the
 * new default would reach nobody who already had the app. This moves each
 * device across once, and remembers that it has, so that a choice made AFTER
 * the move is never overridden: change it in Appearance and it stays changed.
 */
const MOVED = 'thesis-lab-home-moved-outside';
const FONT_MOVED = 'thesis-lab-font-2';
const DARK_MOVED = 'thesis-lab-dark-1';

function migrate(p: Prefs): Prefs {
  let out = p;
  if ((out.icons as string) === 'mono') out = { ...out, icons: 'line' };
  if ((out.home as string) === 'lab') out = { ...out, home: 'outside' };
  try {
    if (!localStorage.getItem(MOVED)) {
      localStorage.setItem(MOVED, '1');
      out = { ...out, home: 'outside' };
    }
    // The reading font used to default to Tinos, a Times. It reads well on
    // paper and made the app look like a printed journal on a screen. Anyone
    // still sitting on that old default is moved across once, and once only:
    // the flag below means that choosing Tinos deliberately, afterwards,
    // sticks for good.
    if (!localStorage.getItem(FONT_MOVED)) {
      localStorage.setItem(FONT_MOVED, '1');
      if ((out.font as string) === 'serif') out = { ...out, font: 'manrope' };
    }
    // The app used to follow the phone's light or dark setting. Every room
    // and every aerial in it is a night render, lit from inside, and a white
    // page around a night picture makes the picture look like a hole cut in
    // the page. So the app is dark now, once: anyone who then chooses light
    // in Appearance keeps light for good.
    if (!localStorage.getItem(DARK_MOVED)) {
      localStorage.setItem(DARK_MOVED, '1');
      if ((out.theme as string) === 'system') out = { ...out, theme: 'dark', dark: 'carbon' };
    }
  } catch {
    // private mode: the new default applies, and nothing is remembered
  }
  return out;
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
  root.dataset.palette = p.palette ?? 'lab';
  root.dataset.dark = p.dark ?? 'midnight';
  root.dataset.icons = p.icons ?? 'line';
  root.dataset.bench = p.bench ? 'on' : 'off';
  root.style.fontSize = `${p.fontScale * 100}%`;
  // The browser paints the address bar and the task switcher with this, so it
  // has to follow the palette or the app has a stripe of the wrong colour
  // above it.
  const bar = getComputedStyle(root).getPropertyValue('--surface').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar || (dark ? '#121a26' : '#ffffff'));
}
