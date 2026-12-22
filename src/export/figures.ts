// Figures for the thesis.
//
// The Word thesis builder carried tables and photographs but not one chart, so
// every release profile, calibration line and response surface had to be
// redrawn by hand in a spreadsheet. That is laborious, and it is the usual way
// a thesis's figures stop agreeing with the data behind them: the chart is
// drawn once, the data is corrected later, and nobody redraws the chart.
//
// So figures are generated here from the same records the tables come from.
// Change a reading and the figure changes with it.
//
// HOW THIS IS BUILT, AND WHY
// Everything in this file returns SVG as a STRING, with no document, no
// canvas and no browser. That is not an affectation: it means every tick, every
// axis bound and every error bar can be checked by an ordinary unit test, in
// node, with no browser at all. Turning the SVG into a PNG needs a browser and
// lives in raster.ts, where it is a dozen lines and nothing can go
// mathematically wrong.
//
// The figures are deliberately plain: black on white, one typeface, no
// gridlines unless they help, no background fill, no shadow. A thesis figure is
// read in print, often photocopied, and journal style is plainer than anything a
// spreadsheet offers by default.

export interface FigureStyle {
  /** Width in CSS pixels at scale 1. Height follows from the aspect. */
  width: number;
  height: number;
  /** Point size of the axis labels at scale 1. */
  font: number;
  /** Serif to match a thesis body text, or sans for a poster. */
  family: string;
}

export const THESIS_STYLE: FigureStyle = {
  width: 520,
  height: 360,
  font: 13,
  family: 'Georgia, "Times New Roman", serif',
};

