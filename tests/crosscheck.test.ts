import { describe, expect, it } from 'vitest';
import {
  COL_CHECK,
  DEFAULT_TOLERANCE,
  KIND_WORDS,
  MINITAB_STEPS,
  allowed,
  checkRows,
  columnsText,
  compare,
  compareLine,
  comparisonText,
  exportName,
  exportText,
  methodsSentence,
  newCheck,
  rScript,
  readNumber,
  summary,
  summaryText,
  type Analysis,
  type CheckData,
  type Quantity,
} from '../src/core/crosscheck';
import type { Rec } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const T0 = Date.UTC(2026, 5, 1, 9, 0);

const tTest: Analysis = {
  kind: 'two-sample-t',
  title: 'F3 vs F5 viscosity',
  settings: 'Welch, not pooled',
  columns: [
    { id: 'f3', label: 'F3', numbers: [120.4, 118.9, 121.2] },
    { id: 'f5', label: 'F5', numbers: [142.1, 139.8, 144.0] },
  ],
  quantities: [
    { id: 't', label: 't statistic', value: -12.3456, decimals: 4 },
    { id: 'df', label: 'Degrees of freedom', value: 3.87, decimals: 2 },
    { id: 'p', label: 'p-value', value: 0.000412, kind: 'p' },
  ],
};

const data = (over: Partial<CheckData> = {}): CheckData => ({ ...newCheck(tTest, 'R', T0), ...over });

const rec = (id: string, d: CheckData): Rec => ({ id, col: COL_CHECK, createdAt: T0, updatedAt: T0, data: d as never });

const fakeVault = (recs: Rec[]) => ({ list: (col: string) => recs.filter((r) => r.col === col) }) as unknown as Vault;

describe('reading a number the way a student types it', () => {
  it('takes plain numbers', () => {
    expect(readNumber('12.345')).toBe(12.345);
    expect(readNumber('  -0.5 ')).toBe(-0.5);
    expect(readNumber('1.2e-4')).toBeCloseTo(0.00012, 12);
  });

  it('takes what R prints for a tiny p-value', () => {
    expect(readNumber('< 2.2e-16')).toBeCloseTo(2.2e-16, 20);
    expect(readNumber('p < 0.001')).toBe(0.001);
    expect(readNumber('p = 0.043')).toBe(0.043);
  });

  it('takes a comma as a decimal point, and ignores thousands separators', () => {
    expect(readNumber('1,25')).toBe(1.25);
    expect(readNumber('12,345.6')).toBe(12345.6);
  });

  it('says nothing for nothing', () => {
    expect(readNumber('')).toBeNull();
    expect(readNumber(undefined)).toBeNull();
    expect(readNumber('about the same')).toBeNull();
  });
});

describe('how close is close enough', () => {
  const q = (over: Partial<Quantity>): Quantity => ({ id: 'x', label: 'x', value: 100, ...over });

  it('scales with the value', () => {
    expect(allowed(q({ value: 100 }), 1)).toBeCloseTo(1, 10);
    expect(allowed(q({ value: 0.5 }), 1)).toBeCloseTo(0.005, 10);
  });

  it('gives p-values a flat floor, because programs round them', () => {
    expect(allowed(q({ value: 0.0001, kind: 'p' }), 1)).toBeCloseTo(0.0005, 10);
  });

  it('forgives a difference from zero', () => {
    expect(allowed(q({ value: 0 }), 1)).toBeGreaterThan(0);
  });
});

