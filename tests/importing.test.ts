import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { readTable } from '../src/calc/table';
import {
  INSTRUMENTS,
  fits,
  guessMapping,
  instrumentById,
  nameScore,
  normalizeName,
  targetLabel,
  type Mapping,
} from '../src/core/instruments';
import { applyImport, asDate, planImport, provenance, SOURCE_KEY } from '../src/core/importing';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import type { SectionSchema } from '../src/core/types';

const RELEASE: SectionSchema = {
  id: 'eval-release',
  name: 'In vitro release',
  icon: '📉',
  titleField: 'batchLabel',
  order: 1,
  fields: [
    { id: 'batchLabel', label: 'Sample', type: 'text' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'profile', label: 'Cumulative release', type: 'series', xLabel: 'Time', xUnit: 'h', unit: '% released' },
    { id: 'medium', label: 'Release medium', type: 'text' },
    { id: 'volume', label: 'Medium volume', type: 'number', unit: 'mL' },
    { id: 'notes', label: 'Notes', type: 'longtext' },
  ],
};

const PH: SectionSchema = {
  id: 'eval-ph',
  name: 'pH',
  icon: '🧪',
  titleField: 'sample',
  order: 2,
  fields: [
    { id: 'sample', label: 'Sample', type: 'text' },
    { id: 'ph', label: 'pH', type: 'number' },
    { id: 'temp', label: 'Temperature', type: 'number', unit: '°C' },
  ],
};

describe('matching column names to fields', () => {
  it('ignores case, brackets and punctuation', () => {
    expect(normalizeName('Medium volume (mL)')).toBe('medium volume');
    expect(normalizeName('RT [min]')).toBe('rt');
  });
  it('scores an exact name highest', () => {
    const f = RELEASE.fields[4];
    expect(nameScore('Medium volume', f)).toBe(100);
    expect(nameScore('Medium volume (mL)', f)).toBe(100);
    expect(nameScore('Release medium', f)).toBeLessThan(100);
    expect(nameScore('Operator', f)).toBe(0);
  });
});

describe('guessing what each column is', () => {
  it('finds the time column and the replicate columns of a release file', () => {
    const t = readTable('Time (h)\tVessel 1\tVessel 2\tVessel 3\n0.5\t12.4\t11.9\t13.0\n1\t24.8\t23.7\t25.1');
    const m = guessMapping({ header: t.header, body: t.body, schema: RELEASE, instrument: instrumentById('dissolution') });
    expect(m[0]).toEqual({ kind: 'time', field: 'profile' });
    expect(m.slice(1)).toEqual([
      { kind: 'value', field: 'profile' },
      { kind: 'value', field: 'profile' },
      { kind: 'value', field: 'profile' },
    ]);
  });

  it('finds the column that names the entry in an HPLC sequence', () => {
    const t = readTable('Sample Name,RT (min),Area,Amount\nF3-1,3.42,120345,19.8\nF3-2,3.41,119002,19.6');
    const m = guessMapping({ header: t.header, body: t.body, schema: PH, instrument: instrumentById('hplc') });
    expect(m[0]).toEqual({ kind: 'title' });
  });

  it('matches a column to a field of the section by name', () => {
    const t = readTable('Sample,pH,Temperature\nF1,6.42,25.1\nF2,6.38,25.0');
    const m = guessMapping({ header: t.header, body: t.body, schema: PH, instrument: instrumentById('ph') });
    expect(m[0]).toEqual({ kind: 'title' });
    expect(m[1]).toEqual({ kind: 'field', field: 'ph' });
    expect(m[2]).toEqual({ kind: 'field', field: 'temp' });
  });

  it('never maps two columns onto the same field', () => {
    const t = readTable('pH,pH\n6.4,6.5\n6.3,6.6');
    const m = guessMapping({ header: t.header, body: t.body, schema: PH });
    const fields = m.filter((x) => x.kind === 'field').map((x) => (x as { field: string }).field);
    expect(new Set(fields).size).toBe(fields.length);
  });

  it('says in words what each column will do', () => {
    expect(targetLabel({ kind: 'ignore' }, RELEASE)).toMatch(/Skip/);
    expect(targetLabel({ kind: 'title' }, RELEASE)).toMatch(/Names the entry/);
    expect(targetLabel({ kind: 'time', field: 'profile' }, RELEASE)).toMatch(/Time \(h\)/);
    expect(targetLabel({ kind: 'value', field: 'profile' }, RELEASE)).toMatch(/% released/);
    expect(targetLabel({ kind: 'field', field: 'volume' }, RELEASE)).toBe('Medium volume');
  });

  it('every instrument has a name and an explanation', () => {
    for (const i of INSTRUMENTS) {
      expect(i.name.length).toBeGreaterThan(2);
      expect(i.blurb.length).toBeGreaterThan(20);
    }
  });
});

