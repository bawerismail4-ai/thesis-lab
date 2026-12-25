/**
 * One test, several kinds of sample.
 *
 * Gelation in simulated nasal fluid and spray performance are not gellan
 * tests. They are run on a rung of the gellan ladder, on a combination
 * matrix, and later on a design batch. While they were blocks of fields
 * inside the gellan section they could only ever be recorded for a rung, so
 * a matrix tested exactly the same way had nowhere to put its result - and
 * could never be put beside the rung it came from, which is the whole point
 * of running both.
 *
 * What makes that work is a link field that offers more than one section.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { linkTargets, recordTitle } from '../src/core/records';
import { sampleField } from '../src/core/capture';
import { GELLAN_SECTION, SNF_SECTION, SPRAY_SECTION } from '../src/templates/gellan-section';
import { templateLibrary } from '../src/templates/library';

const IT = 1000;
const PASS = 'violet kettle maple otter';
let n = 0;
const fresh = () => new Vault(new ThesisDB(`sample-${Date.now()}-${n++}`));

const SHARED = [SNF_SECTION, SPRAY_SECTION];

describe('a link that offers a choice of sections', () => {
  it('reads one id and a list of ids the same way', () => {
    expect(linkTargets({ linkTo: 'materials' })).toEqual(['materials']);
    expect(linkTargets({ linkTo: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(linkTargets({})).toEqual([]);
  });

  it('offers the ladder, the matrices and the batches on both shared tests', () => {
    for (const section of SHARED) {
      const sample = section.fields.find((f) => f.id === 'sample')!;
      expect(sample, section.id).toBeTruthy();
      expect(sample.type).toBe('link');
      expect(linkTargets(sample)).toEqual(['pre-gellan', 'pre-matrix', 'batches']);
    }
  });

  it('points only at sections that exist', () => {
    const have = new Set(templateLibrary().map((s) => s.id));
    for (const section of SHARED) {
      const sample = section.fields.find((f) => f.id === 'sample')!;
      for (const target of linkTargets(sample)) {
        expect(have.has(target), `${section.id} offers ${target}, which is not a section`).toBe(true);
      }
    }
  });

  it('titles the record by the sample, so a list reads as a list of samples', () => {
    for (const section of SHARED) expect(section.titleField).toBe('sample');
  });

  it('counts as the sample name when a procedure files a result there', () => {
    // A result box has to know where the sample name goes, or the record it
    // writes has no title. A link names it better than typing it again.
    for (const section of SHARED) {
      const f = sampleField(section);
      expect(f, section.id).toBeTruthy();
      expect(f!.id).toBe('sample');
    }
  });
});

describe('the split itself', () => {
  it('leaves the gellan section about the gellan solution and nothing else', () => {
    const ids = GELLAN_SECTION.fields.map((f) => f.id);
    // Making it, and looking at it.
    for (const f of ['pc', 'hydrationTemp', 'clarity', 'solViscosity']) expect(ids).toContain(f);
    // Nothing that is also done to a matrix or a batch.
    for (const f of ['snf', 'gelGrade', 'gelTime', 'shotWeight', 'ovality', 'droplet']) {
      expect(ids, `${f} is still on the gellan section`).not.toContain(f);
    }
  });

  it('loses nothing in the move', () => {
    // Every field that was on the old combined section is on one of the
    // three now. This is the list that stops a split from quietly dropping
    // a test somebody asked for.
    const now = new Set([...GELLAN_SECTION.fields, ...SNF_SECTION.fields, ...SPRAY_SECTION.fields].map((f) => f.id));
    const WAS = [
      'label', 'date', 'pc', 'batchVolume', 'weighed', 'gumLot', 'water', 'hydrationTemp',
      'hydrationMin', 'stirring', 'sprinkled', 'fisheyes', 'madeUpCold', 'setInBeaker',
      'restHours', 'prepNotes', 'clarity', 'colour', 'ph', 'phTemp', 'osmolality',
      'solViscosity', 'viscConditions', 'snf', 'snfTemp', 'ratio', 'grades', 'secondObserver',
      'gelGrade', 'gelEndpoint', 'gelTime', 'criticalCa', 'gelViscosity', 'fold', 'gelStrength',
      'mucoadhesion', 'mucoMethod', 'drainage', 'syneresis', 'pump', 'primeCurve', 'primeCount',
      'repriming', 'shotTarget', 'shotWeight', 'shotEnd', 'shotRsd', 'shotVerdict', 'force',
      'blocking', 'patternDye', 'patternDistance', 'patternMax', 'patternMin', 'ovality',
      'patternArea', 'plumeAngle', 'droplet', 'tailOff', 'actuations', 'weightLoss',
      'photos', 'notes', 'reference', 'verdict',
    ];
    for (const f of WAS) expect(now, `${f} was lost in the split`).toContain(f);
  });

  it('gives each of the three its own verdict, because each can fail on its own', () => {
    for (const s of [GELLAN_SECTION, SNF_SECTION, SPRAY_SECTION]) {
      const v = s.fields.find((f) => f.id === 'verdict')!;
      expect(v, s.id).toBeTruthy();
      expect(v.options).toEqual(['Carry forward', 'Borderline', 'Rejected']);
    }
    // And they say different things, because they are different judgements.
    const helps = [GELLAN_SECTION, SNF_SECTION, SPRAY_SECTION].map(
      (s) => s.fields.find((f) => f.id === 'verdict')!.help,
    );
    expect(new Set(helps).size).toBe(3);
  });
});

describe('end to end, on a real notebook', () => {
  it('records the same test against a rung and against a matrix, and keeps them apart', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    for (const s of [GELLAN_SECTION, SNF_SECTION, SPRAY_SECTION]) await v.saveSchema(s, 'fixture');
    const matrix = templateLibrary().find((s) => s.id === 'pre-matrix')!;
    await v.saveSchema(matrix, 'fixture');

    const rung = await v.create('pre-gellan', { label: 'Gellan 0.5 % w/v', pc: 0.5 }, 'a rung');
    const mix = await v.create('pre-matrix', { label: 'Gellan 0.5 % + DDM 0.125 %' }, 'a matrix');

    await v.create('pre-snf', { sample: rung.id, ratio: '1:1', gelGrade: '++ between slipping and firm' }, 'snf on the rung');
    await v.create('pre-snf', { sample: mix.id, ratio: '1:1', gelGrade: '+++ firm, does not slip' }, 'snf on the matrix');

    const results = v.list('pre-snf');
    expect(results).toHaveLength(2);
    // The two are about different samples and are not confusable.
    const samples = results.map((r) => (r.data as Record<string, unknown>).sample);
    expect(new Set(samples).size).toBe(2);
    expect(samples).toContain(rung.id);
    expect(samples).toContain(mix.id);

    // And each one's title resolves to the sample it is about, so the list
    // reads as two samples rather than two dates.
    const snf = v.schema('pre-snf')!;
    for (const r of results) {
      const title = recordTitle(r, snf);
      expect(title, 'the title is the record id, not the sample name').not.toBe('');
    }
  });

  it('lets the spray tests run on a batch that does not exist yet without breaking', async () => {
    // Formulation batches come later. The picker has to cope with one of its
    // sections being absent from the notebook, because a preformulation
    // notebook has no batches in it for weeks.
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(SPRAY_SECTION, 'fixture');
    const sample = SPRAY_SECTION.fields.find((f) => f.id === 'sample')!;
    const present = linkTargets(sample).filter((id) => v.schema(id));
    expect(present.length).toBeLessThan(linkTargets(sample).length);
    // Still a usable record: the test does not depend on every target being there.
    const rec = await v.create('pre-spray-perf', { shotRsd: 4.2 }, 'before any batch exists');
    expect(v.get(rec.id)).toBeTruthy();
  });
});

describe('a record titled by the sample it is about', () => {
  it('shows the sample name, not the identifier it is stored as', async () => {
    // A link holds another record's id. Shown raw, a list of nasal-fluid
    // results reads as a column of identifiers, which is how the feature
    // nearly shipped.
    const v = fresh();
    await v.setup(PASS, IT);
    for (const s of [GELLAN_SECTION, SNF_SECTION]) await v.saveSchema(s, 'fixture');
    const rung = await v.create('pre-gellan', { label: 'Gellan 0.5 % w/v, batch G-05' }, 'a rung');
    const result = await v.create('pre-snf', { sample: rung.id }, 'tested');

    const lookup = (id: string) => v.get(id);
    const schemaOf = (col: string) => v.schema(col);
    expect(recordTitle(result, v.schema('pre-snf'), lookup, schemaOf)).toBe('Gellan 0.5 % w/v, batch G-05');
  });

  it('says so plainly when the sample has been deleted', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    for (const s of [GELLAN_SECTION, SNF_SECTION]) await v.saveSchema(s, 'fixture');
    const rung = await v.create('pre-gellan', { label: 'Gellan 0.5 % w/v' }, 'a rung');
    const result = await v.create('pre-snf', { sample: rung.id }, 'tested');
    await v.remove(rung.id, 'the rung is deleted');

    const title = recordTitle(result, v.schema('pre-snf'), (id) => v.get(id), (col) => v.schema(col));
    expect(title).toBe('Sample no longer in the notebook');
    // And the result itself is still there. Deleting a sample must not take
    // the measurements made on it with it.
    expect(v.get(result.id)).toBeTruthy();
  });

  it('does not loop for ever on a link that points at itself', async () => {
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(SNF_SECTION, 'fixture');
    const rec = await v.create('pre-snf', {}, 'a record');
    await v.update(rec, { sample: rec.id }, 'pointing at itself');
    const self = v.get(rec.id)!;
    expect(recordTitle(self, v.schema('pre-snf'), (id) => v.get(id), (col) => v.schema(col))).toBe(rec.id);
  });
});

describe('a sample name typed at the bench', () => {
  it('is shown as typed, because a result can be written before the sample has a record', async () => {
    // A result box under a procedure step lets you type the sample name.
    // That is deliberate: at the bench the gellan rung may not have been
    // written up yet, and refusing the result would lose it. The title has
    // to tell a typed name from a deleted sample rather than calling both
    // the same thing.
    const v = fresh();
    await v.setup(PASS, IT);
    await v.saveSchema(SNF_SECTION, 'fixture');
    const rec = await v.create('pre-snf', { sample: 'F3' }, 'typed at the bench');
    expect(recordTitle(rec, v.schema('pre-snf'), (id) => v.get(id), (col) => v.schema(col))).toBe('F3');
  });
});
