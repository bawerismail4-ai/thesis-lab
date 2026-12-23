/**
 * Something behind the work, drawn from the work.
 *
 * A plain white page is restful for ten minutes and institutional for a year,
 * and this app is going to be open for a year. So there is a layer behind
 * everything, and what it draws comes from the thesis rather than from a
 * stock pattern: the junction zones that make gellan gum set, the ring the
 * drug is built around, a release curve, the inside of a nose.
 *
 * THREE RULES IT HAS TO KEEP
 *
 * It must never be in the way. The readable part of this app is numbers, and
 * a number read wrongly is the whole risk. So the layer sits behind the
 * content at a fraction of full strength, takes no clicks, is hidden from a
 * screen reader, and is not printed at all - a figure that went to the
 * examiner with a watermark of gel ribbons across it would be a disaster.
 *
 * It must follow the palette. The art is an inline SVG drawn in
 * `currentColor`, so burgundy draws it in burgundy and midnight draws it in
 * its own blue. A picture file could not do that: there are fourteen
 * palettes, and fourteen copies of six pictures is how a 5 MB app happens.
 *
 * It must not move. Anything that drifts or breathes behind text is a
 * distraction at the bench and a problem for anyone who gets motion sick, so
 * none of these animate.
 *
 * WHY THERE IS A WASH AS WELL AS A DRAWING
 *
 * The first version was the drawing alone, and on a laptop it looked well
 * enough - but almost every part of this app is cards, and a card is opaque.
 * The drawing was therefore visible only in the gaps between them, and on a
 * phone, where cards run the full width, there are no gaps. The answer is
 * the one a designer would reach for anyway: the page is a tinted surface
 * and the cards are clean paper lying on it. The wash does that work, the
 * drawing gives it its texture, and the two together are what you can see
 * from across the room.
 */

import { useId } from 'react';

export type BackdropArt =
  | 'none'
  | 'gellan'
  | 'molecule'
  | 'release'
  | 'nasal'
  | 'spray'
  | 'grid';

export type BackdropStrength = 'faint' | 'soft' | 'present';

export const BACKDROPS: { id: BackdropArt; name: string; blurb: string }[] = [
  { id: 'none', name: 'Plain', blurb: 'Nothing behind the page.' },
  {
    id: 'gellan',
    name: 'Gellan network',
    blurb:
      'The double helices and the junction zones between them \u2014 what actually happens when your gel sets.',
  },
  {
    id: 'molecule',
    name: 'The molecule',
    blurb: 'The indole ring sumatriptan is built around, repeated as a lattice.',
  },
  {
    id: 'release',
    name: 'Release curves',
    blurb: 'Profiles climbing to a plateau, drawn faintly across the page.',
  },
  {
    id: 'nasal',
    name: 'Nasal contour',
    blurb: 'The turbinates as contour lines, the way a cast is drawn.',
  },
  {
    id: 'spray',
    name: 'Spray plume',
    blurb: 'A cone of droplets leaving an actuator.',
  },
  { id: 'grid', name: 'Graph paper', blurb: 'Fine engineering squares, and nothing else.' },
];

/** How strong each setting is, as an opacity. */
const STRENGTH: Record<BackdropStrength, number> = {
  // Low enough that text over it is unaffected, high enough to be seen on a
  // phone in daylight - which is where the faintest settings disappear.
  faint: 0.025,
  soft: 0.055,
  present: 0.1,
};

export function Backdrop({
  art,
  strength = 'soft',
  inline = false,
}: {
  art: BackdropArt;
  strength?: BackdropStrength;
  /**
   * Drawn inside a box rather than behind the whole app - which is how the
   * samples on the Appearance screen are drawn, so that what you choose
   * between is the thing itself rather than its name.
   */
  inline?: boolean;
}) {
  // A unique id per mount, because two SVGs on one page with the same
  // pattern id make the second one draw the first one's pattern.
  const uid = useId().replace(/:/g, '');
  if (art === 'none') return null;

  return (
    <div className={inline ? 'backdrop inline' : 'backdrop'} aria-hidden="true">
      {!inline && <div className="backdrop-wash" data-strength={strength} />}
      <svg
        className="backdrop-art"
        width="100%"
        height="100%"
        focusable="false"
        role="presentation"
        style={{ opacity: inline ? Math.min(1, STRENGTH[strength] * 9) : STRENGTH[strength] }}
      >
        <defs>{pattern(art, uid)}</defs>
        <rect width="100%" height="100%" fill={`url(#${uid}-p)`} />
      </svg>
    </div>
  );
}

