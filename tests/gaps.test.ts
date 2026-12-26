import { describe, expect, it } from 'vitest';
import {
  GAPS_ID,
  OBJECTIVES_ID,
  PRIOR_ID,
  gapLabel,
  gapRows,
  objectiveLabel,
  objectiveRows,
  questions,
  resolveEvidence,
  summary,
  wallRows,
} from '../src/core/gaps';
import { CHAPTER_ONE_SECTIONS } from '../src/templates/chapter-one';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const rec = (id: string, col: string, data: Record<string, unknown>): Rec =>
  ({ id, col, createdAt: 0, updatedAt: 0, data }) as unknown as Rec;

/** Just enough of a vault: the three sections and whatever records a test wants. */
function fake(records: Rec[], extra: SectionSchema[] = []): Vault {
  const schemas = [...CHAPTER_ONE_SECTIONS, ...extra];
  return {
    schemas: () => schemas,
    list: (col: string) => records.filter((r) => r.col === col),
    getVersion: () => 1,
  } as unknown as Vault;
}

const S = (id: string, name: string, fields: string[] = ['a']): SectionSchema =>
  ({ id, name, order: 10, fields: fields.map((f) => ({ id: f, label: f, type: 'text' })) }) as SectionSchema;

describe('the three sections themselves', () => {
  it('are in the Library and carry the ids the wall looks for', () => {
    expect(CHAPTER_ONE_SECTIONS.map((s) => s.id)).toEqual([PRIOR_ID, GAPS_ID, OBJECTIVES_ID]);
    for (const s of CHAPTER_ONE_SECTIONS) expect(s.group).toBe('Library');
  });

  it('point at each other the way the engine reads them', () => {
    const prior = CHAPTER_ONE_SECTIONS.find((s) => s.id === PRIOR_ID)!;
    expect(prior.fields.find((f) => f.id === 'gap')?.linkTo).toBe(GAPS_ID);
    const obj = CHAPTER_ONE_SECTIONS.find((s) => s.id === OBJECTIVES_ID)!;
    expect(obj.fields.find((f) => f.id === 'answers')?.linkTo).toBe(GAPS_ID);
  });

  it('asks every study what it did NOT settle, because that is where gaps come from', () => {
    const prior = CHAPTER_ONE_SECTIONS.find((s) => s.id === PRIOR_ID)!;
    expect(prior.fields.some((f) => f.id === 'unsettled')).toBe(true);
  });

  it('asks where you searched before letting you call something a gap', () => {
    const gaps = CHAPTER_ONE_SECTIONS.find((s) => s.id === GAPS_ID)!;
    expect(gaps.fields.some((f) => f.id === 'searched')).toBe(true);
  });

  it('has no field anywhere for typing whether the chapter is justified', () => {
    // The whole point is that the join is worked out, not asserted. A field
    // to type "yes this is all fine" into would undo it.
    const text = JSON.stringify(CHAPTER_ONE_SECTIONS).toLowerCase();
    expect(text).not.toMatch(/justified\?|is the argument/);
  });
});

