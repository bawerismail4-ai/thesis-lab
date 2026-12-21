// "Is that number right?" — asked gently, while it is still easy to fix.
//
// Three different questions, in order of how much weight they carry:
//
//   1. Your own acceptance criteria (Quality by Design). If you decided the
//      gel must set between 28 and 34 °C, a 36 lands outside your target and
//      you should know at once, not three weeks later.
//   2. What this kind of measurement can physically be, and what it usually
//      is. A pH of 64 is a slipped decimal point. A pH of 9.2 is possible but
//      strange for a nasal formulation.
//   3. What you yourself have been recording. If your last five gelation
//      temperatures were 31-33 °C, a 3.2 is almost certainly 32 with a stray
//      point, and a 320 is one too many zeros.
//
// Nothing here blocks anything. The number is yours; the app only says what it
// noticed. Real results are sometimes surprising, and a tool that refuses
// surprising numbers is a tool that teaches you to lie to it.

import type { Criterion } from '../calc/qbd';
import { judge, ruleText } from '../calc/qbd';
import type { FieldDef } from './types';

export type Level = 'warn' | 'notice';

export interface Check {
  level: Level;
  /** Where the doubt comes from, so the message can be explained or hidden. */
  because: 'target' | 'impossible' | 'unusual' | 'history';
  text: string;
}

export interface Range {
  min?: number;
  max?: number;
}

export interface Knowledge {
  id: string;
  /** Matched against the field's label. */
  label: RegExp;
  /** Matched against the field's unit, when it has one. */
  unit?: RegExp;
  /** Outside this, the number cannot be a real measurement. */
  possible?: Range;
  /** Outside this it is possible, but worth a second look in this work. */
  usual?: Range;
  /** What the usual range means, in a few words. */
  note?: string;
}

/**
 * What this project measures, and what those measurements look like. These are
 * deliberately wide: they are here to catch typing slips, not to argue with
 * results.
 */
export const KNOWLEDGE: Knowledge[] = [
  {
    id: 'ph',
    label: /\bp\s?h\b/i,
    possible: { min: 0, max: 14 },
    usual: { min: 4, max: 8 },
    note: 'nasal formulations are usually pH 4.5–6.5, and the nose tolerates about 4.5–8',
  },
  {
    id: 'gel-temp',
    label: /gelation temp|sol[- ]?gel temp|gelling temp|transition temp/i,
    possible: { min: 0, max: 100 },
    usual: { min: 25, max: 40 },
    note: 'an ion-triggered nasal gel should set near 32–34 °C, not at room temperature',
  },
  {
    id: 'temperature',
    label: /temperature|temp\b/i,
    unit: /°?\s?c\b|celsius/i,
    possible: { min: -80, max: 300 },
    usual: { min: 0, max: 100 },
  },
  {
    id: 'gel-time',
    label: /gelation time|gelling time|setting time/i,
    possible: { min: 0 },
    usual: { min: 1, max: 600 },
    note: 'gelation on the mucosa is usually seconds to a few minutes',
  },
  {
    id: 'percent',
    label: /%|percent|released|dissolved|content|recovery|assay|purity|entrapment|yield/i,
    possible: { min: -5, max: 150 },
    usual: { min: 0, max: 110 },
    note: 'a percentage of the label claim',
  },
  {
    id: 'osmolality',
    label: /osmolal|osmolar/i,
    possible: { min: 0, max: 3000 },
    usual: { min: 150, max: 600 },
    note: 'nasal products are usually kept near blood, about 280–350 mOsm/kg',
  },
  {
    id: 'viscosity',
    label: /viscosity|\bvisc\b/i,
    possible: { min: 0 },
    usual: { min: 0.5, max: 50_000 },
    note: 'water is about 1 cP; a sprayable in-situ gel is usually tens to a few hundred before gelling',
  },
  {
    id: 'droplet',
    label: /droplet|dv50|d\(?0?\.?5\)?|particle size|globule/i,
    possible: { min: 0 },
    usual: { min: 5, max: 300 },
    note: 'nasal sprays usually give droplets of about 30–120 µm; below 10 µm can reach the lung',
  },
  {
    id: 'spray-angle',
    label: /spray angle|plume angle|angle/i,
    possible: { min: 0, max: 180 },
    usual: { min: 20, max: 90 },
  },
  {
    id: 'zeta',
    label: /zeta/i,
    possible: { min: -200, max: 200 },
    usual: { min: -60, max: 60 },
  },
  {
    id: 'mucoadhesion',
    label: /mucoadhes|detachment force|peak force|adhesion/i,
    possible: { min: 0 },
    usual: { min: 0, max: 50 },
  },
  {
    id: 'volume',
    label: /volume|dose volume/i,
    possible: { min: 0 },
  },
  {
    id: 'mass',
    label: /weight|mass|amount|dose\b/i,
    possible: { min: 0 },
  },
  {
    id: 'concentration',
    label: /concentration|conc\b|strength|loading/i,
    possible: { min: 0 },
  },
  {
    id: 'time',
    label: /\btime\b|duration|interval/i,
    possible: { min: 0 },
  },
];

