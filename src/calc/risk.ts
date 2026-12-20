// Quality risk management: the Ishikawa grouping and the failure mode and
// effects analysis that ICH Q9(R1) describes, done on your own data and kept
// on your own device.
//
// The arithmetic is deliberately simple. The value is in forcing every score
// to carry its reason and in keeping the before-and-after side by side, so the
// chapter can show risk falling as evidence arrived rather than asserting it.

/** The six groups of a fishbone diagram, in the order they are normally drawn. */
export const CAUSE_GROUPS = [
  'Materials',
  'Method',
  'Equipment',
  'Measurement',
  'Environment',
  'People',
] as const;

export type CauseGroup = (typeof CAUSE_GROUPS)[number];

export function isCauseGroup(x: unknown): x is CauseGroup {
  return typeof x === 'string' && (CAUSE_GROUPS as readonly string[]).includes(x);
}

/** 1 to 5, the scale this app uses. Each level is described so a score can be defended. */
export const SCALE_MAX = 5;

export const SEVERITY_SCALE: Record<number, string> = {
  1: 'No effect on the attribute, the patient or the study.',
  2: 'Slight effect, within specification, noticed only in the data.',
  3: 'The attribute moves outside its target range but the batch is usable.',
  4: 'The attribute fails its criterion; the batch or the run is lost.',
  5: 'Safety, efficacy or the validity of the whole study is affected.',
};

export const OCCURRENCE_SCALE: Record<number, string> = {
  1: 'Would be surprising; no report of it in the literature or in your own work.',
  2: 'Rare; reported occasionally, never seen here.',
  3: 'Occasional; seen once or twice, or commonly reported.',
  4: 'Likely; seen in several runs.',
  5: 'Almost certain; happens unless it is deliberately controlled.',
};

export const DETECTION_SCALE: Record<number, string> = {
  1: 'Caught immediately and certainly, by an in-process check that cannot be missed.',
  2: 'Caught by routine testing before the material is used.',
  3: 'Caught by end-of-batch testing.',
  4: 'Only caught later, in the evaluation work.',
  5: 'Would not be caught at all with the controls now in place.',
};

export interface RiskItem {
  id: string;
  /** The cause, in the words you would say to your supervisor. */
  cause: string;
  group: CauseGroup;
  /** The quality attribute this cause threatens. */
  affects: string;
  /** How it goes wrong. */
  effect: string;
  severity: number;
  occurrence: number;
  detection: number;
  /** Why those three numbers. An unreferenced score is only an opinion. */
  justification: string;
  /** The reference that supports the scores, where there is one. */
  reference: string;
  /** What you put in place to reduce it. Empty until you have done something. */
  control: string;
  /** Scores after the control, left undefined until the control is in place. */
  afterOccurrence?: number;
  afterDetection?: number;
  afterSeverity?: number;
}

export interface RiskValue {
  type: 'risk';
  rows: RiskItem[];
}

export const emptyRisk = (): RiskValue => ({ type: 'risk', rows: [] });

export function isRisk(v: unknown): v is RiskValue {
  return !!v && typeof v === 'object' && (v as RiskValue).type === 'risk' && Array.isArray((v as RiskValue).rows);
}

const clampScore = (n: unknown): number => {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 1;
  return Math.min(SCALE_MAX, Math.max(1, v));
};

/** Rows with something written in the cause box. */
export function usedRisk(v?: RiskValue | null): RiskItem[] {
  if (!isRisk(v)) return [];
  return v.rows.filter((r) => (r.cause ?? '').trim());
}

export type Band = 'low' | 'medium' | 'high';

export interface ScoredRisk extends RiskItem {
  /** Severity x occurrence x detection, before any control. */
  rpn: number;
  /** The same after the control, where one is in place. */
  afterRpn: number | null;
  /** How much the control took off, as a percentage. Null if there is no control yet. */
  reduction: number | null;
  band: Band;
  afterBand: Band | null;
  /** Severity x occurrence alone: the criticality, used when detection is not meaningful. */
  criticality: number;
  /** True when severity is at the top of the scale, which matters however rare it is. */
  severeRegardless: boolean;
}

