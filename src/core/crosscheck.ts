// Checking this app's statistics against somebody else's statistics.
//
// Every number in a thesis that came out of a program should have been
// obtained twice, by two programs that share no code. This app works its
// tests out with its own arithmetic; R and Minitab work them out with theirs.
// If the two agree to the fourth figure, the number is almost certainly
// right. If they disagree, one of them is wrong and it matters which.
//
// So: each analysis can be exported as a block of code to paste into R, or as
// columns to paste into Minitab, and the numbers that come back are typed in
// beside the app's own. The app then says, quantity by quantity, whether they
// agree inside the tolerance — and shouts if the two programs reach opposite
// conclusions about significance, which no tolerance can excuse.
//
// Nothing here goes anywhere near the internet. The export is text on the
// clipboard or a file the student saves; the outside result is typed back in
// by hand.

import type { Rec } from './types';
import type { Vault } from './vault';

/** Cross-checks live in their own internal collection. */
export const COL_CHECK = '_crosscheck';

export type Software = 'R' | 'Minitab' | 'SPSS' | 'GraphPad Prism' | 'Excel' | 'JASP' | 'Other';

export const SOFTWARE: Software[] = ['R', 'Minitab', 'SPSS', 'GraphPad Prism', 'Excel', 'JASP', 'Other'];

export type AnalysisKind =
  | 'two-sample-t'
  | 'paired-t'
  | 'one-sample-t'
  | 'one-way-anova'
  | 'calibration'
  | 'correlation'
  | 'similarity'
  | 'shelf-life'
  | 'arrhenius'
  | 'kinetics'
  | 'doe-anova'
  | 'normality';

export const KIND_WORDS: Record<AnalysisKind, string> = {
  'two-sample-t': 'Two groups compared (t-test)',
  'paired-t': 'The same samples twice (paired t-test)',
  'one-sample-t': 'One group against a claimed value',
  'one-way-anova': 'Several groups compared (one-way ANOVA)',
  calibration: 'Calibration curve (straight-line fit)',
  correlation: 'Correlation between two measurements',
  similarity: 'Release profiles compared (f1 and f2)',
  'shelf-life': 'Shelf life from the stability data',
  arrhenius: 'Arrhenius fit of the rate constants',
  kinetics: 'Release kinetics model fit',
  'doe-anova': 'Design of experiments ANOVA',
  normality: 'Normality of a set of readings',
};

/** One named column of the data the analysis was run on. */
export interface Column {
  id: string;
  label: string;
  numbers: number[];
}

/** One number the analysis produced, to be checked against the other program. */
export interface Quantity {
  id: string;
  label: string;
  value: number;
  /**
   * p-values are compared a little differently: they sit between 0 and 1, the
   * programs round them harder, and crossing 0.05 changes the conclusion.
   */
  kind?: 'p' | 'plain';
  /** How many decimals to show. */
  decimals?: number;
}

/** Everything needed to hand one analysis to another program and back. */
export interface Analysis {
  kind: AnalysisKind;
  /** What was analysed, in the student's words: "F3 vs F5 viscosity". */
  title: string;
  columns: Column[];
  quantities: Quantity[];
  /** Anything the other program needs to be told (e.g. "Welch, not pooled"). */
  settings?: string;
  /**
   * For a model fit: the right-hand side of the formula, so the other program
   * fits the same model and not one of its own choosing.
   */
  formula?: string;
  /**
   * Choices the other program must be given outright rather than guessed at
   * from the wording of `settings`.
   */
  options?: { varEqual?: boolean };
}

/** A saved cross-check, as it is stored in the vault. */
export interface CheckData {
  kind: AnalysisKind;
  title: string;
  /** When the app's own result was taken. */
  at: number;
  columns: Column[];
  app: Quantity[];
  settings?: string;
  formula?: string;
  options?: { varEqual?: boolean };
  software: Software;
  /** Which version of it, if the student noted one. */
  version?: string;
  /** What the other program said, keyed by quantity id, as typed. */
  outside: Record<string, string>;
  /** Allowed difference, as a percentage of the app's own value. */
  tolerance: number;
  /** When the outside numbers were typed in. */
  checkedAt?: number;
  note?: string;
}

