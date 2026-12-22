import { describe, expect, it } from 'vitest';
import {
  countPerMl,
  judgeChallenge,
  microbialLimits,
  microText,
  preservativeTest,
  reductions,
  type Challenge,
  type MicroCriterion,
} from '../src/calc/micro';

const bacteria = (counts: Challenge['counts']): Challenge => ({
  organism: 'Staphylococcus aureus ATCC 6538',
  kind: 'bacterium',
  inoculum: 5e5,
  counts,
});

describe('counting a plate', () => {
  it('works out CFU per millilitre from the dilution and the volume', () => {
    // 120 colonies from a 1:1000 dilution, 1 mL plated = 1.2e5 CFU/mL
    const c = countPerMl({ colonies: 120, dilution: 1000, volumePlated: 1 });
    expect(c.perMl).toBeCloseTo(1.2e5, 6);
    expect(c.log10).toBeCloseTo(Math.log10(1.2e5), 9);
    expect(c.unreliable).toBe(false);
  });

  it('handles a part-millilitre plating', () => {
    // 60 colonies from 0.1 mL of a 1:100 dilution = 60 * 100 / 0.1
    expect(countPerMl({ colonies: 60, dilution: 100, volumePlated: 0.1 }).perMl).toBeCloseTo(60000, 6);
  });

  it('refuses to call an empty plate a count of zero', () => {
    const c = countPerMl({ colonies: 0, dilution: 100, volumePlated: 0.1 });
    expect(c.note).toMatch(/not a count of zero/);
    expect(c.note).toMatch(/1000 CFU\/mL/);
  });

  it('flags a plate too sparse or too crowded to read', () => {
    expect(countPerMl({ colonies: 4, dilution: 10, volumePlated: 1 }).note).toMatch(/below the 25/);
    const crowded = countPerMl({ colonies: 600, dilution: 10, volumePlated: 1 });
    expect(crowded.unreliable).toBe(true);
    expect(crowded.note).toMatch(/probably higher/);
  });

  it('takes a countable range from the method rather than assuming one', () => {
    expect(countPerMl({ colonies: 15, dilution: 10, volumePlated: 1 }, { low: 8, high: 80 }).unreliable).toBe(false);
  });
});

describe('log reductions', () => {
  it('works them out from the inoculum', () => {
    const p = reductions(bacteria([{ day: 7, perMl: 5e2 }]));
    // 5e5 -> 5e2 is exactly 3 logs
    expect(p[0].reduction).toBe(3);
    expect(p[0].atLeast).toBe(false);
  });

  it('never takes the logarithm of nothing', () => {
    const p = reductions(bacteria([{ day: 14, perMl: null, limitOfDetection: 10 }]));
    expect(Number.isFinite(p[0].reduction!)).toBe(true);
    // 5e5 down to below 10 is at least 4.7 logs
    expect(p[0].reduction).toBeCloseTo(Math.log10(5e5) - 1, 2);
    expect(p[0].atLeast).toBe(true);
    expect(p[0].text).toMatch(/AT LEAST/);
    expect(p[0].text).toMatch(/greater than or equal to/);
  });

  it('puts the days in order whatever order they were typed in', () => {
    const p = reductions(bacteria([{ day: 28, perMl: 10 }, { day: 2, perMl: 1e4 }, { day: 14, perMl: 50 }]));
    expect(p.map((x) => x.day)).toEqual([2, 14, 28]);
  });
});

