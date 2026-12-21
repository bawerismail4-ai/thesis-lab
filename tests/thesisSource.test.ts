import { describe, expect, it } from 'vitest';
import {
  FIGURE_KEY,
  allPhotos,
  chapterInputs,
  chapterSources,
  fieldTable,
  libraryEntries,
  savedAttachments,
  tableChoices,
} from '../src/core/thesisSource';
import type { FieldDef, Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const T0 = 1_700_000_000_000;

const writing: SectionSchema = {
  id: 'writing',
  name: 'Thesis writing',
  icon: '\u270D\uFE0F',
  titleField: 'chapter',
  order: 1,
  fields: [
    { id: 'number', label: 'Chapter number', type: 'number' },
    { id: 'chapter', label: 'Chapter title', type: 'text' },
    { id: 'draft', label: 'Draft', type: 'longtext' },
    { id: 'figures', label: 'Figures', type: 'longtext' },
    { id: 'tables', label: 'Tables', type: 'longtext' },
  ],
};

const library: SectionSchema = {
  id: 'library',
  name: 'Library',
  icon: '\u{1F4DA}',
  titleField: 'title',
  order: 2,
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'authors', label: 'Authors', type: 'text' },
    { id: 'journal', label: 'Journal', type: 'text' },
    { id: 'year', label: 'Year', type: 'number' },
    { id: 'doi', label: 'DOI', type: 'url' },
  ],
};

const batches: SectionSchema = {
  id: 'batches',
  name: 'Batches',
  icon: '\u{1F9EA}',
  titleField: 'code',
  order: 3,
  fields: [
    { id: 'code', label: 'Batch code', type: 'text' },
    { id: 'recipe', label: 'Composition', type: 'composition' },
    { id: 'release', label: 'Release', type: 'series', xLabel: 'Time', xUnit: 'min', unit: '%' },
    { id: 'viscosity', label: 'Viscosity', type: 'replicates', unit: 'mPa·s' },
    { id: 'photos', label: 'Photos', type: 'photos' },
  ],
};

const rec = (col: string, id: string, data: Rec['data']): Rec => ({ id, col, createdAt: T0, updatedAt: T0, data });

const records: Rec[] = [
  rec('writing', 'w1', {
    number: 3,
    chapter: 'Results',
    draft: 'See [[fig: 1]].',
    figures: 'Viscosity of F1 to F9\nGelation time',
    tables: 'Composition of the batches',
    [FIGURE_KEY]: {
      'Viscosity of F1 to F9': { fileId: 'file-a', mime: 'image/png' },
      'Composition of the batches': { recordId: 'b1', fieldId: 'recipe' },
      'A caption I deleted': { fileId: 'file-gone' },
    } as never,
  }),
  rec('writing', 'w2', { number: 1, chapter: 'Introduction', draft: 'Opening words.' }),
  rec('library', 'r1', {
    title: 'Gellan gum for nasal delivery',
    authors: 'Carlson JD',
    journal: 'Int J Pharm',
    year: 2011,
    doi: '10.1/x',
  }),
  rec('batches', 'b1', {
    code: 'F1',
    recipe: { unit: 'g', total: 100, rows: [{ name: 'Gellan', role: 'Polymer', amount: 0.4 }, { name: 'Water', role: 'Vehicle', amount: 99.6 }] },
    release: [
      { t: 5, v: [10, 12] },
      { t: 15, v: [40, 44] },
    ],
    viscosity: [120, 124, 118],
    photos: [
      { fileId: 'file-a', name: 'gel.png', mime: 'image/png', size: 10 },
      { fileId: 'file-b', name: 'notes.pdf', mime: 'application/pdf', size: 10 },
    ],
  }),
];

const schemas = [writing, library, batches];

const v = {
  schemas: () => schemas,
  schema: (id: string) => schemas.find((s) => s.id === id),
  list: (col: string) => records.filter((r) => r.col === col),
  get: (id: string) => records.find((r) => r.id === id),
  allUserRecords: () => records,
} as unknown as Vault;

describe('finding the chapters', () => {
  it('puts them in chapter order and reads every part', () => {
    const sources = chapterSources(v);
    expect(sources.map((s) => s.title)).toEqual(['Introduction', 'Results']);
    const results = sources[1];
    expect(results.number).toBe(3);
    expect(results.draft).toBe('See [[fig: 1]].');
    expect(results.figures).toContain('Gelation time');
    expect(results.draftField?.id).toBe('draft');
  });

  it('reads the choices stored on the chapter', () => {
    expect(Object.keys(savedAttachments(records[0]))).toContain('Viscosity of F1 to F9');
    expect(savedAttachments(records[1])).toEqual({});
  });
});

