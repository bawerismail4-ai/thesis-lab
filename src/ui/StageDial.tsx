// The seven stages of the thesis, as one dial.
//
// THE SEVEN ARE YOURS
// Materials, Quality by Design, UV calibration, preformulation, the DoE
// batches, stability, analysis - in that order, because that is the order
// you wrote when you set the plan out, and the order the campus was built
// in. They are not a generic project template.
//
// WHAT AN ARC MEANS
// How many of that stage's sections hold at least one entry. The same count
// as the ring beside the chapter in the menu, drawn round instead of along.
// A stage with no sections yet is drawn as an empty gap rather than left
// out, because the gap is the information: that part has not been started.
//
// WHY A DIAL AND NOT A BAR CHART
// A thesis is not a race to a finish line, and a progress bar implies one.
// Seven arcs round a circle say "these seven things, this is where each
// stands", which is true, without implying that the last one is the end.

import type { ChapterProgress } from '../core/progress';

export interface Arc {
  label: string;
  done: number;
  total: number;
  to: string;
}

const R = 54;
const MID = 64;
const GAP = 4; // degrees of air between arcs

function sweep(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => {
    const t = ((a - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  };
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function StageDial({ arcs, title = 'The thesis, stage by stage' }: { arcs: Arc[]; title?: string }) {
  if (!arcs.length) return null;
  const each = 360 / arcs.length;
  const started = arcs.filter((a) => a.done > 0).length;

  return (
    <div className="dial">
      <svg viewBox="0 0 128 128" role="img" aria-label={`${title}. ${started} of ${arcs.length} started.`}>
        {arcs.map((a, i) => {
          const a0 = i * each + GAP / 2;
          const a1 = (i + 1) * each - GAP / 2;
          const share = a.total > 0 ? a.done / a.total : 0;
          return (
            <g key={a.label}>
              <path className="dial-back" d={sweep(MID, MID, R, a0, a1)} />
              {share > 0 && <path className="dial-on" d={sweep(MID, MID, R, a0, a0 + (a1 - a0) * share)} />}
            </g>
          );
        })}
        <text className="dial-big" x={MID} y={MID + 2} textAnchor="middle">
          {started}
        </text>
        <text className="dial-small" x={MID} y={MID + 18} textAnchor="middle">
          of {arcs.length} started
        </text>
      </svg>
      <ol className="dial-key">
        {arcs.map((a) => (
          <li key={a.label}>
            <a href={a.to}>
              <span className="dial-dot" aria-hidden="true" />
              <span className="dial-label">{a.label}</span>
              <span className="small muted">{a.total ? `${a.done}/${a.total}` : 'not set up'}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The dial's arcs, from the chapter counts the menu already works out. */
export function arcsFrom(progress: ChapterProgress[], order: string[]): Arc[] {
  const by = new Map(progress.map((p) => [p.route, p]));
  return order
    .map((route) => {
      const p = by.get(route);
      return p ? { label: p.label, done: p.done, total: p.total, to: `#/${route}` } : null;
    })
    .filter((a): a is Arc => a !== null);
}
