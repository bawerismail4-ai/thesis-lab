import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { summarize, fmt } from '../calc/stats';
import { calibrationReport, type CalibrationValue } from '../calc/calibration';
import { seriesStats, maxReplicates, type SeriesValue } from '../calc/series';
import { percentOf, remainder, sumAmounts, usedRows, type CompositionValue } from '../calc/composition';
import { actualValue, designSummary, isMixtureDesign, mixtureRow, mixtureTotal, optionsOf, orderedRuns, type DesignValue } from '../calc/doe';
import { aliasStructure, generatorsFor, LETTERS, pbNote, pbSizeFor, resolutionMeaning, resolutionOf, ROMAN, word } from '../calc/screening';
import { ternaryBest, ternaryContours, ternaryGrid, ternaryXY } from '../calc/ternary';
import { fitKinetics, profileToPoints } from '../calc/kinetics';
import { fitResponse, MODEL_NAMES, type ModelType, type ResponseFit } from '../calc/rsm';
import { contourLevels, contourSegments, heatRgb, surfaceGrid } from '../calc/surface';
import { pText, significance } from '../calc/distributions';
import { isEmpty, numericValue, recordTitle, sortRecords, valueText } from '../core/records';
import {
  gapRows,
  objectiveRows,
  questions as gapQuestions,
  summary as gapSummary,
  wallRows,
} from '../core/gaps';
import { spineStanding, spineSummary } from '../core/spine';
import {
  formatStanding,
  prelimStanding,
  submissionRecord,
  submissionSummary,
} from '../core/submission';
import { SOURCE_KEY } from '../core/importing';
import type { FieldDef, FileRef, Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';

export type PdfScope = { kind: 'all' } | { kind: 'section'; id: string } | { kind: 'record'; id: string };

import { buildReferenceList, type CitationStyle } from '../calc/citations';
import { listItems, type ChapterLines } from '../calc/lists';
import { referenceSections, writingSections } from '../core/detect';
import { stepsProgress, stepsRows, type StepsValue } from '../calc/steps';
import { reviewStanding } from '../core/reviewed';
import { softwareNote, statReport, verdictWord } from '../calc/reporting';
import { IMPACT_WORDS, allDeviations, deviationText, deviationsOf } from '../core/deviations';
import { scheduleProgress, scheduleRows, type ScheduleValue } from '../calc/schedule';
import { checkRows, summary as checkSummary, summaryText as checkSummaryText } from '../core/crosscheck';
import { ledgerRows, problemText, verifyChain } from '../core/ledger';
import { approvalRows, approvalSummary } from '../core/signoff';
import { outstandingRows, standing, standingText, totals, verifiedRows } from '../core/verify';
import { readingRows } from '../core/capture';
import { checkCriterion, ruleText, usedCriteria, type CriteriaValue } from '../calc/qbd';
import { DECISION_LABEL, gateOutcome, type GateValue } from '../calc/gate';
import { SCALE_MAX, bandLabel, rankRisks, riskWarnings, summariseRisk, type RiskValue } from '../calc/risk';
import { findings, judgeAll, scaleById, type ScreeningValue } from '../calc/preform';
import { designSpace } from '../core/designSpace';
import { confirmBatch } from '../calc/confirm';
import { reportFor, type ValidationValue } from '../calc/validation';
import { microReport, type MicroValue } from '../calc/micro';
import { DECISION_LABEL as SCU_LABEL, judgeScu, readings, type ScuValue } from '../calc/scu';
import { TECHNIQUES, characterisationReport, type CharacterisationValue } from '../calc/characterisation';
import { calibration } from '../calc/tests';
import { screensIn } from '../core/observers';

export interface PdfOptions {
  photos: boolean;
  charts: boolean;
  kinetics?: boolean;
  /** Numbered lists of figures and tables, from the thesis chapters. */
  lists?: boolean;
  /** Reference list style, or 'none' to leave it out. */
  references?: CitationStyle | 'none';
  /** The list of everything that was done differently (whole-thesis report). */
  deviations?: boolean;
  /** The tamper-evident record of changes (whole-thesis report). */
  changeRecord?: boolean;
  /** The list of procedures and references still to be checked against their source. */
  verification?: boolean;
  /** The comparison of this app’s statistics against R, Minitab or the like. */
  crossCheck?: boolean;
  /** The supervisor’s signatures. */
  signOff?: boolean;
  /**
   * Chapter One's argument, the thesis spine and the submission checklist.
   *
   * Grouped under one switch because they are one thing: the account of why
   * this work was done, what shape it takes, and what is left before it can
   * be handed in.
   */
  argument?: boolean;
  thesisTitle?: string;
  author?: string;
}

const BLUE: [number, number, number] = [61, 123, 217];
const SOFT: [number, number, number] = [227, 238, 252];
const TEXT: [number, number, number] = [27, 42, 61];
const MUTED: [number, number, number] = [93, 111, 134];
const RED: [number, number, number] = [182, 44, 44];
const GREEN: [number, number, number] = [20, 110, 76];
const M = 16; // page margin, mm

/** The built-in PDF fonts only know Western characters; translate the rest. */
export function pdfText(s: string): string {
  const map: Record<string, string> = {
    'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'Δ': 'Delta', 'λ': 'lambda', 'μ': 'µ', 'σ': 'sigma',
    'π': 'pi', 'θ': 'theta', 'η': 'eta', 'κ': 'kappa', 'τ': 'tau', 'ω': 'omega', 'Ω': 'Ohm', 'χ': 'chi', 'ρ': 'rho',
    '≤': '<=', '≥': '>=', '≈': '~', '≠': '!=', '→': '->', '←': '<-', '×': 'x', '−': '-', '∙': '·', '√': 'sqrt',
    '²': '²', '³': '³', '₁': '1', '₂': '2', '₃': '3', '⁰': '0', '₀': '0', '½': '½', '℃': '°C', '✓': 'v', '✔': 'v',
  };
  let out = '';
  for (const ch of s.normalize('NFC')) {
    if (map[ch] !== undefined) out += map[ch];
    else if (ch.codePointAt(0)! <= 0xff || '–—‘’“”•…€™‰'.includes(ch)) out += ch;
    else if (/\p{Extended_Pictographic}|\uFE0F|\u200D/u.test(ch)) continue;
    else out += '?';
  }
  return out;
}

class Report {
  doc = new jsPDF({ unit: 'mm', format: 'a4' });
  y = M;
  readonly W = this.doc.internal.pageSize.getWidth();
  readonly H = this.doc.internal.pageSize.getHeight();
  constructor(
    private vault: Vault,
    private opts: PdfOptions,
  ) {
    this.doc.setFont('times', 'normal');
    this.doc.setTextColor(...TEXT);
  }

  ensure(h: number) {
    if (this.y + h > this.H - M - 6) this.newPage();
  }
  newPage() {
    this.doc.addPage();
    this.y = M;
  }

  text(s: string, size = 10, opts: { bold?: boolean; color?: [number, number, number]; gap?: number } = {}) {
    const d = this.doc;
    d.setFont('times', opts.bold ? 'bold' : 'normal');
    d.setFontSize(size);
    d.setTextColor(...(opts.color ?? TEXT));
    const lines = d.splitTextToSize(pdfText(s), this.W - 2 * M) as string[];
    const lh = size * 0.42;
    for (const line of lines) {
      this.ensure(lh);
      d.text(line, M, this.y + lh * 0.8);
      this.y += lh;
    }
    this.y += opts.gap ?? 2;
  }

  /**
   * What any statistical answer needs beside it before it can be quoted: the
   * test, the number of readings, the assumptions that were checked and what
   * the check found, and the version of the app that did the arithmetic.
   */
  provenance(report: ReturnType<typeof statReport>) {
    this.ensure(12);
    this.text(`Test: ${report.test}`, 8.5, { color: MUTED, gap: 0 });
    this.text(`Readings: ${report.n}`, 8.5, { color: MUTED, gap: 0 });
    this.text('Assumptions checked:', 8.5, { color: MUTED, gap: 0 });
    for (const a of report.assumptions) {
      this.text(`- ${a.name}: ${verdictWord(a.verdict)}. ${a.detail}`, 8, { color: MUTED, gap: 0 });
    }
    this.text(`Worked out by: ${report.software}`, 8.5, { color: MUTED, gap: 2 });
  }

  heading(s: string, level: 1 | 2 | 3) {
    const size = level === 1 ? 17 : level === 2 ? 13 : 11.5;
    this.ensure(size * 1.4);
    if (level === 1) {
      this.y += 2;
      this.text(s, size, { bold: true, color: BLUE, gap: 1 });
      this.doc.setDrawColor(...BLUE);
      this.doc.setLineWidth(0.5);
      this.doc.line(M, this.y, this.W - M, this.y);
      this.y += 4;
    } else {
      this.y += level === 2 ? 3 : 1;
      this.text(s, size, { bold: true, gap: 2 });
    }
  }

  table(head: string[], body: string[][], opts: { kv?: boolean; widths?: Record<number, number> } = {}) {
    const columnStyles: Record<number, { cellWidth?: number; fontStyle?: 'bold'; fillColor?: typeof SOFT }> = {};
    if (opts.kv) columnStyles[0] = { cellWidth: 48, fontStyle: 'bold', fillColor: SOFT };
    for (const [i, w] of Object.entries(opts.widths ?? {})) columnStyles[Number(i)] = { cellWidth: w };
    autoTable(this.doc, {
      startY: this.y,
      head: head.length ? [head.map(pdfText)] : undefined,
      body: body.map((r) => r.map(pdfText)),
      margin: { left: M, right: M, bottom: M + 6 },
      styles: { font: 'times', fontSize: 9, cellPadding: 1.8, textColor: TEXT, lineColor: [219, 229, 242], lineWidth: 0.2, overflow: 'linebreak' },
      headStyles: { fillColor: BLUE, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: opts.kv ? undefined : { fillColor: [246, 249, 253] },
      columnStyles: Object.keys(columnStyles).length ? columnStyles : undefined,
      theme: 'grid',
    });
    this.y = ((this.doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? this.y) + 5;
  }

  async photos(refs: FileRef[]) {
    const imgs = refs.filter((r) => /^image\/(jpeg|png)/.test(r.mime));
    if (!imgs.length) return;
    const colW = (this.W - 2 * M - 6) / 2;
    let col = 0;
    let rowH = 0;
    for (const ref of imgs) {
      const bytes = await this.vault.getFileBytes(ref.fileId);
      if (!bytes) continue;
      let w = colW;
      let h = colW * 0.75;
      try {
        const bmp = await createImageBitmap(new Blob([bytes], { type: ref.mime }));
        h = Math.min(colW * (bmp.height / bmp.width), 110);
        w = h * (bmp.width / bmp.height);
        bmp.close();
      } catch {
        /* keep default size */
      }
      if (col === 0) this.ensure(h + 8);
      const x = M + col * (colW + 6);
      try {
        this.doc.addImage(new Uint8Array(bytes), ref.mime.includes('png') ? 'PNG' : 'JPEG', x, this.y, w, h);
      } catch {
        // A picture the PDF format cannot take: say so instead of losing the report.
        this.doc.setFontSize(8);
        this.doc.setTextColor(...MUTED);
        this.doc.text(pdfText(`[picture “${ref.name}” could not be put in the PDF]`), x, this.y + 6);
      }
      this.doc.setFontSize(7.5);
      this.doc.setTextColor(...MUTED);
      this.doc.text(pdfText(ref.name).slice(0, 60), x, this.y + h + 3.5);
      rowH = Math.max(rowH, h + 6);
      col++;
      if (col === 2) {
        col = 0;
        this.y += rowH;
        rowH = 0;
      }
    }
    if (col) this.y += rowH;
    this.y += 2;
  }

  /** Line chart of a profile (e.g. % released against time), with SD bars. */
  lineChart(title: string, field: FieldDef, stats: ReturnType<typeof seriesStats>) {
    if (stats.length < 2) return;
    const d = this.doc;
    const h = 70;
    this.ensure(h + 14);
    this.text(title, 10, { bold: true, gap: 1 });
    const x0 = M + 16;
    const y0 = this.y + 2;
    const w = this.W - 2 * M - 18;
    const ph = h - 16;
    const xs = stats.map((p) => p.t);
    const highs = stats.map((p) => p.mean + (Number.isFinite(p.sd) ? p.sd : 0));
    const lows = stats.map((p) => p.mean - (Number.isFinite(p.sd) ? p.sd : 0));
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(0, ...lows);
    const yMax = Math.max(...highs) || 1;
    const sx = (x: number) => x0 + ((x - xMin) / (xMax - xMin || 1)) * w;
    const sy = (y: number) => y0 + ph - ((y - yMin) / (yMax - yMin || 1)) * ph;
    d.setDrawColor(200, 210, 225);
    d.setLineWidth(0.2);
    d.setFontSize(7);
    d.setTextColor(...MUTED);
    for (let i = 0; i <= 4; i++) {
      const val = yMin + ((yMax - yMin) * i) / 4;
      d.line(x0, sy(val), x0 + w, sy(val));
      d.text(fmt(val, 3), x0 - 1.5, sy(val) + 1, { align: 'right' });
    }
    for (const p of stats) d.text(fmt(p.t, 3), sx(p.t), y0 + ph + 4, { align: 'center' });
    d.setDrawColor(...BLUE);
    d.setLineWidth(0.6);
    for (let i = 1; i < stats.length; i++) {
      d.line(sx(stats[i - 1].t), sy(stats[i - 1].mean), sx(stats[i].t), sy(stats[i].mean));
    }
    d.setFillColor(...BLUE);
    for (const p of stats) {
      d.circle(sx(p.t), sy(p.mean), 0.8, 'F');
      if (Number.isFinite(p.sd) && p.sd > 0) {
        d.setDrawColor(...TEXT);
        d.setLineWidth(0.25);
        d.line(sx(p.t), sy(p.mean - p.sd), sx(p.t), sy(p.mean + p.sd));
        d.line(sx(p.t) - 1.2, sy(p.mean + p.sd), sx(p.t) + 1.2, sy(p.mean + p.sd));
        d.line(sx(p.t) - 1.2, sy(p.mean - p.sd), sx(p.t) + 1.2, sy(p.mean - p.sd));
        d.setDrawColor(...BLUE);
      }
    }
    d.setFontSize(7.5);
    d.setTextColor(...MUTED);
    d.text(pdfText(`${field.xLabel ?? 'Time'}${field.xUnit ? ` (${field.xUnit})` : ''}`), x0 + w / 2, y0 + ph + 8, { align: 'center' });
    this.y = y0 + h;
  }

  /** Ingredients with amounts and % of the batch. */
  compositionTable(field: FieldDef, c: CompositionValue) {
    const rows = usedRows(c);
    if (!rows.length) return;
    this.text(`${field.label} (batch ${fmt(c.total ?? sumAmounts(c))} ${c.unit})`, 10, { bold: true, gap: 1 });
    const body = rows.map((r) => {
      const p = percentOf(r, c);
      return [r.name || '–', r.role ?? '', r.amount == null ? '' : fmt(r.amount), p === null ? '' : `${fmt(p, 4)} %`];
    });
    body.push(['Total of ingredients', '', fmt(sumAmounts(c)), '']);
    const left = remainder(c);
    if (left !== null) body.push([left >= 0 ? 'Vehicle to make up' : 'Over batch size by', '', fmt(Math.abs(left)), '']);
    this.table(['Ingredient', 'Function', `Amount (${c.unit})`, '%'], body);
  }

  /** Factors, levels and the run table of an experimental design. */
  designTables(field: FieldDef, d: DesignValue) {
    if (!d.factors.length && !d.runs.length) return;
    const mix = isMixtureDesign(d.type);
    const total = mixtureTotal(d);
    const unit = d.totalUnit?.trim() || (total === 100 ? '%' : '');
    this.text(field.label, 10, { bold: true, gap: 1 });
    if (d.factors.length) {
      this.text(designSummary(d.type, d.factors.length, d.runs, optionsOf(d)), 9, { color: MUTED });
      this.table(
        mix ? ['Component', `Least (${unit || 'of batch'})`, 'Most'] : ['Factor', 'Low (-1)', 'Centre (0)', 'High (+1)'],
        d.factors.map((f) =>
          mix
            ? [f.name, f.low == null ? '0' : fmt(f.low), f.high == null ? '-' : fmt(f.high)]
            : [
                `${f.name}${f.unit ? ` (${f.unit})` : ''}`,
                f.low == null ? '-' : fmt(f.low),
                actualValue(f, 0) == null ? '-' : fmt(actualValue(f, 0) as number),
                f.high == null ? '-' : fmt(f.high),
              ],
        ),
      );
      // Where each range came from. A design space taken from a published
      // paper can never carry this line, which is exactly why it is worth
      // printing: it is the answer to "why these limits?".
      const space = designSpace(screensIn(this.vault));
      const cited: string[] = [];
      for (const f of d.factors) {
        const match = space.find(
          (x) => x.name.trim().toLowerCase() === f.name.trim().toLowerCase() && !x.impossible,
        );
        if (!match) continue;
        if (f.low !== match.low || f.high !== match.high) continue;
        const ends = new Set(
          [match.floorFrom, match.ceilingFrom].filter(Boolean).map((r) => `"${r!.fieldLabel}" in ${r!.title}`),
        );
        const when = match.floorFrom?.ruleSetAt ?? match.ceilingFrom?.ruleSetAt;
        cited.push(
          `${f.name}: from ${[...ends].join(' and ')}` +
            `${when ? `, against a rule fixed on ${new Date(when).toISOString().slice(0, 10)}` : ''}.`,
        );
      }
      if (cited.length) {
        this.text(
          `These limits were fixed by the screening, not taken from the literature. ${cited.join(' ')}`,
          8,
          { color: MUTED },
        );
      }
    }
    // The confirmation batch, if one was recorded: what the model promised,
    // what the batch measured, and whether the difference is inside what the
    // model itself said its uncertainty was. A design chapter without this is
    // a chapter of predictions.
    if (d.confirm && Object.keys(d.confirm.measured ?? {}).length) {
      // The same model the student was looking at when they recorded it, so
      // the report cannot quietly judge against a different surface.
      const used = (d.confirm.model ?? 'quadratic') as ModelType;
      const fits = d.responses
        .map((_, i) => fitResponse(d, i, used))
        .filter((f): f is NonNullable<typeof f> => !!f);
      if (fits.length) {
        const units: Record<number, string | undefined> = {};
        d.responses.forEach((r, i) => (units[i] = r.unit));
        const result = confirmBatch(fits, d.confirm.coded, d.confirm.measured, units);
        this.text('Confirmation of the optimised formulation', 10, { bold: true, gap: 1 });
        this.text(
          `Judged against the ${MODEL_NAMES[used] ?? used} model${d.confirm.reduced ? ', with terms dropped' : ''}.`,
          8,
          { color: MUTED },
        );
        if (d.confirm.settings) this.text(`Made at: ${d.confirm.settings}`, 8.5, { color: MUTED });
        this.text(result.summary, 9, { bold: !result.held, color: result.held ? GREEN : RED });
        this.table(
          ['Response', 'Predicted', 'Measured (mean)', 'n', '95 % prediction interval', 'Verdict'],
          result.checks
            .filter((c) => c.verdict !== 'nodata')
            .map((c) => [
              `${c.name}${c.unit ? ` (${c.unit})` : ''}`,
              fmt(c.predicted, 4),
              c.mean == null ? '-' : `${fmt(c.mean, 4)}${c.sd == null ? '' : ` ± ${fmt(c.sd, 3)}`}`,
              String(c.measured.length),
              c.prediction ? `${fmt(c.prediction.low, 4)} to ${fmt(c.prediction.high, 4)}` : 'none',
              c.verdict === 'inside' ? 'inside' : c.verdict === 'outside' ? 'OUTSIDE' : 'cannot judge',
            ]),
        );
        for (const n of result.notes) this.text(n, 8, { color: MUTED });
      }
    }
    if (!d.runs.length) return;
    const head = [
      ...(d.order ? ['Order'] : []),
      mix ? 'Blend' : 'Run',
      ...d.factors.map((f) => `${f.name}${mix ? (unit ? ` (${unit})` : '') : f.unit ? ` (${f.unit})` : ''}`),
      ...d.responses.map((r) => `${r.name}${r.unit ? ` (${r.unit})` : ''}`),
    ];
    const body = orderedRuns(d).map((r, idx) => {
      const amounts = mix ? mixtureRow(d, r) : null;
      return [
        ...(d.order ? [String(idx + 1)] : []),
        `${r.std}${r.kind === 'center' ? ' C' : r.kind === 'axial' ? ' *' : r.kind === 'centroid' ? ' Z' : r.kind === 'check' ? ' +' : ''}`,
        ...d.factors.map((f, i) => {
          if (amounts) return fmt(amounts[i], 5);
          const a = actualValue(f, r.coded[i]);
          return a === null ? `(${r.coded[i]})` : fmt(a, 5);
        }),
        ...d.responses.map((_, i) => (r.values[i] == null ? '' : fmt(r.values[i] as number))),
      ];
    });
    this.table(head, body);
    this.text(
      mix
        ? `Z = centroid, + = axial check blend. The components of every blend add up to ${fmt(total)} ${unit}.`
        : 'C = centre run, * = star (axial) run. Values are the real amounts for each run.',
      8,
      { color: MUTED },
    );
    this.confoundingTable(d);
  }

  /**
   * What a screening design cannot tell apart. A methods section has to say
   * this, because an effect a fractional design reports is the sum of itself
   * and of everything it is tangled with.
   */
  confoundingTable(d: DesignValue) {
    const k = d.factors.length;
    if (!k) return;
    if (d.type === 'pb') {
      this.text(pbNote(k, d.pbRuns ?? pbSizeFor(k) ?? 12), 8.5, { color: MUTED });
      return;
    }
    if (d.type !== 'fractional') return;
    const gens = generatorsFor(k, d.fraction ?? 1);
    if (!gens) return;
    const resolution = resolutionOf(k, gens);
    const name = (effect: string) => [...effect].map((ch) => d.factors[LETTERS.indexOf(ch)]?.name ?? ch).join(' x ');
    this.ensure(30);
    this.text(`Confounding - resolution ${ROMAN[resolution] ?? resolution}`, 10, { bold: true, gap: 1 });
    this.text(`Generators: ${gens.map((g) => `${word([g.factor])} = ${word(g.from)}`).join(', ')}.`, 9, { color: MUTED });
    this.text(resolutionMeaning(resolution), 8.5, { color: MUTED });
    this.table(
      ['You measure', 'You are really measuring'],
      aliasStructure(k, gens).map((c) => [name(c.effect), [c.effect, ...c.with].map(name).join(' + ')]),
      { widths: [0.3, 0.7] },
    );
  }

  /** The analysis of variance for every response of a design, plus a contour map. */
  anovaTables(field: FieldDef, d: DesignValue) {
    if (d.factors.length < 2 || !d.responses.length) return;
    for (let i = 0; i < d.responses.length; i++) {
      const fit = isMixtureDesign(d.type)
        ? fitResponse(d, i, 'mix-cubic') ?? fitResponse(d, i, 'mix-quadratic') ?? fitResponse(d, i, 'mix-linear')
        : fitResponse(d, i, 'quadratic') ?? fitResponse(d, i, '2fi') ?? fitResponse(d, i, 'linear');
      if (!fit?.anova) continue;
      const a = fit.anova;
      const unit = d.responses[i].unit ? ` (${d.responses[i].unit})` : '';
      this.ensure(40);
      this.text(`Analysis of variance - ${field.label}: ${d.responses[i].name}${unit}`, 10, { bold: true, gap: 1 });
      this.text(fit.equation, 9, { color: MUTED });
      this.table(
        ['Source', 'Sum of squares', 'df', 'Mean square', 'F', 'p-value', ''],
        a.rows.map((r) => [
          r.label,
          fmt(r.ss, 5),
          String(r.df),
          fmt(r.ms, 5),
          r.f === undefined ? '' : fmt(r.f, 4),
          r.p === undefined ? '' : pText(r.p),
          r.p === undefined ? '' : significance(r.p).stars,
        ]),
      );
      this.table(
        ['Term', 'Coefficient', 'Std. error', '95% low', '95% high', 't', 'p-value', 'VIF'],
        a.terms.map((t) => [
          t.label,
          fmt(t.coefficient, 5),
          fmt(t.se, 4),
          fmt(t.low, 4),
          fmt(t.high, 4),
          fmt(t.t, 3),
          pText(t.p),
          Number.isFinite(t.vif) ? fmt(t.vif, 2) : '-',
        ]),
      );
      this.table(
        [],
        [
          ['R²', `${fmt(a.r2, 4)}   (adjusted ${fmt(a.adjR2, 4)}, predicted ${fmt(a.predR2, 4)})`],
          ['Adequate precision', fmt(a.adequatePrecision, 3)],
          ['Std. deviation / C.V.', `${fmt(a.sd, 5)}  /  ${fmt(a.cv, 3)} %`],
          ['Mean response', fmt(a.meanResponse, 5)],
          ['Lack of fit', a.lackOfFit.note],
        ],
        { kv: true },
      );
      this.text(a.verdict, 9, { color: MUTED });
      this.text('*** p < 0.001, ** p < 0.01, * p < 0.05.', 8, { color: MUTED });
      this.provenance(
        statReport({
          test: `${MODEL_NAMES[fit.modelType] ?? fit.modelType} model fitted by least squares, with analysis of variance`,
          kind: 'model',
          samples: [{ label: 'Runs used', values: fit.residuals }],
          residuals: fit.residuals,
          extras: [`Lack of fit: ${a.lackOfFit.note}`],
        }),
      );
      if (this.opts.charts) {
        if (isMixtureDesign(d.type)) {
          if (d.factors.length >= 3) this.ternaryFigure(fit, d, [0, 1, 2]);
        } else {
          this.contourFigure(fit, d, 0, 1);
        }
      }
    }
  }

  /** A contour map drawn straight into the PDF, so it prints sharply. */
  contourFigure(fit: ResponseFit, d: DesignValue, xIndex: number, yIndex: number) {
    const grid = surfaceGrid(fit, d.factors, xIndex, yIndex, {}, 33);
    const size = 72; // mm
    this.ensure(size + 22);
    const x0 = M + 12;
    const y0 = this.y + 2;
    const cells = grid.z.length - 1;
    const cell = size / cells;
    const span = grid.max - grid.min || 1;
    const doc = this.doc;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const mean = (grid.z[r][c] + grid.z[r][c + 1] + grid.z[r + 1][c] + grid.z[r + 1][c + 1]) / 4;
        doc.setFillColor(...heatRgb((mean - grid.min) / span));
        doc.rect(x0 + c * cell, y0 + size - (r + 1) * cell, cell + 0.05, cell + 0.05, 'F');
      }
    }
    doc.setDrawColor(40, 55, 80);
    doc.setLineWidth(0.18);
    for (const lv of contourLevels(grid.min, grid.max, 7)) {
      for (const s of contourSegments(grid, lv)) {
        doc.line(x0 + s.x1 * size, y0 + size - s.y1 * size, x0 + s.x2 * size, y0 + size - s.y2 * size);
      }
    }
    doc.setDrawColor(150, 165, 185);
    doc.setLineWidth(0.3);
    doc.rect(x0, y0, size, size);
    // the colour key
    for (let i = 0; i < 32; i++) {
      doc.setFillColor(...heatRgb(i / 31));
      doc.rect(x0 + size + 5, y0 + size - ((i + 1) * size) / 32, 4, size / 32 + 0.05, 'F');
    }
    doc.rect(x0 + size + 5, y0, 4, size);
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    const nameOf = (f: { name: string; unit?: string }) => pdfText(`${f.name}${f.unit ? ` (${f.unit})` : ''}`);
    const tick = (a: number | null, coded: number) => (a === null ? fmt(coded, 2) : fmt(a, 4));
    doc.text(pdfText(tick(grid.xActual[0], -1)), x0, y0 + size + 3.5);
    doc.text(pdfText(tick(grid.xActual[cells], 1)), x0 + size, y0 + size + 3.5, { align: 'right' });
    doc.text(pdfText(tick(grid.yActual[0], -1)), x0 - 1.5, y0 + size, { align: 'right' });
    doc.text(pdfText(tick(grid.yActual[cells], 1)), x0 - 1.5, y0 + 2.5, { align: 'right' });
    doc.text(pdfText(fmt(grid.max, 4)), x0 + size + 10, y0 + 2.5);
    doc.text(pdfText(fmt(grid.min, 4)), x0 + size + 10, y0 + size);
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXT);
    doc.text(nameOf(d.factors[xIndex]), x0 + size / 2, y0 + size + 7.5, { align: 'center' });
    doc.text(nameOf(d.factors[yIndex]), x0 - 6, y0 + size / 2, { align: 'center', angle: 90 });
    this.y = y0 + size + 10;
    this.text(
      `Contour map of ${fit.responseName} over ${d.factors[xIndex].name} and ${d.factors[yIndex].name}` +
        (d.factors.length > 2 ? ', the other factors held at their centre.' : '.'),
      8.5,
      { color: MUTED },
    );
  }

  /** The mixture triangle, drawn straight into the PDF. */
  ternaryFigure(fit: ResponseFit, d: DesignValue, idx: [number, number, number]) {
    const grid = ternaryGrid(fit, d.factors.length, idx, {}, 22);
    const size = 72; // mm across the base
    const height = (size * Math.sqrt(3)) / 2;
    this.ensure(height + 24);
    const x0 = M + 10;
    const y0 = this.y + 4;
    const corners = [
      { x: x0 + size / 2, y: y0 },
      { x: x0, y: y0 + height },
      { x: x0 + size, y: y0 + height },
    ];
    const doc = this.doc;
    const span = grid.max - grid.min || 1;
    for (const t of grid.triangles) {
      const p = t.corners.map((b) => ternaryXY(b, corners));
      const rgb = heatRgb((t.value - grid.min) / span);
      doc.setFillColor(...rgb);
      doc.setDrawColor(...rgb);
      doc.setLineWidth(0.08);
      doc.triangle(p[0].x, p[0].y, p[1].x, p[1].y, p[2].x, p[2].y, 'FD');
    }
    doc.setDrawColor(40, 55, 80);
    doc.setLineWidth(0.18);
    for (const s2 of ternaryContours(grid, contourLevels(grid.min, grid.max, 6))) {
      const a = ternaryXY(s2.from, corners);
      const b = ternaryXY(s2.to, corners);
      doc.line(a.x, a.y, b.x, b.y);
    }
    doc.setDrawColor(150, 165, 185);
    doc.setLineWidth(0.3);
    doc.triangle(corners[0].x, corners[0].y, corners[1].x, corners[1].y, corners[2].x, corners[2].y, 'D');
    // the blends that were actually made
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(40, 55, 80);
    doc.setLineWidth(0.2);
    for (const r of d.runs) {
      if (typeof r.values[fit.responseIndex] !== 'number') continue;
      const p = ternaryXY([r.coded[idx[0]] ?? 0, r.coded[idx[1]] ?? 0, r.coded[idx[2]] ?? 0], corners);
      doc.circle(p.x, p.y, 0.9, 'FD');
    }
    // the colour key
    for (let i = 0; i < 32; i++) {
      doc.setFillColor(...heatRgb(i / 31));
      doc.rect(x0 + size + 5, y0 + height - ((i + 1) * height) / 32, 4, height / 32 + 0.05, 'F');
    }
    doc.setDrawColor(150, 165, 185);
    doc.rect(x0 + size + 5, y0, 4, height);
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(pdfText(fmt(grid.max, 4)), x0 + size + 10, y0 + 2.5);
    doc.text(pdfText(fmt(grid.min, 4)), x0 + size + 10, y0 + height);
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXT);
    doc.text(pdfText(d.factors[idx[0]].name), corners[0].x, y0 - 1.5, { align: 'center' });
    doc.text(pdfText(d.factors[idx[1]].name), corners[1].x, y0 + height + 4, { align: 'left' });
    doc.text(pdfText(d.factors[idx[2]].name), corners[2].x, y0 + height + 4, { align: 'right' });
    this.y = y0 + height + 7;
    const best = ternaryBest(grid);
    const total = mixtureTotal(d);
    const unit = d.totalUnit?.trim() || (total === 100 ? '%' : '');
    this.text(
      `Mixture contour of ${fit.responseName} over ${idx.map((i) => d.factors[i].name).join(', ')}. ` +
        `Each corner is that component at the most the bounds allow; the circles are the blends made.` +
        (best
          ? ` Highest predicted value ${fmt(best.value, 4)} at ${idx
              .map((i, j) => `${d.factors[i].name} ${fmt(best.blend[j] * grid.span * total, 3)} ${unit}`)
              .join(', ')}.`
          : ''),
      8.5,
      { color: MUTED },
    );
  }

  /** Release-kinetics models fitted to a profile. */
  kineticsTable(field: FieldDef, v: SeriesValue) {
    const points = profileToPoints(v);
    if (points.length < 3) return;
    const fits = fitKinetics(points);
    if (!fits.length) return;
    this.ensure(14 + fits.length * 7); // keep the heading with its table
    this.text(`Release kinetics – ${field.label}`, 10, { bold: true, gap: 1 });
    this.table(
      ['Model', 'R²', 'Rate constant', 'Slope', 'Intercept', 'Points'],
      fits.map((f, i) => [
        (i === 0 ? '* ' : '') + f.name + (f.exponent !== undefined ? ` (n = ${fmt(f.exponent, 3)})` : ''),
        fmt(f.r2, 5),
        `${f.kLabel} = ${fmt(f.k, 4)}`,
        fmt(f.slope, 4),
        fmt(f.intercept, 4),
        String(f.n),
      ]),
    );
    const best = fits[0];
    this.text(
      `* Best fit: ${best.name} (R² = ${fmt(best.r2, 5)}), ${best.equation}.` + (best.note ? ` ${best.note}` : ''),
      8.5,
      { color: MUTED },
    );
  }

  /** The measurement table of a profile field. */
  seriesTable(field: FieldDef, value: SeriesValue) {
    const stats = seriesStats(value);
    if (!stats.length) return;
    const cols = maxReplicates(value);
    const head = [
      `${field.xLabel ?? 'Time'}${field.xUnit ? ` (${field.xUnit})` : ''}`,
      ...Array.from({ length: cols }, (_, i) => `#${i + 1}`),
      `Mean ± SD${field.unit ? ` (${field.unit})` : ''}`,
    ];
    const body = stats.map((p) => {
      const row = value.find((q) => q.t === p.t);
      return [
        fmt(p.t, 3),
        ...Array.from({ length: cols }, (_, i) => (row?.v[i] == null ? '' : fmt(row.v[i] as number))),
        p.n > 1 ? `${fmt(p.mean)} ± ${fmt(p.sd, 3)}` : fmt(p.mean),
      ];
    });
    this.table(head, body);
  }

  /** Bar chart of one numeric field across items (mean with SD error bars). */
  barChart(title: string, unit: string | undefined, bars: { label: string; mean: number; sd: number }[]) {
    if (!bars.length) return;
    const d = this.doc;
    const h = 62;
    this.ensure(h + 14);
    this.text(title + (unit ? ` (${unit})` : ''), 10, { bold: true, gap: 1 });
    const x0 = M + 14;
    const y0 = this.y + 2;
    const w = this.W - 2 * M - 16;
    const ph = h - 14;
    const maxV = Math.max(...bars.map((b) => b.mean + (Number.isFinite(b.sd) ? b.sd : 0)), 0) || 1;
    const minV = Math.min(0, ...bars.map((b) => b.mean));
    const span = maxV - minV || 1;
    const yOf = (v: number) => y0 + ph - ((v - minV) / span) * ph;
    d.setDrawColor(200, 210, 225);
    d.setLineWidth(0.2);
    d.setFontSize(7);
    d.setTextColor(...MUTED);
    for (let i = 0; i <= 4; i++) {
      const v = minV + (span * i) / 4;
      const yy = yOf(v);
      d.line(x0, yy, x0 + w, yy);
      d.text(fmt(v, 3), x0 - 1.5, yy + 1, { align: 'right' });
    }
    const slot = w / bars.length;
    const bw = Math.min(14, slot * 0.6);
    bars.forEach((b, i) => {
      const cx = x0 + slot * i + slot / 2;
      d.setFillColor(...BLUE);
      const top = yOf(Math.max(b.mean, 0));
      const bottom = yOf(Math.min(b.mean, 0));
      d.rect(cx - bw / 2, top, bw, Math.max(0.3, bottom - top), 'F');
      if (Number.isFinite(b.sd) && b.sd > 0) {
        d.setDrawColor(...TEXT);
        d.setLineWidth(0.3);
        d.line(cx, yOf(b.mean - b.sd), cx, yOf(b.mean + b.sd));
        d.line(cx - 1.5, yOf(b.mean + b.sd), cx + 1.5, yOf(b.mean + b.sd));
        d.line(cx - 1.5, yOf(b.mean - b.sd), cx + 1.5, yOf(b.mean - b.sd));
      }
      d.setTextColor(...TEXT);
      d.setFontSize(7);
      const lbl = pdfText(b.label);
      d.text(lbl.length > 14 ? lbl.slice(0, 13) + '…' : lbl, cx, y0 + ph + 4, { align: 'center' });
    });
    this.y = y0 + h;
  }

  /** A plan of time points, with what is done and what is still to come. */
  scheduleTable(field: FieldDef, value: ScheduleValue) {
    const rows = scheduleRows(value);
    if (!rows.length) return;
    const p = scheduleProgress(value);
    this.ensure(20);
    this.text(`${field.label} - ${p.done} of ${p.total} time points done`, 10, { bold: true, gap: 1 });
    this.table(['When', 'What', 'Done?', 'Note'], rows);
  }

  /** A procedure as a numbered table, with its decision gates. */
  stepsTable(field: FieldDef, value: StepsValue) {
    const rows = stepsRows(value);
    if (!rows.length) return;
    const p = stepsProgress(value);
    this.ensure(20);
    this.text(`${field.label} – ${rows.length} steps, ${p.done} done`, 10, { bold: true, gap: 1 });
    // A written-out procedure has long step names, so give that column real
    // room instead of letting it wrap to one word a line.
    const usable = this.W - 2 * M;
    this.table(['#', 'Step', 'What you need, and what to do', 'Before going on'], rows, {
      widths: { 0: 7, 1: (usable - 7) * 0.26, 2: (usable - 7) * 0.46, 3: (usable - 7) * 0.28 },
    });
    // Anything that was done differently, under the step it belongs to.
    const devs = deviationsOf(value);
    if (devs.length) {
      this.ensure(20);
      this.text(`Done differently (${devs.length})`, 10, { bold: true, gap: 1 });
      this.table(
        ['Step', 'When', 'Sample', 'What was done, and why', 'Judged to'],
        devs.map((d) => [
          String(d.step),
          new Date(d.dev.at).toISOString().slice(0, 10),
          d.dev.sample?.trim() || '-',
          deviationText(d.dev),
          d.dev.impact ? IMPACT_WORDS[d.dev.impact] : IMPACT_WORDS.maybe,
        ]),
        { widths: { 0: 11, 1: 22, 2: (usable - 33) * 0.16, 3: (usable - 33) * 0.54, 4: (usable - 33) * 0.3 } },
      );
    }
    // What was written down under the steps, as it was recorded at the bench.
    const results = readingRows(value);
    if (results.length) {
      this.ensure(20);
      this.text('Results written down while working through it', 10, { bold: true, gap: 1 });
      this.table(['Step', 'Measurement', 'Sample', 'What was recorded'], results, {
        widths: { 0: 11, 1: (usable - 11) * 0.3, 2: (usable - 11) * 0.18, 3: (usable - 11) * 0.52 },
      });
      this.text(
        'Each of these is also kept in the section it belongs to, where it reaches the dashboard and the analysis.',
        8,
      );
    }
  }

  /** The decision gate: the verdict, the reason, and every criterion. */
  gateTable(field: FieldDef, value: GateValue) {
    const out = gateOutcome(value);
    if (!out.checks.length) return;
    this.ensure(26);
    this.text(field.label, 10, { bold: true, gap: 1 });
    this.text(DECISION_LABEL[out.decision].toUpperCase(), 11, {
      bold: true,
      color: out.decision === 'reject' ? RED : out.decision === 'carry' ? GREEN : MUTED,
    });
    this.text(out.why, 9, { gap: 1 });
    this.text(out.next, 8.5, { color: MUTED, gap: 2 });
    this.table(
      ['Quality attribute', 'How critical', 'Target', 'Measured', 'Verdict'],
      out.checks.map((c) => [
        c.check.attribute + (c.check.source ? `\n(${c.check.source})` : ''),
        c.check.level,
        ruleText(c.check) || 'no limit set',
        c.check.value == null || c.check.value === '' ? '-' : String(c.check.value),
        c.gap === 'none'
          ? c.verdict === 'pass'
            ? 'meets it'
            : 'FAILS'
          : c.gap === 'skipped'
            ? 'out of scope'
            : c.gap,
      ]),
    );
    this.text(
      'The verdict above is worked out from the targets and the measurements in this table. No verdict is stored, so this report cannot disagree with the app.',
      8,
      { color: MUTED },
    );
  }

  /** Quality targets, with the verdict when results are available. */
  criteriaTable(field: FieldDef, value: CriteriaValue) {
    const rows = usedCriteria(value);
    if (!rows.length) return;
    this.ensure(20);
    this.text(field.label, 10, { bold: true, gap: 1 });
    this.table(
      ['Quality attribute', 'Target', 'Result', 'Verdict'],
      rows.map((c) => {
        const r = checkCriterion(c, this.samplesFor(c.section, c.field));
        return [
          c.attribute + (c.critical !== false ? ' *' : ''),
          ruleText(c) + (c.source ? `\n(${c.source})` : ''),
          r.pass + r.fail === 0 ? 'none yet' : `${r.pass} pass, ${r.fail} fail`,
          r.verdict === 'pass' ? 'pass' : r.verdict === 'fail' ? 'FAIL' : '-',
        ];
      }),
    );
    this.text('* must pass', 8, { color: MUTED });
  }

  /** The risk assessment, ranked worst first, with the before and after scores. */
  riskTable(field: FieldDef, value: RiskValue) {
    const rows = rankRisks(value);
    if (!rows.length) return;
    this.ensure(20);
    this.text(field.label, 10, { bold: true, gap: 1 });
    const usable = this.W - 2 * M;
    this.table(
      ['#', 'What could go wrong', 'Group', 'Threatens', 'S', 'O', 'D', 'RPN', 'After'],
      rows.map((r, i) => [
        String(i + 1),
        r.cause + (r.effect ? `\n${r.effect}` : '') + (r.control ? `\nControl: ${r.control}` : ''),
        r.group,
        r.affects,
        String(r.severity),
        String(r.occurrence),
        String(r.detection),
        `${r.rpn} (${bandLabel(r.band)})`,
        r.afterRpn === null ? '-' : String(r.afterRpn),
      ]),
      { widths: { 0: 7, 1: (usable - 7) * 0.42, 2: (usable - 7) * 0.13, 3: (usable - 7) * 0.17 } },
    );
    const s2 = summariseRisk(rows);
    this.text(
      `S = severity, O = occurrence, D = detectability, each 1 to ${SCALE_MAX}; RPN = S x O x D. ${s2.reading}`,
      8,
      { color: MUTED },
    );
    for (const w of riskWarnings(rows)) this.text(w, 8, { color: MUTED });
  }

  /**
   * A screening table: the rule that was fixed before the data, the rows
   * marked against it, and any column that was a visual stand-in rather than
   * an instrument reading. The stand-in note is printed every time, because a
   * plume traced on paper and a droplet size from laser diffraction are not
   * the same evidence and a report must not let them look alike.
   */
  /**
   * A validation, worked out again from the stored measurements rather than
   * from anything saved alongside them, so the report in the PDF can never
   * disagree with the data behind it.
   */
  /**
   * The microbiology, re-judged from the stored counts. The criteria printed
   * are named as the student's own, with the source they entered, because the
   * app never supplied them.
   */
  /**
   * A characterisation, with the source printed under every expected value.
   * A table of "expected" numbers with no provenance is exactly what this
   * feature exists to avoid, so the sources are not optional in the report.
   */
  characterisationTable(field: FieldDef, value: CharacterisationValue) {
    const r = characterisationReport(value);
    const t = TECHNIQUES.find((x) => x.id === value.technique);
    this.text(`${t?.name ?? field.label}${value.subject?.trim() ? ` - ${value.subject.trim()}` : ''}`, 10, { bold: true, gap: 1 });
    this.text(r.summary, 9, { color: r.interpretations.some((i) => i.fit === 'outside') ? RED : MUTED });
    const measured = r.interpretations.filter((i) => i.fit !== 'not-measured');
    if (measured.length) {
      this.table(
        ['What', 'Expected', 'Conditions', 'Found', 'Reads as'],
        measured.map((i) => [
          i.expected.what,
          i.expected.low == null ? 'nothing published' : `${i.expected.low} to ${i.expected.high} ${i.expected.unit}`,
          i.expected.conditions,
          `${value.readings[i.expected.id]?.value ?? ''} ${i.expected.unit}`,
          i.fit === 'consistent' ? 'consistent' : i.fit === 'outside' ? 'OUTSIDE' : 'nothing to compare',
        ]),
      );
      for (const i of measured) {
        for (const src of i.expected.sources) this.text(`${i.expected.what}: ${src}`, 8, { color: MUTED });
        if (i.expected.agreement === 'disputed') {
          this.text(`${i.expected.what}: the published sources disagree. ${i.expected.note ?? ''}`, 8, { color: RED });
        }
      }
    }
    if (value.ownStandard?.value != null) {
      this.text(
        `Own reference standard: ${value.ownStandard.what || 'result'} = ${value.ownStandard.value}${value.ownStandard.at ? ` (${value.ownStandard.at})` : ''}`,
        8,
      );
    }
    for (const c of r.caveats) this.text(c, 8, { color: MUTED });
  }

  /**
   * Spray content uniformity. Like the decision gate, the verdict here is
   * worked out from the determinations at the moment of printing: the record
   * stores none, so this page cannot disagree with the screen.
   */
  scuTable(field: FieldDef, value: ScuValue) {
    const o = judgeScu(value);
    const rs = readings(value);
    this.text(field.label, 10, { bold: true, gap: 1 });
    this.text(SCU_LABEL[o.decision], 10, {
      bold: true,
      color: o.decision === 'pass' ? GREEN : o.decision === 'fail' ? RED : MUTED,
    });
    this.text(o.why, 9);
    this.text(o.next, 8, { color: MUTED });
    if (value.labelClaim != null) {
      this.text(
        `Label claim per determination: ${value.labelClaim}${value.unit ? ` ${value.unit}` : ''}` +
          (value.spraysPerDetermination
            ? ` \u00b7 ${value.spraysPerDetermination} spray(s) per determination`
            : ''),
        8,
        { color: MUTED },
      );
    }
    this.table(
      ['Condition', 'Met', 'Measured'],
      o.checks.map((c) => [c.label, c.met === null ? 'not yet' : c.met ? 'yes' : 'NO', c.detail]),
    );
    this.table(
      ['Container', 'Tier', 'Position', value.unit ? `Found (${value.unit})` : 'Found', '% of claim'],
      rs.map((r) => [
        r.container ?? '',
        String(r.tier),
        r.position,
        r.amount == null ? '\u2013' : String(r.amount),
        r.percent === undefined ? '\u2013' : `${r.percent.toFixed(1)}%`,
      ]),
    );
    this.text(
      'The decision above is worked out from this table. No verdict is stored, so this report ' +
        'cannot disagree with the app. The rule is the tiered one in the FDA nasal spray guidance, ' +
        'section III.F.1(g).',
      8,
      { color: MUTED },
    );
  }

  microTable(field: FieldDef, value: MicroValue) {
    const r = microReport(value);
    this.text(value.title || field.label, 10, { bold: true, gap: 1 });
    if (value.source?.trim()) this.text(`Criteria taken from: ${value.source.trim()}`, 8, { color: MUTED });
    this.text(r.preservation.summary, 9, { bold: !r.preservation.passed, color: r.preservation.passed ? GREEN : RED });
    for (const o of r.preservation.organisms) {
      this.text(o.organism || 'Unnamed organism', 9, { bold: true, gap: 1 });
      if (o.points.length) {
        this.table(
          ['Day', 'Recovered', 'Log reduction'],
          o.points.map((p) => [
            String(p.day),
            p.perMl == null ? 'none detected' : `${p.perMl.toExponential(2)} CFU/mL`,
            p.reduction == null ? '-' : `${p.atLeast ? '>= ' : ''}${p.reduction} log`,
          ]),
        );
      }
      for (const c of o.checks) this.text(c.line, 8, { color: c.outcome === 'fail' ? RED : MUTED });
      for (const n of o.notes) this.text(n, 8, { color: MUTED });
    }
    const limitRows = r.limits.rows.filter((x) => x.outcome !== 'nodata');
    if (limitRows.length) {
      this.text('Microbial limits', 9, { bold: true, gap: 1 });
      this.table(
        ['Test', 'Found', 'Limit', 'Verdict'],
        limitRows.map((x) => [x.label, x.found, x.against, x.outcome === 'pass' ? 'within' : 'OUTSIDE']),
      );
      for (const n of r.limits.notes) this.text(n, 8, { color: MUTED });
    }
    for (const c of r.preservation.caveats) this.text(c, 8, { color: MUTED });
  }

  validationTable(field: FieldDef, value: ValidationValue) {
    const r = reportFor(value, calibration);
    this.text(value.procedure || field.label, 10, { bold: true, gap: 1 });
    this.text(r.summary, 9, { bold: r.failed > 0, color: r.failed ? RED : r.valid ? GREEN : MUTED });
    if (r.rows.length) {
      this.table(
        ['Characteristic', 'Found', 'Criterion set', 'Verdict'],
        r.rows.map((row) => [
          row.label,
          row.found,
          row.against,
          row.outcome === 'pass' ? 'pass' : row.outcome === 'fail' ? 'FAIL' : 'not judged',
        ]),
      );
      for (const row of r.rows) for (const n of row.notes ?? []) this.text(n, 8, { color: MUTED });
    }
    for (const c of r.caveats) this.text(c, 8, { color: MUTED });
  }

  calibrationTable(field: FieldDef, value: CalibrationValue) {
    const r = calibrationReport(value);
    const where = [value.medium.trim(), value.lambda != null ? `${value.lambda} nm` : '']
      .filter(Boolean)
      .join(' at ');
    this.text(where ? `${field.label} \u2014 ${where}` : field.label, 10, { bold: true, gap: 1 });
    if (r.blocked || !r.fit) {
      this.text(r.blocked ?? 'Nothing recorded yet.', 9, { color: MUTED });
      return;
    }
    const fit = r.fit;
    this.text(`${fit.equation}    r2 = ${fmt(fit.r2, 5)}`, 10, { bold: true, gap: 1 });
    this.text(
      `${fit.levels} levels, ${fit.n} readings, ${fmt(fit.range[0], 3)} to ${fmt(fit.range[1], 3)} ${value.unit}. ` +
        `Slope ${fmt(fit.slope, 5)} (95 % CI ${fmt(fit.ciSlope[0], 5)} to ${fmt(fit.ciSlope[1], 5)}); ` +
        `intercept ${fmt(fit.intercept, 5)} (95 % CI ${fmt(fit.ciIntercept[0], 5)} to ${fmt(fit.ciIntercept[1], 5)}); ` +
        `residual SD ${fmt(fit.residualSd, 5)}.`,
      9,
      { gap: 1 },
    );
    this.table(
      ['Nominal', 'Mean absorbance', 'Read back off the line', '% of nominal'],
      fit.residuals.map((p) => [
        fmt(p.conc, 3),
        fmt(p.observed, 4),
        Number.isFinite(p.backCalculated) ? fmt(p.backCalculated, 3) : '-',
        Number.isFinite(p.percentOfNominal) ? fmt(p.percentOfNominal, 2) : '-',
      ]),
    );
    this.table(
      ['Characteristic', 'Found', 'Criterion set', 'Verdict'],
      r.rows.map((row) => [
        row.label,
        row.found,
        row.against,
        row.outcome === 'pass' ? 'pass' : row.outcome === 'fail' ? 'FAIL' : 'not judged',
      ]),
    );
    for (const row of r.rows) for (const n of row.notes ?? []) this.text(n, 8, { color: MUTED });
    this.text(
      `Detection limit ${fmt(fit.lod, 3)} and quantitation limit ${fmt(fit.loq, 3)} ${value.unit}, both estimated from the line. ` +
        'Neither has been confirmed by analysing samples at that level, so both are predictions about concentrations that were never measured.',
      8,
      { color: MUTED },
    );
  }

  screeningTable(field: FieldDef, value: ScreeningValue) {
    const judged = judgeAll(value);
    if (!judged.length) return;
    this.ensure(20);
    this.text(field.label, 10, { bold: true, gap: 1 });
    if (value.rule?.wording) {
      const when = value.rule.setAt
        ? new Date(value.rule.setAt).toISOString().slice(0, 10)
        : 'date not recorded';
      this.text(`Go/no-go rule, fixed ${when}: ${value.rule.wording}`, 9, { gap: 1 });
    } else {
      this.text('No go/no-go rule was written down for this screen.', 9, { color: MUTED, gap: 1 });
    }
    const usable = this.W - 2 * M;
    const cols = value.columns;
    this.table(
      [value.varying || 'Row', ...cols.map((c) => c.label + (c.unit ? ` (${c.unit})` : '') + (c.surrogate ? ' *' : '')), 'Rule'],
      judged.map((r) => [
        r.label,
        ...cols.map((c) => {
          const v = r.obs[c.id];
          if (v === undefined || v === null || v === '') return '-';
          if (typeof v === 'boolean') return v ? 'yes' : 'no';
          return String(v);
        }),
        r.verdict === 'norule' ? '' : r.verdict === 'pass' ? 'pass' : r.verdict === 'fail' ? 'FAIL' : 'not finished',
      ]),
      { widths: { 0: Math.min(70, usable * 0.26) } },
    );
    for (const c of cols) {
      if (!c.scaleId || c.kind !== 'grade') continue;
      const scale = scaleById(c.scaleId, value.scales ?? []);
      if (scale) this.text(`${c.label} uses "${scale.name}". ${scale.provenance}`, 8, { color: MUTED });
    }
    for (const c of cols.filter((x) => x.surrogate)) {
      this.text(
        `* ${c.label} is a visual stand-in, not an instrument reading${c.surrogateNote ? `: ${c.surrogateNote}` : ''}.`,
        8,
        { color: MUTED },
      );
    }
    const note = value.rows
      .filter((r) => (r.note ?? '').trim())
      .map((r) => `${r.label}: ${r.note}`)
      .join(' · ');
    if (note) this.text(note, 8, { color: MUTED });
    // Whether the tubes were photographed, and which. A reader can only weigh
    // a grade given by eye if they are told whether a picture stands behind
    // it, so the report says so either way rather than staying quiet.
    const shot = value.rows.filter((r) => (r.photos?.length ?? 0) > 0);
    if (shot.length) {
      this.text(
        `Photographed: ${shot.map((r) => r.label).join(', ')} (${shot.length} of ${value.rows.length} rows).`,
        8,
        { color: MUTED },
      );
    } else if (value.columns.some((c) => c.kind === 'grade')) {
      this.text(
        'No row of this table has a photograph of the tube. The grades below rest on the observer alone.',
        8,
        { color: MUTED },
      );
    }
    this.text(findings(value).line, 9);
  }

  /** The measured values a target is checked against. */
  private samplesFor(sectionId?: string, fieldId?: string) {
    const schema = sectionId ? this.vault.schema(sectionId) : undefined;
    const field = schema?.fields.find((f) => f.id === fieldId);
    if (!schema || !field) return [];
    return this.vault.list(schema.id).map((rec) => {
      const raw = rec.data[field.id];
      const n = numericValue(field, raw);
      const value =
        n != null
          ? n
          : ['text', 'longtext', 'select'].includes(field.type)
            ? String(raw ?? '').trim() || null
            : null;
      return { id: rec.id, label: recordTitle(rec, schema), value };
    });
  }

  async record(schema: SectionSchema, rec: Rec, level: 2 | 3) {
    this.heading(recordTitle(rec, schema), level);
    // A procedure that nobody has checked is said to be a draft, here as well
    // as on the screen: a report that looks finished gets followed.
    if (schema.fields.some((f) => f.type === 'steps')) {
      const stand = reviewStanding(rec);
      this.text(stand.badge.toUpperCase(), 9.5, { bold: true, color: stand.warn ? RED : GREEN });
      if (stand.detail) this.text(stand.detail, 8.5, { color: MUTED, gap: 2 });
    }
    const rows: string[][] = [];
    const photoRefs: FileRef[] = [];
    const profiles: { f: FieldDef; v: SeriesValue; points: number }[] = [];
    const compositions: { f: FieldDef; v: CompositionValue }[] = [];
    const designs: { f: FieldDef; v: DesignValue }[] = [];
    const procedures: { f: FieldDef; v: StepsValue }[] = [];
    const plans: { f: FieldDef; v: ScheduleValue }[] = [];
    const targets: { f: FieldDef; v: CriteriaValue }[] = [];
    const gates: { f: FieldDef; v: GateValue }[] = [];
    const risks: { f: FieldDef; v: RiskValue }[] = [];
    const screens: { f: FieldDef; v: ScreeningValue }[] = [];
    const validations: { f: FieldDef; v: ValidationValue }[] = [];
    const calibrations: { f: FieldDef; v: CalibrationValue }[] = [];
    const micros: { f: FieldDef; v: MicroValue }[] = [];
    const scus: { f: FieldDef; v: ScuValue }[] = [];
    const chars: { f: FieldDef; v: CharacterisationValue }[] = [];
    for (const f of schema.fields) {
      if (f.id === schema.titleField) continue;
      const v = rec.data[f.id];
      if (isEmpty(v)) continue;
      if (f.type === 'composition') {
        compositions.push({ f, v: v as CompositionValue });
        continue;
      }
      if (f.type === 'design') {
        designs.push({ f, v: v as DesignValue });
        continue;
      }
      if (f.type === 'steps') {
        procedures.push({ f, v: v as StepsValue });
        continue;
      }
      if (f.type === 'schedule') {
        plans.push({ f, v: v as ScheduleValue });
        continue;
      }
      if (f.type === 'criteria') {
        targets.push({ f, v: v as CriteriaValue });
        continue;
      }
      if (f.type === 'gate') {
        gates.push({ f, v: v as GateValue });
        continue;
      }
      if (f.type === 'risk') {
        risks.push({ f, v: v as RiskValue });
        continue;
      }
      if (f.type === 'validation') {
        validations.push({ f, v: v as ValidationValue });
        continue;
      }
      if (f.type === 'calibration') {
        calibrations.push({ f, v: v as CalibrationValue });
        continue;
      }
      if (f.type === 'micro') {
        micros.push({ f, v: v as MicroValue });
        continue;
      }
      if (f.type === 'scu') {
        scus.push({ f, v: v as ScuValue });
        continue;
      }
      if (f.type === 'characterisation') {
        chars.push({ f, v: v as CharacterisationValue });
        continue;
      }
      if (f.type === 'screening') {
        screens.push({ f, v: v as ScreeningValue });
        // The pictures of the tubes go in with the entry's other photographs,
        // so that the plate of images in the report includes the evidence the
        // grades were given on, not only the pictures filed under a photo
        // field.
        for (const row of (v as ScreeningValue).rows) if (row.photos?.length) photoRefs.push(...row.photos);
        continue;
      }
      if (f.type === 'series') {
        const stats = seriesStats(v as SeriesValue);
        if (!stats.length) continue;
        profiles.push({ f, v: v as SeriesValue, points: stats.length });
        continue;
      }
      if (f.type === 'photos') {
        photoRefs.push(...(v as FileRef[]));
        rows.push([f.label, `${(v as FileRef[]).length} photo(s)${this.opts.photos ? ' – shown below' : ''}`]);
        continue;
      }
      rows.push([f.label + (f.type === 'number' && f.unit ? ` (${f.unit})` : ''), valueText(f, v, this.vault)]);
    }
    const source = rec.data[SOURCE_KEY];
    if (typeof source === 'string' && source.trim()) rows.push(['Source of the data', source]);
    if (rows.length) this.table([], rows, { kv: true });
    else if (
      !profiles.length &&
      !compositions.length &&
      !designs.length &&
      !procedures.length &&
      !targets.length &&
      !gates.length &&
      !risks.length &&
      !screens.length
    )
      this.text('(no details entered)', 9, { color: MUTED });
    for (const { f, v } of plans) this.scheduleTable(f, v);
    for (const { f, v } of procedures) this.stepsTable(f, v);
    for (const { f, v } of targets) this.criteriaTable(f, v);
    for (const { f, v } of gates) this.gateTable(f, v);
    for (const { f, v } of risks) this.riskTable(f, v);
    for (const { f, v } of screens) this.screeningTable(f, v);
    for (const { f, v } of validations) this.validationTable(f, v);
    for (const { f, v } of calibrations) this.calibrationTable(f, v);
    for (const { f, v } of scus) this.scuTable(f, v);
    for (const { f, v } of micros) this.microTable(f, v);
    for (const { f, v } of chars) this.characterisationTable(f, v);
    for (const { f, v } of compositions) this.compositionTable(f, v);
    for (const { f, v } of designs) {
      this.designTables(f, v);
      this.anovaTables(f, v);
    }
    for (const { f, v, points } of profiles) {
      this.text(`${f.label}${f.unit ? ` (${f.unit})` : ''} – ${points} time point(s)`, 10, { bold: true, gap: 1 });
      this.seriesTable(f, v);
      if (this.opts.charts) this.lineChart(`${f.label} – ${recordTitle(rec, schema)}`, f, seriesStats(v));
      if (this.opts.kinetics !== false) this.kineticsTable(f, v);
    }
    if (this.opts.photos && photoRefs.length) await this.photos(photoRefs);
  }

  /**
   * Everything that was done differently, in one place. A reader of the thesis
   * should not have to find these scattered through the procedures.
   */
  deviationSummary() {
    const all = allDeviations(this.vault);
    if (!all.length) return;
    this.newPage();
    this.heading('What was done differently', 1);
    const matters = all.filter((d) => d.dev.impact === 'yes').length;
    this.text(
      `${all.length} difference${all.length === 1 ? '' : 's'} between what the procedures say and what was actually done` +
        `${matters ? `, of which ${matters} ${matters === 1 ? 'was' : 'were'} judged to affect the result` : ''}. ` +
        'Each one is also printed under its own step.',
      9,
      { color: MUTED },
    );
    const usable = this.W - 2 * M;
    this.table(
      ['Date', 'Procedure and step', 'Sample', 'What was done, and why', 'Judged to'],
      all.map((d) => [
        new Date(d.dev.at).toISOString().slice(0, 10),
        `${d.procedure}\nstep ${d.step}: ${d.stepText}`,
        d.dev.sample?.trim() || '-',
        deviationText(d.dev),
        d.dev.impact ? IMPACT_WORDS[d.dev.impact] : IMPACT_WORDS.maybe,
      ]),
      { widths: { 0: 22, 1: (usable - 22) * 0.24, 2: (usable - 22) * 0.1, 3: (usable - 22) * 0.44, 4: (usable - 22) * 0.22 } },
    );
  }

  /**
   * What has been checked against its source and what has not. A supervisor
   * reading the thesis can see at a glance which procedures and references
   * still rest on nothing but memory.
   */
  /**
   * Chapter One's argument, as a table.
   *
   * The join from prior art to gap to objective is the thing a reader checks
   * first and the thing prose hides best. Printed as a table, a gap with
   * nothing answering it is visible at a glance, which is the point.
   */
  gapsWall() {
    const gaps = gapRows(this.vault);
    const objectives = objectiveRows(this.vault);
    if (!gaps.length && !objectives.length) return;
    this.newPage();
    this.heading('The argument of Chapter One', 1);
    this.text(
      'Every gap identified in the literature, the studies that reveal it, and the objective that closes it. ' +
        'Nothing here is stored as a verdict: it is worked out from the records each time the report is made.',
      9,
      { color: MUTED },
    );
    this.text(gapSummary(this.vault), 10, { bold: true, gap: 1 });
    if (gaps.length) {
      this.heading('Gaps, and what answers them', 2);
      this.table(['No.', 'Gap', 'Studies', 'Answered by'], wallRows(this.vault));
    }
    if (objectives.length) {
      this.heading('Objectives', 2);
      this.table(
        ['No.', 'Objective', 'Closes', 'Reported in', 'Status'],
        objectives.map((o) => [
          o.number === null ? '\u2014' : String(o.number),
          o.text,
          o.gap ? String(o.gap.data.gap ?? 'a gap') : 'NO GAP NAMED',
          o.chapter || '\u2014',
          o.status || '\u2014',
        ]),
      );
    }
    const asks = gapQuestions(this.vault);
    if (asks.length) {
      this.heading('Questions still open', 2);
      this.table(['What', 'Why it matters'], asks.map((q) => [q.what, q.why]));
    }
  }

  /** Where every part of the thesis stands against the structure it needs. */
  theSpine() {
    const rows = spineStanding(this.vault);
    if (!rows.length) return;
    this.newPage();
    this.heading('The thesis, subsection by subsection', 1);
    this.text(
      'The shape a formulation thesis usually takes, and where each part of yours stands. Nothing here is ' +
        'compulsory; it exists so that something missing shows up as missing rather than as nothing at all.',
      9,
      { color: MUTED },
    );
    this.text(spineSummary(this.vault), 10, { bold: true, gap: 1 });
    this.table(
      ['No.', 'Subsection', 'Evidence', 'Draft'],
      rows.map((r) => [
        r.entry.number,
        r.entry.title,
        r.feeds.length === 0 && r.missingFeeds.length === 0
          ? 'written, not measured'
          : [
              ...r.feeds.map((f) => `${f.name}: ${f.entries === 0 ? 'empty' : f.entries}`),
              ...r.missingFeeds.map((id) => `${id}: NOT IN NOTEBOOK`),
            ].join('; '),
        r.drafted ? 'drafted' : r.readyToWrite ? 'could write now' : 'waiting on data',
      ]),
    );
  }

  /** The preliminary pages and format rules still outstanding. */
  submissionChecklist() {
    if (!submissionRecord(this.vault)) return;
    this.newPage();
    this.heading('Submission', 1);
    this.text(submissionSummary(this.vault), 10, { bold: true, gap: 1 });
    this.heading('Preliminary pages', 2);
    this.table(
      ['Page', 'Done', 'Watch out for'],
      prelimStanding(this.vault).map((p) => [p.page.name, p.done ? 'yes' : 'NO', p.page.watch]),
    );
    this.heading('Format rules', 2);
    this.table(
      ['Rule', 'Yours'],
      formatStanding(this.vault).map((f) => [f.rule.name, f.set || 'NOT WRITTEN DOWN']),
    );
  }

  verificationChecklist() {
    const list = standing(this.vault);
    const t = totals(list);
    if (!t.total) return;
    this.newPage();
    this.heading('Checked against the source', 1);
    this.text(
      'Each procedure and each reference is either a draft or has been checked against the paper or protocol it ' +
        'came from. A checked item that was edited afterwards is shown as needing checking again.',
      9,
      { color: MUTED },
    );
    this.text(standingText(t), 10, { bold: true, gap: 1 });
    const usable = this.W - 2 * M;
    const out = outstandingRows(list);
    if (out.length) {
      this.heading('Still to check', 2);
      this.table(['Section', 'Item', 'State'], out, { widths: { 0: usable * 0.26, 1: usable * 0.48, 2: usable * 0.26 } });
    } else {
      this.text('Nothing is outstanding: every procedure and reference has been checked against its source.', 10, { gap: 1 });
    }
    const done = verifiedRows(list, (ms) => new Date(ms).toISOString().slice(0, 10));
    if (done.length) {
      this.heading('Already checked', 2);
      this.table(['Section', 'Item', 'Checked on', 'Note'], done, {
        widths: { 0: usable * 0.22, 1: usable * 0.32, 2: 24, 3: usable * 0.46 - 24 },
      });
    }
  }

  /**
   * Every statistic that was worked out twice, by this app and by something
   * else, side by side. This is the page an examiner asks for when a result
   * turns on a p-value.
   */
  crossChecks() {
    const s = checkSummary(this.vault);
    if (!s.total) return;
    const rows = checkRows(this.vault, (ms) => new Date(ms).toISOString().slice(0, 10));
    this.newPage();
    this.heading('Statistics checked in a second program', 1);
    this.text(
      'Each analysis below was worked out twice: once by this notebook, with its own arithmetic, and once ' +
        'independently in the program named, on the same data. Agreement means the figure does not depend on ' +
        `either program being right. This side was worked out by ${softwareNote()}.`,
      9,
      { color: MUTED },
    );
    this.text(checkSummaryText(s), 10, { bold: true, gap: 1 });
    const usable = this.W - 2 * M;
    const rest = usable - 24;
    this.table(['Analysis', 'Program', 'Quantity', 'This notebook', 'The other program', 'Agree?', 'Date'], rows, {
      widths: {
        0: rest * 0.21,
        1: rest * 0.1,
        2: rest * 0.21,
        3: rest * 0.13,
        4: rest * 0.13,
        5: rest * 0.22,
        6: 24,
      },
    });
  }

  /**
   * Which procedures and batches a supervisor has read and signed, and whether
   * each still matches the text that was signed.
   */
  signOff() {
    const rows = approvalRows(this.vault, (ms) => new Date(ms).toISOString().slice(0, 10));
    if (!rows.length) return;
    this.newPage();
    this.heading('Signed off by the supervisor', 1);
    this.text(
      'Each signature below was made on the supervisor\u2019s own device and checked here against their public key. ' +
        'A signature covers the text as it stood when it was signed; anything edited since is marked.',
      9,
      { color: MUTED },
    );
    this.text(approvalSummary(this.vault), 10, { bold: true, gap: 1 });
    const usable = this.W - 2 * M;
    this.table(['Section', 'Item', 'Signed by', 'Decision', 'Date', 'Still matches?', 'Comment'], rows, {
      widths: {
        0: usable * 0.14,
        1: usable * 0.2,
        2: usable * 0.14,
        3: usable * 0.14,
        4: 22,
        5: usable * 0.12,
        6: usable * 0.26 - 22,
      },
    });
  }

  /**
   * The tamper-evident record, in short: whether the chain holds, and the
   * most recent links. A reader can check the claim against the app itself.
   */
  async changeRecord() {
    const entries = this.vault.ledgerEntries();
    if (!entries.length) return;
    const result = await verifyChain(entries);
    this.newPage();
    this.heading('Record of changes', 1);
    this.text(
      'Every change to this notebook is written into a chain, each link carrying the fingerprint of the one ' +
        'before it, so an entry that is altered or removed can be found. This is ordinary good practice, not a ' +
        'regulated audit trail.',
      9,
      { color: MUTED },
    );
    this.text(problemText(result.problem, (ms) => new Date(ms).toISOString().slice(0, 10)), 10, { bold: true, gap: 1 });
    const shown = Math.min(entries.length, 200);
    this.text(
      `${entries.length} change${entries.length === 1 ? '' : 's'} recorded` +
        (shown < entries.length ? `; the most recent ${shown} are listed.` : '.'),
      9,
      { color: MUTED },
    );
    const usable = this.W - 2 * M;
    this.table(['#', 'Date', 'What changed', 'Kind', 'Record', 'Link'], ledgerRows(entries, (ms) => new Date(ms).toISOString().slice(0, 10), 200), {
      widths: { 0: 10, 1: 22, 2: usable - 10 - 22 - 18 - 26 - 26, 3: 18, 4: 26, 5: 26 },
    });
  }

  overview(schema: SectionSchema, recs: Rec[]) {
    const short = schema.fields.filter(
      (f) => f.id !== schema.titleField && ['text', 'number', 'replicates', 'date', 'select', 'checkbox'].includes(f.type),
    );
    const cols: FieldDef[] = short.filter((f) => recs.some((r) => !isEmpty(r.data[f.id]))).slice(0, 5);
    const head = [schema.fields.find((f) => f.id === schema.titleField)?.label ?? 'Title', ...cols.map((c) => c.label + (c.unit ? ` (${c.unit})` : ''))];
    const body = recs.map((r) => [
      recordTitle(r, schema),
      ...cols.map((c) => {
        if (c.type === 'replicates' && Array.isArray(r.data[c.id])) {
          const s = summarize(r.data[c.id] as number[]);
          return s.n ? `${fmt(s.mean)} ± ${fmt(s.sd, 3)}` : '';
        }
        if (c.type === 'number') return isEmpty(r.data[c.id]) ? '' : String(r.data[c.id]);
        return valueText(c, r.data[c.id], this.vault);
      }),
    ]);
    this.table(head, body);
  }

  charts(schema: SectionSchema, recs: Rec[]) {
    for (const f of schema.fields) {
      // Only fields marked as key results are charted, so that unrelated
      // measurements are never mixed in one chart.
      if ((f.type !== 'number' && f.type !== 'replicates') || !f.dashboard) continue;
      const bars = recs
        .map((r) => {
          const v = r.data[f.id];
          if (f.type === 'replicates' && Array.isArray(v) && v.length) {
            const s = summarize(v as number[]);
            return { label: recordTitle(r, schema), mean: s.mean, sd: s.sd };
          }
          const n = numericValue(f, v);
          return n === null ? null : { label: recordTitle(r, schema), mean: n, sd: NaN };
        })
        .filter((b): b is { label: string; mean: number; sd: number } => b !== null && Number.isFinite(b.mean));
      if (bars.length >= 2) this.barChart(`${f.label} – ${schema.name}`, f.unit, bars.slice(0, 30));
    }
  }

  async section(schema: SectionSchema, level: 1 | 2 = 1) {
    const recs = sortRecords(this.vault.list(schema.id), schema).reverse();
    this.heading(`${schema.name}`, level);
    if (schema.description) this.text(schema.description, 9, { color: MUTED });
    if (!recs.length) {
      this.text('No entries.', 9, { color: MUTED, gap: 4 });
      return;
    }
    if (recs.length > 1) {
      this.text(`Overview (${recs.length} entries)`, 10, { bold: true, gap: 1 });
      this.overview(schema, recs);
      if (this.opts.charts) this.charts(schema, recs);
    }
    for (const r of recs) await this.record(schema, r, level === 1 ? 2 : 3);
  }

  /** Numbered list of figures / tables, built from the thesis chapters. */
  figureLists() {
    const chapters: ChapterLines[] = [];
    for (const { schema, figures, tables } of writingSections(this.vault)) {
      for (const rec of this.vault.list(schema.id)) {
        const numField = schema.fields.find((f) => f.id === 'number' || /number/i.test(f.label));
        const raw = numField ? rec.data[numField.id] : undefined;
        const n = typeof raw === 'number' ? raw : raw ? Number(raw) : NaN;
        chapters.push({
          number: Number.isFinite(n) ? n : undefined,
          title: recordTitle(rec, schema),
          figures: figures ? String(rec.data[figures.id] ?? '') : '',
          tables: tables ? String(rec.data[tables.id] ?? '') : '',
        });
      }
    }
    for (const kind of ['figure', 'table'] as const) {
      const items = listItems(chapters, kind);
      if (!items.length) continue;
      this.heading(kind === 'figure' ? 'List of figures' : 'List of tables', 1);
      this.table(['No.', 'Caption', 'Chapter'], items.map((i) => [i.label, i.text, i.chapter]));
    }
  }

  /** Reference list in the chosen style, from the Library. */
  references(style: CitationStyle) {
    const refs: Parameters<typeof buildReferenceList>[0] = [];
    for (const schema of referenceSections(this.vault)) {
      for (const rec of this.vault.list(schema.id)) {
        const get = (id: string) => {
          const f = schema.fields.find((x) => x.id === id);
          const v = f ? rec.data[f.id] : undefined;
          return v == null || v === '' ? undefined : String(v);
        };
        refs.push({
          authors: get('authors'),
          year: get('year'),
          title: get('title') ?? recordTitle(rec, schema),
          journal: get('journal'),
          volume: get('volume'),
          pages: get('pages'),
          doi: get('doi'),
          url: get('url'),
          kind: get('kind'),
        });
      }
    }
    if (!refs.length) return;
    this.newPage();
    this.heading('References', 1);
    for (const line of buildReferenceList(refs, style).split('\n')) {
      if (line.trim()) this.text(line, 9.5, { gap: 1.5 });
    }
  }

  cover(subtitle: string) {
    const d = this.doc;
    d.setFillColor(...SOFT);
    d.rect(0, 0, this.W, 70, 'F');
    this.y = 26;
    this.text(this.opts.thesisTitle || 'Thesis Lab report', 20, { bold: true, color: BLUE, gap: 4 });
    if (this.opts.author) this.text(this.opts.author, 12, { gap: 2 });
    this.y = Math.max(this.y, 76);
    this.text(subtitle, 13, { bold: true, gap: 2 });
    this.text(`Generated ${new Date().toLocaleString()} by ${softwareNote()}`, 9, { color: MUTED, gap: 8 });
  }

  footer() {
    const d = this.doc;
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i);
      d.setFontSize(8);
      d.setTextColor(...MUTED);
      d.text(pdfText(this.opts.thesisTitle ? this.opts.thesisTitle.slice(0, 90) : 'Thesis Lab'), M, this.H - 8);
      d.text(`Page ${i} of ${n}`, this.W - M, this.H - 8, { align: 'right' });
    }
  }
}

