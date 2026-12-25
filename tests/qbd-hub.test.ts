import { describe, expect, it } from 'vitest';
import { DEFAULT_QBD_IDS, QBD_GROUP, QBD_VIEWS, inQbd, isQbdRoute, qbdTabs } from '../src/core/qbd-hub';
import { LIBRARY_GROUP, inLibrary } from '../src/core/library';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

/** Just enough of a vault for the hub, which only ever asks for the schemas. */
function vaultWith(...sections: SectionSchema[]): Vault {
  return { schemas: () => sections } as unknown as Vault;
}

function sec(id: string, group?: string): SectionSchema {
  return { id, name: id, icon: '', description: '', titleField: 't', dateField: 'd', order: 1, fields: [], group };
}

describe('what belongs to Quality by Design', () => {
  it('takes in the sections an older notebook has no heading for', () => {
    for (const id of DEFAULT_QBD_IDS) expect(inQbd(sec(id))).toBe(true);
  });

  it('lets a heading overrule the default list, so a section can be moved out', () => {
    expect(inQbd(sec('qbd', 'Evaluation'))).toBe(false);
    expect(inQbd(sec('anything', QBD_GROUP))).toBe(true);
  });

  it('ignores stray spaces in a heading typed by hand', () => {
    expect(inQbd(sec('x', '  Quality by Design  '))).toBe(true);
  });

  it('does not claim a section the Library already has', () => {
    // Both hubs hide their sections from the main menu. A section in both
    // would be hidden twice and reachable from two strips.
    const both = ['qbd', 'design', 'library', 'materials', 'notebook', 'writing']
      .map((id) => sec(id))
      .filter((s) => inQbd(s) && inLibrary(s));
    expect(both).toEqual([]);
    expect(QBD_GROUP).not.toBe(LIBRARY_GROUP);
  });

  it('grows the strip when the notebook has the sections, and not before', () => {
    // A new notebook does not start with Experimental design or My QbD
    // records: they are in the template library, to be added when wanted. So
    // the strip has to show the three views alone until they exist, and pick
    // them up afterwards without anything being migrated.
    const bare = qbdTabs(vaultWith(sec('batches'), sec('notebook')));
    expect(bare.map((t) => t.label)).toEqual(QBD_VIEWS.map((t) => t.label));

    const design = { ...sec('design'), name: 'Experimental design' };
    const full = qbdTabs(vaultWith(sec('batches'), design, { ...sec('qbd'), name: 'My QbD records' }));
    expect(full.map((t) => t.label)).toEqual([
      ...QBD_VIEWS.map((t) => t.label),
      'My QbD records',
    ]);
    // Experimental design is present in that notebook and is NOT a tab here:
    // it belongs to the DoE chapter now.
    expect(full.find((t) => t.label === 'Experimental design')).toBeUndefined();
  });

  it('shows the strip on the chapter and on its sections, and nowhere else', () => {
    const v = vaultWith(sec('design'), sec('qbd'), sec('batches'));
    expect(isQbdRoute(v, ['qbd'])).toBe(true);
    // "Experimental design" moved to the DoE chapter, where the batches it
    // calls for and the analysis of their results sit beside it. Quality by
    // Design still links to it; it no longer owns it.
    expect(isQbdRoute(v, ['s', 'design'])).toBe(false);
    expect(isQbdRoute(v, ['s', 'qbd'])).toBe(true);
    expect(isQbdRoute(v, ['s', 'batches'])).toBe(false);
    expect(isQbdRoute(v, ['dashboard'])).toBe(false);
  });

  it('gives every tab a distinct address, so none can shadow another', () => {
    const hrefs = qbdTabs(vaultWith(sec('design'), sec('qbd'))).map((t) => t.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('gives the three views of the chapter distinct addresses', () => {
    const hrefs = QBD_VIEWS.map((t) => t.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h).toMatch(/^#\/qbd\?tab=/);
  });

  it('marks only the first view as matching the plain address', () => {
    // All three live at #/qbd, so the strip marks them active from the chosen
    // view, not the path. Only one may claim the path, or two tabs light up.
    const claiming = QBD_VIEWS.filter((t) => t.match(['qbd']));
    expect(claiming.length).toBe(1);
  });
});
