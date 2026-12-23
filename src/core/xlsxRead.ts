/**
 * Reading an Excel workbook, on the device, with nothing installed.
 *
 * Instruments and the people who run them both speak Excel. A Zetasizer
 * report, a plate reader's 96-well block, a technician's summary sheet - all
 * of them arrive as .xlsx, and until now the app could only take the file if
 * somebody first opened it, chose Save As, and picked CSV. On a phone that is
 * not possible at all, which is where half of this app is used.
 *
 * An .xlsx is a ZIP of XML, so the reader already in the app for Word files
 * does most of the work. What is left is three things worth getting right:
 *
 *   Shared strings. Text is not stored in the cell; the cell holds an index
 *   into a shared table. Miss this and every label comes back as a number.
 *
 *   Sparse rows. Excel omits empty cells entirely, so "A1, C1" means B1 is
 *   blank - not that C1 is the second column. Reading them in order shifts
 *   every column after the first gap, which is the kind of error that moves
 *   a whole dissolution profile one time point to the left.
 *
 *   Dates. Excel stores them as a day count, not as text. A serial number
 *   where a date belongs is useless, so the formats that mean "this is a
 *   date" are read from the styles and the number is turned back.
 */

import { unzip, textOf, ZipError, type ZipFile } from '../export/unzip';

export class XlsxError extends Error {}

export interface Sheet {
  name: string;
  rows: string[][];
}

/** "BC12" -> 54 (zero-based column). */
export function columnOf(ref: string): number {
  const letters = /^([A-Z]+)/i.exec(ref)?.[1] ?? '';
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

const unescape = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');

/** The text of one <si> or <is>, joining its runs. */
function textOfNode(chunk: string): string {
  let out = '';
  for (const m of chunk.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) out += unescape(m[1]);
  return out;
}

export function sharedStrings(xml: string | undefined): string[] {
  if (!xml) return [];
  const out: string[] = [];
  for (const m of xml.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)) out.push(textOfNode(m[1]));
  return out;
}

/**
 * Which style indexes mean "this cell is a date".
 *
 * Excel's built-in formats 14-22 and 45-47 are dates and times; anything
 * else is a date only if its format string contains a date or time letter
 * outside quotes. Getting this wrong in the cautious direction - treating a
 * date as a number - shows a serial like 45292, which is obviously wrong and
 * easy to notice. Getting it wrong the other way would silently turn the
 * number 45292 into a date, so when in doubt this leaves it alone.
 */
export function dateStyles(xml: string | undefined): Set<number> {
  const out = new Set<number>();
  if (!xml) return out;
  const builtIn = (id: number) => (id >= 14 && id <= 22) || (id >= 45 && id <= 47);

  const custom = new Map<number, string>();
  for (const m of xml.matchAll(/<numFmt\s[^>]*\/>/g)) {
    const id = Number(/numFmtId="(\d+)"/.exec(m[0])?.[1]);
    const code = /formatCode="([^"]*)"/.exec(m[0])?.[1] ?? '';
    if (Number.isFinite(id)) custom.set(id, unescape(code));
  }

  const looksLikeDate = (code: string) => {
    // Strip quoted literals and colour/condition blocks before looking for
    // date letters, so a currency format like [$-409]#,##0 is not a date.
    const bare = code.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '');
    return /[ymdhs]/i.test(bare) && !/^[^ymdhs]*$/i.test(bare);
  };

  const cellXfs = /<cellXfs[\s\S]*?<\/cellXfs>/.exec(xml)?.[0] ?? '';
  let index = 0;
  for (const m of cellXfs.matchAll(/<xf\b[^>]*>|<xf\b[^>]*\/>/g)) {
    const id = Number(/numFmtId="(\d+)"/.exec(m[0])?.[1] ?? NaN);
    if (Number.isFinite(id) && (builtIn(id) || looksLikeDate(custom.get(id) ?? ''))) out.add(index);
    index++;
  }
  return out;
}

/**
 * An Excel day count as a date.
 *
 * Day 1 is 1 January 1900, and Excel believes 1900 was a leap year, which it
 * was not. Every real date from 1 March 1900 onwards is therefore one too
 * high, so the epoch is set to 30 December 1899 to cancel it out. This is
 * what every spreadsheet does; it is a bug kept deliberately for
 * compatibility, not a mistake here.
 */
