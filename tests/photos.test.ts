import { describe, expect, it } from 'vitest';
import {
  SCALE_KEY,
  defaultLabel,
  formatLength,
  layoutSheet,
  mmPerPixel,
  niceBarLength,
  photoItems,
  savedScales,
  scaleText,
  sheetName,
  type Scale,
  type Shot,
} from '../src/core/photos';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const T0 = 1_700_000_000_000;

const experiments: SectionSchema = {
  id: 'experiments',
  name: 'Experiments',
  icon: '\u{1F9EA}',
  titleField: 'title',
  dateField: 'date',
  order: 1,
  fields: [
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'photos', label: 'Photos', type: 'photos' },
  ],
};

const rec = (id: string, data: Rec['data']): Rec => ({ id, col: 'experiments', createdAt: T0, updatedAt: T0, data });

const scale: Scale = { ax: 0, ay: 0, bx: 100, by: 0, length: 10, unit: 'mm' };

const records: Rec[] = [
  rec('e2', {
    title: 'Day 14',
    date: '2026-03-15',
    photos: [{ fileId: 'f2', name: 'day14.jpg', mime: 'image/jpeg', size: 1 }],
    [SCALE_KEY]: { f2: scale } as never,
  }),
  rec('e1', {
    title: 'Day 0',
    date: '2026-03-01',
    photos: [
      { fileId: 'f1', name: 'day0.jpg', mime: 'image/jpeg', size: 1 },
      { fileId: 'f0', name: 'notes.txt', mime: 'text/plain', size: 1 },
    ],
  }),
];

const v = {
  schemas: () => [experiments],
  schema: (id: string) => (id === 'experiments' ? experiments : undefined),
  list: () => records,
  get: (id: string) => records.find((r) => r.id === id),
  allUserRecords: () => records,
} as unknown as Vault;

describe('finding the photos', () => {
  it('puts them in date order, oldest first', () => {
    expect(photoItems(v).map((p) => p.fileId)).toEqual(['f1', 'f2']);
  });
  it('carries where each one came from', () => {
    const [first] = photoItems(v);
    expect(first.recordTitle).toBe('Day 0');
    expect(first.section).toBe('Experiments');
    expect(first.date).toBe('2026-03-01');
  });
  it('leaves out attachments that are not pictures', () => {
    expect(photoItems(v).some((p) => p.name === 'notes.txt')).toBe(false);
  });
  it('carries the calibration a photo already has', () => {
    expect(photoItems(v).find((p) => p.fileId === 'f2')?.scale).toEqual(scale);
    expect(photoItems(v).find((p) => p.fileId === 'f1')?.scale).toBeUndefined();
  });
  it('reads an empty set of calibrations without complaint', () => {
    expect(savedScales(records[1])).toEqual({});
  });
  it('labels a photo by its date, or by its entry when it has none', () => {
    expect(defaultLabel(photoItems(v)[0])).toBe('Mar 1, 2026');
    expect(defaultLabel({ ...photoItems(v)[0], date: undefined })).toBe('Day 0');
  });
});

describe('calibration', () => {
  it('works out millimetres per pixel from the two points', () => {
    expect(mmPerPixel({ ax: 0, ay: 0, bx: 100, by: 0, length: 10, unit: 'mm' })).toBeCloseTo(0.1, 6);
  });
  it('measures along the line, not just across', () => {
    expect(mmPerPixel({ ax: 0, ay: 0, bx: 30, by: 40, length: 5, unit: 'mm' })).toBeCloseTo(0.1, 6);
  });
  it('understands centimetres and micrometres', () => {
    expect(mmPerPixel({ ax: 0, ay: 0, bx: 100, by: 0, length: 1, unit: 'cm' })).toBeCloseTo(0.1, 6);
    expect(mmPerPixel({ ax: 0, ay: 0, bx: 100, by: 0, length: 50, unit: 'µm' })).toBeCloseTo(0.0005, 8);
  });
  it('refuses two points on top of each other, or a length of nothing', () => {
    expect(mmPerPixel({ ax: 5, ay: 5, bx: 5, by: 5, length: 10, unit: 'mm' })).toBeNull();
    expect(mmPerPixel({ ax: 0, ay: 0, bx: 100, by: 0, length: 0, unit: 'mm' })).toBeNull();
  });
  it('says in words what it was measured against', () => {
    expect(scaleText(scale)).toBe('10 mm across 100 pixels');
  });
});

