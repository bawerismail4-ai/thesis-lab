import { describe, expect, it } from 'vitest';
import {
  blankCount,
  findSortOption,
  firstAuthorKey,
  isAuthorField,
  sortBy,
  sortOptions,
} from '../src/core/sorting';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import type { Rec, SectionSchema } from '../src/core/types';

const library = DEFAULT_SECTIONS.find((s) => s.id === 'library')!;

let n = 0;
const ref = (data: Record<string, unknown>, at = ++n): Rec => ({
  id: `r${at}`,
  col: 'library',
  createdAt: 1000 + at,
  updatedAt: 2000 + at,
  data: data as Rec['data'],
});

const titles = (recs: Rec[]) => recs.map((r) => String(r.data.title ?? ''));

describe('what a section can be sorted by', () => {
  it('offers the date field first, so a list opens the way it always did', () => {
    const o = sortOptions(library);
    expect(o[0].id).toBe('f:year');
    expect(o[0].defaultDescending).toBe(true);
  });

  it('offers the title, the authors and every other usable field', () => {
    const ids = sortOptions(library).map((o) => o.id);
    expect(ids).toContain('title');
    expect(ids).toContain('f:authors');
    expect(ids).toContain('f:journal');
    expect(ids).toContain('f:kind');
    expect(ids).toContain('f:pdf');
    expect(ids).toContain('edited');
    expect(ids).toContain('added');
    // Long text and tags are not worth sorting on.
    expect(ids).not.toContain('f:findings');
    expect(ids).not.toContain('f:tags');
  });

  it('knows an author field by its id or its label', () => {
    expect(isAuthorField({ id: 'authors', label: 'Authors', type: 'text' })).toBe(true);
    expect(isAuthorField({ id: 'who', label: 'Written by', type: 'text' })).toBe(true);
    expect(isAuthorField({ id: 'journal', label: 'Journal', type: 'text' })).toBe(false);
  });

  it('sorts the authors option as authors, not as plain text', () => {
    expect(findSortOption(library, 'f:authors').kind).toBe('authors');
    expect(findSortOption(library, 'f:journal').kind).toBe('text');
  });

  it('falls back to the first choice for an unknown id', () => {
    expect(findSortOption(library, 'nonsense').id).toBe('f:year');
    expect(findSortOption(library, null).id).toBe('f:year');
  });

  it('works for a section invented from scratch', () => {
    const mine: SectionSchema = {
      id: 'mine',
      name: 'My own',
      icon: '🧪',
      titleField: 'label',
      order: 1,
      fields: [
        { id: 'label', label: 'Label', type: 'text' },
        { id: 'reading', label: 'Reading', type: 'number', unit: 'Pa' },
      ],
    };
    const ids = sortOptions(mine).map((o) => o.id);
    expect(ids).toEqual(['title', 'f:reading', 'edited', 'added']);
    expect(sortOptions(mine).find((o) => o.id === 'f:reading')?.label).toBe('Reading (Pa)');
  });
});

