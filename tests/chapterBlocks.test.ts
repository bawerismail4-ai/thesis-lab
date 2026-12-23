import { describe, expect, it } from 'vitest';
import {
  namesSection,
  readinessSummary,
  sortBlocks,
  weightWords,
  type ChapterBlock,
} from '../src/calc/chapterBlocks';

const block = (what: string, weight: ChapterBlock['weight']): ChapterBlock => ({
  what,
  why: '',
  weight,
});

describe('deciding which section feeds a chapter', () => {
  it('matches the section name written out in the chapter', () => {
    expect(namesSection('We measured the Gelation temperature of each batch.', 'Gelation temperature'))
      .toBe('Gelation temperature');
  });

  it('matches when the words are spread through the sentence', () => {
    expect(namesSection('Gelation of the gels and the temperatures recorded.', 'Gelation temperature'))
      .toBeTruthy();
  });

  it('does not match on one common word alone', () => {
    // A chapter that mentions temperature is not a chapter about gelation.
    expect(namesSection('The room temperature was controlled.', 'Gelation temperature'))
      .toBeUndefined();
  });

  it('refuses to match on a short name that would match everything', () => {
    // A section called "Notes" must not attach itself to every chapter.
    expect(namesSection('These are my notes on the method.', 'Notes')).toBeUndefined();
  });

  it('matches whole words only', () => {
    // "pH" must not be found inside "graph".
    expect(namesSection('See the graph below.', 'pH')).toBeUndefined();
  });

  it('is not confused by regular-expression characters in a name', () => {
    expect(namesSection('The pH (apparent) was 6.4.', 'pH (apparent)')).toBe('pH (apparent)');
  });
});

describe('ordering what is blocking you', () => {
  it('puts bench work first, because it has the lead time', () => {
    const sorted = sortBlocks([
      block('a caption', 'minutes'),
      block('a check', 'desk'),
      block('an experiment', 'bench'),
    ]);
    expect(sorted.map((b) => b.what)).toEqual(['an experiment', 'a check', 'a caption']);
  });

  it('keeps the order within one weight', () => {
    const sorted = sortBlocks([block('first', 'bench'), block('second', 'bench')]);
    expect(sorted.map((b) => b.what)).toEqual(['first', 'second']);
  });

  it('says what each weight means in words', () => {
    expect(weightWords('bench')).toBe('Bench work');
    expect(weightWords('minutes')).toBe('A few minutes');
  });
});

describe('the one line at the top', () => {
  it('says plainly when nothing is in the way', () => {
    expect(readinessSummary([])).toBe('Nothing is holding this chapter up.');
  });

  it('separates bench work from desk work', () => {
    const s = readinessSummary([block('a', 'bench'), block('b', 'desk'), block('c', 'minutes')]);
    expect(s).toBe('1 experiment still to run, and 2 things to finish at the desk.');
  });

  it('says so when only the desk is left', () => {
    expect(readinessSummary([block('a', 'desk')]))
      .toBe('1 thing to finish at the desk — no more bench work.');
  });

  it('counts more than one experiment properly', () => {
    expect(readinessSummary([block('a', 'bench'), block('b', 'bench')]))
      .toBe('2 experiments still to run.');
  });
});
