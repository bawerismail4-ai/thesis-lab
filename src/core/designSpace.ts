// What the screening left open, offered to the design of experiments.
//
// Every preformulation procedure ends with the same instruction: write the
// range you found into the design. Until now the app made that a retyping
// job, which is where a 0.4 becomes a 0.3 and nobody notices, and where the
// range in the thesis stops matching the table it came from.
//
// So the app reads it instead. A ladder whose rows are concentrations and
// whose rule has been applied already knows the lowest and the highest level
// that passed. That is a factor range, and this turns it into one.
//
// TWO RANGES, NOT ONE
// A gelation screen gives the FLOOR: the lowest concentration that still sets
// at a realistic dilution. A spray ladder gives the CEILING: the highest that
// still sprays. The design space is the overlap, and the overlap is narrower
// than either. Where both exist for the same factor, this reports the overlap
// and says which screen set each end, so the thesis can cite both.
//
// WHAT IT WILL NOT DO
// It will not invent a range from a screen with no rule, because a window
// with no criterion behind it is not a finding. It will not silently widen a
// range to the nearest round number. And it never changes a design by itself:
// it offers, and the student accepts.

import { findings, isScreening, judgeAll } from '../calc/preform';
import { recordTitle } from './records';
import type { Screen } from './observers';

/** Which end of the design space a screen speaks to. */
export type SpaceEnd = 'floor' | 'ceiling' | 'both';

/**
 * How a screen's own wording decides which end it sets. A gelation screen
 * says "goes forward if it reaches grade 3", so its passing rows are the ones
 * strong enough: its lowest passing level is a floor. A spray ladder says
 * "goes forward if it sprays", so its highest passing level is a ceiling.
 */
export function endOf(screen: Screen): SpaceEnd {
  const text = [
    screen.schema.id,
    screen.schema.name,
    screen.field.label,
    screen.value.rule?.wording ?? '',
    ...screen.value.columns.map((c) => c.label),
  ]
    .join(' ')
    .toLowerCase();
  const sprays = /spray|atomis|plume|pump|actuat|droplet/.test(text);
  const gels = /gel|set|grade|viscos|strength|cation|calcium/.test(text);
  if (sprays && !gels) return 'ceiling';
  if (gels && !sprays) return 'floor';
  return 'both';
}

/** One factor range read off one screening table. */
export interface SpaceRange {
  /** The entry and the table it was read from, so it can be cited. */
  recId: string;
  sectionId: string;
  title: string;
  fieldLabel: string;
  /** What the rows varied: "Gellan gum". This becomes the factor's name. */
  factor: string;
  unit?: string;
  /** The lowest and the highest level that met the rule. */
  low: number;
  high: number;
  /** Which end of the design space this screen speaks to. */
  end: SpaceEnd;
  /** How many rows met the rule, and how many did not. */
  passed: number;
  failed: number;
  /** When the rule was fixed, if it was. */
  ruleSetAt?: number;
  /** The rule in the student's own words. */
  rule: string;
  /** True when a column of this table was a visual stand-in. */
  surrogate: boolean;
}

/** A readable name for a factor, so two spellings of gellan are one factor. */
export function factorKey(name: string, unit?: string): string {
  return `${name.trim().toLowerCase().replace(/\s+/g, ' ')}|${(unit ?? '').trim().toLowerCase()}`;
}

/**
 * Every range the screening tables can justify. A table is skipped when it has
 * no rule, when nothing passed, when its rows are not numbers, or when only
 * one level passed — a single point is not a range.
 */
