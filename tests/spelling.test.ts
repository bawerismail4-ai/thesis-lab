import { describe, expect, it } from 'vitest';
import { autocorrect, correctWord, corrections, unknownWords, replaceAt, TYPOS } from '../src/calc/spelling';

describe('correctWord', () => {
  it('fixes common mistypings', () => {
    expect(correctWord('recieved')).toBe('received');
    expect(correctWord('poloxomer')).toBe('poloxamer');
    expect(correctWord('mucoadhessive')).toBe('mucoadhesive');
  });
  it('keeps the capital letters you used', () => {
    expect(correctWord('Viscocity')).toBe('Viscosity');
    expect(correctWord('VISCOCITY')).toBe('VISCOSITY');
  });
  it('leaves correct words and lab units alone', () => {
    expect(correctWord('poloxamer')).toBe(null);
    expect(correctWord('pH')).toBe(null);
    expect(correctWord('mL')).toBe(null);
  });
  it('keeps punctuation around the word', () => {
    expect(correctWord('(viscocity,')).toBe('(viscosity,');
  });
});

describe('autocorrect', () => {
  it('corrects a whole sentence', () => {
    expect(autocorrect('the gell showed low viscocity at 25 °C')).toBe('The gell showed low viscosity at 25 °C');
  });
  it('fixes spacing and sentence capitals', () => {
    expect(autocorrect('gel formed  quickly .then it melted')).toBe('Gel formed quickly. Then it melted');
    expect(autocorrect('i measured the pH')).toBe('I measured the pH');
  });
  it('does not capitalise units that start a sentence', () => {
    expect(autocorrect('pH was 6.4')).toBe('pH was 6.4');
  });
  it('adds the missing space after a comma', () => {
    expect(autocorrect('F1,F2 and F3')).toBe('F1, F2 and F3');
  });
  it('leaves numbers, codes and DOIs untouched', () => {
    const t = 'Batch F3-2026, 18 % w/w, doi:10.1016/j.ijpharm.2021.120131';
    expect(autocorrect(t)).toBe(t);
  });
  it('can be asked to fix spelling only', () => {
    expect(autocorrect('the viscocity', { tidy: false })).toBe('the viscosity');
  });
  it('accepts corrections of your own', () => {
    expect(autocorrect('sumatriptane gel', { custom: { sumatriptane: 'sumatriptan' } })).toBe('Sumatriptan gel');
  });
  it('lists what it changed', () => {
    expect(corrections('viscocity and temprature')).toEqual([
      { from: 'viscocity', to: 'viscosity' },
      { from: 'temprature', to: 'temperature' },
    ]);
  });
  it('has no entry that corrects a word to itself', () => {
    for (const [from, to] of Object.entries(TYPOS)) expect(from).not.toBe(to.toLowerCase());
  });
});

describe('spelling check against a dictionary', () => {
  const known = (w: string) => ['gel', 'formed', 'quickly', 'the', 'and'].includes(w.toLowerCase());
  it('finds words the dictionary does not know', () => {
    expect(unknownWords('The gel formed quikly', known)).toEqual([{ word: 'quikly', start: 15 }]);
  });
  it('skips codes, abbreviations and short words', () => {
    expect(unknownWords('The gel F3 HPMC pH 6.4', known)).toEqual([]);
  });
  it('replaces a word where it was found', () => {
    expect(replaceAt('The gel formed quikly', 15, 6, 'quickly')).toBe('The gel formed quickly');
  });
});

describe('things that must never be changed', () => {
  it('leaves links, file names and references alone', () => {
    for (const t of [
      'See https://pubmed.ncbi.nlm.nih.gov/12345678/',
      'Attached protocol.pdf and results.xlsx',
      'Smith J. Int J Pharm. 2021;602:120131.',
      'Mixed at 4 °C, 300 rpm, pH 6.4 ± 0.1',
    ]) {
      expect(autocorrect(t)).toBe(t);
    }
  });
  it('does not split abbreviations', () => {
    expect(autocorrect('Gel formed, e.g.at 32 °C')).toBe('Gel formed, e.g.at 32 °C');
    expect(autocorrect('Smith et al.reported this')).toBe('Smith et al.reported this');
  });
});

describe('sentences that start after a unit', () => {
  it('splits and capitalises after a measurement', () => {
    expect(autocorrect('Gel formed at 25 °C .it was clear')).toBe('Gel formed at 25 °C. It was clear');
  });
  it('still leaves e.g. and et al. alone', () => {
    expect(autocorrect('Checked, e.g.at 32 °C')).toBe('Checked, e.g.at 32 °C');
    expect(autocorrect('Smith et al.reported this')).toBe('Smith et al.reported this');
  });
});
