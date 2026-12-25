/**
 * Spray content uniformity, against the tiered rule in the FDA nasal spray
 * CMC guidance, section III.F.1(g). The tiering is the part that goes wrong
 * done by hand, so it is the part pinned hardest here.
 */
import { describe, expect, it } from 'vitest';
import {
  containerCount, emptyScu, isScu, judgeScu, layOutTier, positionMean, readings,
  type Determination, type ScuValue,
} from '../src/calc/scu';
import { newId } from '../src/core/id';

/** A value whose determinations are the percentages given. */
function build(beginning: number[], end: number[], tier: 1 | 2 = 1, extra: Determination[] = []): ScuValue {
  const mk = (p: number[], position: 'beginning' | 'end'): Determination[] =>
    p.map((x, i) => ({
      id: newId(), container: `Container ${i + 1}`, position, tier, amount: x,
    }));
  // label claim of 100 makes an amount and a percentage the same number
  return { type: 'scu', labelClaim: 100, determinations: [...mk(beginning, 'beginning'), ...mk(end, 'end'), ...extra] };
}
const ten = (x: number) => Array(10).fill(x);

describe('reading the determinations', () => {
  it('is a percentage of label claim, not a raw amount', () => {
    const v: ScuValue = {
      type: 'scu', labelClaim: 20,
      determinations: [{ id: 'a', position: 'beginning', tier: 1, amount: 19 }],
    };
    expect(readings(v)[0].percent).toBeCloseTo(95);
  });

  it('says nothing at all without a label claim', () => {
    // A percentage of an unknown target is not a small error, it is a
    // meaningless number, so the engine declines to produce one.
    const v: ScuValue = {
      type: 'scu',
      determinations: [{ id: 'a', position: 'beginning', tier: 1, amount: 19 }],
    };
    expect(readings(v)[0].percent).toBeUndefined();
    expect(judgeScu(v).decision).toBe('incomplete');
  });

  it('ignores a blank determination rather than counting it as zero', () => {
    const v = build([100], []);
    v.determinations.push({ id: 'x', position: 'end', tier: 1, amount: null });
    expect(readings(v).filter((r) => r.percent !== undefined)).toHaveLength(1);
  });

  it('averages each position on its own', () => {
    const rs = readings(build([90, 110], [100, 100]));
    expect(positionMean(rs, 'beginning')).toBeCloseTo(100);
    expect(positionMean(rs, 'end')).toBeCloseTo(100);
  });
});

describe('the first tier', () => {
  it('passes a batch that is comfortably inside', () => {
    const o = judgeScu(build(ten(100), ten(100)));
    expect(o.decision).toBe('pass');
    expect(o.tier).toBe(1);
  });

  it('allows two outside the inner band', () => {
    const o = judgeScu(build([79, 121, ...Array(8).fill(100)], ten(100)));
    expect(o.outsideInner).toBe(2);
    expect(o.decision).toBe('pass');
  });

  it('offers a second tier at three, rather than failing', () => {
    // The point of the tier: three is past the allowance but not a failure.
    const o = judgeScu(build([79, 121, 79, ...Array(7).fill(100)], ten(100)));
    expect(o.outsideInner).toBe(3);
    expect(o.decision).toBe('second tier');
    expect(o.next).toMatch(/20 more containers/);
  });

  it('still offers a second tier at six', () => {
    const o = judgeScu(build([...Array(6).fill(121), ...Array(4).fill(100)], ten(100)));
    expect(o.outsideInner).toBe(6);
    expect(o.decision).toBe('second tier');
  });

  it('fails at seven, where retesting is no longer offered', () => {
    const o = judgeScu(build([...Array(7).fill(121), ...Array(3).fill(100)], ten(100)));
    expect(o.outsideInner).toBe(7);
    expect(o.decision).toBe('fail');
  });
});

