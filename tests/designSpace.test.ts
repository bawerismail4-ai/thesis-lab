import { describe, expect, it } from 'vitest';
import { buildLadder, GELATION_SCALE, SPRAY_SCALE, type ScreeningValue } from '../src/calc/preform';
import {
  applyRanges,
  designSpace,
  endOf,
  factorsFor,
  rangesFrom,
  spaceText,
  type FactorOffer,
} from '../src/core/designSpace';
import type { Screen } from '../src/core/observers';
import type { FieldDef, Rec, SectionSchema } from '../src/core/types';

const RULE_DAY = Date.UTC(2026, 4, 2);

const schema = (id: string, name: string): SectionSchema => ({
  id,
  name,
  icon: '*',
  fields: [{ id: 'label', label: 'Study', type: 'text' }],
  titleField: 'label',
  order: 1,
});

const rec = (id: string, title: string): Rec => ({
  id,
  col: 'x',
  data: { label: title },
  updatedAt: 0,
  createdAt: 0,
});

/** A gellan ladder where the rows that pass are the strong ones: a floor. */
function gelLadder(levels: number[], passFrom: number): ScreeningValue {
  const v = buildLadder(
    'Gellan gum',
    levels,
    [{ id: 'gel', label: 'Gel grade', kind: 'grade', scaleId: GELATION_SCALE.id }],
    '% w/v',
  );
  v.scales = [GELATION_SCALE];
  levels.forEach((lv, i) => {
    v.rows[i].obs = { gel: lv >= passFrom ? 3 : 1 };
  });
  v.rule = {
    wording: 'Goes forward only if it reaches grade 3 on simulated nasal fluid',
    clauses: [{ columnId: 'gel', test: 'atLeast', against: 3 }],
    setAt: RULE_DAY,
  };
  return v;
}

/** A spray ladder where the rows that pass are the thin ones: a ceiling. */
function sprayLadder(levels: number[], passTo: number): ScreeningValue {
  const v = buildLadder(
    'Gellan gum',
    levels,
    [{ id: 'spray', label: 'What the pump did', kind: 'grade', scaleId: SPRAY_SCALE.id }],
    '% w/v',
  );
  v.scales = [SPRAY_SCALE];
  levels.forEach((lv, i) => {
    v.rows[i].obs = { spray: lv <= passTo ? 3 : 1 };
  });
  v.rule = {
    wording: 'Goes forward only if it sprays as a cone',
    clauses: [{ columnId: 'spray', test: 'atLeast', against: 3 }],
    setAt: RULE_DAY,
  };
  return v;
}

const screen = (secId: string, secName: string, label: string, value: ScreeningValue): Screen => ({
  schema: schema(secId, secName),
  rec: rec(`r-${secId}`, label),
  field: { id: 'f', label, type: 'screening' } as FieldDef,
  value,
});

