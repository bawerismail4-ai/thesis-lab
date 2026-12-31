// The shape a thesis has to have, as data rather than as code.
//
// This profile is read off the Hawler Medical University Guidelines for
// Writing M.Sc. and Ph.D. Theses, Vice President Office for Scientific
// Affairs and Postgraduate Studies, June 2023 - the document the student
// supplied. Every rule below carries the clause it came from, so any of it
// can be checked against the original in a few seconds, and so that a rule
// which gets changed in a later edition can be found and corrected.
//
// One thing to notice, because it is the kind of mistake that is only found
// at submission: the chapters are NOT numbered the way most pharmaceutics
// theses are. The Introduction is not a chapter. Chapter One is the
// Literature Review, Chapter Two is Methods, Chapter Three is Results. So
// the methods paragraphs this app writes belong in chapter 2 and the results
// in chapter 3 - not 3 and 4.

import type { CitationStyle } from '../calc/citations';

/** Which part of the thesis a chapter belongs to, which decides how it is written. */
export type Part =
  | 'front'
  | 'intro'
  | 'review'
  | 'methods'
  | 'results'
  | 'discussion'
  | 'conclusion'
  | 'back';

export interface ChapterRule {
  /**
   * The chapter number HMU gives it. The Introduction is 0 because it is not
   * a numbered chapter at all (clause 1.2.1), and the back matter is 90+ so
   * the order still sorts.
   */
  n: number;
  /** As it is printed at the head of the chapter, in upper case (14.1.1). */
  title: string;
  part: Part;
  /** What belongs here, and the clause that says so. */
  about: string;
  /** The guideline clause this came from. */
  clause: string;
}

export interface Guideline {
  id: string;
  institution: string;
  /** True once the profile has been read off a real faculty document. */
  verified: boolean;
  provenance: string;
  citationStyle: CitationStyle;
  chapters: ChapterRule[];
  numbering: 'decimal' | 'plain';
  /** How many numbered levels are allowed before lettering takes over. */
  depth: number;
  /** What to use below `depth`: HMU says A, B, C (14.1.2). */
  deeperAs: 'letters' | 'none';
  tense: 'past';
  person: 'impersonal' | 'first';
  figureCaption: 'below' | 'above';
  tableCaption: 'below' | 'above';
  spelling: 'british' | 'american';
  /** Page layout, for the Word export and for the student to check against. */
  page: {
    size: string;
    marginLeft: string;
    marginOther: string;
    align: 'justified' | 'left';
    font: string;
    fontSize: number;
    lineSpacing: number;
    paragraphSpacingPt: number;
    indentFirstLine: boolean;
  };
  /** Rules the app can actually check for you. */
  checks: {
    /** The fewest references the thesis should carry (2.9). */
    minReferences: number;
    /** The share that must be recent, and how recent (2.9). */
    recentShare: number;
    recentYears: number;
    /** Expected length of the body, in pages (2.8). */
    pagesMin: number;
    pagesMax: number;
  };
  /** Writing rules this app's prose has to obey. */
  prose: {
    /** Numerals one to nine are written out in the text (2.14). */
    spellSmallNumbers: boolean;
    /** The highest number written as a word. */
    spellUpTo: number;
    /** Results carry no interpretation at all (14.4.1). */
    resultsWithoutInterpretation: boolean;
    /** Methods hold only what was known when the protocol was written (14.3.2). */
    methodsFromProtocolOnly: boolean;
    /** Data in a table is not repeated in full in the text (14.4.4). */
    noRepeatingTables: boolean;
    /** 'Figure' or 'Fig.', but the same one throughout (14.4.2). */
    figureWord: 'Figure' | 'Fig.';
  };
}

/**
 * Hawler Medical University, June 2023.
 *
 * Read off the supplied document. Where a clause allowed a choice, the
 * choice is recorded here and can be changed on the writing desk: the
 * Methods chapter title (14.3.1 offers three), and whether figures are
 * called "Figure" or "Fig." (14.4.2 asks only for consistency).
 */
