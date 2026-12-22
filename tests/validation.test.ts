import { describe, expect, it } from 'vitest';
import {
  accuracy,
  precision,
  quantitationLimit,
  reportText,
  specificity,
  suitability,
  validationReport,
  type RecoveryLevel,
} from '../src/calc/validation';

const levels: RecoveryLevel[] = [
  { label: '80 %', added: [8, 8, 8], found: [7.98, 8.04, 7.95] },
  { label: '100 %', added: [10, 10, 10], found: [10.05, 9.97, 10.02] },
  { label: '120 %', added: [12, 12, 12], found: [11.94, 12.08, 12.01] },
];

describe('accuracy from spiked recoveries', () => {
  it('works out recovery at each level and pooled', () => {
    const a = accuracy(levels)!;
    expect(a.levels).toHaveLength(3);
    expect(a.n).toBe(9);
    // 7.98/8 = 99.75 %
    expect(a.levels[0].recoveries[0]).toBeCloseTo(99.75, 9);
    expect(a.meanRecovery).toBeGreaterThan(99);
    expect(a.meanRecovery).toBeLessThan(101);
    expect(a.judged.outcome).toBe('pass');
  });

  it('fails a level that is outside the band even when the average flatters it', () => {
    // 93 % at the bottom, 107 % at the top: the mean is 100, both are wrong.
    const a = accuracy([
      { label: 'low', added: [10, 10, 10], found: [9.3, 9.3, 9.3] },
      { label: 'high', added: [10, 10, 10], found: [10.7, 10.7, 10.7] },
    ])!;
    expect(a.meanRecovery).toBeCloseTo(100, 6);
    expect(a.judged.outcome).toBe('fail');
    expect(a.judged.notes!.join(' ')).toMatch(/whatever the pooled mean says/);
  });

  it('says when the mean is inside the band but the data cannot carry the claim', () => {
    // Mean near 101 but very scattered, so the confidence range spills out.
    const a = accuracy([{ label: '100 %', added: [10, 10, 10, 10, 10, 10], found: [10.6, 9.6, 10.5, 9.7, 10.4, 9.8] }])!;
    expect(a.meanInside).toBe(true);
    expect(a.ciLow).toBeLessThan(98);
    expect(a.judged.notes!.join(' ')).toMatch(/do not establish/);
  });

  it('notes a design with too few levels or replicates', () => {
    const a = accuracy([{ label: '100 %', added: [10, 10], found: [10, 10] }])!;
    expect(a.judged.notes!.join(' ')).toMatch(/Three levels across the range/);
    expect(a.judged.notes!.join(' ')).toMatch(/fewer than three replicates/);
  });

  it('says nothing at all when there is nothing to say', () => {
    expect(accuracy([])).toBeNull();
    expect(accuracy([{ label: 'x', added: [0], found: [5] }])).toBeNull();
  });
});

describe('precision', () => {
  it('reports repeatability from a single run', () => {
    const p = precision([{ label: 'Day 1', values: [100.2, 99.8, 100.1, 99.9, 100.0, 100.1] }])!;
    expect(p.repeatabilityDf).toBe(5);
    expect(p.repeatabilityRsd).toBeLessThan(0.5);
    expect(p.intermediateSd).toBeNull();
    expect(p.judged).toHaveLength(1);
    expect(p.judged[0].outcome).toBe('pass');
  });

  it('separates the day-to-day component from the scatter within a day', () => {
    // Two days that agree closely inside themselves but sit 2 units apart.
    const p = precision([
      { label: 'Day 1', values: [100.0, 100.1, 99.9] },
      { label: 'Day 2', values: [102.0, 102.1, 101.9] },
    ])!;
    expect(p.repeatabilitySd).toBeCloseTo(0.1, 6);
    expect(p.betweenSd).toBeGreaterThan(0.9);
    // Intermediate precision has to exceed repeatability when the days differ.
    expect(p.intermediateSd!).toBeGreaterThan(p.repeatabilitySd);
    expect(p.judged).toHaveLength(2);
  });

  it('reports no day-to-day effect as zero, and says the estimate is coarse', () => {
    const p = precision([
      { label: 'Day 1', values: [100.0, 101.0, 99.0] },
      { label: 'Day 2', values: [100.1, 99.0, 101.0] },
    ])!;
    expect(p.betweenSd).toBe(0);
    expect(p.judged[1].notes!.join(' ')).toMatch(/no detectable day-to-day effect/);
    expect(Number.isFinite(p.intermediateSd!)).toBe(true);
  });

  it('fails a method whose scatter is above the limit', () => {
    const p = precision([{ label: 'Day 1', values: [100, 95, 105, 93, 107, 99] }])!;
    expect(p.judged[0].outcome).toBe('fail');
  });

  it('warns about fewer than six determinations', () => {
    const p = precision([{ label: 'Day 1', values: [100.0, 100.1, 99.9] }])!;
    expect(p.judged[0].notes!.join(' ')).toMatch(/at least six/);
  });

  it('says where the limit comes from, and that it is not ICH that set it', () => {
    const p = precision([{ label: 'Day 1', values: [100.0, 100.1, 99.9] }])!;
    expect(p.judged[0].line).toMatch(/ICH Q2 sets no number/);
  });
});

