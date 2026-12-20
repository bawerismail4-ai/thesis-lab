// Reading references out of whatever a reference manager gives you.
//
// Nothing is looked up online. You export a file from Zotero, Mendeley,
// EndNote or PubMed — or just copy the bibliography — and this turns it into
// Library entries on your device.
//
// Four shapes are understood:
//   RIS (.ris)        the usual export format, and the best one
//   BibTeX (.bib)     what Better BibTeX and Overleaf produce
//   MEDLINE (.nbib)   PubMed's "Send to -> Citation manager"
//   a formatted list  a bibliography copied or saved as HTML or plain text
//
// The first three carry every author and every field. A formatted list is a
// last resort: it has already been shortened for printing, so "et al." has
// thrown most of the authors away. The parser says so, and re-importing a
// proper export later fills the missing pieces in rather than duplicating.

export interface ParsedReference {
  title?: string;
  authors?: string;
  year?: string;
  journal?: string;
  volume?: string;
  pages?: string;
  doi?: string;
  url?: string;
  kind?: string;
  tags?: string[];
  findings?: string;
  notes?: string;
  /** True when the author list was shortened with "et al." in the source. */
  authorsTruncated?: boolean;
  /** Anything that looked wrong while reading this entry. */
  warnings?: string[];
}

export type ReferenceFormat = 'ris' | 'bibtex' | 'medline' | 'formatted';

const TYPE_NAMES = [
  'Research article',
  'Review',
  'Book / chapter',
  'Thesis',
  'Guideline / pharmacopoeia',
  'Patent',
  'Other',
] as const;
export type ReferenceKind = (typeof TYPE_NAMES)[number];

// ---------------- small helpers ----------------

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '\u2013',
  mdash: '\u2014',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  hellip: '\u2026',
  deg: '\u00b0',
  times: '\u00d7',
  middot: '\u00b7',
  eacute: '\u00e9',
  oslash: '\u00f8',
};

/** Turns &amp;, &#233; and &#x00e9; back into characters. */
export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole);
}