export async function buildPdf(vault: Vault, scope: PdfScope, opts: PdfOptions): Promise<{ blob: Blob; name: string }> {
  const r = new Report(vault, opts);
  let name = 'thesis-lab';
  if (scope.kind === 'record') {
    const rec = vault.get(scope.id);
    const schema = rec && vault.schema(rec.col);
    if (!rec || !schema) throw new Error('Item not found');
    r.cover(`${schema.name}: ${recordTitle(rec, schema)}`);
    await r.record(schema, rec, 2);
    name = `${schema.name}-${recordTitle(rec, schema)}`;
  } else if (scope.kind === 'section') {
    const schema = vault.schema(scope.id);
    if (!schema) throw new Error('Section not found');
    r.cover(schema.name);
    await r.section(schema, 1);
    name = schema.name;
  } else {
    r.cover('Complete thesis record');
    const phases = vault.settings().phases;
    if (phases.length) {
      r.heading('Progress', 1);
      r.table(['Phase', 'Progress'], phases.map((p) => [p.name, `${p.percent} %`]));
    }
    const all = vault.schemas();
    r.heading('Contents', 1);
    r.table(['Section', 'Entries'], all.map((s) => [s.name, String(vault.list(s.id).length)]));
    if (opts.lists !== false) r.figureLists();
    for (const s of all) {
      if (!vault.list(s.id).length) continue;
      r.newPage();
      await r.section(s, 1);
    }
    if (opts.argument !== false) r.gapsWall();
    if (opts.argument !== false) r.theSpine();
    if (opts.argument !== false) r.submissionChecklist();
    if (opts.deviations !== false) r.deviationSummary();
    if (opts.verification !== false) r.verificationChecklist();
    if (opts.crossCheck !== false) r.crossChecks();
    if (opts.signOff !== false) r.signOff();
    if (opts.changeRecord !== false) await r.changeRecord();
    if (opts.references && opts.references !== 'none') r.references(opts.references);
    name = 'complete-thesis';
  }
  r.footer();
  const safe = name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'report';
  const d = new Date();
  return { blob: r.doc.output('blob'), name: `${safe}-${d.toISOString().slice(0, 10)}.pdf` };
}
