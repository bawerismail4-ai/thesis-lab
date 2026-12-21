import { describe, it, expect } from 'vitest';
import {
  PROCEDURE_CHECKS,
  REFERENCE_CHECKS,
  STATUS_WORDS,
  VERIFY_KEY,
  asDraft,
  checksFor,
  contentFingerprint,
  kindOfSection,
  makeVerification,
  outstandingRows,
  standing,
  standingText,
  statusOf,
  totals,
  verifiableSections,
  verificationOf,
  verifiedRows,
} from '../src/core/verify';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const T0 = 1_700_000_000_000;

const library: SectionSchema = {
  id: 'library',
  name: 'Library',
  icon: '📚',
  titleField: 'title',
  order: 1,
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'authors', label: 'Authors', type: 'text' },
    { id: 'journal', label: 'Journal', type: 'text' },
    { id: 'doi', label: 'DOI', type: 'url' },
  ],
};

const methods: SectionSchema = {
  id: 'methods',
  name: 'Methods & protocols',
  icon: '🧪',
  titleField: 'title',
  order: 2,
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'steps', label: 'Steps', type: 'steps' },
  ],
};

const plain: SectionSchema = {
  id: 'notebook',
  name: 'Lab notebook',
  icon: '📓',
  titleField: 'title',
  order: 3,
  fields: [{ id: 'title', label: 'Title', type: 'text' }],
};

const rec = (col: string, id: string, data: Rec['data']): Rec => ({
  id,
  col,
  createdAt: T0,
  updatedAt: T0,
  data,
});

const fakeVault = (schemas: SectionSchema[], recs: Rec[]) =>
  ({
    schemas: () => schemas,
    schema: (id: string) => schemas.find((s) => s.id === id),
    list: (col: string) => recs.filter((r) => r.col === col),
    get: (id: string) => recs.find((r) => r.id === id),
  }) as unknown as Vault;

describe('which entries can be checked', () => {
  it('finds the reference library and the procedures', () => {
    const v = fakeVault([library, methods, plain], []);
    expect(verifiableSections(v).map((s) => [s.schema.id, s.kind])).toEqual([
      ['library', 'reference'],
      ['methods', 'procedure'],
    ]);
  });

  it('catches the starter Methods section, whose steps are plain text', () => {
    const textSteps: SectionSchema = {
      id: 'methods',
      name: 'Methods & protocols',
      icon: '\u{1F9EA}',
      titleField: 'title',
      order: 2,
      fields: [
        { id: 'title', label: 'Title', type: 'text' },
        { id: 'steps', label: 'Steps', type: 'longtext' },
      ],
    };
    const v = fakeVault([textSteps, plain], []);
    expect(verifiableSections(v).map((s) => [s.schema.id, s.kind])).toEqual([['methods', 'procedure']]);
    expect(kindOfSection(v, 'notebook')).toBeNull();
  });

  it('leaves the lab notebook alone', () => {
    expect(kindOfSection(fakeVault([library, plain], []), 'notebook')).toBeNull();
  });

  it('asks the right questions for each kind', () => {
    expect(checksFor('reference')).toBe(REFERENCE_CHECKS);
    expect(checksFor('procedure')).toBe(PROCEDURE_CHECKS);
    expect(REFERENCE_CHECKS[0].text).toMatch(/opened the paper itself/);
  });
});

describe('verifying one entry', () => {
  const paper = () => rec('library', 'p1', { title: 'Gellan nasal gels', authors: 'Smith J', doi: 'https://doi.org/10.1/x' });

  it('starts as a draft', () => {
    expect(statusOf(paper())).toBe('draft');
    expect(verificationOf(paper())).toEqual({ state: 'draft' });
    expect(STATUS_WORDS.draft).toBe('Draft');
  });

  it('refuses to call it verified until every box is ticked', () => {
    expect(makeVerification('reference', paper(), ['opened', 'details'], undefined, T0)).toBeNull();
    expect(makeVerification('reference', paper(), [], undefined, T0)).toBeNull();
  });

  it('verifies it once every box is ticked', () => {
    const v = makeVerification('reference', paper(), REFERENCE_CHECKS.map((c) => c.id), 'checked against the PDF, p. 114', T0);
    expect(v).not.toBeNull();
    expect(v!.state).toBe('verified');
    expect(v!.at).toBe(T0);
    expect(v!.note).toBe('checked against the PDF, p. 114');
    expect(v!.ticks).toEqual(REFERENCE_CHECKS.map((c) => c.id));
  });

  it('reads back as verified', () => {
    const p = paper();
    const v = makeVerification('reference', p, REFERENCE_CHECKS.map((c) => c.id), undefined, T0)!;
    expect(statusOf({ ...p, data: { ...p.data, [VERIFY_KEY]: v as never } })).toBe('verified');
  });

  it('lapses when the entry is edited afterwards', () => {
    const p = paper();
    const v = makeVerification('reference', p, REFERENCE_CHECKS.map((c) => c.id), undefined, T0)!;
    const verified = { ...p, data: { ...p.data, [VERIFY_KEY]: v as never } };
    expect(statusOf(verified)).toBe('verified');
    const edited = { ...verified, data: { ...verified.data, doi: 'https://doi.org/10.1/CHANGED' } };
    expect(statusOf(edited)).toBe('lapsed');
    expect(STATUS_WORDS.lapsed).toMatch(/Changed since/);
  });

  it('does not lapse when only the verification itself is written', () => {
    const p = paper();
    const v = makeVerification('reference', p, REFERENCE_CHECKS.map((c) => c.id), undefined, T0)!;
    // Writing the verification changes rec.data, but not what was checked.
    expect(statusOf({ ...p, updatedAt: T0 + 9999, data: { ...p.data, [VERIFY_KEY]: v as never } })).toBe('verified');
  });

  it('can be put back to a draft', () => {
    const p = paper();
    expect(statusOf({ ...p, data: { ...p.data, [VERIFY_KEY]: asDraft() as never } })).toBe('draft');
  });

  it('ignores a fingerprint that is not there, for entries verified before fingerprints were kept', () => {
    const p = paper();
    expect(statusOf({ ...p, data: { ...p.data, [VERIFY_KEY]: { state: 'verified', at: T0 } as never } })).toBe('verified');
  });
});

