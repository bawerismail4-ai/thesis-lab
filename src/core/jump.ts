// One box that goes anywhere: screens, sections, rooms, and your own records.
//
// WHY THIS EXISTS
// The notebook has grown past forty screens and several hundred sections and
// records. The menu is a good map when you are browsing and a poor one when
// you already know where you want to be, and the difference between a tool
// you reach for and one you put up with is usually how many taps it takes to
// get to the thing you were thinking of.
//
// WHAT IT IS NOT
// It does not ask anything, anywhere. Everything it finds is already on this
// device: the screens are a fixed list, the sections and records come out of
// the open vault, and nothing it does leaves the machine. The box in the
// video that inspired it says "ask for any metric"; this one finds, which is
// the honest version of the same gesture.
//
// HOW IT RANKS
// A match at the start of a word beats a match in the middle, a short name
// beats a long one, and anything you have touched recently floats. People
// type the first few letters of a thing and expect it first.

import { menuItems } from './menu';
import { recordTitle } from './records';
import type { Vault } from './vault';

export interface Jump {
  /** Where it goes, with its hash. */
  to: string;
  label: string;
  /** What kind of thing this is, for the line under the name. */
  kind: 'Screen' | 'Section' | 'Room' | 'Entry';
  icon?: string;
  /** The section or wing it belongs to, shown beside the kind. */
  under?: string;
  /** Higher sorts first within the same score. */
  recency?: number;
}

/**
 * How well a query matches a name, or 0 for no match at all.
 *
 * Deliberately simple: every letter of the query must appear, in order, and
 * a run at the start of a word is worth more than one buried inside it.
 * Fuzzy matching that finds "characterisation" when you typed "chr" is
 * clever right up to the moment it puts the wrong thing first.
 */
export function score(query: string, name: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const n = name.toLowerCase();
  if (n === q) return 1000;
  if (n.startsWith(q)) return 800 - Math.min(99, name.length);
  // At the start of any word: "spray" in "Nasal spray performance".
  const word = n.split(/[^a-z0-9]+/).some((w) => w.startsWith(q));
  if (word) return 600 - Math.min(99, name.length);
  if (n.includes(q)) return 400 - Math.min(99, name.length);
  // Letters in order, and close together. Spread across a whole phrase this
  // is not a match, it is a coincidence: "stab" found "The deSign TABle"
  // before it found anything in the stability wing, which is the sort of
  // result that teaches you not to trust the box. So the whole run has to
  // fit in the query's own length plus a little, which is just enough to
  // step over a hyphen or a space - "iontrig" still finds "Ion-triggered".
  //
  // Every possible start is tried and the tightest run wins, because the
  // first place a letter happens to appear is rarely the right one.
  const room = q.length + 3;
  let best = 0;
  for (let start = 0; start < n.length; start++) {
    if (n[start] !== q[0]) continue;
    let i = 1;
    let k = start + 1;
    for (; k < n.length && i < q.length; k++) {
      if (n[k] === q[i]) i++;
    }
    if (i < q.length) break;
    if (k - start <= room) {
      best = 150 - Math.min(99, name.length);
      break;
    }
  }
  return best;
}

/**
 * The best of a name and the thing it sits under.
 *
 * A room is called "The chamber room" and lives in the Stability wing, so
 * typing "stability" has to find it. Matching the parent is worth less than
 * matching the thing itself, or every room in a wing ties with every other.
 */
function scoreWithParent(query: string, name: string, under?: string): number {
  const self = score(query, name);
  if (!under) return self;
  return Math.max(self, Math.round(score(query, under) * 0.55));
}

/** Every place the box can take you, before any query is typed. */
export function places(v: Vault, chatOn: boolean, rooms: { id: string; name: string; wing: string }[]): Jump[] {
  const out: Jump[] = [];
  for (const m of menuItems(chatOn)) {
    out.push({ to: m.to, label: m.label, kind: 'Screen', ...(m.icon ? { icon: m.icon } : {}) });
  }
  for (const s of v.schemas()) {
    out.push({
      to: `#/s/${s.id}`,
      label: s.name,
      kind: 'Section',
      ...(s.icon ? { icon: s.icon } : {}),
      ...(s.group ? { under: s.group } : {}),
    });
  }
  for (const r of rooms) {
    out.push({ to: `#/room/${r.id}`, label: r.name, kind: 'Room', under: r.wing });
  }
  return out;
}

/**
 * The best places for a query.
 *
 * Records are searched too, but only once something has been typed: listing
 * every entry in the notebook the moment the box opens would bury the forty
 * screens under four hundred rows.
 */
export function findJumps(
  v: Vault,
  query: string,
  chatOn: boolean,
  rooms: { id: string; name: string; wing: string }[],
  limit = 12,
): Jump[] {
  const q = query.trim();
  const base = places(v, chatOn, rooms);
  if (!q) {
    return base.filter((p) => p.kind === 'Screen').slice(0, limit);
  }

  const hits: { j: Jump; s: number }[] = [];
  for (const p of base) {
    const s = scoreWithParent(q, p.label, p.under);
    if (s > 0) hits.push({ j: p, s });
  }

  for (const schema of v.schemas()) {
    for (const r of v.list(schema.id)) {
      const title = recordTitle(r, schema);
      const s = scoreWithParent(q, title, schema.name);
      if (s <= 0) continue;
      hits.push({
        j: {
          to: `#/s/${schema.id}/r/${r.id}`,
          label: title,
          kind: 'Entry',
          under: schema.name,
          ...(schema.icon ? { icon: schema.icon } : {}),
          recency: r.updatedAt,
        },
        // An entry is a leaf. With the same name as a section, the section
        // is nearly always what was meant, so entries give way by a little.
        s: s - 20,
      });
    }
  }

  hits.sort((a, b) => b.s - a.s || (b.j.recency ?? 0) - (a.j.recency ?? 0) || a.j.label.localeCompare(b.j.label));
  return hits.slice(0, limit).map((h) => h.j);
}
