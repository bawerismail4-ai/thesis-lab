// Turning what is written in the app into the shape a thesis chapter has:
// headings, paragraphs, lists, numbered figures and tables, citations in the
// text and a reference list at the end.
//
// Nothing here writes a file. It builds a plain description of the document,
// which the Word writer then turns into XML and the screen can show as a
// preview. Keeping the two apart means the numbering and the citations can be
// tested without unzipping anything.
//
// What the student types in a chapter draft:
//
//   # A heading            (## and ### go deeper)
//   - a bullet             (* works too)
//   1. a numbered point
//   **bold**, *italic*
//   [[cite: gellan nasal]] a citation, matched against the Library
//   [[fig: 1]]             a reference to the first figure of this chapter
//   [[tab: dissolution]]   a reference to a table, by words of its caption
//
// Everything else is an ordinary paragraph. A blank line starts a new one.

import { formatReference, parseAuthors, sortReferences, type CitationStyle, type Reference } from './citations';
import { authorTag } from '../thesis/harvard';
import { listItems, stripLabel, type ChapterLines } from './lists';

export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export interface FigureBlock {
  kind: 'figure';
  label: string;
  caption: string;
  /** The picture chosen for it, if any. */
  fileId?: string;
  mime?: string;
}

export interface TableBlock {
  kind: 'table';
  label: string;
  caption: string;
  headers: string[];
  rows: string[][];
}

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; runs: Run[] }
  | { kind: 'para'; runs: Run[] }
  | { kind: 'bullet'; runs: Run[] }
  | { kind: 'numbered'; runs: Run[] }
  | FigureBlock
  | TableBlock
  | { kind: 'pagebreak' };

/** One reference as it is held in the Library, with the id of its record. */
export interface LibraryEntry extends Reference {
  id: string;
}

/** What the student chose for one figure or table on the builder screen. */
export interface Attachment {
  /** The picture, when it is a figure. */
  fileId?: string;
  mime?: string;
  /** Real data from a record, when it is a table. */
  headers?: string[];
  rows?: string[][];
}

export interface ChapterInput extends ChapterLines {
  id: string;
  draft?: string;
  /** Picture or data chosen for "Figure 3.2", keyed by that label. */
  attachments?: Record<string, Attachment>;
}

export type ProblemKind = 'no-match' | 'several-matches' | 'no-such-figure' | 'no-such-table' | 'no-picture';

export interface Problem {
  kind: ProblemKind;
  /** Which chapter it is in. */
  chapter: string;
  /** What was written. */
  text: string;
  /** For 'several-matches', what it could have meant. */
  candidates?: string[];
}

export const PROBLEM_WORDS: Record<ProblemKind, string> = {
  'no-match': 'No reference in the Library matches this',
  'several-matches': 'More than one reference matches this — add a word that tells them apart',
  'no-such-figure': 'There is no figure with that number or caption in this chapter',
  'no-such-table': 'There is no table with that number or caption in this chapter',
  'no-picture': 'No picture has been chosen for this figure',
};

export interface Chapter {
  id: string;
  number?: number;
  title: string;
  blocks: Block[];
}

export interface BuiltThesis {
  chapters: Chapter[];
  /** The reference list, already formatted and in the right order. */
  references: { label: string; text: string; id: string }[];
  figures: { label: string; caption: string; chapter: string }[];
  tables: { label: string; caption: string; chapter: string }[];
  problems: Problem[];
  style: CitationStyle;
}

// ------------------------------------------------------------ small pieces

const WORD = /[\p{L}\p{N}]+/gu;

export function words(text: string): string[] {
  return (text.toLowerCase().match(WORD) ?? []).filter((w) => w.length > 1);
}

/** Everything about a reference that a search of it should look at. */
export function haystack(r: Reference): string {
  return [r.authors, r.year, r.title, r.journal].filter(Boolean).join(' ').toLowerCase();
}

/**
 * Which Library entries a `[[cite: ...]]` could mean. Every word written has
 * to appear somewhere in the entry, so a short marker can match several and a
 * careless one none — both of which are reported rather than guessed at.
 */
