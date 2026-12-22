// "Export everything (unencrypted)": the way out of this app.
//
// Nothing about this is casual. The file has no passcode on it, so the card
// says so twice, asks for the passcode again before it will build anything,
// and shows exactly what went in afterwards so the counts can be checked
// against the app.
import { useState } from 'react';
import { openExport, openExportFileName, type ExtraReport, type OpenExportCounts } from '../export/openData';
import { saveFile, formatBytes } from './files';
import { toast, vault } from './store';
import { Icon } from './Icon';

export function OpenExportCard() {
  const [open, setOpen] = useState(false);
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ counts: OpenExportCounts; size: number; problems: string[] } | null>(null);

  const run = async () => {
    setErr('');
    if (!(await vault.verifyPasscode(pass))) {
      setErr('That is not the passcode for this notebook.');
      return;
    }
    setPass('');
    try {
      setBusy('Writing the PDF reports…');
      const reports: ExtraReport[] = [];
      try {
        const { buildPdf } = await import('../export/pdf');
        const s = vault.settings();
        const out = await buildPdf(vault, { kind: 'all' }, {
          photos: true,
          charts: true,
          kinetics: true,
          lists: true,
          deviations: true,
          changeRecord: true,
          thesisTitle: s.thesisTitle,
          author: [s.author, s.supervisor && `Supervisor: ${s.supervisor}`, s.institution].filter(Boolean).join(' · '),
        });
        reports.push({ name: out.name, bytes: new Uint8Array(await out.blob.arrayBuffer()) });
      } catch (e) {
        // A missing report is worth saying, but it must not stop the data
        // itself from getting out.
        toast(`The PDF report could not be included: ${(e as Error).message}`, { kind: 'error' });
      }

      setBusy('Gathering everything…');
      const res = await openExport(vault, reports);
      setBusy('Saving…');
      const how = await saveFile(res.bytes, openExportFileName(), 'application/zip');
      if (how === 'cancelled') {
        toast('Export not saved (cancelled).');
      } else {
        setDone({ counts: res.counts, size: res.bytes.byteLength, problems: res.problems });
        setOpen(false);
        toast(how === 'shared' ? 'Exported. Keep it somewhere private.' : 'Exported to your downloads. Keep it somewhere private.');
      }
    } catch (e) {
      setErr(`It could not be made: ${(e as Error).message}`);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="card">
      <h2><Icon glyph={"\u1f4e4"} label="Export everything (unencrypted)" /> Export everything (unencrypted)</h2>
      <p className="small muted">
        A single ZIP folder holding one spreadsheet (CSV) and one JSON file for every section, every photograph and
        attachment, the PDF report, and a README explaining the layout. It opens in Excel, Numbers, LibreOffice, R or
        Python with nothing installed, so your work is never locked inside this app.
      </p>
      <div className="banner warn">
        <div>
          <strong>This file is not encrypted.</strong> Anyone who gets hold of it can read every entry, every
          measurement and every photograph without a passcode. Keep it off shared computers and shared drives, and
          delete it once you have used it. For moving your notebook between your own devices, use the encrypted backup
          above instead.
        </div>
      </div>

      {!open ? (
        <button onClick={() => { setOpen(true); setDone(null); }}>Export everything…</button>
      ) : (
        <div className="banner">
          <div>
            <p className="small">
              Type your passcode to confirm. It is asked for again because what comes out has no passcode on it.
            </p>
            <label>
              Passcode
              <input
                type="password"
                value={pass}
                autoComplete="off"
                onChange={(e) => setPass(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && pass && !busy) void run();
                }}
              />
            </label>
            {err && <p className="small" style={{ color: 'var(--danger)' }}>{err}</p>}
          </div>
          <button className="primary" disabled={!pass || !!busy} onClick={run}>
            {busy || 'Make the file'}
          </button>
          <button disabled={!!busy} onClick={() => { setOpen(false); setPass(''); setErr(''); }}>
            Cancel
          </button>
        </div>
      )}

      {done && (
        <div className="banner info">
          <div>
            <strong>Exported {formatBytes(done.size)}.</strong> {done.counts.sections} sections, {done.counts.records}{' '}
            entries, {done.counts.files} photographs and attachments, {done.counts.reports} report
            {done.counts.reports === 1 ? '' : 's'}. Check these against what the app shows you.
            {done.problems.length > 0 && (
              <ul className="small">
                {done.problems.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
