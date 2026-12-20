import { describe, expect, it } from 'vitest';
import { isComposition } from '../src/calc/composition';
import { isEmpty, valueText } from '../src/core/records';
import type { FieldValue } from '../src/core/types';
import {
  BANDS,
  CAUSE_GROUPS,
  bandOf,
  byGroup,
  emptyRisk,
  groupSummary,
  isRisk,
  rankRisks,
  riskWarnings,
  scoreRisk,
  suggestedFactors,
  summariseRisk,
  usedRisk,
  type RiskItem,
  type RiskValue,
} from '../src/calc/risk';

const item = (over: Partial<RiskItem> = {}): RiskItem => ({
  id: over.id ?? Math.random().toString(36).slice(2),
  cause: 'Gellan concentration varies between batches',
  group: 'Materials',
  affects: 'Gel strength',
  effect: 'The gel is too weak to stay on the mucosa',
  severity: 4,
  occurrence: 3,
  detection: 3,
  justification: 'Reported for low-acyl gellan grades',
  reference: 'Kirchmajer et al. (2014)',
  control: '',
  ...over,
});

const value = (rows: RiskItem[]): RiskValue => ({ type: 'risk', rows });

describe('scoring', () => {
  it('multiplies severity, occurrence and detection', () => {
    const s = scoreRisk(item({ severity: 4, occurrence: 3, detection: 3 }));
    expect(s.rpn).toBe(36);
    expect(s.criticality).toBe(12);
  });

  it('keeps every score inside the scale instead of trusting what was typed', () => {
    const s = scoreRisk(item({ severity: 9, occurrence: 0, detection: Number.NaN }));
    expect(s.severity).toBe(5);
    expect(s.occurrence).toBe(1);
    expect(s.detection).toBe(1);
    expect(s.rpn).toBe(5);
  });

  it('bands a score the same way the thesis will quote it', () => {
    expect(bandOf(BANDS.lowMax)).toBe('low');
    expect(bandOf(BANDS.lowMax + 1)).toBe('medium');
    expect(bandOf(BANDS.mediumMax + 1)).toBe('high');
    expect(BANDS.max).toBe(125);
  });

  it('works out what a control took off, and leaves it blank until there is one', () => {
    const before = scoreRisk(item({ severity: 4, occurrence: 4, detection: 4 }));
    expect(before.afterRpn).toBeNull();
    expect(before.reduction).toBeNull();
    const after = scoreRisk(item({ severity: 4, occurrence: 4, detection: 4, afterOccurrence: 2, afterDetection: 2 }));
    expect(after.afterRpn).toBe(16);
    expect(after.reduction).toBeCloseTo(75, 6);
    expect(after.afterBand).toBe('low');
  });

  it('does not let a control lower severity by accident', () => {
    const s = scoreRisk(item({ severity: 5, occurrence: 2, detection: 2, afterOccurrence: 1 }));
    expect(s.afterRpn).toBe(10);
    expect(s.severeRegardless).toBe(true);
  });
});