describe('joining a gap to its studies and its objectives', () => {
  const v = fake([
    rec('g1', GAPS_ID, { gap: 'No ladder against graded calcium', number: 1, statement: 'Nobody has.' }),
    rec('g2', GAPS_ID, { gap: 'Contradictory gelation times', number: 2 }),
    rec('p1', PRIOR_ID, { study: 'Cao 2009', gap: 'g1' }),
    rec('p2', PRIOR_ID, { study: 'Mahajan 2012', gap: 'g1' }),
    rec('p3', PRIOR_ID, { study: 'A review', gap: '' }),
    rec('o1', OBJECTIVES_ID, { objective: 'To establish the ladder', number: 1, answers: 'g1', sections: ['pre-gellan'] }),
  ]);

  it('gathers the studies that point at each gap', () => {
    const rows = gapRows(v);
    expect(rows.map((r) => r.heading)).toEqual([
      'No ladder against graded calcium',
      'Contradictory gelation times',
    ]);
    expect(rows[0].studies.map((s) => s.id)).toEqual(['p1', 'p2']);
    expect(rows[1].studies).toEqual([]);
  });

  it('gathers the objectives that close each gap', () => {
    const rows = gapRows(v);
    expect(rows[0].objectives.map((o) => o.id)).toEqual(['o1']);
    expect(rows[1].objectives).toEqual([]);
  });

  it('sorts by gap number, and puts the unnumbered last', () => {
    const w = fake([
      rec('a', GAPS_ID, { gap: 'no number' }),
      rec('b', GAPS_ID, { gap: 'second', number: 2 }),
      rec('c', GAPS_ID, { gap: 'first', number: 1 }),
    ]);
    expect(gapRows(w).map((r) => r.heading)).toEqual(['first', 'second', 'no number']);
  });

  it('reads an objective back to the gap it names', () => {
    expect(objectiveRows(v)[0].gap?.id).toBe('g1');
  });

  it('labels things by number when they have one, and by name when they do not', () => {
    expect(gapLabel({ number: 3, heading: 'x' })).toBe('Gap 3 — x');
    expect(gapLabel({ number: null, heading: 'x' })).toBe('x');
    expect(objectiveLabel({ number: 2, text: 'To do' })).toBe('Objective 2 — To do');
    expect(objectiveLabel({ number: null, text: 'To do' })).toBe('To do');
  });
});

describe('resolving the sections an objective says will answer it', () => {
  const v = fake([], [S('pre-gellan', 'Gellan solutions: the ladder')]);

  it('takes a section id', () => {
    expect(resolveEvidence(v, ['pre-gellan'])[0].section?.id).toBe('pre-gellan');
  });

  it('takes the section name too, because people type both', () => {
    expect(resolveEvidence(v, ['Gellan solutions: the ladder'])[0].section?.id).toBe('pre-gellan');
  });

  it('ignores case and surrounding space', () => {
    expect(resolveEvidence(v, ['  PRE-GELLAN '])[0].section?.id).toBe('pre-gellan');
  });

  it('reports one it cannot find rather than dropping it silently', () => {
    const e = resolveEvidence(v, ['pre-nothing']);
    expect(e).toHaveLength(1);
    expect(e[0].section).toBeNull();
    expect(e[0].typed).toBe('pre-nothing');
  });

  it('drops blanks, which is what a trailing comma leaves behind', () => {
    expect(resolveEvidence(v, ['pre-gellan', '', '  '])).toHaveLength(1);
  });
});

describe('counting what a section actually holds', () => {
  it('does not count a record that was opened and never filled in', () => {
    const section = S('pre-gellan', 'Ladder', ['value']);
    const v = fake(
      [
        rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: ['pre-gellan'] }),
        rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
        rec('r1', 'pre-gellan', { value: '' }),
        rec('r2', 'pre-gellan', {}),
      ],
      [section],
    );
    expect(objectiveRows(v)[0].evidence[0].entries).toBe(0);
  });

  it('counts one that holds something', () => {
    const section = S('pre-gellan', 'Ladder', ['value']);
    const v = fake(
      [
        rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: ['pre-gellan'] }),
        rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
        rec('r1', 'pre-gellan', { value: '0.4 %' }),
      ],
      [section],
    );
    expect(objectiveRows(v)[0].evidence[0].entries).toBe(1);
  });

  it('ignores a stray key left by a field that was removed', () => {
    const section = S('pre-gellan', 'Ladder', ['value']);
    const v = fake(
      [
        rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: ['pre-gellan'] }),
        rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
        rec('r1', 'pre-gellan', { somethingDeleted: 'left over' }),
      ],
      [section],
    );
    expect(objectiveRows(v)[0].evidence[0].entries).toBe(0);
  });
});

