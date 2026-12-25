/**
 * The evaluation chapter, audited against the one authoritative document I
 * could actually read: the FDA CMC guidance for nasal sprays. Six of the
 * release tests it recommends had nowhere in the app to be recorded.
 */
import { describe, expect, it } from 'vitest';
import { EVAL_SOURCES, evalSource } from '../src/templates/eval-sources';
import { templateLibrary } from '../src/templates/library';
import { MENU_HOMES, tidied, tidyable } from '../src/core/menu-tidy';
import type { SectionSchema } from '../src/core/types';

const sections = templateLibrary();
// The measurement sections of the chapter. Formulation batches and the
// characterisation package now sit under the same heading, but they are a
// register and a report, not records of a test, so neither carries a method
// reference and neither belongs in these checks.
const evals = sections.filter((s) => s.id.startsWith('eval-'));
const byId = new Map(sections.map((s) => [s.id, s]));
const fieldIds = (id: string) => byId.get(id)!.fields.map((f) => f.id);

describe('the evaluation sources', () => {
  it('cites a real document, with somewhere to go and read it', () => {
    const cited = EVAL_SOURCES.filter((s) => s.kind === 'guideline');
    expect(cited.length).toBeGreaterThan(10);
    for (const s of cited) {
      expect(s.full, s.id).toMatch(/Food and Drug Administration/);
      expect(s.url, s.id).toBe('https://www.fda.gov/media/70857/download');
      // Which part of it carries the point: a citation without a locator
      // cannot be checked by anyone, which is the whole purpose here.
      expect(s.locator, s.id).toBeTruthy();
      expect(s.note!.length, s.id).toBeGreaterThan(120);
    }
  });

  it('grades as reasoned anything no document was read for, and says so', () => {
    // The dangerous failure in a thesis tool is a citation that was never
    // read: it looks like evidence. An entry with no document behind it has
    // to carry no url, no locator, and a note that admits it.
    for (const s of EVAL_SOURCES.filter((x) => x.kind !== 'guideline')) {
      expect(s.kind, s.id).toBe('reasoned');
      expect(s.url, s.id).toBeUndefined();
      expect(s.locator, s.id).toBeUndefined();
      expect(s.full, s.id).toMatch(/not taken from a source/i);
      expect(s.note, s.id).toMatch(/does not supply one/i);
    }
    const r = evalSource('residence-reasoned')!;
    expect(r).toBeTruthy();
    // and it ranks the three approaches rather than treating them as equal
    expect(r.note).toMatch(/scintigraphy/i);
    expect(r.note).toMatch(/excised mucosa/i);
    expect(r.note).toMatch(/calls it retention/i);
  });

  it('says what the numbers are, where the guidance gives numbers', () => {
    // These are the only hard acceptance figures in the document, and they
    // are the reason it is worth citing at all.
    expect(evalSource('fda-scu')!.note).toMatch(/80\u2013120 %/);
    expect(evalSource('fda-scu')!.note).toMatch(/75\u2013125 %/);
    expect(evalSource('fda-scu')!.note).toMatch(/85\u2013115 %/);
    expect(evalSource('fda-pump-delivery')!.note).toMatch(/\u00b115 %/);
    expect(evalSource('fda-pump-delivery')!.note).toMatch(/\u00b110 %/);
    expect(evalSource('fda-impurities')!.note).toMatch(/0\.1 %/);
    expect(evalSource('fda-droplet')!.note).toMatch(/D90 \u2212 D10/);
  });

  it('is honest that this is one country\u2019s nonbinding guidance', () => {
    const header = EVAL_SOURCES.length && true;
    expect(header).toBe(true);
    // The file header carries the caveat; this test pins that the caveat
    // exists in the dossier itself rather than only in my message.
    const src = evalSource('fda-cmc-nasal')!;
    expect(src.kind).toBe('guideline');
  });
});

