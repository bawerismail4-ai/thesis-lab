// Everything you have written, in formats that will still open in thirty years.
//
// The encrypted backup is the right thing for moving a notebook from phone to
// laptop, but it is only readable by this app. A thesis outlives its software,
// so there has to be a way out that needs nothing at all: a ZIP holding one
// CSV and one JSON file per section, every photograph and attachment in a
// folder, the PDF reports, and a README explaining the layout.
//
// Nothing here is encrypted. That is the point, and it is why the app asks for
// the passcode again before it will make one.
import { zip, type ZipEntry } from './zip';
import { recordTitle, valueText } from '../core/records';
import { findings, isScreening, judgeAll, scaleById } from '../calc/preform';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import { COL_SCHEMA } from '../core/types';
import type { Vault } from '../core/vault';

const utf8 = (s: string) => new TextEncoder().encode(s);

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/**
 * One cell, quoted the way RFC 4180 asks, which is what Excel, Numbers,
 * LibreOffice, R and pandas all read without being told anything.
 *
 * A leading =, +, - or @ makes a spreadsheet treat the text as a formula, so
 * those get an apostrophe in front: the cell still reads the same, but nothing
 * is executed when the file is opened.
 */
export function csvCell(value: string): string {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /["\n\r,]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function csvRows(rows: string[][]): string {
  // A byte-order mark, so Excel on Windows opens UTF-8 without mangling °C.
  return '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** A file or folder name that every operating system will accept. */
export function safeName(name: string, fallback = 'untitled'): string {
  const out = name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .slice(0, 60);
  return out || fallback;
}

/** The columns of a section's table: the fixed ones, then its own fields. */
export function columnsOf(schema: SectionSchema): string[] {
  return ['id', 'created', 'updated', ...schema.fields.map((f) => headingFor(f))];
}

function headingFor(f: FieldDef): string {
  return f.unit ? `${f.label} (${f.unit})` : f.label;
}

/** One section as a table of text, ready to be a CSV. */
export function sectionRows(schema: SectionSchema, recs: Rec[], vault?: Vault): string[][] {
  const head = columnsOf(schema);
  const body = recs.map((r) => [
    r.id,
    new Date(r.createdAt).toISOString(),
    new Date(r.updatedAt).toISOString(),
    ...schema.fields.map((f) => valueText(f, r.data[f.id], vault)),
  ]);
  return [head, ...body];
}

// ---------------------------------------------------------------------------
// The archive
// ---------------------------------------------------------------------------

export interface OpenExportCounts {
  sections: number;
  records: number;
  files: number;
  reports: number;
  /**
   * Small copies the app keeps beside photographs so that lists draw quickly.
   * They are left out of the folder: they hold nothing the photograph does
   * not, and counting them would make the folder look fuller than it is.
   */
  derived?: number;
  /** Section name → how many entries went into its CSV. */
  perSection: { name: string; folder: string; count: number }[];
}

export interface OpenExport {
  bytes: Uint8Array;
  counts: OpenExportCounts;
  /** Anything that could not be put in, said plainly. Empty when all went in. */
  problems: string[];
}

export interface ExtraReport {
  /** File name inside the reports folder, e.g. "Whole thesis.pdf". */
  name: string;
  bytes: Uint8Array;
}

export function readmeText(counts: OpenExportCounts, when: Date): string {
  const lines = [
    'YOUR DATA, IN PLAIN FORMATS',
    '===========================',
    '',
    `Written by Thesis Lab on ${when.toISOString().slice(0, 10)}.`,
    '',
    'This folder is NOT encrypted. Anyone who has it can read everything in',
    'it. Keep it somewhere private, and do not email it to yourself over a',
    'network you do not trust.',
    '',
    'WHAT IS IN HERE',
    '---------------',
    '',
    'sections/<Section name>/entries.csv',
    '    One row per entry, one column per field. Opens in Excel, Numbers,',
    '    LibreOffice, R (read.csv) or Python (pandas.read_csv) with nothing',
    '    installed. Values are written the way the app shows them, so a',
    '    measurement carries its unit in the column heading.',
    '',
    'sections/<Section name>/entries.json',
    '    The same entries, exactly as the app stores them: raw numbers,',
    '    series, compositions, designs and risk tables, with no rounding and',
    '    nothing flattened into text. This is the one to use if you ever want',
    '    to read the data back into a program.',
    '',
    'sections/<Section name>/screening tables/<entry> - <field>.csv',
    '    Each ladder or combination matrix as its own spreadsheet: one row',
    '    per tube, one column per observation, then the go/no-go rule, what',
    '    every grade on the scale means, and which columns were visual',
    '    stand-ins rather than instrument readings. The same table is also in',
    '    entries.csv, but squeezed into a single cell, which no spreadsheet',
    '    can do anything useful with.',
    '',
    'sections/<Section name>/fields.json',
    '    What each field means: its id, its label, its type and its unit.',
    '    Read this next to entries.json to make sense of the columns.',
    '',
    'files/',
    '    Every photograph and attachment, under its own name. The entries',
    '    refer to them by the same file name, and files/index.csv lists which',
    '    entry each one belongs to.',
    '',
    'reports/',
    '    The PDF reports the app can write, as they were at the time.',
    '',
    'WHAT IS IN THE NUMBERS',
    '----------------------',
    '',
    `${counts.sections} sections, ${counts.records} entries, ${counts.files} photographs and attachments, ${counts.reports} reports.`,
    ...(counts.derived
      ? [
          `${counts.derived} small copies that the app keeps beside photographs for drawing lists are not included here: ` +
            'they hold nothing the photographs do not.',
        ]
      : []),
    '',
    ...counts.perSection.filter((s) => s.count > 0).map((s) => `    ${s.count.toString().padStart(6)}  ${s.name}`),
    '',
    'If a number here does not match what the app shows you, something went',
    'wrong: make the export again rather than trusting this copy.',
    '',
    'DATES',
    '-----',
    '',
    'created and updated are ISO 8601 timestamps in UTC (ending in Z). Dates',
    'you typed yourself are kept exactly as you typed them.',
  ];
  return lines.join('\n') + '\n';
}

/**
 * Build the whole archive.
 *
 * `reports` are PDFs the caller has already rendered; nothing is rendered
 * here, so this stays testable without a browser.
 */
export async function openExport(vault: Vault, reports: ExtraReport[] = [], now = new Date()): Promise<OpenExport> {
  const problems: string[] = [];
  const entries: ZipEntry[] = [];
  const schemas = vault
    .schemas()
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));

  // Keep folder names apart even if two sections are called the same thing.
  const used = new Set<string>();
  const folderFor = (s: SectionSchema) => {
    let base = safeName(s.name, s.id);
    if (used.has(base.toLowerCase())) base = `${base} (${s.id})`;
    used.add(base.toLowerCase());
    return base;
  };

  const perSection: OpenExportCounts['perSection'] = [];
  let records = 0;

  for (const schema of schemas) {
    const recs = vault
      .list(schema.id)
      .slice()
      .sort((a, b) => a.createdAt - b.createdAt);
    const folder = folderFor(schema);
    perSection.push({ name: schema.name, folder, count: recs.length });
    records += recs.length;

    entries.push({ path: `sections/${folder}/entries.csv`, bytes: utf8(csvRows(sectionRows(schema, recs, vault))) });
    entries.push({
      path: `sections/${folder}/entries.json`,
      bytes: utf8(
        JSON.stringify(
          recs.map((r) => ({
            id: r.id,
            created: new Date(r.createdAt).toISOString(),
            updated: new Date(r.updatedAt).toISOString(),
            title: recordTitle(r, schema),
            fields: r.data,
          })),
          null,
          2,
        ),
      ),
    });
    // A screening table is a table. Flattening it into one cell of
    // entries.csv keeps nothing back, but nobody can work with it there, so
    // each one also gets its own spreadsheet beside the entries.
    for (const rec of recs) {
      for (const field of schema.fields) {
        if (field.type !== 'screening') continue;
        const value = rec.data[field.id];
        if (!isScreening(value) || value.rows.length === 0) continue;
        const judged = judgeAll(value);
        const head = [
          value.varying || 'Row',
          ...value.columns.map(
            (c) => c.label + (c.unit ? ` (${c.unit})` : '') + (c.surrogate ? ' [visual stand-in]' : ''),
          ),
          'Against the rule',
          'What you saw',
          'Who looked',
        ];
        const body = judged.map((r) => [
          r.label,
          ...value.columns.map((c) => {
            const v = r.obs[c.id];
            if (v === undefined || v === null || v === '') return '';
            if (typeof v === 'boolean') return v ? 'yes' : 'no';
            return String(v);
          }),
          r.verdict === 'norule' ? '' : r.verdict,
          r.note ?? '',
          r.observer ?? '',
        ]);
        const notes: string[][] = [[]];
        notes.push([
          value.rule?.wording
            ? `Go/no-go rule, fixed ${
                value.rule.setAt ? new Date(value.rule.setAt).toISOString().slice(0, 10) : 'date not recorded'
              }: ${value.rule.wording}`
            : 'No go/no-go rule was written down for this screen.',
        ]);
        for (const c of value.columns) {
          if (c.kind === 'grade' && c.scaleId) {
            const scale = scaleById(c.scaleId, value.scales ?? []);
            if (scale) {
              notes.push([`${c.label} uses "${scale.name}". ${scale.provenance}`]);
              for (const l of scale.levels) notes.push([`${c.label} ${l.value}`, l.meaning]);
            }
          }
          if (c.surrogate) {
            notes.push([
              `${c.label} is a visual stand-in, not an instrument reading${
                c.surrogateNote ? `: ${c.surrogateNote}` : ''
              }.`,
            ]);
          }
        }
        notes.push([findings(value).line]);
        const name = safeName(`${recordTitle(rec, schema)} - ${field.label}`, rec.id);
        entries.push({
          path: `sections/${folder}/screening tables/${name}.csv`,
          bytes: utf8(csvRows([head, ...body, ...notes])),
        });
      }
    }

    entries.push({
      path: `sections/${folder}/fields.json`,
      bytes: utf8(
        JSON.stringify(
          {
            id: schema.id,
            name: schema.name,
            description: schema.description ?? '',
            titleField: schema.titleField,
            dateField: schema.dateField ?? null,
            fields: schema.fields,
          },
          null,
          2,
        ),
      ),
    });
  }

  // Photographs and attachments, with a list saying where each one came from.
  const index: string[][] = [['file', 'section', 'entry', 'entry id', 'field', 'original name', 'bytes']];
  const names = new Set<string>();
  let files = 0;
  let derived = 0;
  for (const schema of schemas) {
    for (const rec of vault.list(schema.id)) {
      // Photo and file fields, and also the photographs kept on each row of a
      // screening table: those are the pictures of the tubes a grade by eye
      // was given to, so leaving them out of the open folder would leave the
      // evidence behind while taking the grades.
      const sources: { label: string; refs: unknown }[] = [];
      for (const field of schema.fields) {
        if (field.type === 'photos' || field.type === 'files') {
          sources.push({ label: field.label, refs: rec.data[field.id] });
        } else if (field.type === 'screening') {
          const v = rec.data[field.id];
          if (isScreening(v)) {
            for (const row of v.rows) {
              if ((row.photos?.length ?? 0) > 0) sources.push({ label: `${field.label} - ${row.label}`, refs: row.photos });
            }
          }
        }
      }
      for (const field of sources) {
        const refs = field.refs;
        if (!Array.isArray(refs)) continue;
        for (const ref of refs as { fileId?: string; name?: string; mime?: string; thumbId?: string }[]) {
          if (!ref?.fileId) continue;
          if (ref.thumbId) derived++;
          let name = safeName(ref.name ?? ref.fileId, ref.fileId);
          while (names.has(name.toLowerCase())) {
            const dot = name.lastIndexOf('.');
            name = dot > 0 ? `${name.slice(0, dot)}-${files}${name.slice(dot)}` : `${name}-${files}`;
          }
          names.add(name.toLowerCase());
          try {
            const buf = await vault.getFileBytes(ref.fileId);
            if (!buf) {
              problems.push(`"${ref.name ?? ref.fileId}" in ${schema.name} is no longer on this device, so it is not in the folder.`);
              continue;
            }
            // Photographs are already compressed; squeezing them again only
            // costs time.
            const bytes = new Uint8Array(buf);
            entries.push({ path: `files/${name}`, bytes, store: true });
            index.push([
              name,
              schema.name,
              recordTitle(rec, schema),
              rec.id,
              field.label,
              ref.name ?? '',
              String(bytes.byteLength),
            ]);
            files++;
            // Where the untouched camera picture was kept, it goes in too,
            // beside the stored one: that is the file somebody would want if
            // a photograph were ever questioned. The small copy made for
            // lists is left out, because it holds nothing new.
            const originalId = (ref as { originalId?: string }).originalId;
            if (originalId) {
              const orig = await vault.getFileBytes(originalId);
              if (orig) {
                const dot = name.lastIndexOf('.');
                let oname = dot > 0 ? `${name.slice(0, dot)}-original${name.slice(dot)}` : `${name}-original`;
                while (names.has(oname.toLowerCase())) oname = `${oname}-1`;
                names.add(oname.toLowerCase());
                const obytes = new Uint8Array(orig);
                entries.push({ path: `files/${oname}`, bytes: obytes, store: true });
                index.push([
                  oname,
                  schema.name,
                  recordTitle(rec, schema),
                  rec.id,
                  field.label,
                  `${ref.name ?? ''} (untouched camera picture)`,
                  String(obytes.byteLength),
                ]);
                files++;
              }
            }
          } catch (e) {
            problems.push(`"${ref.name ?? ref.fileId}" in ${schema.name} could not be read: ${(e as Error).message}`);
          }
        }
      }
    }
  }
  if (index.length > 1) entries.push({ path: 'files/index.csv', bytes: utf8(csvRows(index)) });

  for (const r of reports) entries.push({ path: `reports/${safeName(r.name, 'report.pdf')}`, bytes: r.bytes, store: true });

  const counts: OpenExportCounts = {
    sections: schemas.length,
    records,
    files,
    reports: reports.length,
    perSection,
    ...(derived ? { derived } : {}),
  };
  entries.unshift({ path: 'README.txt', bytes: utf8(readmeText(counts, now)) });

  return { bytes: await zip(entries, now), counts, problems };
}

/** The name the file is offered under. */
export function openExportFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `thesis-lab-everything-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.zip`;
}

export { COL_SCHEMA };