describe('judging against criteria the laboratory supplies', () => {
  const criteria: MicroCriterion[] = [
    { day: 7, kind: 'reduction', logs: 2 },
    { day: 14, kind: 'reduction', logs: 3 },
    { day: 28, kind: 'noIncrease' },
  ];

  it('passes a preservative that works', () => {
    const r = judgeChallenge(
      bacteria([
        { day: 7, perMl: 1e3 },
        { day: 14, perMl: 1e2 },
        { day: 28, perMl: 1e2 },
      ]),
      criteria,
    );
    expect(r.checks.every((c) => c.outcome === 'pass')).toBe(true);
    expect(r.passed).toBe(true);
  });

  it('fails one that does not reduce enough', () => {
    const r = judgeChallenge(bacteria([{ day: 7, perMl: 1e5 }, { day: 14, perMl: 1e4 }, { day: 28, perMl: 1e4 }]), criteria);
    expect(r.checks[0].outcome).toBe('fail');
    expect(r.checks[0].line).toMatch(/NOT met/);
    expect(r.passed).toBe(false);
  });

  it('allows the half-log of slack that "no increase" means', () => {
    // Day 28 up 0.4 log from day 14: still "no increase".
    const ok = judgeChallenge(
      bacteria([{ day: 7, perMl: 1e3 }, { day: 14, perMl: 1e2 }, { day: 28, perMl: 10 ** 2.4 }]),
      criteria,
    );
    expect(ok.checks[2].outcome).toBe('pass');
    // Up 0.6 log: not.
    const bad = judgeChallenge(
      bacteria([{ day: 7, perMl: 1e3 }, { day: 14, perMl: 1e2 }, { day: 28, perMl: 10 ** 2.6 }]),
      criteria,
    );
    expect(bad.checks[2].outcome).toBe('fail');
    expect(bad.checks[2].line).toMatch(/more than the 0.5 log allowed/);
  });

  it('measures "no increase" against the previous point, not the inoculum', () => {
    const r = judgeChallenge(
      bacteria([{ day: 7, perMl: 1e3 }, { day: 14, perMl: 1e2 }, { day: 28, perMl: 1e2 }]),
      criteria,
    );
    expect(r.checks[2].requirement).toMatch(/above day 14/);
  });

  it('calls growth returning after nothing grew a failure, and says why it matters', () => {
    const r = judgeChallenge(
      bacteria([{ day: 7, perMl: 1e3 }, { day: 14, perMl: null }, { day: 28, perMl: 1e3 }]),
      criteria,
    );
    expect(r.checks[2].outcome).toBe('fail');
    expect(r.checks[2].line).toMatch(/preservative was consumed|adapted/);
  });

  it('treats a missing time point as missing, not as a pass', () => {
    const r = judgeChallenge(bacteria([{ day: 7, perMl: 1e3 }]), criteria);
    expect(r.checks.find((c) => c.day === 14)!.outcome).toBe('nodata');
    expect(r.checks.find((c) => c.day === 14)!.line).toMatch(/not a pass/);
    expect(r.passed).toBe(false);
  });

  it('invalidates a test whose inoculum was out of range', () => {
    const r = judgeChallenge({ ...bacteria([{ day: 7, perMl: 10 }]), inoculum: 1e3 }, criteria);
    expect(r.notes.join(' ')).toMatch(/the test is not valid/);
  });

  it('says nothing was judged when no criteria were entered', () => {
    const r = judgeChallenge(bacteria([{ day: 7, perMl: 10 }]), []);
    expect(r.checks).toHaveLength(0);
    expect(r.notes.join(' ')).toMatch(/Copy the criteria/);
  });
});

