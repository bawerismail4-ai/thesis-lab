// Screening designs: fractional factorials and Plackett-Burman.
//
// WHAT THESE ARE FOR
// A full factorial in six factors is 64 runs. A screening design asks a
// narrower question — which of these factors matter at all? — and answers it in
// 8, 12, 16 or 20 runs. The price is confounding: each effect you measure is
// the sum of itself and of other effects you cannot separate from it. The
// design's *resolution* says how bad that is, and the alias list below says
// exactly which effects are tangled with which.
//
// Everything here is worked out on the device.

/** A generator such as D = ABC, written as the index of the new factor and the indices it is made from. */
export interface Generator {
  /** The factor this generator defines, 0-based (so 3 = D). */
  factor: number;
  /** The factors multiplied together to make it, 0-based. */
  from: number[];
}

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const letter = (i: number) => LETTERS[i] ?? `X${i + 1}`;

/** A set of factors as a word, e.g. [0,1,3] → "ABD". */
export const word = (set: readonly number[]) => [...set].sort((a, b) => a - b).map(letter).join('');

/**
 * The published minimum-aberration generators, which are the ones textbooks
 * and software use. k is the number of factors, p the number of generators, so
 * the design has 2^(k−p) runs.
 */
const GENERATORS: Record<string, number[][]> = {
  // key: `${k}-${p}`, value: one list of source factors per generated factor
  '3-1': [[0, 1]], //                     C = AB
  '4-1': [[0, 1, 2]], //                  D = ABC
  '5-1': [[0, 1, 2, 3]], //               E = ABCD
  '5-2': [[0, 1], [0, 2]], //             D = AB, E = AC
  '6-1': [[0, 1, 2, 3, 4]], //            F = ABCDE
  '6-2': [[0, 1, 2], [1, 2, 3]], //       E = ABC, F = BCD
  '6-3': [[0, 1], [0, 2], [1, 2]], //     D = AB, E = AC, F = BC
  '7-1': [[0, 1, 2, 3, 4, 5]], //         G = ABCDEF
  '7-2': [[0, 1, 2, 3], [0, 1, 3, 4]], // F = ABCD, G = ABDE
  '7-3': [[0, 1, 2], [1, 2, 3], [0, 2, 3]], // E = ABC, F = BCD, G = ACD
  '7-4': [[0, 1], [0, 2], [1, 2], [0, 1, 2]], // D = AB, E = AC, F = BC, G = ABC
  '8-1': [[0, 1, 2, 3, 4, 5, 6]], //      H = ABCDEFG
  '8-2': [[0, 1, 2, 3], [0, 1, 4, 5]], // G = ABCD, H = ABEF
  '8-3': [[0, 1, 2], [0, 1, 3], [1, 2, 3, 4]], // F = ABC, G = ABD, H = BCDE
  '8-4': [[1, 2, 3], [0, 2, 3], [0, 1, 2], [0, 1, 3]], // E = BCD, F = ACD, G = ABC, H = ABD
};

/** Every (factors, generators) pair this app can build, smallest design first. */
export function fractionChoices(k: number): { p: number; runs: number; resolution: number }[] {
  const out: { p: number; runs: number; resolution: number }[] = [];
  for (let p = 1; p <= k - 2; p++) {
    const gens = generatorsFor(k, p);
    if (!gens) continue;
    out.push({ p, runs: 2 ** (k - p), resolution: resolutionOf(k, gens) });
  }
  return out.sort((a, b) => a.runs - b.runs);
}

export function generatorsFor(k: number, p: number): Generator[] | null {
  const raw = GENERATORS[`${k}-${p}`];
  if (!raw) return null;
  return raw.map((from, i) => ({ factor: k - p + i, from }));
}

/** XOR of two factor sets: ABC × BCD = AD. Multiplying effects in a 2-level design. */
export function multiplyWords(a: readonly number[], b: readonly number[]): number[] {
  const set = new Set(a);
  for (const x of b) {
    if (set.has(x)) set.delete(x);
    else set.add(x);
  }
  return [...set].sort((x, y) => x - y);
}

/**
 * The defining relation: I = ABC = BCD = ... Every product of the generator
 * words is also a word, so the whole group is listed, shortest word first.
 */
export function definingRelation(generators: Generator[]): number[][] {
  const base = generators.map((g) => multiplyWords(g.from, [g.factor]));
  const words: number[][] = [];
  const seen = new Set<string>();
  for (let mask = 1; mask < 2 ** base.length; mask++) {
    let w: number[] = [];
    for (let i = 0; i < base.length; i++) if ((mask >> i) & 1) w = multiplyWords(w, base[i]);
    const key = w.join(',');
    if (w.length && !seen.has(key)) {
      seen.add(key);
      words.push(w);
    }
  }
  return words.sort((a, b) => a.length - b.length || word(a).localeCompare(word(b)));
}

/** The length of the shortest word: a resolution V design confounds nothing below three factors. */
export function resolutionOf(k: number, generators: Generator[]): number {
  const words = definingRelation(generators);
  if (!words.length) return k + 1; // a full factorial confounds nothing
  return Math.min(...words.map((w) => w.length));
}

export const ROMAN: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII' };