describe('the questions it raises', () => {
  it('says when a gap has nothing answering it', () => {
    const v = fake([rec('g1', GAPS_ID, { gap: 'open', number: 1 })]);
    const q = questions(v);
    expect(q[0].kind).toBe('gap-unanswered');
    expect(q[0].what).toContain('Gap 1');
  });

  it('says when an objective names no gap', () => {
    const v = fake([rec('o1', OBJECTIVES_ID, { objective: 'To wander', number: 1, sections: ['x'] })]);
    expect(questions(v).some((q) => q.kind === 'objective-unjustified')).toBe(true);
  });

  it('says when a gap has no study behind it', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'claimed', number: 1 }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: [] }),
    ]);
    expect(questions(v).some((q) => q.kind === 'gap-unsupported')).toBe(true);
  });

  it('says when an objective has no number, because every chapter refers back by number', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
      rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', answers: 'g1', sections: [] }),
    ]);
    expect(questions(v).some((q) => q.kind === 'objective-unnumbered')).toBe(true);
  });

  it('names a section that does not exist, rather than treating it as empty', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
      rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: ['typo-here'] }),
    ]);
    const q = questions(v).find((x) => x.kind === 'objective-unevidenced')!;
    expect(q.what).toContain('typo-here');
    expect(q.what).toContain('does not exist');
  });

  it('puts the broken chain before the work still to do', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'unanswered', number: 1 }),
      rec('g2', GAPS_ID, { gap: 'answered', number: 2 }),
      rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
      rec('p2', PRIOR_ID, { study: 's2', gap: 'g2' }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g2', sections: [] }),
    ]);
    const kinds = questions(v).map((q) => q.kind);
    expect(kinds[0]).toBe('gap-unanswered');
    expect(kinds.indexOf('gap-unanswered')).toBeLessThan(kinds.indexOf('objective-unevidenced'));
  });

  it('stays quiet when the chain is whole', () => {
    const section = S('pre-gellan', 'Ladder', ['value']);
    const v = fake(
      [
        rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
        rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
        rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1', sections: ['pre-gellan'] }),
        rec('r1', 'pre-gellan', { value: '0.4' }),
      ],
      [section],
    );
    expect(questions(v)).toEqual([]);
  });

  it('does not nag about empty sections on an objective that was abandoned on purpose', () => {
    const section = S('pre-gellan', 'Ladder', ['value']);
    const v = fake(
      [
        rec('g1', GAPS_ID, { gap: 'g', number: 1 }),
        rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
        rec('o1', OBJECTIVES_ID, {
          objective: 'To x',
          number: 1,
          answers: 'g1',
          sections: ['pre-gellan'],
          status: 'Abandoned, with a reason',
        }),
      ],
      [section],
    );
    expect(questions(v)).toEqual([]);
  });

  it('calls them questions, not errors, in every word it uses', () => {
    const v = fake([rec('g1', GAPS_ID, { gap: 'open', number: 1 })]);
    for (const q of questions(v)) {
      expect(q.why.toLowerCase()).not.toMatch(/\berror\b|\binvalid\b|\bmust not\b/);
      expect(q.goLabel.length).toBeGreaterThan(0);
    }
  });
});

describe('the one-line summary and the report rows', () => {
  it('says nothing is there when nothing is', () => {
    expect(summary(fake([]))).toBe('No gaps or objectives recorded yet.');
  });

  it('counts the gaps, the objectives and what is unanswered', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'a', number: 1 }),
      rec('g2', GAPS_ID, { gap: 'b', number: 2 }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 1, answers: 'g1' }),
    ]);
    const s = summary(v);
    expect(s).toContain('2 gaps');
    expect(s).toContain('1 objective');
    expect(s).toContain('1 unanswered');
  });

  it('spells an unanswered gap out in the report instead of leaving the cell blank', () => {
    const v = fake([rec('g1', GAPS_ID, { gap: 'open', number: 1 })]);
    expect(wallRows(v)[0]).toEqual(['1', 'open', 'none', 'NOT ANSWERED']);
  });

  it('names the objectives that answer one', () => {
    const v = fake([
      rec('g1', GAPS_ID, { gap: 'closed', number: 1 }),
      rec('p1', PRIOR_ID, { study: 's', gap: 'g1' }),
      rec('o1', OBJECTIVES_ID, { objective: 'To x', number: 3, answers: 'g1' }),
    ]);
    expect(wallRows(v)[0]).toEqual(['1', 'closed', '1', 'Objective 3']);
  });
});