describe('the fingerprint of what was checked', () => {
  it('is the same for the same contents, whatever order they were written in', () => {
    const a = rec('library', 'p1', { title: 'x', authors: 'y' });
    const b = rec('library', 'p1', { authors: 'y', title: 'x' });
    expect(contentFingerprint(a)).toBe(contentFingerprint(b));
  });

  it('changes when anything in the entry changes', () => {
    const a = rec('library', 'p1', { title: 'x', year: 2020 });
    const b = rec('library', 'p1', { title: 'x', year: 2021 });
    expect(contentFingerprint(a)).not.toBe(contentFingerprint(b));
  });
});

describe('where the checking stands', () => {
  const verified = (r: Rec, kind: 'reference' | 'procedure' = 'reference') => ({
    ...r,
    data: { ...r.data, [VERIFY_KEY]: makeVerification(kind, r, checksFor(kind).map((c) => c.id), undefined, T0) as never },
  });

  const v = () => {
    const a = rec('library', 'p1', { title: 'Checked paper' });
    const b = rec('library', 'p2', { title: 'Draft paper' });
    const c = verified(rec('library', 'p3', { title: 'Edited after checking' }));
    const edited = { ...c, data: { ...c.data, title: 'Edited after checking (changed)' } };
    const m = verified(rec('methods', 'm1', { title: 'HPLC assay' }), 'procedure');
    return fakeVault([library, methods], [verified(a), b, edited, m]);
  };

  it('counts each section', () => {
    const s = standing(v());
    expect(s[0].schema.id).toBe('library');
    expect({ total: s[0].total, verified: s[0].verified, draft: s[0].draft, lapsed: s[0].lapsed }).toEqual({
      total: 3,
      verified: 1,
      draft: 1,
      lapsed: 1,
    });
    expect(s[1].verified).toBe(1);
  });

  it('puts what lapsed before what is merely a draft', () => {
    const s = standing(v());
    expect(s[0].outstanding.map((o) => o.status)).toEqual(['lapsed', 'draft']);
  });

  it('adds it all up', () => {
    expect(totals(standing(v()))).toEqual({ total: 4, verified: 2, draft: 1, lapsed: 1, percent: 50 });
  });

  it('says where it stands in one sentence', () => {
    expect(standingText(totals(standing(v())))).toBe('2 of 4 checked, 1 still a draft, 1 changed since being checked.');
    expect(standingText({ total: 0, verified: 0, draft: 0, lapsed: 0, percent: 0 })).toMatch(/no references or procedures/);
    expect(standingText({ total: 3, verified: 3, draft: 0, lapsed: 0, percent: 100 })).toMatch(/All 3/);
    expect(standingText({ total: 1, verified: 1, draft: 0, lapsed: 0, percent: 100 })).toBe(
      'The one reference or procedure here has been checked against its source.',
    );
  });

  it('makes the checklist of what is still outstanding', () => {
    expect(outstandingRows(standing(v()))).toEqual([
      ['Library', 'Edited after checking (changed)', 'Changed since it was verified'],
      ['Library', 'Draft paper', 'Draft'],
    ]);
  });

  it('makes the table of what has been checked, and when', () => {
    const rows = verifiedRows(standing(v()), () => '14 Nov 2023');
    expect(rows).toEqual([
      ['Library', 'Checked paper', '14 Nov 2023', ''],
      ['Methods & protocols', 'HPLC assay', '14 Nov 2023', ''],
    ]);
  });

  it('copes with an app that has neither references nor procedures', () => {
    expect(standing(fakeVault([plain], []))).toEqual([]);
    expect(totals([])).toEqual({ total: 0, verified: 0, draft: 0, lapsed: 0, percent: 0 });
  });
});
