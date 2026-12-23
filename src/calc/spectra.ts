/**
 * Reading the files an instrument actually writes.
 *
 * The app can already take a spreadsheet and let you say which column is
 * which. That covers an HPLC peak table pasted out of Chromeleon. It does not
 * cover what an FTIR or a UV spectrophotometer hands you, which is a JCAMP-DX
 * file: a text format with a header of named fields and the numbers squeezed
 * into a shorthand that saves space and is unreadable by eye.
 *
 * WHAT THIS READS
 *
 *   JCAMP-DX   .jdx, .dx, .jcm - FTIR, UV/Vis, NMR, MS. The X++(Y..Y) data
 *              table in plain numbers (AFFN) and in the squeezed and
 *              difference forms (SQZ, DIF, DUP) that most instruments write.
 *              The Y-value check that DIF lines carry is verified, so a file
 *              that was truncated in transfer is caught rather than silently
 *              read short.
 *   Two columns  .csv, .txt, .tsv, .asc, .prn - any instrument that exports
 *              "x, y" per line, with whatever header junk above it. This is
 *              what most DSC and rheometer software offers as "export ASCII".
 *
 * WHAT THIS DOES NOT READ, AND WILL SAY SO
 *
 * Nothing binary and nothing proprietary: Agilent .D folders, Bruker .spa and
 * OPUS files, Mettler and Netzsch DSC files, Shimadzu .spc. These are vendor
 * formats, several of them undocumented, and a half-working reader for them
 * would be worse than none - it would put numbers in the thesis that nobody
 * could check. For those, export ASCII or CSV from the vendor software; every
 * one of them can.
 *
 * The parsers are deliberately strict about saying what they are unsure of.
 * A file that reads cleanly says so; a file where something looked wrong
 * carries the complaint with it, into the screen, rather than being quietly
 * dropped.
 */

export interface Spectrum {
  format: 'jcamp' | 'columns';
  title?: string;
  /** What the instrument said it was, e.g. "INFRARED SPECTRUM". */
  kind?: string;
  xLabel?: string;
  yLabel?: string;
  xUnit?: string;
  yUnit?: string;
  points: { x: number; y: number }[];
  /** Anything the reader wants the student to know. Never silently swallowed. */
  notes: string[];
  /** Header fields as the file gave them, for anything the app did not use. */
  header?: Record<string, string>;
}

export class SpectrumError extends Error {}

/** Does this look like a JCAMP-DX file? */
export function isJcamp(text: string): boolean {
  return /^\s*##TITLE\s*=/im.test(text.slice(0, 4000));
}

/**
 * Read a file, choosing the reader by what is in it rather than by the name,
 * because instrument software is careless about extensions.
 */
export function readSpectrum(text: string, filename?: string): Spectrum {
  if (isJcamp(text)) return readJcamp(text);
  if (/\.(jdx|dx|jcm|jcamp)$/i.test(filename ?? '')) {
    throw new SpectrumError(
      'This is named as a JCAMP-DX file but does not begin with ##TITLE=, so it is not one. If it came out of the instrument as a binary file, export it again as JCAMP-DX or as ASCII/CSV.',
    );
  }
  if (/\.(spa|spc|opus|d|ngb|bsw|raw|dsw)$/i.test(filename ?? '') || /[\u0000]/.test(text.slice(0, 2000))) {
    throw new SpectrumError(
      'This is a binary file in a format belonging to the instrument\u2019s maker, which the app cannot read and will not guess at. In the instrument software choose Export, and pick ASCII, CSV or JCAMP-DX; every one of these programs offers it.',
    );
  }
  return readColumns(text);
}

// ---------------- JCAMP-DX ----------------