export function rangesFrom(screens: Screen[]): SpaceRange[] {
  const out: SpaceRange[] = [];
  for (const s of screens) {
    const v = s.value;
    if (!isScreening(v) || !v.rule?.wording?.trim()) continue;
    const f = findings(v);
    if (f.lowest == null || f.highest == null) continue;
    if (f.lowest === f.highest) continue;
    const judged = judgeAll(v);
    out.push({
      recId: s.rec.id,
      sectionId: s.schema.id,
      title: recordTitle(s.rec, s.schema),
      fieldLabel: s.field.label,
      factor: v.varying?.trim() || s.field.label,
      unit: v.unit,
      low: f.lowest,
      high: f.highest,
      end: endOf(s),
      passed: judged.filter((r) => r.verdict === 'pass').length,
      failed: judged.filter((r) => r.verdict === 'fail').length,
      ruleSetAt: v.rule.setAt,
      rule: v.rule.wording.trim(),
      surrogate: v.columns.some((c) => c.surrogate),
    });
  }
  return out;
}

/** One factor, with the ranges that speak to it reconciled into one. */
export interface SpaceFactor {
  key: string;
  name: string;
  unit?: string;
  /** The range to put in the design: the overlap of everything that applies. */
  low: number;
  high: number;
  /** The screens the two ends came from. */
  from: SpaceRange[];
  /** Which screen set the floor, and which set the ceiling. */
  floorFrom?: SpaceRange;
  ceilingFrom?: SpaceRange;
  /** True when no overlap exists: the floor is above the ceiling. */
  impossible: boolean;
  /** One line a person can read. */
  line: string;
  /** What should be said about this range in the thesis. */
  caveats: string[];
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4))));

/**
 * Reconcile the ranges per factor. The floor is the highest floor any screen
 * demands, the ceiling the lowest ceiling any screen allows: the design space
 * is what every screen agrees on, not what the most generous one allows.
 */