export function excelDate(serial: number): string {
  const days = Math.floor(serial);
  const ms = Math.round((serial - days) * 86400) * 1000;
  // Day 60 is Excel's imaginary 29 February 1900. Before it the day count is
  // honest and the epoch is 31 December 1899; from it onwards every date is
  // one too high, so the epoch moves back a day to cancel the error out.
  // Day 60 itself cannot be represented and lands on 28 February, which is
  // the compromise every spreadsheet reader makes. No instrument writes a
  // date from early 1900, so this matters only for a number typed by mistake
  // into a date column, where being one day out is the least of the problems.
  const epoch = days < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30);
  const d = new Date(epoch + days * 86400000 + ms);
  const p = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
  if (!ms) return date;
  return `${date} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** The rows of one worksheet's XML. */
export function sheetRows(xml: string, strings: string[], dates: Set<number>): string[][] {
  const rows: string[][] = [];
  for (const rowM of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>|<row\b[^>]*\/>/g)) {
    const body = rowM[1] ?? '';
    const cells: string[] = [];
    for (const cM of body.matchAll(/<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cM[1];
      const inner = cM[2] ?? '';
      const ref = /r="([A-Z]+\d+)"/i.exec(attrs)?.[1];
      // Sparse rows: put the cell where it belongs, not where it arrived.
      const at = ref ? columnOf(ref) : cells.length;
      while (cells.length < at) cells.push('');

      const type = /t="([^"]+)"/.exec(attrs)?.[1] ?? 'n';
      const style = Number(/s="(\d+)"/.exec(attrs)?.[1] ?? NaN);
      const vRaw = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner)?.[1];

      let text = '';
      if (type === 's') {
        text = strings[Number(vRaw)] ?? '';
      } else if (type === 'inlineStr') {
        text = textOfNode(inner);
      } else if (type === 'str') {
        text = unescape(vRaw ?? '');
      } else if (type === 'b') {
        text = vRaw === '1' ? 'TRUE' : 'FALSE';
      } else if (type === 'e') {
        // An error cell (#DIV/0!, #N/A). Kept as written so it is visible
        // rather than read as a missing number.
        text = unescape(vRaw ?? '#ERROR');
      } else if (vRaw != null && vRaw !== '') {
        const n = Number(vRaw);
        text =
          Number.isFinite(n) && Number.isFinite(style) && dates.has(style) && n > 0
            ? excelDate(n)
            : unescape(vRaw);
      }
      cells.push(text);
    }
    rows.push(cells);
  }
  // Trailing fully-empty rows carry no information and only confuse the
  // column guesser, which judges a column by how many of its cells parse.
  while (rows.length && rows[rows.length - 1].every((c) => c === '')) rows.pop();
  return rows;
}

/** Sheet names and their file paths, in the workbook's own order. */
export function sheetIndex(workbook: string | undefined, rels: string | undefined): { name: string; path: string }[] {
  const byId = new Map<string, string>();
  for (const m of (rels ?? '').matchAll(/<Relationship\b[^>]*\/>/g)) {
    const id = /Id="([^"]+)"/.exec(m[0])?.[1];
    let target = /Target="([^"]+)"/.exec(m[0])?.[1];
    if (!id || !target) continue;
    target = target.replace(/^\/?xl\//, '').replace(/^\//, '');
    byId.set(id, `xl/${target}`);
  }
  const out: { name: string; path: string }[] = [];
  let n = 0;
  for (const m of (workbook ?? '').matchAll(/<sheet\b[^>]*\/>/g)) {
    n++;
    const name = unescape(/name="([^"]*)"/.exec(m[0])?.[1] ?? `Sheet${n}`);
    const rid = /r:id="([^"]+)"/.exec(m[0])?.[1];
    out.push({ name, path: (rid && byId.get(rid)) || `xl/worksheets/sheet${n}.xml` });
  }
  return out;
}

/** Every sheet of a workbook, as rows of text. */
export async function readXlsx(bytes: Uint8Array): Promise<Sheet[]> {
  let files: ZipFile[];
  try {
    files = await unzip(bytes);
  } catch (err) {
    throw err instanceof ZipError ? new XlsxError(err.message) : err;
  }
  const workbook = textOf(files, 'xl/workbook.xml');
  if (!workbook) {
    throw new XlsxError(
      'This is a ZIP archive but not an Excel workbook \u2014 it has no xl/workbook.xml inside it. ' +
        'If it came from an instrument it may be a .xls from an older Excel, which has to be ' +
        'opened and saved again as .xlsx or .csv first.',
    );
  }
  const strings = sharedStrings(textOf(files, 'xl/sharedStrings.xml'));
  const dates = dateStyles(textOf(files, 'xl/styles.xml'));
  const index = sheetIndex(workbook, textOf(files, 'xl/_rels/workbook.xml.rels'));

  const out: Sheet[] = [];
  for (const { name, path } of index) {
    const xml = textOf(files, path);
    if (xml) out.push({ name, rows: sheetRows(xml, strings, dates) });
  }
  if (!out.length) throw new XlsxError('This workbook has no sheets the app could read.');
  return out;
}

/** The sheet with the most rows that have more than one filled cell. */
export function bestSheet(sheets: Sheet[]): Sheet {
  let best = sheets[0];
  let bestScore = -1;
  for (const s of sheets) {
    const score = s.rows.filter((r) => r.filter((c) => c !== '').length > 1).length;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}
