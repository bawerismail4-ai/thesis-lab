// Where the answer from the other program is typed in, and the two are put
// side by side.

import { useMemo, useState } from 'react';
import {
  KIND_WORDS,
  MINITAB_STEPS,
  SOFTWARE,
  STATE_MARK,
  STATE_WORDS,
  allChecks,
  checkFromRec,
  columnsText,
  compare,
  comparisonText,
  exportName,
  exportText,
  methodsSentence,
  numberText,
  summary,
  summaryText,
  type CheckData,
  type Line,
  type Software,
} from '../core/crosscheck';
import type { Rec } from '../core/types';
import { CrossCheckButton, copyText } from '../ui/CrossCheck';
import { saveFile } from '../ui/files';
import { formatDate } from '../core/records';
import { Empty } from '../ui/components';
import { go, href, useRoute } from '../ui/router';
import { toast, useVault, vault } from '../ui/store';
import { Icon } from '../ui/Icon';

export function CrossCheckPage() {
  const v = useVault();
  const { query } = useRoute();
  const open = query.get('id');
  const recs = useMemo(() => allChecks(v), [v]);
  const chosen = open ? recs.find((r) => r.id === open) : undefined;

  if (chosen) return <OneCheck rec={chosen} />;

  const s = summary(v);
  return (
    <div>
      <h1><Icon glyph={"\u1f501"} label="Checked in another program" /> Checked in another program</h1>
      <p className="muted">
        Every number in a thesis that came out of a program should have come out of two. This app works its statistics
        out with its own arithmetic; R and Minitab work them out with theirs. If the two agree, the number is almost
        certainly right — and if they do not, you want to know before your examiner does.
      </p>

      <div className={`banner ${s.differs ? 'danger' : s.incomplete ? 'warn' : 'info'}`}>
        <div>
          <strong>{summaryText(s)}</strong>
        </div>
      </div>

      {recs.length === 0 ? (
        <div className="card">
          <Empty>
            Nothing cross-checked yet.
            <br />
            <span className="small">
              Work out a statistic on the <a href={href('analysis') + '?tab=stats'}>Analysis</a> screen, then press
              &ldquo;Cross-check&rdquo; underneath the answer.
            </span>
          </Empty>
        </div>
      ) : (
        <div className="card">
          <ul className="list">
            {recs.map((r) => {
              const d = checkFromRec(r);
              const c = compare(d);
              return (
                <li key={r.id}>
                  <a href={href('crosscheck') + `?id=${r.id}`}>
                    <div className="spread">
                      <span className="item-title">{d.title}</span>
                      <span className={`chip ${c.state === 'agrees' ? 'ok' : c.state === 'differs' ? 'danger' : ''}`}>
                        {STATE_MARK[c.state]} {STATE_WORDS[c.state]}
                      </span>
                    </div>
                    <div className="small muted">
                      {KIND_WORDS[d.kind]} · against {d.software} · {formatDate(new Date(d.at).toISOString().slice(0, 10))}
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="card soft">
        <strong>How to do one</strong>
        <ol className="small" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
          <li>Work the statistic out here as usual.</li>
          <li>Press &ldquo;Cross-check&rdquo; under the answer, choose R or Minitab, and copy what it gives you.</li>
          <li>Run it there. Nothing is sent anywhere — you carry the text across yourself.</li>
          <li>Come back, open the check and type what the other program printed beside what this app printed.</li>
          <li>
            The app says, number by number, whether they agree. The whole table goes into the thesis report, with a
            sentence you can put in your Methods.
          </li>
        </ol>
      </div>
    </div>
  );
}

function OneCheck({ rec }: { rec: Rec }) {
  const d = checkFromRec(rec);
  const [outside, setOutside] = useState<Record<string, string>>(d.outside ?? {});
  const [tolerance, setTolerance] = useState(String(d.tolerance));
  const [software, setSoftware] = useState<Software>(d.software);
  const [version, setVersion] = useState(d.version ?? '');
  const [note, setNote] = useState(d.note ?? '');
  const [title, setTitle] = useState(d.title);
  const [busy, setBusy] = useState(false);

  const draft: CheckData = {
    ...d,
    title: title.trim() || d.title,
    outside,
    software,
    version: version.trim() || undefined,
    note: note.trim() || undefined,
    tolerance: Number(tolerance) || d.tolerance,
  };
  const c = compare(draft);
  const analysis = { kind: d.kind, title: draft.title, columns: d.columns, quantities: d.app, settings: d.settings, formula: d.formula, options: d.options };
  const text = exportText(analysis, software);

  const save = async () => {
    setBusy(true);
    try {
      const filled = Object.values(outside).some((x) => String(x).trim() !== '');
      await vault.update(rec, { ...draft, checkedAt: filled ? Date.now() : undefined } as never, `Cross-check updated: ${d.title}`);
      toast('Saved.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete the cross-check of “${d.title}”? The analysis itself is not touched.`)) return;
    await vault.remove(rec.id, `Cross-check deleted: ${d.title}`);
    go(href('crosscheck'));
  };

  return (
    <div>
      <p className="small">
        <a href={href('crosscheck')}>← All cross-checks</a>
      </p>
      <h1>{title.trim() || d.title}</h1>
      <p className="muted">
        {KIND_WORDS[d.kind]}
        {d.settings ? ` — ${d.settings}` : ''}
      </p>

      <div className={`banner ${c.state === 'agrees' ? 'info' : c.state === 'differs' ? 'danger' : 'warn'}`}>
        <div>
          <strong>
            {STATE_MARK[c.state]} {comparisonText(draft, c)}
          </strong>
          {c.conclusionDiffers && (
            <p className="small" style={{ margin: '0.3rem 0 0' }}>
              The two programs do not even agree on whether the result is significant. Do not report either until you
              know which is right: check that the same numbers went into both, and that the same test was asked for.
            </p>
          )}
        </div>
      </div>

      <div className="card">
        <h2>1. Run it there</h2>
        <label className="field">
          <span className="lbl">Which program</span>
          <select value={software} onChange={(e) => setSoftware(e.target.value as Software)}>
            {SOFTWARE.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {software !== 'R' && <p className="small muted">{MINITAB_STEPS[d.kind]}</p>}
        <label className="field">
          <span className="lbl">{software === 'R' ? 'Paste this into R' : 'Paste these columns in'}</span>
          <textarea readOnly rows={8} value={text} aria-label="What to paste into the other program" />
        </label>
        <div className="row wrap">
          <button
            onClick={async () => {
              const ok = await copyText(text);
              toast(ok ? `Copied. Paste it into ${software}.` : 'Could not copy — select the text above and copy it by hand.', {
                kind: ok ? 'ok' : 'error',
              });
            }}
          >
            Copy
          </button>
          <button
            onClick={async () => {
              await saveFile(new Blob([text], { type: 'text/plain' }), exportName(analysis, software), 'text/plain');
              toast('Saved as a file.');
            }}
          >
            Save as a file
          </button>
          <button
            onClick={async () => {
              const ok = await copyText(columnsText(analysis));
              toast(ok ? 'The plain columns are copied.' : 'Could not copy.', { kind: ok ? 'ok' : 'error' });
            }}
          >
            📊 Copy just the data
          </button>
        </div>
      </div>

      <div className="card">
        <h2>2. Type what it said</h2>
        <p className="small muted">
          Copy each number out of the other program exactly as it printed it. Leave a box empty if that program does not
          report it.
        </p>
        <div className="table-wrap">
        <table className="data compare">
          <thead>
            <tr>
              <th>Quantity</th>
              <th>This app</th>
              <th>{software}, and whether it agrees</th>
            </tr>
          </thead>
          <tbody>
            {d.app.map((q, i) => (
              <tr key={q.id}>
                <th scope="row">{q.label}</th>
                <td className="result">{numberText(q.value, q)}</td>
                <td>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${q.label} from ${software}`}
                    value={outside[q.id] ?? ''}
                    placeholder="—"
                    onChange={(e) => setOutside({ ...outside, [q.id]: e.target.value })}
                  />
                  <div style={{ marginTop: '0.3rem' }}>
                    <Verdict line={c.lines[i]} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <div className="row wrap">
          <label className="field" style={{ flex: '1 1 10rem' }}>
            <span className="lbl">Allowed difference (%)</span>
            <input type="text" inputMode="decimal" value={tolerance} onChange={(e) => setTolerance(e.target.value)} />
            <span className="help">1% is right for most things. Use less when you want the figures to match exactly.</span>
          </label>
          <label className="field" style={{ flex: '1 1 10rem' }}>
            <span className="lbl">Version of {software} (optional)</span>
            <input type="text" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="e.g. 4.4.1" />
          </label>
        </div>
        <label className="field">
          <span className="lbl">Name this check</span>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. F3 vs F5 viscosity" />
          <span className="help">Give it the name you will use in the thesis, so the table reads properly.</span>
        </label>
        <label className="field">
          <span className="lbl">Note (optional)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. R uses Welch by default, so the degrees of freedom are not whole numbers"
          />
        </label>
        <div className="row wrap">
          <button className="primary" disabled={busy} onClick={save}>
            Save
          </button>
          <button className="ghost danger" onClick={remove}>
            Delete this cross-check
          </button>
        </div>
      </div>

      <div className="card soft">
        <strong>For your Methods section</strong>
        <p style={{ margin: '0.4rem 0' }}>{methodsSentence(draft, c)}</p>
        <button
          onClick={async () => {
            const ok = await copyText(methodsSentence(draft, c));
            toast(ok ? 'Sentence copied.' : 'Could not copy.', { kind: ok ? 'ok' : 'error' });
          }}
        >
          Copy the sentence
        </button>
      </div>

      <details className="card">
        <summary>The data this was run on</summary>
        <table className="data small">
          <thead>
            <tr>
              {d.columns.map((col) => (
                <th key={col.id}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.max(0, ...d.columns.map((col) => col.numbers.length)) }).map((_, i) => (
              <tr key={i}>
                {d.columns.map((col) => (
                  <td key={col.id}>{i < col.numbers.length ? col.numbers[i] : ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">
          Saved when the cross-check was started, so the comparison stays honest even if the records change later.
        </p>
      </details>
    </div>
  );
}

function Verdict({ line }: { line: Line }) {
  if (!line || line.agreement === 'blank') return <span className="small muted">—</span>;
  if (line.agreement === 'agrees') return <span className="chip ok">✓ agrees</span>;
  if (line.flip) return <span className="chip danger">⚠ different conclusion</span>;
  return (
    <span className="chip danger">
      ⚠ off by {line.relative === null ? String(Number((line.diff ?? 0).toPrecision(3))) : `${Math.abs(line.relative).toFixed(1)}%`}
    </span>
  );
}

export { CrossCheckButton };
