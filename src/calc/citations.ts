// Turning the Library entries into a reference list, in the usual styles.
// Nothing is looked up online: only what you typed in is used.

export interface Reference {
  authors?: string;
  year?: number | string;
  title?: string;
  journal?: string;
  volume?: string;
  pages?: string;
  doi?: string;
  url?: string;
  kind?: string;
}

export interface Author {
  surname: string;
  initials: string;
}

export type CitationStyle = 'vancouver' | 'apa' | 'harvard';

export const STYLE_NAMES: Record<CitationStyle, string> = {
  vancouver: 'Vancouver (numbered)',
  apa: 'APA 7th',
  harvard: 'Harvard',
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
