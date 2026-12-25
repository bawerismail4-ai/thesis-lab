/**
 * What each object in the 3D lab opens.
 *
 * The hall is a second way into the same screens as the menu, so it is built
 * from the same lists: the hubs decide which sections belong to Quality by
 * Design or to Evaluation, the menu decides which tools exist. A section the
 * person adds goes to the object of the heading they gave it, and one that
 * belongs nowhere else is kept with the lab notebook - nothing may exist in
 * the menu and be missing here. tests/labHome.test.ts holds that.
 */
import type { StationId } from '../lab/places';
import type { SectionSchema } from './types';
import type { Vault } from './vault';
import { stageSections } from './doe-hub';
import { menuItems } from './menu';
import { PREFORM_VIEWS, preformSections } from './preform-hub';
import { QBD_VIEWS, qbdSections } from './qbd-hub';
import { UV_VIEWS, uvSections } from './uv-hub';

export interface LabLink {
  href: string;
  label: string;
  about: string;
}

export interface LabStation {
  id: StationId;
  name: string;
  /** A shorter name for the floor map, where the full one would not fit. */
  short?: string;
  /** What the object looks like, so it can be found by eye. */
  thing: string;
  line: string;
  links: LabLink[];
  /** The sections whose latest entries are shown under the links. */
  sections: string[];
  /** The section "New entry" adds to, where one is the obvious answer. */
  addTo?: string;
}

interface Plan {
  id: StationId;
  name: string;
  short?: string;
  thing: string;
  line: string;
  /** Screens, as [route, what it is for]; the name comes from the menu where there is one. */
  screens: [to: string, about: string, label?: string][];
  /** Sections by id, listed before the screens. */
  own?: string[];
  /** A whole hub's sections, listed after the screens. */
  hub?: (v: Vault) => SectionSchema[];
  addTo?: string;
}

const tabs = (list: { href: string; about: string; label: string }[]): Plan['screens'] =>
  list.map((t) => [t.href, t.about, t.label]);