export const DEFAULT_TOLERANCE = 1;

// ---------------------------------------------------------------- comparing

export type Agreement = 'agrees' | 'differs' | 'blank';

export interface Line {
  id: string;
  label: string;
  app: number;
  outside: number | null;
  agreement: Agreement;
  /** The plain difference, outside minus app. */
  diff: number | null;
  /** The difference as a percentage of the app's value, where that means anything. */
  relative: number | null;
  /** True when the two programs land on opposite sides of p = 0.05. */
  flip: boolean;
}

export type CheckState = 'agrees' | 'differs' | 'incomplete';

export interface Comparison {
  lines: Line[];
  state: CheckState;
  /** How many of the quantities were typed in. */
  filled: number;
  total: number;
  /** Lines that disagree, worst first. */
  problems: Line[];
  /** True when a significance verdict flipped. */
  conclusionDiffers: boolean;
}

/** Read a number the way a student would type it, tolerating 1,23 and 1e-3 and "< 0.001". */
export function readNumber(text: string | undefined): number | null {
  if (text == null) return null;
  let s = String(text).trim();
  if (!s) return null;
  // "p < 0.001" is what R prints; take it at its word, as 0.001.
  s = s.replace(/^[<>]\s*/, '').replace(/^p\s*[=<>]\s*/i, '');
  // A comma used as a decimal point, but not as a thousands separator.
  if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  s = s.replace(/\s/g, '').replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** How far apart two numbers may be before it is a real disagreement. */
export function allowed(q: Quantity, tolerance: number): number {
  const rel = (Math.abs(tolerance) / 100) * Math.abs(q.value);
  // p-values are printed to three or four decimals, so a flat floor is kinder
  // than a relative one; everything else gets a floor only to forgive zero.
  const floor = q.kind === 'p' ? 0.0005 : 1e-12;
  return Math.max(rel, floor);
}

export function compareLine(q: Quantity, typed: string | undefined, tolerance: number): Line {
  const outside = readNumber(typed);
  if (outside === null) {
    return { id: q.id, label: q.label, app: q.value, outside: null, agreement: 'blank', diff: null, relative: null, flip: false };
  }
  const diff = outside - q.value;
  const ok = Math.abs(diff) <= allowed(q, tolerance);
  const relative = q.value === 0 ? null : (diff / Math.abs(q.value)) * 100;
  const flip = q.kind === 'p' && q.value < 0.05 !== outside < 0.05;
  return { id: q.id, label: q.label, app: q.value, outside, agreement: ok && !flip ? 'agrees' : 'differs', diff, relative, flip };
}

export function compare(d: CheckData): Comparison {
  const lines = d.app.map((q) => compareLine(q, d.outside[q.id], d.tolerance));
  const filled = lines.filter((l) => l.agreement !== 'blank').length;
  const problems = lines
    .filter((l) => l.agreement === 'differs')
    .sort((a, b) => (b.flip ? 1 : 0) - (a.flip ? 1 : 0) || Math.abs(b.relative ?? 0) - Math.abs(a.relative ?? 0));
  const conclusionDiffers = problems.some((l) => l.flip);
  const state: CheckState = problems.length ? 'differs' : filled === lines.length && lines.length > 0 ? 'agrees' : 'incomplete';
  return { lines, state, filled, total: lines.length, problems, conclusionDiffers };
}

export const STATE_WORDS: Record<CheckState, string> = {
  agrees: 'Agrees with the other program',
  differs: 'Does NOT agree — look into it',
  incomplete: 'Waiting for the other program',
};

export const STATE_MARK: Record<CheckState, string> = { agrees: '✓', differs: '⚠', incomplete: '○' };

export function comparisonText(d: CheckData, c: Comparison): string {
  if (c.state === 'incomplete') {
    return c.filled === 0
      ? `Nothing typed in from ${d.software} yet: ${c.total} number${c.total === 1 ? '' : 's'} to check.`
      : `${c.filled} of ${c.total} numbers typed in from ${d.software}.`;
  }
  if (c.state === 'agrees') {
    return `All ${c.total} number${c.total === 1 ? '' : 's'} agree with ${d.software} inside ${d.tolerance}%.`;
  }
  const n = c.problems.length;
  return (
    `${n} of ${c.total} numbers ${n === 1 ? 'does' : 'do'} not agree with ${d.software} inside ${d.tolerance}%` +
    (c.conclusionDiffers ? ' — and the two programs disagree about whether the result is significant.' : '.')
  );
}

/** A sentence for the thesis, which is the point of doing this at all. */
export function methodsSentence(d: CheckData, c: Comparison): string {
  const when = d.checkedAt ? new Date(d.checkedAt).toISOString().slice(0, 10) : new Date(d.at).toISOString().slice(0, 10);
  const soft = d.software + (d.version ? ` (${d.version})` : '');
  const what = `${d.title} (${KIND_WORDS[d.kind].toLowerCase()})`;
  if (c.state === 'agrees') {
    return (
      `${what} was calculated in this notebook and repeated independently in ${soft} on ${when}; ` +
      `all ${c.total} reported quantities agreed to within ${d.tolerance}%.`
    );
  }
  if (c.state === 'differs') {
    return (
      `${what} was calculated in this notebook and repeated independently in ${soft} on ${when}; ` +
      `${c.problems.length} of ${c.total} quantities differed by more than ${d.tolerance}% and ${c.problems.length === 1 ? 'was' : 'were'} ` +
      'reconciled before reporting.'
    );
  }
  return `${what} has not yet been repeated in ${soft}.`;
}

// ------------------------------------------------------------ paste-ready R

const rVector = (c: Column) => `${rName(c.id)} <- c(${c.numbers.map((n) => fmtNum(n)).join(', ')})`;

function rName(id: string): string {
  const s = id.replace(/[^A-Za-z0-9_]/g, '_');
  return /^[A-Za-z]/.test(s) ? s : 'x_' + s;
}

/**
 * Whether the app pooled the variances. “Welch” and “not pooled” both mean
 * it did not — and “not pooled” contains the word “pooled”, so the negative
 * has to be looked for first.
 */
function pooled(settings: string | undefined): boolean {
  if (!settings) return false;
  if (/welch|not pooled|unequal/i.test(settings)) return false;
  return /pooled|student|equal/i.test(settings);
}

function fmtNum(n: number): string {
  return String(Number(n.toPrecision(12)));
}

const header = (a: Analysis) =>
  [
    `# ${a.title}`,
    `# ${KIND_WORDS[a.kind]}${a.settings ? ` — ${a.settings}` : ''}`,
    '# Pasted from the thesis notebook. Run it, then type the numbers back in.',
    '',
  ].join('\n');

/** The R code for one analysis, ready to paste into the console. */
export function rScript(a: Analysis): string {
  const n = (i: number) => rName(a.columns[i]?.id ?? `x${i}`);
  const data = a.columns.map(rVector).join('\n');
  const body = ((): string[] => {
    switch (a.kind) {
      case 'two-sample-t':
        return [
          `t.test(${n(0)}, ${n(1)}, var.equal = ${(a.options?.varEqual ?? pooled(a.settings)) ? 'TRUE' : 'FALSE'})`,
          `var.test(${n(0)}, ${n(1)})   # the spread comparison`,
        ];
      case 'paired-t':
        return [`t.test(${n(0)}, ${n(1)}, paired = TRUE)`];
      case 'one-sample-t':
        return [`t.test(${n(0)}, mu = ${fmtNum(a.quantities.find((q) => q.id === 'claimed')?.value ?? 0)})`];
      case 'one-way-anova':
        return [
          `groups <- data.frame(`,
          `  value = c(${a.columns.map((col) => rName(col.id)).join(', ')}),`,
          `  group = factor(rep(c(${a.columns.map((col) => JSON.stringify(col.label)).join(', ')}),`,
          `                     times = c(${a.columns.map((col) => col.numbers.length).join(', ')})))`,
          `)`,
          `fit <- aov(value ~ group, data = groups)`,
          `summary(fit)`,
          `TukeyHSD(fit)   # which pairs differ`,
        ];
      case 'calibration':
      case 'shelf-life':
        return [
          `fit <- lm(${n(1)} ~ ${n(0)})`,
          `summary(fit)`,
          a.kind === 'shelf-life' ? `confint(fit)   # and the one-sided 95% band for the shelf life` : `# slope, intercept, R-squared and the residual SD are all in the summary`,
        ];
      case 'arrhenius':
        return [
          `invT <- 1 / (${n(0)} + 273.15)`,
          `fit <- lm(log(${n(1)}) ~ invT)`,
          `summary(fit)`,
          `Ea <- -coef(fit)[2] * 8.314462618 / 1000   # kJ per mol`,
          `Ea`,
        ];
      case 'correlation':
        return [`cor.test(${n(0)}, ${n(1)}, method = "pearson")`, `cor.test(${n(0)}, ${n(1)}, method = "spearman")`];
      case 'similarity':
        return [
          `# f1 and f2 are not built in; this is the formula as the FDA writes it.`,
          `d <- ${n(1)} - ${n(0)}`,
          `f1 <- 100 * sum(abs(d)) / sum(${n(0)})`,
          `f2 <- 50 * log10(100 / sqrt(1 + mean(d^2)))`,
          `c(f1 = f1, f2 = f2)`,
        ];
      case 'kinetics':
        return [
          `# The same linearised fit the notebook uses.`,
          `fit <- lm(${n(1)} ~ ${n(0)})`,
          `summary(fit)`,
          `# R-squared, slope and intercept are in the summary; AIC(fit) for the model comparison.`,
          `AIC(fit)`,
        ];
      case 'doe-anova':
        return [
          `# One column per factor, in coded units, then the response.`,
          `design <- data.frame(${a.columns.map((col) => `${rName(col.id)} = ${rName(col.id)}`).join(', ')})`,
          `fit <- lm(${n(a.columns.length - 1)} ~ ${a.formula ?? '.^2'}, data = design)`,
          `anova(fit)`,
          `summary(fit)`,
        ];
      case 'normality':
        return [`shapiro.test(${n(0)})`, `# install.packages("nortest"); nortest::ad.test(${n(0)})   # Anderson-Darling`];
      default:
        return [`summary(${n(0)})`];
    }
  })();
  return `${header(a)}${data}\n\n${body.join('\n')}\n`;
}

/** The same data as columns to paste into Minitab, Excel or anything else. */
export function columnsText(a: Analysis, sep = '\t'): string {
  const height = Math.max(0, ...a.columns.map((c) => c.numbers.length));
  const rows = [a.columns.map((c) => c.label).join(sep)];
  for (let i = 0; i < height; i++) {
    rows.push(a.columns.map((c) => (i < c.numbers.length ? fmtNum(c.numbers[i]) : '')).join(sep));
  }
  return rows.join('\n') + '\n';
}

/** Where to click in Minitab, since its menus are not obvious. */
export const MINITAB_STEPS: Record<AnalysisKind, string> = {
  'two-sample-t': 'Stat → Basic Statistics → 2-Sample t → Each sample is in its own column. Tick "Assume equal variances" only if the notebook did.',
  'paired-t': 'Stat → Basic Statistics → Paired t → Each sample is in its own column.',
  'one-sample-t': 'Stat → Basic Statistics → 1-Sample t → One or more samples, each in a column. Tick "Perform hypothesis test" and type the claimed value.',
  'one-way-anova': 'Stat → ANOVA → One-Way → Response data are in a separate column for each factor level. Comparisons → Tukey.',
  calibration: 'Stat → Regression → Regression → Fit Regression Model, with the signal as the response and the concentration as the predictor.',
  correlation: 'Stat → Basic Statistics → Correlation, then tick both Pearson and Spearman.',
  similarity: 'Minitab has no f1/f2 command. Use Calc → Calculator with the formulae, or run the R block instead.',
  'shelf-life': 'Stat → Regression → Fitted Line Plot, then Options → Display confidence interval, one-sided, 95%.',
  arrhenius: 'Calc → Calculator to make 1/T in kelvin and ln(k), then Stat → Regression → Regression on those two columns.',
  kinetics: 'Stat → Regression → Fitted Line Plot on the two columns, which are already linearised for the model.',
  'doe-anova': 'Stat → DOE → Factorial (or Response Surface) → Analyze Design, with the same terms the notebook used.',
  normality: 'Stat → Basic Statistics → Normality Test, and choose Anderson-Darling.',
};

export function exportText(a: Analysis, software: Software): string {
  if (software === 'R') return rScript(a);
  return `${a.title}\n${KIND_WORDS[a.kind]}${a.settings ? ` — ${a.settings}` : ''}\n\n${MINITAB_STEPS[a.kind]}\n\n${columnsText(a)}`;
}

/** A suggested file name for the export. */
export function exportName(a: Analysis, software: Software): string {
  const slug = a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || a.kind;
  return software === 'R' ? `${slug}.R` : `${slug}.txt`;
}

// ------------------------------------------------------------------- vault

export function checkFromRec(rec: Rec): CheckData {
  return rec.data as unknown as CheckData;
}

export function newCheck(a: Analysis, software: Software = 'R', now = Date.now()): CheckData {
  return {
    kind: a.kind,
    title: a.title,
    at: now,
    columns: a.columns.map((c) => ({ ...c, numbers: [...c.numbers] })),
    app: a.quantities.map((q) => ({ ...q })),
    settings: a.settings,
    formula: a.formula,
    options: a.options,
    software,
    outside: {},
    tolerance: DEFAULT_TOLERANCE,
  };
}

export function allChecks(v: Vault): Rec[] {
  return [...v.list(COL_CHECK)].sort((a, b) => (checkFromRec(b).at ?? 0) - (checkFromRec(a).at ?? 0));
}

export interface CheckSummary {
  total: number;
  agrees: number;
  differs: number;
  incomplete: number;
}

export function summary(v: Vault): CheckSummary {
  const out: CheckSummary = { total: 0, agrees: 0, differs: 0, incomplete: 0 };
  for (const rec of allChecks(v)) {
    const d = checkFromRec(rec);
    out.total++;
    out[compare(d).state]++;
  }
  return out;
}

export function summaryText(s: CheckSummary): string {
  if (!s.total) return 'No analysis has been checked against another program yet.';
  const parts: string[] = [];
  if (s.agrees) parts.push(`${s.agrees} agree`);
  if (s.differs) parts.push(`${s.differs} disagree`);
  if (s.incomplete) parts.push(`${s.incomplete} still waiting`);
  return `${s.total} analys${s.total === 1 ? 'is' : 'es'} cross-checked: ${parts.join(', ')}.`;
}

/** The comparison table as it goes into the thesis report. */
export function checkRows(v: Vault, dateOf: (ms: number) => string): string[][] {
  const rows: string[][] = [];
  for (const rec of allChecks(v)) {
    const d = checkFromRec(rec);
    const c = compare(d);
    for (const [i, line] of c.lines.entries()) {
      rows.push([
        i === 0 ? d.title : '',
        i === 0 ? d.software + (d.version ? ` ${d.version}` : '') : '',
        line.label,
        numberText(line.app, d.app[i]),
        line.outside === null ? 'not yet' : numberText(line.outside, d.app[i]),
        line.agreement === 'blank'
          ? '-'
          : line.agreement === 'agrees'
            ? 'agrees'
            : line.flip
              ? 'DIFFERENT CONCLUSION'
              : `off by ${line.relative === null ? fmtNum(line.diff ?? 0) : `${Math.abs(line.relative).toFixed(1)}%`}`,
        i === 0 ? (d.checkedAt ? dateOf(d.checkedAt) : '-') : '',
      ]);
    }
  }
  return rows;
}

function numberText(n: number, q: Quantity | undefined): string {
  if (q?.kind === 'p') return n < 0.0001 ? '<0.0001' : n.toPrecision(3);
  const dp = q?.decimals;
  return dp === undefined ? String(Number(n.toPrecision(6))) : n.toFixed(dp);
}

export { fmtNum, numberText, rName };