describe('comparing one quantity', () => {
  const t = tTest.quantities[0];

  it('agrees when R prints the same figure, rounded', () => {
    const line = compareLine(t, '-12.346', 1);
    expect(line.agreement).toBe('agrees');
    expect(line.relative).toBeCloseTo(-0.0032, 3);
  });

  it('disagrees when the numbers are really different', () => {
    const line = compareLine(t, '-8.21', 1);
    expect(line.agreement).toBe('differs');
    expect(line.diff).toBeCloseTo(4.1356, 4);
  });

  it('is blank until something is typed', () => {
    expect(compareLine(t, '', 1).agreement).toBe('blank');
    expect(compareLine(t, '   ', 1).outside).toBeNull();
  });

  it('shouts when the two programs land on opposite sides of 0.05', () => {
    const p: Quantity = { id: 'p', label: 'p', value: 0.049, kind: 'p' };
    const line = compareLine(p, '0.051', 50);
    expect(line.flip).toBe(true);
    expect(line.agreement).toBe('differs');
  });

  it('does not shout when both say significant, even far apart', () => {
    const p: Quantity = { id: 'p', label: 'p', value: 0.01, kind: 'p' };
    expect(compareLine(p, '0.02', 500).flip).toBe(false);
  });
});

describe('the whole comparison', () => {
  it('waits while boxes are empty', () => {
    const c = compare(data());
    expect(c.state).toBe('incomplete');
    expect(c.filled).toBe(0);
    expect(c.total).toBe(3);
    expect(comparisonText(data(), c)).toMatch(/Nothing typed in from R yet/);
  });

  it('counts a partly typed check as still waiting', () => {
    const d = data({ outside: { t: '-12.35' } });
    const c = compare(d);
    expect(c.state).toBe('incomplete');
    expect(comparisonText(d, c)).toBe('1 of 3 numbers typed in from R.');
  });

  it('agrees once everything matches', () => {
    const d = data({ outside: { t: '-12.3456', df: '3.87', p: '0.000412' } });
    const c = compare(d);
    expect(c.state).toBe('agrees');
    expect(c.problems).toEqual([]);
    expect(comparisonText(d, c)).toBe('All 3 numbers agree with R inside 1%.');
  });

  it('names the disagreements, worst first', () => {
    const d = data({ outside: { t: '-12.3456', df: '4.0', p: '0.4' } });
    const c = compare(d);
    expect(c.state).toBe('differs');
    expect(c.conclusionDiffers).toBe(true);
    expect(c.problems[0].id).toBe('p');
    expect(comparisonText(d, c)).toMatch(/^2 of 3 numbers do not agree with R inside 1%/);
    expect(comparisonText(d, c)).toMatch(/disagree about whether the result is significant/);
  });

  it('a disagreement outranks the empty boxes', () => {
    const d = data({ outside: { df: '9' } });
    expect(compare(d).state).toBe('differs');
    expect(comparisonText(d, compare(d))).toMatch(/^1 of 3 numbers does not agree/);
  });

  it('uses 1% unless told otherwise', () => {
    expect(DEFAULT_TOLERANCE).toBe(1);
    const d = data({ tolerance: 0.001, outside: { t: '-12.346', df: '3.87', p: '0.000412' } });
    expect(compare(d).state).toBe('differs');
  });
});

describe('the sentence for the thesis', () => {
  it('says so when the two agree', () => {
    const d = data({ outside: { t: '-12.3456', df: '3.87', p: '0.000412' }, version: '4.4.1', checkedAt: T0 });
    const s = methodsSentence(d, compare(d));
    expect(s.startsWith('F3 vs F5 viscosity')).toBe(true);
    expect(s).toMatch(/repeated independently in R \(4\.4\.1\) on 2026-06-01/);
    expect(s).toMatch(/all 3 reported quantities agreed to within 1%/);
  });

  it('owns up when they do not', () => {
    const d = data({ outside: { t: '-99' }, checkedAt: T0 });
    expect(methodsSentence(d, compare(d))).toMatch(/differed by more than 1% and was\s+reconciled before reporting/);
  });

  it('says plainly when nothing has been done yet', () => {
    const d = data({ software: 'Minitab' });
    expect(methodsSentence(d, compare(d))).toBe(
      'F3 vs F5 viscosity (two groups compared (t-test)) has not yet been repeated in Minitab.',
    );
  });
});

