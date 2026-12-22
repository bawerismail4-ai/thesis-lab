import { describe, expect, it } from 'vitest';
import {
  barFigure,
  caption,
  captionGaps,
  niceTicks,
  profileFigure,
  residualFigure,
  scatterFitFigure,
  tidy,
} from '../src/export/figures';

describe('axis ticks a person would choose', () => {
  it('uses steps of 1, 2 or 5 times a power of ten', () => {
    for (const [lo, hi] of [[0, 100], [0, 37], [0, 7.4], [12, 88], [0, 0.0043]] as [number, number][]) {
      const t = niceTicks(lo, hi);
      const step = t.ticks[1] - t.ticks[0];
      const mag = Math.pow(10, Math.floor(Math.log10(step)));
      expect([1, 2, 5, 10]).toContain(Math.round(step / mag));
    }
  });

  it('covers the data, with the bounds landing on ticks', () => {
    const t = niceTicks(3, 97);
    expect(t.lo).toBeLessThanOrEqual(3);
    expect(t.hi).toBeGreaterThanOrEqual(97);
    expect(t.ticks[0]).toBe(t.lo);
    expect(t.ticks[t.ticks.length - 1]).toBe(t.hi);
  });

  it('spaces them evenly, with no floating-point drift', () => {
    const t = niceTicks(0, 1);
    const steps = t.ticks.slice(1).map((v, i) => v - t.ticks[i]);
    for (const s of steps) expect(s).toBeCloseTo(steps[0], 12);
    // 0.30000000000000004 is the classic drift; it must not appear.
    for (const v of t.ticks) expect(String(v).length).toBeLessThan(8);
  });

  it('gives a flat series a readable axis instead of a zero-height one', () => {
    const t = niceTicks(5, 5);
    expect(t.hi).toBeGreaterThan(t.lo);
    expect(t.ticks.length).toBeGreaterThan(1);
  });

  it('survives data that is not numbers', () => {
    expect(niceTicks(NaN, 10).ticks.length).toBeGreaterThan(1);
  });
});

describe('tidying numbers for an axis', () => {
  it('drops trailing zeros', () => {
    expect(tidy(1.5)).toBe('1.5');
    expect(tidy(1.0)).toBe('1');
    expect(tidy(100)).toBe('100');
  });
  it('says nothing for a non-number', () => {
    expect(tidy(NaN)).toBe('');
  });
});

