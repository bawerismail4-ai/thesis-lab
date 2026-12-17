// Builds the numbered "List of figures" and "List of tables" from the
// figure/table lines you type into each thesis chapter.

export interface ChapterLines {
  /** Chapter number, when you filled one in. */
  number?: number;
  title: string;
  figures?: string;
  tables?: string;
}

export interface ListItem {
  /** e.g. "Figure 3.2" */
  label: string;
  /** The caption, without any numbering you typed yourself. */
  text: string;
  chapter: string;
}

export type ListKind = 'figure' | 'table';

const LABELS: Record<ListKind, string> = { figure: 'Figure', table: 'Table' };

/** Removes "Fig 3.1 –", "Table 2.3:", "- ", "1) " and similar from the start of a line. */
export function stripLabel(line: string): string {
  return line
    .replace(/^[\s\u2022*\-–—]+/, '')
    .replace(/^(fig(?:ure)?s?|tab(?:le)?s?)\.?\s*\d+(?:\.\d+)*\s*[-–—:.)]*\s*/i, '')
    .replace(/^\d+(?:\.\d+)+\s*[-–—:.)]+\s*/, '')
    .trim();
}

const lines = (s?: string) =>
  (s ?? '')
    .split('\n')
    .map(stripLabel)
    .filter((t) => t.length > 0);

/** Numbers every caption as Chapter.Item, or 1, 2, 3 when chapters have no numbers. */
export function listItems(chapters: ChapterLines[], kind: ListKind): ListItem[] {
  const ordered = [...chapters].sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9));
  const numbered = ordered.some((c) => typeof c.number === 'number' && Number.isFinite(c.number));
  const out: ListItem[] = [];
  let running = 0;
  for (const c of ordered) {
    const texts = lines(kind === 'figure' ? c.figures : c.tables);
    texts.forEach((text, i) => {
      running += 1;
      const n = numbered && c.number != null ? `${c.number}.${i + 1}` : String(running);
      out.push({ label: `${LABELS[kind]} ${n}`, text, chapter: c.title });
    });
  }
  return out;
}

/** The list as plain text, ready to paste into your thesis. */
export function listText(items: ListItem[]): string {
  return items.map((i) => `${i.label}. ${i.text}`).join('\n');
}

export function listRows(items: ListItem[]): string[][] {
  return items.map((i) => [i.label, i.text, i.chapter]);
}