function readJcamp(text: string): Spectrum {
  const notes: string[] = [];
  const header: Record<string, string> = {};
  const lines = text.split(/\r\n|\r|\n/);

  let dataStart = -1;
  let dataKind = '';
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*##([^=]+)=(.*)$/.exec(lines[i]);
    if (!m) continue;
    const key = m[1].trim().toUpperCase().replace(/[\s_-]/g, '');
    const value = m[2].trim();
    if (key === 'XYDATA' || key === 'XYPOINTS' || key === 'PEAKTABLE') {
      dataStart = i + 1;
      dataKind = key;
      header[key] = value;
      break;
    }
    header[key] = value;
  }

  if (dataStart < 0) {
    throw new SpectrumError(
      'This JCAMP-DX file has a header but no data table (no ##XYDATA, ##XYPOINTS or ##PEAKTABLE). It may be only the half of a file that describes the measurement.',
    );
  }

  const num = (k: string): number | undefined => {
    const raw = header[k];
    if (raw == null) return undefined;
    const n = Number(String(raw).split(/[\s,]/)[0]);
    return Number.isFinite(n) ? n : undefined;
  };

  const xFactor = num('XFACTOR') ?? 1;
  const yFactor = num('YFACTOR') ?? 1;
  const firstX = num('FIRSTX');
  const lastX = num('LASTX');
  const nPoints = num('NPOINTS');

  const body = lines.slice(dataStart).filter((l) => !/^\s*##END/i.test(l));
  const squeezed = /\(X\+\+\(Y\.\.Y\)\)/i.test(header[dataKind] ?? '');

  // X values are evenly spaced across the whole table, which is the only
  // reason the format can leave all but the first off each line.
  const deltaX =
    firstX != null && lastX != null && nPoints != null && nPoints > 1
      ? (lastX - firstX) / (nPoints - 1)
      : undefined;

  let points: { x: number; y: number }[];
  if (dataKind === 'XYDATA' && squeezed) {
    if (deltaX == null) {
      notes.push(
        'This file leaves out ##FIRSTX, ##LASTX or ##NPOINTS, so the spacing of the x axis cannot be worked out and every point on a line has been given the x that line began with. Check the x axis before using it.',
      );
    }
    points = readXppYY(body, xFactor, yFactor, notes, deltaX);
  } else {
    points = readPairs(body, xFactor, yFactor);
  }

  if (points.length === 0) {
    throw new SpectrumError('The data table in this JCAMP-DX file is empty.');
  }

  // The header says how many points there should be. If it disagrees, the
  // file was probably cut short, and reading it short without saying so would
  // put a truncated spectrum in the thesis.
  if (nPoints != null && Math.abs(points.length - nPoints) > 0) {
    notes.push(
      `The file says it holds ${nPoints} points but ${points.length} were read. It may have been cut short in transfer \u2014 compare it against the instrument before using it.`,
    );
  }
  if (firstX != null && points.length && Math.abs(points[0].x - firstX) > Math.abs(firstX) * 1e-6 + 1e-9) {
    notes.push(
      `The file says it starts at ${firstX} but the first point read is ${points[0].x}.`,
    );
  }
  if (lastX != null && points.length && Math.abs(points[points.length - 1].x - lastX) > Math.abs(lastX) * 1e-4 + 1e-6) {
    notes.push(`The file says it ends at ${lastX} but the last point read is ${points[points.length - 1].x}.`);
  }

  return {
    format: 'jcamp',
    title: header.TITLE || undefined,
    kind: header.DATATYPE || undefined,
    xLabel: header.XUNITS || undefined,
    yLabel: header.YUNITS || undefined,
    xUnit: tidyUnit(header.XUNITS),
    yUnit: tidyUnit(header.YUNITS),
    points,
    notes,
    header,
  };
}