describe('specificity', () => {
  it('measures the placebo against the analyte response', () => {
    const s = specificity(1200, 250000)!;
    expect(s.interference).toBeCloseTo(0.48, 6);
    expect(s.judged.outcome).toBe('pass');
  });

  it('never lets a clean placebo stand for specificity on its own', () => {
    const s = specificity(100, 250000)!;
    expect(s.judged.notes!.join(' ')).toMatch(/forced-degradation/);
    expect(s.judged.notes!.join(' ')).toMatch(/co-elute/);
  });

  it('fails an interfering placebo', () => {
    const s = specificity(20000, 250000)!;
    expect(s.judged.outcome).toBe('fail');
  });
});

describe('system suitability', () => {
  it('works out tailing, plates and resolution by their formulae', () => {
    const s = suitability({
      retentionTime: 6.2,
      widthAt5: 0.42,
      frontAt5: 0.2,
      widthAtHalf: 0.18,
      neighbourRetention: 7.4,
      neighbourWidthAtHalf: 0.2,
      replicateAreas: [250100, 249800, 250300, 249950, 250050],
    });
    // T = 0.42 / (2 x 0.2) = 1.05
    expect(s.tailing).toBeCloseTo(1.05, 9);
    // N = 5.54 x (6.2 / 0.18)^2
    expect(s.plates).toBeCloseTo(5.54 * (6.2 / 0.18) ** 2, 6);
    // Rs = 1.18 x 1.2 / 0.38
    expect(s.resolution).toBeCloseTo((1.18 * 1.2) / 0.38, 9);
    expect(s.judged).toHaveLength(4);
    expect(s.judged.every((j) => j.outcome === 'pass')).toBe(true);
  });

  it('leaves out what it was not given, rather than filling it in', () => {
    const s = suitability({ replicateAreas: [100, 101, 99] });
    expect(s.tailing).toBeUndefined();
    expect(s.plates).toBeUndefined();
    expect(s.resolution).toBeUndefined();
    expect(s.judged).toHaveLength(1);
    expect(s.judged[0].notes!.join(' ')).toMatch(/Five or six replicate injections/);
  });

  it('fails a tailing peak and a poorly resolved one', () => {
    const s = suitability({
      widthAt5: 1.0,
      frontAt5: 0.2, // T = 2.5
      retentionTime: 5,
      widthAtHalf: 0.5,
      neighbourRetention: 5.3,
      neighbourWidthAtHalf: 0.5, // Rs = 1.18 x 0.3 / 1.0 = 0.354
    });
    expect(s.judged.find((j) => j.label.includes('tailing'))!.outcome).toBe('fail');
    expect(s.judged.find((j) => j.label.includes('resolution'))!.outcome).toBe('fail');
  });
});

describe('the quantitation limit', () => {
  it('refuses to call an unverified estimate a measured limit', () => {
    const q = quantitationLimit(0.42);
    expect(q.judged.outcome).toBe('unjudged');
    expect(q.judged.line).toMatch(/never measured/);
  });

  it('confirms it when samples at that level behave', () => {
    const q = quantitationLimit(0.42, { values: [0.41, 0.43, 0.42, 0.44, 0.40, 0.42], nominal: 0.42 });
    expect(q.judged.outcome).toBe('pass');
    expect(q.measuredRsd).toBeLessThan(10);
    expect(q.judged.line).toMatch(/was confirmed/);
  });

  it('says the working limit is higher when it does not', () => {
    const q = quantitationLimit(0.42, { values: [0.3, 0.55, 0.25, 0.6, 0.35, 0.5], nominal: 0.42 });
    expect(q.judged.outcome).toBe('fail');
    expect(q.judged.line).toMatch(/higher than the line suggests/);
  });
});

