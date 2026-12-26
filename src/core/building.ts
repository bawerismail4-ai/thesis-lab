/**
 * What each object in the building opens.
 *
 * The building is a second way into the same screens as the menu, so it is
 * built from the same lists. Floors two and three are the simple case: every
 * bench there IS a section of the notebook, and carries that section's own
 * name, so the bench is named by the notebook and not by this file. The
 * reception, the library floor and the analysis floor hold tools rather than
 * sections, and those are written out below.
 *
 * Nothing in the menu may be missing from the building, and no section of the
 * notebook may be without a place to stand: tests/building.test.ts holds that.
 * A section the person adds goes to the writing floor's notebook, which is the
 * catch-all.
 */
import { BUILT, FLOORS, type FloorId, type StationId } from '../lab/floors';
import { menuItems } from './menu';
import { PREFORM_VIEWS } from './preform-hub';
import { QBD_VIEWS } from './qbd-hub';
import { UV_VIEWS } from './uv-hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

export interface LabLink {
  href: string;
  label: string;
  about: string;
}

export interface Station {
  id: StationId;
  floor: FloorId;
  name: string;
  /** A shorter name for the floor map. */
  short?: string;
  /** What it looks like, so it can be found by eye. */
  thing: string;
  line: string;
  links: LabLink[];
  /** The sections whose latest entries are shown under the links. */
  sections: string[];
  /** The section "New entry" adds to, where one is the obvious answer. */
  addTo?: string;
  /** The lift: it opens the floor guide, not a section. */
  lift?: boolean;
}

interface Plan {
  id: StationId;
  /** Left out on floors 2 and 3, where the section's own name is used. */
  name?: string;
  short?: string;
  thing: string;
  line?: string;
  screens?: [to: string, about: string, label?: string][];
  /** Sections by id, listed before the screens. */
  own?: string[];
  addTo?: string;
  lift?: boolean;
}

const tabs = (list: { href: string; about: string; label: string }[]): Plan['screens'] =>
  list.map((t) => [t.href, t.about, t.label] as [string, string, string]);

const LIFT: Plan = {
  id: 'lift',
  name: 'The lifts',
  thing: 'Lift doors',
  line: 'Every floor of the building, and what is on it.',
  lift: true,
};