export function matchReferences(marker: string, library: LibraryEntry[]): LibraryEntry[] {
  const want = words(marker);
  if (!want.length) return [];
  const hay = library.map((r) => ({ r, h: haystack(r) }));
  const all = hay.filter(({ h }) => want.every((w) => h.includes(w))).map(({ r }) => r);
  if (all.length <= 1) return all;
  // Several matched: an exact title is better than words scattered about.
  const exact = all.filter((r) => (r.title ?? '').toLowerCase().trim() === marker.toLowerCase().trim());
  return exact.length === 1 ? exact : all;
}

/** A short name for a reference, for telling the student which ones clashed. */
export function describe(r: Reference): string {
  const a = parseAuthors(r.authors);
  const who = a.length ? a[0].surname : (r.authors ?? 'Unknown');
  return `${who}${r.year ? ` ${r.year}` : ''}${r.title ? ` — ${r.title.slice(0, 60)}` : ''}`;
}

/** How a citation reads in the text, in each style. */
export function inTextCitation(r: Reference, style: CitationStyle, number: number): string {
  if (style === 'vancouver') return `[${number}]`;
  if (style === 'hmu') {
    // The university's own rules differ from ordinary Harvard in two places
    // a reader notices: no full stop after "et al", and no comma before the
    // year is wrong too - it IS a comma (clause 15.2.2). Built from the same
    // function the writing desk uses, so the two can never drift apart.
    return `(${authorTag(parseAuthors(r.authors), r.title ?? '')}, ${r.year || 'no date'})`;
  }
  const a = parseAuthors(r.authors);
  const year = r.year ?? 'n.d.';
  const sep = style === 'apa' ? ', ' : ' ';
  if (!a.length) return `(${r.title ? r.title.slice(0, 30) : 'Anon'}${sep}${year})`;
  if (a.length === 1) return `(${a[0].surname}${sep}${year})`;
  if (a.length === 2) return `(${a[0].surname} ${style === 'apa' ? '&' : 'and'} ${a[1].surname}${sep}${year})`;
  return `(${a[0].surname} et al.${sep}${year})`;
}

// -------------------------------------------------------- text into pieces

/** Splits **bold** and *italic* out of a line. Everything else is plain. */
export function runsOf(text: string): Run[] {
  const out: Run[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ text: m[1], bold: true });
    else out.push({ text: m[2], italic: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out.filter((r) => r.text !== '');
}

export type LineKind = 'heading1' | 'heading2' | 'heading3' | 'bullet' | 'numbered' | 'para' | 'blank' | 'pagebreak';

export interface ParsedLine {
  kind: LineKind;
  text: string;
}

export function parseLine(raw: string): ParsedLine {
  const line = raw.replace(/\s+$/, '');
  if (!line.trim()) return { kind: 'blank', text: '' };
  if (/^-{3,}$|^\\page$/i.test(line.trim())) return { kind: 'pagebreak', text: '' };
  const h = /^(#{1,3})\s+(.*)$/.exec(line);
  if (h) return { kind: (`heading${h[1].length}` as LineKind), text: h[2].trim() };
  const b = /^\s*[-*\u2022]\s+(.*)$/.exec(line);
  if (b) return { kind: 'bullet', text: b[1].trim() };
  const n = /^\s*\d+[.)]\s+(.*)$/.exec(line);
  if (n) return { kind: 'numbered', text: n[1].trim() };
  return { kind: 'para', text: line.trim() };
}

export type Marker = { kind: 'cite' | 'fig' | 'tab'; body: string; whole: string; at: number };

/** Finds every [[...]] marker in a line, in the order they appear. */
export function markersIn(text: string): Marker[] {
  const out: Marker[] = [];
  const re = /\[\[\s*(cite|fig(?:ure)?|tab(?:le)?)\s*:\s*([^\]]+?)\s*\]\]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const head = m[1].toLowerCase();
    out.push({
      kind: head.startsWith('cite') ? 'cite' : head.startsWith('fig') ? 'fig' : 'tab',
      body: m[2].trim(),
      whole: m[0],
      at: m.index,
    });
  }
  return out;
}

// --------------------------------------------------------------- the build

export interface Numbered {
  label: string;
  caption: string;
  chapter: string;
  used: boolean;
}

/**
 * Builds the whole thesis: every chapter's text with its markers resolved,
 * the figures and tables numbered and placed, and the reference list in the
 * order the chosen style wants.
 */
