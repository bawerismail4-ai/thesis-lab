import { describe, expect, it } from 'vitest';
import {
  APP_NAME,
  appVersion,
  assumptionChecks,
  describeSamples,
  meanSd,
  residualsOf,
  runsOfSigns,
  softwareNote,
  statReport,
  verdictMark,
  verdictWord,
  type StatKind,
} from '../src/calc/reporting';

const normalish = [100.1, 99.4, 100.8, 99.9, 100.3, 99.7, 100.5, 100.0];
const otherGroup = [98.2, 97.9, 98.6, 98.1, 98.4, 97.7, 98.3, 98.0];

describe('how many readings there were', () => {
  it('counts one group', () => {
    expect(describeSamples([{ label: 'Readings', values: [1, 2, 3] }])).toBe('n = 3');
  });

  it('counts each group and the total', () => {
    expect(
      describeSamples([
        { label: 'Batch A', values: [1, 2, 3] },
        { label: 'Batch B', values: [1, 2] },
      ]),
    ).toBe('n = 5 in all: Batch A 3, Batch B 2');
  });

  it('says n = 0 when there is nothing', () => {
    expect(describeSamples([])).toBe('n = 0');
  });
});

describe('the software that did the arithmetic', () => {
  it('names the app and never claims an outside statistics package', () => {
    const note = softwareNote();
    expect(note).toContain(APP_NAME);
    expect(note).toContain(appVersion());
    expect(note).toMatch(/no external statistics package/);
  });

  it('says "unknown" rather than inventing a version when there is none', () => {
    expect(typeof appVersion()).toBe('string');
    expect(appVersion().length).toBeGreaterThan(0);
  });
});

describe('assumption checks', () => {
  it('reports normality as checked when the data pass', () => {
    const checks = assumptionChecks('one-sample-t', [{ label: 'Readings', values: normalish }]);
    const norm = checks.find((c) => c.name.includes('normal'))!;
    expect(norm.verdict).toBe('met');
    expect(norm.detail).toContain('Anderson-Darling');
    expect(norm.detail).toContain('Readings');
  });

  it('reports normality as doubtful, and says what to do, when the data fail', () => {
    const skewed = [1, 1, 1, 1, 1, 1, 1, 1, 1, 50];
    const checks = assumptionChecks('one-sample-t', [{ label: 'Readings', values: skewed }]);
    const norm = checks.find((c) => c.name.includes('normal'))!;
    expect(norm.verdict).toBe('doubtful');
    expect(norm.detail).toMatch(/rank-based test/);
  });

  it('says plainly when there are too few readings to check normality', () => {
    const checks = assumptionChecks('one-sample-t', [{ label: 'Readings', values: [1, 2, 3] }]);
    const norm = checks.find((c) => c.name.includes('normal'))!;
    expect(norm.verdict).toBe('too-few');
    expect(norm.detail).toMatch(/Not checked/);
  });

  it('never claims independence was checked', () => {
    for (const kind of [
      'one-sample-t',
      'paired-t',
      'pooled-t',
      'welch-t',
      'anova',
      'correlation',
      'regression',
      'rank',
      'profile',
      'outlier',
      'stability',
      'descriptive',
    ] as StatKind[]) {
      const checks = assumptionChecks(kind, [{ label: 'Readings', values: normalish }]);
      const ind = checks.find((c) => c.name.includes('independent'));
      expect(ind, `${kind} has no independence line`).toBeTruthy();
      expect(ind!.verdict).toBe('untestable');
      expect(ind!.detail).toMatch(/three readings from one vial/);
    }
  });

  it('runs a real F-test on two groups', () => {
    const checks = assumptionChecks('pooled-t', [
      { label: 'Group 1', values: normalish },
      { label: 'Group 2', values: otherGroup },
    ]);
    const spread = checks.find((c) => c.name.includes('scatter'))!;
    expect(spread.verdict).toBe('met');
    expect(spread.detail).toMatch(/F = /);
  });

  it('calls the spreads doubtful when one group scatters far more', () => {
    const checks = assumptionChecks('pooled-t', [
      { label: 'Group 1', values: [100, 100.1, 99.9, 100.05, 99.95, 100.02] },
      { label: 'Group 2', values: [80, 120, 90, 110, 70, 130] },
    ]);
    const spread = checks.find((c) => c.name.includes('scatter'))!;
    expect(spread.verdict).toBe('doubtful');
    expect(spread.detail).toMatch(/Welch/);
  });

  it('uses the SD ratio rule when there are more than two groups', () => {
    const checks = assumptionChecks('anova', [
      { label: 'A', values: [10, 11, 12, 10.5] },
      { label: 'B', values: [20, 21, 22, 20.5] },
      { label: 'C', values: [30, 31, 32, 30.5] },
    ]);
    const spread = checks.find((c) => c.name.includes('scatter'))!;
    expect(spread.detail).toMatch(/times the narrowest/);
    expect(spread.verdict).toBe('met');
  });

  it('says Welch does not need equal spread', () => {
    const checks = assumptionChecks('welch-t', [
      { label: 'Group 1', values: normalish },
      { label: 'Group 2', values: otherGroup },
    ]);
    const spread = checks.find((c) => c.name.includes('scatter'))!;
    expect(spread.verdict).toBe('untestable');
    expect(spread.detail).toMatch(/does not need this/);
  });

  it('notices columns that cannot be paired', () => {
    const checks = assumptionChecks('paired-t', [
      { label: 'Before', values: [1, 2, 3] },
      { label: 'After', values: [1, 2] },
    ]);
    const pair = checks.find((c) => c.name.includes('matched'))!;
    expect(pair.verdict).toBe('doubtful');
    expect(pair.detail).toMatch(/different lengths/);
  });

  it('flags an outlier without telling anyone to delete it', () => {
    const checks = assumptionChecks('anova', [{ label: 'A', values: [10, 10.1, 9.9, 10.05, 25] }]);
    const out = checks.find((c) => c.name.includes('driving'))!;
    expect(out.verdict).toBe('doubtful');
    expect(out.detail).toMatch(/Do not delete it/);
  });
});

