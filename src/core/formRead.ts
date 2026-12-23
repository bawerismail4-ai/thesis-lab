/**
 * Reading a supervision form out of the Word file it arrived in.
 *
 * The student already has a run of these, and more will come back from the
 * supervisor with comments added. Re-typing them would be both tedious and a
 * way to introduce errors into a signed record, so the app opens them.
 *
 * It reads them ON THE DEVICE. The file is unzipped in the browser, the XML is
 * parsed in the browser, and nothing is uploaded anywhere - the same rule as
 * the rest of the notebook.
 *
 * HOW THE FORM IS LAID OUT, AND WHY THE MATCHING IS LOOSE
 *
 * The form is a two-column table, right to left: the Kurdish heading on the
 * right, the answer on the left. Word writes the cells in document order, so
 * what comes out is "answer, heading" per row.
 *
 * The last five rows are different: the heading and the answer share one cell,
 * heading first, because the boxes are tall. So those are matched by finding
 * the heading inside the text and taking what follows it.
 *
 * Headings are matched after stripping the marks that differ between copies -
 * zero-width joiners, the Arabic-Indic variants, stray spaces. Four forms
 * written over four weeks already disagree on several of them, and a reader
 * that insisted on an exact string would have failed on the second file.
 */

import { FORM_FIELDS, FORM_TITLE_KU, type FormValues } from '../calc/supervision';
import { textOf, unzip, ZipError } from '../export/unzip';

export class FormReadError extends Error {}

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

/** Everything that differs between two copies of the same heading. */
function key(text: string): string {
  return text
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '') // bidi and zero-width marks
    .replace(/[\u064b-\u0652\u0670]/g, '') // harakat
    .replace(/\u06cc/g, '\u064a') // farsi yeh written as arabic yeh
    .replace(/\u0643/g, '\u06a9') // kaf written as keheh
    .replace(/[\s\u00a0]+/g, ' ')
    .replace(/[:：.]/g, '')
    .trim();
}

/** Read a .docx and pull out whatever of the form it holds. */
export async function readFormDocx(bytes: Uint8Array): Promise<{
  values: FormValues;
  /** Headings found in the file that the app does not know. */
  unknown: string[];
  /** Fields the app knows but could not find. */
  missing: string[];
}> {
  let xml: string | undefined;
  try {
    const files = await unzip(bytes);
    xml = textOf(files, 'word/document.xml');
  } catch (err) {
    throw err instanceof ZipError ? new FormReadError(err.message) : err;
  }
  if (!xml) {
    throw new FormReadError(
      'This is a ZIP archive but not a Word document \u2014 it has no word/document.xml inside it.',
    );
  }
  return valuesFromXml(xml);
}

/**
 * Every form in a Word file: one for an ordinary weekly form, several for a
 * handed-in set the app itself wrote.
 */
export async function readFormsDocx(bytes: Uint8Array): Promise<
  { values: FormValues; unknown: string[]; missing: string[] }[]
> {
  let xml: string | undefined;
  try {
    const files = await unzip(bytes);
    xml = textOf(files, 'word/document.xml');
  } catch (err) {
    throw err instanceof ZipError ? new FormReadError(err.message) : err;
  }
  if (!xml) {
    throw new FormReadError(
      'This is a ZIP archive but not a Word document \u2014 it has no word/document.xml inside it.',
    );
  }
  return formsFromXml(xml);
}

/** Split out so it can be tested without a zip around it. */
/**
 * Split a document that holds several forms into one chunk per form.
 *
 * The app can now write a year of forms into one file to hand in, so it must
 * be able to read that file back: a student who keeps only the handed-in set
 * and then reinstalls would otherwise lose every week. Forms are separated by
 * the title paragraph, which every form carries, rather than by the page
 * break, which a supervisor may have edited away.
 */
export function formChunks(xml: string): string[] {
  const marker = key(FORM_TITLE_KU);
  const paras = [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)];
  const starts: number[] = [];
  for (const m of paras) {
    if (key(textIn(m[0])) === marker) starts.push(m.index ?? 0);
  }
  if (starts.length < 2) return [xml];
  return starts.map((from, i) => xml.slice(from, starts[i + 1] ?? xml.length));
}

