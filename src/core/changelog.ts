// What changed, in words a person who does not write software can read.
//
// Every entry answers one question: what can I do now that I could not do
// before, or what is safer than it was? Version numbers are here so that a
// screen can say "you are running this one", not because they mean anything
// on their own.

export interface ChangeEntry {
  version: string;
  /** The day the version was finished, as YYYY-MM-DD. */
  date: string;
  /** One line: what this version is about. */
  headline: string;
  /** The changes themselves, each a complete sentence. */
  items: string[];
}

export const CHANGELOG: ChangeEntry[] = [
  {
    version: '1.0.0',
    date: '2026-12-22',
    headline: 'The release check: safe to trust with a thesis.',
    items: [
      'Your work can leave the app at any time in plain formats: a folder of CSV and JSON files, your photographs, and the PDF reports, readable in fifty years without this app.',
      'The passcode is checked for strength as you type, a long passphrase is offered if you want one, and the paper recovery key is put in front of you on the first run.',
      'Every procedure is stamped "DRAFT — not validated by supervisor" until somebody signs or reviews it, on the screen and in every PDF.',
      'Every calculator carries a worked example with its source, and every statistic now says which test was used, how many readings went into it, and which assumptions were actually checked.',
      'Photographs keep a tiny copy for lists, so a notebook with hundreds of them stays quick, and a backup of a photo-heavy notebook no longer stalls.',
      'A new Device check screen lists the nine things only a real phone can prove, and keeps your answers.',
      'This screen: the version you are running, when it was built, and what changed.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-20',
    headline: 'Data safety first.',
    items: [
      'A bar on every screen says how old your last backup is, and turns red when it is too old.',
      'The app asks the browser to protect its storage from automatic clean-up, and says plainly whether the browser agreed.',
      'A backup is made and checked before the app ever changes how data is stored.',
      'The number of rounds between a guessed passcode and your data went from 600,000 to 2,000,000; an older notebook is re-locked with the new figure the first time it is opened.',
      'The supervisor conversation is off and out of sight unless you turn it on under Advanced.',
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-18',
    headline: 'Writing the thesis, not just filling it in.',
    items: [
      'A Word (.docx) thesis builder, so chapters come out ready to edit.',
      'Figures and tables are numbered and captioned for you.',
      'A methods section is drafted from the work you actually recorded.',
      'Photographs can be compared side by side at a fixed scale.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-16',
    headline: 'Trust: who checked what, and when.',
    items: [
      'Entries can be marked as checked against the source, with a list of what is still unchecked.',
      'Statistics can be cross-checked against R or Minitab, with the two sets of numbers side by side.',
      'A supervisor can sign off work offline, and the signature travels with the entry.',
      'Every change is written into a chain that shows if anything was altered afterwards.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    headline: 'At the bench.',
    items: [
      'A day planner that shows what is due today.',
      'Timers that keep counting while the screen is locked.',
      'Bench mode: big buttons, strong contrast, the screen kept awake, and voice notes for gloved hands.',
      'A deviation can be recorded against any step of a procedure.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-10',
    headline: 'The science behind the notebook.',
    items: [
      'Design of experiments: factorial, screening, response surface and mixture designs, with the analysis to match.',
      'A statistics toolkit that explains its answers in words as well as numbers.',
      'Nasal in situ gel calculators: osmolarity, tonicity, buffers, spray dose, permeation.',
      'Pharmacokinetics, IVIVC and a PBPK model, all worked out on the device.',
    ],
  },
];

export function currentVersion(): string {
  try {
    return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : 'unknown';
  } catch {
    return 'unknown';
  }
}

export function builtAt(): Date | null {
  try {
    const raw = typeof __BUILT_AT__ === 'string' ? __BUILT_AT__ : '';
    const d = raw ? new Date(raw) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
  } catch {
    return null;
  }
}

/** The entry for a version, if this app knows about it. */
export function entryFor(version: string): ChangeEntry | undefined {
  return CHANGELOG.find((c) => c.version === version);
}

/** Compare two version numbers the ordinary way: 1.10.0 is newer than 1.9.0. */
export function compareVersions(a: string, b: string): number {
  // A part that is missing counts as zero, so "1.2" and "1.2.0" are the same
  // version and neither one throws the comparison off.
  const parts = (v: string) => {
    const [x = 0, y = 0, z = 0] = v.split('.').map((p) => Number.parseInt(p, 10) || 0);
    return [x, y, z];
  };
  const [a1, a2, a3] = parts(a);
  const [b1, b2, b3] = parts(b);
  return a1 - b1 || a2 - b2 || a3 - b3;
}

/** Everything that arrived after the version the person last saw. */
export function changesSince(seen: string | undefined, now = currentVersion()): ChangeEntry[] {
  if (!seen) return [];
  return CHANGELOG.filter((c) => compareVersions(c.version, seen) > 0 && compareVersions(c.version, now) <= 0);
}

/** The whole list as plain text, for keeping or sending. */
export function changelogText(now = currentVersion()): string {
  const lines = [`Thesis Lab — what changed`, `You are running version ${now}.`, ''];
  for (const c of CHANGELOG) {
    lines.push(`${c.version} — ${c.date}${c.version === now ? '  (the version you are running)' : ''}`);
    lines.push(`  ${c.headline}`);
    for (const i of c.items) lines.push(`  - ${i}`);
    lines.push('');
  }
  return lines.join('\n');
}