export function buildThesis(chapters: ChapterInput[], library: LibraryEntry[], style: CitationStyle): BuiltThesis {
  const ordered = [...chapters].sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9));
  const figureItems = listItems(ordered, 'figure');
  const tableItems = listItems(ordered, 'table');
  const problems: Problem[] = [];
  const cited: LibraryEntry[] = [];
  const numberOf = new Map<string, number>();

  const citeNumber = (r: LibraryEntry): number => {
    const seen = numberOf.get(r.id);
    if (seen) return seen;
    const n = cited.length + 1;
    cited.push(r);
    numberOf.set(r.id, n);
    return n;
  };

  const built: Chapter[] = [];
  for (const chapter of ordered) {
    const figs: Numbered[] = figureItems
      .filter((f) => f.chapter === chapter.title)
      .map((f) => ({ label: f.label, caption: f.text, chapter: f.chapter, used: false }));
    const tabs: Numbered[] = tableItems
      .filter((t) => t.chapter === chapter.title)
      .map((t) => ({ label: t.label, caption: t.text, chapter: t.chapter, used: false }));

    const blocks: Block[] = [];
    /** Figures referred to in the paragraph being written, to drop in after it. */
    let pending: Numbered[] = [];
    let pendingTables: Numbered[] = [];

    const flush = () => {
      for (const f of pending) blocks.push(figureBlock(f, chapter, problems));
      for (const t of pendingTables) blocks.push(tableBlock(t, chapter));
      pending = [];
      pendingTables = [];
    };

    const resolve = (text: string): Run[] => {
      let out = text;
      for (const marker of markersIn(text)) {
        let replacement = marker.whole;
        if (marker.kind === 'cite') {
          const found = matchReferences(marker.body, library);
          if (found.length === 1) {
            replacement = inTextCitation(found[0], style, citeNumber(found[0]));
          } else {
            problems.push({
              kind: found.length === 0 ? 'no-match' : 'several-matches',
              chapter: chapter.title,
              text: marker.body,
              candidates: found.length > 1 ? found.slice(0, 5).map(describe) : undefined,
            });
            replacement = `[?${marker.body}]`;
          }
        } else {
          const list = marker.kind === 'fig' ? figs : tabs;
          const hit = findNumbered(list, marker.body);
          if (hit) {
            replacement = hit.label;
            if (!hit.used) {
              hit.used = true;
              if (marker.kind === 'fig') pending.push(hit);
              else pendingTables.push(hit);
            }
          } else {
            problems.push({
              kind: marker.kind === 'fig' ? 'no-such-figure' : 'no-such-table',
              chapter: chapter.title,
              text: marker.body,
            });
            replacement = `[?${marker.body}]`;
          }
        }
        out = out.replace(marker.whole, replacement);
      }
      return runsOf(out);
    };

    blocks.push({ kind: 'heading', level: 1, runs: [{ text: chapterHeading(chapter) }] });

    const lines = (chapter.draft ?? '').split('\n');
    let paragraph: string[] = [];
    const endParagraph = () => {
      if (!paragraph.length) return;
      blocks.push({ kind: 'para', runs: resolve(paragraph.join(' ')) });
      paragraph = [];
      flush();
    };
    for (const raw of lines) {
      const line = parseLine(raw);
      if (line.kind === 'blank') {
        endParagraph();
        continue;
      }
      if (line.kind === 'para') {
        paragraph.push(line.text);
        continue;
      }
      endParagraph();
      if (line.kind === 'pagebreak') blocks.push({ kind: 'pagebreak' });
      else if (line.kind === 'bullet') blocks.push({ kind: 'bullet', runs: resolve(line.text) });
      else if (line.kind === 'numbered') blocks.push({ kind: 'numbered', runs: resolve(line.text) });
      else {
        const level = line.kind === 'heading1' ? 2 : line.kind === 'heading2' ? 3 : 3;
        blocks.push({ kind: 'heading', level: level as 2 | 3, runs: resolve(line.text) });
      }
      flush();
    }
    endParagraph();

    // Anything listed but never referred to still belongs in the chapter.
    for (const f of figs) if (!f.used) blocks.push(figureBlock(f, chapter, problems));
    for (const t of tabs) if (!t.used) blocks.push(tableBlock(t, chapter));

    built.push({ id: chapter.id, number: chapter.number, title: chapter.title, blocks });
  }

  return {
    chapters: built,
    references: referenceList(cited, style, numberOf),
    figures: figureItems.map((f) => ({ label: f.label, caption: f.text, chapter: f.chapter })),
    tables: tableItems.map((t) => ({ label: t.label, caption: t.text, chapter: t.chapter })),
    problems,
    style,
  };
}

