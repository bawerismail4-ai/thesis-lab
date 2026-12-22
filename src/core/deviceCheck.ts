// The list of things only a real phone, in a real hand, can prove.
//
// Everything else in this app is checked by machine: the sums have tests, the
// screens are walked through by a browser on every build. But a browser in a
// data centre cannot tell you whether the app really installs on your iPhone,
// whether the camera button opens your camera, or whether a timer still rings
// after the screen has gone dark in your pocket. Those are the checks here,
// written as a job list with room to say what went wrong.

export type CheckState = 'untested' | 'worked' | 'failed';

export interface DeviceCheckItem {
  id: string;
  title: string;
  /** Why it is worth proving, in one sentence. */
  why: string;
  /** What to do, in order. */
  steps: string[];
  /** What you should see if it worked. */
  expect: string;
  /** What to do if it did not. */
  ifNot?: string;
  /** True for the handful that would cost you data if they were broken. */
  critical: boolean;
}

export interface CheckResult {
  state: CheckState;
  /** What went wrong, in the user's own words. */
  note?: string;
  /** When it was last answered. */
  at?: number;
}

export interface DeviceCheckRecord {
  /** Item id → what happened. */
  results: Record<string, CheckResult>;
  /** The app version the answers were given about. */
  version?: string;
  /** A short description of the device, written by the user or taken from the browser. */
  device?: string;
  startedAt?: number;
}

export const DEVICE_CHECKS: DeviceCheckItem[] = [
  {
    id: 'install',
    title: 'It installs on this device',
    why: 'An installed app keeps its data far longer than a page in a browser tab, and opens without the address bar.',
    steps: [
      'iPhone or iPad: open the app in Safari, tap the Share button, then "Add to Home Screen".',
      'Android: open it in Chrome, tap the three dots, then "Install app" or "Add to Home screen".',
      'Laptop: look for the install icon at the right of the address bar.',
      'Close the browser completely, then open the app from the home screen or desktop.',
    ],
    expect: 'The app fills the screen with no address bar, and your notebook is still there after the passcode.',
    ifNot: 'Settings → Install on your device explains what this browser offers. On iPhone it must be Safari, not Chrome.',
    critical: true,
  },
  {
    id: 'offline',
    title: 'It works with no internet at all',
    why: 'A lab basement has no signal. The whole point of this app is that it does not need one.',
    steps: [
      'Open the app once while you still have internet, so it can finish loading.',
      'Turn on Aeroplane mode (or turn off Wi-Fi and mobile data).',
      'Close the app completely and open it again from the home screen.',
      'Unlock it, open a section, add an entry, and save.',
    ],
    expect: 'Everything opens and saves exactly as before. Nothing says you are offline.',
    ifNot: 'Open it once more with internet on, leave it open for ten seconds, then try again: it may not have finished storing itself.',
    critical: true,
  },
  {
    id: 'camera',
    title: 'The camera button takes a photograph',
    why: 'Photographs of gels, tubes and screens are evidence, and they have to go in while you are at the bench.',
    steps: [
      'Open any entry with a photographs field (Preformulation, for example).',
      'Tap "Add photos" and choose "Take Photo" (iPhone) or the camera (Android).',
      'Take a picture and accept it.',
      'Save the entry, leave it, and open it again.',
    ],
    expect: 'The photograph appears straight away as a small picture, and is still there when you come back. Tapping it opens the full-size one.',
    ifNot: 'If the camera never opens, your browser has not been given permission to use it — check your phone\u2019s settings for Safari or Chrome.',
    critical: false,
  },
  {
    id: 'voice',
    title: 'A voice note records and plays back',
    why: 'Gloved hands cannot type. Bench mode lets you say what happened instead.',
    steps: [
      'Turn on Settings → Bench mode.',
      'Open an entry with a long-text field (Lab notebook, for example).',
      'Tap the 🎤 button, allow the microphone, say a sentence, and stop.',
      'Check the words that appear, then save.',
    ],
    expect: 'Your words appear in the box. If this browser cannot listen, the app says so instead of doing nothing.',
    ifNot: 'Speech recognition is not in every browser. On iPhone it needs Safari, and the phone must be allowed to use the microphone.',
    critical: false,
  },
  {
    id: 'timer',
    title: 'A timer still finishes after the screen goes dark',
    why: 'A twenty-minute step is useless if the timer stops the moment the phone sleeps in your pocket.',
    steps: [
      'Open Timers and start a two-minute timer.',
      'Lock the phone and put it down. Wait at least three minutes.',
      'Unlock the phone and open the app again.',
    ],
    expect: 'The timer shows that it finished, with the time it finished at — not a timer that is still counting or has gone back to zero.',
    ifNot: 'Note here which phone and which browser. The app works the end time out from the clock, so this should survive even a browser that was shut down.',
    critical: true,
  },
  {
    id: 'backup',
    title: 'A backup saves and really opens again',
    why: 'A backup you have never opened is not a backup. This is the single most important check on the list.',
    steps: [
      'Go to Backup and tap "1. Prepare backup", then "2. Save backup file".',
      'Save it somewhere off this device: Files, iCloud Drive, Google Drive, email it to yourself.',
      'In the same screen, use "Check a backup file" and pick the file you just saved.',
      'If you have a second device, restore it there with the same passcode.',
    ],
    expect: 'The check says how many entries and photographs are inside, and finds no problems.',
    ifNot: 'If the save was cancelled or went nowhere, there is a copy kept on the device under "Backups kept on this device" (unless the file was too big to keep one).',
    critical: true,
  },
  {
    id: 'passcode',
    title: 'The passcode really locks it',
    why: 'If the app opens without the passcode, everything in it is open to whoever picks up the phone.',
    steps: [
      'Lock the app (the Lock button, or wait for the automatic lock).',
      'Close it completely and open it again.',
      'Type the wrong passcode once, on purpose.',
      'Then type the right one.',
    ],
    expect: 'The wrong passcode is refused and nothing of your work shows behind it. The right one opens everything.',
    ifNot: 'If anything of your notebook is readable before the passcode, stop and write it here \u2014 that is serious.',
    critical: true,
  },
  {
    id: 'pdf',
    title: 'A PDF report comes out and opens',
    why: 'This is how the work leaves the app for a supervisor or a thesis chapter.',
    steps: [
      'Go to Export and make a PDF of one section.',
      'Save or share it, then open it in your phone\u2019s PDF viewer.',
      'Scroll to the end.',
    ],
    expect: 'A readable report with your entries in it, the date on the cover, and no blank or cut-off pages.',
    critical: false,
  },
  {
    id: 'word',
    title: 'A Word file opens in Word',
    why: 'A thesis chapter is written in Word, so the file has to open there without complaint.',
    steps: [
      'Go to Export → the Word (.docx) thesis builder, and make a document.',
      'Open it in Word, Pages or Google Docs.',
    ],
    expect: 'It opens without a repair message, with headings and tables in place.',
    critical: false,
  },
];