const PLANS: Plan[] = [
  {
    id: 'today',
    name: 'Today',
    thing: 'Glass display by the entrance',
    line: 'What is due, what is late, and what comes next.',
    screens: [
      ['#/today', 'Time points, tasks and expiry dates for today.', 'Today'],
      ['#/dashboard', 'Thesis progress and the latest results.', 'Dashboard'],
      ['#/search', 'Find a word in any entry.', 'Search'],
      ['#/timers', 'Several timers running at once.'],
    ],
    own: ['meetings'],
    addTo: 'meetings',
  },
  {
    id: 'library',
    name: 'Library',
    thing: 'Round wall of books',
    line: 'References, citations and chapter readiness.',
    own: ['library'],
    screens: [
      ['#/library', 'Everything the Library holds.', 'Library front page'],
      ['#/import-references', 'From Zotero, Mendeley, EndNote or PubMed.', 'Import references'],
      ['#/citations', 'A numbered list in the style you need.', 'Citations'],
      ['#/readiness', 'How finished each chapter is.', 'Chapter readiness'],
    ],
    addTo: 'library',
  },
  {
    id: 'materials',
    name: 'Materials & inventory',
    short: 'Materials',
    thing: 'Glass storage tower',
    line: 'Drug, polymers and reagents, with batch and expiry.',
    own: ['materials'],
    screens: [],
    addTo: 'materials',
  },
  {
    id: 'preformulation',
    name: 'Preformulation',
    thing: 'Bench with two robot arms',
    line: 'What must be known before the design begins.',
    screens: tabs(PREFORM_VIEWS),
    hub: preformSections,
  },
  {
    id: 'qbd',
    name: 'Quality by Design',
    thing: 'Golden target rings',
    line: 'Quality targets and the risks behind them.',
    screens: tabs(QBD_VIEWS),
    hub: qbdSections,
  },
  {
    id: 'doe',
    name: 'Experimental design',
    thing: 'Hologram table',
    line: 'Factors, runs, response surfaces and the optimum.',
    screens: [['#/doe?tab=analysis', 'The design, the model behind each response, and the optimum.', 'Design and analysis']],
    hub: (v) => stageSections(v, 'analysis'),
    addTo: 'design',
  },
  {
    id: 'batches',
    name: 'Formulation batches',
    thing: 'Lit marble display of nasal sprays',
    line: 'What went into each batch, and how it was made.',
    hub: (v) => stageSections(v, 'batches'),
    screens: [
      ['#/doe?tab=batches', 'The batches the design calls for.', 'Batches in the design'],
      ['#/flow', 'A batch that fails goes no further.'],
      ['#/compare', 'Two batches side by side.'],
    ],
    addTo: 'batches',
  },
  {
    id: 'evaluation',
    name: 'Evaluation tests',
    thing: 'Release station with six vessels',
    line: 'Every measurement you make on a batch.',
    screens: [
      ['#/doe?tab=evaluation', 'All the tests, and what each one answers.', 'Overview of the tests'],
      ['#/characterisation', 'The measurements that describe the product.'],
    ],
    hub: (v) => stageSections(v, 'evaluation'),
  },
  {
    id: 'uv',
    name: 'UV and calibration',
    thing: 'Spectrophotometer and glass prism',
    line: 'Wavelengths, standards and calibration curves.',
    screens: tabs(UV_VIEWS),
    hub: uvSections,
  },
  {
    id: 'analysis',
    name: 'Analysis',
    thing: 'Curved screen',
    line: 'Statistics, release kinetics, models and calculators.',
    screens: [
      ['#/analysis', 'Statistics and release kinetics.'],
      ['#/modelling', 'Predicting what the body would see.'],
      ['#/calculators', 'Dilutions, tonicity, dose and more.'],
      ['#/charts', 'Charts for the thesis.'],
      ['#/import-data', 'Files from your instruments.'],
      ['#/verification', 'The app’s sums beside published examples.'],
      ['#/crosscheck', 'The same numbers from another program.'],
    ],
  },
  {
    id: 'notebook',
    name: 'Lab notebook',
    thing: 'Marble writing desk',
    line: 'Dated entries, photos and voice notes.',
    own: ['notebook', 'procedures'],
    screens: [
      ['#/procedures', 'Written out, waiting for your changes.'],
      ['#/history', 'What was changed, and when.'],
      ['#/sections', 'Add a section of your own, or change its fields.', 'Add / edit sections'],
    ],
    addTo: 'notebook',
  },
  {
    id: 'writing',
    name: 'Thesis writing',
    thing: 'Reading lounge',
    line: 'Chapters, figures and the Word file.',
    own: ['writing'],
    screens: [
      ['#/thesis', 'Everything joined into one Word file.', 'Thesis builder (Word)'],
      ['#/figures', 'The numbered lists.'],
    ],
    addTo: 'writing',
  },
  {
    id: 'supervision',
    name: 'Supervision',
    thing: 'Round meeting table',
    line: 'Meetings, weekly forms and sign-off.',
    screens: [
      ['#/supervision', 'The weekly form, ready to print.', 'Supervision forms'],
      ['#/signoff', 'Approval without internet.'],
      ['#/supervisor', 'The conversation with your supervisor.'],
    ],
  },
  {
    id: 'export',
    name: 'Export PDF',
    thing: 'Printing tower',
    line: 'Reports for one batch, one section or everything.',
    screens: [['#/export', 'One batch, one section or the whole thesis.']],
  },
  {
    id: 'backup',
    name: 'Backup and safety',
    thing: 'Vault door',
    line: 'Your encrypted copy. It never leaves your device without you.',
    screens: [
      ['#/backup', 'Save or restore your encrypted copy.'],
      ['#/recovery', 'The paper key that opens your notebook.'],
      ['#/device-check', 'Whether this device can be trusted to keep it.'],
      ['#/settings', 'Passcode, units and text size.'],
      ['#/appearance', 'Typeface, colours, icons and this home screen.'],
      ['#/music', 'Something to listen to while you work.'],
      ['#/whats-new', 'Every version, and what it changed.', 'What’s new'],
    ],
  },
];

const linkTo = (s: SectionSchema): LabLink => ({
  href: s.id === 'supervision' ? '#/supervision' : `#/s/${encodeURIComponent(s.id)}`,
  label: s.name,
  about: s.description || '',
});

export function labStations(v: Vault, chatOn: boolean): LabStation[] {
  const named = new Map(menuItems(true).map((i) => [i.to, i]));
  const placed = new Set<string>(['supervision']);
  const stations = PLANS.map((p): LabStation => {
    const own = (p.own ?? []).flatMap((id) => v.schema(id) ?? []);
    const hub = (p.hub?.(v) ?? []).filter((s) => !own.includes(s));
    for (const s of [...own, ...hub]) placed.add(s.id);
    const screens = p.screens
      .filter(([to]) => chatOn || !named.get(to)?.chatOnly)
      .map(([href, about, label]) => ({ href, about, label: label ?? named.get(href)?.label ?? href }));
    return {
      id: p.id,
      name: p.name,
      short: p.short,
      thing: p.thing,
      line: p.line,
      links: [...own.map(linkTo), ...screens, ...hub.map(linkTo)],
      sections: [...own, ...hub].map((s) => s.id),
      addTo: p.addTo && v.schema(p.addTo) ? p.addTo : undefined,
    };
  });
  const rest = v.schemas().filter((s) => !placed.has(s.id));
  const notebook = stations.find((s) => s.id === 'notebook')!;
  notebook.links.push(...rest.map(linkTo));
  notebook.sections.push(...rest.map((s) => s.id));
  stations.find((s) => s.id === 'supervision')!.sections.push('supervision');
  return stations;
}
