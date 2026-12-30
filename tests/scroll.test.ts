// The scroll engine: the arithmetic behind every moving thing on the page.
//
// These are the parts that can be tested without a browser - how far through
// the screen something is, and what each effect asks for at that point. The
// browser suites cover the listener itself.

import { describe, expect, it } from 'vitest';
import { progress, entering, settle } from '../src/ui/scroll';

/** A rect the way the browser would give it. */
function rect(top: number, height: number): DOMRect {
  return {
    top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

const VH = 800;

describe('progress through the screen', () => {
  it('is 0 when the element has not reached the bottom of the screen', () => {
    expect(progress(rect(VH, 400), VH)).toBe(0);
  });

  it('is 1 once the element has left the top', () => {
    expect(progress(rect(-400, 400), VH)).toBe(1);
  });

  it('is a half when the element sits in the middle of its travel', () => {
    // Travel is height + viewport = 1200. Half of that is 600, so the top is
    // at 800 - 600 = 200.
    expect(progress(rect(200, 400), VH)).toBeCloseTo(0.5, 6);
  });

  it('never leaves 0..1, however far off screen', () => {
    for (const top of [-9999, -800, 0, 800, 9999]) {
      const p = progress(rect(top, 400), VH);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });

  it('does not divide by zero on an element with no height', () => {
    expect(Number.isFinite(progress(rect(0, 0), 0))).toBe(true);
  });
});

describe('entering', () => {
  it('is 0 below the fold and 1 once fully past the top', () => {
    expect(entering(rect(VH + 10, 300), VH)).toBe(0);
    expect(entering(rect(-400, 300), VH)).toBe(1);
  });

  it('rises as the element comes up the screen', () => {
    const a = entering(rect(700, 300), VH);
    const b = entering(rect(400, 300), VH);
    expect(b).toBeGreaterThan(a);
  });

  it('treats an element taller than the screen by the screen, not its height', () => {
    // A 4000px section should be fully "entered" after one screen of travel,
    // otherwise its text would still be fading in halfway down the section.
    expect(entering(rect(VH - VH, 4000), VH)).toBeCloseTo(1, 6);
  });
});

describe('settle', () => {
  it('starts at 0, ends at 1', () => {
    expect(settle(0)).toBe(0);
    expect(settle(1)).toBe(1);
  });

  it('is already most of the way there at the halfway point', () => {
    // The point of the ease: movement arrives quickly and then stops, rather
    // than crawling the whole distance.
    expect(settle(0.5)).toBeGreaterThan(0.8);
  });

  it('never goes backwards', () => {
    let last = -1;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const v = settle(t);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });
});

// ---------------------------------------------------------------------- reel
// The reel's routes are stored ready to use, with their hash already on them,
// because that is how the menu stores them and the two are built from the
// same place. Passing one through href() a second time encodes the hash into
// %23%2F and the link goes nowhere - which is exactly what happened, and what
// this guards.

import { reelBlocks } from '../src/core/reel';
import type { Vault } from '../src/core/vault';
import type { SectionSchema, Rec } from '../src/core/types';

function fakeVault(schemas: SectionSchema[], recs: Rec[] = []): Vault {
  return {
    schemas: () => schemas,
    allUserRecords: () => recs,
  } as unknown as Vault;
}

function section(id: string, name: string, group: string, order = 0): SectionSchema {
  return { id, name, icon: '', group, fields: [], titleField: 'x', order };
}

describe('the reel', () => {
  it('gives every route a usable address, never a doubly-encoded one', () => {
    const blocks = reelBlocks(fakeVault([section('gellan', 'Gellan ladders', 'Preformulation')]), false);
    for (const b of blocks) {
      for (const i of b.items) {
        expect(i.to.startsWith('#/')).toBe(true);
        expect(i.to).not.toContain('%2F');
        expect(i.to).not.toContain('%23');
      }
    }
  });

  it('puts a section under the heading it already carries', () => {
    const blocks = reelBlocks(
      fakeVault([
        section('gellan', 'Gellan ladders', 'Preformulation', 1),
        section('qbd1', 'Target profile', 'Quality by Design', 2),
      ]),
      false,
    );
    const pre = blocks.find((b) => b.title === 'Preformulation');
    // The chapter's own screen leads its block, then its sections.
    expect(pre?.items.map((i) => i.label)).toEqual(['Overview', 'Gellan ladders']);
    expect(pre?.shot).toContain('preform');
  });

  it('counts entries per section and says how many are started', () => {
    const recs = [
      { id: 'a', col: 'gellan', createdAt: 10, updatedAt: 20, data: {} },
      { id: 'b', col: 'gellan', createdAt: 11, updatedAt: 30, data: {} },
    ] as Rec[];
    const blocks = reelBlocks(
      fakeVault(
        [section('gellan', 'Gellan ladders', 'Preformulation', 1), section('snf', 'SNF', 'Preformulation', 2)],
        recs,
      ),
      false,
    );
    const pre = blocks.find((b) => b.title === 'Preformulation')!;
    expect(pre.entries).toBe(2);
    expect(pre.started).toBe(1);
    expect(pre.total).toBe(2);
    // items[0] is the chapter's Overview row, so the section is items[1].
    const gellan = pre.items.find((i) => i.label === 'Gellan ladders')!;
    expect(gellan.last).toBe(30);
  });

  it('gives every block a different anchor, so the menu can jump to one', () => {
    const blocks = reelBlocks(fakeVault([section('a', 'A', 'Preformulation')]), false);
    const keys = blocks.map((b) => b.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('includes the app\u2019s own screens, so nothing is missing from the scroll', () => {
    const blocks = reelBlocks(fakeVault([]), false);
    const every = blocks.flatMap((b) => b.items.map((i) => i.to));
    expect(every).toContain('#/backup');
    expect(every).toContain('#/appearance');
  });
});