describe('what gets pasted into R', () => {
  const script = rScript(tTest);

  it('carries the data as vectors', () => {
    expect(script).toContain('f3 <- c(120.4, 118.9, 121.2)');
    expect(script).toContain('f5 <- c(142.1, 139.8, 144)');
  });

  it('runs the test the app ran, with the same assumption', () => {
    expect(script).toContain('t.test(f3, f5, var.equal = FALSE)');
  });

  it('pools when the app pooled', () => {
    expect(rScript({ ...tTest, settings: 'Pooled (Student)' })).toContain('var.equal = TRUE');
  });

  it('believes the explicit choice over the wording of the settings line', () => {
    // The test’s own name says “Welch” even when the app pooled, so the flag
    // has the last word.
    expect(rScript({ ...tTest, settings: "Two-sample t-test (Welch's)", options: { varEqual: true } })).toContain('var.equal = TRUE');
    expect(rScript({ ...tTest, settings: 'Pooled', options: { varEqual: false } })).toContain('var.equal = FALSE');
  });

  it('names the analysis in a comment so it can be found again', () => {
    expect(script.startsWith('# F3 vs F5 viscosity')).toBe(true);
    expect(script).toContain(KIND_WORDS['two-sample-t']);
  });

  it('builds a long data frame for several groups', () => {
    const anova: Analysis = {
      kind: 'one-way-anova',
      title: 'Three gellan levels',
      columns: [
        { id: 'g1', label: '0.3%', numbers: [1, 2] },
        { id: 'g2', label: '0.5%', numbers: [3, 4, 5] },
      ],
      quantities: [{ id: 'f', label: 'F', value: 9 }],
    };
    const s = rScript(anova);
    expect(s).toContain('value = c(g1, g2)');
    expect(s).toContain('times = c(2, 3)');
    expect(s).toContain('TukeyHSD(fit)');
  });

  it('writes the f2 formula out, since R has no command for it', () => {
    const sim: Analysis = {
      kind: 'similarity',
      title: 'F3 against the reference',
      columns: [
        { id: 'ref', label: 'Reference', numbers: [20, 40, 60] },
        { id: 'test', label: 'Test', numbers: [22, 43, 61] },
      ],
      quantities: [{ id: 'f2', label: 'f2', value: 60 }],
    };
    expect(rScript(sim)).toContain('f2 <- 50 * log10(100 / sqrt(1 + mean(d^2)))');
  });

  it('turns temperatures into 1/T for Arrhenius', () => {
    const arr: Analysis = {
      kind: 'arrhenius',
      title: 'Degradation',
      columns: [
        { id: 'temp', label: 'Temperature', numbers: [25, 40] },
        { id: 'k', label: 'k', numbers: [0.001, 0.004] },
      ],
      quantities: [{ id: 'ea', label: 'Ea', value: 80 }],
    };
    expect(rScript(arr)).toContain('invT <- 1 / (temp + 273.15)');
  });

  it('makes every vector name legal R', () => {
    const odd: Analysis = { ...tTest, columns: [{ id: '2 odd-name', label: 'Odd', numbers: [1] }] };
    expect(rScript(odd)).toContain('x_2_odd_name <- c(1)');
  });
});

describe('what gets pasted into Minitab', () => {
  it('lines the columns up with a heading row', () => {
    expect(columnsText(tTest)).toBe('F3\tF5\n120.4\t142.1\n118.9\t139.8\n121.2\t144\n');
  });

  it('leaves a blank cell when one column is shorter', () => {
    const a: Analysis = { ...tTest, columns: [{ id: 'a', label: 'A', numbers: [1, 2] }, { id: 'b', label: 'B', numbers: [3] }] };
    expect(columnsText(a)).toBe('A\tB\n1\t3\n2\t\n');
  });

  it('tells you which menu to use', () => {
    const text = exportText(tTest, 'Minitab');
    expect(text).toContain(MINITAB_STEPS['two-sample-t']);
    expect(text).toContain('120.4\t142.1');
    expect(text).not.toContain('t.test(');
  });

  it('has a menu path for every analysis it knows', () => {
    for (const kind of Object.keys(KIND_WORDS) as (keyof typeof KIND_WORDS)[]) {
      expect(MINITAB_STEPS[kind].length).toBeGreaterThan(20);
    }
  });

  it('names the file after the analysis', () => {
    expect(exportName(tTest, 'R')).toBe('f3-vs-f5-viscosity.R');
    expect(exportName(tTest, 'Minitab')).toBe('f3-vs-f5-viscosity.txt');
  });
});

