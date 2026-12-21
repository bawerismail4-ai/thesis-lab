import { useMemo, useState } from 'react';
import { LedgerCheck } from '../ui/LedgerCheck';
import { recordTitle, searchText } from '../core/records';
import { Empty, timeAgo } from '../ui/components';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';

/** How many matches are listed before the search asks for narrower words. */
const MAX_RESULTS = 200;

export function SearchPage() {
  const v = useVault();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const out: { id: string; col: string; title: string; section: string; icon: string; snippet: string }[] = [];
    for (const r of v.allUserRecords()) {
      const s = v.schema(r.col);
      if (!s) continue;
      const text = searchText(r, s, v);
      if (!terms.every((t) => text.includes(t))) continue;
      const pos = text.indexOf(terms[0]);
      const snippet = (pos > 40 ? '…' : '') + text.slice(Math.max(0, pos - 40), pos + 80).replace(/\s+/g, ' ') + '…';
      out.push({ id: r.id, col: r.col, title: recordTitle(r, s), section: s.name, icon: s.icon, snippet });
      // Stop once the screen is full: with thousands of entries there is no
      // point working out a snippet for matches nobody will scroll to.
      if (out.length >= MAX_RESULTS) break;
    }
    return out;
  }, [q, v, v.version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h1>Search</h1>
      <input type="search" autoFocus aria-label="Search everything" placeholder="Search everything (e.g. gellan, F3, viscosity)…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card" style={{ marginTop: '1rem' }}>
        {!q.trim() ? (
          <p className="muted small">Type a word. All sections, notes, references and results are searched on this device.</p>
        ) : results.length === 0 ? (
          <Empty>No matches.</Empty>
        ) : (
          <ul className="list">
            {results.map((r) => (
              <li key={r.id}>
                <a href={href('s', r.col, 'r', r.id)}>
                  <div className="item-title">{r.title}</div>
                  <div className="small muted">
                    {r.icon} {r.section} · {r.snippet}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
        {results.length >= MAX_RESULTS && (
          <p className="small muted" style={{ marginTop: '0.75rem' }}>
            The first {MAX_RESULTS} matches are shown. Add another word to narrow it down.
          </p>
        )}
      </div>
    </div>
  );
}

export function HistoryPage() {
  const v = useVault();
  const changes = v.recentChanges(100);
  const undo = async () => {
    const label = await v.undo();
    if (label) toast(`Undone: ${label}`);
  };
  return (
    <div>
      <h1>Changes &amp; undo</h1>
      <p className="muted">
        Every change is remembered. “Undo” reverses the most recent one; press it again to go further back. To bring back
        an older version of a single item, open it and press “Versions”.
      </p>
      <button className="primary" onClick={undo} disabled={!changes.length}>
        ↩️ Undo last change
      </button>
      <LedgerCheck />
      <div className="card" style={{ marginTop: '1rem' }}>
        {changes.length === 0 ? (
          <p className="muted small">No changes yet.</p>
        ) : (
          <ul className="list">
            {changes.map((c, i) => {
              const exists = c.after && v.get(c.recordId);
              const col = c.after?.col ?? c.before?.col;
              return (
                <li key={i}>
                  <div className="item spread">
                    <span>
                      {i === 0 && <span className="chip blue">latest</span>} {c.label}
                      <br />
                      <span className="small muted">
                        {timeAgo(c.at)} · {new Date(c.at).toLocaleString()}
                      </span>
                    </span>
                    {exists && col && !col.startsWith('_') && (
                      <a className="btn icon-btn" href={href('s', col, 'r', c.recordId)}>
                        Open
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