describe('the assembled report', () => {
  it('passes only when something was judged and nothing failed', () => {
    const a = accuracy(levels)!;
    const p = precision([{ label: 'Day 1', values: [100.2, 99.8, 100.1, 99.9, 100.0, 100.1] }])!;
    const s = specificity(1200, 250000)!;
    const r = validationReport([a.judged, p.judged, s.judged]);
    expect(r.failed).toBe(0);
    expect(r.valid).toBe(true);
    expect(r.summary).toMatch(/met the criteria the laboratory set/);
  });

  it('will not call a method validated while something is unjudged', () => {
    const a = accuracy(levels)!;
    const r = validationReport([a.judged, quantitationLimit(0.42).judged]);
    expect(r.unjudged).toBe(1);
    expect(r.valid).toBe(false);
    expect(r.summary).toMatch(/not complete/);
  });

  it('says plainly that a failure belongs in the chapter', () => {
    const r = validationReport([specificity(20000, 250000)!.judged]);
    expect(r.valid).toBe(false);
    expect(r.summary).toMatch(/stronger than one that quietly omits them/);
  });

  it('carries the caveat that ICH does not set the numbers', () => {
    const r = validationReport([specificity(1200, 250000)!.judged]);
    expect(r.caveats.join(' ')).toMatch(/it does not fix the numbers/);
    expect(r.caveats.join(' ')).toMatch(/Robustness/);
    expect(r.caveats.join(' ')).toMatch(/placebo injection alone/);
  });

  it('writes a chapter-ready report', () => {
    const a = accuracy(levels)!;
    const text = reportText(validationReport([a.judged]), 'Validation of the HPLC assay');
    expect(text).toContain('Validation of the HPLC assay');
    expect(text).toContain('Accuracy (recovery)');
    expect(text).toContain('PASS');
    expect(text).toContain('Important:');
  });
});

import { emptyValidation, isValidation, reportFor, validationIsEmpty } from '../src/calc/validation';
import { calibration } from '../src/calc/tests';
import { isEmpty, valueText } from '../src/core/records';

describe('a validation kept on an entry', () => {
  const filled = () => {
    const v = emptyValidation();
    v.procedure = 'HPLC assay for sumatriptan in the gel';
    v.levels[0] = { label: '80 %', added: [8, 8, 8], found: [7.98, 8.04, 7.95] };
    v.levels[1] = { label: '100 %', added: [10, 10, 10], found: [10.05, 9.97, 10.02] };
    v.levels[2] = { label: '120 %', added: [12, 12, 12], found: [11.94, 12.08, 12.01] };
    v.precision[0] = { label: 'Day 1', values: [100.2, 99.8, 100.1, 99.9, 100.0, 100.1] };
    v.precision[1] = { label: 'Day 2', values: [101.9, 102.1, 102.0, 101.8, 102.2, 102.0] };
    v.placebo = 1200;
    v.analyte = 250000;
    return v;
  };

  it('starts empty, and knows it', () => {
    const v = emptyValidation();
    expect(isValidation(v)).toBe(true);
    expect(validationIsEmpty(v)).toBe(true);
    expect(isEmpty(v)).toBe(true);
  });

  it('stops being empty as soon as anything is measured', () => {
    const v = emptyValidation();
    v.placebo = 1200;
    expect(validationIsEmpty(v)).toBe(false);
    expect(isEmpty(v)).toBe(false);
  });

  it('stores only measurements, never a computed verdict', () => {
    const v = filled();
    const keys = Object.keys(v);
    expect(keys).not.toContain('report');
    expect(keys).not.toContain('outcome');
    expect(keys).not.toContain('valid');
    expect(JSON.stringify(v)).not.toContain('pass');
  });

  it('works the report out again from what was stored', () => {
    const v = filled();
    const r = reportFor(v, calibration);
    expect(r.rows.length).toBeGreaterThanOrEqual(3);
    expect(r.rows.some((x) => x.label.startsWith('Accuracy'))).toBe(true);
    expect(r.rows.some((x) => x.label.includes('intermediate'))).toBe(true);
    expect(r.rows.some((x) => x.label.startsWith('Specificity'))).toBe(true);
  });

  it('survives the trip a backup takes it on', () => {
    const v = filled();
    const back = JSON.parse(JSON.stringify(v));
    expect(isValidation(back)).toBe(true);
    const a = reportFor(v, calibration);
    const b = reportFor(back, calibration);
    expect(b.summary).toBe(a.summary);
    expect(b.rows.map((x) => x.outcome)).toEqual(a.rows.map((x) => x.outcome));
  });

  it('reads back as the report wherever the app shows a value as text', () => {
    const v = filled();
    const text = valueText({ id: 'f', label: 'Validation', type: 'validation' }, v);
    expect(text).toContain('HPLC assay for sumatriptan');
    expect(text).toContain('Accuracy (recovery)');
    expect(text).toContain('Important:');
  });

  it('will not call a stored validation complete while the limit is unverified', () => {
    const v = filled();
    v.calibration = { concentrations: [2, 5, 10, 20, 40], signals: [5100, 12600, 25200, 50100, 100200] };
    const r = reportFor(v, calibration);
    expect(r.unjudged).toBe(1);
    expect(r.valid).toBe(false);
    const confirmed = { ...v, loq: { values: [0.5, 0.52, 0.49, 0.51, 0.5, 0.5], nominal: 0.5 } };
    const r2 = reportFor(confirmed, calibration);
    expect(r2.unjudged).toBe(0);
  });
});