/**
 * Where the bands fall on a 1-5 scale, so the maximum RPN is 125.
 * These are the thresholds this app uses; state them in the thesis and change
 * them if your supervisor prefers others.
 */
export const BANDS = { lowMax: 20, mediumMax: 50, max: SCALE_MAX ** 3 };

export function bandOf(rpn: number): Band {
  if (rpn <= BANDS.lowMax) return 'low';
  if (rpn <= BANDS.mediumMax) return 'medium';
  return 'high';
}

export function bandLabel(b: Band): string {
  return b === 'low' ? 'Low' : b === 'medium' ? 'Medium' : 'High';
}

export function scoreRisk(item: RiskItem): ScoredRisk {
  const s = clampScore(item.severity);
  const o = clampScore(item.occurrence);
  const d = clampScore(item.detection);
  const rpn = s * o * d;
  const hasAfter =
    item.afterOccurrence !== undefined || item.afterDetection !== undefined || item.afterSeverity !== undefined;
  const as = clampScore(item.afterSeverity ?? s);
  const ao = clampScore(item.afterOccurrence ?? o);
  const ad = clampScore(item.afterDetection ?? d);
  const afterRpn = hasAfter ? as * ao * ad : null;
  return {
    ...item,
    severity: s,
    occurrence: o,
    detection: d,
    rpn,
    afterRpn,
    reduction: afterRpn !== null && rpn > 0 ? ((rpn - afterRpn) / rpn) * 100 : null,
    band: bandOf(rpn),
    afterBand: afterRpn !== null ? bandOf(afterRpn) : null,
    criticality: s * o,
    severeRegardless: s === SCALE_MAX,
  };
}

/** Score every row and rank them, highest risk first. */
export function rankRisks(v?: RiskValue | null): ScoredRisk[] {
  return usedRisk(v)
    .map(scoreRisk)
    .sort((a, b) => b.rpn - a.rpn || b.severity - a.severity || a.cause.localeCompare(b.cause));
}

export interface GroupSummary {
  group: CauseGroup;
  count: number;
  total: number;
  highest: number;
  mean: number;
}

/** The Ishikawa view: the causes gathered under their six bones. */
export function byGroup(rows: ScoredRisk[]): { group: CauseGroup; items: ScoredRisk[] }[] {
  return CAUSE_GROUPS.map((group) => ({ group, items: rows.filter((r) => r.group === group) })).filter(
    (g) => g.items.length > 0,
  );
}

