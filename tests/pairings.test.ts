import { describe, expect, it } from 'vitest';
import { pairingsFor } from '../src/core/observers';
import { buildLadder, type ObsColumn, type ScreeningValue } from '../src/calc/preform';
import type { FieldDef, Rec, SectionSchema } from '../src/core/types';

const schema: SectionSchema = {
  id: 'pre-gelation',
  name: 'Gelation screening',
  icon: '💧',
  order: 1,
  titleField: 'label',
  fields: [{ id: 'label', label: 'Study', type: 'text' }],
};

const gradeCol: ObsColumn = { id: 'gel', label: 'Gelation', kind: 'grade', scaleId: 'gelation' };

const table = (grades: (number | null)[]): ScreeningValue => {
  const v = buildLadder('Gellan gum', [0.3, 0.4, 0.5, 0.6], [gradeCol], '% w/v');
  v.rows.forEach((r, i) => {
    const g = grades[i];
    if (g !== null && g !== undefined) r.obs = { gel: g };
  });
  return v;
};

const rec = (data: Record<string, unknown>): Rec => ({
  id: 'r1',
  col: 'pre-gelation',
  createdAt: 1,
  updatedAt: 1,
  data: { label: 'Gellan ladder', ...data } as Rec['data'],
});

const field = (id: string, label: string): FieldDef => ({ id, label, type: 'screening' });

describe('two observers on the same tubes', () => {
  it('compares two tables in the same entry and reports both figures', () => {
    const a = table([1, 3, 3, 4]);
    const b = table([1, 3, 2, 4]);
    const pairs = pairingsFor([
      { schema, rec: rec({}), field: field('grades', 'Gelation grade at each dilution'), value: a },
      { schema, rec: rec({}), field: field('second', 'Second observer’s grades'), value: b },
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].result.compared).toBe(4);
    expect(pairs[0].result.same).toBe(3);
    expect(pairs[0].result.worstGap).toBe(1);
    expect(pairs[0].column).toBe('Gelation');
    expect(pairs[0].scaleName).toMatch(/Gelation by eye/);
  });

  it('refuses to compare tables graded on different scales', () => {
    const a = table([3, 3, 3, 3]);
    const b = buildLadder('Gellan gum', [0.3, 0.4, 0.5, 0.6], [{ ...gradeCol, scaleId: 'spray' }], '% w/v');
    b.rows.forEach((r) => (r.obs = { gel: 3 }));
    expect(
      pairingsFor([
        { schema, rec: rec({}), field: field('grades', 'A'), value: a },
        { schema, rec: rec({}), field: field('second', 'B'), value: b },
      ]),
    ).toEqual([]);
  });

  it('says nothing at all when only one person graded', () => {
    expect(
      pairingsFor([{ schema, rec: rec({}), field: field('grades', 'A'), value: table([3, 3, 3, 3]) }]),
    ).toEqual([]);
  });

  it('says nothing when the second table is still empty', () => {
    expect(
      pairingsFor([
        { schema, rec: rec({}), field: field('grades', 'A'), value: table([3, 3, 3, 3]) },
        { schema, rec: rec({}), field: field('second', 'B'), value: table([null, null, null, null]) },
      ]),
    ).toEqual([]);
  });

  it('does not compare tables from different entries', () => {
    const one = { schema, rec: { ...rec({}), id: 'r1' }, field: field('grades', 'A'), value: table([3, 3, 3, 3]) };
    const two = { schema, rec: { ...rec({}), id: 'r2' }, field: field('grades', 'A'), value: table([1, 1, 1, 1]) };
    expect(pairingsFor([one, two])).toEqual([]);
  });

  it('compares every pair when three people graded', () => {
    const mk = (label: string, grades: number[]) => ({
      schema,
      rec: rec({}),
      field: field(label, label),
      value: table(grades),
    });
    const pairs = pairingsFor([mk('a', [1, 3, 3, 4]), mk('b', [1, 3, 3, 4]), mk('c', [1, 3, 2, 4])]);
    expect(pairs).toHaveLength(3);
    expect(pairs.filter((p) => p.result.same === 4)).toHaveLength(1);
  });
});
