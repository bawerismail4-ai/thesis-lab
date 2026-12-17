import { describe, expect, it } from 'vitest';
import {
  batchSize,
  compositionText,
  emptyComposition,
  isComposition,
  percentOf,
  remainder,
  scaleComposition,
  sumAmounts,
  usedRows,
  type CompositionValue,
} from '../src/calc/composition';

const gel: CompositionValue = {
  unit: 'g',
  total: 50,
  rows: [
    { name: 'Poloxamer 407', role: 'Gelling agent', amount: 9 },
    { name: 'HPMC K4M', role: 'Mucoadhesive', amount: 0.25 },
    { name: 'Drug', role: 'API', amount: 0.5 },
    { name: '', role: '', amount: null },
  ],
};

describe('batch composition', () => {
  it('counts only rows that were filled in', () => {
    expect(usedRows(gel)).toHaveLength(3);
    expect(sumAmounts(gel)).toBeCloseTo(9.75, 10);
  });

  it('works out % w/w against the batch size', () => {
    expect(percentOf(gel.rows[0], gel)).toBeCloseTo(18, 10);
    expect(percentOf(gel.rows[1], gel)).toBeCloseTo(0.5, 10);
    expect(percentOf(gel.rows[3], gel)).toBeNull();
  });

  it('uses the sum of the rows when no batch size is given', () => {
    const noTotal = { ...gel, total: null };
    expect(batchSize(noTotal)).toBeCloseTo(9.75, 10);
    expect(percentOf(noTotal.rows[0], noTotal)).toBeCloseTo(92.3077, 4);
  });

  it('shows what is left for the vehicle', () => {
    expect(remainder(gel)).toBeCloseTo(40.25, 10);
    expect(remainder({ ...gel, total: null })).toBeNull();
  });

  it('scales a recipe to another batch size and keeps the percentages', () => {
    const doubled = scaleComposition(gel, 100);
    expect(doubled.rows[0].amount).toBeCloseTo(18, 10);
    expect(doubled.rows[2].amount).toBeCloseTo(1, 10);
    expect(percentOf(doubled.rows[0], doubled)).toBeCloseTo(18, 10);
    expect(scaleComposition(gel, 0)).toEqual(gel);
  });

  it('writes the composition as a line of text (for search and PDF)', () => {
    expect(compositionText(gel)).toBe(
      'Poloxamer 407 [Gelling agent] 9 g (18.00 %); HPMC K4M [Mucoadhesive] 0.25 g (0.50 %); Drug [API] 0.5 g (1.00 %)',
    );
  });

  it('recognises a composition value', () => {
    expect(isComposition(emptyComposition())).toBe(true);
    expect(isComposition([1, 2])).toBe(false);
    expect(isComposition(null)).toBe(false);
  });
});
