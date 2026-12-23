/**
 * How an icon is shown, which the student chooses.
 *
 * The app shipped with emoji throughout. They read quickly, but they are drawn
 * by the operating system, so the same notebook looks different on a phone, a
 * Mac and a Windows laptop, and their cartoon style sits oddly in work going to
 * an examiner.
 *
 * Initials in a tinted square were tried in their place and were worse: two
 * letters say nothing about what a section holds, and a column of them reads
 * like a filing cabinet rather than a notebook.
 *
 * So there are three ways to show one:
 *
 *   line     an icon drawn inside the app - see lineIcons.tsx
 *   symbol   the emoji, as before
 *   none     nothing at all, the label alone
 *
 * `line` is the default. It is drawn here rather than by the operating system,
 * so it is the same everywhere, takes the colours of whichever palette is
 * chosen, and holds one stroke weight throughout.
 */

import { LINE_ICONS, lineIconFor } from './lineIcons';
import { usePrefs } from './store';

export type IconStyle = 'line' | 'symbol' | 'none';

/**
 * The initials to stand for a name.
 *
 * No longer offered as a way to show icons - it reads as a filing cabinet - but
 * kept because a few places still want a short stand-in for a name where there
 * is no room to draw anything.
 *
 * Two letters: the FIRST and the LAST word that carries meaning. One word gives
 * its first two letters. First-and-last rather than first-and-second, because
 * the first two words of a name are often the two it shares with its
 * neighbour: this notebook has both "Checked against the source" and "Checked
 * in another program", and first-two makes both of them CA.
 */
export function monogram(label: string): string {
  const clean = label.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (!clean) return '\u00b7';
  const words = clean.split(/\s+/).filter(Boolean);
  const useful = words.filter((w) => !/^(of|in|the|and|a|an|for|to|on|at|by|with)$/i.test(w));
  const pick = useful.length ? useful : words;
  if (pick.length >= 2) return (pick[0]![0]! + pick[pick.length - 1]![0]!).toUpperCase();
  return pick[0]!.slice(0, 2).toUpperCase();
}

/**
 * One icon.
 *
 * `glyph` is whatever the section or the menu carries - usually an emoji, which
 * the drawn set reads as a statement of meaning rather than showing.
 * `label` is what it stands for, used to pick a drawn icon when the emoji is
 * unknown. The icon is always decorative: the label is beside it in the markup,
 * so a screen reader is not told the same thing twice.
 */
export function Icon({ glyph, label, style }: { glyph?: string; label: string; style?: IconStyle }) {
  // Read the preference here rather than making every caller pass it down:
  // there are a dozen places that show a section's icon, and threading the same
  // value through all of them is how one of them gets forgotten.
  const chosen = usePrefs().prefs.icons ?? 'line';
  const use = style ?? chosen;
  if (use === 'none') return null;
  if (use === 'symbol') {
    return (
      <span className="ico" aria-hidden="true">
        {glyph}
      </span>
    );
  }
  const name = lineIconFor(glyph, label);
  return (
    <span className="ico line-ico" aria-hidden="true" data-icon={name}>
      <svg
        viewBox="0 0 24 24"
        width="1.15em"
        height="1.15em"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {LINE_ICONS[name]}
      </svg>
    </span>
  );
}
