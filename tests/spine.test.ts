import { describe, expect, it } from 'vitest';
import { SPINE, chapters, spineStanding, spineSummary, subsections } from '../src/core/spine';
import { templateLibrary } from '../src/templates/library';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const rec = (id: string, col: string, data: Record<string, unknown>): Rec =>
  ({ id, col, createdAt: 0, updatedAt: 0, data }) as unknown as Rec;

function fake(records: Rec[], schemas: SectionSchema[]): Vault {
  return {
    schemas: () => schemas,
    list: (col: string) => records.filter((r) => r.col === col),
    getVersion: () => 1,
  } as unknown as Vault;
}

describe('the spine itself', () => {
  it('has five chapters', () => {
    expect(chapters().map((c) => c.number)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('numbers the review bays 1.1 to 1.8, prior art 1.9 and the gaps 1.10', () => {
    const one = subsections('1');
    expect(one[0].number).toBe('1.1');
    expect(one.find((e) => e.number === '1.9')!.title).toBe('Prior art');
    expect(one.find((e) => e.number === '1.10')!.title).toBe('Gaps in the literature');
  });

  it('lays the discussion out 4.1 to 4.10', () => {
    const four = subsections('4');
    expect(four).toHaveLength(10);
    expect(four[0].number).toBe('4.1');
    expect(four[9].number).toBe('4.10');
  });

  it('gives every subsection a number that belongs to a chapter that exists', () => {
    const nums = new Set(chapters().map((c) => c.number));
    for (const e of SPINE.filter((x) => !x.chapter)) {
      expect(nums.has(e.number.split('.')[0])).toBe(true);
    }
  });

  it('numbers nothing twice', () => {
    const seen = SPINE.map((e) => e.number);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('gives every entry a title and a line saying what belongs in it', () => {
    for (const e of SPINE) {
      expect(e.title.length).toBeGreaterThan(3);
      expect(e.about.length).toBeGreaterThan(10);
    }
  });

  it('only names sections that the app actually ships', () => {
    // A feed that points at nothing would quietly report a subsection as
    // unsupported for ever, and the student would have no way to tell that
    // the fault was in the spine rather than in their notebook.
    const ids = new Set(templateLibrary().map((s) => s.id));
    for (const e of SPINE) {
      for (const f of e.feeds ?? []) expect(ids.has(f), `${e.number} feeds ${f}`).toBe(true);
    }
  });

  it('marks the subsections that can be written from reading alone', () => {
    // The whole of chapters one and two, which is the answer to "what can I
    // be doing tonight".
    expect(subsections('1').every((e) => e.earlyDraft)).toBe(true);
    expect(subsections('2').every((e) => e.earlyDraft)).toBe(true);
    expect(subsections('3').some((e) => e.earlyDraft)).toBe(false);
  });

  it('sends 4.9 at the gaps and the objectives, because that is the subsection that answers them', () => {
    const e = SPINE.find((x) => x.number === '4.9')!;
    expect(e.feeds).toContain('lit-objectives');
    expect(e.feeds).toContain('lit-gaps');
  });
});

describe('where each part of the spine stands', () => {
  const schemas = templateLibrary();

  it('counts a subsection as drafted when its own number has a draft', () => {
    const v = fake([rec('w1', 'writing', { number: '1.3', draft: 'Sumatriptan is...' })], schemas);
    const row = spineStanding(v).find((r) => r.entry.number === '1.3')!;
    expect(row.drafted).toBe(true);
  });

  it('and when the whole chapter has one, because that is how people draft', () => {
    const v = fake([rec('w1', 'writing', { number: 2, draft: 'Materials and methods...' })], schemas);
    const rows = spineStanding(v).filter((r) => r.entry.number.startsWith('2.'));
    expect(rows.every((r) => r.drafted)).toBe(true);
  });

  it('does not count a chapter record with a number and no words in it', () => {
    const v = fake([rec('w1', 'writing', { number: 2, draft: '   ' })], schemas);
    expect(spineStanding(v).filter((r) => r.drafted)).toEqual([]);
  });

  it('reports a feed as empty rather than as absent when the section is there', () => {
    const v = fake([], schemas);
    const row = spineStanding(v).find((r) => r.entry.number === '1.9')!;
    expect(row.missingFeeds).toEqual([]);
    expect(row.feeds[0].entries).toBe(0);
  });

  it('reports a feed whose section has been deleted, instead of ignoring it', () => {
    const without = schemas.filter((s) => s.id !== 'lit-prior');
    const v = fake([], without);
    const row = spineStanding(v).find((r) => r.entry.number === '1.9')!;
    expect(row.missingFeeds).toEqual(['lit-prior']);
  });

  it('counts the entries a feed holds', () => {
    const v = fake(
      [rec('a', 'lit-prior', { study: 'Cao 2009' }), rec('b', 'lit-prior', { study: 'Mahajan' })],
      schemas,
    );
    const row = spineStanding(v).find((r) => r.entry.number === '1.9')!;
    expect(row.feeds[0].entries).toBe(2);
  });

  it('summarises what is drafted and what could be written tonight', () => {
    const v = fake([], schemas);
    const line = spineSummary(v);
    expect(line).toContain('0 of');
    expect(line).toContain('could be written now');
  });
});
