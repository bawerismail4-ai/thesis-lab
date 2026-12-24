// Bringing a reading list in from a reference manager.
//
// Nothing is looked up online: you hand the app a file you exported, or paste
// the bibliography, and it reads it here on the device. Nothing is saved until
// you have seen what it found and pressed Import.

import { useMemo, useRef, useState } from 'react';
import {
  describeMerge,
  detectFormat,
  mergeReference,
  readReferences,
  type ImportResult,
  type ParsedReference,
  type ReferenceFormat,
} from '../calc/references';
import { referenceSections } from '../core/detect';
import { newId } from '../core/id';
import { recordTitle, sortRecords } from '../core/records';
import type { Op } from '../core/vault';
import type { Rec, SectionSchema } from '../core/types';
import { go, href } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { explainError } from '../ui/components';

const FORMATS: { id: ReferenceFormat | 'auto'; name: string }[] = [
  { id: 'auto', name: 'Work it out from the file' },
  { id: 'ris', name: 'RIS (.ris) — Zotero, Mendeley, EndNote' },
  { id: 'bibtex', name: 'BibTeX (.bib)' },
  { id: 'medline', name: 'PubMed / MEDLINE (.nbib)' },
  { id: 'formatted', name: 'A finished bibliography (copied or saved as a page)' },
];

type Fate = 'new' | 'fill' | 'same';

interface Row {
  ref: ParsedReference;
  fate: Fate;
  existing?: Rec;
  changes: string[];
  take: boolean;
}

/** The Library field each piece goes into, where that field exists. */
function toRecordData(ref: ParsedReference, schema: SectionSchema, previous?: Rec['data']): Rec['data'] {
  const data: Rec['data'] = { ...(previous ?? {}) };
  const has = (id: string) => schema.fields.some((f) => f.id === id);
  const put = (id: string, value: string | undefined) => {
    if (!has(id) || !value) return;
    const already = data[id];
    if (already === undefined || already === null || already === '') data[id] = value;
  };
  put('title', ref.title);
  put('authors', ref.authors);
  put('journal', ref.journal);
  put('volume', ref.volume);
  put('pages', ref.pages);
  put('doi', ref.doi);
  put('url', ref.url);
  put('findings', ref.findings);
  put('notes', ref.notes);
  if (has('year') && ref.year && !data.year) {
    const field = schema.fields.find((f) => f.id === 'year');
    data.year = field?.type === 'number' ? Number(ref.year) : ref.year;
  }
  if (has('kind') && ref.kind && !data.kind) {
    const field = schema.fields.find((f) => f.id === 'kind');
    const allowed = field?.options ?? [];
    data.kind = allowed.length && !allowed.includes(ref.kind) ? allowed[allowed.length - 1] : ref.kind;
  }
  if (has('read') && data.read === undefined) {
    const field = schema.fields.find((f) => f.id === 'read');
    data.read = field?.options?.[0] ?? 'To read';
  }
  if (has('tags') && ref.tags?.length) {
    const already = Array.isArray(data.tags) ? (data.tags as string[]) : [];
    data.tags = [...new Set([...already, ...ref.tags])];
  }
  return data;
}

/** Reads a record back out as a reference, so the two can be compared. */
function fromRecord(rec: Rec, schema: SectionSchema): ParsedReference {
  const get = (id: string) => {
    if (!schema.fields.some((f) => f.id === id)) return undefined;
    const v = rec.data[id];
    return v == null || v === '' ? undefined : String(v);
  };
  return {
    title: get('title') ?? recordTitle(rec, schema),
    authors: get('authors'),
    year: get('year'),
    journal: get('journal'),
    volume: get('volume'),
    pages: get('pages'),
    doi: get('doi'),
    url: get('url'),
    kind: get('kind'),
    findings: get('findings'),
    notes: get('notes'),
    tags: Array.isArray(rec.data.tags) ? (rec.data.tags as string[]) : undefined,
  };
}

