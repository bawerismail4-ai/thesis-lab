import { describe, expect, it } from 'vitest';
import {
  BUDGET,
  FORMAT_RULES,
  PRELIM_PAGES,
  SUBMISSION_ID,
  WORDS_PER_PAGE,
  budgetStanding,
  formatField,
  formatStanding,
  prelimField,
  prelimStanding,
  submissionRecord,
  submissionSummary,
  totalPages,
} from '../src/core/submission';
import { SUBMISSION_SECTION } from '../src/templates/submission-section';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import type { Rec } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const rec = (id: string, col: string, data: Record<string, unknown>): Rec =>
  ({ id, col, createdAt: 0, updatedAt: 0, data }) as unknown as Rec;

const fake = (records: Rec[]): Vault =>
  ({
    schemas: () => [SUBMISSION_SECTION],
    list: (col: string) => records.filter((r) => r.col === col),
    getVersion: () => 1,
  }) as unknown as Vault;

describe('the lists themselves', () => {
  it('puts the preliminary pages in the order they are bound', () => {
    expect(PRELIM_PAGES[0].id).toBe('title');
    expect(PRELIM_PAGES.map((p) => p.id)).toContain('abstract');
    expect(PRELIM_PAGES.map((p) => p.id)).toContain('abbreviations');
  });

  it('marks the ones that can only be finished last', () => {
    const last = PRELIM_PAGES.filter((p) => p.last).map((p) => p.id);
    // All four depend on the final text or the final page numbers.
    expect(last).toEqual(['abstract', 'contents', 'tables', 'figures']);
  });

  it('tells you what goes wrong with each page, not just what it is', () => {
    for (const p of PRELIM_PAGES) {
      expect(p.about.length).toBeGreaterThan(10);
      expect(p.watch.length).toBeGreaterThan(20);
    }
  });

  it('never states a university rule as fact, only as what is common', () => {
    // The app has not read anybody's handbook. Saying "margins are 3 cm"
    // would be a confident statement about something it cannot know.
    for (const r of FORMAT_RULES) {
      expect(r.common.length).toBeGreaterThan(3);
      expect(r.why.length).toBeGreaterThan(10);
    }
    const help = JSON.stringify(SUBMISSION_SECTION.fields.filter((f) => f.id.startsWith('fmt-')));
    expect(help).toContain('the app has not read it');
  });

  it('budgets the whole thesis and no more', () => {
    const total = BUDGET.reduce((a, b) => a + b.share, 0);
    expect(total).toBeCloseTo(1, 2);
  });

  it('gives results the largest share and conclusions the smallest', () => {
    const sorted = [...BUDGET].sort((a, b) => b.share - a.share);
    expect(sorted[0].chapter).toBe('3');
    expect(sorted[sorted.length - 1].chapter).toBe('5');
  });
});

describe('the section it stores into', () => {
  it('ships in a fresh notebook, so the checklist is there before it is needed', () => {
    expect(DEFAULT_SECTIONS.some((s) => s.id === SUBMISSION_ID)).toBe(true);
  });

  it('has one field per preliminary page and one per format rule', () => {
    const ids = new Set(SUBMISSION_SECTION.fields.map((f) => f.id));
    for (const p of PRELIM_PAGES) expect(ids.has(prelimField(p.id)), p.id).toBe(true);
    for (const r of FORMAT_RULES) expect(ids.has(formatField(r.id)), r.id).toBe(true);
  });

  it('is an ordinary editable section, so a university can have a twelfth page', () => {
    expect(SUBMISSION_SECTION.group).toBe('Library');
    for (const p of PRELIM_PAGES) {
      const f = SUBMISSION_SECTION.fields.find((x) => x.id === prelimField(p.id))!;
      expect(f.type).toBe('checkbox');
    }
  });

  it('asks for the ethics reference and the similarity check, which stop a submission dead', () => {
    const ids = SUBMISSION_SECTION.fields.map((f) => f.id);
    expect(ids).toContain('ethics');
    expect(ids).toContain('similarity');
  });
});

