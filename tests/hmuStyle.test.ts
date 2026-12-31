import { describe, it, expect } from 'vitest';
import { formatReference, buildReferenceList, type Reference } from '../src/calc/citations';

// Every expected string below is copied from the worked examples printed in
// the Hawler Medical University guideline (June 2023), section 15.4. They
// are the only authority for this format, and they are what an examiner will
// compare the thesis against.

describe('the HMU reference list format (modified Harvard)', () => {
  it('writes a journal article exactly as clause 15.4.1 prints it', () => {
    const ref: Reference = {
      authors: 'Halpern, S.D.; Ubel, P.A.; Caplan, A.L.',
      year: '2002',
      title: 'Solid organ transplantation in HIV- infected patients',
      journal: 'New Engl J Med',
      volume: '347',
      issue: '4',
      pages: '284-7',
    };
    expect(formatReference(ref, 'hmu')).toBe(
      'Halpern SD, Ubel PA, Caplan AL (2002). Solid organ transplantation in HIV- infected patients. New Engl J Med; 347 (4): 284-7.',
    );
  });

  it('puts the semicolon after the journal and the colon after the volume', () => {
    // This punctuation is the whole difference between HMU's style and the
    // ordinary Harvard the app produced before. Getting it wrong would run
    // through every one of the fifty-plus references in the thesis.
    const out = formatReference(
      { authors: 'Carlfors, J.', year: '1998', title: 'Rheological evaluation', journal: 'Eur J Pharm Sci', volume: '6', issue: '2', pages: '113-9' },
      'hmu',
    );
    expect(out).toContain('Eur J Pharm Sci; 6 (2): 113-9.');
    expect(out).not.toContain('pp.');
    expect(out).not.toContain(', 6,');
  });

  it('reads one author written "Surname, Given Names" as one person', () => {
    // This used to split into "Smith" and "William", inventing a second
    // author and putting them in the reference list.
    const out = formatReference(
      { authors: 'Smith, John Andrew William', year: '2019', title: 'A study', journal: 'J Test' },
      'hmu',
    );
    expect(out.startsWith('Smith JA (2019).')).toBe(true);
    expect(out).not.toContain('William');
  });

  it('still reads "Smith J, Patel R" as two people', () => {
    const out = formatReference(
      { authors: 'Smith J, Patel R', year: '2019', title: 'A study', journal: 'J Test' },
      'hmu',
    );
    expect(out.startsWith('Smith J, Patel R (2019).')).toBe(true);
  });

  it('gives surnames with initials and no full stops, at most two', () => {
    const out = formatReference(
      { authors: 'Smith, John Andrew William', year: '2019', title: 'A study', journal: 'J Test' },
      'hmu',
    );
    expect(out.startsWith('Smith JA (2019).')).toBe(true);
  });

  it('lists six authors, then uses et al beyond six', () => {
    const six = 'A, B.; C, D.; E, F.; G, H.; I, J.; K, L.';
    const seven = `${six}; M, N.`;
    const base = { year: '2020', title: 'T', journal: 'J' };
    expect(formatReference({ ...base, authors: six }, 'hmu')).not.toContain('et al');
    const out = formatReference({ ...base, authors: seven }, 'hmu');
    expect(out).toContain('et al');
    // Exactly six before it, as clause 15.1.13 requires.
    expect(out.split('(')[0]!.split(',').filter((x) => !x.includes('et al')).length).toBe(6);
  });

  it('capitalises only the first word of the title', () => {
    const out = formatReference(
      { authors: 'Yahia, M.M.', year: '1980', title: 'studies on dermophytes in Mosul and vicinity', journal: '' },
      'hmu',
    );
    // "Mosul" keeps its capital: lower-casing proper nouns would be worse
    // than leaving a title as its author wrote it.
    expect(out).toContain('Studies on dermophytes in Mosul and vicinity.');
  });

  it('puts the year in brackets straight after the last author', () => {
    const out = formatReference({ authors: 'Benge, R.C.', year: '1979', title: 'Cultural crisis' }, 'hmu');
    expect(out.startsWith('Benge RC (1979).')).toBe(true);
  });

  it('sorts the list alphabetically by first surname, with no numbering', () => {
    // 15.3.1: alphabetical, and no numeral for the reference.
    const list = buildReferenceList(
      [
        { authors: 'Zhang, Q.', year: '2021', title: 'Later work', journal: 'J' },
        { authors: 'Abbas, A.', year: '2019', title: 'Earlier work', journal: 'J' },
      ],
      'hmu',
    );
    expect(list.indexOf('Abbas')).toBeLessThan(list.indexOf('Zhang'));
    expect(list.startsWith('1.')).toBe(false);
  });

  it('writes no date rather than inventing a year', () => {
    const out = formatReference({ authors: 'Smith, J.', title: 'A paper', journal: 'J' }, 'hmu');
    expect(out).toContain('(no date).');
  });

  it('is not the same as the app\u2019s ordinary Harvard', () => {
    // Guarding the thing that would have cost marks: if someone ever points
    // the HMU profile back at plain Harvard, this fails.
    const ref: Reference = {
      authors: 'Halpern, S.D.; Ubel, P.A.',
      year: '2002',
      title: 'Solid organ transplantation',
      journal: 'New Engl J Med',
      volume: '347',
      pages: '284-7',
    };
    expect(formatReference(ref, 'hmu')).not.toBe(formatReference(ref, 'harvard'));
  });
});

describe('works with no named author', () => {
  it('are Anon., not a blank where the author should be', () => {
    // Clause 15.2.7. A pharmacopoeial monograph or a regulatory guideline has
    // no named author, and a formulation thesis cites many of them.
    const out = formatReference(
      {
        id: 'g1',
        authors: '',
        year: '2006',
        title: 'Guideline on the pharmaceutical quality of inhalation and nasal products',
        journal: 'European Medicines Agency',
      } as Reference,
      'hmu',
    );
    expect(out.startsWith('Anon. (2006).')).toBe(true);
    expect(out.startsWith('(2006)')).toBe(false);
  });
});
