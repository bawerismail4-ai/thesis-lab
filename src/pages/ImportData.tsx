import { useEffect, useMemo, useState } from 'react';
import { readTable, type TableShape } from '../calc/table';
import {
  INSTRUMENTS,
  fits,
  guessMapping,
  instrumentById,
  plainFields,
  seriesFields,

  type Mapping,
  type Target,
} from '../core/instruments';
import {
  applyImport,
  forgetMapping,
  planImport,
  provenance,
  rememberMapping,
  savedMapping,
  type ImportPlan,
} from '../core/importing';
import type { SectionSchema } from '../core/types';
import { Empty } from '../ui/components';
import { bestSheet, readXlsx, XlsxError } from '../core/xlsxRead';
import { pickFile } from '../ui/files';
import { go, href, useRoute } from '../ui/router';
import { toast, useVault, vault } from '../ui/store';
import { ValueChecks, useChecker } from '../ui/checks';
import type { Check } from '../core/checking';
import { Icon } from '../ui/Icon';
import { isJcamp, readSpectrum, SpectrumError } from '../calc/spectra';

// Reading a file an instrument wrote, or a block of cells from Excel, and
// putting the numbers where they belong — asking first, and only once per
// instrument.

const KEY = (t: Target): string =>
  t.kind === 'ignore' || t.kind === 'title' ? t.kind : `${t.kind}:${t.field}`;

function targetFromKey(key: string): Target {
  if (key === 'ignore' || key === 'title') return { kind: key } as Target;
  const [kind, field] = key.split(':');
  return { kind, field } as Target;
}

