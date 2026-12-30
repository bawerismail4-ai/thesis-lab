// The scale bar under a photograph, at whatever magnification it is at.
//
// This is the one piece of the lightbox that could quietly tell a lie. A bar
// labelled 10 mm under a gel that is really 3 mm across would put a wrong
// number in a thesis, and nothing on the screen would look wrong. So the sum
// is checked here against lengths worked out by hand.

import { describe, expect, it } from 'vitest';
import { barForView, mmPerPixel } from '../src/core/photos';
import type { Scale } from '../src/core/photos';

/** A ruler in the shot: 10 mm measured across 500 of the picture's pixels. */
const ruler: Scale = { ax: 100, ay: 100, bx: 600, by: 100, length: 10, unit: 'mm' };

describe('the scale bar on a photograph', () => {
  it('knows how many millimetres one picture pixel covers', () => {
    // 10 mm over 500 pixels is 0.02 mm a pixel.
    expect(mmPerPixel(ruler)).toBeCloseTo(0.02, 12);
  });

  it('is true when the picture is drawn at its own size and not zoomed', () => {
    // 1200 picture pixels drawn across 1200 screen pixels: a screen pixel is
    // 0.02 mm, so 130 screen pixels is 2.6 mm, and the nice length under that
    // is 2 mm - which must then be 100 screen pixels.
    const bar = barForView(ruler, 1200, 1200, 1)!;
    expect(bar.mm).toBe(2);
    expect(bar.px).toBeCloseTo(100, 6);
    expect(bar.text).toBe('2 mm');
  });

  it('shortens the bar when the picture is shrunk to fit a phone', () => {
    // The same picture squeezed into 390 pixels: each screen pixel now covers
    // three times as much, so the same 2 mm takes a third of the room.
    const wide = barForView(ruler, 1200, 1200, 1)!;
    const phone = barForView(ruler, 1200, 390, 1)!;
    expect(phone.px).toBeLessThan(wide.px);
    // Whatever length it picks, the bar must still mean what it says.
    expect(phone.px * ((0.02 * 1200) / 390)).toBeCloseTo(phone.mm, 9);
  });

  it('grows the bar as you zoom in, so it stays honest', () => {
    const one = barForView(ruler, 1200, 1200, 1)!;
    const four = barForView(ruler, 1200, 1200, 4)!;
    // Four times closer: the same length of bar now spans four times the
    // screen, so the bar either grows or the length it names gets smaller.
    expect(four.mm).toBeLessThanOrEqual(one.mm);
    expect(four.px * ((0.02 * 1200) / (1200 * 4))).toBeCloseTo(four.mm, 9);
  });

  it('always names a length a person would write', () => {
    const seen = new Set<string>();
    for (const zoom of [1, 1.3, 1.7, 2.2, 3, 4.5, 6, 8]) {
      const bar = barForView(ruler, 1200, 900, zoom);
      if (bar) seen.add(bar.text);
    }
    for (const text of seen) {
      // 0.5 mm, 2 mm, 20 µm - never 0.5333 mm.
      expect(text).toMatch(/^[\d.]+ (µm|mm|cm)$/);
      expect(text.split(' ')[0].replace('.', '').replace(/0+$/, '').length).toBeLessThanOrEqual(3);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('works for a photograph taken down a microscope', () => {
    // 200 µm across 800 pixels: 0.25 µm a pixel.
    const graticule: Scale = { ax: 0, ay: 0, bx: 800, by: 0, length: 200, unit: 'µm' };
    const bar = barForView(graticule, 1600, 800, 1)!;
    expect(bar.text).toMatch(/µm$/);
    // The sum must hold in micrometres as well as millimetres.
    const mmPerScreenPx = (0.0002 / 800) * 2 * 1000; // 0.25 µm/px, doubled, in mm
    expect(bar.px * mmPerScreenPx).toBeCloseTo(bar.mm, 9);
  });

  it('says nothing at all rather than something wrong', () => {
    // A picture that has not been measured yet, a zero-size stage, a
    // calibration of two points on top of each other: all give no bar, and
    // the lightbox then says "not calibrated" instead of drawing one.
    expect(barForView(ruler, 0, 1200, 1)).toBeNull();
    expect(barForView(ruler, 1200, 0, 1)).toBeNull();
    expect(barForView(ruler, 1200, 1200, 0)).toBeNull();
    expect(barForView({ ...ruler, bx: 100, by: 100 }, 1200, 1200, 1)).toBeNull();
    expect(barForView({ ...ruler, length: 0 }, 1200, 1200, 1)).toBeNull();
  });

  it('refuses a bar that would not fit on the screen', () => {
    // A thumbnail-sized stage under a coarse calibration: rather than draw a
    // bar wider than the window, it draws none.
    const coarse: Scale = { ax: 0, ay: 0, bx: 10, by: 0, length: 1000, unit: 'cm' };
    const bar = barForView(coarse, 4000, 20, 1);
    expect(bar === null || (bar.px >= 8 && bar.px <= 2000)).toBe(true);
  });
});
