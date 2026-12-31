import { describe, expect, it } from 'vitest';
import {
  RECORD_FILE_FORMAT,
  RecordFileError,
  planRecordFile,
  planSummary,
  readRecordFile,
} from '../src/core/recordFile';
import type { Rec, SectionSchema } from '../src/core/types';

const schema = (id: string, name: string, fields: string[], titleField: string): SectionSchema => ({
  id,
  name,
  icon: '',
  titleField,
  order: 1,
  fields: fields.map((f) => ({ id: f, label: f, type: 'text' })),
});

const SCHEMAS = [
  schema('pre-snf', 'Gelation in simulated nasal fluid', ['sample', 'date', 'snfPh'], 'sample'),
  schema('pre-spray-perf', 'Spray performance', ['sample', 'density'], 'sample'),
];
const none = () => [] as Rec[];

const file = (sections: unknown) =>
  JSON.stringify({ format: RECORD_FILE_FORMAT, version: 1, sections });

describe('reading a record file', () => {
  it('reads a well-formed file', () => {
    const f = readRecordFile(file([{ id: 'pre-snf', entries: [{ fields: { sample: '0.30 %' } }] }]));
    expect(f.sections).toHaveLength(1);
    expect(f.sections[0].entries[0].fields.sample).toBe('0.30 %');
  });

  it('says so plainly when the file is not data at all', () => {
    expect(() => readRecordFile('this is a pdf, really')).toThrow(RecordFileError);
    expect(() => readRecordFile('not json')).toThrow(/not readable as data/);
  });

  it('refuses a file of some other kind rather than guessing', () => {
    expect(() => readRecordFile(JSON.stringify({ format: 'something-else', version: 1, sections: [] }))).toThrow(
      /something-else/,
    );
  });

  it('refuses a version it does not understand', () => {
    expect(() => readRecordFile(JSON.stringify({ format: RECORD_FILE_FORMAT, version: 7, sections: [] }))).toThrow(
      /version 7/,
    );
  });

  it('refuses a section with no name, because its entries could go anywhere', () => {
    expect(() => readRecordFile(file([{ entries: [] }]))).toThrow(/no name/);
  });
});

describe('planning what a record file would do', () => {
  it('counts what it would add without writing anything', () => {
    const f = readRecordFile(
      file([
        { id: 'pre-snf', entries: [{ fields: { sample: 'a' } }, { fields: { sample: 'b' } }] },
        { id: 'pre-spray-perf', entries: [{ fields: { sample: 'c' } }] },
      ]),
    );
    const plan = planRecordFile(f, SCHEMAS, none);
    expect(plan.adding).toBe(3);
    expect(plan.missingSections).toEqual([]);
    expect(plan.droppedFields).toEqual([]);
    expect(planSummary(plan)).toMatch(/3 entries would be added to 2 sections/);
  });

  it('skips a section this notebook does not have, and says which', () => {
    const f = readRecordFile(file([{ id: 'not-a-section', entries: [{ fields: { x: '1' } }] }]));
    const plan = planRecordFile(f, SCHEMAS, none);
    expect(plan.missingSections).toEqual(['not-a-section']);
    expect(plan.sections[0].known).toBe(false);
    // Counted as "would be added" nowhere: the entry has no section to go to.
    expect(plan.sections[0].entries).toEqual([]);
  });

  it('leaves out a field the section has no home for, and names it', () => {
    const f = readRecordFile(
      file([{ id: 'pre-snf', entries: [{ fields: { sample: 'a', invented: 'x' } }] }]),
    );
    const plan = planRecordFile(f, SCHEMAS, none);
    expect(plan.droppedFields).toEqual(['Gelation in simulated nasal fluid.invented']);
    expect(plan.sections[0].entries[0].data).toEqual({ sample: 'a' });
    expect(plan.sections[0].entries[0].unknownFields).toEqual(['invented']);
    expect(planSummary(plan)).toMatch(/1 field in the file has nowhere to go/);
  });

  it('names an entry from its title field when the file gives no title', () => {
    const f = readRecordFile(file([{ id: 'pre-snf', entries: [{ fields: { sample: '0.45 % rung' } }] }]));
    expect(planRecordFile(f, SCHEMAS, none).sections[0].entries[0].title).toBe('0.45 % rung');
  });

  it('says how many entries are already there, so nothing looks like a merge', () => {
    const existing = (id: string) =>
      id === 'pre-snf' ? ([{ id: 'r1' }, { id: 'r2' }] as unknown as Rec[]) : [];
    const f = readRecordFile(file([{ id: 'pre-snf', entries: [{ fields: { sample: 'a' } }] }]));
    const plan = planRecordFile(f, SCHEMAS, existing);
    expect(plan.sections[0].existing).toBe(2);
  });

  it('says there is nothing to do rather than pretending there is', () => {
    const plan = planRecordFile(readRecordFile(file([])), SCHEMAS, none);
    expect(plan.adding).toBe(0);
    expect(planSummary(plan)).toBe('There is nothing in that file to add.');
  });
});

describe('entries that point at one another', () => {
  // A gelation test names the gellan rung it was run on. The rung and the
  // test can arrive in the same file, so the link has to be filled in with
  // an id that does not exist until the file is planned.
  const withLink = file([
    { id: 'pre-spray-perf', entries: [{ ref: 'rung30', fields: { sample: '0.30 % rung' } }] },
    { id: 'pre-snf', entries: [{ fields: { sample: { $ref: 'rung30' }, snfPh: '6.27' } }] },
  ]);

  it('fills a link with the id the pointed-at entry will be written under', () => {
    const plan = planRecordFile(readRecordFile(withLink), SCHEMAS, none);
    const rungId = plan.sections[0].entries[0].id;
    expect(rungId).toBeTruthy();
    expect(plan.sections[1].entries[0].data.sample).toBe(rungId);
    expect(plan.unresolvedRefs).toEqual([]);
  });

  it('gives every entry a different id', () => {
    const plan = planRecordFile(readRecordFile(withLink), SCHEMAS, none);
    const all = plan.sections.flatMap((s) => s.entries.map((e) => e.id));
    expect(new Set(all).size).toBe(all.length);
  });

  it('leaves a link empty rather than writing a name that is not an id', () => {
    // A value that is not an id renders on screen as "(deleted)", which
    // would be a lie about what happened.
    const f = readRecordFile(
      file([{ id: 'pre-snf', entries: [{ fields: { sample: { $ref: 'nothing-here' } } }] }]),
    );
    const plan = planRecordFile(f, SCHEMAS, none);
    expect(plan.sections[0].entries[0].data.sample).toBeUndefined();
    expect(plan.unresolvedRefs).toEqual(['nothing-here']);
    expect(plan.sections[0].entries[0].unresolvedRefs).toEqual(['nothing-here']);
    expect(planSummary(plan)).toMatch(/1 link in the file points at an entry the file does not contain/);
  });

  it('does not mint an id for an entry whose section is missing', () => {
    const f = readRecordFile(
      file([
        { id: 'not-a-section', entries: [{ ref: 'ghost', fields: { x: '1' } }] },
        { id: 'pre-snf', entries: [{ fields: { sample: { $ref: 'ghost' } } }] },
      ]),
    );
    const plan = planRecordFile(f, SCHEMAS, none);
    expect(plan.unresolvedRefs).toEqual(['ghost']);
  });
});
