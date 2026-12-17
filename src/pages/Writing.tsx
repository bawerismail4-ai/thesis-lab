import { useMemo, useState } from 'react';
import { listItems, listText, type ChapterLines, type ListKind } from '../calc/lists';
import { writingSections } from '../core/detect';
import { recordTitle } from '../core/records';
import type { Rec, SectionSchema } from '../core/types';
import { Empty, Progress } from '../ui/components';
import { saveFile } from '../ui/files';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';

const DONE = /^(done|finished|complete)/i;

export function WritingPage() {
  const v = useVault();
  const found = writingSections(v);
  const [kind, setKind] = useState<ListKind>('figure');

  const { chapters, records } = useMemo(() => {
    const chapters: ChapterLines[] = [];
    const records: { rec: Rec; schema: SectionSchema; number?: number; lines: ChapterLines }[] = [];
    for (const { schema, figures, tables } of found) {
      for (const rec of v.list(schema.id)) {
        const numField = schema.fields.find((f) => f.id === 'number' || /number/i.test(f.label));
        const raw = numField ? rec.data[numField.id] : undefined;
        const number = typeof raw === 'number' ? raw : raw ? Number(raw) : undefined;
        const title = recordTitle(rec, schema);
        const lines: ChapterLines = {
          number: Number.isFinite(number) ? (number as number) : undefined,
          title,
          figures: figures ? String(rec.data[figures.id] ?? '') : '',
          tables: tables ? String(rec.data[tables.id] ?? '') : '',
        };
        chapters.push(lines);
        records.push({ rec, schema, number: lines.number, lines });
      }
    }
    records.sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9));
    return { chapters, records };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, v, v.getVersion()]);

  const items = listItems(chapters, kind);
  const text = listText(items);

  if (!found.length || !records.length) {
    return (
      <Empty>
        No chapters yet.
        <br />
        <span className="small">
          Add them in <a href={href('s', 'writing')}>Thesis writing</a>, then list your figures and tables one per line.
        </span>
      </Empty>
    );
  }

  const done = records.filter((r) => {
    const f = r.schema.fields.find((x) => x.id === 'status');
    return f && DONE.test(String(r.rec.data[f.id] ?? ''));
  }).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('List copied. Paste it into your thesis.');
    } catch {
      toast('Could not copy here – select the text and copy it by hand.', { kind: 'error' });
    }
  };

  return (
    <div>
      <h1>Figures and tables</h1>
      <p className="muted">
        Numbered automatically from the figure and table lines in your chapters. Numbering you typed yourself is
        ignored, so the list stays right when you move things around.
      </p>

      <div className="card">
        <h2>Chapters</h2>
        <Progress value={records.length ? (done / records.length) * 100 : 0} />
        <p className="small muted">{done} of {records.length} chapters marked done</p>
        <ul className="list">
          {records.map(({ rec, schema, number, lines }) => {
            const statusField = schema.fields.find((x) => x.id === 'status');
            const figs = listItems([lines], 'figure').length;
            const tabs = listItems([lines], 'table').length;
            return (
              <li key={rec.id}>
                <a href={href('s', rec.col, 'r', rec.id)}>
                  <div className="spread">
                    <span className="item-title">
                      {number != null ? `${number}. ` : ''}
                      {recordTitle(rec, schema)}
                    </span>
                    {statusField && rec.data[statusField.id] ? (
                      <span className={`chip ${DONE.test(String(rec.data[statusField.id])) ? 'ok' : 'blue'}`}>
                        {String(rec.data[statusField.id])}
                      </span>
                    ) : null}
                  </div>
                  <div className="small muted">
                    {figs} figure{figs === 1 ? '' : 's'} · {tabs} table{tabs === 1 ? '' : 's'}
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card">
        <h2>
          List of {kind === 'figure' ? 'figures' : 'tables'} ({items.length})
        </h2>
        <div className="row tabs">
          <button className={kind === 'figure' ? 'primary' : ''} onClick={() => setKind('figure')}>
            🖼️ Figures
          </button>
          <button className={kind === 'table' ? 'primary' : ''} onClick={() => setKind('table')}>
            🧾 Tables
          </button>
        </div>
        {items.length === 0 ? (
          <p className="muted small">
            Nothing listed yet. Open a chapter and write one {kind} per line in the “{kind === 'figure' ? 'Figures' : 'Tables'}” box.
          </p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Caption</th>
                    <th>Chapter</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.label}>
                      <td>{i.label}</td>
                      <td>{i.text}</td>
                      <td className="muted small">{i.chapter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="row" style={{ marginTop: '0.5rem' }}>
              <button className="primary" onClick={copy}>
                📋 Copy list
              </button>
              <button
                onClick={() =>
                  saveFile(new TextEncoder().encode(text), `list-of-${kind}s.txt`, 'text/plain')
                }
              >
                💾 Save as text
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