describe('the profile figure', () => {
  const s = [
    { label: 'F1', points: [{ t: 0, mean: 0, sd: 0 }, { t: 30, mean: 42, sd: 3.1 }, { t: 60, mean: 71, sd: 4.2 }] },
    { label: 'F2', points: [{ t: 0, mean: 0, sd: 0 }, { t: 30, mean: 58, sd: 2.4 }, { t: 60, mean: 88, sd: 3.0 }] },
  ];

  it('is well-formed SVG with a white background and no external anything', () => {
    const svg = profileFigure(s, 'Time (min)', 'Cumulative release (%)');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('fill="#fff"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(svg).not.toContain('<image');
  });

  it('labels both axes', () => {
    const svg = profileFigure(s, 'Time (min)', 'Cumulative release (%)');
    expect(svg).toContain('Time (min)');
    expect(svg).toContain('Cumulative release (%)');
  });

  it('draws error bars where there is a standard deviation and not where there is none', () => {
    const one = profileFigure([{ label: 'F1', points: [{ t: 0, mean: 10 }, { t: 1, mean: 20 }] }], 'x', 'y');
    const two = profileFigure([{ label: 'F1', points: [{ t: 0, mean: 10, sd: 2 }, { t: 1, mean: 20, sd: 2 }] }], 'x', 'y');
    expect(two.length).toBeGreaterThan(one.length);
  });

  it('names each series in a legend only when there is more than one', () => {
    expect(profileFigure(s, 'x', 'y')).toContain('F2');
    expect(profileFigure([s[0]], 'x', 'y')).not.toContain('>F1<');
  });

  it('tells series apart by marker and dash, not by colour', () => {
    const svg = profileFigure(s, 'x', 'y');
    expect(svg).toContain('stroke-dasharray');
    expect(svg).toContain('<rect'); // the square marker of the second series
    // Nothing coloured: a photocopied figure must still be readable.
    expect(svg).not.toMatch(/(fill|stroke)="#(?!000|fff)[0-9a-f]{3,6}"/i);
  });

  it('sorts points by time whatever order they were recorded in', () => {
    const muddled = profileFigure(
      [{ label: 'F1', points: [{ t: 60, mean: 71 }, { t: 0, mean: 0 }, { t: 30, mean: 42 }] }],
      'x',
      'y',
    );
    const ordered = profileFigure(
      [{ label: 'F1', points: [{ t: 0, mean: 0 }, { t: 30, mean: 42 }, { t: 60, mean: 71 }] }],
      'x',
      'y',
    );
    expect(muddled).toBe(ordered);
  });

  it('gives nothing back rather than an empty frame when there is no data', () => {
    expect(profileFigure([], 'x', 'y')).toBe('');
    expect(profileFigure([{ label: 'F1', points: [{ t: 0, mean: 1 }] }], 'x', 'y')).toBe('');
  });

  it('escapes a label that would otherwise break the SVG', () => {
    const svg = profileFigure(
      [{ label: 'F1 <script>', points: [{ t: 0, mean: 0 }, { t: 1, mean: 1 }] }, s[1]],
      'a & b',
      'y',
    );
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&amp;');
  });
});

describe('the bar figure', () => {
  const bars = [
    { label: 'F1', mean: 12.4, sd: 1.1 },
    { label: 'F2', mean: 18.9, sd: 2.3 },
    { label: 'F3', mean: 9.2, sd: 0.8 },
  ];

  it('draws one bar per group, with its label', () => {
    const svg = barFigure(bars, 'Gel strength (g)');
    for (const b of bars) expect(svg).toContain(`>${b.label}<`);
    expect(svg).toContain('Gel strength (g)');
  });

  it('always includes zero, because a bar chart that does not is misleading', () => {
    const svg = barFigure([{ label: 'A', mean: 100, sd: 1 }, { label: 'B', mean: 102, sd: 1 }], 'y');
    expect(svg).toContain('>0<');
  });

  it('gives nothing back for no bars', () => {
    expect(barFigure([], 'y')).toBe('');
  });
});

describe('the fitted-line figure', () => {
  it('draws the points and the line', () => {
    const svg = scatterFitFigure([2, 5, 10, 20], [5100, 12600, 25200, 50100], { slope: 2505, intercept: 50 }, 'Concentration', 'Area');
    expect(svg).toContain('<circle');
    expect(svg).toContain('<path');
  });

  it('never extends the line past the data it was fitted to', () => {
    // Nice ticks take the axis to 20, but the data stops at 18: the fitted
    // line must stop at 18 too. A line drawn on to the end of the axis is the
    // commonest accidentally dishonest figure in a thesis.
    const svg = scatterFitFigure([2, 18], [10, 90], { slope: 5, intercept: 0 }, 'x', 'y');
    const paths = svg.match(/<path d="M[\d.]+ [\d.]+ L[\d.]+ [\d.]+" fill="none"/g) ?? [];
    expect(paths.length).toBe(1);
    const nums = (paths[0]!.match(/[\d.]+/g) ?? []).map(Number);
    const right = Math.max(nums[0], nums[2]);
    const axisRight = 520 - 18;
    expect(right).toBeLessThan(axisRight);
    // And it really does reach the last point: 18 of a 0-20 axis.
    const plotWidth = 520 - 64 - 18;
    expect(right).toBeCloseTo(64 + (18 / 20) * plotWidth, 0);
  });

  it('copes with no fit at all', () => {
    expect(scatterFitFigure([1, 2], [1, 2], null, 'x', 'y')).toContain('<circle');
  });

  it('refuses mismatched or empty data', () => {
    expect(scatterFitFigure([1, 2], [1], null, 'x', 'y')).toBe('');
    expect(scatterFitFigure([], [], null, 'x', 'y')).toBe('');
  });
});

describe('the residual figure', () => {
  it('draws the zero line and open markers', () => {
    const svg = residualFigure([10, 20, 30, 40], [0.5, -0.3, 0.1, -0.4]);
    expect(svg).toContain('stroke-dasharray');
    expect(svg).toContain('fill="#fff"');
    expect(svg).toContain('Residual');
  });

  it('centres the axis on zero so a bias is visible', () => {
    const svg = residualFigure([1, 2, 3], [0.1, 0.2, 0.15]);
    expect(svg).toContain('>0<');
  });
});

describe('captions that stand alone', () => {
  it('writes the sentence a thesis needs', () => {
    const text = caption(3, {
      what: 'Cumulative release of sumatriptan from formulations F1 to F4',
      conditions: 'in simulated nasal fluid at 34 °C',
      n: 3,
      spread: 'sd',
    });
    expect(text).toBe(
      'Figure 3. Cumulative release of sumatriptan from formulations F1 to F4 in simulated nasal fluid at 34 °C. Mean ± standard deviation, n = 3.',
    );
  });

  it('says which spread it is, because the two look identical', () => {
    expect(caption(1, { what: 'A', n: 6, spread: 'sem' })).toContain('standard error of the mean');
    expect(caption(1, { what: 'A', n: 6, spread: 'sd' })).toContain('standard deviation');
  });

  it('does not invent an n or a spread it was not given', () => {
    const text = caption(1, { what: 'A' });
    expect(text).toBe('Figure 1. A.');
    expect(text).not.toMatch(/n =/);
  });

  it('never ends up with two full stops', () => {
    expect(caption(2, { what: 'Something.', conditions: 'at 34 °C.', note: 'One outlier excluded.' })).not.toMatch(/\.\./);
  });

  it('says what is still missing rather than leaving the student to guess', () => {
    const gaps = captionGaps({ what: 'Release profile' });
    expect(gaps).toHaveLength(3);
    expect(gaps.join(' ')).toMatch(/conditions are missing/);
    expect(gaps.join(' ')).toMatch(/number of replicates/);
    expect(gaps.join(' ')).toMatch(/what the error bars are/);
  });

  it('is satisfied by a complete caption', () => {
    expect(captionGaps({ what: 'A', conditions: 'at 34 °C', n: 3, spread: 'sd' })).toHaveLength(0);
  });
});
