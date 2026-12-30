// The watermark behind a screen's title: sumatriptan succinate, flat and faint.
//
// WHY IT IS THE REAL STRUCTURE AND NOT A PATTERN
// It would have been easier to draw a pleasant hexagonal squiggle. But this
// app is for one molecule, and a decorative almost-molecule behind the title
// of a pharmaceutics thesis would be the kind of detail that makes a reader
// doubt the rest. These are the same 28 atoms and 28 bonds the campus is
// built from and the dashboard's turning model uses - one source, so the
// watermark can never disagree with the building.
//
// WHERE IT GOES, AND WHERE IT DOES NOT
// Only on the screens that have no photograph of their own. Twelve screens
// stand in a room and open with a render of it; those have their identity
// already, and a watermark over a render is clutter. The rest - backup,
// settings, the calculators - opened on a bare dark band, and that band is
// what this fills.
//
// IT COSTS ALMOST NOTHING
// One inline SVG of 28 short lines, drawn once, no animation, no canvas, no
// context, no image to fetch. It is marked aria-hidden: it says nothing a
// screen reader needs, because the title is right there.

import { ATOMS, BONDS } from '../lab/molecule';

/** The drawing, worked out once at module load rather than on every screen. */
const MARK = (() => {
  const keys = Object.keys(ATOMS);
  const xs = keys.map((k) => ATOMS[k].p[0]);
  const ys = keys.map((k) => ATOMS[k].p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  // Into a 100 x 100 box with a small margin, keeping the proportions: a
  // stretched structural formula is a wrong structural formula.
  const k = 92 / Math.max(w, h);
  const ox = 50 - ((minX + maxX) / 2) * k;
  const oy = 50 - ((minY + maxY) / 2) * k;
  const at = (key: string): [number, number] => {
    const p = ATOMS[key].p;
    return [ox + p[0] * k, oy + p[1] * k];
  };

  const lines: { x1: number; y1: number; x2: number; y2: number; double: boolean }[] = [];
  for (const [a, b, order] of BONDS) {
    if (!ATOMS[a] || !ATOMS[b]) continue;
    const [x1, y1] = at(a);
    const [x2, y2] = at(b);
    lines.push({ x1, y1, x2, y2, double: order === 2 });
  }
  // The heteroatoms are the part a chemist reads first, so they are the part
  // that is marked: a small open circle where a nitrogen, oxygen or sulfur
  // sits, and nothing at all on the carbons, which is how the skeleton is
  // drawn on paper.
  const hetero = keys
    .filter((key) => ATOMS[key].e !== 'C')
    .map((key) => {
      const [x, y] = at(key);
      return { x, y, e: ATOMS[key].e };
    });
  return { lines, hetero };
})();

/** A second line beside a bond, for the double bonds. */
function offset(l: { x1: number; y1: number; x2: number; y2: number }, by: number) {
  const dx = l.x2 - l.x1;
  const dy = l.y2 - l.y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * by;
  const ny = (dx / len) * by;
  return { x1: l.x1 + nx, y1: l.y1 + ny, x2: l.x2 + nx, y2: l.y2 + ny };
}

export function MoleculeMark({ className = 'head-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {MARK.lines.map((l, i) => (
          <g key={i}>
            <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} strokeWidth="1.1" />
            {l.double && (() => {
              const o = offset(l, 1.6);
              return <line x1={o.x1} y1={o.y1} x2={o.x2} y2={o.y2} strokeWidth="1.1" />;
            })()}
          </g>
        ))}
        {MARK.hetero.map((a, i) => (
          <circle key={i} cx={a.x} cy={a.y} r="2.1" strokeWidth="1.1" />
        ))}
      </g>
    </svg>
  );
}
