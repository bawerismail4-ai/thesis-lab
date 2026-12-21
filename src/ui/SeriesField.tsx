import { useRef, useState } from 'react';
import { emptySeries, maxReplicates, seriesStats, type SeriesValue } from '../calc/series';
import { fmt } from '../calc/stats';
import { parseTable, toNumber } from '../calc/table';
import type { FieldDef } from '../core/types';
import { parseNum } from './fields';

// A measurement table: one row per time point, several replicate columns,
// with mean ± SD worked out for each row and a line chart underneath.

function xName(field: FieldDef) {
  return `${field.xLabel ?? 'Time'}${field.xUnit ? ` (${field.xUnit})` : ''}`;
}

export function SeriesInput({ field, value, onChange }: { field: FieldDef; value: SeriesValue | undefined; onChange: (v: SeriesValue) => void }) {
  const initial = value && value.length ? value : emptySeries(undefined, field.replicates ?? 3);
  const [raw, setRaw] = useState<{ t: string; v: string[] }[]>(() =>
    initial.map((p) => ({ t: p.t == null ? '' : String(p.t), v: p.v.map((x) => (x == null ? '' : String(x))) })),
  );
  const grid = useRef<HTMLTableSectionElement>(null);
  const cols = raw.reduce((m, r) => Math.max(m, r.v.length), 1);

  // every change is worked out from the rows held at this moment, so typing
  // quickly across the table cannot lose a reading
  const push = (make: (prev: typeof raw) => typeof raw) => {
    setRaw((prev) => {
      const next = make(prev);
      onChange(next.map((r) => ({ t: parseNum(r.t), v: r.v.map(parseNum) })));
      return next;
    });
  };
  const setCell = (i: number, j: number, s: string) =>
    push((prev) => prev.map((r, k) => (k === i ? { ...r, v: r.v.map((x, l) => (l === j ? s : x)) } : r)));
  const setTime = (i: number, s: string) => push((prev) => prev.map((r, k) => (k === i ? { ...r, t: s } : r)));

  /** The next time point, following the spacing already in the column. */
  const nextTime = (rows: typeof raw): string => {
    const ts = rows.map((r) => parseNum(r.t)).filter((x): x is number => x !== null);
    if (ts.length === 0) return '';
    if (ts.length === 1) return String(ts[0] + 1);
    const gap = ts[ts.length - 1] - ts[ts.length - 2];
    const next = ts[ts.length - 1] + (gap > 0 ? gap : 1);
    return String(Math.round(next * 1000) / 1000);
  };

  const addRow = (n = 1) =>
    push((prev) => {
      let out = prev;
      for (let k = 0; k < n; k++) out = [...out, { t: nextTime(out), v: Array<string>(cols).fill('') }];
      return out;
    });
  const removeRow = (i: number) => push((prev) => prev.filter((_, k) => k !== i));
  const addCol = () => push((prev) => prev.map((r) => ({ ...r, v: [...r.v, ''] })));
  const removeCol = () => cols > 1 && push((prev) => prev.map((r) => ({ ...r, v: r.v.slice(0, -1) })));

  const focusCell = (r: number, c: number) => {
    const el = grid.current?.querySelector<HTMLInputElement>(`input[data-cell="${r},${c}"]`);
    if (el) {
      el.focus();
      el.select();
    }
  };

  /**
   * Arrow keys and Enter walk the grid the way a spreadsheet does, so a long
   * release study can be typed without touching the mouse. Enter on the last
   * row makes a new one, with the next time point already filled in.
   */
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length;
    const lastRow = r === raw.length - 1;
    if (e.key === 'Enter' || (e.key === 'ArrowDown' && !e.altKey)) {
      e.preventDefault();
      if (e.shiftKey && e.key === 'Enter') return focusCell(r - 1, c);
      if (lastRow) {
        addRow();
        setTimeout(() => focusCell(r + 1, c), 0);
      } else focusCell(r + 1, c);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(r - 1, c);
      return;
    }
    if (e.key === 'ArrowRight' && atEnd) {
      if (c < cols) {
        e.preventDefault();
        focusCell(r, c + 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft' && atStart && c > 0) {
      e.preventDefault();
      focusCell(r, c - 1);
    }
  };

  /**
   * Pasting a block of cells from Excel fills the table from here down and
   * across, making rows and replicate columns as needed. One paste is a whole
   * dissolution run.
   */
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>, r: number, c: number) => {
    const text = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(text)) return; // a single value: let the browser do it
    e.preventDefault();
    const block = parseTable(text);
    if (!block.length) return;
    // A header line pasted with the numbers is dropped rather than stored.
    const rowsIn = block.length > 1 && !block[0].some((x) => toNumber(x) !== null) ? block.slice(1) : block;
    push((prev) => {
      const next = prev.map((row) => ({ t: row.t, v: [...row.v] }));
      const width = Math.max(...rowsIn.map((x) => x.length));
      while (next.length < r + rowsIn.length) next.push({ t: '', v: Array<string>(cols).fill('') });
      const needCols = c === 0 ? width - 1 : c - 1 + width;
      for (const row of next) while (row.v.length < Math.max(cols, needCols)) row.v.push('');
      rowsIn.forEach((line, dr) => {
        line.forEach((cell, dc) => {
          const rr = r + dr;
          const cc = c + dc;
          if (!next[rr]) return;
          if (cc === 0) next[rr].t = cell;
          else if (next[rr].v.length >= cc) next[rr].v[cc - 1] = cell;
        });
      });
      return next;
    });
  };

  const stats = seriesStats(raw.map((r) => ({ t: parseNum(r.t), v: r.v.map(parseNum) })));

  return (
    <div>
      <div className="table-wrap">
        <table className="data series-table">
          <thead>
            <tr>
              <th>{xName(field)}</th>
              {Array.from({ length: cols }, (_, j) => (
                <th key={j}>#{j + 1}</th>
              ))}
              <th>Mean ± SD</th>
              <th />
            </tr>
          </thead>
          <tbody ref={grid}>
            {raw.map((r, i) => {
              const row = seriesStats([{ t: parseNum(r.t), v: r.v.map(parseNum) }])[0];
              return (
                <tr key={i}>
                  <td>
                    <input
                      type="text"
                      inputMode="decimal"
                      data-cell={`${i},0`}
                      aria-label={`${xName(field)} row ${i + 1}`}
                      value={r.t}
                      onKeyDown={(e) => onKey(e, i, 0)}
                      onPaste={(e) => onPaste(e, i, 0)}
                      onChange={(e) => setTime(i, e.target.value)}
                    />
                  </td>
                  {Array.from({ length: cols }, (_, j) => (
                    <td key={j}>
                      <input
                        type="text"
                        inputMode="decimal"
                        data-cell={`${i},${j + 1}`}
                        aria-label={`Row ${i + 1} value ${j + 1}`}
                        value={r.v[j] ?? ''}
                        onKeyDown={(e) => onKey(e, i, j + 1)}
                        onPaste={(e) => onPaste(e, i, j + 1)}
                        onChange={(e) => setCell(i, j, e.target.value)}
                      />
                    </td>
                  ))}
                  <td className="nowrap result">
                    {row ? (row.n > 1 ? `${fmt(row.mean)} ± ${fmt(row.sd, 3)}` : fmt(row.mean)) : '–'}
                  </td>
                  <td>
                    <button type="button" className="ghost icon-btn" aria-label={`Remove row ${i + 1}`} onClick={() => removeRow(i)} disabled={raw.length < 2}>
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row" style={{ marginTop: '0.5rem' }}>
        <button type="button" onClick={() => addRow()}>
          + Row
        </button>
        <button type="button" onClick={() => addRow(5)}>
          + 5 rows
        </button>
        <button type="button" onClick={addCol}>
          + Replicate
        </button>
        {cols > 1 && (
          <button type="button" className="ghost" onClick={removeCol}>
            − Replicate
          </button>
        )}
        <span className="small muted">{stats.length} point(s) with values</span>
      </div>
      <p className="small muted">
        Enter or ↓ moves down a column and makes a new row at the bottom, with the next time filled in. ↑ ← → move
        about. You can also copy a block of cells in Excel and paste it straight into any cell here.
      </p>
      {stats.length > 1 && <SeriesChart field={field} series={stats} />}
    </div>
  );
}

export function SeriesChart({
  field,
  series,
  height = 170,
}: {
  field: FieldDef;
  series: ReturnType<typeof seriesStats>;
  height?: number;
}) {
  if (series.length < 2) return null;
  const W = 320;
  const padL = 38;
  const padB = 28;
  const padT = 8;
  const padR = 8;
  const xs = series.map((p) => p.t);
  const ysHigh = series.map((p) => p.mean + (Number.isFinite(p.sd) ? p.sd : 0));
  const ysLow = series.map((p) => p.mean - (Number.isFinite(p.sd) ? p.sd : 0));
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(0, ...ysLow);
  const yMax = Math.max(...ysHigh) || 1;
  const sx = (x: number) => padL + ((x - xMin) / (xMax - xMin || 1)) * (W - padL - padR);
  const sy = (y: number) => height - padB - ((y - yMin) / (yMax - yMin || 1)) * (height - padT - padB);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => yMin + (yMax - yMin) * f);

  return (
    <svg className="series-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`Chart of ${field.label}`}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={sy(t)} y2={sy(t)} stroke="var(--border)" strokeWidth="1" />
          <text x={padL - 4} y={sy(t) + 3} textAnchor="end" fontSize="8" fill="var(--muted)">
            {fmt(t, 3)}
          </text>
        </g>
      ))}
      {series.map((p, i) =>
        Number.isFinite(p.sd) && p.sd > 0 ? (
          <g key={i} stroke="var(--muted)" strokeWidth="1">
            <line x1={sx(p.t)} x2={sx(p.t)} y1={sy(p.mean - p.sd)} y2={sy(p.mean + p.sd)} />
            <line x1={sx(p.t) - 3} x2={sx(p.t) + 3} y1={sy(p.mean + p.sd)} y2={sy(p.mean + p.sd)} />
            <line x1={sx(p.t) - 3} x2={sx(p.t) + 3} y1={sy(p.mean - p.sd)} y2={sy(p.mean - p.sd)} />
          </g>
        ) : null,
      )}
      <polyline
        points={series.map((p) => `${sx(p.t)},${sy(p.mean)}`).join(' ')}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {series.map((p, i) => (
        <circle key={i} cx={sx(p.t)} cy={sy(p.mean)} r="2.6" fill="var(--primary-strong)" />
      ))}
      <text x={(W + padL) / 2} y={height - 4} textAnchor="middle" fontSize="8.5" fill="var(--muted)">
        {xName(field)}
      </text>
      <text x={4} y={padT + 4} fontSize="8" fill="var(--muted)">
        {field.unit ?? field.label}
      </text>
    </svg>
  );
}

export function SeriesDisplay({ field, value }: { field: FieldDef; value: SeriesValue | undefined }) {
  const stats = seriesStats(value);
  if (!stats.length) return <span className="muted">—</span>;
  const cols = maxReplicates(value);
  return (
    <div>
      <div className="table-wrap series-view">
        <table className="data">
          <thead>
            <tr>
              <th>{xName(field)}</th>
              {Array.from({ length: cols }, (_, j) => (
                <th key={j}>#{j + 1}</th>
              ))}
              <th>Mean ± SD{field.unit ? ` (${field.unit})` : ''}</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((p, i) => {
              const row = (value ?? []).find((q) => q.t === p.t);
              return (
                <tr key={i}>
                  <td>{fmt(p.t, 3)}</td>
                  {Array.from({ length: cols }, (_, j) => (
                    <td key={j}>{row?.v[j] == null ? '' : fmt(row.v[j] as number)}</td>
                  ))}
                  <td className="result nowrap">{p.n > 1 ? `${fmt(p.mean)} ± ${fmt(p.sd, 3)}` : fmt(p.mean)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SeriesChart field={field} series={stats} />
    </div>
  );
}
