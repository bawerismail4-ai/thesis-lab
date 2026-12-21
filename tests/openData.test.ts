import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { readZip } from './unzip';
import {
  csvCell,
  csvRows,
  openExport,
  openExportFileName,
  readmeText,
  safeName,
  sectionRows,
} from '../src/export/openData';

const IT = 1000;
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`open-${++n}`));
const text = (b: Uint8Array) => new TextDecoder().decode(b);

/** Read a CSV back the way a spreadsheet does, quotes and all. */
function parseCsv(s: string): string[][] {
  const body = s.startsWith('\ufeff') ? s.slice(1) : s;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\r' && body[i + 1] === '\n') {
      row.push(cell); cell = ''; rows.push(row); row = []; i++;
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// ---------------------------------------------------------------------------
// The pieces
// ---------------------------------------------------------------------------

describe('writing a CSV a spreadsheet will read', () => {
  it('quotes what has to be quoted and leaves the rest alone', () => {
    expect(csvCell('Gelation')).toBe('Gelation');
    expect(csvCell('32.4')).toBe('32.4');
    expect(csvCell('F3, F4')).toBe('"F3, F4"');
    expect(csvCell('she said "gel"')).toBe('"she said ""gel"""');
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"');
  });

  it('never lets a cell become a spreadsheet formula', () => {
    // A cell starting with = or + or - or @ is run as a formula by Excel and
    // by Sheets. Text that looks like one is kept as text.
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+44 7700 900000')).toBe("'+44 7700 900000");
    expect(csvCell('@everyone')).toBe("'@everyone");
    expect(csvCell('=HYPERLINK("http://x","go")')).toBe('"\'=HYPERLINK(""http://x"",""go"")"');
    // A plain negative number is still a formula start, so it is quoted too,
    // and still reads as the same text.
    expect(csvCell('-3.2')).toBe("'-3.2");
  });

  it('starts the file with a byte-order mark so Excel keeps the °C', () => {
    const out = csvRows([['Temperature (°C)'], ['32.4']]);
    expect(out.startsWith('\ufeff')).toBe(true);
    expect(out).toContain('°C');
    expect(out.endsWith('\r\n')).toBe(true);
  });

  it('turns a name into something every computer will accept', () => {
    expect(safeName('In vitro / in vivo')).toBe('In vitro - in vivo');
    expect(safeName('batch: F3?')).toBe('batch- F3-');
    expect(safeName('   ')).toBe('untitled');
    expect(safeName('x'.repeat(200)).length).toBe(60);
    expect(safeName('trailing dot.')).toBe('trailing dot');
  });
});

describe('a section as a table', () => {
  it('puts the fixed columns first and then the fields, with their units', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    const schema = v.schema('notebook')!;
    await v.create('notebook', { title: 'Gelation of F3' });
    const rows = sectionRows(schema, v.list('notebook'), v);
    expect(rows[0].slice(0, 3)).toEqual(['id', 'created', 'updated']);
    expect(rows[0].length).toBe(3 + schema.fields.length);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain('Gelation of F3');
    expect(rows[1][1]).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });
});

// ---------------------------------------------------------------------------
// The whole archive, read back the way an unzipper reads it
// ---------------------------------------------------------------------------