const GEL = () => screen('pre-gelation', 'Gelation screening', 'Gellan ladder on nasal fluid', gelLadder([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 0.4));
const SPRAY = () => screen('pre-spray', 'Spray feasibility', 'Spray ladder through the pump', sprayLadder([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 0.7));

describe('reading the design space off the screening', () => {
  it('knows a gelation screen sets the floor and a spray ladder the ceiling', () => {
    expect(endOf(GEL())).toBe('floor');
    expect(endOf(SPRAY())).toBe('ceiling');
  });

  it('takes the overlap, not the generous end of either screen', () => {
    const [f] = designSpace([GEL(), SPRAY()]);
    // Gelation passes 0.4 and up; spray passes up to 0.7. The space is both.
    expect(f.low).toBe(0.4);
    expect(f.high).toBe(0.7);
    expect(f.impossible).toBe(false);
    expect(f.floorFrom?.fieldLabel).toBe('Gellan ladder on nasal fluid');
    expect(f.ceilingFrom?.fieldLabel).toBe('Spray ladder through the pump');
  });

  it('says so plainly when nothing can both set and spray', () => {
    // Nothing gels below 0.7, and nothing sprays above 0.4: no overlap.
    const gel = screen('pre-gelation', 'Gelation screening', 'Gel', gelLadder([0.2, 0.4, 0.7, 0.8], 0.7));
    const spray = screen('pre-spray', 'Spray feasibility', 'Spray', sprayLadder([0.2, 0.4, 0.7, 0.8], 0.4));
    const [f] = designSpace([gel, spray]);
    expect(f.impossible).toBe(true);
    expect(f.line).toMatch(/no range survives/i);
    expect(f.line).toMatch(/cannot both set and spray/);
    // And it is never offered to the design builder.
    expect(factorsFor([f])).toHaveLength(0);
  });

  it('takes the strictest floor when two screens both demand one', () => {
    const soft = screen('pre-gelation', 'Gelation screening', 'Soft', gelLadder([0.2, 0.3, 0.4, 0.5], 0.3));
    const hard = screen('pre-hydration', 'Gellan hydration trials', 'Hard', gelLadder([0.2, 0.3, 0.4, 0.5], 0.4));
    const [f] = designSpace([soft, hard]);
    expect(f.low).toBe(0.4);
  });

  it('will not build a range from a screen with no rule written down', () => {
    const s = GEL();
    delete s.value.rule;
    expect(rangesFrom([s])).toHaveLength(0);
    expect(designSpace([s])).toHaveLength(0);
  });

  it('will not call a single passing level a range', () => {
    const only = screen('pre-gelation', 'Gelation screening', 'One', gelLadder([0.2, 0.3, 0.8], 0.8));
    expect(rangesFrom([only])).toHaveLength(0);
  });

  it('warns when a screen never found its own limit', () => {
    // Everything passed, so the real limit is outside the levels tried.
    const all = screen('pre-gelation', 'Gelation screening', 'All passed', gelLadder([0.4, 0.5, 0.6], 0.4));
    const [f] = designSpace([all]);
    expect(f.caveats.join(' ')).toMatch(/never actually found/);
  });

  it('carries the surrogate warning into the range', () => {
    const s = GEL();
    s.value.columns.push({ id: 'flow', label: 'Flow time', kind: 'number', unit: 's', surrogate: true });
    const [f] = designSpace([s, SPRAY()]);
    expect(f.caveats.join(' ')).toMatch(/visual stand-in/i);
  });

  it('offers the builder a midpoint it did not have to choose by hand', () => {
    const [offer] = factorsFor(designSpace([GEL(), SPRAY()]));
    expect(offer.name).toBe('Gellan gum');
    expect(offer.unit).toBe('% w/v');
    expect(offer.low).toBe(0.4);
    expect(offer.high).toBe(0.7);
    expect(offer.center).toBeCloseTo(0.55, 6);
  });

  it('writes the justification an examiner asks for, with the dates', () => {
    const text = spaceText(designSpace([GEL(), SPRAY()]));
    expect(text).toContain('fixed by experiment rather than taken from the literature');
    expect(text).toContain('2026-05-02');
    expect(text).toContain('Goes forward only if it reaches grade 3');
    expect(text).toContain('Goes forward only if it sprays as a cone');
    expect(text).toMatch(/floor from "Gellan ladder on nasal fluid"/);
  });

  it('says what is missing rather than inventing a range', () => {
    expect(spaceText([])).toMatch(/No factor range can be justified/);
  });
});

describe('taking the screened ranges into a design', () => {
  type F = { id: string; name: string; unit?: string; low: number | null; high: number | null; center?: number | null };
  const offers: FactorOffer[] = [
    { id: 'o1', name: 'Gellan gum', unit: '% w/v', low: 0.4, high: 0.7, center: 0.55 },
    { id: 'o2', name: 'Dodecyl maltoside', unit: '% w/v', low: 0.1, high: 0.3, center: 0.2 },
  ];
  const make = (o: FactorOffer): F => ({
    id: `new-${o.name}`,
    name: o.name,
    unit: o.unit,
    low: o.low,
    high: o.high,
    center: o.center,
  });

  it('fills a factor the student already named, in place', () => {
    const before: F[] = [{ id: 'a', name: 'gellan gum', low: null, high: null }];
    const after = applyRanges<F>(before, offers, 5, make);
    expect(after.updated).toBe(1);
    expect(after.factors[0].id).toBe('a');
    expect(after.factors[0].low).toBe(0.4);
    expect(after.factors[0].high).toBe(0.7);
    // And it is not also added a second time.
    expect(after.factors.filter((f) => /gellan/i.test(f.name))).toHaveLength(1);
  });

  it('leaves a factor the screening says nothing about exactly as it was', () => {
    const before: F[] = [{ id: 'x', name: 'Stirring speed', unit: 'rpm', low: 200, high: 800, center: 500 }];
    const after = applyRanges<F>(before, offers, 5, make);
    expect(after.factors[0]).toEqual(before[0]);
  });

  it('never removes a factor, and never exceeds what the design can hold', () => {
    const before: F[] = [
      { id: 'x', name: 'Stirring speed', low: 200, high: 800 },
      { id: 'y', name: 'Temperature', low: 20, high: 40 },
    ];
    const after = applyRanges<F>(before, offers, 3, make);
    expect(after.factors).toHaveLength(3);
    expect(after.added).toBe(1);
    expect(after.factors.slice(0, 2)).toEqual(before);
  });

  it('does nothing at all when the screening has fixed no range', () => {
    const before: F[] = [{ id: 'x', name: 'Stirring speed', low: 200, high: 800 }];
    const after = applyRanges<F>(before, [], 5, make);
    expect(after).toEqual({ factors: before, updated: 0, added: 0 });
  });
});