describe('the bar', () => {
  it('picks a round length that fits', () => {
    expect(niceBarLength(12)).toBe(10);
    expect(niceBarLength(9.9)).toBe(5);
    expect(niceBarLength(0.3)).toBe(0.2);
    expect(niceBarLength(4000)).toBe(1000);
  });
  it('writes it the way a person would', () => {
    expect(formatLength(10)).toBe('1 cm');
    expect(formatLength(2)).toBe('2 mm');
    expect(formatLength(0.5)).toBe('500 µm');
  });
});

describe('laying the pictures out side by side', () => {
  const shots: Shot[] = [
    { fileId: 'a', label: 'Day 0', width: 1000, height: 800, scale: { ax: 0, ay: 0, bx: 100, by: 0, length: 10, unit: 'mm' } },
    // Same object, photographed twice as close: half the millimetres per pixel.
    { fileId: 'b', label: 'Day 14', width: 1000, height: 800, scale: { ax: 0, ay: 0, bx: 200, by: 0, length: 10, unit: 'mm' } },
  ];

  it('draws the closer photograph smaller, so the real sizes match', () => {
    const sheet = layoutSheet(shots, { rowHeight: 800 });
    expect(sheet.shots[0].drawHeight).toBe(800);
    expect(sheet.shots[1].drawHeight).toBe(400);
    expect(sheet.shots[1].drawWidth).toBe(500);
  });

  it('lines them up along the bottom', () => {
    const sheet = layoutSheet(shots, { rowHeight: 800, padding: 20 });
    const bottom = (s: { y: number; drawHeight: number }) => s.y + s.drawHeight;
    expect(bottom(sheet.shots[0])).toBe(bottom(sheet.shots[1]));
  });

  it('leaves a gap between them and a margin around', () => {
    const sheet = layoutSheet(shots, { rowHeight: 800, gap: 30, padding: 20 });
    expect(sheet.shots[0].x).toBe(20);
    expect(sheet.shots[1].x).toBe(20 + sheet.shots[0].drawWidth + 30);
    expect(sheet.width).toBe(sheet.shots[1].x + sheet.shots[1].drawWidth + 20);
  });

  it('gives one bar that means the same in both', () => {
    const sheet = layoutSheet(shots, { rowHeight: 800 });
    expect(sheet.bar).toBeDefined();
    expect(sheet.bar!.text).toMatch(/mm|cm/);
    // The bar is its length in millimetres times the pixels per millimetre.
    expect(sheet.bar!.pixels / sheet.bar!.mm).toBeCloseTo(800 / (800 * 0.1), 3);
    expect(sheet.warning).toBeUndefined();
  });

  it('refuses to pretend when one photo has no calibration', () => {
    const sheet = layoutSheet([shots[0], { ...shots[1], scale: undefined }], { rowHeight: 800 });
    expect(sheet.bar).toBeUndefined();
    expect(sheet.warning).toMatch(/Not to scale/);
    expect(sheet.shots[0].drawHeight).toBe(sheet.shots[1].drawHeight);
  });

  it('handles one picture on its own, and none at all', () => {
    expect(layoutSheet([shots[0]]).shots).toHaveLength(1);
    expect(layoutSheet([])).toEqual({ width: 0, height: 0, shots: [] });
  });

  it('names the saved file after the first time point', () => {
    expect(sheetName(['Day 0', 'Day 14'], new Date('2026-03-20T00:00:00Z'))).toBe('comparison-Day-0-2026-03-20.png');
    expect(sheetName([], new Date('2026-03-20T00:00:00Z'))).toBe('comparison-2026-03-20.png');
  });
});
