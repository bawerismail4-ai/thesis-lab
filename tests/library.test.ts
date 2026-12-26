import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LIBRARY_IDS,
  LIBRARY_GROUP,
  LIBRARY_TOOLS,
  inLibrary,
  isLibraryRoute,
  libraryTabs,
  librarySections,
} from '../src/core/library';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

/** Just enough of a vault to answer schemas(). */
function fake(schemas: SectionSchema[]): Vault {
  return { schemas: () => schemas } as unknown as Vault;
}

const S = (id: string, over: Partial<SectionSchema> = {}): SectionSchema =>
  ({ id, name: id, order: 10, fields: [], ...over }) as SectionSchema;

describe('what belongs to the Library', () => {
  it('takes a section at its menu heading when it has one', () => {
    expect(inLibrary(S('anything', { group: LIBRARY_GROUP }))).toBe(true);
    expect(inLibrary(S('anything', { group: 'Evaluation' }))).toBe(false);
  });

  it('and falls back to the starting list when it has none', () => {
    // This is what makes a notebook created before the Library existed get
    // the new arrangement without anything being migrated or rewritten.
    for (const id of DEFAULT_LIBRARY_IDS) expect(inLibrary(S(id)), id).toBe(true);
    expect(inLibrary(S('batches'))).toBe(false);
  });

  it('so a heading always wins over the starting list', () => {
    // Moving a section out of the Library has to be possible without code,
    // which is the rule the whole app is built on.
    expect(inLibrary(S('materials', { group: 'Bench' }))).toBe(false);
    expect(inLibrary(S('batches', { group: LIBRARY_GROUP }))).toBe(true);
  });

  it('the sections that ship start inside it', () => {
    const ids = DEFAULT_SECTIONS.filter(inLibrary).map((s) => s.id).sort();
    expect(ids).toEqual([...DEFAULT_LIBRARY_IDS].sort());
  });

  it('and every one of them says so outright rather than relying on the fallback', () => {
    for (const id of DEFAULT_LIBRARY_IDS) {
      const s = DEFAULT_SECTIONS.find((x) => x.id === id);
      expect(s, id).toBeTruthy();
      expect(s?.group, `${id} menu heading`).toBe(LIBRARY_GROUP);
    }
  });
});

describe('the Library screen', () => {
  const v = fake([
    S('library', { name: 'References', group: LIBRARY_GROUP }),
    S('materials', { name: 'Materials & inventory', group: LIBRARY_GROUP }),
    S('batches', { name: 'Formulation batches' }),
    S('notebook', { name: 'Lab notebook', group: LIBRARY_GROUP }),
  ]);

  it('lists its own sections and then its tools', () => {
    const tabs = libraryTabs(v);
    expect(tabs.map((t) => t.label)).toEqual([
      'References',
      'Materials & inventory',
      'Lab notebook',
      'Import references',
      'Citations',
      'Submissions desk',
      'The gaps wall',
      'Thesis builder',
      'Chapter readiness',
    ]);
  });

  it('and leaves everything else where it was', () => {
    expect(librarySections(v).map((s) => s.id)).not.toContain('batches');
  });

  it('knows when a screen it is showing is one of its own', () => {
    expect(isLibraryRoute(v, ['library'])).toBe(true);
    expect(isLibraryRoute(v, ['s', 'materials'])).toBe(true);
    expect(isLibraryRoute(v, ['s', 'materials', 'r', 'abc'])).toBe(true);
    expect(isLibraryRoute(v, ['citations'])).toBe(true);
    expect(isLibraryRoute(v, ['thesis'])).toBe(true);
    expect(isLibraryRoute(v, ['readiness'])).toBe(true);
    // and when it is not
    expect(isLibraryRoute(v, ['s', 'batches'])).toBe(false);
    expect(isLibraryRoute(v, ['analysis'])).toBe(false);
    expect(isLibraryRoute(v, [])).toBe(false);
  });

  it('every tool points somewhere the app can actually route to', () => {
    for (const t of LIBRARY_TOOLS) {
      expect(t.href.startsWith('#/'), t.label).toBe(true);
      const route = t.href.slice(2).split('/');
      expect(t.match(route), `${t.label} does not recognise its own address`).toBe(true);
    }
  });

  it('and no two tabs lead to the same place', () => {
    const hrefs = libraryTabs(v).map((t) => t.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});
