// The two pictures a formulation chapter needs: a contour map and a 3D
// response surface. Both are plain SVG, so they stay sharp at any size and
// print well, and they are drawn from your own fitted model.

import { fmt } from '../calc/stats';
import type { Factor } from '../calc/doe';
import type { ResponseFit } from '../calc/rsm';
import { contourLevels, contourSegments, heatColour, surfaceGrid, surfacePatches } from '../calc/surface';
import { ternaryBest, ternaryContours, ternaryGrid, ternaryXY, type Blend } from '../calc/ternary';

const axisName = (f: Factor) => `${f.name}${f.unit ? ` (${f.unit})` : ''}`;

function tickLabel(actual: number | null, coded: number): string {
  return actual === null ? fmt(coded, 2) : fmt(actual, 4);
}

/** A filled contour map of two factors, the rest held at their centre. */
export function ContourPlot({
  fit,
  factors,
  xIndex,
  yIndex,
  held = {},
  unit,
  size = 300,
}: {
  fit: ResponseFit;
  factors: Factor[];
  xIndex: number;
  yIndex: number;
  held?: Record<number, number>;
  unit?: string;
  size?: number;
}) {
  const grid = surfaceGrid(fit, factors, xIndex, yIndex, held, 41);
  const levels = contourLevels(grid.min, grid.max, 7);
  const padL = 52;
  const padB = 38;
  const padT = 10;
  const padR = 56;
  const plot = size;
  const W = plot + padL + padR;
  const H = plot + padT + padB;
  const cells = grid.z.length;
  const cell = plot / (cells - 1);
  const span = grid.max - grid.min || 1;
  const title = `${fit.responseName} against ${factors[xIndex].name} and ${factors[yIndex].name}`;

  return (
    <svg className="surface-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Contour map of ${title}`}>
      {/* the coloured background, one little square per grid cell */}
      {grid.z.slice(0, -1).map((row, r) =>
        row.slice(0, -1).map((_, c) => {
          const mean = (grid.z[r][c] + grid.z[r][c + 1] + grid.z[r + 1][c] + grid.z[r + 1][c + 1]) / 4;
          return (
            <rect
              key={`${r}-${c}`}
              x={padL + c * cell}
              y={padT + plot - (r + 1) * cell}
              width={cell + 0.6}
              height={cell + 0.6}
              fill={heatColour((mean - grid.min) / span)}
            />
          );
        }),
      )}
      {/* the contour lines themselves */}
      {levels.map((lv) => (
        <g key={lv} stroke="rgba(20, 30, 50, 0.55)" strokeWidth="1">
          {contourSegments(grid, lv).map((s, i) => (
            <line
              key={i}
              x1={padL + s.x1 * plot}
              y1={padT + plot - s.y1 * plot}
              x2={padL + s.x2 * plot}
              y2={padT + plot - s.y2 * plot}
            />
          ))}
        </g>
      ))}
      <rect x={padL} y={padT} width={plot} height={plot} fill="none" stroke="var(--border)" strokeWidth="1" />
      {/* axis ticks: low, centre, high */}
      {[0, 0.5, 1].map((f) => {
        const i = Math.round(f * (cells - 1));
        return (
          <g key={`x${f}`}>
            <line
              x1={padL + f * plot}
              x2={padL + f * plot}
              y1={padT + plot}
              y2={padT + plot + 4}
              stroke="var(--border)"
            />
            <text x={padL + f * plot} y={padT + plot + 15} textAnchor="middle" fontSize="9" fill="var(--muted)">
              {tickLabel(grid.xActual[i], grid.xs[i])}
            </text>
          </g>
        );
      })}
      {[0, 0.5, 1].map((f) => {
        const i = Math.round(f * (cells - 1));
        return (
          <g key={`y${f}`}>
            <line x1={padL - 4} x2={padL} y1={padT + plot - f * plot} y2={padT + plot - f * plot} stroke="var(--border)" />
            <text x={padL - 7} y={padT + plot - f * plot + 3} textAnchor="end" fontSize="9" fill="var(--muted)">
              {tickLabel(grid.yActual[i], grid.ys[i])}
            </text>
          </g>
        );
      })}
      <text x={padL + plot / 2} y={H - 4} textAnchor="middle" fontSize="9.5" fill="var(--text)">
        {axisName(factors[xIndex])}
      </text>
      <text
        x={12}
        y={padT + plot / 2}
        textAnchor="middle"
        fontSize="9.5"
        fill="var(--text)"
        transform={`rotate(-90 12 ${padT + plot / 2})`}
      >
        {axisName(factors[yIndex])}
      </text>
      {/* the colour key */}
      <g>
        {Array.from({ length: 40 }, (_, i) => (
          <rect
            key={i}
            x={padL + plot + 12}
            y={padT + plot - ((i + 1) * plot) / 40}
            width={12}
            height={plot / 40 + 0.6}
            fill={heatColour(i / 39)}
          />
        ))}
        <rect x={padL + plot + 12} y={padT} width={12} height={plot} fill="none" stroke="var(--border)" />
        <text x={padL + plot + 27} y={padT + 8} fontSize="8.5" fill="var(--muted)">
          {fmt(grid.max, 4)}
        </text>
        <text x={padL + plot + 27} y={padT + plot} fontSize="8.5" fill="var(--muted)">
          {fmt(grid.min, 4)}
        </text>
        {unit && (
          <text x={padL + plot + 27} y={padT + plot / 2} fontSize="8.5" fill="var(--muted)">
            {unit}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The same surface seen in three dimensions. */
export function SurfacePlot3D({
  fit,
  factors,
  xIndex,
  yIndex,
  held = {},
  size = 300,
}: {
  fit: ResponseFit;
  factors: Factor[];
  xIndex: number;
  yIndex: number;
  held?: Record<number, number>;
  size?: number;
}) {
  const grid = surfaceGrid(fit, factors, xIndex, yIndex, held, 21);
  const W = size + 40;
  const H = size * 0.92;
  const patches = surfacePatches(grid, { width: size, height: H });
  const span = grid.max - grid.min || 1;
  const title = `${fit.responseName} against ${factors[xIndex].name} and ${factors[yIndex].name}`;

  return (
    <svg className="surface-plot" viewBox={`0 0 ${W} ${H + 26}`} role="img" aria-label={`3D surface of ${title}`}>
      <g transform={`translate(${(W - size) / 2} 0)`}>
        {patches.map((p, i) => (
          <polygon
            key={i}
            points={p.points.map((q) => `${q.x},${q.y}`).join(' ')}
            fill={heatColour((p.value - grid.min) / span)}
            stroke="rgba(20, 30, 50, 0.22)"
            strokeWidth="0.4"
            opacity={1 - p.shade}
          />
        ))}
      </g>
      <text x={W / 2} y={H + 10} textAnchor="middle" fontSize="9.5" fill="var(--text)">
        {axisName(factors[xIndex])} · {axisName(factors[yIndex])}
      </text>
      <text x={W / 2} y={H + 22} textAnchor="middle" fontSize="8.5" fill="var(--muted)">
        height = {fit.responseName} ({fmt(grid.min, 4)} to {fmt(grid.max, 4)})
      </text>
    </svg>
  );
}

/**
 * The triangle plot of a mixture: three components, every point a blend whose
 * parts add up to the batch. The corners are the components on their own, the
 * edges are blends of two, and the middle is all three together.
 */
export function TernaryPlot({
  fit,
  factors,
  idx,
  held = {},
  unit,
  total = 100,
  totalUnit,
  points = [],
  size = 320,
  steps = 26,
}: {
  fit: ResponseFit;
  factors: Factor[];
  idx: [number, number, number];
  held?: Record<number, number>;
  unit?: string;
  total?: number;
  totalUnit?: string;
  /** The blends you actually ran, to show on top of the surface. */
  points?: { blend: Blend; label: string }[];
  size?: number;
  steps?: number;
}) {
  const grid = ternaryGrid(fit, factors.length, idx, held, steps);
  const levels = contourLevels(grid.min, grid.max, 6);
  const segments = ternaryContours(grid, levels);
  const span = grid.max - grid.min || 1;
  const pad = 34;
  const height = (size * Math.sqrt(3)) / 2;
  const W = size + pad * 2 + 62;
  const H = height + pad * 2;
  const corners = [
    { x: pad + size / 2, y: pad }, // first component: the top
    { x: pad, y: pad + height }, // second: bottom left
    { x: pad + size, y: pad + height }, // third: bottom right
  ];
  const at = (b: Blend) => ternaryXY(b, corners);
  const best = ternaryBest(grid);
  const names = idx.map((i) => factors[i]?.name ?? `X${i + 1}`);
  const amount = (fraction: number) => `${fmt(fraction * total, 3)}${totalUnit ? ` ${totalUnit}` : total === 100 ? ' %' : ''}`;

  return (
    <svg className="surface-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Triangle plot of ${fit.responseName} across ${names.join(', ')}`}>
      <defs>
        <clipPath id={`tri-${fit.responseIndex}-${idx.join('')}`}>
          <polygon points={corners.map((c) => `${c.x},${c.y}`).join(' ')} />
        </clipPath>
      </defs>
      <g clipPath={`url(#tri-${fit.responseIndex}-${idx.join('')})`}>
        {grid.triangles.map((t, i) => (
          <polygon
            key={i}
            points={t.corners.map((b) => {
              const p = at(b);
              return `${p.x},${p.y}`;
            }).join(' ')}
            fill={heatColour((t.value - grid.min) / span)}
            stroke={heatColour((t.value - grid.min) / span)}
            strokeWidth="0.7"
          />
        ))}
        <g stroke="rgba(20, 30, 50, 0.55)" strokeWidth="1">
          {segments.map((s, i) => {
            const a = at(s.from);
            const b = at(s.to);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
        </g>
      </g>
      {/* the grid of tenths, so a blend can be read off the page */}
      <g stroke="var(--border)" strokeWidth="0.5" opacity="0.6">
        {[0.2, 0.4, 0.6, 0.8].map((f) => {
          const lines: [Blend, Blend][] = [
            [[f, 1 - f, 0], [f, 0, 1 - f]],
            [[1 - f, f, 0], [0, f, 1 - f]],
            [[1 - f, 0, f], [0, 1 - f, f]],
          ];
          return lines.map((l, i) => {
            const a = at(l[0]);
            const b = at(l[1]);
            return <line key={`${f}-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          });
        })}
      </g>
      <polygon points={corners.map((c) => `${c.x},${c.y}`).join(' ')} fill="none" stroke="var(--border)" strokeWidth="1.2" />
      {/* the runs */}
      {points.map((p, i) => {
        const xy = at(p.blend);
        return (
          <g key={i}>
            <circle cx={xy.x} cy={xy.y} r="3.1" fill="#fff" stroke="rgba(20, 30, 50, 0.8)" strokeWidth="1" />
            <title>{p.label}</title>
          </g>
        );
      })}
      {best && (
        <g>
          <circle cx={at(best.blend).x} cy={at(best.blend).y} r="5" fill="none" stroke="var(--primary)" strokeWidth="2" />
          <title>
            Highest predicted {fit.responseName}: {fmt(best.value, 4)}
          </title>
        </g>
      )}
      {/* the corner labels */}
      <text x={corners[0].x} y={corners[0].y - 9} textAnchor="middle" fontSize="9.5" fill="var(--text)">
        {names[0]} {amount(grid.span)}
      </text>
      <text x={corners[1].x - 2} y={corners[1].y + 14} textAnchor="start" fontSize="9.5" fill="var(--text)">
        {names[1]} {amount(grid.span)}
      </text>
      <text x={corners[2].x + 2} y={corners[2].y + 14} textAnchor="end" fontSize="9.5" fill="var(--text)">
        {names[2]} {amount(grid.span)}
      </text>
      {/* the colour key */}
      <g>
        {Array.from({ length: 40 }, (_, i) => (
          <rect
            key={i}
            x={pad + size + 20}
            y={pad + height - ((i + 1) * height) / 40}
            width={12}
            height={height / 40 + 0.6}
            fill={heatColour(i / 39)}
          />
        ))}
        <rect x={pad + size + 20} y={pad} width={12} height={height} fill="none" stroke="var(--border)" />
        <text x={pad + size + 35} y={pad + 8} fontSize="8.5" fill="var(--muted)">
          {fmt(grid.max, 4)}
        </text>
        <text x={pad + size + 35} y={pad + height} fontSize="8.5" fill="var(--muted)">
          {fmt(grid.min, 4)}
        </text>
        {unit && (
          <text x={pad + size + 35} y={pad + height / 2} fontSize="8.5" fill="var(--muted)">
            {unit}
          </text>
        )}
      </g>
    </svg>
  );
}