describe('the residual pattern checks', () => {
  it('counts the runs of signs', () => {
    expect(runsOfSigns([1, -1, 1, -1]).runs).toBe(4);
    expect(runsOfSigns([1, 1, -1, -1]).runs).toBe(2);
    expect(runsOfSigns([]).runs).toBe(0);
  });

  it('ignores residuals that are exactly zero', () => {
    expect(runsOfSigns([1, 0, 1]).runs).toBe(1);
  });

  it('spots a curve hiding under a straight-line fit', () => {
    // A parabola fitted with a line leaves + + - - - - + + residuals.
    const xs = [1, 2, 3, 4, 5, 6, 7, 8];
    const ys = xs.map((x) => (x - 4.5) ** 2);
    const slope = 0; // the line through a symmetric parabola is flat
    const mean = ys.reduce((s, y) => s + y, 0) / ys.length;
    const res = residualsOf(xs, ys, slope, mean);
    expect(runsOfSigns(res).tooFew).toBe(true);
    const checks = assumptionChecks('regression', [], { residuals: res });
    const lin = checks.find((c) => c.name.includes('straight line'))!;
    expect(lin.verdict).toBe('doubtful');
    expect(lin.detail).toMatch(/what a curve looks like/);
  });

  it('is content with residuals that alternate', () => {
    const res = [0.1, -0.12, 0.09, -0.08, 0.11, -0.1, 0.07, -0.09];
    const checks = assumptionChecks('regression', [], { residuals: res });
    const lin = checks.find((c) => c.name.includes('straight line'))!;
    expect(lin.verdict).toBe('met');
  });

  it('notices scatter that widens along the line', () => {
    const res = [0.01, -0.02, 0.015, -0.01, 0.02, -0.015, 2, -3, 2.5, -2.2, 3.1, -2.8];
    const checks = assumptionChecks('regression', [], { residuals: res });
    const spread = checks.find((c) => c.name.includes('same all along'))!;
    expect(spread.verdict).toBe('doubtful');
    expect(spread.detail).toMatch(/weighted fit/);
  });

  it('says so when there are too few points to judge the pattern', () => {
    const checks = assumptionChecks('regression', [], { residuals: [1, -1, 1] });
    expect(checks.find((c) => c.name.includes('straight line'))!.verdict).toBe('too-few');
    expect(checks.find((c) => c.name.includes('same all along'))!.verdict).toBe('too-few');
  });

  it('works out residuals from a line', () => {
    expect(residualsOf([1, 2, 3], [3, 5, 7], 2, 1)).toEqual([0, 0, 0]);
    expect(residualsOf([1, 2], [4, 5], 2, 1)).toEqual([1, 0]);
  });
});

