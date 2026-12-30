/**
 * The handful of icons the interface itself needs: menu, back, search, lock
 * and so on.
 *
 * These are drawn here as line art rather than taken from the emoji set,
 * for two reasons. An emoji is drawn by the operating system, so the same
 * button is a different picture on a phone, a Mac and a Windows laptop, and
 * several of them carry a colour and a cartoon style that sit oddly in a piece
 * of work going to an examiner. And unlike the section icons, these cannot be
 * turned off: a button with no label and no icon is a blank square, so they
 * ignore the icon preference and are always drawn.
 *
 * All of them are a single stroked path on a 24-unit grid, inheriting the
 * current text colour, so they match whatever palette is on and stay crisp at
 * any size.
 */

export type GlyphName =
  | 'menu'
  | 'home'
  | 'back'
  | 'search'
  | 'lock'
  | 'bench'
  | 'alert'
  | 'close'
  | 'trash'
  | 'shield'
  | 'music';

const PATHS: Record<GlyphName, React.ReactNode> = {
  // Two notes under a beam. Drawn rather than the emoji, like the rest of
  // the app's own buttons.
  music: (
    <>
      <path d="M9.2 17.4V5.6l9-1.8v11.4" />
      <circle cx="6.9" cy="17.6" r="2.3" />
      <circle cx="15.9" cy="15.4" r="2.3" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  back: (
    <>
      <path d="M15 5l-7 7 7 7" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M15.5 15.5L20 20" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  bench: (
    <>
      <path d="M9 3v6.2L4.6 17A2 2 0 0 0 6.3 20h11.4a2 2 0 0 0 1.7-3L15 9.2V3" />
      <path d="M8 3h8" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5L21 19.5H3z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.2v.1" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="M6.5 7l.9 12.2A1.8 1.8 0 0 0 9.2 21h5.6a1.8 1.8 0 0 0 1.8-1.8L17.5 7" />
      <path d="M10.3 11v6" />
      <path d="M13.7 11v6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.3l7 2.6v5.5c0 4.3-2.9 7.6-7 9.3-4.1-1.7-7-5-7-9.3V5.9z" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5L12 4l8 6.5" />
      <path d="M6.5 9.5V20h11V9.5" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
};

export function Glyph({ name, size = 20 }: { name: GlyphName; size?: number }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