/** What the app knows about this kind of measurement, if anything. */
export function knowledgeFor(field: FieldDef): Knowledge | undefined {
  const label = `${field.label} ${field.unit ?? ''}`;
  for (const k of KNOWLEDGE) {
    if (!k.label.test(label)) continue;
    if (k.unit && !(field.unit && k.unit.test(field.unit))) continue;
    return k;
  }
  return undefined;
}

export interface HistoryStats {
  n: number;
  median: number;
  mean: number;
  sd: number;
  min: number;
  max: number;
}

/** A plain summary of the last few values of the same field. */
export function historyStats(values: number[]): HistoryStats | null {
  const xs = values.filter((x) => Number.isFinite(x));
  if (xs.length < 3) return null;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (xs.length - 1));
  return { n: xs.length, median, mean, sd, min: sorted[0], max: sorted[sorted.length - 1] };
}

/** Rounded for reading, with a real minus sign rather than a hyphen. */
const round = (x: number): string =>
  String(Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 100) / 100).replace('-', '−');

/** "ten times" / "a tenth of", written the way a person would say it. */
function sizeWord(factor: number): string {
  const names: Record<string, string> = {
    '1000': 'a thousand times',
    '100': 'a hundred times',
    '10': 'ten times',
    '0.1': 'a tenth of',
    '0.01': 'a hundredth of',
    '0.001': 'a thousandth of',
  };
  return names[String(factor)] ?? `${factor}× `;
}
const withUnit = (x: number, unit?: string) => `${round(x)}${unit ? ` ${unit}` : ''}`;

/** "28 to 34 °C", "at least 0", written once with its unit. */
export function rangeText(r: Range, unit?: string): string {
  const u = unit ? ` ${unit}` : '';
  if (r.min !== undefined && r.max !== undefined) return `${round(r.min)} to ${round(r.max)}${u}`;
  if (r.min !== undefined) return `at least ${round(r.min)}${u}`;
  if (r.max !== undefined) return `at most ${round(r.max)}${u}`;
  return '';
}

export interface CheckInput {
  field: FieldDef;
  value: number;
  /** Targets you set yourself for this field. */
  targets?: Criterion[];
  /** The same field's values in the entries before this one (newest first). */
  history?: number[];
}

/** Everything worth saying about one number. Empty means nothing looked odd. */
export function checkNumber({ field, value, targets = [], history = [] }: CheckInput): Check[] {
  const out: Check[] = [];
  if (!Number.isFinite(value)) return out;
  const unit = field.unit;

  // 1. Your own acceptance criteria.
  for (const c of targets) {
    if (judge(c, value) === 'fail') {
      out.push({
        level: 'warn',
        because: 'target',
        text: `Outside your target for ${c.attribute} (${ruleText(c)})${c.critical ? ' — and that one is critical' : ''}.`,
      });
    }
  }

  // 2. What the measurement can be at all, and what it usually is.
  const k = knowledgeFor(field);
  if (k?.possible) {
    const { min, max } = k.possible;
    const below = min !== undefined && value < min;
    const above = max !== undefined && value > max;
    if (below || above) {
      out.push({
        level: 'warn',
        because: 'impossible',
        text: `${withUnit(value, unit)} is outside what “${field.label}” can be (${rangeText(k.possible, unit)}). Check the decimal point${below ? ' or the minus sign' : ''}.`,
      });
    }
  }
  if (k?.usual && !out.some((c) => c.because === 'impossible')) {
    const { min, max } = k.usual;
    const outside = (min !== undefined && value < min) || (max !== undefined && value > max);
    if (outside) {
      out.push({
        level: 'notice',
        because: 'unusual',
        text: `Unusual for “${field.label}”: most values are ${rangeText(k.usual, unit)}${k.note ? ` — ${k.note}` : ''}. Worth a second look, but keep it if that is what you measured.`,
      });
    }
  }

  // 3. What you have been recording yourself.
  const h = historyStats(history.slice(0, 5));
  if (h && h.median !== 0) {
    const ratio = value / h.median;
    const decimal = [1000, 100, 10, 0.1, 0.01, 0.001].find((f) => Math.abs(ratio - f) < f * 0.25);
    if (decimal && Math.abs(ratio - 1) > 0.5) {
      out.push({
        level: 'warn',
        because: 'history',
        text: `About ${sizeWord(decimal)} your last ${h.n} entries (around ${withUnit(h.median, unit)}). A misplaced decimal point looks exactly like this.`,
      });
    } else if (h.sd > 0 && Math.abs(value - h.mean) > 3 * h.sd) {
      out.push({
        level: 'notice',
        because: 'history',
        text: `Different from your last ${h.n} entries, which were ${withUnit(h.min, unit)} to ${withUnit(h.max, unit)}.`,
      });
    } else if (h.sd === 0 && value !== h.mean && Math.abs(value - h.mean) > Math.abs(h.mean) * 0.5) {
      out.push({
        level: 'notice',
        because: 'history',
        text: `Your last ${h.n} entries were all ${withUnit(h.mean, unit)}.`,
      });
    }
  }

  return out;
}

/** The worst level among some checks, for colouring one line. */
export function worst(checks: Check[]): Level | null {
  if (checks.some((c) => c.level === 'warn')) return 'warn';
  return checks.length ? 'notice' : null;
}