const stripTags = (s: string) => decodeEntities(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();

const tidy = (s: string | undefined) =>
  s
    ? s
        .replace(/\s+/g, ' ')
        .replace(/^[\s,;.]+|[\s,;]+$/g, '')
        .trim() || undefined
    : undefined;

/**
 * A DOI as it should be stored: no scheme, no host, no trailing punctuation
 * that a citation style put there.
 */
export function normaliseDoi(raw?: string): string | undefined {
  if (!raw) return undefined;
  let d = decodeEntities(raw).trim();
  d = d.replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  // citation styles leave a full stop, a bracket or a stray quote on the end
  d = d.replace(/[\s'"’”.,;)\]}]+$/g, '');
  if (!/^10\.\d{4,9}\//.test(d)) return undefined;
  return d;
}

const normaliseTitle = (t?: string) =>
  (t ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Two entries are the same paper if the DOI matches, or the title and year. */
export function dedupeKey(ref: ParsedReference): string {
  if (ref.doi) return `doi:${ref.doi.toLowerCase()}`;
  const t = normaliseTitle(ref.title);
  if (t) return `title:${t}|${ref.year ?? ''}`;
  return `url:${(ref.url ?? '').toLowerCase()}`;
}

/**
 * Fills the gaps in an entry you already have from a newly read one, without
 * throwing away anything you typed. A longer author list wins, because that
 * is what a proper export brings back over a printed bibliography.
 */
export function mergeReference(existing: ParsedReference, incoming: ParsedReference): ParsedReference {
  const out: ParsedReference = { ...existing };
  const keys = ['title', 'year', 'journal', 'volume', 'pages', 'doi', 'url', 'kind', 'findings', 'notes'] as const;
  for (const k of keys) if (!tidy(out[k] as string | undefined) && incoming[k]) (out[k] as string) = incoming[k] as string;
  const better =
    incoming.authors && (!existing.authors || (existing.authorsTruncated && !incoming.authorsTruncated));
  if (better) {
    out.authors = incoming.authors;
    out.authorsTruncated = incoming.authorsTruncated;
  }
  const tags = new Set([...(existing.tags ?? []), ...(incoming.tags ?? [])]);
  if (tags.size) out.tags = [...tags];
  return out;
}

/** What changed when an entry is merged, in words. */
export function describeMerge(existing: ParsedReference, incoming: ParsedReference): string[] {
  const merged = mergeReference(existing, incoming);
  const labels: Record<string, string> = {
    title: 'title',
    year: 'year',
    journal: 'journal',
    volume: 'volume',
    pages: 'pages',
    doi: 'DOI',
    url: 'link',
    kind: 'type',
    findings: 'key findings',
    notes: 'notes',
    authors: 'authors',
  };
  const out: string[] = [];
  for (const [k, label] of Object.entries(labels)) {
    const before = (existing as Record<string, unknown>)[k];
    const after = (merged as Record<string, unknown>)[k];
    if (after && after !== before) out.push(label);
  }
  if ((merged.tags ?? []).length > (existing.tags ?? []).length) out.push('tags');
  return out;
}

// ---------------- what kind of file is this ----------------

export function detectFormat(text: string): ReferenceFormat {
  const head = text.slice(0, 4000);
  if (/^\s*TY\s{2}-\s/m.test(head)) return 'ris';
  if (/^\s*@[a-z]+\s*\{/im.test(head)) return 'bibtex';
  if (/^(PMID|TI|FAU|JT|AB)\s*-\s/m.test(head)) return 'medline';
  return 'formatted';
}

// ---------------- RIS ----------------

const RIS_KIND: Record<string, ReferenceKind> = {
  JOUR: 'Research article',
  EJOUR: 'Research article',
  BOOK: 'Book / chapter',
  CHAP: 'Book / chapter',
  THES: 'Thesis',
  PAT: 'Patent',
  RPRT: 'Guideline / pharmacopoeia',
  STAND: 'Guideline / pharmacopoeia',
  CONF: 'Other',
  CPAPER: 'Other',
  ELEC: 'Other',
  GEN: 'Other',
};

/** "Smith, John A." -> "Smith JA", which is how the app stores authors. */
export function shortenAuthor(name: string): string {
  const clean = decodeEntities(name).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.includes(',')) {
    const [surname, given = ''] = clean.split(',');
    const initials = given
      .replace(/[.]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase())
      .join('');
    return initials ? `${surname.trim()} ${initials}` : surname.trim();
  }
  // "John A. Smith" -> "Smith JA"
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length < 2) return clean;
  const surname = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((w) => w[0].toUpperCase())
    .join('');
  return `${surname} ${initials}`;
}

export function parseRis(text: string): ParsedReference[] {
  const out: ParsedReference[] = [];
  let current: Record<string, string[]> | null = null;
  let lastTag = '';
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^\uFEFF/, '');
    const m = /^([A-Z][A-Z0-9])\s{2}-\s?(.*)$/.exec(line);
    if (m) {
      const [, tag, value] = m;
      if (tag === 'TY') {
        if (current) out.push(fromRis(current));
        current = { TY: [value.trim()] };
        lastTag = 'TY';
        continue;
      }
      if (tag === 'ER') {
        if (current) out.push(fromRis(current));
        current = null;
        lastTag = '';
        continue;
      }
      if (current) {
        (current[tag] ??= []).push(value.trim());
        lastTag = tag;
      }
      continue;
    }
    // a wrapped line belongs to whatever came before it
    if (current && lastTag && line.trim()) {
      const list = current[lastTag];
      if (list?.length) list[list.length - 1] += ' ' + line.trim();
    }
  }
  if (current) out.push(fromRis(current));
  return out.filter((r) => r.title || r.doi);
}

const first = (f: Record<string, string[]>, ...tags: string[]) => {
  for (const t of tags) if (f[t]?.length) return f[t][0];
  return undefined;
};

function fromRis(f: Record<string, string[]>): ParsedReference {
  const authors = [...(f.AU ?? []), ...(f.A1 ?? []), ...(f.A2 ?? [])].map(shortenAuthor).filter(Boolean);
  const year = (first(f, 'PY', 'Y1', 'DA') ?? '').match(/\d{4}/)?.[0];
  const start = first(f, 'SP');
  const end = first(f, 'EP');
  const issue = first(f, 'IS');
  const volume = first(f, 'VL');
  const ref: ParsedReference = {
    title: tidy(decodeEntities(first(f, 'TI', 'T1', 'BT') ?? '')),
    authors: authors.join(', ') || undefined,
    year,
    journal: tidy(decodeEntities(first(f, 'JO', 'JF', 'J2', 'T2', 'PB') ?? '')),
    volume: volume ? (issue ? `${volume}(${issue})` : volume) : issue ? `(${issue})` : undefined,
    pages: start ? (end && end !== start ? `${start}-${end}` : start) : undefined,
    doi: normaliseDoi(first(f, 'DO', 'DI')),
    url: tidy(first(f, 'UR', 'L2')),
    kind: RIS_KIND[(first(f, 'TY') ?? '').toUpperCase()] ?? 'Other',
    tags: (f.KW ?? []).flatMap((k) => k.split(/[;,]/)).map((k) => tidy(decodeEntities(k)) ?? '').filter(Boolean),
    findings: tidy(decodeEntities((f.AB ?? []).join(' '))),
    notes: tidy(decodeEntities((f.N1 ?? []).join('\n'))),
  };
  if (!ref.doi && ref.url) {
    const fromUrl = normaliseDoi(ref.url);
    if (fromUrl) ref.doi = fromUrl;
  }
  return ref;
}

// ---------------- BibTeX ----------------

const BIBTEX_KIND: Record<string, ReferenceKind> = {
  article: 'Research article',
  book: 'Book / chapter',
  inbook: 'Book / chapter',
  incollection: 'Book / chapter',
  phdthesis: 'Thesis',
  mastersthesis: 'Thesis',
  techreport: 'Guideline / pharmacopoeia',
  patent: 'Patent',
  misc: 'Other',
  online: 'Other',
  inproceedings: 'Other',
};

/** Pulls the balanced { ... } entries out, then their field = value pairs. */
export function parseBibtex(text: string): ParsedReference[] {
  const out: ParsedReference[] = [];
  const re = /@([a-zA-Z]+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const type = m[1].toLowerCase();
    if (type === 'comment' || type === 'preamble' || type === 'string') continue;
    let depth = 1;
    let i = re.lastIndex;
    while (i < text.length && depth > 0) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
      i++;
    }
    const body = text.slice(re.lastIndex, i - 1);
    re.lastIndex = i;
    const fields = bibtexFields(body);
    const authors = (fields.author ?? '')
      .split(/\s+and\s+/i)
      .map(shortenAuthor)
      .filter(Boolean);
    const volume = fields.volume;
    const issue = fields.number;
    const ref: ParsedReference = {
      title: tidy(fields.title),
      authors: authors.join(', ') || undefined,
      year: (fields.year ?? fields.date ?? '').match(/\d{4}/)?.[0],
      journal: tidy(fields.journal ?? fields.journaltitle ?? fields.booktitle ?? fields.publisher),
      volume: volume ? (issue ? `${volume}(${issue})` : volume) : issue ? `(${issue})` : undefined,
      pages: tidy(fields.pages?.replace(/--/g, '-')),
      doi: normaliseDoi(fields.doi ?? fields.url),
      url: tidy(fields.url),
      kind: BIBTEX_KIND[type] ?? 'Other',
      tags: (fields.keywords ?? '')
        .split(/[;,]/)
        .map((k) => tidy(k) ?? '')
        .filter(Boolean),
      findings: tidy(fields.abstract),
      notes: tidy(fields.note ?? fields.annotation),
    };
    if (ref.title || ref.doi) out.push(ref);
  }
  return out;
}

function bibtexFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const re = /([a-zA-Z][a-zA-Z0-9_-]*)\s*=\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const name = m[1].toLowerCase();
    let i = re.lastIndex;
    while (i < body.length && /\s/.test(body[i])) i++;
    let value = '';
    if (body[i] === '{') {
      let depth = 1;
      i++;
      const from = i;
      while (i < body.length && depth > 0) {
        if (body[i] === '{') depth++;
        else if (body[i] === '}') depth--;
        i++;
      }
      value = body.slice(from, i - 1);
    } else if (body[i] === '"') {
      i++;
      const from = i;
      while (i < body.length && body[i] !== '"') i++;
      value = body.slice(from, i);
      i++;
    } else {
      const from = i;
      while (i < body.length && !/[,\n}]/.test(body[i])) i++;
      value = body.slice(from, i);
    }
    re.lastIndex = i;
    fields[name] = cleanBibtexValue(value);
  }
  return fields;
}