const PLANS: Record<FloorId, Plan[]> = {
  '0': [
    LIFT,
    {
      id: 'screen',
      name: 'The big screen',
      thing: 'Curved screen across the lobby',
      line: 'Where the whole app opens: the dashboard, the project and how far it has come.',
      screens: [
        ['#/dashboard', 'Progress, the latest results and what is waiting.', 'Dashboard'],
        ['#/today', 'Time points, tasks and expiry dates for today.', 'Today'],
        ['#/readiness', 'How finished each chapter is.', 'Chapter readiness'],
        ['#/flow', 'Which batches are still in the study, and why.', 'The study so far'],
        ['#/search', 'Find a word in any entry.', 'Search'],
      ],
    },
    {
      id: 'clock',
      name: 'The clock',
      thing: 'Great clock above the lifts',
      line: 'The time, the date, and everything that is due.',
      screens: [
        ['#/today', 'What is due today.', 'Today'],
        ['#/timers', 'Several timers running at once.'],
        ['#/history', 'What was changed, and when.'],
      ],
      own: ['meetings'],
      addTo: 'meetings',
    },
    {
      id: 'reception',
      name: 'Reception desk',
      short: 'Reception',
      thing: 'Curved marble desk',
      line: 'Materials and inventory, and anything coming in or going out.',
      own: ['materials'],
      screens: [
        ['#/outside', 'Step out of the front doors and see the whole campus.', 'Outside: the campus'],
        ['#/import-data', 'Files from your instruments.'],
        ['#/export', 'One batch, one section or the whole thesis.'],
        ['#/compare', 'Two batches side by side.'],
      ],
      addTo: 'materials',
    },
    {
      id: 'coffee',
      name: 'Coffee bar',
      thing: 'Lit bar with the coffee machine',
      line: 'A break, and something to listen to.',
      screens: [
        ['#/music', 'Something to listen to while you work.'],
        ['#/whats-new', 'Every version, and what it changed.', 'What’s new'],
      ],
    },
    {
      id: 'lounge',
      name: 'The seats',
      thing: 'Sofas and armchairs',
      line: 'Settings, how the app looks, and your encrypted copy.',
      screens: [
        ['#/settings', 'Passcode, units, text size and how it looks.', 'Settings'],
        ['#/appearance', 'Typeface, colours, icons and this home screen.'],
        ['#/backup', 'Save or restore your encrypted copy.'],
        ['#/recovery', 'The paper key that opens your notebook.'],
        ['#/device-check', 'Whether this device can be trusted to keep it.'],
      ],
    },
  ],
  '1': [
    LIFT,
    {
      id: 'refs',
      name: 'The reference wall',
      short: 'References',
      thing: 'Lit shelves of books, A to Z',
      line: 'Every reference you have, standing on the shelf by its title.',
      own: ['library'],
      screens: [
        ['#/library', 'Everything the Library holds.', 'Library front page'],
        ['#/import-references', 'From Zotero, Mendeley, EndNote or PubMed.', 'Import references'],
        ['#/citations', 'A numbered list in the style you need.', 'Citations'],
      ],
      addTo: 'library',
    },
    {
      id: 'reading',
      name: 'Reading circle',
      thing: 'Ring of armchairs',
      line: 'What you have read, and what each chapter still needs.',
      screens: [
        ['#/readiness', 'How finished each chapter is.', 'Chapter readiness'],
        ['#/procedures', 'Written out, waiting for your changes.'],
      ],
    },
    {
      id: 'catalogue',
      name: 'The catalogue',
      thing: 'Tall search screen',
      line: 'Search the whole notebook, by any word.',
      screens: [['#/search', 'Find a word in any entry.', 'Search']],
    },
    {
      id: 'meet',
      name: 'Meeting room',
      thing: 'Round table under the big display',
      line: 'Everything you and Dr. Huner do together.',
      screens: [
        ['#/supervision', 'The weekly form, ready to print.', 'Supervision forms'],
        ['#/signoff', 'Approval without internet.'],
      ],
    },
    {
      id: 'tasks',
      name: 'Tasks board',
      thing: 'Board on the left wall',
      line: 'What was agreed, and who is doing it.',
      own: ['meetings'],
      screens: [['#/today', 'What is due today.', 'Today']],
      addTo: 'meetings',
    },
    {
      id: 'chat',
      name: 'Messages',
      thing: 'Board on the left wall',
      line: 'The conversation with your supervisor.',
      screens: [['#/supervisor', 'The conversation with your supervisor.']],
    },
    {
      id: 'forms',
      name: 'Forms',
      thing: 'Board on the left wall',
      line: 'The weekly supervision form and the sign-off.',
      screens: [
        ['#/supervision', 'The weekly form, ready to print.', 'Supervision forms'],
        ['#/signoff', 'Approval without internet.'],
      ],
    },
    {
      id: 'desk',
      name: 'Writing desk',
      thing: 'Wooden desk by the window',
      line: 'Where the chapters are written.',
      own: ['writing'],
      screens: [['#/thesis', 'Everything joined into one Word file.', 'Thesis builder (Word)']],
      addTo: 'writing',
    },
    {
      id: 'thesis',
      name: 'Thesis builder',
      thing: 'Stack of printed chapters',
      line: 'The chapters joined into one Word file.',
      screens: [
        ['#/thesis', 'Everything joined into one Word file.', 'Thesis builder (Word)'],
        ['#/export', 'One batch, one section or the whole thesis.'],
      ],
    },
    {
      id: 'figs',
      name: 'Figures and tables',
      short: 'Figures',
      thing: 'Pinboard of figures',
      line: 'The numbered lists, and the charts for the thesis.',
      screens: [
        ['#/figures', 'The numbered lists.'],
        ['#/charts', 'Charts for the thesis.'],
      ],
    },
    {
      id: 'book',
      name: 'Lab notebook',
      thing: 'Open notebook on the desk',
      line: 'Dated entries, photos and voice notes, and any section of your own.',
      own: ['notebook', 'procedures'],
      screens: [
        ['#/sections', 'Add a section of your own, or change its fields.', 'Add / edit sections'],
        ['#/history', 'What was changed, and when.'],
      ],
      addTo: 'notebook',
    },
    {
      id: 'music',
      name: 'Music',
      thing: 'Speaker by the shelves',
      line: 'Something to listen to while you work.',
      screens: [['#/music', 'Something to listen to while you work.']],
    },
  ],
  '2': [
    LIFT,
    {
      id: 'pre-materials',
      name: 'Materials as received',
      thing: 'Bench with the containers as received',
      screens: tabs(PREFORM_VIEWS),
    },
    { id: 'pre-gellan', name: 'Gellan gum solutions', thing: 'Bench with the gellan solutions' },
    { id: 'pre-drug', name: 'Drug solutions', thing: 'Bench with the drug solutions' },
    { id: 'pre-ph', name: 'pH and osmolality', thing: 'Bench with the pH meter' },
    { id: 'pre-binding', name: 'Drug binding', thing: 'Bench with the dialysis set' },
    { id: 'pre-snf', name: 'Simulated nasal fluid', thing: 'Bench with the nasal fluid' },
    { id: 'pre-components', name: 'Single components', thing: 'Bench of single components' },
    { id: 'pre-matrix', name: 'Combination matrix', thing: 'Rack of the combination matrix' },
    { id: 'pre-compatibility', name: 'Drug and excipient compatibility', thing: 'DSC, FTIR and XRD' },
    { id: 'pre-container', name: 'Container and spray device', thing: 'Spray devices and containers' },
    { id: 'pre-micro', name: 'Microbiology', thing: 'Laminar hood and incubator' },
    { id: 'pre-irritation', name: 'Nasal irritation (HET-CAM)', thing: 'HET-CAM station' },
    { id: 'pre-spray-perf', name: 'Spray performance', thing: 'Spray rig with the laser sheet' },
    { id: 'pre-stress', name: 'Stress testing', thing: 'Stress chamber and centrifuge' },
    {
      id: 'pre-gate',
      name: 'The decision gate',
      thing: 'The decision gate',
      screens: [['#/flow', 'A batch that fails goes no further.', 'The decision gate']],
    },
    {
      id: 'pre-handover',
      name: 'Factors and ranges',
      thing: 'Board of factors and ranges',
      screens: tabs(QBD_VIEWS),
    },
  ],
  '3': [
    LIFT,
    {
      id: 'doe',
      name: 'The design of experiments',
      thing: 'Hologram table of the design',
      screens: [['#/doe?tab=analysis', 'The design, the model behind each response, and the optimum.', 'Design and analysis']],
      addTo: 'design',
    },
    {
      id: 'batches',
      thing: 'Lit display of the batches that passed',
      screens: [
        ['#/doe?tab=batches', 'The batches the design calls for.', 'Batches in the design'],
        ['#/flow', 'A batch that fails goes no further.'],
        ['#/compare', 'Two batches side by side.'],
      ],
      addTo: 'batches',
    },
    { id: 'eval-feasibility', name: 'Incorporation and feasibility', thing: 'Incorporation bench' },
    { id: 'eval-appearance', name: 'Appearance and clarity', thing: 'Light box' },
    { id: 'eval-ph', name: 'pH and osmolality', thing: 'pH and osmolality bench' },
    { id: 'eval-viscosity', name: 'Viscosity', thing: 'Viscometer' },
    { id: 'eval-content', name: 'Drug content (HPLC)', thing: 'HPLC' },
    { id: 'eval-sol-gel', name: 'Sol-gel transition', thing: 'Gelation bath' },
    { id: 'eval-rheology', name: 'Rheology', thing: 'Rheometer' },
    { id: 'eval-mucoadhesion', name: 'Mucoadhesion', thing: 'Texture analyser' },
    { id: 'eval-release', name: 'In vitro release', thing: 'Franz cells' },
    { id: 'eval-permeation', name: 'Ex vivo permeation', thing: 'Ex vivo permeation bench' },
    { id: 'eval-spray', name: 'Spray pattern and droplets', thing: 'Spray rig' },
    { id: 'eval-cast', name: 'Nasal cast deposition', thing: 'Nasal cast' },
    { id: 'eval-residence', name: 'Nasal residence time', thing: 'Residence time bench' },
    {
      id: 'characterisation',
      thing: 'Device characterisation bay',
      screens: [['#/characterisation', 'The measurements that describe the product.', 'Full characterisation']],
    },
    { id: 'eval-invivo', name: 'In vivo study', thing: 'In vivo room' },
    { id: 'eval-stability', name: 'Stability', thing: 'Stability chambers' },
  ],
  '4': [
    LIFT,
    {
      id: 'statistics',
      name: 'Statistics',
      thing: 'Wall of statistics screens',
      line: 'Means, comparisons and release kinetics.',
      screens: [['#/analysis', 'Statistics and release kinetics.', 'Analysis']],
    },
    {
      id: 'surfaces',
      name: 'Response surfaces',
      short: 'Surfaces',
      thing: 'Hologram surface table',
      line: 'The model behind each response, the surface, and the optimum.',
      screens: [['#/doe?tab=analysis', 'The design, the model and the optimum.', 'Design and analysis']],
    },
    {
      id: 'import',
      name: 'Your data',
      thing: 'Import station',
      line: 'Files brought in from your instruments.',
      screens: [['#/import-data', 'Files from your instruments.']],
    },
    {
      id: 'modelling',
      name: 'Modelling',
      thing: 'Modelling desk',
      line: 'Predicting what the body would see.',
      screens: [['#/modelling', 'Predicting what the body would see.']],
    },
    {
      id: 'uv',
      name: 'UV and calibration',
      short: 'UV',
      thing: 'Spectrophotometer and prism',
      line: 'Wavelengths, standards and calibration curves.',
      screens: tabs(UV_VIEWS),
    },
    {
      id: 'calculators',
      name: 'Calculators',
      thing: 'Calculation bench',
      line: 'Dilutions, tonicity, dose and more.',
      screens: [['#/calculators', 'Dilutions, tonicity, dose and more.']],
    },
    {
      id: 'figures',
      name: 'Figures and charts',
      short: 'Figures',
      thing: 'Wall of figures',
      line: 'The charts and the numbered lists for the thesis.',
      screens: [
        ['#/charts', 'Charts for the thesis.'],
        ['#/figures', 'The numbered lists.'],
      ],
    },
    {
      id: 'verify',
      name: 'Check the sums',
      thing: 'Verification desk',
      line: 'The app’s sums beside published examples, and beside another program.',
      screens: [
        ['#/verification', 'The app’s sums beside published examples.'],
        ['#/crosscheck', 'The same numbers from another program.'],
      ],
    },
  ],
};