function chapterHeading(c: ChapterInput): string {
  const title = stripLabel(c.title) || c.title;
  return c.number != null && Number.isFinite(c.number) ? `Chapter ${c.number}. ${title}` : title;
}

function figureBlock(f: Numbered, chapter: ChapterInput, problems: Problem[]): FigureBlock {
  const chosen = chapter.attachments?.[f.label];
  if (!chosen?.fileId) {
    problems.push({ kind: 'no-picture', chapter: chapter.title, text: `${f.label}. ${f.caption}` });
  }
  return { kind: 'figure', label: f.label, caption: f.caption, fileId: chosen?.fileId, mime: chosen?.mime };
}

function tableBlock(t: Numbered, chapter: ChapterInput): TableBlock {
  const chosen = chapter.attachments?.[t.label];
  return {
    kind: 'table',
    label: t.label,
    caption: t.caption,
    headers: chosen?.headers ?? [],
    rows: chosen?.rows ?? [],
  };
}

/** A figure or table named by its number ("2"), its label ("Figure 3.2") or words of its caption. */
export function findNumbered(list: Numbered[], asked: string): Numbered | undefined {
  const text = asked.trim();
  if (/^\d+$/.test(text)) return list[Number(text) - 1];
  const byLabel = list.find((x) => x.label.toLowerCase() === text.toLowerCase());
  if (byLabel) return byLabel;
  const tail = /(\d+(?:\.\d+)?)\s*$/.exec(text);
  if (tail && /^(fig|tab)/i.test(text)) {
    const byNumber = list.find((x) => x.label.toLowerCase().endsWith(tail[1]));
    if (byNumber) return byNumber;
  }
  const want = words(text);
  if (!want.length) return undefined;
  const hits = list.filter((x) => {
    const h = x.caption.toLowerCase();
    return want.every((w) => h.includes(w));
  });
  return hits.length === 1 ? hits[0] : undefined;
}

function referenceList(
  cited: LibraryEntry[],
  style: CitationStyle,
  numberOf: Map<string, number>,
): { label: string; text: string; id: string }[] {
  if (style === 'vancouver') {
    return cited.map((r) => ({ label: `${numberOf.get(r.id)}.`, text: formatReference(r, style), id: r.id }));
  }
  return sortReferences(cited, style).map((r) => ({ label: '', text: formatReference(r, style), id: r.id }));
}

/** A plain-text preview of one chapter, for the screen. */
export function chapterText(c: Chapter): string {
  const out: string[] = [];
  for (const b of c.blocks) {
    if (b.kind === 'heading') out.push(`${'#'.repeat(b.level)} ${plain(b.runs)}`);
    else if (b.kind === 'para') out.push(plain(b.runs));
    else if (b.kind === 'bullet') out.push(`• ${plain(b.runs)}`);
    else if (b.kind === 'numbered') out.push(`– ${plain(b.runs)}`);
    else if (b.kind === 'figure') out.push(`[${b.fileId ? 'picture' : 'no picture yet'}]\n${b.label}. ${b.caption}`);
    else if (b.kind === 'table') out.push(`${b.label}. ${b.caption}${b.rows.length ? ` (${b.rows.length} rows)` : ' (no data chosen)'}`);
    else out.push('— page break —');
  }
  return out.join('\n\n');
}

export function plain(runs: Run[]): string {
  return runs.map((r) => r.text).join('');
}

/** How many words one finished chapter holds. Captions are not counted. */
export function chapterWords(c: Chapter): number {
  let n = 0;
  for (const b of c.blocks) {
    if (b.kind === 'figure' || b.kind === 'table' || b.kind === 'pagebreak') continue;
    n += words(plain(b.runs)).length;
  }
  return n;
}

/** How many words the finished thesis holds, which every student wants to know. */
export function wordCount(built: BuiltThesis): number {
  return built.chapters.reduce((n, c) => n + chapterWords(c), 0);
}

export function problemText(p: Problem): string {
  const base = `${PROBLEM_WORDS[p.kind]}: “${p.text}” in ${p.chapter}`;
  return p.candidates?.length ? `${base}. It could be: ${p.candidates.join('; ')}` : `${base}.`;
}