const BIBTEX_ACCENTS: Record<string, string> = {
  "\\'a": 'á', "\\'e": 'é', "\\'i": 'í', "\\'o": 'ó', "\\'u": 'ú', "\\'c": 'ć', "\\'s": 'ś',
  '\\"a': 'ä', '\\"e': 'ë', '\\"i': 'ï', '\\"o': 'ö', '\\"u': 'ü',
  '\\`a': 'à', '\\`e': 'è', '\\^a': 'â', '\\^e': 'ê', '\\^o': 'ô',
  '\\~n': 'ñ', '\\~a': 'ã', '\\vc': 'č', '\\vs': 'š', '\\vz': 'ž', '\\oo': 'ø', '\\ss': 'ß',
};

function cleanBibtexValue(v: string): string {
  let s = v;
  for (const [tex, ch] of Object.entries(BIBTEX_ACCENTS)) s = s.split(`{${tex}}`).join(ch).split(tex).join(ch);
  return s
    .replace(/[{}]/g, '')
    .replace(/\\[a-zA-Z]+\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------- MEDLINE (.nbib) ----------------

const MEDLINE_KIND = (types: string[]): ReferenceKind => {
  const joined = types.join(' ').toLowerCase();
  if (/review|meta-analysis/.test(joined)) return 'Review';
  if (/guideline|practice guideline/.test(joined)) return 'Guideline / pharmacopoeia';
  return 'Research article';
};

export function parseMedline(text: string): ParsedReference[] {
  const blocks = text.split(/\r?\n\s*\r?\n/).filter((b) => /^\s*(PMID|TI|FAU)\s*-/m.test(b));
  return blocks.map((block) => {
    const fields: Record<string, string[]> = {};
    let lastTag = '';
    for (const line of block.split(/\r?\n/)) {
      const m = /^([A-Z]{2,4})\s*-\s(.*)$/.exec(line);
      if (m) {
        (fields[m[1]] ??= []).push(m[2].trim());
        lastTag = m[1];
      } else if (lastTag && line.trim()) {
        const list = fields[lastTag];
        if (list?.length) list[list.length - 1] += ' ' + line.trim();
      }
    }
    const authors = (fields.FAU ?? fields.AU ?? []).map(shortenAuthor).filter(Boolean);
    const doi = (fields.LID ?? []).concat(fields.AID ?? []).find((v) => /\[doi\]/i.test(v));
    const volume = first(fields, 'VI');
    const issue = first(fields, 'IP');
    return {
      title: tidy(first(fields, 'TI')),
      authors: authors.join(', ') || undefined,
      year: (first(fields, 'DP', 'DEP') ?? '').match(/\d{4}/)?.[0],
      journal: tidy(first(fields, 'JT', 'TA')),
      volume: volume ? (issue ? `${volume}(${issue})` : volume) : undefined,
      pages: tidy(first(fields, 'PG')),
      doi: normaliseDoi(doi?.replace(/\s*\[doi\]/i, '')),
      url: undefined,
      kind: MEDLINE_KIND(fields.PT ?? []),
      tags: (fields.MH ?? []).concat(fields.OT ?? []).map((k) => tidy(k.replace(/^\*/, '')) ?? '').filter(Boolean),
      findings: tidy(first(fields, 'AB')),
    } as ParsedReference;
  });
}

// ---------------- a formatted bibliography ----------------

const GUIDELINE_WORDS = /\b(ICH|EMA|FDA|USP|European Pharmacopoeia|Ph\. ?Eur|guideline|monograph|pharmacopoeia)\b/i;

/**
 * A bibliography that has already been laid out for printing — saved as HTML
 * from Zotero's "Export -> Bibliography", or simply copied and pasted.
 *
 * This is the lossy route. "et al." has already thrown authors away and no
 * style prints an abstract, so each entry is marked as shortened. It is here
 * because it is often the only thing to hand.
 */
export function parseFormatted(text: string): ParsedReference[] {
  const looksLikeHtml = /<\s*(div|p|li|html|body)\b/i.test(text);
  const chunks = looksLikeHtml ? htmlEntries(text) : plainEntries(text);
  return chunks.map(readEntry).filter((r): r is ParsedReference => r !== null);
}

/** One entry per csl-entry div, or failing that per paragraph or list item. */
function htmlEntries(html: string): string[] {
  const byClass = [...html.matchAll(/<div[^>]*class="[^"]*csl-entry[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)].map((m) => m[1]);
  if (byClass.length) return byClass;
  const byBlock = [...html.matchAll(/<(p|li|div)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]);
  return byBlock.filter((b) => stripTags(b).length > 40);
}

/** In plain text, a blank line or a new line starting an author separates entries. */
function plainEntries(text: string): string[] {
  const body = text.replace(/\r\n/g, '\n');
  if (/\n\s*\n/.test(body)) return body.split(/\n\s*\n/).filter((b) => b.trim().length > 40);
  const lines = body.split('\n');
  const out: string[] = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    // a numbered list ("1. Smith J...") or a line that opens a new reference
    const starts = /^\[?\d+[.)\]]\s/.test(t) || /^[\p{Lu}][\p{L}'’-]+,?\s+[\p{Lu}]/u.test(t);
    if (starts || !out.length) out.push(t);
    else out[out.length - 1] += ' ' + t;
  }
  return out.filter((b) => b.length > 40);
}

const QUOTE_OPEN = '[\u201c\u2018"]';
const QUOTE_CLOSE = '[\u201d\u2019"]';

/**
 * Characters that have no business in a name or a title: a sign the export
 * went through an encoding it did not survive (a Norwegian o-slash coming out
 * as a maths symbol, for instance). Reported rather than silently changed,
 * because guessing what was meant is how a bibliography gets quietly wrong.
 */
export function oddCharacters(text: string): string | undefined {
  const bad = text.match(/[\u2190-\u22ff\u2500-\u27bf\ufffd]/g);
  return bad ? [...new Set(bad)].join(' ') : undefined;
}

function readEntry(chunk: string): ParsedReference | null {
  const warnings: string[] = [];
  // keep the italic runs: they tell the journal from the rest
  const italics = [...chunk.matchAll(/<i\b[^>]*>([\s\S]*?)<\/i>/gi)].map((m) => stripTags(m[1]));
  const flat = stripTags(chunk).replace(/^\[?\d+[.)\]]\s*/, '');
  if (flat.length < 20) return null;

  // the year, in brackets: (2024), (2025a), (no date)
  const yearMatch = /\((\d{4})([a-z])?\)/.exec(flat) ?? /\((n\.?d\.?|no date)\)/i.exec(flat);
  const year = yearMatch && /\d/.test(yearMatch[1] ?? '') ? yearMatch[1] : undefined;
  if (!year) warnings.push('no year in the entry');

  const beforeYear = yearMatch ? flat.slice(0, yearMatch.index) : '';
  const afterYear = yearMatch ? flat.slice(yearMatch.index + yearMatch[0].length) : flat;

  const authorsTruncated = /\bet al\b/i.test(beforeYear);
  let authors = tidy(
    beforeYear
      .replace(/\bet\s+al\.?/gi, '')
      .replace(/\s+and\s+/gi, ', ')
      .replace(/\s*,(\s*,)+/g, ',')
      .replace(/\s+,/g, ','),
  );

  // the title: between quotes if the style uses them, otherwise the first
  // italic run (a book, a report, a guideline). A style that leads with the
  // title puts it before the year, so look on both sides.
  let title: string | undefined;
  let journal: string | undefined;
  const quotePattern = new RegExp(`${QUOTE_OPEN}([\\s\\S]*?)${QUOTE_CLOSE}`);
  const quoted = quotePattern.exec(afterYear);
  const quotedBefore = quoted ? null : quotePattern.exec(beforeYear);
  if (quoted) {
    title = tidy(quoted[1]);
    const rest = afterYear.slice(quoted.index + quoted[0].length);
    journal = italics.find((t) => rest.includes(t) && normaliseTitle(t) !== normaliseTitle(title));
    if (!journal) journal = tidy(rest.split(/,\s*\d|\.\s|\bAvailable at\b/)[0]);
  } else if (quotedBefore) {
    title = tidy(quotedBefore[1]);
    authors = undefined; // the quoted title was all that stood before the year
  } else if (italics.length) {
    title = tidy(italics[0]);
    journal = italics[1] ? tidy(italics[1]) : undefined;
  } else {
    title = tidy(afterYear.split(/\bAvailable at\b|\bdoi:/i)[0]);
  }
  if (!title) return null;
  // a title-first style leaves the title sitting in the author slot
  if (authors && normaliseTitle(beforeYear) === normaliseTitle(title)) authors = undefined;
  // a publisher sitting on its own after the title, e.g. ". FDA."
  if (!journal) {
    const after = afterYear.split(/\bAvailable at\b/i)[0];
    const tail = after.split(/\.\s+/).map((x) => x.trim()).filter(Boolean).pop();
    const sameAsTitle = tail ? normaliseTitle(tail).includes(normaliseTitle(title)) : false;
    if (tail && !sameAsTitle && tail.length < 60 && !/^\(/.test(tail)) journal = tidy(tail);
  }

  // volume(issue) and pages
  const volumeMatch = /(?:^|[\s,])(\d{1,4})\s*\((\d+[^)]{0,12})\)/.exec(afterYear);
  const bareVolume = !volumeMatch
    ? /,\s*(\d{1,4})\s*(?:,\s*(?:pp?\.|e\d)|\.\s|\.$)/.exec(afterYear)
    : null;
  const volume = volumeMatch ? `${volumeMatch[1]}(${volumeMatch[2]})` : bareVolume ? bareVolume[1] : undefined;
  const pagesMatch = /\bpp?\.\s*([A-Za-z]{0,6}\d+(?:[\u2013\u2014-][A-Za-z]{0,6}\d+)?)/.exec(afterYear);
  const pages = pagesMatch ? tidy(pagesMatch[1].replace(/[\u2013\u2014]/g, '-')) : undefined;

  // where to find it
  const urlMatch = /\bAvailable at:\s*(\S+?)(?:\s|$)/i.exec(afterYear) ?? /(https?:\/\/\S+)/.exec(afterYear);
  const rawUrl = urlMatch ? urlMatch[1].replace(/[.,;)\]]+$/, '') : undefined;
  const doi = normaliseDoi(rawUrl) ?? normaliseDoi(/10\.\d{4,9}\/\S+/.exec(afterYear)?.[0]);
  const url = doi ? undefined : tidy(rawUrl);

  const looksLikeGuideline = GUIDELINE_WORDS.test(title) || (!!journal && GUIDELINE_WORDS.test(journal));
  const kind: ReferenceKind = looksLikeGuideline && !volume ? 'Guideline / pharmacopoeia' : journal ? 'Research article' : 'Other';

  if (!authors) warnings.push('no author in the entry');
  if (!journal) warnings.push('no journal or publisher in the entry');
  if (!doi && !url) warnings.push('no DOI or link in the entry');
  const odd = oddCharacters(`${authors ?? ''} ${title}`);
  if (odd) warnings.push(`contains "${odd}", which usually means the export mangled a letter — check it against the paper`);

  return {
    title,
    authors,
    year,
    journal,
    volume,
    pages,
    doi,
    url,
    kind,
    authorsTruncated,
    warnings: warnings.length ? warnings : undefined,
  };
}