describe('sorting a reference list', () => {
  const recs = [
    ref({ title: 'Zeta potential of gellan gels', authors: 'Robinson, T.E. et al.', year: 2021, journal: 'Carbohydr Polym', kind: 'Review' }),
    ref({ title: 'A study of mucoadhesion', authors: 'alshraim, A.', year: 2015, journal: 'Int J Pharm', kind: 'Research article' }),
    ref({ title: 'Mannitol as a tonicity agent', authors: 'van der Berg, H. and Smith, J.', year: 2019, journal: 'AAPS PharmSciTech', kind: 'Research article' }),
  ];

  it('sorts alphabetically by title, both ways', () => {
    const asc = sortBy(recs, library, findSortOption(library, 'title'), false);
    expect(titles(asc)).toEqual(['A study of mucoadhesion', 'Mannitol as a tonicity agent', 'Zeta potential of gellan gels']);
    const desc = sortBy(recs, library, findSortOption(library, 'title'), true);
    expect(titles(desc)).toEqual(['Zeta potential of gellan gels', 'Mannitol as a tonicity agent', 'A study of mucoadhesion']);
  });

  it('sorts by the first author’s family name, ignoring the case it was typed in', () => {
    const asc = sortBy(recs, library, findSortOption(library, 'f:authors'), false);
    expect(asc.map((r) => String(r.data.authors).slice(0, 8))).toEqual(['alshraim', 'Robinson', 'van der ']);
  });

  it('keeps the particle, so van der Berg sorts under V', () => {
    expect(firstAuthorKey('van der Berg, H. and Smith, J.')).toContain('van der berg');
    expect(firstAuthorKey('Alshraim, A.')).toBe('alshraim a');
    expect(firstAuthorKey('')).toBe('');
    expect(firstAuthorKey(undefined)).toBe('');
  });

  it('sorts by year as a number, newest first by default', () => {
    const o = findSortOption(library, 'f:year');
    expect(sortBy(recs, library, o, true).map((r) => r.data.year)).toEqual([2021, 2019, 2015]);
    expect(sortBy(recs, library, o, false).map((r) => r.data.year)).toEqual([2015, 2019, 2021]);
  });

  it('sorts by journal', () => {
    const asc = sortBy(recs, library, findSortOption(library, 'f:journal'), false);
    expect(asc.map((r) => r.data.journal)).toEqual(['AAPS PharmSciTech', 'Carbohydr Polym', 'Int J Pharm']);
  });

  it('sorts a choice list in the order the list is written, not alphabetically', () => {
    const asc = sortBy(recs, library, findSortOption(library, 'f:kind'), false);
    // "Research article" comes before "Review" in the field's own options.
    expect(asc.map((r) => r.data.kind)).toEqual(['Research article', 'Research article', 'Review']);
  });

  it('sorts by when it was added and when it was last edited', () => {
    expect(sortBy(recs, library, findSortOption(library, 'added'), false)[0].id).toBe(recs[0].id);
    expect(sortBy(recs, library, findSortOption(library, 'added'), true)[0].id).toBe(recs[2].id);
    expect(sortBy(recs, library, findSortOption(library, 'edited'), true)[0].id).toBe(recs[2].id);
  });

  it('counts attachments', () => {
    const withFiles = [
      ref({ title: 'None' }),
      ref({ title: 'Two', pdf: [{ fileId: 'a', name: 'a', mime: 'x', size: 1 }, { fileId: 'b', name: 'b', mime: 'x', size: 1 }] }),
      ref({ title: 'One', pdf: [{ fileId: 'c', name: 'c', mime: 'x', size: 1 }] }),
    ];
    const o = findSortOption(library, 'f:pdf');
    expect(titles(sortBy(withFiles, library, o, true))).toEqual(['Two', 'One', 'None']);
  });
});

describe('entries with nothing in the field being sorted on', () => {
  const recs = [
    ref({ title: 'Has a year', year: 2020 }),
    ref({ title: 'No year at all' }),
    ref({ title: 'Also has one', year: 2018 }),
  ];

  it('puts them last whichever way round the sort is', () => {
    const o = findSortOption(library, 'f:year');
    expect(titles(sortBy(recs, library, o, false))).toEqual(['Also has one', 'Has a year', 'No year at all']);
    expect(titles(sortBy(recs, library, o, true))).toEqual(['Has a year', 'Also has one', 'No year at all']);
  });

  it('says how many there are, so a gap in the data is visible', () => {
    expect(blankCount(recs, library, findSortOption(library, 'f:year'))).toBe(1);
    expect(blankCount(recs, library, findSortOption(library, 'title'))).toBe(0);
  });

  it('treats an untitled entry as blank', () => {
    const list = [ref({ title: 'Named' }), ref({})];
    expect(titles(sortBy(list, library, findSortOption(library, 'title'), true))).toEqual(['Named', '']);
    expect(blankCount(list, library, findSortOption(library, 'title'))).toBe(1);
  });
});

describe('the order never jumps about', () => {
  it('breaks a tie on the title, then on when it was added', () => {
    const a = ref({ title: 'Same year B', year: 2020 });
    const b = ref({ title: 'Same year A', year: 2020 });
    const o = findSortOption(library, 'f:year');
    expect(titles(sortBy([a, b], library, o, true))).toEqual(['Same year A', 'Same year B']);
    expect(titles(sortBy([b, a], library, o, true))).toEqual(['Same year A', 'Same year B']);
  });

  it('does not change the list it was given', () => {
    const list = [ref({ title: 'B' }), ref({ title: 'A' })];
    const copy = [...list];
    sortBy(list, library, findSortOption(library, 'title'), false);
    expect(list).toEqual(copy);
  });
});
