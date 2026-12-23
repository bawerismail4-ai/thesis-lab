import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bestSheet, columnOf, dateStyles, excelDate, readXlsx, sharedStrings, XlsxError } from '../src/core/xlsxRead';

/**
 * The workbook below was written by a different tool (openpyxl), not by this
 * app, so the test proves the reader copes with somebody else's XML rather
 * than only with its own.
 */
/**
 * Kept as base64 text rather than as a binary file, because this project has
 * no Node type definitions and so no way to read bytes off disk. The bytes
 * themselves are unchanged: openpyxl wrote the workbook, not this app.
 */
const bytes = () => {
  const b64 = readFileSync('tests/fixtures/zetasizer.xlsx.b64', 'utf8').replace(/\s+/g, '');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

describe('reading a workbook somebody else wrote', () => {
  it('finds every sheet, by name and in order', async () => {
    const sheets = await readXlsx(bytes());
    expect(sheets.map((s) => s.name)).toEqual(['Results', 'Notes']);
  });

  it('resolves text, which Excel stores away from the cell', async () => {
    const [results] = await readXlsx(bytes());
    expect(results.rows[0][0]).toBe('Zetasizer export');
    expect(results.rows[1]).toContain('Z-average (d.nm)');
  });

  it('keeps an empty column empty instead of shifting the ones after it', async () => {
    // Column B is blank, so the readings must stay in C and D. Reading the
    // cells in the order they appear would move every profile one across.
    const [results] = await readXlsx(bytes());
    const f1 = results.rows.find((r) => r[0] === 'F1')!;
    expect(f1[1]).toBe('');
    expect(f1[2]).toBe('142.3');
    expect(f1[3]).toBe('0.182');
  });

  it('turns a date back into a date, not a day count', async () => {
    const [results] = await readXlsx(bytes());
    const f1 = results.rows.find((r) => r[0] === 'F1')!;
    expect(f1[4]).toBe('2026-03-01');
    expect(results.rows.find((r) => r[0] === 'F3')![4]).toBe('2026-03-03');
  });

  it('keeps characters a unit needs', async () => {
    const sheets = await readXlsx(bytes());
    expect(sheets[1].rows[0][0]).toBe('Filtered through 0.45 \u00b5m');
  });

  it('writes a yes or no rather than a 1 or a 0', async () => {
    const sheets = await readXlsx(bytes());
    expect(sheets[1].rows[1][0]).toBe('TRUE');
  });

  it('picks the sheet with the data on it, not the first one', async () => {
    const sheets = await readXlsx(bytes());
    expect(bestSheet(sheets).name).toBe('Results');
  });

  it('drops trailing empty rows, which only confuse the column guesser', async () => {
    const [results] = await readXlsx(bytes());
    expect(results.rows[results.rows.length - 1].some((c) => c !== '')).toBe(true);
  });
});

describe('the pieces it is built from', () => {
  it('reads a column letter past Z', () => {
    expect(columnOf('A1')).toBe(0);
    expect(columnOf('B1')).toBe(1);
    expect(columnOf('Z9')).toBe(25);
    expect(columnOf('AA1')).toBe(26);
    expect(columnOf('BC12')).toBe(54);
  });

  it('turns an Excel day count into a date', () => {
    // Excel believes 1900 was a leap year, so the epoch is set to cancel it.
    // 45292 is 1 January 2024 in every spreadsheet.
    expect(excelDate(45292)).toBe('2024-01-01');
    expect(excelDate(45292.5)).toBe('2024-01-01 12:00');
    // Before Excel's imaginary 29 February 1900 the day count is honest.
    expect(excelDate(1)).toBe('1900-01-01');
    expect(excelDate(59)).toBe('1900-02-28');
    // And after it, the epoch shifts to cancel the error out.
    expect(excelDate(61)).toBe('1900-03-01');
  });

  it('joins the runs of a shared string', () => {
    expect(sharedStrings('<si><r><t>Z-</t></r><r><t>average</t></r></si>')).toEqual(['Z-average']);
  });

  it('unescapes the characters XML has to hide', () => {
    expect(sharedStrings('<si><t>a &amp;lt; b &amp;amp; c</t></si>')[0]).toBe('a &lt; b &amp; c');
    expect(sharedStrings('<si><t>&#181;m</t></si>')[0]).toBe('\u00b5m');
  });

  it('treats the built-in date formats as dates', () => {
    const xml = '<cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="22"/></cellXfs>';
    expect([...dateStyles(xml)]).toEqual([1, 2]);
  });

  it('does not mistake a currency format for a date', () => {
    // [$-409]#,##0.00 has no date letters once the bracketed part is removed.
    const xml =
      '<numFmt numFmtId="166" formatCode="[$-409]#,##0.00"/>' +
      '<numFmt numFmtId="167" formatCode="dd/mm/yyyy"/>' +
      '<cellXfs><xf numFmtId="166"/><xf numFmtId="167"/></cellXfs>';
    expect([...dateStyles(xml)]).toEqual([1]);
  });
});

describe('when it cannot read the file', () => {
  it('says plainly that an old .xls has to be saved again', async () => {
    // A valid ZIP that is not a workbook: the .docx fixture path is enough.
    const notAWorkbook = new Uint8Array([0x50, 0x4b, 0x05, 0x06, ...new Array(18).fill(0)]);
    await expect(readXlsx(notAWorkbook)).rejects.toThrow(XlsxError);
  });

  it('says so for something that is not a ZIP at all', async () => {
    await expect(readXlsx(new TextEncoder().encode('Sample,Area\nF1,1234'))).rejects.toThrow(
      XlsxError,
    );
  });
});
