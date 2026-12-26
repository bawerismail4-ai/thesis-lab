import { useEffect, useState } from 'react';
import { recordTitle } from '../core/records';
import { saveFile, formatBytes } from '../ui/files';
import { useRoute } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { STYLE_NAMES, type CitationStyle } from '../calc/citations';

type Kind = 'all' | 'section' | 'record';

export function ExportPage() {
  const v = useVault();
  const { query } = useRoute();
  const recId = query.get('record');
  const rec = recId ? v.get(recId) : undefined;
  const schemas = v.schemas();
  const [kind, setKind] = useState<Kind>(rec ? 'record' : 'all');
  const [section, setSection] = useState(query.get('section') ?? schemas[0]?.id ?? '');
  const [photos, setPhotos] = useState(true);
  const [charts, setCharts] = useState(true);
  const [kinetics, setKinetics] = useState(true);
  const [lists, setLists] = useState(true);
  const [devs, setDevs] = useState(true);
  const [chain, setChain] = useState(true);
  const [checked, setChecked] = useState(true);
  const [xcheck, setXcheck] = useState(true);
  const [signed, setSigned] = useState(true);
  const [argument, setArgument] = useState(true);
  const [refStyle, setRefStyle] = useState<CitationStyle | 'none'>('vancouver');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; name: string; url: string } | null>(null);

  useEffect(() => () => {
    if (result) URL.revokeObjectURL(result.url);
  }, [result]);

  const create = async () => {
    setBusy(true);
    setResult(null);
    try {
      const { buildPdf } = await import('../export/pdf');
      const s = v.settings();
      const scope = kind === 'record' && rec ? { kind, id: rec.id } : kind === 'section' ? { kind, id: section } : { kind: 'all' as const };
      const out = await buildPdf(v, scope as never, { photos, charts, kinetics, lists, deviations: devs, verification: checked, crossCheck: xcheck, signOff: signed, argument, changeRecord: chain, references: refStyle, thesisTitle: s.thesisTitle, author: [s.author, s.supervisor && `Supervisor: ${s.supervisor}`, s.institution].filter(Boolean).join(' · ') });
      setResult({ ...out, url: URL.createObjectURL(out.blob) });
    } catch (e) {
      toast(`Could not create the PDF: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Export PDF report</h1>
      <div className="card">
        <h2>What to include</h2>
        {rec && (
          <label className="check">
            <input type="radio" name="k" checked={kind === 'record'} onChange={() => setKind('record')} />
            <span>
              Only this item: <strong>{recordTitle(rec, v.schema(rec.col))}</strong>
            </span>
          </label>
        )}
        <label className="check">
          <input type="radio" name="k" checked={kind === 'section'} onChange={() => setKind('section')} />
          <span>One section (overview table, charts and every entry)</span>
        </label>
        {kind === 'section' && (
          <select style={{ marginBottom: '0.75rem' }} value={section} onChange={(e) => setSection(e.target.value)} aria-label="Section">
            {schemas.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({v.list(s.id).length})
              </option>
            ))}
          </select>
        )}
        <label className="check">
          <input type="radio" name="k" checked={kind === 'all'} onChange={() => setKind('all')} />
          <span>The whole thesis (all sections)</span>
        </label>
        <hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />
        <label className="check">
          <input type="checkbox" checked={photos} onChange={(e) => setPhotos(e.target.checked)} />
          <span>Include photos</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={charts} onChange={(e) => setCharts(e.target.checked)} />
          <span>Include charts (bar charts with SD error bars, for number fields marked “Show on dashboard”)</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={kinetics} onChange={(e) => setKinetics(e.target.checked)} />
          <span>Include release-kinetics models for measurement tables (zero order, first order, Higuchi, Korsmeyer-Peppas)</span>
        </label>
        {kind === 'all' && (
          <>
            <label className="check">
              <input type="checkbox" checked={lists} onChange={(e) => setLists(e.target.checked)} />
              <span>Include the numbered list of figures and tables (from your thesis chapters)</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={devs} onChange={(e) => setDevs(e.target.checked)} />
              <span>Include the list of everything that was done differently from the written procedure</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              <span>Include the list of what has and has not been checked against its source</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={xcheck} onChange={(e) => setXcheck(e.target.checked)} />
              <span>Include the statistics that were checked in a second program</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
              <span>Include what your supervisor has signed off</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={argument} onChange={(e) => setArgument(e.target.checked)} />
              <span>
                Include the argument of Chapter One, the thesis spine and the submission checklist
              </span>
            </label>
            <label className="check">
              <input type="checkbox" checked={chain} onChange={(e) => setChain(e.target.checked)} />
              <span>Include the tamper-evident record of changes</span>
            </label>
            <label className="field">
              <span className="lbl">Reference list at the end</span>
              <select value={refStyle} onChange={(e) => setRefStyle(e.target.value as CitationStyle | 'none')}>
                <option value="none">Leave out</option>
                {(Object.keys(STYLE_NAMES) as CitationStyle[]).map((st) => (
                  <option key={st} value={st}>
                    {STYLE_NAMES[st]}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <button className="primary" onClick={create} disabled={busy}>
          {busy ? 'Creating…' : '1. Create PDF'}
        </button>
      </div>
      {result && (
        <div className="banner info">
          <div>
            PDF ready: <strong>{result.name}</strong> ({formatBytes(result.blob.size)})
          </div>
          <a className="btn" href={result.url} target="_blank" rel="noreferrer">
            Preview
          </a>
          <button className="primary" onClick={() => saveFile(result.blob, result.name, 'application/pdf')}>
            2. Save / share PDF
          </button>
        </div>
      )}
      <p className="small muted">The PDF is created on this device. Nothing is uploaded.</p>
    </div>
  );
}