export function resolutionMeaning(resolution: number): string {
  if (resolution >= 6)
    return 'Resolution VI or better: main effects and two-factor interactions are clear of each other and of three-factor interactions. Effectively as good as a full factorial for anything you would report.';
  if (resolution === 5)
    return 'Resolution V: main effects and two-factor interactions are all clear of each other. Two-factor interactions are tangled only with three-factor interactions, which are almost always negligible. This is the one to choose if you can afford it.';
  if (resolution === 4)
    return 'Resolution IV: main effects are clear of two-factor interactions, but the two-factor interactions are tangled with each other. Good for screening when you expect interactions to exist but do not yet need to know which is which.';
  if (resolution === 3)
    return 'Resolution III: main effects are tangled with two-factor interactions. Use it only to find out which factors matter at all, and expect to follow it with a bigger design on the ones that do. A main effect that looks large may be an interaction wearing its coat.';
  return 'Resolution II or lower: some main effects are tangled with each other, so the design cannot separate them. Do not use it.';
}

/** The runs of a 2^(k−p) fractional factorial, in standard order. */
export function fractionalPoints(k: number, p: number): number[][] {
  const generators = generatorsFor(k, p);
  if (!generators) throw new Error(`No published generators for ${k} factors in ${2 ** (k - p)} runs.`);
  const base = k - p;
  const out: number[][] = [];
  for (let i = 0; i < 2 ** base; i++) {
    const row: number[] = [];
    for (let j = 0; j < base; j++) row.push((i >> j) & 1 ? 1 : -1);
    for (const g of generators) row.push(g.from.reduce((s, f) => s * row[f], 1));
    out.push(row);
  }
  return out;
}

export interface AliasChain {
  /** The effect you can estimate, e.g. "A" or "AB". */
  effect: string;
  /** What it is tangled with, shortest first, three-factor interactions included. */
  with: string[];
  /** True when the effect is tangled with another main effect or a two-factor interaction. */
  troubling: boolean;
}

/**
 * What each main effect and two-factor interaction is really measuring.
 * `maxOrder` limits how long an alias is worth printing.
 */
export function aliasStructure(k: number, generators: Generator[], maxOrder = 3): AliasChain[] {
  const words = definingRelation(generators);
  if (!words.length) return [];
  const effects: number[][] = [];
  for (let i = 0; i < k; i++) effects.push([i]);
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) effects.push([i, j]);

  const out: AliasChain[] = [];
  const covered = new Set<string>();
  for (const e of effects) {
    const key = word(e);
    if (covered.has(key)) continue;
    const aliases = words
      .map((w) => multiplyWords(e, w))
      .filter((a) => a.length > 0 && a.length <= maxOrder)
      .sort((a, b) => a.length - b.length || word(a).localeCompare(word(b)));
    for (const a of aliases) if (a.length <= 2) covered.add(word(a));
    covered.add(key);
    out.push({
      effect: key,
      with: aliases.map(word),
      troubling: aliases.some((a) => a.length <= 2),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Plackett-Burman
// ---------------------------------------------------------------------------

/**
 * The published generating rows. A Plackett-Burman design exists for every run
 * count that is a multiple of four; these are the three that are not already
 * covered by a fractional factorial, which is what you should use for 8 or 16.
 */
const PB_ROWS: Record<number, string> = {
  12: '++-+++---+-',
  20: '++--++++-+-+----++-',
  24: '+++++-+-++--++--+-+----',
};

export const PB_SIZES = Object.keys(PB_ROWS).map(Number).sort((a, b) => a - b);

/** The smallest Plackett-Burman design that can hold this many factors. */
export function pbSizeFor(k: number): number | null {
  return PB_SIZES.find((n) => n - 1 >= k) ?? null;
}

/**
 * The runs of a Plackett-Burman design in `runs` runs, using the first k
 * columns. The generating row is cycled, and a row of all low levels is added
 * at the end.
 */
export function plackettBurmanPoints(k: number, runs: number): number[][] {
  const row = PB_ROWS[runs];
  if (!row) throw new Error(`No Plackett-Burman design in ${runs} runs. Available: ${PB_SIZES.join(', ')}.`);
  if (k > runs - 1) throw new Error(`A ${runs}-run Plackett-Burman design holds at most ${runs - 1} factors.`);
  const first = [...row].map((c) => (c === '+' ? 1 : -1));
  const rows: number[][] = [first];
  for (let i = 1; i < runs - 1; i++) {
    const prev = rows[i - 1];
    rows.push([prev[prev.length - 1], ...prev.slice(0, prev.length - 1)]);
  }
  rows.push(Array(runs - 1).fill(-1));
  return rows.map((r) => r.slice(0, k));
}

/** How many unused columns are left over: they measure nothing but the noise. */
export function pbSpareColumns(k: number, runs: number): number {
  return Math.max(0, runs - 1 - k);
}

export function pbNote(k: number, runs: number): string {
  const spare = pbSpareColumns(k, runs);
  return (
    `A Plackett-Burman design is resolution III: every main effect is partially tangled with every ` +
    `two-factor interaction it is not part of, spread thinly rather than one-for-one. It tells you which ` +
    `factors matter and nothing about how they interact.` +
    (spare
      ? ` ${spare} of the ${runs - 1} columns are unused here; assign them as dummy factors and the spread of their ` +
        `estimates gives you an error estimate with no extra runs — a useful trick worth mentioning in the methods.`
      : ' Every column is used, so there is no spare column to estimate the error from; add centre points or repeat runs instead.')
  );
}
