import { describe, expect, it } from 'vitest';
import { copyData, fromLine, mapCapture, noteField, readingSummary, sampleField, typesFit } from '../src/core/capture';
import type { StepCapture, StepReading } from '../src/calc/steps';
import type { Rec, SectionSchema } from '../src/core/types';
import { captureSteps, emptyReading, missingReadings, readingCount, readingsOf } from '../src/calc/steps';

const gelTime: SectionSchema = {
  id: 'eval-gel-time',
  name: 'Gelation time',
  icon: '⏱️',
  titleField: 'batchLabel',
  dateField: 'date',
  order: 73,
  fields: [
    { id: 'batchLabel', label: 'Sample', type: 'text' },
    { id: 'batch', label: 'Batch', type: 'link', linkTo: 'batches' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'values', label: 'Gelation time', type: 'replicates', unit: 's' },
    { id: 'temperature', label: 'Test temperature', type: 'number', unit: '°C' },
    { id: 'technique', label: 'Technique', type: 'text' },
    { id: 'notes', label: 'Observations / notes', type: 'longtext' },
  ],
};

const capture: StepCapture = {
  label: 'Gelation time',
  into: 'eval-gel-time',
  fields: [
    { id: 'values', label: 'Gelation time', type: 'replicates', unit: 's' },
    { id: 'temperature', label: 'Test temperature', type: 'number', unit: '°C' },
    { id: 'firmness', label: 'How firm it felt', type: 'select', options: ['Runny', 'Soft gel', 'Firm gel'] },
  ],
};

const reading = (over: Partial<StepReading> = {}): StepReading => ({
  sample: 'F3',
  values: { values: [12, 13, 11], temperature: 34, firmness: 'Firm gel' },
  ...over,
});

describe('which box goes where', () => {
  it('matches a box to the field with the same id', () => {
    const m = mapCapture(capture, gelTime);
    expect(m.matched.map((x) => x.to.id)).toEqual(['values', 'temperature']);
    expect(m.loose.map((f) => f.id)).toEqual(['firmness']);
  });

  it('finds the sample and the notes field', () => {
    expect(sampleField(gelTime)?.id).toBe('batchLabel');
    expect(noteField(gelTime)?.id).toBe('notes');
  });

  it('lets a number go into a replicates field but not the other way round', () => {
    const n: SectionSchema['fields'][0] = { id: 'x', label: 'x', type: 'number' };
    const r: SectionSchema['fields'][0] = { id: 'x', label: 'x', type: 'replicates' };
    expect(typesFit(n, r)).toBe(true);
    expect(typesFit(r, n)).toBe(false);
    expect(typesFit({ id: 'a', label: 'a', type: 'select' }, { id: 'a', label: 'a', type: 'text' })).toBe(true);
  });
});

describe('copying a reading into its section', () => {
  it('fills the sample, the date and the matching fields', () => {
    const d = copyData({ capture, reading: reading(), schema: gelTime, procedure: 'Sol–gel', step: 4, today: '2026-03-01' });
    expect(d.batchLabel).toBe('F3');
    expect(d.date).toBe('2026-03-01');
    expect(d.values).toEqual([12, 13, 11]);
    expect(d.temperature).toBe(34);
  });

  it('writes a box with no home of its own into the notes, with where it came from', () => {
    const d = copyData({ capture, reading: reading(), schema: gelTime, procedure: 'Sol–gel', step: 4, today: '2026-03-01' });
    expect(String(d.notes)).toContain('How firm it felt: Firm gel');
    expect(String(d.notes)).toContain(fromLine('Sol–gel', 4));
  });

  it('keeps what the section already holds and does not repeat the stamp', () => {
    const existing: Rec = {
      id: 'r1',
      col: 'eval-gel-time',
      createdAt: 1,
      updatedAt: 1,
      data: { batch: 'b7', notes: `Something I typed in the section\n${fromLine('Sol–gel', 4)}`, date: '2026-02-02' },
    };
    const d = copyData({
      capture,
      reading: reading({ values: { values: [20] } }),
      schema: gelTime,
      procedure: 'Sol–gel',
      step: 4,
      existing,
      today: '2026-03-01',
    });
    expect(d.batch).toBe('b7');
    expect(d.date).toBe('2026-02-02');
    expect(d.values).toEqual([20]);
    expect(String(d.notes)).toContain('Something I typed in the section');
    expect(String(d.notes).match(/Written at step 4/g)).toHaveLength(1);
  });

  it('leaves a field alone when its box was left empty', () => {
    const existing: Rec = { id: 'r1', col: 'eval-gel-time', createdAt: 1, updatedAt: 1, data: { temperature: 34 } };
    const d = copyData({
      capture,
      reading: reading({ values: { values: [9] } }),
      schema: gelTime,
      procedure: 'Sol–gel',
      step: 4,
      existing,
      today: '2026-03-01',
    });
    expect(d.temperature).toBe(34);
  });

  it('describes the reading in one line', () => {
    expect(readingSummary(capture, reading())).toContain('F3');
    expect(readingSummary(capture, reading())).toContain('12 ± 1 s (n = 3)');
    expect(readingSummary(capture, { sample: 'F9', values: {} })).toBe('F9');
    expect(readingSummary(capture, emptyReading())).toBe('nothing written yet');
  });
});

describe('readings on a procedure', () => {
  const steps = {
    type: 'steps' as const,
    rows: [
      { text: 'Make the gel' },
      { text: 'Time the gelation', capture, readings: [reading()] },
      { text: 'Check the firmness', capture },
      { text: '', capture },
    ],
  };

  it('lists the steps that ask for a result', () => {
    expect(captureSteps(steps).map((c) => c.step)).toEqual([2, 3]);
  });

  it('counts what has been written and what has not', () => {
    expect(readingCount(steps)).toBe(1);
    expect(missingReadings(steps)).toEqual([3]);
  });

  it('ignores a reading with nothing in it', () => {
    expect(readingsOf({ text: 'x', capture, readings: [emptyReading(), reading()] })).toHaveLength(1);
    expect(readingsOf({ text: 'x', capture, readings: [{ sample: '', values: { values: [] } }] })).toHaveLength(0);
  });
});
