import { describe, expect, it } from 'vitest';
import {
  buildThesis,
  chapterText,
  describe as describeRef,
  findNumbered,
  haystack,
  inTextCitation,
  markersIn,
  matchReferences,
  parseLine,
  plain,
  problemText,
  runsOf,
  wordCount,
  words,
  type ChapterInput,
  type LibraryEntry,
} from '../src/calc/thesis';

const library: LibraryEntry[] = [
  {
    id: 'r1',
    authors: 'Carlson JD; Vigen CLP',
    year: 2011,
    title: 'Nasal drug delivery of gellan gum formulations',
    journal: 'Int J Pharm',
  },
  {
    id: 'r2',
    authors: 'Smith A, Jones B, Patel C',
    year: 2021,
    title: 'Sumatriptan nasal spray pharmacokinetics',
    journal: 'Eur J Pharm Sci',
  },
  {
    id: 'r3',
    authors: 'Ahmed R',
    year: 2019,
    title: 'Dodecyl maltoside as a nasal absorption enhancer',
    journal: 'Drug Deliv',
  },
];

describe('words and haystack', () => {
  it('keeps letters and numbers, drops one-letter noise', () => {
    expect(words('F1 and F9 at 34 °C')).toEqual(['f1', 'and', 'f9', 'at', '34']);
    expect(words('a b 12')).toEqual(['12']);
  });
  it('searches authors, year, title and journal together', () => {
    expect(haystack(library[1])).toContain('2021');
    expect(haystack(library[1])).toContain('sumatriptan');
    expect(haystack(library[1])).toContain('eur j pharm sci');
  });
});

describe('runsOf', () => {
  it('leaves plain text alone', () => {
    expect(runsOf('a plain sentence')).toEqual([{ text: 'a plain sentence' }]);
  });
  it('splits bold and italic out', () => {
    expect(runsOf('the **gellan** gum was *cold* set')).toEqual([
      { text: 'the ' },
      { text: 'gellan', bold: true },
      { text: ' gum was ' },
      { text: 'cold', italic: true },
      { text: ' set' },
    ]);
  });
  it('drops nothing of the text', () => {
    const text = '**all bold**';
    expect(plain(runsOf(text))).toBe('all bold');
  });
});

describe('parseLine', () => {
  it('reads the three heading depths', () => {
    expect(parseLine('# Results')).toEqual({ kind: 'heading1', text: 'Results' });
    expect(parseLine('## Rheology')).toEqual({ kind: 'heading2', text: 'Rheology' });
    expect(parseLine('### Gelation')).toEqual({ kind: 'heading3', text: 'Gelation' });
  });
  it('reads bullets and numbered points', () => {
    expect(parseLine('- one').kind).toBe('bullet');
    expect(parseLine('* two').kind).toBe('bullet');
    expect(parseLine('1. three').kind).toBe('numbered');
    expect(parseLine('2) four').kind).toBe('numbered');
  });
  it('treats a line of dashes as a page break', () => {
    expect(parseLine('---').kind).toBe('pagebreak');
  });
  it('treats everything else as an ordinary line', () => {
    expect(parseLine('Sumatriptan was dissolved first.').kind).toBe('para');
    expect(parseLine('   ').kind).toBe('blank');
  });
});

describe('markersIn', () => {
  it('finds all three kinds, in order', () => {
    const found = markersIn('As shown in [[fig: 1]] and [[table: release]], this agrees [[cite: Ahmed 2019]].');
    expect(found.map((m) => m.kind)).toEqual(['fig', 'tab', 'cite']);
    expect(found[2].body).toBe('Ahmed 2019');
  });
  it('accepts the long spellings and odd spacing', () => {
    expect(markersIn('[[ figure : 2 ]]')[0]).toMatchObject({ kind: 'fig', body: '2' });
  });
  it('ignores square brackets that are not markers', () => {
    expect(markersIn('the value [3] was high')).toEqual([]);
  });
});

