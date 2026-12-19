import { useState } from 'react';
import { emptySeries, maxReplicates, seriesStats, type SeriesValue } from '../calc/series';
import { fmt } from '../calc/stats';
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
  const addRow = () => push((prev) => [...prev, { t: '', v: Array<string>(cols).fill('') }]);
  const removeRow = (i: number) => push((prev) => prev.filter((_, k) => k !== i));
  const addCol = () => push((prev) => prev.map((r) => ({ ...r, v: [...r.v, ''] })));
  const removeCol = () => cols > 1 && push((prev) => prev.map((r) => ({ ...r, v: r.v.slice(0, -1) })));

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
          <tbody>
            {raw.map((r, i) => {
              const row = seriesStats([{ t: parseNum(r.t), v: r.v.map(parseNum) }])[0];
              return (
                <tr key={i}>
                  <td>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`${xName(field)} row ${i + 1}`}
                      value={r.t}
                      onChange={(e) => setTime(i, e.target.value)}
                    />
                  </td>
                  {Array.from({ length: cols }, (_, j) => (
                    <td key={j}>
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Row ${i + 1} value ${j + 1}`}
                        value={r.v[j] ?? ''}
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
        <button type="button" onClick={addRow}>
          + Row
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