/** Floors two and three: the bench is the section, so it needs no plan of its own. */
const SECTION_FLOORS: FloorId[] = ['2', '3'];

/** Where a section with no bench of its own is kept. */
const CATCH_ALL = { floor: '1' as FloorId, station: 'book' };

const linkTo = (s: SectionSchema): LabLink => ({
  href: s.id === 'supervision' ? '#/supervision' : `#/s/${encodeURIComponent(s.id)}`,
  label: s.name,
  about: s.description || '',
});

const titleCase = (id: string) => id.replace(/^(pre|eval)-/, '').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Everything that opens something, floor by floor. */
export function buildingStations(v: Vault, chatOn: boolean): Record<FloorId, Station[]> {
  const named = new Map(menuItems(true).map((i) => [i.to, i]));
  const placed = new Set<string>(['supervision']);
  const out = {} as Record<FloorId, Station[]>;
  for (const floor of BUILT) {
    const known = new Set(FLOORS[floor].ids);
    out[floor] = (PLANS[floor] ?? [])
      .filter((p) => known.has(p.id))
      .map((p): Station => {
        const onSection = SECTION_FLOORS.includes(floor);
        const own = (onSection ? [p.id, ...(p.own ?? [])] : (p.own ?? [])).flatMap((id) => v.schema(id) ?? []);
        for (const s of own) placed.add(s.id);
        // A bench is a section, so it opens its own procedure as well: the
        // steps to follow, beside the boxes the readings go in.
        const steps: Plan['screens'] = onSection && !p.lift ? [['#/procedures', 'The written steps for this bench.', 'Procedure steps']] : [];
        const section0 = onSection ? own.find((x) => x.id === p.id) : undefined;
        // A bench whose section the notebook does not hold yet still opens:
        // it offers the page where that step is taken up.
        const start: Plan['screens'] =
          onSection && !p.lift && !section0
            ? [
                [
                  floor === '2' ? '#/preformulation?tab=plan' : '#/doe',
                  'This bench is not in your notebook yet. It is taken up here.',
                  'Add it to your notebook',
                ],
              ]
            : [];
        const screens = [...(p.screens ?? []), ...steps, ...start]
          .filter(([to]) => chatOn || !named.get(to)?.chatOnly)
          .map(([href, about, label]) => ({ href, about, label: label ?? named.get(href)?.label ?? href }));
        const section = section0;
        return {
          id: p.id,
          floor,
          name: section?.name ?? p.name ?? titleCase(p.id),
          ...(p.short ? { short: p.short } : {}),
          thing: p.thing,
          line: p.line ?? section?.description ?? '',
          links: [...own.map(linkTo), ...screens],
          sections: own.map((s) => s.id),
          ...(p.addTo && v.schema(p.addTo) ? { addTo: p.addTo } : onSection && section ? { addTo: section.id } : {}),
          ...(p.lift ? { lift: true } : {}),
        };
      });
  }
  // Anything the person has added, and any ready-made section whose bench is
  // on a floor that is not built yet, is kept with the lab notebook.
  const rest = v.schemas().filter((s) => !placed.has(s.id));
  const keeper = out[CATCH_ALL.floor]?.find((s) => s.id === CATCH_ALL.station);
  if (keeper) {
    keeper.links.push(...rest.map(linkTo));
    keeper.sections.push(...rest.map((s) => s.id));
  }
  const meet = out['1']?.find((s) => s.id === 'meet');
  if (meet) meet.sections.push('supervision');
  return out;
}

/** The same, as one flat list. */
export function allStations(v: Vault, chatOn: boolean): Station[] {
  return Object.values(buildingStations(v, chatOn)).flat();
}

/** Preformulation tools, which hang off the floor rather than one bench. */
export const FLOOR_TOOLS: Record<FloorId, LabLink[]> = {
  '0': [],
  '1': [],
  '2': (tabs(PREFORM_VIEWS) ?? []).map(([href, about, label]) => ({ href, about, label: label ?? href })),
  '3': [['#/doe', 'The design, the batches and every test.', 'Design of experiments']].map(([href, about, label]) => ({ href, about, label })),
  '4': [['#/analysis', 'Statistics and release kinetics.', 'Analysis']].map(([href, about, label]) => ({ href, about, label })),
};