describe('the ZIP of everything', () => {
  async function notebookWithWork() {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    await v.create('notebook', { title: 'Gelation of F3', entry: 'Gelled at 32–34 °C, "tube inversion"' });
    await v.create('notebook', { title: 'Gelation of F4' });
    await v.create('notebook', { title: 'Viscosity, F3 vs F4' });
    return v;
  }

  it('round-trips: every file comes back out whole, and the counts match', async () => {
    const v = await notebookWithWork();
    const res = await openExport(v);
    const files = readZip(res.bytes); // this also checks every CRC and length

    const paths = files.map((f) => f.path);
    expect(paths).toContain('README.txt');
    expect(paths.some((p) => p.endsWith('/entries.csv'))).toBe(true);
    expect(paths.some((p) => p.endsWith('/entries.json'))).toBe(true);
    expect(paths.some((p) => p.endsWith('/fields.json'))).toBe(true);

    // One folder per section, and the counts in the README are the real ones.
    expect(res.counts.sections).toBe(v.schemas().length);
    expect(res.counts.records).toBe(v.allUserRecords().length);
    expect(res.problems).toEqual([]);

    const csvPaths = paths.filter((p) => p.endsWith('/entries.csv'));
    expect(csvPaths).toHaveLength(res.counts.sections);

    // Every entry in the app is in exactly one CSV, once.
    let rowsInAll = 0;
    for (const f of files.filter((x) => x.path.endsWith('/entries.csv'))) {
      const rows = parseCsv(text(f.body));
      rowsInAll += rows.length - 1; // less the heading
    }
    expect(rowsInAll).toBe(v.allUserRecords().length);
  });

  it('writes the entries so a spreadsheet reads them back unchanged', async () => {
    const v = await notebookWithWork();
    const res = await openExport(v);
    const files = readZip(res.bytes);
    const notebook = files.find((f) => f.path.endsWith('/entries.csv') && text(f.body).includes('Gelation of F3'))!;
    const rows = parseCsv(text(notebook.body));
    expect(rows[0][0]).toBe('id');
    expect(rows).toHaveLength(4);
    const titles = rows.slice(1).map((r) => r[3]);
    expect(titles.sort()).toEqual(['Gelation of F3', 'Gelation of F4', 'Viscosity, F3 vs F4']);
    // The comma inside a title survived, and so did the quotation marks.
    expect(rows.some((r) => r.some((c) => c.includes('"tube inversion"')))).toBe(true);
  });

  it('writes the raw values in JSON, not the rounded text', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    const schema = v.schema('preformulation') ?? v.schemas()[0];
    const numField = schema.fields.find((f) => f.type === 'number');
    const data: Record<string, unknown> = { [schema.titleField]: 'A measurement' };
    if (numField) data[numField.id] = 32.456789;
    await v.create(schema.id, data as never);

    const res = await openExport(v);
    const files = readZip(res.bytes);
    const json = files.find((f) => f.path.endsWith('/entries.json') && text(f.body).includes('A measurement'))!;
    const parsed = JSON.parse(text(json.body)) as { id: string; title: string; fields: Record<string, unknown> }[];
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe('A measurement');
    if (numField) expect(parsed[0].fields[numField.id]).toBe(32.456789);

    // And the field list next to it explains what the ids mean.
    const fieldsFile = files.find((f) => f.path === json.path.replace('entries.json', 'fields.json'))!;
    const meta = JSON.parse(text(fieldsFile.body)) as { id: string; fields: { id: string; label: string }[] };
    expect(meta.id).toBe(schema.id);
    expect(meta.fields.length).toBe(schema.fields.length);
  });

  it('puts photographs in a folder with a list of where each came from', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    const schema = v.schemas().find((s) => s.fields.some((f) => f.type === 'photos'))!;
    const field = schema.fields.find((f) => f.type === 'photos')!;
    const bytes = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4]);
    const ref = await v.putFile(bytes, 'gel F3.png', 'image/png');
    await v.create(schema.id, { [schema.titleField]: 'With a photo', [field.id]: [ref] } as never);

    const res = await openExport(v);
    expect(res.counts.files).toBe(1);
    const files = readZip(res.bytes);
    const photo = files.find((f) => f.path === 'files/gel F3.png')!;
    expect(photo).toBeTruthy();
    expect([...photo.body]).toEqual([...bytes]);
    // Photographs are stored whole, not squeezed again.
    expect(photo.method).toBe(0);

    const index = parseCsv(text(files.find((f) => f.path === 'files/index.csv')!.body));
    expect(index[0]).toEqual(['file', 'section', 'entry', 'entry id', 'field', 'original name', 'bytes']);
    expect(index[1][0]).toBe('gel F3.png');
    expect(index[1][1]).toBe(schema.name);
    expect(index[1][2]).toBe('With a photo');
    expect(index[1][6]).toBe('8');
  });

  it('says so plainly when a photograph is no longer on the device', async () => {
    const v = freshVault();
    await v.setup('a passphrase of several words', IT);
    const schema = v.schemas().find((s) => s.fields.some((f) => f.type === 'photos'))!;
    const field = schema.fields.find((f) => f.type === 'photos')!;
    await v.create(schema.id, {
      [schema.titleField]: 'Points at nothing',
      [field.id]: [{ fileId: 'f-gone', name: 'lost.png', mime: 'image/png', size: 1 }],
    } as never);

    const res = await openExport(v);
    expect(res.counts.files).toBe(0);
    expect(res.problems).toHaveLength(1);
    expect(res.problems[0]).toMatch(/lost\.png/);
    expect(res.problems[0]).toMatch(/no longer on this device/);
  });

  it('carries the PDF reports through byte for byte', async () => {
    const v = await notebookWithWork();
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 10, 10, 9, 9]);
    const res = await openExport(v, [{ name: 'Whole thesis.pdf', bytes: pdf }]);
    expect(res.counts.reports).toBe(1);
    const files = readZip(res.bytes);
    const out = files.find((f) => f.path === 'reports/Whole thesis.pdf')!;
    expect([...out.body]).toEqual([...pdf]);
  });

  it('explains the layout, and the numbers it gives are the real ones', async () => {
    const v = await notebookWithWork();
    const res = await openExport(v);
    const files = readZip(res.bytes);
    const readme = text(files.find((f) => f.path === 'README.txt')!.body);
    expect(readme).toMatch(/NOT encrypted/);
    expect(readme).toContain('entries.csv');
    expect(readme).toContain('entries.json');
    expect(readme).toContain('fields.json');
    expect(readme).toContain('files/');
    expect(readme).toContain('reports/');
    expect(readme).toContain(`${res.counts.records} entries`);
    expect(readme).toContain('3  Lab notebook');
  });

  it('keeps two sections of the same name apart', () => {
    const counts = {
      sections: 2,
      records: 0,
      files: 0,
      reports: 0,
      perSection: [
        { name: 'Notes', folder: 'Notes', count: 1 },
        { name: 'Notes', folder: 'Notes (notes2)', count: 2 },
      ],
    };
    const readme = readmeText(counts, new Date(Date.UTC(2026, 10, 20)));
    expect(readme).toContain('2026-11-20');
    expect(readme).toContain('1  Notes');
    expect(readme).toContain('2  Notes');
  });

  it('is named by the day it was made', () => {
    expect(openExportFileName(new Date(2026, 1, 3))).toBe('thesis-lab-everything-2026-02-03.zip');
  });
});