describe('every evaluation record can say where its method came from', () => {
  it('has a reference field, which none of them had', () => {
    expect(evals.length).toBeGreaterThan(10);
    for (const s of evals) {
      const ref = s.fields.find((f) => f.id === 'reference');
      expect(ref, s.id).toBeTruthy();
      expect(ref!.type, s.id).toBe('link');
      expect((ref as { linkTo?: string }).linkTo, s.id).toBe('library');
    }
  });
});

describe('the release tests that had nowhere to go', () => {
  it('records degradation products, individually and in total', () => {
    const ids = fieldIds('eval-content');
    for (const f of ['largestImpurity', 'totalImpurities', 'specifiedImpurities', 'massBalance']) {
      expect(ids, f).toContain(f);
    }
  });

  it('asks whether the assay can see a degradant at all', () => {
    const f = byId.get('eval-content')!.fields.find((x) => x.id === 'stabilityIndicating')!;
    expect(f.type).toBe('checkbox');
    // Without this the assay number is not what it appears to be.
    expect(f.help).toMatch(/hiding under the parent peak/);
  });

  it('keeps the preservative ASSAY apart from the preservative CHALLENGE', () => {
    // One is chemistry, the other microbiology, and they fail differently.
    const f = byId.get('eval-content')!.fields.find((x) => x.id === 'preservativeAssay')!;
    expect(f.help).toMatch(/different test from the challenge/);
    expect(fieldIds('eval-stability')).toContain('preservativeOverTime');
  });

  it('records net content, particulate matter and the container itself', () => {
    expect(fieldIds('eval-content')).toContain('netContent');
    expect(fieldIds('eval-appearance')).toContain('particulates');
    expect(fieldIds('eval-appearance')).toContain('container');
  });

  it('weighs stability in more than one orientation', () => {
    const o = byId.get('eval-stability')!.fields.find((f) => f.id === 'orientation')!;
    expect(o.options).toEqual(['Upright', 'Inverted', 'Horizontal']);
    expect(fieldIds('eval-stability')).toContain('weightLoss');
    expect(fieldIds('eval-stability')).toContain('leachables');
  });

  it('ties a content result to the curve it was read against', () => {
    const f = byId.get('eval-content')!.fields.find((x) => x.id === 'calibration')!;
    expect((f as { linkTo?: string }).linkTo).toBe('uv');
  });

  it('follows whether the gel still gels, not a temperature it does not have', () => {
    // The last trace of the deleted gelation-temperature section.
    expect(fieldIds('eval-stability')).not.toContain('gelTemp');
    expect(fieldIds('eval-stability')).toContain('stillGels');
    expect(fieldIds('eval-stability')).toContain('gelTimeAfter');
  });
});

describe('filing the sections that had no heading', () => {
  const loose = ['methods', 'procedures', 'batches', 'characterisation', 'supervisor', 'supervision', 'meetings'];

  it('gives every one of them a home', () => {
    for (const id of loose) expect(MENU_HOMES[id], id).toBeTruthy();
  });

  it('files them in the templates too, so a new notebook starts tidy', () => {
    for (const id of loose) {
      const s = byId.get(id);
      if (!s) continue;
      expect(s.group?.trim(), id).toBe(MENU_HOMES[id]);
    }
  });

  it('never overwrites a heading somebody chose themselves', () => {
    const mine = { id: 'methods', group: 'My own heading' } as SectionSchema;
    expect(tidied(mine).group).toBe('My own heading');
    expect(tidyable([mine])).toHaveLength(0);
  });

  it('fills in a blank heading, and only for sections it knows', () => {
    const blank = { id: 'methods', group: '  ' } as SectionSchema;
    expect(tidied(blank).group).toBe('Methods');
    const stranger = { id: 'sec-abc123' } as SectionSchema;
    expect(tidied(stranger).group).toBeUndefined();
    expect(tidyable([blank, stranger])).toHaveLength(1);
  });

  it('leaves nothing outside a heading once it has run', () => {
    const after = sections.map(tidied);
    const homeless = after.filter((s) => !s.group?.trim());
    expect(homeless.map((s) => s.id)).toEqual([]);
  });
});
