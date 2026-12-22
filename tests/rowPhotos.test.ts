import { describe, expect, it } from 'vitest';
import { collectFileIds } from '../src/core/vault';
import { buildLadder, GELLAN_LADDER, ladderLevels, screeningText, type ScreeningValue } from '../src/calc/preform';
import { isEmpty, valueText } from '../src/core/records';
import type { FieldDef, FileRef } from '../src/core/types';

const pic = (id: string): FileRef => ({ fileId: id, name: `${id}.jpg`, mime: 'image/jpeg', size: 1000 });

const GEL = { id: 'gel', label: 'Gel grade', kind: 'grade' as const, scaleId: 'gelation' };
const LEVELS = ladderLevels(GELLAN_LADDER.from, GELLAN_LADDER.to, GELLAN_LADDER.step);

function ladder(): ScreeningValue {
  const v = buildLadder('Gellan gum', LEVELS, [GEL], GELLAN_LADDER.unit);
  v.rows[0].obs = { gel: 3 };
  return v;
}

describe('a photograph of the tube stays with the grade it was given', () => {
  it('is backed up with the entry, and never tidied away as an orphan', () => {
    const v = ladder();
    v.rows[0].photos = [{ ...pic('f1'), thumbId: 't1', originalId: 'o1' }];
    v.rows[2].photos = [pic('f2')];
    const found = collectFileIds({ ladder: v }, new Set<string>());
    // The picture, its small copy and the untouched original all belong to the
    // entry: losing any of them in a backup would lose the evidence.
    expect(found.has('f1')).toBe(true);
    expect(found.has('t1')).toBe(true);
    expect(found.has('o1')).toBe(true);
    expect(found.has('f2')).toBe(true);
  });

  it('does not make an empty table look as though it holds results', () => {
    const blank = buildLadder('Gellan gum', LEVELS, [GEL], GELLAN_LADDER.unit);
    expect(isEmpty(blank)).toBe(true);
    // A photograph alone is still a result: somebody went and looked.
    const shot = buildLadder('Gellan gum', LEVELS, [GEL], GELLAN_LADDER.unit);
    shot.rows[0].photos = [pic('f1')];
    expect(isEmpty(shot)).toBe(false);
  });

  it('says in the written report how many rows were photographed', () => {
    const v = ladder();
    v.rows[0].photos = [pic('f1')];
    v.rows[1].photos = [pic('f2'), pic('f3')];
    const text = screeningText(v);
    expect(text).toContain('2 of 10 rows have a photograph');
    expect(text).toMatch(/2 photographs/);
  });

  it('says plainly when a scale applied by eye has no picture behind it', () => {
    const text = screeningText(ladder());
    expect(text).toContain('No row has a photograph');
  });

  it('keeps the note, the observer and the photograph on the same row', () => {
    const v = ladder();
    v.rows[0].note = 'Held when inverted';
    v.rows[0].observer = 'BI';
    v.rows[0].photos = [pic('f1')];
    const text = screeningText(v);
    // The notes block, not the table row: it is indented under "Notes:".
    const line = text.split('\n').find((l) => l.startsWith(`  ${v.rows[0].label}:`));
    expect(line).toBeDefined();
    expect(line).toContain('Held when inverted');
    expect(line).toContain('observed by BI');
    expect(line).toContain('1 photograph');
  });

  it('is carried into the plain-text form the exports use', () => {
    const v = ladder();
    v.rows[0].photos = [pic('f1')];
    const field: FieldDef = { id: 'ladder', label: 'Ladder', type: 'screening' };
    expect(valueText(field, v)).toContain('photograph');
  });
});
