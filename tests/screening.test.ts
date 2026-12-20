import { describe, expect, it } from 'vitest';
import {
  aliasStructure,
  definingRelation,
  fractionChoices,
  fractionalPoints,
  generatorsFor,
  multiplyWords,
  PB_SIZES,
  pbNote,
  pbSizeFor,
  pbSpareColumns,
  plackettBurmanPoints,
  resolutionOf,
  word,
} from '../src/calc/screening';

const dot = (a: number[][], i: number, j: number) => a.reduce((s, r) => s + r[i] * r[j], 0);

function orthogonal(rows: number[][]) {
  const k = rows[0].length;
  for (let i = 0; i < k; i++) {
    expect(dot(rows, i, i)).toBe(rows.length); // every level is ±1
    expect(rows.reduce((s, r) => s + r[i], 0)).toBe(0); // balanced
    for (let j = i + 1; j < k; j++) expect(dot(rows, i, j)).toBe(0);
  }
}

describe('words', () => {
  it('multiplies two effects by cancelling the letters they share', () => {
    expect(word(multiplyWords([0, 1, 2], [1, 2, 3]))).toBe('AD');
    expect(word(multiplyWords([0, 1], [0, 1]))).toBe('');
    expect(word(multiplyWords([0], [1]))).toBe('AB');
  });
});

describe('fractional factorials', () => {
  it('builds the half fraction of four factors with the right size and resolution', () => {
    const gens = generatorsFor(4, 1)!;
    expect(gens).toEqual([{ factor: 3, from: [0, 1, 2] }]);
    expect(word(definingRelation(gens)[0])).toBe('ABCD');
    expect(resolutionOf(4, gens)).toBe(4);
    const rows = fractionalPoints(4, 1);
    expect(rows).toHaveLength(8);
    orthogonal(rows);
  });

  it('keeps every published fraction orthogonal and balanced', () => {
    for (let k = 3; k <= 8; k++) {
      for (const choice of fractionChoices(k)) {
        const rows = fractionalPoints(k, choice.p);
        expect(rows).toHaveLength(2 ** (k - choice.p));
        expect(rows[0]).toHaveLength(k);
        orthogonal(rows);
      }
    }
  });

  it('reports the published resolutions', () => {
    const res = (k: number, p: number) => resolutionOf(k, generatorsFor(k, p)!);
    expect(res(3, 1)).toBe(3);
    expect(res(5, 1)).toBe(5);
    expect(res(5, 2)).toBe(3);
    expect(res(6, 2)).toBe(4);
    expect(res(7, 1)).toBe(7);
    expect(res(8, 2)).toBe(5); // the 64-run eighth of eight factors is resolution V
  });

  it('lists every word of the defining relation, products included', () => {
    const gens = generatorsFor(6, 3)!; // D = AB, E = AC, F = BC
    const words = definingRelation(gens).map(word);
    expect(words).toContain('ABD');
    expect(words).toContain('ACE');
    expect(words).toContain('BCF');
    expect(words).toContain('DEF'); // ABD × ACE = BCDE... products are in there too
    expect(words).toHaveLength(7); // 2^3 − 1
  });

  it('shows what each effect is tangled with', () => {
    const gens = generatorsFor(4, 1)!;
    const chains = aliasStructure(4, gens);
    const a = chains.find((c) => c.effect === 'A')!;
    expect(a.with).toContain('BCD');
    expect(a.troubling).toBe(false); // resolution IV: main effects are clear
    const ab = chains.find((c) => c.effect === 'AB')!;
    expect(ab.with).toContain('CD');
    expect(ab.troubling).toBe(true);
  });

  it('tangles main effects with pairs in a resolution III design', () => {
    const chains = aliasStructure(3, generatorsFor(3, 1)!);
    const a = chains.find((c) => c.effect === 'A')!;
    expect(a.with).toContain('BC');
    expect(a.troubling).toBe(true);
  });

  it('does not list the same chain twice', () => {
    const chains = aliasStructure(5, generatorsFor(5, 2)!);
    const seen = new Set(chains.map((c) => c.effect));
    expect(seen.size).toBe(chains.length);
  });
});

describe('Plackett-Burman', () => {
  it('offers the three sizes that a fractional factorial does not cover', () => {
    expect(PB_SIZES).toEqual([12, 20, 24]);
    expect(pbSizeFor(7)).toBe(12);
    expect(pbSizeFor(11)).toBe(12);
    expect(pbSizeFor(12)).toBe(20);
    expect(pbSizeFor(23)).toBe(24);
    expect(pbSizeFor(30)).toBeNull();
  });

  it('builds a balanced, orthogonal design at every size', () => {
    for (const runs of PB_SIZES) {
      const rows = plackettBurmanPoints(runs - 1, runs);
      expect(rows).toHaveLength(runs);
      orthogonal(rows);
    }
  });

  it('takes only the columns the study needs', () => {
    const rows = plackettBurmanPoints(5, 12);
    expect(rows[0]).toHaveLength(5);
    expect(rows).toHaveLength(12);
    orthogonal(rows);
    expect(pbSpareColumns(5, 12)).toBe(6);
    expect(pbNote(5, 12)).toMatch(/6 of the 11 columns are unused/);
  });

  it('says there is no spare column when every one is used', () => {
    expect(pbSpareColumns(11, 12)).toBe(0);
    expect(pbNote(11, 12)).toMatch(/no spare column/);
  });

  it('refuses a size it has no design for, and too many factors', () => {
    expect(() => plackettBurmanPoints(3, 16)).toThrow(/No Plackett-Burman design/);
    expect(() => plackettBurmanPoints(12, 12)).toThrow(/at most 11 factors/);
  });
});