describe('reading the desk', () => {
  it('says there is no record when there is none', () => {
    expect(submissionRecord(fake([]))).toBeNull();
    expect(totalPages(fake([]))).toBeNull();
  });

  it('reads the ticks off the record', () => {
    const v = fake([rec('s1', SUBMISSION_ID, { [prelimField('title')]: true })]);
    const rows = prelimStanding(v);
    expect(rows.find((r) => r.page.id === 'title')!.done).toBe(true);
    expect(rows.find((r) => r.page.id === 'abstract')!.done).toBe(false);
  });

  it('reads the format rules you wrote in, and reports the ones you did not', () => {
    const v = fake([rec('s1', SUBMISSION_ID, { [formatField('font')]: ' Times New Roman 12 ' })]);
    const rows = formatStanding(v);
    expect(rows.find((r) => r.rule.id === 'font')!.set).toBe('Times New Roman 12');
    expect(rows.find((r) => r.rule.id === 'margins')!.set).toBe('');
  });

  it('refuses a page target that is not a usable number', () => {
    expect(totalPages(fake([rec('s1', SUBMISSION_ID, { totalPages: 0 })]))).toBeNull();
    expect(totalPages(fake([rec('s1', SUBMISSION_ID, { totalPages: -4 })]))).toBeNull();
    expect(totalPages(fake([rec('s1', SUBMISSION_ID, { totalPages: '120' })]))).toBeNull();
    expect(totalPages(fake([rec('s1', SUBMISSION_ID, { totalPages: 120 })]))).toBe(120);
  });
});

describe('the page budget', () => {
  it('gives no targets at all when no total is set, rather than inventing one', () => {
    const rows = budgetStanding(fake([]), null);
    expect(rows.every((r) => r.target === null)).toBe(true);
  });

  it('turns a total into pages per chapter', () => {
    const rows = budgetStanding(fake([]), 100);
    expect(rows.find((r) => r.line.chapter === '3')!.target).toBe(30);
    expect(rows.find((r) => r.line.chapter === '5')!.target).toBe(6);
  });

  it('estimates drafted pages from the words actually written', () => {
    const words = Array(WORDS_PER_PAGE * 4).fill('word').join(' ');
    const v = fake([rec('w1', 'writing', { number: 3, draft: words })]);
    expect(budgetStanding(v, 100).find((r) => r.line.chapter === '3')!.drafted).toBe(4);
  });

  it('adds up several drafts that belong to the same chapter', () => {
    const words = Array(WORDS_PER_PAGE).fill('word').join(' ');
    const v = fake([
      rec('w1', 'writing', { number: '3.1', draft: words }),
      rec('w2', 'writing', { number: '3.2', draft: words }),
    ]);
    expect(budgetStanding(v, 100).find((r) => r.line.chapter === '3')!.drafted).toBe(2);
  });

  it('says nothing is drafted rather than zero pages, which read differently', () => {
    const rows = budgetStanding(fake([]), 100);
    expect(rows.every((r) => r.drafted === null)).toBe(true);
  });

  it('never reports a chapter with words in it as nothing', () => {
    const v = fake([rec('w1', 'writing', { number: 5, draft: 'Three words only' })]);
    expect(budgetStanding(v, 100).find((r) => r.line.chapter === '5')!.drafted).toBe(1);
  });
});

describe('the one-line summary', () => {
  it('counts both the pages and the rules', () => {
    const v = fake([
      rec('s1', SUBMISSION_ID, { [prelimField('title')]: true, [formatField('font')]: 'Times 12' }),
    ]);
    const s = submissionSummary(v);
    expect(s).toContain(`1 of ${PRELIM_PAGES.length} preliminary pages`);
    expect(s).toContain(`1 of ${FORMAT_RULES.length} format rules`);
  });
});
