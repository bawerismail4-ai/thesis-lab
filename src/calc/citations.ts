// Turning the Library entries into a reference list, in the usual styles.
// Nothing is looked up online: only what you typed in is used.

export interface Reference {
  authors?: string;
  year?: number | string;
  title?: string;
  journal?: string;
  volume?: string;
  /** Some libraries keep the issue apart from the volume; most fold it in. */
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  kind?: string;
}

export interface Author {
  surname: string;
  initials: string;
}

export type CitationStyle = 'vancouver' | 'apa' | 'harvard' | 'hmu';

export const STYLE_NAMES: Record<CitationStyle, string> = {
  vancouver: 'Vancouver (numbered)',
  apa: 'APA 7th',
  harvard: 'Harvard',
  hmu: 'Hawler Medical University (modified Harvard)',
};

const initialsOf = (given: string) =>
  given
    .replace(/[.]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('');

/** Looks like "A.", "A.B." or "AB" – initials rather than a name of its own. */
const looksLikeInitials = (t: string) => /^(?:[A-Z]\.?[\s-]*){1,4}$/.test(t.trim());

/**
 * Splits an author string into people.
 *
 * Accepts "Smith J, Patel R", "Smith, John; Patel, Rita" and the style
 * reference managers export, "Smith, J., Patel, R.A." – in the last one the
 * comma before the initials belongs to the name, not between two people, so
 * an initials-only piece is put back onto the surname in front of it.
 */
export function parseAuthors(input?: string): Author[] {
  if (!input?.trim()) return [];
  const prepared = input.replace(/\s+(?:and|&)\s+/gi, input.includes(';') ? '; ' : ', ');
  let parts = prepared.includes(';') ? prepared.split(';') : prepared.split(',');
  if (!prepared.includes(';')) {
    // One author written "Surname, Given Names" - the comma belongs to the
    // name. Splitting it would invent a second author called William and
    // put them in the reference list, which is the sort of error nobody
    // notices until a viva. It is only this shape when there are exactly
    // two pieces, the first is a single word, and the second is made of
    // whole given names rather than initials: "Smith J, Patel R" has two
    // words in its first piece and stays two people.
    const two = parts.length === 2;
    const firstIsOneWord = two && parts[0]!.trim().split(/\s+/).length === 1;
    const secondIsNames =
      two &&
      !looksLikeInitials(parts[1]!) &&
      parts[1]!
        .trim()
        .split(/\s+/)
        .every((w) => /^\p{Lu}\p{Ll}{2,}$/u.test(w));
    if (firstIsOneWord && secondIsNames) {
      parts = [`${parts[0]!.trim()}, ${parts[1]!.trim()}`];
    }
    const merged: string[] = [];
    for (const piece of parts) {
      if (merged.length && looksLikeInitials(piece) && !looksLikeInitials(merged[merged.length - 1])) {
        merged[merged.length - 1] = `${merged[merged.length - 1].trim()}, ${piece.trim()}`;
      } else {
        merged.push(piece);
      }
    }
    parts = merged;
  }
  const out: Author[] = [];
  for (const raw of parts) {
    const t = raw.trim().replace(/\s+/g, ' ');
    if (!t) continue;
    if (t.includes(',')) {
      const [surname, given = ''] = t.split(',');
      out.push({ surname: surname.trim(), initials: initialsOf(given) });
      continue;
    }
    const words = t.split(' ');
    const last = words[words.length - 1];
    if (words.length > 1 && /^[A-Z][A-Z.]{0,3}$/.test(last)) {
      out.push({ surname: words.slice(0, -1).join(' '), initials: last.replace(/\./g, '') });
    } else if (words.length > 1) {
      // "John Smith" style
      out.push({ surname: last, initials: initialsOf(words.slice(0, -1).join(' ')) });
    } else {
      out.push({ surname: t, initials: '' });
    }
  }
  return out;
}

function authorsVancouver(authors: Author[]): string {
  if (!authors.length) return '';
  const names = authors.map((a) => `${a.surname}${a.initials ? ' ' + a.initials : ''}`);
  if (names.length > 6) return names.slice(0, 6).join(', ') + ', et al';
  return names.join(', ');
}

function dotted(initials: string): string {
  return initials
    .split('')
    .map((c) => `${c}.`)
    .join(' ');
}

function authorsApa(authors: Author[]): string {
  if (!authors.length) return '';
  const names = authors.map((a) => `${a.surname}${a.initials ? ', ' + dotted(a.initials) : ''}`);
  if (names.length === 1) return names[0];
  if (names.length > 20) return names.slice(0, 19).join(', ') + ', … ' + names[names.length - 1];
  return names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
}

function authorsHarvard(authors: Author[]): string {
  if (!authors.length) return '';
  const names = authors.map((a) => `${a.surname}${a.initials ? ', ' + dotted(a.initials) : ''}`);
  if (names.length === 1) return names[0];
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

const clean = (s?: string | number | null) => (s == null ? '' : String(s).trim());
const endDot = (s: string) => (s && !/[.?!]$/.test(s) ? s + '.' : s);

export function formatReference(ref: Reference, style: CitationStyle): string {
  const authors = parseAuthors(ref.authors);
  const title = clean(ref.title);
  const journal = clean(ref.journal);
  const year = clean(ref.year);
  const volume = clean(ref.volume);
  const pages = clean(ref.pages);
  const doi = clean(ref.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  const url = clean(ref.url);

  if (style === 'vancouver') {
    const bits: string[] = [];
    const a = authorsVancouver(authors);
    if (a) bits.push(endDot(a));
    if (title) bits.push(endDot(title));
    let where = journal;
    if (year) where += (where ? '. ' : '') + year;
    if (volume) where += `;${volume}`;
    if (pages) where += `:${pages}`;
    if (where) bits.push(endDot(where));
    if (doi) bits.push(`doi:${doi}`);
    else if (url) bits.push(`Available from: ${url}`);
    return bits.join(' ').trim();
  }

  if (style === 'apa') {
    const bits: string[] = [];
    const a = authorsApa(authors);
    if (a) bits.push(endDot(a));
    bits.push(`(${year || 'n.d.'}).`);
    if (title) bits.push(endDot(title));
    let where = journal;
    if (volume) where += `, ${volume}`;
    if (pages) where += `, ${pages}`;
    if (where) bits.push(endDot(where));
    if (doi) bits.push(`https://doi.org/${doi}`);
    else if (url) bits.push(url);
    return bits.join(' ').trim();
  }

  if (style === 'hmu') {
    // Hawler Medical University, modified Harvard (15.3, 15.4).
    //
    //   Halpern SD, Ubel PA, Caplan AL (2002). Solid organ transplantation
    //   in HIV-infected patients. New Engl J Med; 347 (4): 284-7.
    //
    // A semicolon follows the journal title and a colon follows the volume
    // (issue) - which is what makes this Vancouver's punctuation wearing
    // Harvard's author-date arrangement, and why the app's ordinary Harvard
    // output would not pass.
    const bits: string[] = [];
    const a = authorsHmu(authors);
    // Clause 15.2.7: a work with no named author is Anon. Leaving the slot
    // empty produced a list entry beginning "(2006).", which sorts and reads
    // as though the author had been forgotten rather than never existed -
    // and guidelines, pharmacopoeias and standards, which a formulation
    // thesis leans on heavily, are exactly the works with no named author.
    bits.push(a || 'Anon.');
    bits.push(`(${year || 'no date'}).`);
    if (title) bits.push(endDot(sentenceCaseTitle(title)));
    if (journal) {
      let where = journal;
      if (volume) {
        // A volume written as "347(4)" already carries its issue; one with
        // the issue in a field of its own gets it added.
        const issue = clean(ref.issue);
        const hasIssue = /[(]/.test(volume);
        where += `; ${volume}${issue && !hasIssue ? ` (${issue})` : ''}`;
        if (pages) where += `: ${pages}`;
      } else if (pages) {
        where += `; ${pages}`;
      }
      bits.push(endDot(where));
    } else if (pages) {
      bits.push(endDot(`P. ${pages}`));
    }
    if (doi) bits.push(`DOI: ${doi}`);
    else if (url) bits.push(`Available from: ${url}`);
    return bits.join(' ').replace(/\s+([,.;:])/g, '$1').trim();
  }

  // Harvard
  const bits: string[] = [];
  const a = authorsHarvard(authors);
  if (a) bits.push(a);
  bits.push(`(${year || 'no date'})`);
  if (title) bits.push(`'${title.replace(/[.]$/, '')}',`);
  if (journal) bits.push(`${journal}${volume || pages ? ',' : '.'}`);
  if (volume) bits.push(`${volume}${pages ? ',' : '.'}`);
  if (pages) bits.push(`pp. ${pages}.`);
  if (doi) bits.push(`doi: ${doi}.`);
  else if (url) bits.push(`Available at: ${url}.`);
  return bits.join(' ').replace(/\s+([,.])/g, '$1').trim();
}

/**
 * Up to six authors are listed; beyond six, the first six and then "et al"
 * (HMU 15.1.13). Surname then INITIALS, no full stops, at most two initials,
 * separated by a comma and a space.
 */
function authorsHmu(authors: Author[]): string {
  if (!authors.length) return '';
  const name = (a: Author) => `${a.surname}${a.initials ? ' ' + a.initials.replace(/[.\s]/g, '').slice(0, 2).toUpperCase() : ''}`;
  if (authors.length > 6) return `${authors.slice(0, 6).map(name).join(', ')}, et al`;
  return authors.map(name).join(', ');
}

/**
 * Only the first word of a title takes a capital, and words that would
 * normally carry one (HMU 15.1.13). Nothing already capitalised in the
 * middle of the title is touched, because those are the proper nouns and
 * the abbreviations - lower-casing "HPLC" or "Iraq" would be worse than
 * leaving a title as its author wrote it.
 */
function sentenceCaseTitle(title: string): string {
  const t = title.trim();
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Sorted the way the style expects: Vancouver keeps your order, the others sort by author. */
export function sortReferences<T extends Reference>(refs: T[], style: CitationStyle): T[] {
  if (style === 'vancouver') return [...refs];
  return [...refs].sort((a, b) => {
    const sa = parseAuthors(a.authors)[0]?.surname ?? clean(a.title);
    const sb = parseAuthors(b.authors)[0]?.surname ?? clean(b.title);
    return sa.localeCompare(sb) || clean(a.year).localeCompare(clean(b.year));
  });
}

export function buildReferenceList(refs: Reference[], style: CitationStyle): string {
  const sorted = sortReferences(refs, style);
  return sorted
    .map((r, i) => (style === 'vancouver' ? `${i + 1}. ${formatReference(r, style)}` : formatReference(r, style)))
    .join('\n\n');
}

const RIS_TYPES: Record<string, string> = {
  'Research article': 'JOUR',
  Review: 'JOUR',
  'Book / chapter': 'CHAP',
  Thesis: 'THES',
  'Guideline / pharmacopoeia': 'STD',
  Patent: 'PAT',
  Other: 'GEN',
};

/** RIS format: the file reference managers (EndNote, Mendeley, Zotero) import. */
export function toRis(refs: Reference[]): string {
  return refs
    .map((r) => {
      const lines: string[] = [`TY  - ${RIS_TYPES[clean(r.kind)] ?? 'JOUR'}`];
      for (const a of parseAuthors(r.authors)) lines.push(`AU  - ${a.surname}${a.initials ? ', ' + dotted(a.initials) : ''}`);
      if (clean(r.title)) lines.push(`TI  - ${clean(r.title)}`);
      if (clean(r.journal)) lines.push(`JO  - ${clean(r.journal)}`);
      if (clean(r.year)) lines.push(`PY  - ${clean(r.year)}`);
      if (clean(r.volume)) lines.push(`VL  - ${clean(r.volume)}`);
      if (clean(r.pages)) lines.push(`SP  - ${clean(r.pages)}`);
      if (clean(r.doi)) lines.push(`DO  - ${clean(r.doi)}`);
      if (clean(r.url)) lines.push(`UR  - ${clean(r.url)}`);
      lines.push('ER  - ');
      return lines.join('\n');
    })
    .join('\n\n');
}