describe('the list as a whole', () => {
  it('ranks the worst first', () => {
    const rows = rankRisks(
      value([
        item({ cause: 'Low risk', severity: 1, occurrence: 1, detection: 1 }),
        item({ cause: 'Worst', severity: 5, occurrence: 5, detection: 4 }),
        item({ cause: 'Middle', severity: 3, occurrence: 3, detection: 3 }),
      ]),
    );
    expect(rows.map((r) => r.cause)).toEqual(['Worst', 'Middle', 'Low risk']);
    expect(rows[0].rpn).toBe(100);
  });

  it('ignores rows with nothing written in them', () => {
    expect(usedRisk(value([item(), item({ cause: '  ' })])).length).toBe(1);
    expect(usedRisk(emptyRisk()).length).toBe(0);
    expect(isRisk(emptyRisk())).toBe(true);
    expect(isRisk({ type: 'steps' })).toBe(false);
  });

  it('gathers the causes under the six bones of the fishbone', () => {
    const rows = rankRisks(
      value([
        item({ group: 'Materials' }),
        item({ group: 'Equipment', cause: 'Rheometer gap not set' }),
        item({ group: 'Equipment', cause: 'Bath temperature drifts' }),
      ]),
    );
    const groups = byGroup(rows);
    expect(groups.map((g) => g.group)).toEqual(['Materials', 'Equipment']);
    expect(groups[1].items.length).toBe(2);
    expect(CAUSE_GROUPS.length).toBe(6);
  });

  it('says which bone carries the most risk', () => {
    const rows = rankRisks(
      value([
        item({ group: 'Materials', severity: 5, occurrence: 5, detection: 5 }),
        item({ group: 'People', severity: 1, occurrence: 1, detection: 1 }),
      ]),
    );
    const g = groupSummary(rows);
    expect(g[0].group).toBe('Materials');
    expect(g[0].highest).toBe(125);
    expect(g[0].mean).toBe(125);
  });

  it('adds up the before and after totals and the overall reduction', () => {
    const rows = rankRisks(
      value([
        item({ severity: 5, occurrence: 4, detection: 4, afterOccurrence: 2, afterDetection: 2, control: 'Certificate of analysis checked' }),
        item({ cause: 'Second', severity: 2, occurrence: 2, detection: 2 }),
      ]),
    );
    const s = summariseRisk(rows);
    expect(s.totalBefore).toBe(80 + 8);
    expect(s.totalAfter).toBe(20);
    // Only the row that has an after-score counts towards the reduction.
    expect(s.reduction).toBeCloseTo(75, 6);
  });

  it('counts the bands and says what to do with them', () => {
    const rows = rankRisks(
      value([
        item({ severity: 5, occurrence: 5, detection: 5 }),
        item({ cause: 'b', severity: 3, occurrence: 3, detection: 3 }),
        item({ cause: 'c', severity: 1, occurrence: 2, detection: 2 }),
      ]),
    );
    const s = summariseRisk(rows);
    expect([s.high, s.medium, s.low]).toEqual([1, 1, 1]);
    expect(s.reading).toContain('design of experiments should study');
  });

  it('says plainly when nothing has been listed yet', () => {
    expect(summariseRisk([]).reading).toContain('Start with the fishbone');
  });

  it('is suspicious when nothing comes out high', () => {
    const rows = rankRisks(value(Array.from({ length: 6 }, (_, i) => item({ cause: `c${i}`, severity: 2, occurrence: 2, detection: 2 }))));
    expect(summariseRisk(rows).reading).toContain('too generous');
  });

  it('names the attributes most at risk', () => {
    const rows = rankRisks(
      value([
        item({ affects: 'Gel strength', severity: 5, occurrence: 5, detection: 4 }),
        item({ cause: 'b', affects: 'Droplet size', severity: 2, occurrence: 2, detection: 2 }),
      ]),
    );
    const s = summariseRisk(rows);
    expect(s.worstAttributes[0].attribute).toBe('Gel strength');
    expect(s.worstAttributes[0].total).toBe(100);
  });

  it('suggests the controllable factors for the design of experiments', () => {
    const rows = rankRisks(
      value([
        item({ group: 'Environment', cause: 'Room humidity', severity: 5, occurrence: 5, detection: 5 }),
        item({ group: 'Materials', cause: 'Gellan level', severity: 5, occurrence: 4, detection: 4 }),
        item({ group: 'Method', cause: 'DDM level', severity: 4, occurrence: 4, detection: 4 }),
      ]),
    );
    const f = suggestedFactors(rows);
    expect(f.map((r) => r.cause)).toEqual(['Gellan level', 'DDM level']);
  });
});

describe('what it tells you to fix', () => {
  it('asks for a reason behind every score', () => {
    const rows = rankRisks(value([item({ justification: '' })]));
    expect(riskWarnings(rows).join(' ')).toContain('no reason written down');
  });

  it('asks for at least one reference', () => {
    const rows = rankRisks(value([item({ reference: '' })]));
    expect(riskWarnings(rows).join(' ')).toContain('No row names a reference');
  });

  it('refuses to let a top severity hide behind a low risk number', () => {
    const rows = rankRisks(value([item({ severity: 5, occurrence: 1, detection: 1 })]));
    expect(riskWarnings(rows).join(' ')).toContain('top of the severity scale');
  });

  it('notices when every row scores the same', () => {
    const rows = rankRisks(value(Array.from({ length: 6 }, (_, i) => item({ cause: `c${i}`, severity: 3, occurrence: 3, detection: 3 }))));
    expect(riskWarnings(rows).join(' ')).toContain('Score them against each other');
  });

  it('notices an after-score that went up', () => {
    const rows = rankRisks(value([item({ severity: 2, occurrence: 2, detection: 2, afterOccurrence: 5, control: 'x' })]));
    expect(riskWarnings(rows).join(' ')).toContain('raised the risk rather than lowering it');
  });

  it('notices an after-score with no control behind it', () => {
    const rows = rankRisks(value([item({ severity: 4, occurrence: 4, detection: 4, afterOccurrence: 1, control: '' })]));
    expect(riskWarnings(rows).join(' ')).toContain('no control written down');
  });

  it('is quiet when the assessment is complete', () => {
    const rows = rankRisks(
      value([
        item({ severity: 4, occurrence: 4, detection: 4, afterOccurrence: 2, control: 'Certificate checked' }),
        item({ cause: 'b', severity: 2, occurrence: 3, detection: 2 }),
      ]),
    );
    expect(riskWarnings(rows)).toEqual([]);
  });
});

describe('a risk value is not mistaken for something else', () => {
  it('is not read as a composition table, which also has rows', () => {
    const v = value([item()]);
    expect(isComposition(v)).toBe(false);
    expect(isRisk(v)).toBe(true);
    expect(isEmpty(v as unknown as FieldValue)).toBe(false);
    expect(isEmpty(emptyRisk() as unknown as FieldValue)).toBe(true);
  });

  it('a real composition table is still read as one', () => {
    expect(isComposition({ unit: 'g', total: 50, rows: [{ name: 'Gellan', role: '', amount: 0.3 }] })).toBe(true);
  });

  it('reads back as a sentence for the search index and the text export', () => {
    const text = valueText({ id: 'fmea', label: 'Risk', type: 'risk' }, value([item({ severity: 4, occurrence: 3, detection: 3 })]) as unknown as FieldValue);
    expect(text).toContain('Gellan concentration varies between batches');
    expect(text).toContain('RPN 36');
    expect(text).toContain('[Materials]');
  });
});