const PAD = { left: 64, right: 18, top: 16, bottom: 52 };

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Round for display without trailing zeros: 1.50 -> "1.5", 1.00 -> "1". */
export function tidy(n: number, places = 2): string {
  if (!Number.isFinite(n)) return '';
  const s = n.toFixed(places);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/**
 * Axis ticks a person would choose: steps of 1, 2 or 5 times a power of ten,
 * covering the data, with the bounds landing ON ticks.
 *
 * A spreadsheet will happily label an axis 0, 3.7, 7.4, 11.1. Nobody reads a
 * value off an axis like that.
 */
export function niceTicks(lo: number, hi: number, want = 5): { lo: number; hi: number; ticks: number[] } {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { lo: 0, hi: 1, ticks: [0, 1] };
  if (hi === lo) {
    // A flat series still deserves a readable axis around its one value.
    const pad = Math.abs(hi) > 0 ? Math.abs(hi) / 10 : 1;
    lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / Math.max(1, want);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  // Counting in integers avoids the drift that adding `step` repeatedly gives.
  const n = Math.round((end - start) / step);
  for (let i = 0; i <= n; i++) ticks.push(Number((start + i * step).toPrecision(12)));
  return { lo: start, hi: end, ticks };
}

interface Frame {
  sx: (v: number) => number;
  sy: (v: number) => number;
  x: { lo: number; hi: number; ticks: number[] };
  y: { lo: number; hi: number; ticks: number[] };
  parts: string[];
}

function frame(
  xs: number[],
  ys: number[],
  xLabel: string,
  yLabel: string,
  st: FigureStyle,
  opts: { yFromZero?: boolean } = {},
): Frame {
  const x = niceTicks(Math.min(...xs), Math.max(...xs));
  const yLo = opts.yFromZero ? Math.min(0, ...ys) : Math.min(...ys);
  const y = niceTicks(yLo, Math.max(...ys));
  const w = st.width - PAD.left - PAD.right;
  const h = st.height - PAD.top - PAD.bottom;
  const sx = (v: number) => PAD.left + ((v - x.lo) / (x.hi - x.lo)) * w;
  const sy = (v: number) => PAD.top + h - ((v - y.lo) / (y.hi - y.lo)) * h;
  const parts: string[] = [];
  // Axes: two lines, no box. A box round a plot adds ink and no information.
  parts.push(
    `<path d="M${PAD.left} ${PAD.top} L${PAD.left} ${PAD.top + h} L${PAD.left + w} ${PAD.top + h}" fill="none" stroke="#000" stroke-width="1"/>`,
  );
  for (const t of x.ticks) {
    const px = sx(t);
    parts.push(`<path d="M${px.toFixed(1)} ${PAD.top + h} L${px.toFixed(1)} ${PAD.top + h + 5}" stroke="#000" stroke-width="1"/>`);
    parts.push(
      `<text x="${px.toFixed(1)}" y="${PAD.top + h + 19}" text-anchor="middle" font-size="${st.font}">${esc(tidy(t, 3))}</text>`,
    );
  }
  for (const t of y.ticks) {
    const py = sy(t);
    parts.push(`<path d="M${PAD.left - 5} ${py.toFixed(1)} L${PAD.left} ${py.toFixed(1)}" stroke="#000" stroke-width="1"/>`);
    parts.push(
      `<text x="${PAD.left - 9}" y="${(py + st.font * 0.35).toFixed(1)}" text-anchor="end" font-size="${st.font}">${esc(tidy(t, 3))}</text>`,
    );
  }
  parts.push(
    `<text x="${PAD.left + w / 2}" y="${st.height - 8}" text-anchor="middle" font-size="${st.font + 1}">${esc(xLabel)}</text>`,
  );
  parts.push(
    `<text x="14" y="${PAD.top + h / 2}" text-anchor="middle" font-size="${st.font + 1}" transform="rotate(-90 14 ${PAD.top + h / 2})">${esc(yLabel)}</text>`,
  );
  return { sx, sy, x, y, parts };
}

function wrap(body: string, st: FigureStyle, title: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${st.width}" height="${st.height}" ` +
    `viewBox="0 0 ${st.width} ${st.height}" font-family='${st.family}' role="img" aria-label="${esc(title)}">` +
    `<rect width="${st.width}" height="${st.height}" fill="#fff"/>${body}</svg>`
  );
}

/** Open and filled markers, so series stay apart in black and white. */
const MARKERS = ['circle', 'square', 'triangle', 'diamond'] as const;

function marker(kind: (typeof MARKERS)[number], x: number, y: number, r: number, filled: boolean): string {
  const fill = filled ? '#000' : '#fff';
  const common = `fill="${fill}" stroke="#000" stroke-width="1.2"`;
  if (kind === 'circle') return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" ${common}/>`;
  if (kind === 'square')
    return `<rect x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${r * 2}" height="${r * 2}" ${common}/>`;
  if (kind === 'triangle')
    return `<polygon points="${x.toFixed(1)},${(y - r).toFixed(1)} ${(x + r).toFixed(1)},${(y + r).toFixed(1)} ${(x - r).toFixed(1)},${(y + r).toFixed(1)}" ${common}/>`;
  return `<polygon points="${x.toFixed(1)},${(y - r).toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + r).toFixed(1)} ${(x - r).toFixed(1)},${y.toFixed(1)}" ${common}/>`;
}

export interface ProfileSeries {
  label: string;
  points: { t: number; mean: number; sd?: number; n?: number }[];
}

/**
 * A profile: one or more series of mean against time, with error bars.
 *
 * This is the release curve, the permeation curve, the stability curve - the
 * commonest figure in this kind of thesis.
 */
export function profileFigure(
  series: ProfileSeries[],
  xLabel: string,
  yLabel: string,
  st: FigureStyle = THESIS_STYLE,
): string {
  const pts = series.flatMap((s) => s.points);
  if (pts.length < 2) return '';
  const ys = pts.flatMap((p) => [p.mean - (p.sd ?? 0), p.mean + (p.sd ?? 0)]);
  const f = frame(pts.map((p) => p.t), ys, xLabel, yLabel, st, { yFromZero: true });
  const body = [...f.parts];
  series.forEach((s, i) => {
    const kind = MARKERS[i % MARKERS.length];
    const filled = i % 2 === 0;
    const ordered = s.points.slice().sort((a, b) => a.t - b.t);
    if (ordered.length > 1) {
      const d = ordered.map((p, k) => `${k ? 'L' : 'M'}${f.sx(p.t).toFixed(1)} ${f.sy(p.mean).toFixed(1)}`).join(' ');
      body.push(`<path d="${d}" fill="none" stroke="#000" stroke-width="1.2"${i % 2 ? ' stroke-dasharray="5 3"' : ''}/>`);
    }
    for (const p of ordered) {
      if (p.sd && p.sd > 0) {
        const x = f.sx(p.t);
        body.push(
          `<path d="M${x.toFixed(1)} ${f.sy(p.mean - p.sd).toFixed(1)} L${x.toFixed(1)} ${f.sy(p.mean + p.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
          `<path d="M${(x - 3).toFixed(1)} ${f.sy(p.mean + p.sd).toFixed(1)} L${(x + 3).toFixed(1)} ${f.sy(p.mean + p.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
          `<path d="M${(x - 3).toFixed(1)} ${f.sy(p.mean - p.sd).toFixed(1)} L${(x + 3).toFixed(1)} ${f.sy(p.mean - p.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
        );
      }
      body.push(marker(kind, f.sx(p.t), f.sy(p.mean), 3.4, filled));
    }
  });
  // Legend inside the plot, top left, only when there is more than one series.
  if (series.length > 1) {
    series.forEach((s, i) => {
      const y = PAD.top + 12 + i * (st.font + 6);
      body.push(marker(MARKERS[i % MARKERS.length], PAD.left + 16, y - 4, 3.4, i % 2 === 0));
      body.push(`<text x="${PAD.left + 26}" y="${y}" font-size="${st.font}">${esc(s.label)}</text>`);
    });
  }
  return wrap(body.join(''), st, `${yLabel} against ${xLabel}`);
}

export interface Bar {
  label: string;
  mean: number;
  sd?: number;
  n?: number;
}

/** Bars with error bars: one measurement compared across formulations. */
export function barFigure(bars: Bar[], yLabel: string, st: FigureStyle = THESIS_STYLE): string {
  if (!bars.length) return '';
  const ys = bars.flatMap((b) => [0, b.mean + (b.sd ?? 0), b.mean - (b.sd ?? 0)]);
  const y = niceTicks(Math.min(...ys), Math.max(...ys));
  const w = st.width - PAD.left - PAD.right;
  const h = st.height - PAD.top - PAD.bottom;
  const sy = (v: number) => PAD.top + h - ((v - y.lo) / (y.hi - y.lo)) * h;
  const slot = w / bars.length;
  const bw = Math.min(slot * 0.6, 46);
  const body: string[] = [
    `<path d="M${PAD.left} ${PAD.top} L${PAD.left} ${PAD.top + h} L${PAD.left + w} ${PAD.top + h}" fill="none" stroke="#000" stroke-width="1"/>`,
  ];
  for (const t of y.ticks) {
    const py = sy(t);
    body.push(`<path d="M${PAD.left - 5} ${py.toFixed(1)} L${PAD.left} ${py.toFixed(1)}" stroke="#000" stroke-width="1"/>`);
    body.push(
      `<text x="${PAD.left - 9}" y="${(py + st.font * 0.35).toFixed(1)}" text-anchor="end" font-size="${st.font}">${esc(tidy(t, 3))}</text>`,
    );
  }
  bars.forEach((b, i) => {
    const cx = PAD.left + slot * (i + 0.5);
    const top = sy(Math.max(b.mean, y.lo));
    const base = sy(Math.max(0, y.lo));
    body.push(
      `<rect x="${(cx - bw / 2).toFixed(1)}" y="${Math.min(top, base).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(base - top).toFixed(1)}" fill="#fff" stroke="#000" stroke-width="1.2"/>`,
    );
    if (b.sd && b.sd > 0) {
      body.push(
        `<path d="M${cx.toFixed(1)} ${sy(b.mean - b.sd).toFixed(1)} L${cx.toFixed(1)} ${sy(b.mean + b.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
        `<path d="M${(cx - 4).toFixed(1)} ${sy(b.mean + b.sd).toFixed(1)} L${(cx + 4).toFixed(1)} ${sy(b.mean + b.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
        `<path d="M${(cx - 4).toFixed(1)} ${sy(b.mean - b.sd).toFixed(1)} L${(cx + 4).toFixed(1)} ${sy(b.mean - b.sd).toFixed(1)}" stroke="#000" stroke-width="1"/>`,
      );
    }
    body.push(
      `<text x="${cx.toFixed(1)}" y="${PAD.top + h + 19}" text-anchor="middle" font-size="${st.font}">${esc(b.label)}</text>`,
    );
  });
  body.push(
    `<text x="14" y="${PAD.top + h / 2}" text-anchor="middle" font-size="${st.font + 1}" transform="rotate(-90 14 ${PAD.top + h / 2})">${esc(yLabel)}</text>`,
  );
  return wrap(body.join(''), st, yLabel);
}

/** A straight-line fit with its points: calibration, or a kinetic plot. */
export function scatterFitFigure(
  xs: number[],
  ys: number[],
  fit: { slope: number; intercept: number } | null,
  xLabel: string,
  yLabel: string,
  st: FigureStyle = THESIS_STYLE,
): string {
  if (xs.length < 2 || xs.length !== ys.length) return '';
  const f = frame(xs, ys, xLabel, yLabel, st);
  const body = [...f.parts];
  if (fit) {
    // Draw the line across the plotted range only. Extending a fitted line
    // beyond the data it was fitted to is the most common dishonest figure in
    // a thesis, and it is usually accidental.
    const x1 = f.x.lo;
    const x2 = f.x.hi;
    const inRangeLo = Math.max(x1, Math.min(...xs));
    const inRangeHi = Math.min(x2, Math.max(...xs));
    const yAt = (x: number) => fit.slope * x + fit.intercept;
    body.push(
      `<path d="M${f.sx(inRangeLo).toFixed(1)} ${f.sy(yAt(inRangeLo)).toFixed(1)} L${f.sx(inRangeHi).toFixed(1)} ${f.sy(yAt(inRangeHi)).toFixed(1)}" fill="none" stroke="#000" stroke-width="1.2"/>`,
    );
  }
  for (let i = 0; i < xs.length; i++) body.push(marker('circle', f.sx(xs[i]), f.sy(ys[i]), 3.2, true));
  return wrap(body.join(''), st, `${yLabel} against ${xLabel}`);
}

/** Residuals against fitted values, with the zero line. */
export function residualFigure(
  fitted: number[],
  residuals: number[],
  st: FigureStyle = THESIS_STYLE,
): string {
  if (fitted.length < 2) return '';
  const span = Math.max(...residuals.map(Math.abs));
  const f = frame(fitted, [-span, span], 'Fitted value', 'Residual', st);
  const body = [...f.parts];
  body.push(
    `<path d="M${PAD.left} ${f.sy(0).toFixed(1)} L${(st.width - PAD.right).toFixed(1)} ${f.sy(0).toFixed(1)}" stroke="#000" stroke-width="0.8" stroke-dasharray="4 3"/>`,
  );
  for (let i = 0; i < fitted.length; i++) body.push(marker('circle', f.sx(fitted[i]), f.sy(residuals[i]), 3.2, false));
  return wrap(body.join(''), st, 'Residuals against fitted values');
}

// ---------------------------------------------------------------------------
// Captions.

export interface CaptionInput {
  /** What the figure shows, as a sentence fragment: "Cumulative release of ..." */
  what: string;
  /** The conditions: "in simulated nasal fluid at 34 degrees". */
  conditions?: string;
  /** Replicates behind each point, when they are all the same. */
  n?: number | null;
  /** Whether the bars are standard deviation or standard error. */
  spread?: 'sd' | 'sem' | 'none';
  /** Anything a reader must know not to be misled. */
  note?: string;
}

/**
 * A caption that says what a caption must say.
 *
 * A figure caption has to stand alone: a reader who sees only the figure and
 * its caption must be able to tell what was measured, on what, how many times,
 * and what the bars mean. Students routinely write "Figure 3. Release profile"
 * and lose marks for it.
 */
export function caption(number: number, c: CaptionInput): string {
  const bits: string[] = [];
  let first = c.what.trim().replace(/\.$/, '');
  if (c.conditions?.trim()) first += ` ${c.conditions.trim().replace(/\.$/, '')}`;
  bits.push(first + '.');
  if (c.spread && c.spread !== 'none') {
    const word = c.spread === 'sd' ? 'standard deviation' : 'standard error of the mean';
    bits.push(c.n ? `Mean ± ${word}, n = ${c.n}.` : `Mean ± ${word}.`);
  } else if (c.n) {
    bits.push(`n = ${c.n}.`);
  }
  if (c.note?.trim()) bits.push(c.note.trim().replace(/\.?$/, '.'));
  return `Figure ${number}. ${bits.join(' ')}`;
}

/** What a caption is still missing, so the student can be told rather than left to guess. */
export function captionGaps(c: CaptionInput): string[] {
  const gaps: string[] = [];
  if (!c.conditions?.trim())
    gaps.push('The conditions are missing: the medium, the temperature, the apparatus. A reader cannot repeat the experiment from this caption.');
  if (c.n == null)
    gaps.push('The number of replicates is missing. A figure without n cannot be judged, and reviewers ask for it first.');
  if (!c.spread || c.spread === 'none')
    gaps.push('It does not say what the error bars are. Standard deviation and standard error look identical and mean different things.');
  return gaps;
}