function pattern(art: BackdropArt, uid: string) {
  const id = `${uid}-p`;
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4 } as const;

  switch (art) {
    /**
     * Gellan gum sets because its chains pair into double helices and those
     * helices are tied together by cations into junction zones. The pattern
     * is that: paired ribbons running across, with knots where they meet.
     */
    case 'gellan':
      return (
        <pattern id={id} width="132" height="88" patternUnits="userSpaceOnUse">
          <g transform="scale(0.733)">
          <path
            d="M0 30 Q30 10 60 30 T120 30 T180 30"
            {...line}
          />
          <path d="M0 42 Q30 22 60 42 T120 42 T180 42" {...line} />
          <path d="M0 90 Q30 70 60 90 T120 90 T180 90" {...line} />
          <path d="M0 102 Q30 82 60 102 T120 102 T180 102" {...line} />
          {/* The junction zones: where two helices are held together. */}
          <circle cx="60" cy="36" r="4.5" fill="currentColor" />
          <circle cx="150" cy="96" r="4.5" fill="currentColor" />
          <path d="M60 42 L60 90" {...line} strokeDasharray="4 6" />
          <path d="M150 36 L150 90" {...line} strokeDasharray="4 6" />
          </g>
        </pattern>
      );

    /**
     * The indole ring: a benzene fused to a five-membered ring, which is the
     * core sumatriptan and every other triptan is built on.
     */
    case 'molecule':
      return (
        <pattern id={id} width="112" height="99" patternUnits="userSpaceOnUse">
          <g {...line} transform="scale(0.8) translate(20 22)">
            {/* six-membered ring */}
            <path d="M0 18 L16 0 L38 0 L54 18 L38 36 L16 36 Z" />
            {/* fused five-membered ring */}
            <path d="M54 18 L76 11 L88 28 L74 45 L54 18" />
            {/* the side chain that makes it a triptan */}
            <path d="M88 28 L104 40 M104 40 L104 58" />
            <circle cx="104" cy="58" r="3.2" fill="currentColor" stroke="none" />
          </g>
          <g {...line} transform="scale(0.8) translate(90 84) scale(0.55)">
            <path d="M0 18 L16 0 L38 0 L54 18 L38 36 L16 36 Z" />
          </g>
        </pattern>
      );

    /** Profiles climbing to a plateau, as a release study draws them. */
    case 'release':
      return (
        <pattern id={id} width="176" height="112" patternUnits="userSpaceOnUse">
          <g transform="scale(0.8)">
          <path d="M0 130 C40 130 60 40 220 28" {...line} />
          <path d="M0 130 C50 130 80 70 220 52" {...line} />
          <path d="M0 130 C64 130 104 96 220 80" {...line} />
          <circle cx="60" cy="86" r="2.6" fill="currentColor" />
          <circle cx="120" cy="52" r="2.6" fill="currentColor" />
          <circle cx="180" cy="34" r="2.6" fill="currentColor" />
          <path d="M0 130 L220 130" {...line} strokeWidth={1} strokeDasharray="2 8" />
          </g>
        </pattern>
      );

    /** The turbinates, as a cast drawing shows them: nested contours. */
    case 'nasal':
      return (
        <pattern id={id} width="150" height="128" patternUnits="userSpaceOnUse">
          <g {...line} transform="scale(0.75)">
            <path d="M30 150 C30 92 58 40 104 22 C136 10 166 22 176 46" />
            <path d="M44 150 C44 98 70 52 108 36 C134 26 158 36 166 56" />
            <path d="M58 150 C58 104 82 64 112 50 C132 42 150 50 157 66" />
            {/* the three turbinates, as the scrolls they are */}
            <path d="M78 118 C96 112 114 116 120 126" />
            <path d="M74 96 C94 88 116 92 124 104" />
            <path d="M80 74 C98 66 118 70 126 82" />
          </g>
        </pattern>
      );

    /** A cone of droplets, which is what a nasal actuator makes. */
    case 'spray':
      return (
        <pattern id={id} width="128" height="128" patternUnits="userSpaceOnUse">
          <g fill="currentColor" transform="scale(0.8)">
            <circle cx="80" cy="18" r="2.2" />
            <circle cx="66" cy="42" r="1.8" />
            <circle cx="94" cy="44" r="1.8" />
            <circle cx="54" cy="70" r="2.4" />
            <circle cx="80" cy="66" r="1.5" />
            <circle cx="108" cy="72" r="2.2" />
            <circle cx="40" cy="100" r="1.7" />
            <circle cx="68" cy="96" r="2.3" />
            <circle cx="96" cy="102" r="1.6" />
            <circle cx="122" cy="98" r="2.1" />
            <circle cx="28" cy="132" r="2.2" />
            <circle cx="58" cy="128" r="1.5" />
            <circle cx="88" cy="134" r="2.4" />
            <circle cx="116" cy="126" r="1.8" />
            <circle cx="142" cy="136" r="2 " />
          </g>
          <g {...line} strokeWidth={1} strokeDasharray="3 9" transform="scale(0.8)">
            <path d="M80 14 L22 150" />
            <path d="M80 14 L138 150" />
          </g>
        </pattern>
      );

    case 'grid':
    default:
      return (
        <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse">
          <g transform="scale(0.8)">
          <path d="M80 0 L0 0 0 80" {...line} strokeWidth={1} />
          <path
            d="M16 0 L16 80 M32 0 L32 80 M48 0 L48 80 M64 0 L64 80 M0 16 L80 16 M0 32 L80 32 M0 48 L80 48 M0 64 L80 64"
            {...line}
            strokeWidth={0.5}
          />
          </g>
        </pattern>
      );
  }
}