/** Which bone of the fishbone carries the most risk. */
export function groupSummary(rows: ScoredRisk[]): GroupSummary[] {
  return byGroup(rows)
    .map(({ group, items }) => ({
      group,
      count: items.length,
      total: items.reduce((a, b) => a + b.rpn, 0),
      highest: items.reduce((a, b) => Math.max(a, b.rpn), 0),
      mean: items.reduce((a, b) => a + b.rpn, 0) / items.length,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface RiskSummary {
  count: number;
  high: number;
  medium: number;
  low: number;
  /** Rows with no control written down yet. */
  uncontrolled: number;
  /** Rows scored but with nothing in the justification box. */
  unjustified: number;
  totalBefore: number;
  totalAfter: number | null;
  /** Overall reduction across every row that has an after-score. */
  reduction: number | null;
  /** The attributes threatened by the high-risk rows, worst first. */
  worstAttributes: { attribute: string; total: number; count: number }[];
  reading: string;
}

export function summariseRisk(rows: ScoredRisk[]): RiskSummary {
  const high = rows.filter((r) => r.band === 'high').length;
  const medium = rows.filter((r) => r.band === 'medium').length;
  const low = rows.filter((r) => r.band === 'low').length;
  const uncontrolled = rows.filter((r) => !(r.control ?? '').trim()).length;
  const unjustified = rows.filter((r) => !(r.justification ?? '').trim()).length;
  const withAfter = rows.filter((r) => r.afterRpn !== null);
  const totalBefore = rows.reduce((a, b) => a + b.rpn, 0);
  const totalAfter = withAfter.length ? withAfter.reduce((a, b) => a + (b.afterRpn ?? 0), 0) : null;
  const beforeOfThose = withAfter.reduce((a, b) => a + b.rpn, 0);
  const reduction = totalAfter !== null && beforeOfThose > 0 ? ((beforeOfThose - totalAfter) / beforeOfThose) * 100 : null;

  const attrMap = new Map<string, { total: number; count: number }>();
  for (const r of rows) {
    const key = (r.affects ?? '').trim() || 'Not stated';
    const cur = attrMap.get(key) ?? { total: 0, count: 0 };
    attrMap.set(key, { total: cur.total + r.rpn, count: cur.count + 1 });
  }
  const worstAttributes = [...attrMap.entries()]
    .map(([attribute, v]) => ({ attribute, ...v }))
    .sort((a, b) => b.total - a.total);

  const reading = !rows.length
    ? 'Nothing listed yet. Start with the fishbone: write down every cause of variation you can think of, before scoring any of them.'
    : high === 0 && rows.length >= 6
      ? 'Nothing comes out high. Either the process really is well understood, or the scoring is too generous. Check a few scores against the scale descriptions with someone who did not do the experiments.'
      : `${high} high, ${medium} medium and ${low} low out of ${rows.length}. The high ones are what the design of experiments should study; the rest are fixed by a written instruction.${uncontrolled ? ` ${uncontrolled} still have no control written against them.` : ''}`;

  return {
    count: rows.length,
    high,
    medium,
    low,
    uncontrolled,
    unjustified,
    totalBefore,
    totalAfter,
    reduction,
    worstAttributes,
    reading,
  };
}

/**
 * The factors the design of experiments should study: the highest-ranked
 * causes that you can actually set a level for, which are the material and
 * method ones.
 */
export function suggestedFactors(rows: ScoredRisk[], howMany = 3): ScoredRisk[] {
  return rows.filter((r) => r.group === 'Materials' || r.group === 'Method').slice(0, howMany);
}

/** Things to fix before the assessment is presentable. */
export function riskWarnings(rows: ScoredRisk[]): string[] {
  const out: string[] = [];
  const unjustified = rows.filter((r) => !(r.justification ?? '').trim());
  if (unjustified.length) {
    out.push(
      `${unjustified.length} row${unjustified.length === 1 ? ' has' : 's have'} a score with no reason written down. A score without a reason is an opinion; write why, and name the reference where there is one.`,
    );
  }
  const noRef = rows.filter((r) => !(r.reference ?? '').trim());
  if (noRef.length === rows.length && rows.length > 0) {
    out.push('No row names a reference. Examiners ask where the scores came from, so cite at least the ones that drove your design of experiments.');
  }
  const severe = rows.filter((r) => r.severeRegardless && r.band !== 'high');
  if (severe.length) {
    out.push(
      `${severe.length} row${severe.length === 1 ? '' : 's'} score the top of the severity scale but do not come out high overall, because they are rare or easily detected. Say so explicitly rather than letting the risk priority number hide them: severity at the top of the scale deserves a control whatever its likelihood.`,
    );
  }
  const identical = rows.length >= 5 && new Set(rows.map((r) => r.rpn)).size <= 2;
  if (identical) out.push('Almost every row has the same score. Score them against each other rather than in absolute terms, so the ranking says something.');
  const allAfter = rows.filter((r) => r.afterRpn !== null);
  if (allAfter.length && allAfter.some((r) => (r.afterRpn ?? 0) > r.rpn)) {
    out.push('At least one control raised the risk rather than lowering it. Check those rows: usually the after-scores have been entered in the wrong column.');
  }
  if (allAfter.length && allAfter.some((r) => !(r.control ?? '').trim())) {
    out.push('Some rows have an after-score but no control written down. The control is the part that justifies the lower score.');
  }
  return out;
}