const keyOf = (r: ParsedReference) => {
  if (r.doi) return `doi:${r.doi.toLowerCase()}`;
  const t = (r.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return t ? `title:${t}|${r.year ?? ''}` : `url:${(r.url ?? '').toLowerCase()}`;
};

export function ImportReferencesPage() {
  const v = useVault();
  const sections = referenceSections(v);
  const [sectionId, setSectionId] = useState(() => sections.find((s) => s.id === 'library')?.id ?? sections[0]?.id ?? '');
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState<ReferenceFormat | 'auto'>('auto');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const schema = sections.find((s) => s.id === sectionId);

  const existing = useMemo(() => {
    const map = new Map<string, Rec>();
    if (!schema) return map;
    for (const rec of sortRecords(v.list(schema.id), schema)) {
      const key = keyOf(fromRecord(rec, schema));
      if (!map.has(key)) map.set(key, rec);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, v, v.getVersion()]);

  const look = (source: string, useFormat?: ReferenceFormat | 'auto') => {
    if (!source.trim()) {
      toast('There is nothing to read yet.', { kind: 'error' });
      return;
    }
    const pick = useFormat ?? format;
    const out = readReferences(source, pick === 'auto' ? undefined : pick);
    setResult(out);
    if (!schema) return;
    const seen = new Set<string>();
    setRows(
      out.references.map((ref) => {
        const key = keyOf(ref);
        const rec = existing.get(key);
        const twiceInFile = seen.has(key);
        seen.add(key);
        if (!rec) return { ref, fate: 'new' as Fate, changes: [], take: !twiceInFile };
        const changes = describeMerge(fromRecord(rec, schema), ref);
        return {
          ref,
          fate: changes.length ? ('fill' as Fate) : ('same' as Fate),
          existing: rec,
          changes,
          take: changes.length > 0,
        };
      }),
    );
  };

  const openFile = async (file: File) => {
    setFileName(file.name);
    const body = await file.text();
    setText(body);
    const byName = /\.ris$/i.test(file.name)
      ? 'ris'
      : /\.bib(tex)?$/i.test(file.name)
        ? 'bibtex'
        : /\.nbib$/i.test(file.name)
          ? 'medline'
          : null;
    const chosen = ((byName ?? detectFormat(body)) || 'formatted') as ReferenceFormat;
    setFormat(chosen);
    look(body, chosen);
  };

  const importChosen = async () => {
    if (!schema) return;
    const taking = rows.filter((r) => r.take);
    if (!taking.length) {
      toast('Nothing is ticked.', { kind: 'error' });
      return;
    }
    setBusy(true);
    try {
      const now = Date.now();
      const ops: Op[] = taking.map((row) => {
        if (row.existing) {
          const merged = mergeReference(fromRecord(row.existing, schema), row.ref);
          return { put: { ...row.existing, data: toRecordData(merged, schema, row.existing.data), updatedAt: now } };
        }
        return {
          put: {
            id: newId(),
            col: schema.id,
            createdAt: now,
            updatedAt: now,
            data: toRecordData(row.ref, schema),
          } as Rec,
        };
      });
      const added = taking.filter((r) => !r.existing).length;
      const filled = taking.length - added;
      await v.apply(
        ops,
        `Imported ${added} reference${added === 1 ? '' : 's'}${filled ? ` and filled in ${filled}` : ''}`,
      );
      toast(`${added} added${filled ? `, ${filled} filled in` : ''}`, { undo: true });
      go(href('s', schema.id));
    } catch (e) {
      toast(explainError(e, 'import these references'), { kind: 'error' });
      setBusy(false);
    }
  };

  if (!schema) {
    return (
      <div>
        <h1>Import references</h1>
        <p className="muted">
          There is no section that holds references yet. Add one with author, title, journal and DOI fields in{' '}
          <a href={href('sections')}>Add / edit sections</a>, then come back.
        </p>
      </div>
    );
  }

  const counts = {
    new: rows.filter((r) => r.fate === 'new').length,
    fill: rows.filter((r) => r.fate === 'fill').length,
    same: rows.filter((r) => r.fate === 'same').length,
  };
  const ticked = rows.filter((r) => r.take).length;

  return (
    <div>
      <h1>Import references</h1>
      <p className="muted">
        Export your references from Zotero, Mendeley, EndNote or PubMed and open the file here. Nothing goes online and
        nothing is saved until you press Import.
      </p>
      <p className="small muted">
        This is how references get into the Library &mdash; the authors, the year, the journal and
        the DOI arrive already correct, which typing them rarely does. For the odd one with no
        file to export, such as an old book chapter, there is still{' '}
        <a href={sectionId ? `#/s/${sectionId}/new` : '#/library'}>a form to fill in by hand</a>.
      </p>

      <div className="card">
        <h2>1. Where to put them</h2>
        {sections.length > 1 ? (
          <label className="field">
            <span className="lbl">Section</span>
            <select aria-label="Section to import into" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="small muted">
            Into <strong>{schema.name}</strong>, which already holds {v.list(schema.id).length} entries.
          </p>
        )}
      </div>

      <div className="card">
        <h2>2. The file</h2>
        <details>
          <summary>How to get it out of Zotero</summary>
          <ol className="small">
            <li>Select the references you want, or right-click the whole collection.</li>
            <li>Choose <strong>Export Items…</strong></li>
            <li>
              Pick <strong>RIS</strong>. That format carries every author, the abstract and the keywords.
            </li>
            <li>Save the file, then open it here.</li>
          </ol>
          <p className="small muted">
            Mendeley and EndNote export RIS the same way. PubMed gives a <code>.nbib</code> file under “Send to →
            Citation manager”. If all you have is the finished bibliography, paste it below — it works, but a printed
            list has already dropped most of the authors behind “et al.”.
          </p>
        </details>
        <div
          className={dragging ? 'banner info' : 'banner'}
          style={{ border: '2px dashed var(--line)', justifyContent: 'center', textAlign: 'center' }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void openFile(f);
          }}
        >
          <div>
            <p style={{ margin: '0 0 0.5rem' }}>Drag the file here, or choose it:</p>
            <input
              ref={fileInput}
              type="file"
              aria-label="Reference file"
              accept=".ris,.bib,.bibtex,.nbib,.txt,.html,.htm,.xml,text/plain,text/html"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void openFile(f);
              }}
            />
          </div>
        </div>
        <label className="field">
          <span className="lbl">…or paste the references here</span>
          <textarea
            aria-label="Paste references"
            rows={6}
            value={text}
            placeholder={'TY  - JOUR\nTI  - …\n\nor a bibliography copied straight off the screen'}
            onChange={(e) => {
              // Typing or pasting replaces whatever file was opened, so work
              // the format out afresh rather than keeping the old one.
              setText(e.target.value);
              setFileName('');
              setFormat('auto');
            }}
          />
        </label>
        <div className="grid two">
          <label className="field">
            <span className="lbl">Format</span>
            <select aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value as ReferenceFormat | 'auto')}>
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <div style={{ alignSelf: 'end' }}>
            <button className="primary" onClick={() => look(text)}>
              See what is in it
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="card">
          <h2>3. What was found{fileName ? ` in ${fileName}` : ''}</h2>
          <div className={result.references.length ? 'banner info' : 'banner warn'}>
            <p style={{ margin: 0 }}>{result.note}</p>
          </div>
          {!result.references.length && (
            <p className="small muted">
              If this was a bibliography copied off a page, try choosing the format by hand above. If it was a file from
              a reference manager, export it again as RIS.
            </p>
          )}
          {rows.length > 0 && (
            <>
              <p className="small muted">
                <strong>{counts.new}</strong> new · <strong>{counts.fill}</strong> already here but missing details ·{' '}
                <strong>{counts.same}</strong> already here with nothing to add. {ticked} ticked.
                <button className="ghost small" onClick={() => setRows(rows.map((r) => ({ ...r, take: r.fate !== 'same' })))}>
                  Tick the useful ones
                </button>
                <button className="ghost small" onClick={() => setRows(rows.map((r) => ({ ...r, take: false })))}>
                  Untick all
                </button>
              </p>
              <table className="data small">
                <thead>
                  <tr>
                    <th />
                    <th>Reference</th>
                    <th>What happens</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Take ${row.ref.title ?? 'entry ' + (i + 1)}`}
                          checked={row.take}
                          onChange={() =>
                            setRows(rows.map((r, j) => (j === i ? { ...r, take: !r.take } : r)))
                          }
                        />
                      </td>
                      <td>
                        <strong>{row.ref.title ?? '(no title)'}</strong>
                        <div className="small muted">
                          {[row.ref.authors, row.ref.year, row.ref.journal, row.ref.volume, row.ref.pages]
                            .filter(Boolean)
                            .join(' · ') || 'no other details'}
                          {row.ref.authorsTruncated && ' · author list shortened to “et al.”'}
                        </div>
                        {row.ref.doi && <div className="small muted">doi {row.ref.doi}</div>}
                        {row.ref.warnings?.map((w) => (
                          <div key={w} className="small" style={{ color: 'var(--danger)' }}>
                            ⚠ {w}
                          </div>
                        ))}
                      </td>
                      <td>
                        {row.fate === 'new' ? (
                          <span className="sig">Added</span>
                        ) : row.fate === 'fill' ? (
                          <>
                            Fills in {row.changes.join(', ')}
                            <div className="small muted">on “{recordTitle(row.existing as Rec, schema)}”</div>
                          </>
                        ) : (
                          <span className="muted">Already there</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="primary" disabled={busy || !ticked} onClick={importChosen}>
                {busy ? 'Importing…' : `📥 Import ${ticked} reference${ticked === 1 ? '' : 's'}`}
              </button>
              <p className="small muted">
                This is one step, so a single undo puts it back. Nothing you have already typed is overwritten: an
                existing entry only has its empty fields filled in.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