describe('the list of cross-checks', () => {
  const agreeing = data({ outside: { t: '-12.3456', df: '3.87', p: '0.000412' }, checkedAt: T0 });
  const failing = data({ title: 'Release profiles', outside: { t: '-99', df: '3.87', p: '0.000412' }, checkedAt: T0 });
  const waiting = data({ title: 'Calibration' });

  it('counts how the checks stand', () => {
    const v = fakeVault([rec('a', agreeing), rec('b', failing), rec('c', waiting)]);
    const s = summary(v);
    expect(s).toEqual({ total: 3, agrees: 1, differs: 1, incomplete: 1 });
    expect(summaryText(s)).toBe('3 analyses cross-checked: 1 agree, 1 disagree, 1 still waiting.');
  });

  it('says so when there is nothing', () => {
    expect(summaryText(summary(fakeVault([])))).toMatch(/No analysis has been checked/);
  });

  it('builds the table for the report', () => {
    const rows = checkRows(fakeVault([rec('b', failing)]), (ms) => new Date(ms).toISOString().slice(0, 10));
    expect(rows).toHaveLength(3);
    expect(rows[0][0]).toBe('Release profiles');
    expect(rows[0][1]).toBe('R');
    expect(rows[0][4]).toBe('-99.0000');
    expect(rows[0][5]).toMatch(/off by 7/);
    expect(rows[0][6]).toBe('2026-06-01');
    // Only the first row of each analysis repeats the title.
    expect(rows[1][0]).toBe('');
    expect(rows[2][5]).toBe('agrees');
  });

  it('marks a flipped conclusion in the table, not just a percentage', () => {
    const flipped = data({ outside: { t: '-12.3456', df: '3.87', p: '0.2' }, checkedAt: T0 });
    const rows = checkRows(fakeVault([rec('f', flipped)]), () => '-');
    expect(rows[2][5]).toBe('DIFFERENT CONCLUSION');
  });

  it('says "not yet" for a quantity nobody has typed in', () => {
    const rows = checkRows(fakeVault([rec('c', waiting)]), () => '-');
    expect(rows[0][4]).toBe('not yet');
  });

  it('keeps the newest check first', () => {
    const older = data({ title: 'Older', at: T0 - 86400000 });
    const v = fakeVault([rec('old', older), rec('new', agreeing)]);
    expect(checkRows(v, () => '-')[0][0]).toBe('F3 vs F5 viscosity');
  });
});

describe('starting a cross-check from an analysis', () => {
  it('copies the data and the app\u2019s own numbers', () => {
    const d = newCheck(tTest, 'Minitab', T0);
    expect(d.kind).toBe('two-sample-t');
    expect(d.software).toBe('Minitab');
    expect(d.tolerance).toBe(DEFAULT_TOLERANCE);
    expect(d.app.map((q) => q.id)).toEqual(['t', 'df', 'p']);
    expect(d.columns[0].numbers).toEqual([120.4, 118.9, 121.2]);
    expect(d.outside).toEqual({});
  });

  it('carries the model formula and the explicit choices through to the saved check', () => {
    const d = newCheck({ ...tTest, formula: '.^2', options: { varEqual: true } }, 'R', T0);
    expect(d.formula).toBe('.^2');
    expect(d.options).toEqual({ varEqual: true });
  });

  it('takes its own copy of the numbers, so later edits cannot change it', () => {
    const d = newCheck(tTest, 'R', T0);
    d.columns[0].numbers.push(999);
    expect(tTest.columns[0].numbers).toEqual([120.4, 118.9, 121.2]);
  });
});