// ---------------- the way in ----------------

export interface ImportResult {
  format: ReferenceFormat;
  references: ParsedReference[];
  /** Entries that came in twice in the same file. */
  duplicatesInFile: { key: string; titles: string[] }[];
  note: string;
}

/** Reads whatever was given, and says what it made of it. */
export function readReferences(text: string, format?: ReferenceFormat): ImportResult {
  const chosen = format ?? detectFormat(text);
  const references =
    chosen === 'ris'
      ? parseRis(text)
      : chosen === 'bibtex'
        ? parseBibtex(text)
        : chosen === 'medline'
          ? parseMedline(text)
          : parseFormatted(text);

  const seen = new Map<string, string[]>();
  for (const r of references) {
    const key = dedupeKey(r);
    (seen.get(key) ?? seen.set(key, []).get(key)!).push(r.title ?? '(no title)');
  }
  const duplicatesInFile = [...seen.entries()]
    .filter(([, titles]) => titles.length > 1)
    .map(([key, titles]) => ({ key, titles }));

  const shortened = references.filter((r) => r.authorsTruncated).length;
  const names: Record<ReferenceFormat, string> = {
    ris: 'an RIS export',
    bibtex: 'a BibTeX file',
    medline: 'a PubMed export',
    formatted: 'a finished bibliography',
  };
  let note = `Read ${references.length} reference${references.length === 1 ? '' : 's'} from ${names[chosen]}.`;
  if (chosen === 'formatted') {
    note +=
      ' A printed bibliography has already been shortened, so some details are missing' +
      (shortened ? `, and ${shortened} of them show "et al." instead of the full author list` : '') +
      '. Export the same collection as RIS when you can and import it again: entries are matched by DOI, so the missing pieces are filled in rather than added twice.';
  }
  if (duplicatesInFile.length)
    note += ` ${duplicatesInFile.length} entr${duplicatesInFile.length === 1 ? 'y appears' : 'ies appear'} more than once in the file itself — worth checking in your reference manager.`;
  return { format: chosen, references, duplicatesInFile, note };
}
