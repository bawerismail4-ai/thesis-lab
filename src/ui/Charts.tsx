// A small line chart for the modelling page: several curves on one pair of
// axes, with an optional log scale and markers for measured points.
//
// THE CURVES DRAW THEMSELVES IN
// A release curve that appears all at once is a picture. One that draws from
// left to right is the experiment: time passing, the drug coming out. It
// costs nothing - the line is dashed with a single dash as long as itself,
// and the dash is slid into place by the browser's own compositor, with no
// work per frame on our side. `pathLength="1"` makes one animation fit every
// curve whatever its real length. Anyone who has asked for less movement
// gets the finished line immediately.

import { fmt } from '../calc/stats';

export interface Series {
  name: string;
  points: { x: number; y: number }[];
  colour?: string;
  dashed?: boolean;
  /** Draw circles instead of a line: for measured readings. */
  markers?: boolean;
}

const COLOURS = ['var(--primary-strong)', 'var(--ok)', 'var(--danger)', '#8a5cf6', '#d97706', '#0ea5a4'];

export function LineChart({
  series,
  xLabel,
  yLabel,
  logY = false,
  logX = false,
  height = 230,
  label,
}: {
  series: Series[];
  xLabel: string;
  yLabel: string;
  logY?: boolean;
  logX?: boolean;
  height?: number;
  label?: string;
}) {
  const W = 360;
  const H = height;
  const padL = 46;
  const padB = 30;
  const padT = 10;
  const padR = 10;
  const all = series.flatMap((s) => s.points).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const usable = all.filter((p) => (!logY || p.y > 0) && (!logX || p.x > 0));
  if (usable.length < 2) return <p className="small muted">Not enough points to draw yet.</p>;
  const xs = usable.map((p) => (logX ? Math.log10(p.x) : p.x));
  const ys = usable.map((p) => (logY ? Math.log10(p.y) : p.y));
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (!logY) yMin = Math.min(0, yMin);
  if (yMax === yMin) yMax = yMin + 1;
  const sx = (x: number) => padL + (((logX ? Math.log10(x) : x) - xMin) / (xMax - xMin || 1)) * (W - padL - padR);
  const sy = (y: number) => H - padB - (((logY ? Math.log10(y) : y) - yMin) / (yMax - yMin || 1)) * (H - padB - padT);
  const ticksY = [0, 0.25, 0.5, 0.75, 1].map((f) => yMin + f * (yMax - yMin));
  const ticksX = [0, 0.5, 1].map((f) => xMin + f * (xMax - xMin));
  const showX = (v: number) => fmt(logX ? 10 ** v : v, 4);
  const show = (v: number) => fmt(logY ? 10 ** v : v, 4);

  return (
    <svg
      className="surface-plot"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label ?? `${yLabel} against ${xLabel}`}
    >
      {ticksY.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={sy(logY ? 10 ** t : t)} y2={sy(logY ? 10 ** t : t)} stroke="var(--border)" strokeWidth="0.5" />
          <text x={padL - 4} y={sy(logY ? 10 ** t : t) + 3} textAnchor="end" fontSize="7.5" fill="var(--muted)">
            {show(t)}
          </text>
        </g>
      ))}
      {series.map((s, i) => {
        const colour = s.colour ?? COLOURS[i % COLOURS.length];
        const pts = s.points.filter(
          (p) => Number.isFinite(p.x) && Number.isFinite(p.y) && (!logY || p.y > 0) && (!logX || p.x > 0),
        );
        if (s.markers) {
          return (
            <g key={s.name}>
              {pts.map((p, j) => (
                <circle
                  key={j}
                  className="dot-in"
                  cx={sx(p.x)}
                  cy={sy(p.y)}
                  r="2.6"
                  fill={colour}
                  style={{ animationDelay: `${300 + j * 45}ms` }}
                />
              ))}
            </g>
          );
        }
        if (s.dashed) {
          // A dashed line cannot also be drawn in: the two want the same
          // property. Dashed means "modelled, not measured", which matters
          // more than the flourish, so it keeps its dashes.
          return (
            <polyline
              key={s.name}
              points={pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
              fill="none"
              stroke={colour}
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          );
        }
        return (
          <polyline
            key={s.name}
            className="draw-in"
            pathLength={1}
            points={pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
            fill="none"
            stroke={colour}
            strokeWidth="1.6"
            style={{ animationDelay: `${i * 160}ms` }}
          />
        );
      })}
      <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="var(--border)" />
      <line x1={padL} x2={padL} y1={padT} y2={H - padB} stroke="var(--border)" />
      {ticksX.map((t, i) => (
        <text
          key={i}
          x={sx(logX ? 10 ** t : t)}
          y={H - padB + 11}
          textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
          fontSize="7.5"
          fill="var(--muted)"
        >
          {showX(t)}
        </text>
      ))}
      <text x={(W + padL) / 2} y={H - 4} textAnchor="middle" fontSize="8.5" fill="var(--muted)">
        {xLabel}
      </text>
      <text x={10} y={(H - padB) / 2} textAnchor="middle" fontSize="8.5" fill="var(--muted)" transform={`rotate(-90 10 ${(H - padB) / 2})`}>
        {yLabel}
      </text>
    </svg>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <div className="row small" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
      {series.map((s, i) => (
        <span key={s.name} className="row" style={{ gap: '0.3rem', alignItems: 'center' }}>
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: '0.9rem',
              height: s.markers ? '0.5rem' : '0.18rem',
              borderRadius: s.markers ? '50%' : 0,
              background: s.colour ?? COLOURS[i % COLOURS.length],
            }}
          />
          {s.name}
        </span>
      ))}
    </div>
  );
}