export const CRITICAL_CHECKS = DEVICE_CHECKS.filter((c) => c.critical).map((c) => c.id);

export function emptyRecord(now = Date.now(), version?: string, device?: string): DeviceCheckRecord {
  return { results: {}, startedAt: now, version, device };
}

export function stateOf(rec: DeviceCheckRecord | undefined, id: string): CheckState {
  return rec?.results[id]?.state ?? 'untested';
}

export interface CheckProgress {
  total: number;
  worked: number;
  failed: number;
  untested: number;
  /** Critical checks that have not been answered yet. */
  criticalLeft: string[];
  /** Critical checks that failed. */
  criticalFailed: string[];
  done: boolean;
  /** One line a person can read. */
  line: string;
}

export function progressOf(rec: DeviceCheckRecord | undefined): CheckProgress {
  const total = DEVICE_CHECKS.length;
  let worked = 0;
  let failed = 0;
  for (const c of DEVICE_CHECKS) {
    const s = stateOf(rec, c.id);
    if (s === 'worked') worked++;
    else if (s === 'failed') failed++;
  }
  const untested = total - worked - failed;
  const criticalLeft = CRITICAL_CHECKS.filter((id) => stateOf(rec, id) === 'untested');
  const criticalFailed = CRITICAL_CHECKS.filter((id) => stateOf(rec, id) === 'failed');
  const done = untested === 0;
  const line = failed
    ? `${failed} of ${total} did not work. ${worked} did, ${untested} not tried yet.`
    : done
      ? `All ${total} checks passed on this device.`
      : `${worked} of ${total} checked, ${untested} to go.`;
  return { total, worked, failed, untested, criticalLeft, criticalFailed, done, line };
}

/** A short, plain description of the device, with no name or account in it. */
export function describeDevice(ua = navigator.userAgent): string {
  const platform = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android phone or tablet'
        : /Mac OS X/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows PC'
            : /Linux/.test(ua)
              ? 'Linux computer'
              : 'this device';
  const browser = /CriOS/.test(ua)
    ? 'Chrome'
    : /EdgA?\//.test(ua)
      ? 'Edge'
      : /Firefox/.test(ua)
        ? 'Firefox'
        : /Chrome/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'this browser';
  return `${platform}, ${browser}`;
}

/** The whole check as plain text, to keep with the thesis or send to a supervisor. */
export function checkReportText(rec: DeviceCheckRecord | undefined, when = new Date()): string {
  const p = progressOf(rec);
  const mark = (s: CheckState) => (s === 'worked' ? '[x]' : s === 'failed' ? '[!]' : '[ ]');
  const lines = [
    'Thesis Lab — device check',
    `Device: ${rec?.device ?? 'not said'}`,
    `App version: ${rec?.version ?? 'not said'}`,
    `Checked: ${when.toLocaleString()}`,
    '',
    p.line,
    '',
  ];
  for (const c of DEVICE_CHECKS) {
    const r = rec?.results[c.id];
    lines.push(`${mark(r?.state ?? 'untested')} ${c.title}${c.critical ? ' (important)' : ''}`);
    if (r?.note) lines.push(`      what happened: ${r.note}`);
  }
  if (p.criticalFailed.length) {
    lines.push('', 'Important checks that did not work:');
    for (const id of p.criticalFailed) {
      const c = DEVICE_CHECKS.find((x) => x.id === id)!;
      lines.push(`  - ${c.title}`);
    }
  }
  lines.push('', 'This list is kept on this device only. It is not part of a backup,', 'because it describes this device and not your work.');
  return lines.join('\n');
}
