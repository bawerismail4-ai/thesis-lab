import { useMemo, useState } from 'react';
import { STYLE_NAMES, type CitationStyle } from '../calc/citations';
import { buildThesis, chapterText, chapterWords, problemText, wordCount, type BuiltThesis } from '../calc/thesis';
import {
  FIGURE_KEY,
  allPhotos,
  chapterInputs,
  chapterSources,
  libraryEntries,
  tableChoices,
  type SavedAttachments,
} from '../core/thesisSource';
import { DEFAULT_FONT, SPACING_WORDS, docxName, type Picture, type Spacing } from '../export/docx';
import { Empty, Modal } from '../ui/components';
import { saveFile, formatBytes } from '../ui/files';
import { href } from '../ui/router';
import { toast, useVault, vault } from '../ui/store';
import { figureSources } from '../core/figureSources';
import { svgFor } from './Figures';
import { svgToPng } from '../export/raster';

const FONTS = [DEFAULT_FONT, 'Times New Roman', 'Calibri', 'Cambria', 'Arial', 'Georgia'];

export function ThesisPage() {
  const v = useVault();
  const sources = useMemo(() => chapterSources(v), [v, v.getVersion()]);
  const library = useMemo(() => libraryEntries(v), [v, v.getVersion()]);
  const photos = useMemo(() => allPhotos(v), [v, v.getVersion()]);
  // Charts the recorded readings can draw. They are offered beside the
  // photographs, under ids prefixed "chart:", so that nothing about how a
  // photograph is chosen or stored had to change to make room for them.
  const charts = useMemo(() => figureSources(v), [v, v.getVersion()]);
  const tables = useMemo(() => tableChoices(v), [v, v.getVersion()]);

  const [style, setStyle] = useState<CitationStyle>('vancouver');
  const [font, setFont] = useState(DEFAULT_FONT);
  const [size, setSize] = useState(12);
  const [spacing, setSpacing] = useState<Spacing>('double');
  const [lists, setLists] = useState(true);
  const [refs, setRefs] = useState(true);
  const [breaks, setBreaks] = useState(true);
  const [left, setLeft] = useState<string[]>([]); // chapters taken out
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<BuiltThesis | null>(null);

  const chosen = sources.filter((s) => !left.includes(s.rec.id));

  // Every chapter, whether or not it is going into this file, so the word
  // counts beside the ticks are counted the same way as the total below them.
  const everything = useMemo(
    () => buildThesis(chapterInputs(sources, v), library, style),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sources, library, style, v.getVersion()],
  );

  const built = useMemo(
    () => buildThesis(chapterInputs(chosen, v), library, style),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chosen.map((c) => c.rec.id).join(','), library, style, v.getVersion()],
  );

  if (!sources.length) {
    return (
      <Empty>
        No chapters yet.
        <br />
        <span className="small">
          Write them in <a href={href('s', 'writing')}>Thesis writing</a> first: a chapter number, a title, and your
          draft. Then come back here to make the Word file.
        </span>
      </Empty>
    );
  }

  const save = async (caption: string, rec: (typeof sources)[number], pick: { fileId?: string; mime?: string; recordId?: string; fieldId?: string } | null) => {
    const saved: SavedAttachments = { ...rec.saved };
    if (pick) saved[caption] = pick;
    else delete saved[caption];
    await vault.update(rec.rec, { ...rec.rec.data, [FIGURE_KEY]: saved as never }, 'Chose what goes with a caption');
  };

  const create = async () => {
    setBusy(true);
    try {
      const { buildDocx } = await import('../export/docx');
      const wanted = new Set<string>();
      for (const chapter of built.chapters) {
        for (const block of chapter.blocks) if (block.kind === 'figure' && block.fileId) wanted.add(block.fileId);
      }
      const pictures: Picture[] = [];
      for (const fileId of wanted) {
        if (fileId.startsWith('chart:')) {
          // Drawn now, from the readings as they stand, so the figure in the
          // Word file cannot be an old picture of corrected data.
          const src = charts.find((c) => c.id === fileId.slice('chart:'.length));
          if (!src) continue;
          const svg = svgFor(src);
          if (!svg) continue;
          const blob = await svgToPng(svg);
          pictures.push({ fileId, bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png' });
          continue;
        }
        const bytes = await vault.getFileBytes(fileId);
        if (bytes) pictures.push({ fileId, bytes: new Uint8Array(bytes), mime: photos.find((p) => p.fileId === fileId)?.mime });
      }
      const s = v.settings();
      const bytes = await buildDocx({
        built,
        title: s.thesisTitle,
        author: [s.author, s.institution].filter(Boolean).join(' · '),
        pictures,
        font,
        fontSize: size,
        spacing,
        lists,
        references: refs,
        pageBreaks: breaks,
      });
      const name = docxName(s.thesisTitle || 'Thesis');
      await saveFile(
        new Blob([bytes as unknown as BlobPart], {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        }),
        name,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      toast(`Word file ready: ${name} (${formatBytes(bytes.length)})`);
    } catch (e) {
      toast(`Could not make the Word file: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const words = wordCount(built);

  return (
    <div>
      <h1>Thesis builder (Word)</h1>
      <p className="small muted">
        Turns your chapters into one <strong>.docx</strong> you can open in Word: numbered figures and tables, your
        citations put in the text, and the reference list at the end. The file is made on this device.
      </p>

      <div className="card">
        <h2>Chapters</h2>
        {sources.map((s) => {
          const out = left.includes(s.rec.id);
          return (
            <label className="check" key={s.rec.id}>
              <input
                type="checkbox"
                checked={!out}
                onChange={(e) => setLeft((old) => (e.target.checked ? old.filter((id) => id !== s.rec.id) : [...old, s.rec.id]))}
              />
              <span>
                {s.number != null ? <strong>{s.number}. </strong> : null}
                {s.title}{' '}
                <span className="small muted">
                  {s.draft.trim()
                    ? `${chapterWords(everything.chapters.find((c) => c.id === s.rec.id) ?? { blocks: [] } as never)} words`
                    : 'nothing written yet'}
                </span>
              </span>
            </label>
          );
        })}
        <p className="small muted">
          {built.chapters.length} chapter{built.chapters.length === 1 ? '' : 's'}, about {words} words,{' '}
          {built.figures.length} figure{built.figures.length === 1 ? '' : 's'}, {built.tables.length} table
          {built.tables.length === 1 ? '' : 's'}, {built.references.length} reference
          {built.references.length === 1 ? '' : 's'} cited.
        </p>
      </div>

      <div className="card">
        <h2>How to write in your draft</h2>
        <table className="data">
          <tbody>
            <tr>
              <th><code>[[cite: gellan nasal]]</code></th>
              <td>Puts the matching reference in, the way your style writes it, and adds it to the list at the end.</td>
            </tr>
            <tr>
              <th><code>[[fig: 1]]</code></th>
              <td>Writes “Figure 3.1” and drops that figure in after the paragraph. Words work too: <code>[[fig: viscosity]]</code>.</td>
            </tr>
            <tr>
              <th><code>[[tab: composition]]</code></th>
              <td>The same for a table.</td>
            </tr>
            <tr>
              <th><code># A heading</code></th>
              <td>A heading inside the chapter. <code>##</code> goes one level deeper.</td>
            </tr>
            <tr>
              <th><code>- a point</code></th>
              <td>A bullet. <code>1.</code> makes a numbered point. <code>**bold**</code> and <code>*italic*</code> work.</td>
            </tr>
          </tbody>
        </table>
        <p className="small muted">
          A blank line starts a new paragraph. Anything the app could not match is listed below, and left in the
          document as <code>[?your words]</code> so you can see it.
        </p>
      </div>

      <div className="card">
        <h2>Figures and tables</h2>
        {!built.figures.length && !built.tables.length && (
          <p className="small muted">
            List them one per line in each chapter’s Figures and Tables boxes, then choose a picture here.
          </p>
        )}
        {chosen.map((s) => {
          const figs = built.figures.filter((f) => f.chapter === s.title);
          const tabs = built.tables.filter((t) => t.chapter === s.title);
          if (!figs.length && !tabs.length) return null;
          return (
            <div key={s.rec.id} style={{ marginBottom: '0.9rem' }}>
              <h3 className="small">{s.title}</h3>
              {figs.map((f) => (
                <label className="field" key={f.label}>
                  <span className="lbl">
                    {f.label}. {f.caption}
                  </span>
                  <select
                    value={s.saved[f.caption]?.fileId ?? ''}
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id.startsWith('chart:')) {
                        void save(f.caption, s, { fileId: id, mime: 'image/png' });
                        return;
                      }
                      const photo = photos.find((p) => p.fileId === id);
                      void save(f.caption, s, photo ? { fileId: photo.fileId, mime: photo.mime } : null);
                    }}
                  >
                    <option value="">No picture yet</option>
                    {charts.map((c, i) => (
                      <option key={c.id} value={`chart:${c.id}`}>
                        Drawn from your readings: {c.title} (figure {i + 1} on Draw figures)
                      </option>
                    ))}
                    {photos.map((p) => (
                      <option key={p.fileId} value={p.fileId}>
                        {p.name} — {p.where}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {tabs.map((t) => (
                <label className="field" key={t.label}>
                  <span className="lbl">
                    {t.label}. {t.caption}
                  </span>
                  <select
                    value={s.saved[t.caption] ? `${s.saved[t.caption].recordId}|${s.saved[t.caption].fieldId}` : ''}
                    onChange={(e) => {
                      const [recordId, fieldId] = e.target.value.split('|');
                      void save(t.caption, s, recordId ? { recordId, fieldId } : null);
                    }}
                  >
                    <option value="">Empty table (fill it in Word)</option>
                    {tables.map((c) => (
                      <option key={`${c.recordId}|${c.fieldId}`} value={`${c.recordId}|${c.fieldId}`}>
                        {c.label} ({c.rowCount} rows) — {c.where}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          );
        })}
        {!photos.length && (
          <p className="small muted">
            There are no pictures in the app yet. Add them to a batch, an experiment or a chapter first.
          </p>
        )}
      </div>

      {built.problems.length > 0 && (
        <div className="banner warn">
          <div>
            <strong>
              {built.problems.length} thing{built.problems.length === 1 ? '' : 's'} to look at
            </strong>
            <ul className="small" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
              {built.problems.slice(0, 20).map((p, i) => (
                <li key={i}>{problemText(p)}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="card">
        <h2>How it should look</h2>
        <label className="field">
          <span className="lbl">Citation style</span>
          <select value={style} onChange={(e) => setStyle(e.target.value as CitationStyle)}>
            {(Object.keys(STYLE_NAMES) as CitationStyle[]).map((st) => (
              <option key={st} value={st}>
                {STYLE_NAMES[st]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Font</span>
          <select value={font} onChange={(e) => setFont(e.target.value)}>
            {FONTS.map((f) => (
              <option key={f} value={f}>
                {f}
                {f === DEFAULT_FONT ? ' (same shape as Times New Roman)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Text size</span>
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[10, 11, 12, 13, 14].map((n) => (
              <option key={n} value={n}>
                {n} pt
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Line spacing</span>
          <select value={spacing} onChange={(e) => setSpacing(e.target.value as Spacing)}>
            {(Object.keys(SPACING_WORDS) as Spacing[]).map((s) => (
              <option key={s} value={s}>
                {SPACING_WORDS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={lists} onChange={(e) => setLists(e.target.checked)} />
          <span>Put the list of figures and tables at the front</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={refs} onChange={(e) => setRefs(e.target.checked)} />
          <span>Put the reference list at the end</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={breaks} onChange={(e) => setBreaks(e.target.checked)} />
          <span>Start every chapter on a new page</span>
        </label>
      </div>

      <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="primary" onClick={create} disabled={busy || !built.chapters.length}>
          {busy ? 'Making the file…' : 'Make the Word file'}
        </button>
        <button onClick={() => setPreview(built)} disabled={!built.chapters.length}>
          See it first
        </button>
      </div>
      <p className="small muted">
        Tinos is named in the file, not packed into it. A computer without Tinos shows Times New Roman instead, and
        every line still breaks in the same place.
      </p>

      {preview && (
        <Modal onClose={() => setPreview(null)}>
          <h2>What the file will say</h2>
          {preview.chapters.map((c) => (
            <pre key={c.id} className="small" style={{ whiteSpace: 'pre-wrap' }}>
              {chapterText(c)}
            </pre>
          ))}
          {preview.references.length > 0 && (
            <>
              <h3>References</h3>
              <ol className="small">
                {preview.references.map((r) => (
                  <li key={r.id}>{r.text}</li>
                ))}
              </ol>
            </>
          )}
          <button onClick={() => setPreview(null)}>Close</button>
        </Modal>
      )}
    </div>
  );
}