function TargetPicker({
  schema,
  value,
  onChange,
  id,
}: {
  schema: SectionSchema;
  value: Target;
  onChange: (t: Target) => void;
  id: string;
}) {
  const series = seriesFields(schema);
  const plain = plainFields(schema);
  return (
    <select id={id} value={KEY(value)} onChange={(e) => onChange(targetFromKey(e.target.value))}>
      <option value="ignore">— skip this column —</option>
      <option value="title">Names the entry</option>
      {series.map((f) => (
        <optgroup key={f.id} label={f.label}>
          <option value={`time:${f.id}`}>
            {f.xLabel ?? 'Time'}
            {f.xUnit ? ` (${f.xUnit})` : ''} — the row
          </option>
          <option value={`value:${f.id}`}>A reading{f.unit ? ` (${f.unit})` : ''}</option>
        </optgroup>
      ))}
      {plain.length > 0 && (
        <optgroup label="One value for the whole entry">
          {plain.map((f) => (
            <option key={f.id} value={`field:${f.id}`}>
              {f.label}
              {f.unit ? ` (${f.unit})` : ''}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

export function ImportDataPage() {
  // What a spectrum reader wants the student to know: how many points were
  // read, and anything that looked wrong. Never swallowed silently.
  const [spectrumNotes, setSpectrumNotes] = useState<string[]>([]);
  const v = useVault();
  const { query } = useRoute();
  const sections = v.schemas().filter((s) => !s.id.startsWith('_'));
  const [sectionId, setSectionId] = useState(query.get('section') ?? '');
  const [instrumentId, setInstrumentId] = useState(query.get('instrument') ?? '');
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [remembered, setRemembered] = useState(false);
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [update, setUpdate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const schema = sections.find((s) => s.id === sectionId);
  const blank: SectionSchema = { id: '', name: '', icon: '', titleField: '', order: 0, fields: [] };
  const check = useChecker(vault, schema ?? blank);
  const instrument = instrumentById(instrumentId || 'other');
  const table: TableShape | null = useMemo(() => (text.trim() ? readTable(text) : null), [text]);

  // Guess the columns, or take the arrangement saved for this instrument.
  useEffect(() => {
    if (!table || !schema) {
      setMapping(null);
      return;
    }
    const saved = savedMapping(vault, instrument.id, schema.id);
    if (fits(saved, table.header)) {
      setMapping(saved!.mapping);
      setRemembered(true);
    } else {
      setMapping(guessMapping({ header: table.header, body: table.body, schema, instrument }));
      setRemembered(false);
    }
    setSkip(new Set());
  }, [table, schema, instrument.id]);

  const plan: ImportPlan | null = useMemo(() => {
    if (!table || !schema || !mapping) return null;
    return planImport({
      header: table.header,
      body: table.body,
      mapping,
      schema,
      existing: v.list(schema.id),
      fallbackTitle: fileName.replace(/\.[a-z0-9]+$/i, '') || 'Imported data',
    });
  }, [table, schema, mapping, v, fileName]);

  const openFile = async () => {
    const [f] = await pickFile(
      '.csv,.tsv,.txt,.xlsx,.xlsm,.jdx,.dx,.jcm,.asc,.prn,.dat,text/csv,text/plain',
    );
    if (!f) return;

    // An Excel workbook is a ZIP of XML, so it is read here rather than sent
    // back to be saved as CSV first - which cannot be done on a phone at all,
    // and is where half of this app is used.
    if (/\.(xlsx|xlsm)$/i.test(f.name)) {
      try {
        const sheets = await readXlsx(new Uint8Array(await f.arrayBuffer()));
        const sheet = bestSheet(sheets);
        setFileName(sheets.length > 1 ? `${f.name} \u2014 ${sheet.name}` : f.name);
        setText(sheet.rows.map((r) => r.join('\t')).join('\n'));
        setSpectrumNotes(
          sheets.length > 1
            ? [
                `This workbook has ${sheets.length} sheets. The one with the most filled rows ` +
                  `(\u201c${sheet.name}\u201d) was opened. To use another, open it in Excel and ` +
                  `copy the cells into the box below.`,
              ]
            : [],
        );
      } catch (err) {
        toast(err instanceof XlsxError ? err.message : String(err), { kind: 'error' });
      }
      return;
    }

    if (/\.xls$/i.test(f.name)) {
      toast(
        'This is an .xls from an older Excel, which is a different format. Open it and use ' +
          'File \u2192 Save As \u2192 Excel Workbook (.xlsx) or CSV, and it will read.',
        { kind: 'error' },
      );
      return;
    }

    const raw = await f.text();
    setFileName(f.name);
    setSpectrumNotes([]);

    // A spectrum from an FTIR or UV instrument is not a spreadsheet: it is a
    // JCAMP-DX file, or two columns under a block of instrument settings.
    // Turn either into the two named columns the rest of this screen expects,
    // so the student maps them once like any other file.
    if (isJcamp(raw) || /\.(jdx|dx|jcm|asc|prn|dat)$/i.test(f.name)) {
      try {
        const spec = readSpectrum(raw, f.name);
        const x = `${spec.xLabel ?? 'x'}${spec.xUnit ? ` (${spec.xUnit})` : ''}`;
        const y = `${spec.yLabel ?? 'y'}${spec.yUnit ? ` (${spec.yUnit})` : ''}`;
        setText(
          [`${x}\t${y}`, ...spec.points.map((p) => `${p.x}\t${p.y}`)].join('\n'),
        );
        setSpectrumNotes([
          `Read ${spec.points.length} points${spec.title ? ` from \u201c${spec.title}\u201d` : ''}${spec.kind ? ` (${spec.kind.toLowerCase()})` : ''}.`,
          ...spec.notes,
        ]);
        return;
      } catch (err) {
        toast(err instanceof SpectrumError ? err.message : String(err), { kind: 'error' });
        return;
      }
    }

    setText(raw);
  };

  const save = async () => {
    if (!schema || !plan || !mapping || !table) return;
    setBusy(true);
    try {
      const source = provenance(fileName, instrument.name, Date.now(), plan.rows);
      const res = await applyImport(vault, schema, plan, source, { skip, update });
      await rememberMapping(vault, {
        instrument: instrument.id,
        section: schema.id,
        header: table.header,
        mapping,
        savedAt: Date.now(),
      });
      setDone(
        `${res.created} new ${res.created === 1 ? 'entry' : 'entries'}` +
          (res.updated ? `, ${res.updated} updated` : '') +
          (res.skipped ? `, ${res.skipped} left out` : '') +
          `. The column arrangement was remembered for ${instrument.name}.`,
      );
      toast('Saved. You can undo this from Changes & undo.');
    } catch (e) {
      toast(`Could not save: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (!sections.length) return <Empty>There are no sections to import into yet.</Empty>;

  if (done && schema) {
    return (
      <div>
        <div className="card">
          <div className="banner info">
            <div>{done}</div>
          </div>
          <div className="row">
            <a className="btn primary" href={href('s', schema.id)}>
              Open <Icon glyph={schema.icon} label={schema.name} /> {schema.name}
            </a>
            <button
              onClick={() => {
                setDone(null);
                setText('');
                setFileName('');
              }}
            >
              Import another file
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="muted">
        Open the Excel workbook or the file your instrument wrote, or paste a block of cells. The
        app shows you where every column will land before anything is saved, and remembers the
        arrangement for next time.
      </p>
      <p className="muted">
        Bringing in a whole set of finished entries at once &mdash; across several sections, grids
        included &mdash; rather than one table of columns?{' '}
        <a href={href('import-records')}>Bring in a record file</a> instead.
      </p>

      <div className="card">
        <h2>1. Where should the numbers go?</h2>
        <label className="field">
          <span className="lbl">Section</span>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
            <option value="">— choose a section —</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                <Icon glyph={s.icon} label={s.name} /> {s.name}
              </option>
            ))}
          </select>
        </label>
        <span className="lbl">Which machine wrote it?</span>
        <div className="row">
          {INSTRUMENTS.map((i) => (
            <button
              key={i.id}
              type="button"
              className={i.id === instrument.id && instrumentId ? 'primary' : ''}
              onClick={() => setInstrumentId(i.id)}
            >
              {i.icon} {i.name}
            </button>
          ))}
        </div>
        {instrumentId && <p className="small muted">{instrument.blurb}</p>}
      </div>

      {schema && instrumentId && (
        <div className="card">
          <h2>2. The data</h2>
          <div className="row">
            <button onClick={openFile}>Open a file from the instrument…</button>
            {fileName && <span className="small muted">{fileName}</span>}
          </div>
          <p className="small muted">
            Excel workbooks (.xlsx, .xlsm) read on the device, with no need to save them as CSV
            first \u2014 which matters on a phone, where you cannot. Also CSV and TSV, and the files
            an FTIR or UV instrument writes: JCAMP-DX (.jdx, .dx, .jcm) and two columns of numbers
            under whatever settings the software printed above them (.asc, .prn, .dat, .txt).
            Files in a maker\u2019s own binary format \u2014 .spa, .spc, OPUS, an Agilent .D folder,
            a Netzsch DSC file, and the older .xls \u2014 cannot be read; export ASCII, CSV, .xlsx
            or JCAMP-DX from that program instead.
          </p>
          {spectrumNotes.length > 0 && (
            <div className={spectrumNotes.length > 1 ? 'banner warn' : 'banner info'} role="status">
              <div>
                <strong>What was read</strong>
                <ul style={{ margin: '0.3rem 0 0' }}>
                  {spectrumNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <label className="field">
            <span className="lbl">…or paste the cells here</span>
            <textarea
              rows={6}
              spellCheck={false}
              placeholder={'Time (h)\tVessel 1\tVessel 2\n0.5\t12.4\t11.9'}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setFileName('');
              }}
            />
            <span className="help">
              In Excel: select the cells, copy, and paste here. Or use the button above to open the
              .xlsx itself, which saves the copying.
            </span>
          </label>
          {table && (
            <p className="small">
              Read <strong>{table.body.length} rows</strong> and <strong>{table.header.length} columns</strong>.
              {table.preamble.length > 0 && ` ${table.preamble.length} line(s) of machine notes above the table were skipped.`}
            </p>
          )}
        </div>
      )}

      {schema && table && mapping && (
        <div className="card">
          <h2>3. Check the columns</h2>
          {remembered ? (
            <div className="banner info">
              <div>
                This is the arrangement you set last time for {instrument.name}. Change anything that is different
                today.
              </div>
              <button
                onClick={async () => {
                  await forgetMapping(vault, instrument.id, schema.id);
                  setMapping(guessMapping({ header: table.header, body: table.body, schema, instrument }));
                  setRemembered(false);
                  toast('Forgotten. Guessing again.');
                }}
              >
                Forget it and guess again
              </button>
            </div>
          ) : (
            <p className="small muted">
              This is the app’s guess. Put right whatever is wrong — it is remembered when you save.
            </p>
          )}
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>First values</th>
                  <th>Goes to</th>
                </tr>
              </thead>
              <tbody>
                {table.header.map((h, i) => (
                  <tr key={i} className={mapping[i].kind === 'ignore' ? 'muted' : ''}>
                    <td>
                      <label htmlFor={`col-${i}`}>{h || `Column ${i + 1}`}</label>
                    </td>
                    <td className="small">{table.body.slice(0, 3).map((r) => r[i] || '–').join(', ')}</td>
                    <td>
                      <TargetPicker
                        id={`col-${i}`}
                        schema={schema}
                        value={mapping[i]}
                        onChange={(t) => setMapping(mapping.map((x, k) => (k === i ? t : x)))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {schema && plan && (
        <div className="card">
          <h2>4. What will be saved</h2>
          {plan.entries.length === 0 && <p>Nothing yet — no column has been given a job.</p>}
          {plan.problems.length > 0 && (
            <div className="banner warn">
              <div>
                {plan.problems.length} cell{plan.problems.length > 1 ? 's' : ''} could not be read as a number and
                {plan.problems.length > 1 ? ' were' : ' was'} left empty, not turned into zero:
                <ul className="small">
                  {plan.problems.slice(0, 6).map((p, i) => (
                    <li key={i}>
                      row {p.row}, {p.column}: “{p.text}”
                    </li>
                  ))}
                  {plan.problems.length > 6 && <li>… and {plan.problems.length - 6} more.</li>}
                </ul>
              </div>
            </div>
          )}
          {plan.entries.map((e) => (
            <div key={e.title} className="merge-item">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!skip.has(e.title)}
                  onChange={(ev) => {
                    const next = new Set(skip);
                    if (ev.target.checked) next.delete(e.title);
                    else next.add(e.title);
                    setSkip(next);
                  }}
                />
                <span>
                  <strong>{e.title || 'Untitled entry'}</strong>{' '}
                  <span className="small muted">
                    · {e.rows} row{e.rows > 1 ? 's' : ''}
                    {Object.entries(e.series).map(([k, s]) => {
                      const f = schema.fields.find((x) => x.id === k);
                      return ` · ${s.length} points into ${f?.label ?? k}`;
                    })}
                    {Object.keys(e.fields).length > 0 &&
                      ` · ${Object.entries(e.fields)
                        .map(([k, val]) => `${schema.fields.find((x) => x.id === k)?.label ?? k} = ${String(val)}`)
                        .join(', ')}`}
                  </span>
                </span>
              </label>
              {e.existing && (
                <p className="small">
                  An entry called “{e.title}” already exists.{' '}
                  {update ? 'Its values will be updated.' : 'A second one will be made.'}
                </p>
              )}
              {e.notes.map((n, i) => (
                <p key={i} className="small muted">
                  ⚠ {n}
                </p>
              ))}
              <ValueChecks
                checks={Object.entries({ ...e.fields, ...e.series }).flatMap(([k, val]) => {
                  const f = schema.fields.find((x) => x.id === k);
                  return f ? check(f, val) : ([] as Check[]);
                })}
              />
            </div>
          ))}
          {plan.entries.some((e) => e.existing) && (
            <label className="check">
              <input type="checkbox" checked={update} onChange={(e) => setUpdate(e.target.checked)} />
              <span className="small">Add to entries that already have this name, instead of making new ones</span>
            </label>
          )}
          {plan.ignored.length > 0 && <p className="small muted">Skipped columns: {plan.ignored.join(', ')}.</p>}
          <div className="row">
            <button className="primary" disabled={busy || !plan.entries.length} onClick={save}>
              {busy ? 'Saving…' : `Save ${plan.entries.length - skip.size} ${plan.entries.length - skip.size === 1 ? 'entry' : 'entries'}`}
            </button>
            <button onClick={() => go(href('s', schema.id))}>Cancel</button>
          </div>
          <p className="small muted">
            Every entry keeps a line saying which file it came from and when. Nothing is overwritten without being
            listed above, and the whole import can be undone from Changes &amp; undo.
          </p>
        </div>
      )}
    </div>
  );
}
