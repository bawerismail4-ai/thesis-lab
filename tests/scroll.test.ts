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
