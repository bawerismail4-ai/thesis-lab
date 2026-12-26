/**
 * The menu, as a list rather than as a wall.
 *
 * The sidebar grew one line at a time, and every new screen was added to a
 * single heading called "Tools". By the time there were twenty-six of them it
 * was a column of unrelated words - a chapter of the thesis, then a stopwatch,
 * then the backup, then the music - in which nothing could be found by
 * looking, only by reading from the top.
 *
 * They are grouped here, in the order the work happens: the chapters you are
 * writing, the things you use at the bench, the ways of checking what you
 * found, the things you make from it, the notebook's own machinery, and last
 * how the app looks. The grouping lives in this file, away from the markup,
 * so that it can be read and tested as the list it is.
 */

export interface MenuItem {
  /** Where it goes, as a route with its hash, e.g. '#/timers'. */
  to: string;
  /** The emoji or glyph beside it; an empty string means the Icon default. */
  icon: string;
  label: string;
  /** Only shown when the supervisor chat is switched on. */
  chatOnly?: boolean;
}

export interface MenuGroup {
  /** The heading above the group. */
  heading: string;
  /** One line saying what the group is for, for the test that checks each is distinct. */
  about: string;
  items: MenuItem[];
}

export const MENU: MenuGroup[] = [
  {
    heading: 'Chapters',
    about: 'The parts of the thesis, each with its own plan and its own sections.',
    items: [
      { to: '#/preformulation', icon: '⚗️', label: 'Preformulation' },
      { to: '#/doe', icon: '🧪', label: 'DoE' },
      { to: '#/uv', icon: '📈', label: 'UV and calibration' },
      { to: '#/qbd', icon: '🎯', label: 'Quality by Design' },
      { to: '#/analysis', icon: '📊', label: 'Analysis' },
      { to: '#/modelling', icon: '🫀', label: 'In-silico modelling' },
    ],
  },
  {
    heading: 'At the bench',
    about: 'What you open while your hands are busy and the experiment is running.',
    items: [
      { to: '#/procedures', icon: '', label: 'Ready-made procedures' },
      { to: '#/timers', icon: '⏱', label: 'Timers' },
      { to: '#/calculators', icon: '🧮', label: 'Calculators' },
      { to: '#/import-data', icon: '📊', label: 'Import measurements' },
      { to: '#/flow', icon: '🚦', label: 'Batch flow' },
      { to: '#/characterisation', icon: '🔎', label: 'Characterisation' },
    ],
  },
  {
    heading: 'Checking',
    about: 'Showing that a number is right, and getting someone else to agree.',
    items: [
      { to: '#/verification', icon: '✓', label: 'Checked against the source' },
      { to: '#/crosscheck', icon: '🔁', label: 'Checked in another program' },
      { to: '#/signoff', icon: '', label: 'Supervisor sign-off' },
      { to: '#/supervisor', icon: '💬', label: 'Supervisor', chatOnly: true },
    ],
  },
  {
    heading: 'Writing up',
    about: 'Turning what you recorded into the things you hand in.',
    items: [
      { to: '#/figures', icon: '🖼️', label: 'Figures and tables' },
      { to: '#/charts', icon: '📈', label: 'Draw figures' },
      { to: '#/compare', icon: '🔬', label: 'Compare photos' },
      { to: '#/export', icon: '📄', label: 'Export PDF' },
    ],
  },
  {
    heading: 'Your notebook',
    about: 'Keeping the notebook safe, and putting it back when something goes wrong.',
    items: [
      // The backup's own icon changes to a warning when one is overdue, so it
      // is filled in where the menu is drawn rather than fixed here.
      { to: '#/backup', icon: '', label: 'Backup' },
      { to: '#/history', icon: '↩️', label: 'Changes & undo' },
      { to: '#/recovery', icon: '🔑', label: 'Recovery sheet' },
      { to: '#/device-check', icon: '', label: 'Device check' },
    ],
  },
  {
    heading: 'How it looks',
    about: 'The theme, the font, the music, and everything else you set once.',
    items: [
      { to: '#/outside', icon: '🏛️', label: 'Outside: the campus' },
      { to: '#/appearance', icon: '🎨', label: 'Appearance' },
      { to: '#/music', icon: '🎵', label: 'Music' },
      { to: '#/settings', icon: '⚙️', label: 'Settings' },
    ],
  },
];

/** Every item in the menu, in the order it is drawn. */
export function menuItems(chatOn: boolean): MenuItem[] {
  return MENU.flatMap((g) => g.items.filter((i) => !i.chatOnly || chatOn));
}

/**
 * The headings the app itself puts on sections.
 *
 * It matters whether a heading was chosen by the app or typed by the person
 * using it. A heading the app invented, left standing over a single section,
 * is just a label with a label above it - "METHODS", and under it one line.
 * A heading SOMEBODY CHOSE is different: they meant it, it is how they think
 * about their own work, and it stays whether one section sits under it or
 * nine. So only the names in this list are allowed to disappear.
 */
const APP_HEADINGS = new Set(
  [
    'Methods',
    'Supervision',
    'Library',
    'Preformulation',
    'Evaluation',
    'Analysis',
    'Formulation batches',
    'Quality by Design',
    'UV and calibration',
    'Sections',
  ].map((h) => h.toLowerCase()),
);

/** Whether a one-section heading may be hidden: only if the app wrote it. */
export function headingIsOurs(heading: string): boolean {
  return APP_HEADINGS.has(heading.trim().toLowerCase());
}