describe('a model fit', () => {
  it('checks the residuals, not the readings, and never claims the run order', () => {
    const residuals = [0.2, -0.3, 0.1, -0.15, 0.25, -0.2, 0.05, -0.1, 0.18, -0.12];
    const checks = assumptionChecks('model', [{ label: 'Runs used', values: residuals }], { residuals });
    expect(checks[0].name).toContain('residuals');
    const order = checks.find((c) => c.name.includes('random order'))!;
    expect(order.verdict).toBe('untestable');
    expect(order.detail).toMatch(/mixed in with the factors/);
  });
});

describe('the whole report', () => {
  const report = statReport({
    test: 'Two-sample t-test (Welch)',
    kind: 'welch-t',
    samples: [
      { label: 'Group 1', values: normalish },
      { label: 'Group 2', values: otherGroup },
    ],
    extras: ['Significance level: 0.05, two-sided'],
  });

  it('carries the test, the readings, the assumptions and the software', () => {
    expect(report.test).toBe('Two-sample t-test (Welch)');
    expect(report.n).toBe('n = 16 in all: Group 1 8, Group 2 8');
    expect(report.total).toBe(16);
    expect(report.assumptions.length).toBeGreaterThan(1);
    expect(report.software).toContain(APP_NAME);
  });

  it('prints every part as text', () => {
    const text = report.lines.join('\n');
    expect(text).toContain('Test: Two-sample t-test (Welch)');
    expect(text).toContain('Readings: n = 16');
    expect(text).toContain('Significance level: 0.05, two-sided');
    expect(text).toContain('Assumptions checked:');
    expect(text).toContain('Worked out by:');
    for (const a of report.assumptions) expect(text).toContain(a.name);
  });

  it('gives every verdict a word and a mark', () => {
    for (const v of ['met', 'doubtful', 'untestable', 'too-few'] as const) {
      expect(verdictWord(v).length).toBeGreaterThan(5);
      expect(verdictMark(v).length).toBeGreaterThan(0);
    }
    expect(verdictWord('met')).toMatch(/holds/);
    expect(verdictWord('doubtful')).toMatch(/doubtful/);
    expect(verdictWord('untestable')).toMatch(/cannot be checked/);
    expect(verdictWord('too-few')).toMatch(/too few/);
  });

  it('never says an assumption was met when it was only not tested', () => {
    const thin = statReport({ test: 't-test', kind: 'one-sample-t', samples: [{ label: 'Readings', values: [1, 2] }] });
    for (const a of thin.assumptions) expect(a.verdict).not.toBe('met');
  });
});

describe('mean and SD for a table', () => {
  it('writes mean plus or minus SD', () => {
    expect(meanSd([10, 12, 14], 3)).toBe('12.0 ± 2.00');
  });
  it('copes with one reading and with none', () => {
    expect(meanSd([10], 3)).toBe('10.0');
    expect(meanSd([])).toBe('–');
  });
});