export const HMU_2023: Guideline = {
  id: 'hmu-2023',
  institution: 'Hawler Medical University',
  verified: true,
  provenance:
    'Hawler Medical University Guidelines for Writing M.Sc. and Ph.D. Theses, Vice President Office for Scientific Affairs and Postgraduate Studies, June 2023.',
  citationStyle: 'hmu',
  numbering: 'decimal',
  // 14.1.2: the researcher should avoid having more than 3 levels, as this
  // will make the text messy; deeper subsections are lettered A, B, C.
  depth: 3,
  deeperAs: 'letters',
  tense: 'past',
  person: 'impersonal',
  // 14.4.9: the title of the table is written ABOVE the table, while the
  // legend of the figure is written BELOW.
  figureCaption: 'below',
  tableCaption: 'above',
  spelling: 'british',
  page: {
    size: 'A4 (297 \u00d7 210 mm), printed on one side (2.3)',
    marginLeft: '1.5 inches (2.4)',
    marginOther: '1 inch (2.4)',
    align: 'justified',
    font: 'Times New Roman',
    fontSize: 12,
    lineSpacing: 1.5,
    paragraphSpacingPt: 6,
    // 2.12: a new paragraph starts at column 1, i.e. not indented.
    indentFirstLine: false,
  },
  checks: {
    // 2.9: generally a minimum of 50 references is required, and more than
    // 70 % should have been published in the previous ten years.
    minReferences: 50,
    recentShare: 0.7,
    recentYears: 10,
    // 2.8: 70 to 90 pages for an M.Sc. thesis, introduction through
    // conclusions and recommendations.
    pagesMin: 70,
    pagesMax: 90,
  },
  prose: {
    spellSmallNumbers: true,
    spellUpTo: 9,
    resultsWithoutInterpretation: true,
    methodsFromProtocolOnly: true,
    noRepeatingTables: true,
    figureWord: 'Figure',
  },
  chapters: [
    {
      n: 0,
      title: 'INTRODUCTION',
      part: 'intro',
      about:
        'Not a numbered chapter. A brief overview of the problem, a justification saying why the work is needed and what its significance is, and the aim and objectives - which go at the end, under their own subheading. Around three pages.',
      clause: '1.2.1, 14.1 to 14.5',
    },
    {
      n: 1,
      title: 'CHAPTER ONE: LITERATURE REVIEW',
      part: 'review',
      about:
        'A critical synthesis, not a list of what has been published. Written chronologically where that shows the progress of the field, with emphasis on recent, regional and local work. About a quarter of the whole thesis.',
      clause: '14.2',
    },
    {
      n: 2,
      title: 'CHAPTER TWO: MATERIALS AND METHODS',
      part: 'methods',
      about:
        'Entitled "Materials and Methods" because this study includes laboratory work. Only what was known when the protocol was written belongs here; everything found during the work belongs in Results. Established methods are described briefly with their reference, methods that are published but not well known are described fully, and anything new or substantially modified is described in full.',
      clause: '14.3.1 to 14.3.6',
    },
    {
      n: 3,
      title: 'CHAPTER THREE: RESULTS',
      part: 'results',
      about:
        'In a logical sequence, most important first, as text, tables and figures - with no interpretation at all. Data in a table is not repeated in full in the text; absolute numbers are given as well as percentages and rates.',
      clause: '14.4.1 to 14.4.12',
    },
    {
      n: 4,
      title: 'CHAPTER FOUR: DISCUSSION',
      part: 'discussion',
      about:
        'A critique of what was done and what was found: the design and its limitations, the findings restated briefly and set against previous studies, possible mechanisms, and the contribution the work makes. Follows the order of the objectives and the results.',
      clause: '14.5.1 to 14.5.6',
    },
    {
      n: 5,
      title: 'CHAPTER FIVE: CONCLUSIONS AND RECOMMENDATIONS',
      part: 'conclusion',
      about:
        'Real conclusions rather than a restatement of the findings, each linked to an objective, in descending order of importance, followed by recommendations and the questions left open.',
      clause: '14.6.1 to 14.6.5',
    },
    {
      n: 90,
      title: 'REFERENCES',
      part: 'back',
      about:
        'Alphabetical by first author\u2019s surname, with no numbering, in the modified Harvard style this profile follows. At least 50, with more than 70 % from the previous ten years.',
      clause: '15.3, 2.9',
    },
    {
      n: 91,
      title: 'APPENDICES',
      part: 'back',
      about:
        'Established procedures, detailed statistical analyses, raw data, questionnaires - the parts that are well known or do not contribute directly to the main text.',
      clause: '16, 14.3.5, 14.4.12',
    },
  ],
};

/** What the app ships with until a different faculty's document is read in. */
export const DEFAULT_GUIDELINE = HMU_2023;

export function chapterOf(g: Guideline, part: Part): ChapterRule | undefined {
  return g.chapters.find((c) => c.part === part);
}

/**
 * "2.3.1" from chapter 2 and the path [3, 1].
 *
 * Past the allowed depth HMU asks for letters rather than another dot
 * (14.1.2), so a fourth level reads 2.3.1 A.
 */
export function sectionNumber(g: Guideline, chapter: number, path: number[]): string {
  if (g.numbering === 'plain') return '';
  const numbered = path.slice(0, Math.max(0, g.depth - 1));
  const rest = path.slice(Math.max(0, g.depth - 1));
  const head = [chapter, ...numbered].join('.');
  if (!rest.length || g.deeperAs === 'none') return head;
  return `${head} ${rest.map((n) => String.fromCharCode(64 + n)).join('.')}`;
}

/** "Table 3.2" / "Figure 3.1" - HMU allows the chapter-based index (14.4.8). */
export function exhibitLabel(g: Guideline, kind: 'table' | 'figure', chapter: number, n: number): string {
  const word = kind === 'table' ? 'Table' : g.prose.figureWord;
  return `${word} ${chapter}.${n}`;
}