/** Every form in a document, in the order they were written. */
export function formsFromXml(xml: string): ReturnType<typeof valuesFromXml>[] {
  return formChunks(xml).map(valuesFromXml);
}

export function valuesFromXml(xml: string): {
  values: FormValues;
  unknown: string[];
  missing: string[];
} {
  const rows = rowsOf(xml);
  const values: FormValues = {};
  const unknown: string[] = [];

  const byKey = new Map(FORM_FIELDS.map((f) => [key(f.ku), f.id]));

  for (const cells of rows) {
    // The ordinary rows: two cells, answer then heading (the table is RTL).
    if (cells.length === 2) {
      const [a, b] = cells;
      const idB = byKey.get(key(b));
      const idA = byKey.get(key(a));
      if (idB && !idA) {
        if (a.trim()) values[idB] = a.trim();
        continue;
      }
      if (idA && !idB) {
        if (b.trim()) values[idA] = b.trim();
        continue;
      }
    }

    // The tall rows: heading and answer in one cell, heading first.
    for (const cell of cells) {
      const found = headingInside(cell, byKey);
      if (found) {
        if (found.rest.trim()) values[found.id] = found.rest.trim();
      } else if (cells.length === 1 && cell.trim() && !key(cell).match(/^[\s|]*$/)) {
        const t = cell.trim();
        if (t.length > 3 && !unknown.includes(t)) unknown.push(t);
      }
    }
  }

  const missing = FORM_FIELDS.filter((f) => !values[f.id]).map((f) => f.id);
  return { values, unknown, missing };
}

/** A heading sitting at the start of a cell, with the answer after it. */
function headingInside(
  cell: string,
  byKey: Map<string, string>,
): { id: string; rest: string } | undefined {
  const k = key(cell);
  for (const [heading, id] of byKey) {
    if (!heading) continue;
    const at = k.indexOf(heading);
    if (at < 0) continue;
    // Take the answer from the ORIGINAL text, not the normalised one, so the
    // wording is preserved exactly as it was written.
    const idx = findOriginal(cell, heading);
    if (idx < 0) continue;
    return { id, rest: cell.slice(idx) };
  }
  return undefined;
}

/**
 * Where the answer starts in the original cell text.
 *
 * The heading is matched on the normalised text, so its position there means
 * nothing here. Walk the original forward, normalising as we go, until the
 * normalised prefix has consumed the whole heading.
 */
function findOriginal(cell: string, heading: string): number {
  for (let i = 1; i <= cell.length; i++) {
    const k = key(cell.slice(0, i));
    if (k.endsWith(heading)) return i;
  }
  return -1;
}

/** Every table row in the document, as the text of its cells. */
export function rowsOf(xml: string): string[][] {
  const rows: string[][] = [];
  const trRe = new RegExp(`<w:tr[ >][\\s\\S]*?</w:tr>`, 'g');
  let m: RegExpExecArray | null;
  while ((m = trRe.exec(xml)) !== null) {
    const tr = m[0];
    const cells: string[] = [];
    const tcRe = /<w:tc[ >][\s\S]*?<\/w:tc>/g;
    let c: RegExpExecArray | null;
    while ((c = tcRe.exec(tr)) !== null) cells.push(textIn(c[0]));
    if (cells.length) rows.push(cells);
  }
  // Paragraphs outside any table, which is where the signature block sits.
  return rows;
}

/** The visible text of a chunk of WordprocessingML. */
export function textIn(chunk: string): string {
  const out: string[] = [];
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:p[ >]|<w:br\s*\/>|<w:tab\s*\/>/g;
  let m: RegExpExecArray | null;
  let lastWasText = false;
  while ((m = re.exec(chunk)) !== null) {
    if (m[1] !== undefined) {
      out.push(unescapeXml(m[1]));
      lastWasText = true;
    } else if (lastWasText) {
      out.push('\n');
      lastWasText = false;
    }
  }
  return out.join('').replace(/\n{3,}/g, '\n\n').trim();
}

function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

void W;