describe('the whole preservative test', () => {
  const crit = {
    bacterium: [{ day: 14, kind: 'reduction', logs: 2 }, { day: 28, kind: 'noIncrease' }] as MicroCriterion[],
    fungus: [{ day: 14, kind: 'noIncrease' }, { day: 28, kind: 'noIncrease' }] as MicroCriterion[],
  };

  it('applies the bacterial and fungal criteria to the right organisms', () => {
    const r = preservativeTest(
      [
        bacteria([{ day: 14, perMl: 1e3 }, { day: 28, perMl: 1e3 }]),
        {
          organism: 'Candida albicans ATCC 10231',
          kind: 'fungus',
          inoculum: 3e5,
          counts: [{ day: 14, perMl: 2e5 }, { day: 28, perMl: 2e5 }],
        },
      ],
      crit,
    );
    expect(r.organisms[0].checks[0].requirement).toMatch(/2 log reduction/);
    expect(r.organisms[1].checks[0].requirement).toMatch(/no increase/);
    expect(r.passed).toBe(true);
  });

  it('says plainly that a failing preservative belongs in the thesis', () => {
    const r = preservativeTest([bacteria([{ day: 14, perMl: 4e5 }, { day: 28, perMl: 4e5 }])], crit);
    expect(r.passed).toBe(false);
    expect(r.summary).toMatch(/is not a product/);
  });

  it('never claims the criteria came from the app', () => {
    const r = preservativeTest([bacteria([{ day: 14, perMl: 1e3 }])], crit);
    expect(r.caveats.join(' ')).toMatch(/the ones YOU entered/);
    expect(r.caveats.join(' ')).toMatch(/this app does not supply them/);
  });

  it('warns that a low count may be suppression rather than killing', () => {
    const r = preservativeTest([bacteria([{ day: 14, perMl: 1e3 }])], crit);
    expect(r.caveats.join(' ')).toMatch(/neutralisation or recovery/);
  });

  it('writes a results paragraph', () => {
    const r = preservativeTest([bacteria([{ day: 14, perMl: 1e3 }, { day: 28, perMl: 1e3 }])], crit);
    const text = microText(r, 'Preservative efficacy of the optimised gel');
    expect(text).toContain('Preservative efficacy of the optimised gel');
    expect(text).toContain('Staphylococcus aureus');
    expect(text).toContain('Important:');
  });
});

describe('microbial limits', () => {
  it('applies the power-of-ten interpretation rule', () => {
    // A limit of 100 means a maximum acceptable count of 200.
    const r = microbialLimits({ tamc: 150, limits: { tamc: 100 } });
    expect(r.rows[0].outcome).toBe('pass');
    expect(r.rows[0].against).toMatch(/maximum acceptable count 200/);
    expect(microbialLimits({ tamc: 250, limits: { tamc: 100 } }).rows[0].outcome).toBe('fail');
    expect(r.notes.join(' ')).toMatch(/powers of ten/);
  });

  it('fails a specified organism that was found', () => {
    const r = microbialLimits({
      tamc: 10,
      limits: { tamc: 100 },
      specified: [{ organism: 'Pseudomonas aeruginosa', found: true }],
    });
    expect(r.rows.find((x) => x.label.includes('Pseudomonas'))!.outcome).toBe('fail');
    expect(r.passed).toBe(false);
  });

  it('says when no specified organisms were checked at all', () => {
    expect(microbialLimits({ tamc: 10, limits: { tamc: 100 } }).notes.join(' ')).toMatch(/No specified organisms/);
  });

  it('does not judge what was not measured', () => {
    const r = microbialLimits({ limits: {} });
    expect(r.rows.every((x) => x.outcome === 'nodata')).toBe(true);
    expect(r.passed).toBe(false);
  });
});

describe('the baseline "no increase" is measured against', () => {
  const fungus = (counts: Challenge['counts']): Challenge => ({
    organism: 'Candida albicans ATCC 10231',
    kind: 'fungus',
    inoculum: 3e5,
    counts,
  });

  it('uses the inoculum when the criterion falls on the first sampling point', () => {
    const r = judgeChallenge(fungus([{ day: 14, perMl: 2e5 }]), [{ day: 14, kind: 'noIncrease' }]);
    expect(r.checks[0].outcome).toBe('pass');
    expect(r.checks[0].requirement).toMatch(/above the inoculum/);
  });

  it('catches a fungus that grew on the product', () => {
    const r = judgeChallenge(fungus([{ day: 14, perMl: 3e6 }]), [{ day: 14, kind: 'noIncrease' }]);
    expect(r.checks[0].outcome).toBe('fail');
    expect(r.checks[0].line).toMatch(/rose 1 log from the inoculum/);
  });

  it('switches to the previous plate once there is one', () => {
    const r = judgeChallenge(fungus([{ day: 14, perMl: 2e5 }, { day: 28, perMl: 2e5 }]), [
      { day: 14, kind: 'noIncrease' },
      { day: 28, kind: 'noIncrease' },
    ]);
    expect(r.checks[0].requirement).toMatch(/the inoculum/);
    expect(r.checks[1].requirement).toMatch(/day 14/);
  });
});