describe('the condition with no second chance', () => {
  it('fails on ONE determination outside the outer band', () => {
    // Everything else is perfect; one spray at 74 % ends it.
    const o = judgeScu(build([74, ...Array(9).fill(100)], ten(100)));
    expect(o.decision).toBe('fail');
    expect(o.why).toMatch(/75\u2013125/);
    expect(o.next).toMatch(/pump|actuator|angle/);
  });

  it('fails outside the outer band even before the twenty are complete', () => {
    // No amount of further measuring can undo it, so waiting is a lie.
    const o = judgeScu(build([130], []));
    expect(o.counted).toBeLessThan(20);
    expect(o.decision).toBe('fail');
  });

  it('is not rescued by a second tier', () => {
    const v = build(ten(100), ten(100));
    v.determinations.push(
      ...build([130, ...Array(9).fill(100)], ten(100), 2).determinations,
    );
    expect(judgeScu(v).decision).toBe('fail');
  });
});

describe('the means are a condition in their own right', () => {
  it('fails when a mean drifts out, though every determination is inside', () => {
    // Each one sits within 80-120, so the count rule is content; the end mean
    // is 84 %, and that alone fails the batch.
    const o = judgeScu(build(ten(100), ten(84)));
    expect(o.outsideInner).toBe(0);
    expect(o.decision).toBe('fail');
    expect(o.why).toMatch(/end mean/);
  });

  it('names which of the two means missed', () => {
    const o = judgeScu(build(ten(116), ten(100)));
    expect(o.why).toMatch(/beginning mean/);
    expect(o.why).not.toMatch(/end mean/);
  });

  it('reads a beginning-to-end drift as the container emptying unevenly', () => {
    const o = judgeScu(build(ten(116), ten(84)));
    expect(o.decision).toBe('fail');
    expect(o.next).toMatch(/emptying unevenly|settling/);
  });
});

describe('the second tier', () => {
  const tier1 = () => build([79, 121, 79, ...Array(7).fill(100)], ten(100));

  it('is judged over all sixty, not over the new twenty', () => {
    const v = tier1();
    v.determinations.push(...build(ten(100), ten(100), 2).determinations);
    v.determinations.push(...build(ten(100), ten(100), 2, []).determinations.slice(0, 20));
    const o = judgeScu(v);
    expect(o.tier).toBe(2);
    expect(o.expected).toBe(60);
    expect(o.counted).toBe(60);
    expect(o.decision).toBe('pass');
  });

  it('allows six of sixty outside the inner band', () => {
    const v = build([...Array(6).fill(121), ...Array(4).fill(100)], ten(100));
    const more = build(ten(100), ten(100), 2).determinations;
    v.determinations.push(...more, ...build(ten(100), ten(100), 2).determinations);
    const o = judgeScu(v);
    expect(o.outsideInner).toBe(6);
    expect(o.allowedOutside).toBe(6);
    expect(o.decision).toBe('pass');
  });

  it('fails at seven of sixty, with no third tier to go to', () => {
    const v = build([...Array(7).fill(121), ...Array(3).fill(100)], ten(100));
    v.determinations.push(
      ...build(ten(100), ten(100), 2).determinations,
      ...build(ten(100), ten(100), 2).determinations,
    );
    const o = judgeScu(v);
    expect(o.outsideInner).toBe(7);
    expect(o.decision).toBe('fail');
    expect(o.why).not.toMatch(/second tier/);
  });

  it('is incomplete until all sixty are measured', () => {
    const v = tier1();
    v.determinations.push(...build(ten(100), ten(100), 2).determinations);
    const o = judgeScu(v);
    expect(o.counted).toBe(40);
    expect(o.decision).toBe('incomplete');
    expect(o.why).toMatch(/40 of 60/);
  });
});

