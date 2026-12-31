import { describe, it, expect } from 'vitest';
import {
  citeMethod,
  disambiguate,
  narrative,
  parenthetical,
  parentheticalMany,
  readSourceLine,
  resolveSources,
} from '../src/thesis/harvard';
import type { Reference } from '../src/calc/citations';

const ref = (authors: string, year: string, title = 'A paper'): Reference => ({
  authors,
  year,
  title,
  journal: 'Int J Pharm',
});

describe('Harvard in-text citation', () => {
  it('names one author, two authors, and three or more', () => {
    const [one] = disambiguate([ref('Smith, J.', '2019')]);
    const [two] = disambiguate([ref('Smith, J.; Patel, R.', '2019')]);
    const [many] = disambiguate([ref('Carlfors, J.; Edsman, K.; Petersson, R.', '1998')]);
    expect(parenthetical(one!)).toBe('(Smith, 2019)');
    expect(parenthetical(two!)).toBe('(Smith and Patel, 2019)');
    // Three or more is "et al" in HMU's modified Harvard, however many there
    // are - and WITHOUT the full stop, which is how clause 15.2.3 prints it
    // in every example. A thesis is marked against the guideline.
    expect(parenthetical(many!)).toBe('(Carlfors et al, 1998)');
  });

  it('offers the narrative form, for when the author is the subject', () => {
    const [r] = disambiguate([ref('Carlfors, J.; Edsman, K.; Petersson, R.', '1998')]);
    expect(narrative(r!)).toBe('Carlfors et al (1998)');
  });

  it('gives two works by one author in one year their a and b', () => {
    // Without this both read "(Smith, 2019)" and a reader cannot tell which
    // of the two papers in the reference list is meant.
    const out = disambiguate([
      ref('Smith, J.', '2019', 'Beta study'),
      ref('Smith, J.', '2019', 'Alpha study'),
    ]);
    const years = out.map((r) => r.printedYear).sort();
    expect(years).toEqual(['2019a', '2019b']);
    // The letters follow the reference-list order, so they never move about.
    expect(out.find((r) => r.title === 'Alpha study')!.printedYear).toBe('2019a');
  });

  it('leaves a lone work in a year without a letter', () => {
    const out = disambiguate([ref('Smith, J.', '2019'), ref('Patel, R.', '2019')]);
    expect(out.every((r) => r.printedYear === '2019')).toBe(true);
  });

  it('says "no date" rather than inventing a year', () => {
    const [r] = disambiguate([ref('Smith, J.', '')]);
    expect(r!.printedYear).toBe('no date');
    expect(parenthetical(r!)).toBe('(Smith, no date)');
  });

  it('falls back to the title where a work has no author', () => {
    const [r] = disambiguate([{ authors: '', year: '2003', title: 'ICH Q1A(R2)' }]);
    expect(parenthetical(r!)).toBe('(ICH Q1A(R2), 2003)');
  });

  it('writes Anon. where there is neither author nor title', () => {
    // HMU 15.2.8: if the work is anonymous, the word "Anon." is used.
    const [r] = disambiguate([{ authors: '', year: '1999', title: '' }]);
    expect(parenthetical(r!)).toBe('(Anon., 1999)');
  });

  it('puts several citations in one bracket, oldest first', () => {
    const refs = disambiguate([
      ref('Zhang, Q.', '2021'),
      ref('Carlfors, J.; Edsman, K.; Petersson, R.', '1998'),
    ]);
    // 15.2.6: chronological, oldest first - not alphabetical.
    expect(parentheticalMany(refs)).toBe('(Carlfors et al, 1998; Zhang, 2021)');
  });
});

describe('matching a method to the work it rests on', () => {
  it('reads a surname and year off a procedure source line', () => {
    const a = readSourceLine(
      'Carlfors, J. et al. (1998), Rheological evaluation of Gelrite in situ gels',
    );
    expect(a.surname).toBe('Carlfors');
    expect(a.year).toBe('1998');

    const b = readSourceLine('ICH Q1A(R2) (2003), Stability testing of new drug substances');
    expect(b.year).toBe('2003');
  });

  it('cites only what is actually in the library, and reports what is not', () => {
    const library = disambiguate([
      ref('Carlfors, J.; Edsman, K.; Petersson, R.', '1998', 'Rheological evaluation'),
    ]);
    const basedOn = [
      'Carlfors, J. et al. (1998), Rheological evaluation of Gelrite in situ gels',
      'Mahajan, H. (2012), Nasal in situ gel of sumatriptan',
    ].join('\n');

    const out = citeMethod(basedOn, library);
    expect(out.text).toBe('(Carlfors et al, 1998)');
    expect(out.cited).toHaveLength(1);
    // The second is NOT cited, because citing a work that is not in the
    // reference list is the one citation error an examiner always finds.
    expect(out.missing).toHaveLength(1);
    expect(out.missing[0]).toContain('Mahajan');
  });

  it('will not match on the surname alone', () => {
    // A prolific author has many papers; the wrong year is the wrong paper.
    const library = disambiguate([ref('Carlfors, J.', '1998')]);
    const out = citeMethod('Carlfors, J. et al. (2005), A different paper', library);
    expect(out.cited).toHaveLength(0);
    expect(out.missing).toHaveLength(1);
  });

  it('cites nothing at all rather than guessing, when the library is empty', () => {
    const out = citeMethod('Carlfors, J. et al. (1998), Rheological evaluation', []);
    expect(out.text).toBe('');
    expect(out.cited).toEqual([]);
  });

  it('does not repeat a work cited twice in one basedOn block', () => {
    const library = disambiguate([ref('Carlfors, J.', '1998')]);
    const out = citeMethod('Carlfors, J. (1998), One\nCarlfors, J. (1998), One again', library);
    expect(out.cited).toHaveLength(1);
  });

  it('keeps a line it cannot read, instead of dropping it silently', () => {
    const lines = resolveSources('USP-NF monograph, Sumatriptan Nasal Spray', []);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.text).toContain('USP-NF');
    expect(lines[0]!.match).toBeUndefined();
  });
});
