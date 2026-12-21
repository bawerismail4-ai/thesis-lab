// Reading a block of numbers that came from somewhere else: a CSV or TSV file
// an instrument wrote, or a range of cells copied out of Excel.
//
// Instrument files are rarely tidy. They start with a few lines of machine
// preamble, the decimal mark may be a comma, numbers may carry their unit
// ("32.4 °C"), empty readings may be written "n.d." or "<LOQ", and Excel adds
// thousands separators. Everything here is about reading that honestly and
// saying so when a cell could not be understood, rather than quietly turning
// it into zero — a zero that is really a missing reading would poison every
// mean, SD and model downstream.

export type Row = string[];

const NBSP = /[\u00a0\u202f\u2007]/g;

/** Words instruments use for "there is no number here". */
const BLANKS = /^(n\.?d\.?|n\/?a|nil|none|-{1,3}|\u2013|\u2014|<\s*lo[qd]|>\s*ul[oq]|bql|blq|nan|null|#+)$/i;

/** Split a line of delimited text, respecting "quoted, fields". */
export function splitLine(line: string, delimiter: string): Row {
  const out: Row = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  out.push(cur.trim());
  return out;
}

/** Tab, semicolon or comma — whichever divides the lines most consistently. */
export function detectDelimiter(text: string): string {
  const lines = text.split('\n').filter((l) => l.trim() !== '').slice(0, 25);
  if (!lines.length) return ',';
  let best = ',';
  let bestScore = -1;
  for (const d of ['\t', ';', ',', '|']) {
    const counts = lines.map((l) => splitLine(l, d).length - 1);
    const used = counts.filter((c) => c > 0).length;
    if (!used) continue;
    const common = counts.sort((a, b) => a - b)[Math.floor(counts.length / 2)];
    const agree = counts.filter((c) => c === common).length;
    const score = agree * 10 + common;
    if (common > 0 && score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

/** Turn pasted or loaded text into a grid of cells. */
export function parseTable(text: string, delimiter?: string): Row[] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(NBSP, ' ');
  const d = delimiter ?? detectDelimiter(clean);
  const rows = clean
    .split('\n')
    .map((l) => splitLine(l, d))
    .filter((r) => r.some((c) => c !== ''));
  // Drop columns that are empty all the way down (Excel loves trailing tabs).
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const keep: number[] = [];
  for (let c = 0; c < width; c++) if (rows.some((r) => (r[c] ?? '') !== '')) keep.push(c);
  return rows.map((r) => keep.map((c) => r[c] ?? ''));
}

/**
 * A number out of one cell, or null when the cell holds no reading.
 *
 * Understands a unit written after the number, a decimal comma, Excel's
 * thousands separators, percent signs, and the words instruments print when
 * nothing was measured.
 */
export function toNumber(cell: string | null | undefined): number | null {
  if (cell == null) return null;
  let s = String(cell).trim().replace(NBSP, ' ');
  if (s === '' || BLANKS.test(s)) return null;
  s = s.replace(/^[=+]/, '');
  // The number must start the cell; a unit written after it is dropped. That
  // way "32.4 °C" is a reading and "F3 batch" is not mistaken for 3.
  const m = s.match(/^[-+]?(?:\d[\d ,.]*)?[.,]?\d+(?:[eE][-+]?\d+)?/);
  if (!m) return null;
  let num = m[0].replace(/ /g, '');
  const dot = num.lastIndexOf('.');
  const comma = num.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) {
    // Whichever comes last is the decimal mark; the other groups thousands.
    if (comma > dot) num = num.replace(/\./g, '').replace(',', '.');
    else num = num.replace(/,/g, '');
  } else if (comma >= 0) {
    const commas = num.split(',').length - 1;
    const after = num.length - comma - 1;
    // "1,234" and "1,234,567" are thousands; "1,23" and "32,5" are decimals.
    if (commas > 1 || (after === 3 && /^\d{1,3},\d{3}$/.test(num))) num = num.replace(/,/g, '');
    else num = num.replace(',', '.');
  }
  const n = Number(num);
  return Number.isFinite(n) ? n : null;
}

/** "01:30" or "1:30:00" as minutes; null when it is not a clock time. */
export function clockToMinutes(cell: string): number | null {
  const m = String(cell).trim().match(/^(\d{1,3}):([0-5]?\d)(?::([0-5]?\d))?$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0);
}

/**
 * A number meant for a time axis. Clock times are converted to the unit the
 * field uses, so "00:30" lands as 30 in a minutes column and 0.5 in hours.
 */
export function toTime(cell: string, unit?: string): number | null {
  const mins = clockToMinutes(cell);
  if (mins !== null) {
    const u = (unit ?? '').toLowerCase();
    if (/^h|hour/.test(u)) return mins / 60;
    if (/^s|sec/.test(u)) return mins * 60;
    return mins;
  }
  return toNumber(cell);
}

export function looksNumeric(cell: string): boolean {
  return toNumber(cell) !== null;
}

export interface TableShape {
  /** Lines above the header: the instrument's own notes about the run. */
  preamble: string[];
  header: Row;
  body: Row[];
  /** Index of the header inside the parsed rows, or -1 when there is none. */
  headerAt: number;
}

/**
 * Work out which row holds the column names. Instrument exports often begin
 * with a few lines of settings; the header is the last mostly-text row before
 * the numbers start.
 */
export function findHeader(rows: Row[]): TableShape {
  for (let i = 0; i < rows.length - 1; i++) {
    const r = rows[i];
    const filled = r.filter((c) => c !== '');
    if (filled.length < 2) continue;
    const textish = filled.filter((c) => !looksNumeric(c)).length;
    if (textish < Math.ceil(filled.length / 2)) continue;
    const next = rows[i + 1];
    if (!next.some(looksNumeric)) continue;
    return {
      preamble: rows.slice(0, i).map((x) => x.filter(Boolean).join(' · ')),
      header: r,
      body: rows.slice(i + 1),
      headerAt: i,
    };
  }
  // No header anywhere: treat the whole thing as numbers with made-up names.
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return {
    preamble: [],
    header: Array.from({ length: width }, (_, i) => `Column ${i + 1}`),
    body: rows,
    headerAt: -1,
  };
}

/** Parse and find the header in one step. */
export function readTable(text: string, delimiter?: string): TableShape {
  return findHeader(parseTable(text, delimiter));
}

/** How many of a column's cells hold a real number (used to guess what it is). */
export function columnNumeric(body: Row[], col: number): number {
  return body.filter((r) => toNumber(r[col]) !== null).length;
}
