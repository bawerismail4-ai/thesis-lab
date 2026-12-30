// The band at the top of the dashboard: where the thesis stands, at a glance.
//
// Everything here draws a number that core/report.ts counted from real
// records. Nothing in this file invents a figure, and nothing animates for
// longer than it takes to read it.
//
// ON MOVEMENT
// Numbers count up once, on the first time a screen is opened, and never
// again - a figure that re-animates every time you come back to a page stops
// being information and becomes decoration you wait for. Anyone who has asked
// their device to reduce motion gets the final number immediately.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PulseWeek, Report } from '../core/report';
import { Molecule } from './Molecule';
import { href } from './router';

/** Does this device want things to stop moving? */
function stillness(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [n, setN] = useState(() => (stillness() ? to : 0));
  const done = useRef(false);
  useEffect(() => {
    if (done.current || stillness()) {
      setN(to);
      return;
    }
    done.current = true;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      // Fast at first and easing out, which reads as the number settling
      // rather than ticking over like an odometer.
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{n.toLocaleString()}</>;
}

/**
 * A ring filled to a fraction, with the fraction written inside it.
 *
 * Both numbers are shown, never the percentage alone: "62%" of an unknown
 * total is a number you cannot check, and this is a notebook, not a pitch.
 */
export function Ring({
  value,
  of,
  label,
  size = 108,
}: {
  value: number;
  of: number;
  label: string;
  size?: number;
}) {
  const frac = of > 0 ? Math.max(0, Math.min(1, value / of)) : 0;
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  const [draw, setDraw] = useState(() => (stillness() ? frac : 0));
  useEffect(() => {
    if (stillness()) {
      setDraw(frac);
      return;
    }
    const id = setTimeout(() => setDraw(frac), 60);
    return () => clearTimeout(id);
  }, [frac]);
  return (
    <div className="ring" role="img" aria-label={`${label}: ${value} of ${of}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="9" />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - draw)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-mid">
        <strong>
          {value}
          <span className="muted">/{of}</span>
        </strong>
        <span className="small muted">{label}</span>
      </div>
    </div>
  );
}

/**
 * Work per week, with a bar you can touch to find out which week it was.
 *
 * Touch, not hover: the device this is read on most is an iPad, where there
 * is no such thing as hovering, and a tooltip only a mouse can reach is a
 * tooltip that does not exist.
 */
export function Pulse({ weeks }: { weeks: PulseWeek[] }) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...weeks.map((w) => w.count));
  const shown = at === null ? null : weeks[at];
  const when = (w: PulseWeek) =>
    new Date(w.start).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return (
    <div className="pulse">
      <div className="pulse-bars" onPointerLeave={() => setAt(null)}>
        {weeks.map((w, i) => (
          <button
            type="button"
            key={w.start}
            className={`pulse-bar${w.quiet ? ' quiet' : ''}${at === i ? ' on' : ''}`}
            style={{ ['--h' as string]: `${Math.round((w.count / top) * 100)}%` }}
            onPointerEnter={() => setAt(i)}
            onClick={() => setAt(at === i ? null : i)}
            aria-label={`Week of ${when(w)}: ${w.count} ${w.count === 1 ? 'entry' : 'entries'}${w.quiet ? ', nothing recorded' : ''}`}
          >
            <span />
          </button>
        ))}
      </div>
      <p className="small muted pulse-say">
        {shown
          ? `Week of ${when(shown)} — ${shown.count} ${shown.count === 1 ? 'entry' : 'entries'}${shown.quiet ? ' · nothing was recorded that week' : ''}`
          : `Entries a week, last ${weeks.length} weeks. Touch a bar for its week.`}
      </p>
    </div>
  );
}

/** The formulations, and how far down the tests each has got. */
export function FunnelBars({ report }: { report: Report }) {
  const f = report.funnel;
  if (!f) return null;
  const steps = f.steps.slice(0, 8);
  return (
    <div className="funnel">
      {steps.map(({ stage, passed, stopped, waiting }) => {
        const n = passed + stopped + waiting || 1;
        return (
          <a className="funnel-row" key={stage.id} href={href('flow')}>
            <span className="funnel-name">
              {stage.icon ? `${stage.icon} ` : ''}
              {stage.name}
            </span>
            <span className="funnel-track" aria-hidden="true">
              <span className="funnel-ok" style={{ width: `${(passed / n) * 100}%` }} />
              <span className="funnel-no" style={{ width: `${(stopped / n) * 100}%` }} />
            </span>
            <span className="funnel-n small muted">
              {passed}
              {stopped ? ` · ${stopped} stopped` : ''}
            </span>
          </a>
        );
      })}
    </div>
  );
}

const GREETING = { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening' };

/** The whole band. */
export function ReportBand({ report, name }: { report: Report; name?: string }) {
  const r = report;
  const trend = useMemo(() => {
    if (r.inPrevious === 0) return null;
    const k = Math.round(((r.inSpan - r.inPrevious) / r.inPrevious) * 100);
    return k;
  }, [r.inSpan, r.inPrevious]);
  return (
    <section className="report" aria-label="Where the thesis stands">
      <div className="report-say">
        <h2>
          {GREETING[r.partOfDay]}
          {name ? `, ${name}` : ''}
        </h2>
        <p className="report-head">{r.headline}</p>
      </div>

      <div className="report-figs">
        {/* The molecule the whole thesis is about, turning. Put your finger
            on it and turn it yourself. */}
        <Molecule height={150} />
        <div className="fig">
          <strong>
            <CountUp to={r.total} />
          </strong>
          <span className="small muted">entries in all</span>
        </div>
        <div className="fig">
          <strong>
            <CountUp to={r.inSpan} />
          </strong>
          <span className="small muted">
            last {r.weeks.length} weeks
            {trend !== null && trend !== 0 ? ` · ${trend > 0 ? '+' : ''}${trend}%` : ''}
          </span>
        </div>
        {r.funnel && (
          <div className="fig">
            <strong>
              <CountUp to={r.funnel.batches} />
            </strong>
            <span className="small muted">formulations</span>
          </div>
        )}
        <Ring value={r.sectionsUsed} of={r.sections} label="sections in use" />
      </div>

      <Pulse weeks={r.weeks} />
    </section>
  );
}
