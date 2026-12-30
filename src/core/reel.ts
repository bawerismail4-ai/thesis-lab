// The reel: the whole app as one list of blocks you scroll through.
//
// WHY THIS EXISTS
// The app was thirteen separate screens reached from a menu, plus a dashboard
// in a different visual language on top. Two languages in one app reads as a
// mistake however good each one is. The sites this is modelled on are one
// page: you land at the top and scroll, and everything the site has to say
// goes past you in order.
//
// So the home screen is now the whole app in order, and the menu jumps you
// down it rather than taking you somewhere else.
//
// WHERE THE ORDER COMES FROM
// Not a list written here. The blocks are built from the sections that exist
// in the notebook, grouped by the heading each section already carries, in
// the order the menu already uses, followed by the app's own screens. That
// matters: a section the person adds themselves gets a place in the reel
// without anyone editing this file, and nothing in the app can go missing
// from the scroll by being forgotten here.
//
// WHAT A BLOCK IS NOT
// It is not the section's data-entry form. Thirteen chapters of forms in one
// page would be unusable and slow, and you would never find the row you
// wanted. A block is the section at a glance - what it holds, how much, when
// it was last touched - and the way in.

import type { SectionSchema } from './types';
import type { Vault } from './vault';
import { MENU } from './menu';

export interface ReelItem {
  /** Where it goes, as a route with its hash. */
  to: string;
  label: string;
  /** Entries in it, for a section; absent for one of the app's own screens. */
  count?: number;
  /** When it was last written to, or null if never. */
  last?: number | null;
}

export interface ReelBlock {
  /** Stable id for the anchor the menu jumps to. */
  key: string;
  title: string;
  /** One line about what this part of the work is. */
  blurb: string;
  /** The room render behind it, or none for a block with no room. */
  shot?: string;
  items: ReelItem[];
  /** Entries across every section in it. */
  entries: number;
  /** Sections in it that hold something, and how many there are. */
  started: number;
  total: number;
}

/**
 * The room each heading happens in.
 *
 * A heading with no room here still gets a block; it simply has no picture
 * behind it, which is better than showing the wrong room.
 */
const ROOMS: Record<string, string> = {
  'preformulation': 'wings/preform-bench-f.webp',
  'methods': 'wings/preform-instruments-f.webp',
  'quality by design': 'wings/qbd-table-f.webp',
  'uv and calibration': 'wings/uv-bench-f.webp',
  'formulation batches': 'wings/doe-batching-f.webp',
  'evaluation': 'wings/doe-evaluation-f.webp',
  'stability': 'wings/stability-chambers-f.webp',
  'analysis': 'wings/analysis-hplc-f.webp',
  'library': 'wings/pavilion-library-f.webp',
  'supervision': 'wings/pavilion-supervision-f.webp',
  'sections': 'wings/materials-store-f.webp',
  'materials': 'wings/materials-store-f.webp',
};

/** What each heading is for, said once, in plain words. */
const BLURBS: Record<string, string> = {
  'preformulation': 'Everything tested before a formulation exists: the gellan ladders, the gelation against simulated nasal fluid, and what the drug does on its own.',
  'methods': 'The procedures themselves, step by step, with the reference each one came from.',
  'quality by design': 'The target product profile, the critical attributes, and the limit every batch is judged against.',
  'uv and calibration': 'The standard curve the whole assay rests on.',
  'formulation batches': 'The batches themselves: what went into each, and how each was made.',
  'evaluation': 'What each batch does once it exists - gelation, rheology, spray, release, safety.',
  'stability': 'What the formulation does over months, at each condition.',
  'analysis': 'The numbers turned into findings, and the findings into chapters.',
  'library': 'References, materials, the notebook, and the thesis as it is written.',
  'supervision': 'Your supervisor, the meetings, and the forms that come out of them.',
  'sections': 'Everything else you have made a place for.',
};

/** A heading as it should be shown, with the first letter raised. */
function titleOf(heading: string): string {
  return heading.charAt(0).toUpperCase() + heading.slice(1);
}

function roomFor(heading: string): string | undefined {
  return ROOMS[heading.trim().toLowerCase()];
}

function blurbFor(heading: string, items: number): string {
  return (
    BLURBS[heading.trim().toLowerCase()] ??
    `${items} ${items === 1 ? 'section' : 'sections'} of your own.`
  );
}

/**
 * Build the reel.
 *
 * `chatOn` decides whether the supervisor chat's own screens appear, exactly
 * as it does for the menu.
 */
export function reelBlocks(v: Vault, chatOn: boolean): ReelBlock[] {
  const counts = new Map<string, number>();
  const last = new Map<string, number>();
  for (const r of v.allUserRecords()) {
    counts.set(r.col, (counts.get(r.col) ?? 0) + 1);
    const was = last.get(r.col) ?? 0;
    const at = r.updatedAt || r.createdAt;
    if (at > was) last.set(r.col, at);
  }

  // Sections, grouped by the heading they already carry, in their own order.
  const byHeading = new Map<string, SectionSchema[]>();
  for (const s of [...v.schemas()].sort((a, b) => a.order - b.order)) {
    const h = (s.group || 'Sections').trim();
    const list = byHeading.get(h);
    if (list) list.push(s);
    else byHeading.set(h, [s]);
  }

  const out: ReelBlock[] = [];
  for (const [heading, schemas] of byHeading) {
    const items: ReelItem[] = schemas.map((s) => ({
      to: `#/s/${s.id}`,
      label: s.name,
      count: counts.get(s.id) ?? 0,
      last: last.get(s.id) ?? null,
    }));
    out.push({
      key: `h-${heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: titleOf(heading),
      blurb: blurbFor(heading, items.length),
      shot: roomFor(heading),
      items,
      entries: items.reduce((n, i) => n + (i.count ?? 0), 0),
      started: items.filter((i) => (i.count ?? 0) > 0).length,
      total: items.length,
    });
  }

  // Then the app's own screens, in the order the menu already puts them,
  // so nothing in the app is missing from the scroll.
  for (const g of MENU) {
    const items = g.items
      .filter((i) => !i.chatOnly || chatOn)
      .map((i) => ({ to: i.to, label: i.label }));
    if (!items.length) continue;
    out.push({
      key: `m-${g.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: g.heading,
      blurb: g.about ?? '',
      shot: roomFor(g.heading),
      items,
      entries: 0,
      started: 0,
      total: 0,
    });
  }

  return out;
}
