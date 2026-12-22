import { describe, expect, it } from 'vitest';
import { draftMethods } from '../src/core/methodsDraft';
import { buildLadder, GELATION_SCALE, type ScreeningValue } from '../src/calc/preform';

const RULE_DAY = Date.UTC(2026, 2, 14);

function screen(withRule = true): ScreeningValue {
  const v = buildLadder(
    'Gellan gum',
    [0.3, 0.4, 0.5, 0.6],
    [
      { id: 'gel', label: 'Gel grade', kind: 'grade', scaleId: GELATION_SCALE.id },
      { id: 'flow', label: 'Flow time', kind: 'number', unit: 's', surrogate: true, surrogateNote: 'timed from a pipette, not a viscometer' },
    ],
    '% w/v',
  );
  v.scales = [GELATION_SCALE];
  v.rows[0].obs = { gel: 1 };
  v.rows[1].obs = { gel: 3 };
  v.rows[2].obs = { gel: 3 };
  v.rows[3].obs = { gel: 4 };
  v.rows[1].photos = [{ fileId: 'p1', name: 'p1.jpg', mime: 'image/jpeg', size: 10 }];
  if (withRule) {
    v.rule = {
      wording: 'Goes forward only if it reaches grade 3 on simulated nasal fluid',
      clauses: [{ columnId: 'gel', test: 'atLeast', against: 3 }],
      setAt: RULE_DAY,
    };
  }
  return v;
}

const draft = (v: ScreeningValue) =>
  draftMethods({ title: 'Gelation screening', screens: [{ label: 'Gellan ladder', value: v }] });

describe('the methods draft describes how the looking was judged', () => {
  it('names the scale and repeats where it came from', () => {
    const part = draft(screen()).parts.find((p) => p.heading === 'Gellan ladder');
    expect(part).toBeDefined();
    expect(part!.body).toContain(GELATION_SCALE.name);
    expect(part!.body).toContain(GELATION_SCALE.provenance);
  });

  it('says the rule was fixed before the observations, and on what date', () => {
    const body = draft(screen()).parts.find((p) => p.heading === 'Gellan ladder')!.body;
    expect(body).toContain('before the observations were made');
    expect(body).toContain('2026-03-14');
    expect(body).toContain('3 of 4 met it and 1 did not');
    expect(body).toContain('rather than omitted');
  });

  it('will not let a visual stand-in read as an instrument reading', () => {
    const body = draft(screen()).parts.find((p) => p.heading === 'Gellan ladder')!.body;
    expect(body).toContain('visual stand-in');
    expect(body).toContain('timed from a pipette, not a viscometer');
  });

  it('counts the photographs, and warns when there are none', () => {
    expect(draft(screen()).parts.find((p) => p.heading === 'Gellan ladder')!.body).toContain(
      '1 of 4 samples was photographed',
    );
    const bare = screen();
    for (const r of bare.rows) delete r.photos;
    expect(draft(bare).notes.join(' ')).toMatch(/no photographs/i);
  });

  it('refuses to dress up a screen that had no rule', () => {
    const d = draft(screen(false));
    expect(d.notes.join(' ')).toMatch(/no written criterion/i);
    const body = d.parts.find((p) => p.heading === 'Gellan ladder')!.body;
    expect(body).not.toMatch(/criterion for going forward was fixed/);
  });
});