describe('matching the choices to the numbers', () => {
  const inputs = chapterInputs(chapterSources(v), v);

  it('moves a picture chosen for a caption onto the number that caption now carries', () => {
    const results = inputs.find((c) => c.title === 'Results')!;
    expect(results.attachments?.['Figure 3.1']).toEqual({ fileId: 'file-a', mime: 'image/png' });
  });

  it('turns a pointer at real data into the rows themselves', () => {
    const table = chapterInputs(chapterSources(v), v).find((c) => c.title === 'Results')!.attachments?.['Table 3.1'];
    expect(table?.headers).toEqual(['Ingredient', 'Role', 'Amount (g)', '% of batch']);
    expect(table?.rows?.[0]).toEqual(['Gellan', 'Polymer', '0.4', '0.4']);
  });

  it('quietly drops a choice whose caption is no longer there', () => {
    const results = inputs.find((c) => c.title === 'Results')!;
    expect(Object.keys(results.attachments ?? {}).sort()).toEqual(['Figure 3.1', 'Table 3.1']);
  });

  it('keeps the caption lines so the numbering can be worked out again', () => {
    expect(inputs[1].figures).toContain('Viscosity of F1 to F9');
  });
});

describe('the reference library', () => {
  it('reads every entry it can cite', () => {
    expect(libraryEntries(v)).toEqual([
      {
        id: 'r1',
        authors: 'Carlson JD',
        year: '2011',
        title: 'Gellan gum for nasal delivery',
        journal: 'Int J Pharm',
        volume: undefined,
        pages: undefined,
        doi: '10.1/x',
        url: undefined,
      },
    ]);
  });
});

describe('the pictures', () => {
  it('offers every picture in the app, and says where it came from', () => {
    const photos = allPhotos(v);
    expect(photos.map((p) => p.fileId)).toEqual(['file-a']);
    expect(photos[0].where).toBe('Batches · F1');
  });
  it('leaves out files that are not pictures', () => {
    expect(allPhotos(v).some((p) => p.name === 'notes.pdf')).toBe(false);
  });
});

describe('turning recorded data into a table', () => {
  const field = (id: string) => batches.fields.find((f) => f.id === id) as FieldDef;

  it('lays a series out with its runs, mean and SD', () => {
    const t = fieldTable(field('release'), records[3].data.release)!;
    expect(t.headers).toEqual(['Time (min)', 'Run 1', 'Run 2', 'Mean (%)', 'SD']);
    expect(t.rows?.[0]).toEqual(['5', '10', '12', '11', '1.414']);
    expect(t.rows?.[1][0]).toBe('15');
  });

  it('lays repeats out on one line', () => {
    const t = fieldTable(field('viscosity'), records[3].data.viscosity)!;
    expect(t.headers).toEqual(['Viscosity (mPa·s)', 'Run 1', 'Run 2', 'Run 3', 'Mean', 'SD']);
    expect(t.rows?.[0]).toEqual(['Viscosity', '120', '124', '118', '120.667', '3.055']);
  });

  it('lays a composition out with the percentages worked out', () => {
    const t = fieldTable(field('recipe'), records[3].data.recipe)!;
    expect(t.rows).toEqual([
      ['Gellan', 'Polymer', '0.4', '0.4'],
      ['Water', 'Vehicle', '99.6', '99.6'],
    ]);
  });

  it('lays a design out in real units, not coded ones', () => {
    const design = {
      type: 'factorial' as const,
      centerPoints: 0,
      alpha: 'face' as const,
      factors: [{ id: 'a', name: 'Gellan', unit: '% w/v', low: 0.2, high: 0.6 }],
      responses: [{ id: 'y', name: 'Viscosity', unit: 'mPa·s' }],
      runs: [
        { std: 1, kind: 'factorial' as const, coded: [-1], values: [120] },
        { std: 2, kind: 'factorial' as const, coded: [1], values: [340] },
      ],
    };
    const t = fieldTable({ id: 'd', label: 'Design', type: 'design' }, design as never)!;
    expect(t.headers).toEqual(['Run', 'Gellan (% w/v)', 'Viscosity (mPa·s)']);
    expect(t.rows).toEqual([
      ['1', '0.2', '120'],
      ['2', '0.6', '340'],
    ]);
  });

  it('says nothing for a field with nothing in it, or one that is not a table', () => {
    expect(fieldTable(field('release'), [])).toBeNull();
    expect(fieldTable(field('code'), 'F1')).toBeNull();
    expect(fieldTable(field('viscosity'), undefined)).toBeNull();
  });
});

describe('what can become a table', () => {
  it('lists every table-shaped field with its row count', () => {
    const choices = tableChoices(v);
    expect(choices.map((c) => c.fieldId).sort()).toEqual(['recipe', 'release', 'viscosity']);
    const release = choices.find((c) => c.fieldId === 'release')!;
    expect(release.label).toBe('F1 — Release');
    expect(release.rowCount).toBe(2);
    expect(release.where).toBe('Batches');
  });
});