/** Plain "x y" or "x, y" pairs, several per line. */
function readPairs(body: string[], xFactor: number, yFactor: number) {
  const out: { x: number; y: number }[] = [];
  for (const line of body) {
    if (!line.trim() || /^\s*\$\$/.test(line)) continue;
    const nums = line
      .replace(/\$\$.*$/, '')
      .trim()
      .split(/[\s,;]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    for (let i = 0; i + 1 < nums.length; i += 2) {
      out.push({ x: nums[i] * xFactor, y: nums[i + 1] * yFactor });
    }
  }
  return out;
}

/**
 * The (X++(Y..Y)) table: each line begins with an x value, then the y values
 * that follow it at a fixed spacing, written in one of four shorthands.
 *
 *   AFFN  ordinary numbers, separated by spaces or commas.
 *   SQZ   the first digit carries the sign: @ABCDEFGHI for +0..+9, and
 *         abcdefghi for -1..-9. "B23" is 123.
 *   DIF   the value is the DIFFERENCE from the one before, written the same
 *         way with %JKLMNOPQR and jklmnopqr. This is what makes the files
 *         small, and it is why a single corrupted character shifts everything
 *         after it - hence the check below.
 *   DUP   STUVWXYZs repeats the previous value that many times.
 *
 * A line written in DIF form repeats the previous line's last y value as its
 * own first. That repeat is the check: if it does not match what we already
 * have, the file is damaged, and we say so rather than carrying on.
 */
function readXppYY(
  body: string[],
  xFactor: number,
  yFactor: number,
  notes: string[],
  deltaX: number | undefined,
) {
  const out: { x: number; y: number }[] = [];
  let lastYRaw: number | undefined;
  let lastWasDif = false;
  let checksFailed = 0;

  for (const rawLine of body) {
    const line = rawLine.replace(/\$\$.*$/, '').trimEnd();
    if (!line.trim()) continue;

    const values = decodeAsdf(line);
    if (values.length < 2) continue;

    const lineX = values[0].value * xFactor;
    let ys = values.slice(1);

    // The Y-value check: a line that follows a DIF line restates the previous
    // line's last value as its own first. That repeat is how the format lets
    // you tell a damaged file from a whole one, so it is checked rather than
    // assumed - a single bad character in DIF form shifts everything after it.
    if (lastWasDif && lastYRaw != null && ys.length > 0 && ys[0].kind === 'plain') {
      if (Math.abs(ys[0].value - lastYRaw) < 1e-9) {
        ys = ys.slice(1);
      } else {
        checksFailed++;
      }
    }

    let y = lastYRaw;
    for (let k = 0; k < ys.length; k++) {
      const v = ys[k];
      y = v.kind === 'dif' ? (y ?? 0) + v.value : v.value;
      // Points on a line are evenly spaced from the x the line began with.
      out.push({ x: deltaX == null ? lineX : lineX + k * deltaX, y: (y as number) * yFactor });
    }
    lastYRaw = y;
    lastWasDif = ys.length > 0 && ys[ys.length - 1].kind === 'dif';
  }

  if (checksFailed) {
    notes.push(
      `${checksFailed} ${checksFailed === 1 ? 'line' : 'lines'} of this file failed the check value that JCAMP-DX puts at the start of each line. The file is damaged, and the numbers after the first failure may be wrong. Export it from the instrument again.`,
    );
  }

  return out;
}

type Decoded = { value: number; kind: 'plain' | 'dif' };

/** One line of ASDF, in any mixture of the four shorthands. */
export function decodeAsdf(line: string): Decoded[] {
  const out: Decoded[] = [];
  let i = 0;
  const SQZ_POS = '@ABCDEFGHI';
  const SQZ_NEG = 'abcdefghi';
  const DIF_POS = '%JKLMNOPQR';
  const DIF_NEG = 'jklmnopqr';
  const DUP = 'STUVWXYZs';

  while (i < line.length) {
    const c = line[i];
    if (c === ' ' || c === ',' || c === ';' || c === '\t') {
      i++;
      continue;
    }

    // DUP: repeat the previous value.
    if (DUP.includes(c)) {
      let digits = String(DUP.indexOf(c) + 1);
      i++;
      while (i < line.length && /\d/.test(line[i])) digits += line[i++];
      const times = Number(digits);
      const prev = out[out.length - 1];
      if (prev) for (let k = 1; k < times; k++) out.push({ ...prev });
      continue;
    }

    let sign = 1;
    let kind: Decoded['kind'] = 'plain';
    let first = '';

    if (SQZ_POS.includes(c)) {
      first = String(SQZ_POS.indexOf(c));
      i++;
    } else if (SQZ_NEG.includes(c)) {
      first = String(SQZ_NEG.indexOf(c) + 1);
      sign = -1;
      i++;
    } else if (DIF_POS.includes(c)) {
      first = String(DIF_POS.indexOf(c));
      kind = 'dif';
      i++;
    } else if (DIF_NEG.includes(c)) {
      first = String(DIF_NEG.indexOf(c) + 1);
      sign = -1;
      kind = 'dif';
      i++;
    } else if (/[-+.\d]/.test(c)) {
      // Ordinary number (AFFN), possibly with an exponent.
      const m = /^[-+]?\d*\.?\d*(?:[eE][-+]?\d+)?/.exec(line.slice(i));
      const text = m?.[0] ?? '';
      if (!text || !/\d/.test(text)) {
        i++;
        continue;
      }
      i += text.length;
      out.push({ value: Number(text), kind: 'plain' });
      continue;
    } else {
      i++;
      continue;
    }

    // The digits that follow a squeezed or difference first character.
    let rest = '';
    while (i < line.length && /[\d.]/.test(line[i])) rest += line[i++];
    out.push({ value: sign * Number(first + rest), kind });
  }
  return out;
}

// ---------------- two numeric columns ----------------

/**
 * Any text file that has two numbers per line somewhere in it.
 *
 * Instrument software puts anything above the data: a title, a method, a
 * table of settings, blank lines. So the reader finds the longest run of
 * lines that all parse as a pair of numbers and takes that, rather than
 * insisting the file start cleanly.
 */
export function readColumns(text: string): Spectrum {
  const lines = text.split(/\r\n|\r|\n/);
  const parsed = lines.map(pairOf);

  let bestStart = -1;
  let bestLen = 0;
  let start = -1;
  for (let i = 0; i <= parsed.length; i++) {
    if (i < parsed.length && parsed[i]) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      if (i - start > bestLen) {
        bestLen = i - start;
        bestStart = start;
      }
      start = -1;
    }
  }

  if (bestLen < 3) {
    throw new SpectrumError(
      'No column of numbers was found in this file. The app looks for lines holding two numbers \u2014 an x and a y \u2014 separated by a comma, a tab or spaces. If the file is a spreadsheet, use Import measurements instead.',
    );
  }

  const points = parsed.slice(bestStart, bestStart + bestLen).map((p) => p!);
  const notes: string[] = [];

  // The line just above the numbers is usually the column headings.
  let xLabel: string | undefined;
  let yLabel: string | undefined;
  for (let i = bestStart - 1; i >= 0 && i >= bestStart - 3; i--) {
    const parts = lines[i].trim().split(/\s*[,;\t]\s*|\s{2,}/).filter(Boolean);
    if (parts.length === 2 && !parsed[i]) {
      xLabel = parts[0];
      yLabel = parts[1];
      break;
    }
  }

  const skipped = bestStart;
  if (skipped > 0) {
    notes.push(
      `${skipped} ${skipped === 1 ? 'line' : 'lines'} above the numbers ${skipped === 1 ? 'was' : 'were'} not read \u2014 instrument software usually puts the method and settings there. Check that nothing you need is in them.`,
    );
  }
  const after = lines.length - (bestStart + bestLen);
  const trailing = lines.slice(bestStart + bestLen).filter((l) => l.trim()).length;
  if (trailing > 0) {
    notes.push(
      `${trailing} ${trailing === 1 ? 'line' : 'lines'} below the numbers ${trailing === 1 ? 'was' : 'were'} not read.`,
    );
  }
  void after;

  return {
    format: 'columns',
    xLabel,
    yLabel,
    xUnit: unitFromLabel(xLabel),
    yUnit: unitFromLabel(yLabel),
    points,
    notes,
  };
}