export function designSpace(screens: Screen[]): SpaceFactor[] {
  const ranges = rangesFrom(screens);
  const groups = new Map<string, SpaceRange[]>();
  for (const r of ranges) {
    const key = factorKey(r.factor, r.unit);
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }

  const out: SpaceFactor[] = [];
  for (const [key, list] of groups) {
    // A screen that sets the floor contributes its lowest passing level; one
    // that sets the ceiling contributes its highest. A screen that speaks to
    // both ends contributes both.
    let floor: { at: number; from: SpaceRange } | null = null;
    let ceiling: { at: number; from: SpaceRange } | null = null;
    for (const r of list) {
      if (r.end === 'floor' || r.end === 'both') {
        if (!floor || r.low > floor.at) floor = { at: r.low, from: r };
      }
      if (r.end === 'ceiling' || r.end === 'both') {
        if (!ceiling || r.high < ceiling.at) ceiling = { at: r.high, from: r };
      }
    }
    const low = floor?.at ?? Math.min(...list.map((r) => r.low));
    const high = ceiling?.at ?? Math.max(...list.map((r) => r.high));
    const name = list[0].factor;
    const unit = list[0].unit;
    const impossible = low > high;

    const caveats: string[] = [];
    if (list.some((r) => r.surrogate)) {
      caveats.push(
        'At least one observation behind this range was a visual stand-in rather than an instrument reading. Say so where the range is quoted.',
      );
    }
    if (list.some((r) => !r.ruleSetAt)) {
      caveats.push('One of the rules behind this range carries no date, so it cannot be shown to have been fixed in advance.');
    }
    if (list.length === 1 && list[0].end === 'both') {
      caveats.push(
        `Only one screen speaks to this factor, and it sets both ends. A range with one screen behind it is weaker than one confirmed from two directions \u2014 ${
          /spray/i.test(name) ? 'a gelation screen' : 'a spray ladder'
        } would close the other end properly.`,
      );
    }
    if (list.some((r) => r.failed === 0)) {
      caveats.push(
        'One screen behind this range had no failing rows, so its end of the window was never actually found \u2014 the real limit may lie outside the levels tried.',
      );
    }

    const unitText = unit ? ` ${unit}` : '';
    const line = impossible
      ? `${name}: no range survives. The floor of ${fmt(low)}${unitText} is above the ceiling of ${fmt(high)}${unitText}, so the formulation as conceived cannot both set and spray. This is a finding, and worth reporting.`
      : `${name}: ${fmt(low)} to ${fmt(high)}${unitText}` +
        (floor && ceiling && floor.from !== ceiling.from
          ? `, the floor from "${floor.from.fieldLabel}" and the ceiling from "${ceiling.from.fieldLabel}".`
          : `, from "${list[0].fieldLabel}".`);

    out.push({
      key,
      name,
      unit,
      low,
      high,
      from: list,
      floorFrom: floor?.from,
      ceilingFrom: ceiling?.from,
      impossible,
      line,
      caveats,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** The factors a design could be built from, ready for the design builder. */
export interface FactorOffer {
  id: string;
  name: string;
  unit?: string;
  low: number;
  high: number;
  center: number;
}

export function factorsFor(space: SpaceFactor[]): FactorOffer[] {
  return space
    .filter((f) => !f.impossible)
    .map((f, i) => ({
      id: `screened-${i + 1}`,
      name: f.name,
      ...(f.unit ? { unit: f.unit } : {}),
      low: f.low,
      high: f.high,
      // The midpoint, which is what the builder would use anyway; stated here
      // so a reader of the design can see it was not chosen by hand.
      center: Number(((f.low + f.high) / 2).toFixed(6)),
    }));
}

/**
 * The paragraph for the thesis: where each end of each range came from, with
 * the date its rule was fixed. This is the justification an examiner asks for
 * when a design space is presented, and it is the one thing a range copied
 * from a paper can never have.
 */
export function spaceText(space: SpaceFactor[]): string {
  if (!space.length) {
    return 'No factor range can be justified from the screening yet. A range needs a screening table whose rule was written down and whose rows are concentrations, with at least two levels meeting the rule.';
  }
  const lines: string[] = ['The design space was fixed by experiment rather than taken from the literature.', ''];
  for (const f of space) {
    lines.push(f.line);
    const cited = new Set<string>();
    for (const r of f.from) {
      if (cited.has(r.recId + r.fieldLabel)) continue;
      cited.add(r.recId + r.fieldLabel);
      const when = r.ruleSetAt ? new Date(r.ruleSetAt).toISOString().slice(0, 10) : null;
      lines.push(
        `  From "${r.title}" (${r.fieldLabel}): ${r.passed} of ${r.passed + r.failed} levels met the criterion` +
          `${when ? `, which was fixed on ${when}` : ''}. The criterion was: ${r.rule.replace(/\.$/, '')}.`,
      );
    }
    for (const c of f.caveats) lines.push(`  Note: ${c}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}


/**
 * Take the screened ranges into a design's factor list.
 *
 * A factor already typed in under the same name keeps its place and takes the
 * screened numbers, because a student who has named their factors should not
 * find them duplicated. Anything else is added after it, up to the most the
 * design can hold. Nothing is removed, and a factor the screening says nothing
 * about is left exactly as it was.
 */
export function applyRanges<F extends { id: string; name: string; unit?: string; low: number | null; high: number | null; center?: number | null }>(
  factors: F[],
  offers: FactorOffer[],
  limit: number,
  make: (offer: FactorOffer) => F,
): { factors: F[]; updated: number; added: number } {
  const key = (n: string) => n.trim().toLowerCase();
  const taken = new Set<string>();
  let updated = 0;
  const next = factors.map((f) => {
    const offer = offers.find((o) => key(o.name) === key(f.name));
    if (!offer) return f;
    taken.add(key(offer.name));
    updated += 1;
    return { ...f, unit: offer.unit ?? f.unit, low: offer.low, high: offer.high, center: offer.center };
  });
  const room = Math.max(0, limit - next.length);
  const added = offers.filter((o) => !taken.has(key(o.name))).slice(0, room).map(make);
  return { factors: [...next, ...added], updated, added: added.length };
}
