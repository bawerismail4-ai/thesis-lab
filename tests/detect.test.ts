import { describe, expect, it } from 'vitest';
import { daysUntil, inventorySections, referenceSections, writingSections } from '../src/core/detect';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const fakeVault = (schemas: SectionSchema[]) => ({ schemas: () => schemas }) as unknown as Vault;

describe('finding the right sections', () => {
  const v = fakeVault(DEFAULT_SECTIONS);
  it('finds the reference library', () => {
    expect(referenceSections(v).map((s) => s.id)).toEqual(['library']);
  });
  it('finds materials with an expiry date, and batches with a use-by', () => {
    // A batch evaluated after its use-by is the same mistake as a reagent
    // used after its expiry, so both are watched. The dashboard card is
    // worded for both rather than for materials alone.
    const found = inventorySections(v);
    expect(found.map((f) => f.schema.id)).toEqual(['materials', 'batches']);
    expect(found[0].expiry.id).toBe('expiry');
    expect(found[1].expiry.id).toBe('useBy');
  });
  it('finds thesis chapters with figure and table lines', () => {
    const found = writingSections(v);
    expect(found.map((f) => f.schema.id)).toEqual(['writing']);
    expect(found[0].figures?.id).toBe('figures');
    expect(found[0].tables?.id).toBe('tables');
  });
  it('still works when the user renames a section and its fields', () => {
    const renamed: SectionSchema[] = [
      {
        ...DEFAULT_SECTIONS[2],
        id: 'stock',
        name: 'Chemicals',
        fields: [
          { id: 'name', label: 'Chemical', type: 'text' },
          { id: 'useBy', label: 'Use by', type: 'date' },
        ],
      },
    ];
    const found = inventorySections(fakeVault(renamed));
    expect(found[0].expiry.id).toBe('useBy');
  });
  it('ignores sections with nothing to track', () => {
    const plain: SectionSchema = { ...DEFAULT_SECTIONS[0], id: 'x', name: 'X', fields: [{ id: 'note', label: 'Note', type: 'longtext' }] };
    const empty = fakeVault([plain]);
    expect(referenceSections(empty)).toHaveLength(0);
    expect(inventorySections(empty)).toHaveLength(0);
    expect(writingSections(empty)).toHaveLength(0);
  });
});

describe('daysUntil', () => {
  const now = new Date(2026, 0, 10);
  it('counts days ahead and behind', () => {
    expect(daysUntil('2026-01-10', now)).toBe(0);
    expect(daysUntil('2026-01-20', now)).toBe(10);
    expect(daysUntil('2025-12-31', now)).toBe(-10);
  });
  it('is not confused by a date typed wrongly', () => {
    expect(Number.isNaN(daysUntil('not a date', now))).toBe(true);
  });
});

describe('finding the screening tables', () => {
  it('lists every screening field, not only the first in a section', async () => {
    const { screeningSections } = await import('../src/core/detect');
    const v = {
      schemas: () => [
        {
          id: 'pre-gelation',
          name: 'Gelation',
          icon: '',
          order: 1,
          titleField: 't',
          fields: [
            { id: 't', label: 'T', type: 'text' as const },
            { id: 'grades', label: 'Grades', type: 'screening' as const },
            { id: 'second', label: 'Second observer', type: 'screening' as const },
          ],
        },
        {
          id: 'batches',
          name: 'Batches',
          icon: '',
          order: 2,
          titleField: 't',
          fields: [{ id: 't', label: 'T', type: 'text' as const }],
        },
      ],
    };
    const found = screeningSections(v as never);
    expect(found).toHaveLength(1);
    expect(found[0].schema.id).toBe('pre-gelation');
    expect(found[0].fields.map((f) => f.id)).toEqual(['grades', 'second']);
  });
});
