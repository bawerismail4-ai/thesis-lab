import { describe, expect, it } from 'vitest';
import { MEDIA, METHOD_NOTES, STOCK_PLAN } from '../src/templates/uv-method';
import { UV_SOURCES } from '../src/templates/uv-sources';
import { DEFAULT_UV_IDS, UV_GROUP, UV_VIEWS, inUv, isUvRoute, uvTabs } from '../src/core/uv-hub';
import { inQbd } from '../src/core/qbd-hub';
import { inLibrary } from '../src/core/library';
import { planAliquots, evenLevels } from '../src/calc/calibration';
import type { SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

function sec(id: string, group?: string, name = id): SectionSchema {
  return { id, name, icon: '', description: '', titleField: 't', dateField: 'd', order: 1, fields: [], group };
}
function vaultWith(...sections: SectionSchema[]): Vault {
  return { schemas: () => sections } as unknown as Vault;
}

describe('the UV method', () => {
  it('cites nothing that is not in the source list', () => {
    const ids = new Set(UV_SOURCES.map((s) => s.id));
    const bad: string[] = [];
    for (const m of MEDIA) for (const id of m.sources) if (!ids.has(id)) bad.push(`${m.name} -> ${id}`);
    for (const n of METHOD_NOTES) for (const id of n.sources) if (!ids.has(id)) bad.push(`${n.heading} -> ${id}`);
    for (const id of STOCK_PLAN.sources) if (!ids.has(id)) bad.push(`stock plan -> ${id}`);
    expect(bad).toEqual([]);
  });

  it('leaves no medium and no note without a source', () => {
    expect(MEDIA.filter((m) => m.sources.length === 0)).toEqual([]);
    expect(METHOD_NOTES.filter((n) => n.sources.length === 0)).toEqual([]);
  });

  it('gives every source a DOI or an address, or excuses it', () => {
    for (const s of UV_SOURCES) {
      const checkable = !!s.doi || !!s.url;
      const excused = s.kind === 'reasoned' || /Pharmacop/i.test(s.full);
      expect(checkable || excused, `${s.short} cannot be opened or excused`).toBe(true);
    }
  });

  it('explains that the published wavelengths disagree, and why', () => {
    // The point of the whole chapter. A student who finds 282 nm in one
    // paper and 226 in another will assume somebody is wrong.
    const why = METHOD_NOTES.find((n) => n.id === 'two-bands')!;
    expect(why.body).toMatch(/indole/i);
    expect(why.body).toMatch(/two absorption bands/i);
    for (const nm of ['282', '226', '228', '220', '230']) {
      expect(why.body).toContain(nm);
    }
    // And it has to cite all four papers it is reconciling, not just one.
    expect(why.sources.length).toBeGreaterThanOrEqual(4);
  });

  it('argues for the longer band on scatter, and marks that as reasoned', () => {
    const which = METHOD_NOTES.find((n) => n.id === 'which-band')!;
    expect(which.body).toMatch(/scatter/i);
    expect(which.body).toMatch(/gellan/i);
    expect(which.sources).toContain('reasoned-uv');
    expect(which.caution).toMatch(/no paper was found/i);
  });

  it('keeps the literature wavelength apart from the one the student finds', () => {
    // A measured value is data; a copied one is a citation. The media table
    // must never present the second as the first.
    const water = MEDIA.find((m) => m.id === 'water')!;
    expect(water.reported).toMatch(/282 nm/);
    expect(water.caution).toMatch(/two bands/i);
    // Media with nothing published say so rather than borrowing a number.
    const snf = MEDIA.find((m) => m.id === 'snf')!;
    expect(snf.reported).toBeNull();
  });

  it('warns that a sample from a release experiment may be a gel', () => {
    const all = JSON.stringify([...MEDIA, ...METHOD_NOTES]).toLowerCase();
    expect(all).toContain('gel in a cuvette scatters light');
    expect(all).toContain('salt');
  });

  it('includes the placebo as a medium of its own, not a footnote', () => {
    const placebo = MEDIA.find((m) => m.id === 'placebo')!;
    expect(placebo.name).toMatch(/placebo/i);
    expect(placebo.caution).toMatch(/most important scan/i);
    expect(placebo.prepare).toMatch(/leave out only the sumatriptan/i);
  });

  it('says plainly that ICH sets none of the numbers', () => {
    const c = METHOD_NOTES.find((n) => n.id === 'criteria')!;
    expect(c.body).toMatch(/does NOT set numbers/);
    expect(c.body).toMatch(/laborator/i);
  });

  it('starts the planner somewhere that actually works', () => {
    const d = STOCK_PLAN.defaults;
    const plan = planAliquots({
      stockConc: d.stockConc,
      wanted: evenLevels(d.low, d.high, d.levels),
      finalVolume: d.finalVolume,
      smallestPipette: d.smallestPipette,
    });
    expect(plan.length).toBe(d.levels);
    // The defaults must not hand the student a scheme they cannot pipette.
    expect(plan.flatMap((p) => p.warnings)).toEqual([]);
  });
});

describe('what belongs to UV and calibration', () => {
  it('takes in the section an older notebook has no heading for', () => {
    for (const id of DEFAULT_UV_IDS) expect(inUv(sec(id))).toBe(true);
  });

  it('lets a heading overrule the default list', () => {
    expect(inUv(sec('uv', 'Evaluation'))).toBe(false);
    expect(inUv(sec('anything', UV_GROUP))).toBe(true);
    expect(inUv(sec('x', '  UV and calibration  '))).toBe(true);
  });

  it('does not claim a section another hub already has', () => {
    const clash = ['uv', 'qbd', 'design', 'library', 'materials', 'notebook', 'writing']
      .map((id) => sec(id))
      .filter((s) => [inUv(s), inQbd(s), inLibrary(s)].filter(Boolean).length > 1);
    expect(clash).toEqual([]);
  });

  it('grows the strip when the section exists, and not before', () => {
    expect(uvTabs(vaultWith(sec('batches'))).map((t) => t.label)).toEqual(UV_VIEWS.map((t) => t.label));
    const full = uvTabs(vaultWith(sec('uv', undefined, 'Calibration records')));
    expect(full.map((t) => t.label)).toEqual([...UV_VIEWS.map((t) => t.label), 'Calibration records']);
  });

  it('does not name the section the same as the hub, which would read twice', () => {
    // "UV and calibration | UV and calibration" helps nobody.
    const tabs = uvTabs(vaultWith(sec('uv', undefined, 'Calibration records')));
    expect(tabs.filter((t) => t.label === UV_GROUP)).toEqual([]);
  });

  it('shows the strip on the workbench and its section, and nowhere else', () => {
    const v = vaultWith(sec('uv'), sec('batches'));
    expect(isUvRoute(v, ['uv'])).toBe(true);
    expect(isUvRoute(v, ['s', 'uv'])).toBe(true);
    expect(isUvRoute(v, ['s', 'batches'])).toBe(false);
    expect(isUvRoute(v, ['qbd'])).toBe(false);
  });

  it('gives the four views distinct addresses and lets only one claim the path', () => {
    const hrefs = UV_VIEWS.map((t) => t.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h).toMatch(/^#\/uv\?tab=/);
    expect(UV_VIEWS.filter((t) => t.match(['uv'])).length).toBe(1);
  });
});