describe('remembering a mapping', () => {
  const saved = {
    instrument: 'dissolution',
    section: 'eval-release',
    header: ['Time (h)', 'Vessel 1'],
    mapping: [{ kind: 'time' as const, field: 'profile' }, { kind: 'value' as const, field: 'profile' }],
    savedAt: 1,
  };
  it('fits the same file again, whatever the capitals', () => {
    expect(fits(saved, ['Time (h)', 'Vessel 1'])).toBe(true);
    expect(fits(saved, ['TIME (h)', 'vessel 1'])).toBe(true);
  });
  it('does not fit a different file', () => {
    expect(fits(saved, ['Time (h)', 'Vessel 1', 'Vessel 2'])).toBe(false);
    expect(fits(saved, ['Time', 'Force'])).toBe(false);
    expect(fits(undefined, ['Time (h)'])).toBe(false);
  });
});

describe('planning what will be saved', () => {
  const release = readTable(
    ['Time (h),Vessel 1,Vessel 2,Vessel 3', '0,0,0,0', '0.5,12.4,11.9,13.0', '1,24.8,n.d.,25.1', '2,41.0,40.2,42.6'].join('\n'),
  );
  const mapping: Mapping = [
    { kind: 'time', field: 'profile' },
    { kind: 'value', field: 'profile' },
    { kind: 'value', field: 'profile' },
    { kind: 'value', field: 'profile' },
  ];

  it('builds one entry with a measurement table', () => {
    const plan = planImport({ header: release.header, body: release.body, mapping, schema: RELEASE, fallbackTitle: 'F3' });
    expect(plan.entries).toHaveLength(1);
    const e = plan.entries[0];
    expect(e.title).toBe('F3');
    expect(e.series.profile).toHaveLength(4);
    expect(e.series.profile[1]).toEqual({ t: 0.5, v: [12.4, 11.9, 13.0] });
  });

  it('keeps a missing reading missing, never zero', () => {
    const plan = planImport({ header: release.header, body: release.body, mapping, schema: RELEASE });
    expect(plan.entries[0].series.profile[2].v).toEqual([24.8, null, 25.1]);
    expect(plan.readings).toBe(11);
  });

  it('splits rows into one entry per sample name', () => {
    const t = readTable(
      ['Sample,Time (h),Released', 'F1,0.5,10', 'F1,1,20', 'F2,0.5,14', 'F2,1,27'].join('\n'),
    );
    const m: Mapping = [{ kind: 'title' }, { kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    expect(plan.entries.map((e) => e.title)).toEqual(['F1', 'F2']);
    expect(plan.entries[0].series.profile).toEqual([
      { t: 0.5, v: [10] },
      { t: 1, v: [20] },
    ]);
  });

  it('reports cells that should have been numbers but were not', () => {
    const t = readTable('Time (h),Released\n0.5,10\n1,oops');
    const m: Mapping = [{ kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    expect(plan.problems).toEqual([{ row: 2, column: 'Released', text: 'oops' }]);
  });

  it('lists the columns it was told to skip', () => {
    const t = readTable('Time (h),Released,Operator\n0.5,10,BI');
    const m: Mapping = [{ kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }, { kind: 'ignore' }];
    expect(planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE }).ignored).toEqual(['Operator']);
  });

  it('takes one value per entry from the first row that has one', () => {
    const t = readTable('Sample,Medium volume,Time (h),Released\nF1,,0.5,10\nF1,15,1,20');
    const m: Mapping = [
      { kind: 'title' },
      { kind: 'field', field: 'volume' },
      { kind: 'time', field: 'profile' },
      { kind: 'value', field: 'profile' },
    ];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    expect(plan.entries[0].fields.volume).toBe(15);
  });

  it('says so when a per-entry column disagrees with itself', () => {
    const t = readTable('Sample,Release medium,Time (h),Released\nF1,SNF pH 6.4,0.5,10\nF1,water,1,20');
    const m: Mapping = [
      { kind: 'title' },
      { kind: 'field', field: 'medium' },
      { kind: 'time', field: 'profile' },
      { kind: 'value', field: 'profile' },
    ];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    expect(plan.entries[0].notes.join(' ')).toMatch(/not the same on every row/);
  });

  it('numbers the rows when no time column was given, and says so', () => {
    const t = readTable('Released,Operator\n10,BI\n20,BI\n30,BI');
    const m: Mapping = [{ kind: 'value', field: 'profile' }, { kind: 'ignore' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    expect(plan.entries[0].series.profile.map((p) => p.t)).toEqual([0, 1, 2]);
    expect(plan.entries[0].notes.join(' ')).toMatch(/numbered 0, 1, 2/);
  });

  it('reads dates however the instrument wrote them', () => {
    expect(asDate('2026-12-21')).toBe('2026-12-21');
    expect(asDate('21/12/2026')).toBe('2026-12-21');
    expect(asDate('12/21/2026')).toBe('2026-12-21');
    expect(asDate('not a date')).toBeNull();
  });
});

describe('saving an import', () => {
  let n = 0;
  const freshVault = () => new Vault(new ThesisDB(`imp-${++n}`));

  it('creates one entry per sample, with where it came from', async () => {
    const v = freshVault();
    await v.setup('pass1234', 1000);
    const t = readTable('Sample,Time (h),Released\nF1,0.5,10\nF1,1,20\nF2,0.5,14');
    const m: Mapping = [{ kind: 'title' }, { kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    const src = provenance('release-run-7.csv', 'Dissolution / release', Date.UTC(2026, 11, 21), 3);
    const res = await applyImport(v, RELEASE, plan, src);

    expect(res).toEqual({ created: 2, updated: 0, skipped: 0 });
    const made = v.list('eval-release');
    expect(made).toHaveLength(2);
    expect(made.map((r) => r.data.batchLabel).sort()).toEqual(['F1', 'F2']);
    expect(String(made[0].data[SOURCE_KEY])).toMatch(/release-run-7\.csv/);
    expect(String(made[0].data[SOURCE_KEY])).toMatch(/3 rows/);
  });

  it('can add to an entry that is already there instead of making a second one', async () => {
    const v = freshVault();
    await v.setup('pass1234', 1000);
    await v.create('eval-release', { batchLabel: 'F1', medium: 'SNF pH 6.4' });
    const t = readTable('Sample,Time (h),Released\nF1,0.5,10\nF1,1,20');
    const m: Mapping = [{ kind: 'title' }, { kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE, existing: v.list('eval-release') });
    expect(plan.entries[0].existing).toBeTruthy();
    const res = await applyImport(v, RELEASE, plan, 'x', { update: true });
    expect(res).toEqual({ created: 0, updated: 1, skipped: 0 });
    const [rec] = v.list('eval-release');
    expect(rec.data.medium).toBe('SNF pH 6.4');
    expect((rec.data.profile as { t: number }[])).toHaveLength(2);
  });

  it('leaves out the entries that were unticked', async () => {
    const v = freshVault();
    await v.setup('pass1234', 1000);
    const t = readTable('Sample,Time (h),Released\nF1,0.5,10\nF2,0.5,14');
    const m: Mapping = [{ kind: 'title' }, { kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    const res = await applyImport(v, RELEASE, plan, 'x', { skip: new Set(['F2']) });
    expect(res).toEqual({ created: 1, updated: 0, skipped: 1 });
    expect(v.list('eval-release')).toHaveLength(1);
  });

  it('can be undone in one step', async () => {
    const v = freshVault();
    await v.setup('pass1234', 1000);
    const t = readTable('Sample,Time (h),Released\nF1,0.5,10');
    const m: Mapping = [{ kind: 'title' }, { kind: 'time', field: 'profile' }, { kind: 'value', field: 'profile' }];
    const plan = planImport({ header: t.header, body: t.body, mapping: m, schema: RELEASE });
    await applyImport(v, RELEASE, plan, 'x');
    expect(v.list('eval-release')).toHaveLength(1);
    await v.undo();
    expect(v.list('eval-release')).toHaveLength(0);
  });
});