function pairOf(line: string): { x: number; y: number } | null {
  const t = line.trim();
  if (!t || /^[#;%]/.test(t)) return null;
  const parts = t.split(/\s*[,;\t]\s*|\s+/).filter(Boolean);
  if (parts.length < 2) return null;
  const x = Number(parts[0].replace(/,(?=\d{3}\b)/g, ''));
  const y = Number(parts[1].replace(/,(?=\d{3}\b)/g, ''));
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

/** "Wavenumber (cm-1)" -> "cm-1". */
function unitFromLabel(label?: string): string | undefined {
  if (!label) return undefined;
  const m = /[([]([^)\]]{1,12})[)\]]\s*$/.exec(label.trim());
  return m ? m[1].trim() : undefined;
}

/** JCAMP writes units as words; give back something a person would type. */
function tidyUnit(raw?: string): string | undefined {
  if (!raw) return undefined;
  const t = raw.trim().toUpperCase();
  const known: Record<string, string> = {
    '1/CM': 'cm-1',
    'CM-1': 'cm-1',
    MICROMETERS: 'µm',
    NANOMETERS: 'nm',
    SECONDS: 's',
    MINUTES: 'min',
    ABSORBANCE: 'AU',
    TRANSMITTANCE: '%T',
    'ARBITRARY UNITS': '',
  };
  return known[t] ?? (t.length <= 8 ? raw.trim() : undefined);
}
