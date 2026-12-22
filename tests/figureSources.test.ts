import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { figureSources } from '../src/core/figureSources';
import type { SectionSchema } from '../src/core/types';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const freshVault = () => new Vault(new ThesisDB(`figs-${++n}`));

const releaseSection: SectionSchema = {
  id: 'release',
  name: 'Release study',
  icon: '📉',
  titleField: 'batch',
  fields: [
    { id: 'batch', label: 'Batch', type: 'text' },
    {
      id: 'profile',
      label: 'Cumulative release',
      type: 'series',
      unit: '%',
      xLabel: 'Time',
      xUnit: 'min',
    },
    { id: 'strength', label: 'Gel strength', type: 'replicates', unit: 'g' },
    { id: 'ph', label: 'pH', type: 'number' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
} as SectionSchema;

async function withRelease() {
  const v = freshVault();
  await v.setup(PASS, IT);
  await v.saveSchema(releaseSection);
  return v;
}

describe('finding the figures the readings can make', () => {
  it('finds nothing in an empty notebook', async () => {
    const v = freshVault();
    await v.setup(PASS, IT);
    expect(figureSources(v)).toHaveLength(0);
  });

  it('turns a time series on each entry into one profile figure with a line each', async () => {
    const v = await withRelease();
    await v.create('release', {
      batch: 'F1',
      profile: [{ t: 0, v: [0, 0, 0] }, { t: 30, v: [41, 43, 42] }, { t: 60, v: [70, 72, 71] }] as never,
    });
    await v.create('release', {
      batch: 'F2',
      profile: [{ t: 0, v: [0, 0, 0] }, { t: 30, v: [57, 59, 58] }, { t: 60, v: [87, 89, 88] }] as never,
    });
    const found = figureSources(v).filter((f) => f.kind === 'profile');
    expect(found).toHaveLength(1);
    expect(found[0]!.series).toHaveLength(2);
    expect(found[0]!.series!.map((s) => s.label)).toEqual(['F1', 'F2']);
    expect(found[0]!.series![0]!.points[1]!.mean).toBeCloseTo(42, 6);
  });

  it('puts the unit on each axis, from the field', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [0] }, { t: 1, v: [5] }] as never });
    const f = figureSources(v).find((x) => x.kind === 'profile')!;
    expect(f.yLabel).toBe('Cumulative release (%)');
    expect(f.xLabel).toBe('Time (min)');
  });

  it('reports the replicate count when every point has the same, and not when they differ', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [1, 2, 3] }, { t: 1, v: [4, 5, 6] }] as never });
    expect(figureSources(v).find((x) => x.kind === 'profile')!.n).toBe(3);

    const v2 = await withRelease();
    await v2.create('release', { batch: 'F1', profile: [{ t: 0, v: [1, 2, 3] }, { t: 1, v: [4, 5] }] as never });
    expect(figureSources(v2).find((x) => x.kind === 'profile')!.n).toBeNull();
  });

  it('compares a replicate field across entries as bars, with the standard deviation', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', strength: [12, 13, 11] as never });
    await v.create('release', { batch: 'F2', strength: [19, 18, 20] as never });
    const bars = figureSources(v).find((x) => x.kind === 'bar' && x.fieldId === 'strength')!;
    expect(bars.bars).toHaveLength(2);
    expect(bars.bars![0]!.mean).toBeCloseTo(12, 6);
    expect(bars.bars![0]!.sd).toBeGreaterThan(0);
    expect(bars.yLabel).toBe('Gel strength (g)');
  });

  it('will not draw a bar chart of one bar, because that is a number not a figure', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', strength: [12, 13, 11] as never });
    expect(figureSources(v).some((x) => x.kind === 'bar')).toBe(false);
  });

  it('compares a plain number across entries, and says there are no error bars', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', ph: 6.2 });
    await v.create('release', { batch: 'F2', ph: 5.8 });
    const bars = figureSources(v).find((x) => x.fieldId === 'ph')!;
    expect(bars.bars!.map((b) => b.mean)).toEqual([6.2, 5.8]);
    expect(bars.suggested.spread).toBe('none');
  });

  it('ignores fields nothing can be plotted from', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', notes: 'it went fine', ph: 6.2 });
    await v.create('release', { batch: 'F2', notes: 'also fine', ph: 5.9 });
    expect(figureSources(v).some((f) => f.fieldId === 'notes')).toBe(false);
    expect(figureSources(v).some((f) => f.fieldId === 'batch')).toBe(false);
  });

  it('skips an entry whose series is too short to be a line', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [0] }, { t: 1, v: [5] }] as never });
    await v.create('release', { batch: 'F2', profile: [{ t: 0, v: [0] }] as never });
    expect(figureSources(v).find((x) => x.kind === 'profile')!.series).toHaveLength(1);
  });

  it('names an entry with no title rather than leaving the legend blank', async () => {
    const v = await withRelease();
    await v.create('release', { profile: [{ t: 0, v: [0] }, { t: 1, v: [5] }] as never });
    expect(figureSources(v).find((x) => x.kind === 'profile')!.series![0]!.label).toBe('Untitled');
  });

  it('gives each figure an id that stays the same across reloads, so a caption stays with it', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [0] }, { t: 1, v: [5] }] as never });
    const first = figureSources(v).map((f) => f.id);
    await v.create('release', { batch: 'F2', profile: [{ t: 0, v: [0] }, { t: 1, v: [7] }] as never });
    expect(figureSources(v).map((f) => f.id)).toEqual(first);
  });

  it('suggests a caption that names what it shows, without inventing conditions', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [0, 0] }, { t: 1, v: [5, 6] }] as never });
    const s = figureSources(v).find((x) => x.kind === 'profile')!.suggested;
    expect(s.what).toContain('Cumulative release');
    expect(s.what).toContain('F1');
    expect(s.conditions).toBeUndefined();
  });
});

describe('captions are kept with the work, not with the device', () => {
  it('go into the settings record, so they are in the backup and the change log', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', profile: [{ t: 0, v: [0] }, { t: 1, v: [5] }] as never });
    const id = figureSources(v)[0]!.id;
    const s = v.settings();
    await v.saveSettings({
      ...s,
      figureCaptions: { [id]: { what: 'Release of sumatriptan', conditions: 'in SNF at 34 °C', n: 3, spread: 'sd' } },
    });
    expect(v.settings().figureCaptions![id]!.conditions).toBe('in SNF at 34 °C');
    expect(v.recentChanges(5).some((c) => /settings/i.test(c.label))).toBe(true);
  });
});

describe('the order entries appear in a figure', () => {
  it('is oldest first, the opposite of how the section lists them on screen', async () => {
    const v = await withRelease();
    await v.create('release', { batch: 'F1', ph: 6.1 });
    await new Promise((r) => setTimeout(r, 2));
    await v.create('release', { batch: 'F2', ph: 6.2 });
    await new Promise((r) => setTimeout(r, 2));
    await v.create('release', { batch: 'F3', ph: 6.3 });
    const bars = figureSources(v).find((f) => f.fieldId === 'ph')!;
    expect(bars.bars!.map((b) => b.label)).toEqual(['F1', 'F2', 'F3']);
    // And the section itself still lists them newest first, unchanged.
    const { sortRecords } = await import('../src/core/records');
    expect(sortRecords(v.list('release'), releaseSection).map((r) => r.data.batch)).toEqual(['F3', 'F2', 'F1']);
  });
});
