// Citing, in Harvard style, and only what can be cited.
//
// Two jobs. The first is mechanical: turn a reference into "(Carlfors et
// al., 1998)" or "Carlfors et al. (1998)", and give two works by the same
// author in the same year their a and b.
//
// The second matters more. Each procedure in the app carries a `basedOn`
// block naming the papers and pharmacopoeias its method came from. A methods
// paragraph has to cite those. But the citation has to point at a real entry
// in the student's own library, because a reference list is checked, and a
// citation that resolves to nothing is worse than no citation at all.
//
// So every basedOn line is MATCHED against the library by surname and year.
// A line that matches is cited. A line that does not is reported as a work
// the method rests on that is not in the library yet - which is a thing to
// go and fix, not a thing to paper over with an invented entry.

import { parseAuthors, type Author, type Reference } from '../calc/citations';

export interface Cited extends Reference {
  /** The key used in the text: surname, year, and a letter where it is needed. */
  key: string;
  /** The year as printed, "1998" or "1998a". */
  printedYear: string;
}

const surnameOf = (r: Reference): string => parseAuthors(r.authors)[0]?.surname ?? '';
const yearOf = (r: Reference): string => (r.year ?? '').toString().trim();

/**
 * Give every reference its printed year, adding a, b, c where one author has
 * more than one work in a year. Harvard needs this: without it two different
 * papers both read "(Smith, 2019)" and the reader cannot tell which.
 *
 * The letters follow the order the works sort in the reference list - by
 * title - so the same library always produces the same letters.
 */
export function disambiguate(refs: Reference[]): Cited[] {
  const groups = new Map<string, Reference[]>();
  for (const r of refs) {
    const k = `${surnameOf(r).toLowerCase()}|${yearOf(r)}`;
    const list = groups.get(k);
    if (list) list.push(r);
    else groups.set(k, [r]);
  }
  const out: Cited[] = [];
  for (const [, list] of groups) {
    const sorted = [...list].sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''));
    const many = sorted.length > 1 && yearOf(sorted[0]!) !== '';
    sorted.forEach((r, i) => {
      const printedYear = many ? `${yearOf(r)}${String.fromCharCode(97 + i)}` : yearOf(r) || 'no date';
      out.push({ ...r, printedYear, key: `${surnameOf(r)}|${printedYear}` });
    });
  }
  return out;
}

/**
 * The name as it appears in the text.
 *
 * Hawler Medical University's rules (15.2.1 to 15.2.3, 15.2.8):
 *   - the surname only, NO INITIALS AT ALL
 *   - one or two authors are both written out: Matthews and Jones
 *   - more than two: the first surname and "et al", which their examples
 *     print without a full stop - (Wilson et al, 1997)
 *   - a work with no author is "Anon."
 *
 * The missing full stop after "et al" looks like a slip and is not: it is
 * how the guideline prints it in every example, and a thesis is marked
 * against the guideline rather than against the Oxford comma.
 */
export function authorTag(authors: Author[], fallbackTitle = ''): string {
  const names = authors.map((a) => a.surname).filter(Boolean);
  if (names.length === 0) return fallbackTitle ? fallbackTitle.replace(/[.]$/, '') : 'Anon.';
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]} et al`;
}

/** The form that sits at the end of a sentence: (Carlfors et al., 1998). */
export function parenthetical(ref: Cited): string {
  return `(${authorTag(parseAuthors(ref.authors), ref.title ?? '')}, ${ref.printedYear})`;
}

/** The form that is part of the sentence: Carlfors et al. (1998) showed ... */
export function narrative(ref: Cited): string {
  return `${authorTag(parseAuthors(ref.authors), ref.title ?? '')} (${ref.printedYear})`;
}

/**
 * Several at once. HMU 15.2.6: where more than one reference is cited after
 * a statement they are arranged in CHRONOLOGICAL order, oldest first -
 * (Rea et al, 1976; Johnson, 1978; Dalgaed et al, 2003) - not alphabetically,
 * which is what most Harvard guides ask for and what a reference manager
 * will do if left alone.
 */
export function parentheticalMany(refs: Cited[]): string {
  if (refs.length === 0) return '';
  const sorted = [...refs].sort(
    (a, b) => a.printedYear.localeCompare(b.printedYear) || a.key.localeCompare(b.key),
  );
  const inner = sorted
    .map((r) => `${authorTag(parseAuthors(r.authors), r.title ?? '')}, ${r.printedYear}`)
    .join('; ');
  return `(${inner})`;
}

/* ------------------------------------------- matching a method to its source */

export interface SourceLine {
  /** The line as the procedure wrote it. */
  text: string;
  /** The surname the line appears to name, where one could be read off it. */
  surname?: string;
  year?: string;
  /** The library entry it matched, if any. */
  match?: Cited;
}

/**
 * Read a surname and year off one basedOn line.
 *
 * The lines are written for a person, not for a parser, and they take a few
 * shapes - "Carlfors, J. et al. (1998), Rheological evaluation of ...",
 * "ICH Q1A(R2) (2003), Stability testing ...", "USP-NF monograph, Sumatriptan
 * Nasal Spray". So this reads what it can and admits when it cannot: a line
 * with no year is still shown to the student, just not cited.
 */
export function readSourceLine(line: string): SourceLine {
  const text = line.trim();
  // The first four-digit year in brackets, which is where these lines put it.
  const year = /\((\d{4})\)/.exec(text)?.[1] ?? /\b(19|20)\d{2}\b/.exec(text)?.[0];
  // The surname is the first word, before a comma, full stop or bracket, as
  // long as it looks like a name rather than a sentence.
  const head = text.split(/[,(]/)[0]?.trim() ?? '';
  const first = head.split(/\s+/)[0]?.replace(/[^\p{L}'-]/gu, '') ?? '';
  const surname = first.length > 1 && /^\p{Lu}/u.test(first) ? first : undefined;
  return { text, surname, year };
}

/**
 * Join the lines of a procedure's basedOn block to entries in the library.
 *
 * A match needs both the surname and the year to agree. Surname alone would
 * cite the wrong paper by a prolific author; year alone would be nonsense.
 */
export function resolveSources(basedOn: string, library: Cited[]): SourceLine[] {
  const lines = basedOn
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line) => {
    const read = readSourceLine(line);
    if (!read.surname || !read.year) return read;
    const match = library.find(
      (r) =>
        surnameOf(r).toLowerCase() === read.surname!.toLowerCase() &&
        yearOf(r) === read.year,
    );
    return { ...read, match };
  });
}

/** The citation to put after a method sentence, and what could not be cited. */
export interface MethodCitation {
  /** "(Carlfors et al., 1998; ICH, 2003)" or empty where nothing matched. */
  text: string;
  cited: Cited[];
  /** Lines the method rests on that are not in the library. */
  missing: string[];
}

export function citeMethod(basedOn: string, library: Cited[]): MethodCitation {
  const lines = resolveSources(basedOn, library);
  const cited = lines.map((l) => l.match).filter((m): m is Cited => !!m);
  const seen = new Set<string>();
  const unique = cited.filter((c) => (seen.has(c.key) ? false : (seen.add(c.key), true)));
  return {
    text: unique.length ? parentheticalMany(unique) : '',
    cited: unique,
    missing: lines.filter((l) => !l.match).map((l) => l.text),
  };
}
