import { describe, expect, it } from 'vitest';
import { buildReferenceList, formatReference, parseAuthors, sortReferences, toRis, type Reference } from '../src/calc/citations';

const paper: Reference = {
  authors: 'Majithiya RJ, Ghosh PK, Umrethia ML, Murthy RSR',
  year: 2006,
  title: 'Thermoreversible-mucoadhesive gel for nasal delivery of sumatriptan',
  journal: 'AAPS PharmSciTech',
  volume: '7(3)',
  pages: 'E1-E7',
  doi: '10.1208/pt070367',
  kind: 'Research article',
};

describe('reading author names', () => {
  it('reads "Surname Initials" separated by commas', () => {
    expect(parseAuthors('Smith J, Patel RK')).toEqual([
      { surname: 'Smith', initials: 'J' },
      { surname: 'Patel', initials: 'RK' },
    ]);
  });
  it('reads "Surname, Given" separated by semicolons', () => {
    expect(parseAuthors('Smith, John; van der Berg, Rita Marie')).toEqual([
      { surname: 'Smith', initials: 'J' },
      { surname: 'van der Berg', initials: 'RM' },
    ]);
  });
  it('copes with a full name and a single name', () => {
    expect(parseAuthors('John Smith')).toEqual([{ surname: 'Smith', initials: 'J' }]);
    // The style reference managers export: the comma before the initials is
    // part of the name, not a break between two people.
    expect(parseAuthors('Alshraim, A.')).toEqual([{ surname: 'Alshraim', initials: 'A' }]);
    expect(parseAuthors('Derry, C.J., Derry, S., Moore, R.A.')).toEqual([
      { surname: 'Derry', initials: 'CJ' },
      { surname: 'Derry', initials: 'S' },
      { surname: 'Moore', initials: 'RA' },
    ]);
    expect(parseAuthors('Smith, J. and Patel, R.K.')).toEqual([
      { surname: 'Smith', initials: 'J' },
      { surname: 'Patel', initials: 'RK' },
    ]);
    expect(parseAuthors('WHO')).toEqual([{ surname: 'WHO', initials: '' }]);
    expect(parseAuthors('')).toEqual([]);
    expect(parseAuthors(undefined)).toEqual([]);
  });
});

describe('reference styles', () => {
  it('Vancouver', () => {
    expect(formatReference(paper, 'vancouver')).toBe(
      'Majithiya RJ, Ghosh PK, Umrethia ML, Murthy RSR. Thermoreversible-mucoadhesive gel for nasal delivery of sumatriptan. AAPS PharmSciTech. 2006;7(3):E1-E7. doi:10.1208/pt070367',
    );
  });

  it('APA 7th', () => {
    expect(formatReference(paper, 'apa')).toBe(
      'Majithiya, R. J., Ghosh, P. K., Umrethia, M. L., & Murthy, R. S. R. (2006). Thermoreversible-mucoadhesive gel for nasal delivery of sumatriptan. AAPS PharmSciTech, 7(3), E1-E7. https://doi.org/10.1208/pt070367',
    );
  });

  it('Harvard', () => {
    expect(formatReference(paper, 'harvard')).toBe(
      "Majithiya, R. J., Ghosh, P. K., Umrethia, M. L. and Murthy, R. S. R. (2006) 'Thermoreversible-mucoadhesive gel for nasal delivery of sumatriptan', AAPS PharmSciTech, 7(3), pp. E1-E7. doi: 10.1208/pt070367.",
    );
  });

  it('shortens a long author list the Vancouver way', () => {
    const many = { ...paper, authors: 'A A, B B, C C, D D, E E, F F, G G, H H' };
    expect(formatReference(many, 'vancouver')).toContain('F F, et al.');
  });

  it('copes with missing details', () => {
    expect(formatReference({ title: 'A note' }, 'apa')).toBe('(n.d.). A note.');
    expect(formatReference({ authors: 'Smith J', year: 2020, title: 'Book', url: 'https://x.test/a' }, 'vancouver')).toBe(
      'Smith J. Book. 2020. Available from: https://x.test/a',
    );
  });

  it('strips a doi that was pasted as a link', () => {
    expect(formatReference({ ...paper, doi: 'https://doi.org/10.1208/pt070367' }, 'vancouver')).toContain('doi:10.1208/pt070367');
  });
});

describe('the whole list', () => {
  const refs: Reference[] = [
    { authors: 'Zhang Q', year: 2019, title: 'Later work', journal: 'J Pharm' },
    { authors: 'Adams B', year: 2015, title: 'Earlier work', journal: 'Int J Pharm' },
  ];

  it('numbers Vancouver in the order you keep them', () => {
    const list = buildReferenceList(refs, 'vancouver');
    expect(list.startsWith('1. Zhang Q.')).toBe(true);
    expect(list).toContain('2. Adams B.');
  });

  it('sorts APA and Harvard by author surname', () => {
    expect(sortReferences(refs, 'apa').map((r) => r.authors)).toEqual(['Adams B', 'Zhang Q']);
    expect(buildReferenceList(refs, 'apa').startsWith('Adams, B. (2015)')).toBe(true);
  });

  it('writes a RIS file for EndNote, Mendeley or Zotero', () => {
    const ris = toRis([paper]);
    expect(ris).toContain('TY  - JOUR');
    expect(ris).toContain('AU  - Majithiya, R. J.');
    expect(ris).toContain('PY  - 2006');
    expect(ris).toContain('DO  - 10.1208/pt070367');
    expect(ris.trim().endsWith('ER  -')).toBe(true);
    expect(toRis([{ ...paper, kind: 'Thesis' }])).toContain('TY  - THES');
  });
});