describe('matchReferences', () => {
  it('finds the one that holds every word', () => {
    expect(matchReferences('Ahmed maltoside', library).map((r) => r.id)).toEqual(['r3']);
  });
  it('returns nothing when no reference holds them all', () => {
    expect(matchReferences('chitosan thermogel', library)).toEqual([]);
  });
  it('returns them all when the words are too few to tell them apart', () => {
    expect(matchReferences('nasal', library).map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
  });
  it('prefers an exact title over a scattered match', () => {
    const extra: LibraryEntry[] = [
      ...library,
      { id: 'r4', authors: 'Ahmed R', year: 2020, title: 'Dodecyl maltoside as a nasal absorption enhancer in man' },
    ];
    expect(matchReferences('Dodecyl maltoside as a nasal absorption enhancer', extra).map((r) => r.id)).toEqual(['r3']);
  });
});

describe('inTextCitation', () => {
  it('numbers them in Vancouver', () => {
    expect(inTextCitation(library[0], 'vancouver', 4)).toBe('[4]');
  });
  it('writes one, two and many authors in APA', () => {
    expect(inTextCitation({ authors: 'Ahmed R', year: 2019 }, 'apa', 1)).toBe('(Ahmed, 2019)');
    expect(inTextCitation({ authors: 'Ahmed R; Blake T', year: 2019 }, 'apa', 1)).toBe('(Ahmed & Blake, 2019)');
    expect(inTextCitation(library[1], 'apa', 1)).toBe('(Smith et al., 2021)');
  });
  it('drops the comma in Harvard and uses "and"', () => {
    expect(inTextCitation({ authors: 'Ahmed R; Blake T', year: 2019 }, 'harvard', 1)).toBe('(Ahmed and Blake 2019)');
    expect(inTextCitation(library[1], 'harvard', 1)).toBe('(Smith et al. 2021)');
  });
  it('says n.d. when no year was typed', () => {
    expect(inTextCitation({ authors: 'Ahmed R' }, 'apa', 1)).toBe('(Ahmed, n.d.)');
  });
});

const chapters: ChapterInput[] = [
  {
    id: 'c1',
    number: 3,
    title: 'Results',
    figures: 'Viscosity of F1 to F9\nGelation time against gellan concentration',
    tables: 'Composition of the nine batches',
    attachments: {
      'Figure 3.1': { fileId: 'f-visc', mime: 'image/png' },
      'Table 3.1': { headers: ['Batch', 'Gellan %'], rows: [['F1', '0.2'], ['F2', '0.4']] },
    },
    draft: [
      'The viscosity rose with gellan concentration [[fig: 1]], as others have found [[cite: Carlson gellan]].',
      '',
      'Absorption was faster with the enhancer [[cite: Ahmed maltoside]] and in line with the spray data [[cite: Smith sumatriptan]].',
      '',
      '## Composition',
      'The nine batches are listed in [[tab: composition]]. The same gellan grade was used throughout [[cite: Carlson gellan]].',
    ].join('\n'),
  },
  {
    id: 'c2',
    number: 4,
    title: 'Discussion',
    draft: '- The enhancer mattered most [[cite: Ahmed maltoside]].\n- Nothing matched [[cite: chitosan poloxamer]].',
  },
];

describe('buildThesis', () => {
  const built = buildThesis(chapters, library, 'vancouver');

  it('keeps the chapters in number order and titles them', () => {
    expect(built.chapters.map((c) => c.id)).toEqual(['c1', 'c2']);
    const heading = built.chapters[0].blocks[0];
    expect(heading.kind).toBe('heading');
    expect(heading.kind === 'heading' && plain(heading.runs)).toBe('Chapter 3. Results');
  });

  it('numbers figures and tables by chapter', () => {
    expect(built.figures.map((f) => f.label)).toEqual(['Figure 3.1', 'Figure 3.2']);
    expect(built.tables.map((t) => t.label)).toEqual(['Table 3.1']);
  });

  it('puts a figure straight after the paragraph that mentions it', () => {
    const blocks = built.chapters[0].blocks;
    const para = blocks.findIndex((b) => b.kind === 'para' && plain(b.runs).startsWith('The viscosity'));
    expect(blocks[para + 1]).toMatchObject({ kind: 'figure', label: 'Figure 3.1', fileId: 'f-visc' });
  });

  it('writes the figure number into the sentence', () => {
    const blocks = built.chapters[0].blocks;
    const para = blocks.find((b) => b.kind === 'para' && plain(b.runs).startsWith('The viscosity'));
    expect(para && para.kind === 'para' && plain(para.runs)).toContain('Figure 3.1');
  });

  it('leaves a figure nobody mentioned at the end of its chapter', () => {
    const blocks = built.chapters[0].blocks;
    const last = blocks[blocks.length - 1];
    expect(last).toMatchObject({ kind: 'figure', label: 'Figure 3.2' });
  });

  it('carries the chosen table data through', () => {
    const table = built.chapters[0].blocks.find((b) => b.kind === 'table');
    expect(table).toMatchObject({ label: 'Table 3.1', headers: ['Batch', 'Gellan %'] });
    expect(table && table.kind === 'table' && table.rows.length).toBe(2);
  });

  it('numbers citations in the order they first appear and reuses the number', () => {
    const text = built.chapters[0].blocks
      .filter((b) => b.kind === 'para')
      .map((b) => (b.kind === 'para' ? plain(b.runs) : ''))
      .join(' ');
    expect(text).toContain('others have found [1]');
    expect(text).toContain('enhancer [2]');
    expect(text).toContain('spray data [3]');
    expect(text).toContain('gellan grade was used throughout [1]');
  });

  it('builds the reference list in citation order', () => {
    expect(built.references.map((r) => r.label)).toEqual(['1.', '2.', '3.']);
    expect(built.references[0].text).toContain('Carlson');
    expect(built.references[1].text).toContain('Ahmed');
  });

  it('leaves out references that were never cited', () => {
    const one = buildThesis([{ id: 'c', title: 'Intro', draft: 'Nothing cited here.' }], library, 'vancouver');
    expect(one.references).toEqual([]);
  });

  it('reports a citation it could not match, and marks it in the text', () => {
    const bad = built.problems.find((p) => p.text === 'chitosan poloxamer');
    expect(bad?.kind).toBe('no-match');
    expect(bad?.chapter).toBe('Discussion');
    const bullet = built.chapters[1].blocks.find((b) => b.kind === 'bullet' && plain(b.runs).includes('Nothing matched'));
    expect(bullet && bullet.kind === 'bullet' && plain(bullet.runs)).toContain('[?chitosan poloxamer]');
  });

  it('reports a figure with no picture chosen', () => {
    const missing = built.problems.filter((p) => p.kind === 'no-picture');
    expect(missing).toHaveLength(1);
    expect(missing[0].text).toContain('Figure 3.2');
  });

  it('reports a citation that matches more than one, and says which', () => {
    const vague = buildThesis(
      [{ id: 'c', title: 'Intro', draft: 'All of them [[cite: nasal]].' }],
      library,
      'vancouver',
    );
    const p = vague.problems[0];
    expect(p.kind).toBe('several-matches');
    expect(p.candidates?.length).toBe(3);
    expect(problemText(p)).toContain('More than one reference matches');
  });

  it('reports a figure number that does not exist', () => {
    const bad = buildThesis([{ id: 'c', title: 'Intro', draft: 'See [[fig: 7]].' }], library, 'vancouver');
    expect(bad.problems[0].kind).toBe('no-such-figure');
  });

  it('sorts the reference list alphabetically in APA', () => {
    const apa = buildThesis(chapters, library, 'apa');
    expect(apa.references.map((r) => r.text.slice(0, 5))).toEqual(['Ahmed', 'Carls', 'Smith']);
    expect(apa.references.every((r) => r.label === '')).toBe(true);
    const text = apa.chapters[0].blocks
      .filter((b) => b.kind === 'para')
      .map((b) => (b.kind === 'para' ? plain(b.runs) : ''))
      .join(' ');
    expect(text).toContain('(Carlson & Vigen, 2011)');
  });

  it('counts the words without counting captions twice', () => {
    expect(wordCount(built)).toBeGreaterThan(40);
    expect(wordCount(buildThesis([{ id: 'c', title: 'Intro', draft: 'one two three' }], [], 'apa'))).toBe(
      words('Intro one two three').length,
    );
  });

  it('keeps a page break where it was typed', () => {
    const broken = buildThesis([{ id: 'c', title: 'Intro', draft: 'before\n\n---\n\nafter' }], [], 'apa');
    expect(broken.chapters[0].blocks.map((b) => b.kind)).toEqual(['heading', 'para', 'pagebreak', 'para']);
  });

  it('joins wrapped lines into one paragraph', () => {
    const wrapped = buildThesis([{ id: 'c', title: 'Intro', draft: 'one line\nand its tail\n\nnew one' }], [], 'apa');
    const paras = wrapped.chapters[0].blocks.filter((b) => b.kind === 'para');
    expect(paras).toHaveLength(2);
    expect(paras[0].kind === 'para' && plain(paras[0].runs)).toBe('one line and its tail');
  });

  it('uses plain numbering when no chapter has a number', () => {
    const plainNums = buildThesis(
      [
        { id: 'a', title: 'One', figures: 'first picture' },
        { id: 'b', title: 'Two', figures: 'second picture' },
      ],
      [],
      'apa',
    );
    expect(plainNums.figures.map((f) => f.label)).toEqual(['Figure 1', 'Figure 2']);
    const heading = plainNums.chapters[0].blocks[0];
    expect(heading.kind === 'heading' && plain(heading.runs)).toBe('One');
  });

  it('shows the chapter as readable text for the preview', () => {
    const text = chapterText(built.chapters[0]);
    expect(text).toContain('# Chapter 3. Results');
    expect(text).toContain('Figure 3.1. Viscosity of F1 to F9');
    expect(text).toContain('no picture yet');
  });
});

describe('findNumbered', () => {
  const list = [
    { label: 'Figure 3.1', caption: 'Viscosity of F1 to F9', chapter: 'Results', used: false },
    { label: 'Figure 3.2', caption: 'Gelation time', chapter: 'Results', used: false },
  ];
  it('finds by position', () => {
    expect(findNumbered(list, '2')?.label).toBe('Figure 3.2');
  });
  it('finds by full label', () => {
    expect(findNumbered(list, 'figure 3.1')?.label).toBe('Figure 3.1');
  });
  it('finds by words of the caption', () => {
    expect(findNumbered(list, 'gelation')?.label).toBe('Figure 3.2');
  });
  it('gives up when the words fit both', () => {
    const both = [
      { label: 'Figure 1', caption: 'viscosity early', chapter: 'c', used: false },
      { label: 'Figure 2', caption: 'viscosity late', chapter: 'c', used: false },
    ];
    expect(findNumbered(both, 'viscosity')).toBeUndefined();
  });
});

describe('describe', () => {
  it('names a reference the way a person would', () => {
    expect(describeRef(library[1])).toBe('Smith 2021 — Sumatriptan nasal spray pharmacokinetics');
  });
});
