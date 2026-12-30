// Sumatriptan succinate, drawn live, turning, and yours to spin.
//
// WHY THIS AND NOT A PICTURE
// It is the molecule the whole thesis is about, and the shape the campus is
// built on. A still picture of it would be decoration; something you can put
// a finger on and turn is the thing itself, and it costs nothing to ship
// because the atoms and bonds are already in the app - the campus is drawn
// from the same file.
//
// WHY A CANVAS AND NOT WebGL
// Thirty-odd atoms and thirty bonds. A 2D canvas draws that in well under a
// millisecond, works on every browser without a context to lose, and cannot
// cost an iPad a frame. Reaching for a 3D engine here would be borrowing a
// lorry to carry a letter.
//
// THE DEPTH IS HONEST
// The structural formula is flat - that is how a chemist draws it, and how
// the campus is laid out. The third dimension here is a fixed lift per atom,
// the same one the pavilion's sculpture uses, so the thing has form from
// every angle. It is a drawing that turns, not a conformer: the molecule's
// real geometry in solution is not what this claims to show.

import { useEffect, useRef, useState } from 'react';
import { ATOMS, BONDS } from '../lab/molecule';

/** Deterministic lift for an atom, so it looks the same every time. */
function lift(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 0.9;
}

/** The colour an element is drawn in, taken from the page's own theme. */
const INK: Record<string, string> = {
  C: 'carbon',
  N: 'nitrogen',
  O: 'oxygen',
  S: 'sulfur',
};

interface Pt {
  x: number;
  y: number;
  z: number;
  e: string;
  key: string;
}

export function Molecule({
  height = 230,
  spin = true,
  label = 'Sumatriptan succinate, turning. Drag to turn it yourself.',
}: {
  height?: number;
  spin?: boolean;
  label?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // What you have turned it to, and where the gentle rocking has got to.
  // They are separate so that letting go does not jump.
  const turn = useRef(0.35);
  const phase = useRef(0);
  const tilt = useRef(0.25);
  const drag = useRef<{ x: number; y: number; t: number; p: number } | null>(null);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;

    const still =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Read the theme's colours once. Doing this per frame would be a layout
    // read sixty times a second for values that change when the theme does,
    // which is approximately never.
    const css = getComputedStyle(el);
    const ink = {
      carbon: css.getPropertyValue('--text').trim() || '#20314a',
      nitrogen: css.getPropertyValue('--primary').trim() || '#346abb',
      oxygen: css.getPropertyValue('--danger').trim() || '#c63939',
      sulfur: css.getPropertyValue('--warn').trim() || '#9f640d',
      bond: css.getPropertyValue('--line-strong').trim() || '#78889c',
    } as Record<string, string>;

    const keys = Object.keys(ATOMS);
    const xs = keys.map((k) => ATOMS[k].p[0]);
    const ys = keys.map((k) => ATOMS[k].p[1]);
    const mx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const my = (Math.max(...ys) + Math.min(...ys)) / 2;
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;

    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      // It rocks rather than spins. The structural formula is flat, so a
      // full turn passes through edge-on twice, where the molecule is a
      // vertical line and looks broken. Rocking keeps the indole and both
      // arms readable the whole time, and still shows the depth.
      if (spin && !still && !drag.current) phase.current += dt * 0.00045;

      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const k = (Math.min(w, h) * 0.78) / span;
      const rock = spin && !still ? Math.sin(phase.current) * 0.55 : 0;
      const ct = Math.cos(turn.current + rock);
      const st = Math.sin(turn.current + rock);
      const cp = Math.cos(tilt.current);
      const sp = Math.sin(tilt.current);

      const at: Record<string, Pt> = {};
      for (const key of keys) {
        const a = ATOMS[key];
        const x0 = a.p[0] - mx;
        const y0 = a.p[1] - my;
        const z0 = lift(key);
        // Turn about the upright axis, then tip the whole thing towards you.
        const x1 = x0 * ct + z0 * st;
        const z1 = -x0 * st + z0 * ct;
        const y1 = y0 * cp - z1 * sp;
        const z2 = y0 * sp + z1 * cp;
        // A gentle perspective: far atoms shrink, near ones grow.
        const d = 1 / (1 + z2 * 0.16);
        at[key] = { x: w / 2 + x1 * k * d, y: h / 2 - y1 * k * d, z: z2, e: a.e, key };
      }

      // Back to front, so near atoms cover far ones.
      const order = keys.slice().sort((a, b) => at[a].z - at[b].z);

      ctx.lineCap = 'round';
      for (const [a, b, n] of BONDS) {
        const p = at[a];
        const q = at[b];
        if (!p || !q) continue;
        const near = (p.z + q.z) / 2;
        ctx.globalAlpha = 0.38 + 0.42 * (near + 1) * 0.5;
        ctx.strokeStyle = ink.bond;
        ctx.lineWidth = Math.max(1, 2.6 * (1 + near * 0.18));
        if (n > 1) {
          // A double bond is two lines, offset across the bond.
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          const ox = (-dy / len) * 2.6;
          const oy = (dx / len) * 2.6;
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(p.x + ox * s, p.y + oy * s);
            ctx.lineTo(q.x + ox * s, q.y + oy * s);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      for (const key of order) {
        const p = at[key];
        const d = 1 / (1 + p.z * 0.16);
        const r = (p.e === 'C' ? 4.2 : 5.6) * d;
        ctx.globalAlpha = 0.55 + 0.45 * ((p.z + 1) * 0.5);
        ctx.fillStyle = ink[INK[p.e] ?? 'carbon'];
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    // Stop drawing entirely when it is off screen or the tab is hidden. A
    // canvas that keeps turning in a background tab is a battery leak with
    // nobody watching it.
    const stop = () => cancelAnimationFrame(raf);
    const start = () => {
      stop();
      last = performance.now();
      raf = requestAnimationFrame(draw);
    };
    const seen = new IntersectionObserver((e) => (e[0].isIntersecting ? start() : stop()), {
      threshold: 0.01,
    });
    seen.observe(el);
    const vis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', vis);

    return () => {
      stop();
      seen.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }, [spin]);

  const down = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, t: turn.current, p: tilt.current };
    setHeld(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    turn.current = d.t + (e.clientX - d.x) * 0.012;
    // Tipping is held well short of straight on, where a flat drawing
    // collapses into a line and looks broken rather than edge-on.
    tilt.current = Math.max(-0.9, Math.min(0.9, d.p + (e.clientY - d.y) * 0.008));
  };
  const up = () => {
    drag.current = null;
    setHeld(false);
  };

  return (
    <canvas
      ref={canvas}
      className={`molecule${held ? ' held' : ''}`}
      style={{ height }}
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    />
  );
}
