// Each chapter carries the colour of the wing it belongs to.
//
// WHY
// Twelve rooms were rendered, each in its own design language. Giving each
// chapter the colour of its own wing means you know which part of the
// thesis you are in before you have read a word, the way you know which
// room of a building you are in without reading the door.
//
// WHERE THE NUMBERS CAME FROM, HONESTLY
// Not from the renders. I measured them first - the average hue of each of
// the twelve front walls, weighted by how colourful and how bright each
// pixel is - and they came back almost identical: between 30 and 41 degrees
// for ten of the twelve, which is amber. That is not a flaw in the rooms.
// Every interior in this campus is lit at night by warm light, so of course
// they all read warm. Only the UV bench (223 degrees, and barely coloured)
// and the DoE evaluation room (100 degrees) differ at all.
//
// So a colour taken from the render would tell you nothing. These hues are
// chosen instead, from the design language each wing was given and named
// after - onyx, meridian, strata, halo, terrace, tessera, oxide, solstice -
// spaced far enough apart to be told apart at a glance. They are a design
// decision, and this comment says so rather than dressing them up as a
// measurement.
//
export interface ChapterLight {
  /** The chapter's hue, 0-360. */
  hue: number;
  /** How much colour, 0-100. Kept low: this is a wash, not a paint. */
  sat: number;
  /** The wing's design language, which the colour comes from. */
  name: string;
}

export const LIGHTS: Record<string, ChapterLight> = {
  preformulation: { hue: 28, sat: 34, name: 'terrace amber' },
  qbd: { hue: 210, sat: 26, name: 'strata slate' },
  uv: { hue: 196, sat: 44, name: 'halo cyan' },
  doe: { hue: 268, sat: 28, name: 'tessera violet' },
  analysis: { hue: 44, sat: 36, name: 'solstice gold' },
  modelling: { hue: 44, sat: 30, name: 'solstice gold' },
  characterisation: { hue: 268, sat: 24, name: 'tessera violet' },
  supervision: { hue: 352, sat: 30, name: 'onyx burgundy' },
  supervisor: { hue: 352, sat: 30, name: 'onyx burgundy' },
  library: { hue: 352, sat: 24, name: 'onyx burgundy' },
  thesis: { hue: 44, sat: 30, name: 'solstice gold' },
  stability: { hue: 14, sat: 38, name: 'oxide rust' },
  materials: { hue: 158, sat: 26, name: 'meridian green' },
};

export function lightFor(route: string | undefined): ChapterLight | null {
  if (!route) return null;
  return LIGHTS[route] ?? null;
}

/**
 * The CSS custom properties a chapter's screen sets on itself.
 *
 * Returned as a plain object so the caller can spread it into a style
 * attribute, and so this file can be tested without a browser.
 */
export function lightStyle(light: ChapterLight | null): Record<string, string> {
  if (!light) return {};
  return {
    '--chapter-h': String(light.hue),
    '--chapter-s': `${light.sat}%`,
  };
}