describe('what it refuses to say', () => {
  it('decides nothing from an empty record', () => {
    const o = judgeScu(emptyScu());
    expect(o.decision).toBe('incomplete');
    expect(o.counted).toBe(0);
  });

  it('decides nothing from nineteen of twenty', () => {
    // Nineteen good ones do not make a pass: the twentieth could be the one.
    const v = build(ten(100), Array(9).fill(100));
    const o = judgeScu(v);
    expect(o.counted).toBe(19);
    expect(o.decision).toBe('incomplete');
    expect(o.why).toMatch(/19 of 20/);
  });

  it('stores no verdict anywhere in the value', () => {
    const v = build(ten(100), ten(100));
    expect(JSON.stringify(v)).not.toMatch(/pass|fail|verdict|decision/i);
    // and the same value judged twice gives the same answer
    expect(judgeScu(v).decision).toBe(judgeScu(structuredClone(v)).decision);
  });

  it('re-decides when a number is corrected', () => {
    const v = build([130, ...Array(9).fill(100)], ten(100));
    expect(judgeScu(v).decision).toBe('fail');
    v.determinations[0].amount = 100;
    expect(judgeScu(v).decision).toBe('pass');
  });
});

describe('laying out the work', () => {
  it('makes ten containers, each sampled at both ends', () => {
    const ds = layOutTier(10);
    expect(ds).toHaveLength(20);
    expect(ds.filter((d) => d.position === 'beginning')).toHaveLength(10);
    expect(ds.filter((d) => d.position === 'end')).toHaveLength(10);
    expect(new Set(ds.map((d) => d.container)).size).toBe(10);
  });

  it('numbers the second tier on from the first', () => {
    const t2 = layOutTier(20, 2, 11);
    expect(t2[0].container).toBe('Container 11');
    expect(t2).toHaveLength(40);
    expect(t2.every((d) => d.tier === 2)).toBe(true);
  });

  it('counts containers per tier', () => {
    const v: ScuValue = { type: 'scu', determinations: [...layOutTier(10, 1, 1), ...layOutTier(20, 2, 11)] };
    expect(containerCount(v, 1)).toBe(10);
    expect(containerCount(v, 2)).toBe(20);
  });

  it('recognises its own value and not another', () => {
    expect(isScu(emptyScu())).toBe(true);
    expect(isScu({ type: 'micro' })).toBe(false);
    expect(isScu(null)).toBe(false);
  });
});

describe('the gate can judge delivered dose uniformity at last', () => {
  it('seeds the uniformity row with the band the guidance gives', async () => {
    const { gateFromCqas } = await import('../src/calc/gate');
    const row = gateFromCqas().rows.find((r) => r.cqa === 'uniformity');
    expect(row).toBeTruthy();
    expect(row!.min).toBe(85);
    expect(row!.max).toBe(115);
    expect(row!.basis).toBe('guideline');
    // and it is honest about what one row can and cannot hold
    expect(row!.source).toMatch(/III\.F\.1\(g\)/);
    expect(row!.source).toMatch(/full tiered test/);
  });

  it('no longer leaves uniformity among the rows with no limit', async () => {
    const { gateFromCqas, hasLimit, unsetLimits, usedChecks } = await import('../src/calc/gate');
    const g = gateFromCqas();
    const without = usedChecks(g).filter((c) => !hasLimit(c)).map((c) => c.cqa);
    expect(without).not.toContain('uniformity');
    expect(without).not.toContain('assay');
    // two of sixteen attributes now arrive with a limit already on them
    expect(unsetLimits(g)).toBe(usedChecks(g).length - 2);
  });

  it('the spray section carries the panel that does the real judging', async () => {
    const { EVALUATION_SECTIONS } = await import('../src/templates/library');
    const spray = EVALUATION_SECTIONS.find((x) => x.id === 'eval-spray')!;
    expect(spray.name).toMatch(/dose uniformity/);
    const f = spray.fields.find((x) => x.type === 'scu');
    expect(f).toBeTruthy();
    expect(f!.help).toMatch(/stores no verdict/);
    // shot weight is a different measurement and must not have been replaced
    expect(spray.fields.some((x) => x.id === 'shotWeight')).toBe(true);
  });
});
