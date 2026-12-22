/**
 * How an icon is shown, which the student chooses.
 *
 * The app shipped with emoji throughout. They read quickly, but they are
 * drawn by the operating system, so the same notebook looks different on a
 * phone, a Mac and a Windows laptop, and some of them look out of place in a
 * piece of work going to an examiner.
 *
 * There are three ways to show one, and the choice is a device preference:
 *
 *   symbol   the emoji, as before
 *   mono     a monogram: the section's initials in a tinted square
 *   none     nothing at all - the label alone
 *
 * The monogram is drawn from the LABEL, not from a table of icons, and that is
 * deliberate. The student can add, rename and remove sections without touching
 * any code, so a fixed set of drawn icons would leave every section they
 * invent without one. Initials always work, they never go out of date, and
 * they never say the wrong thing about the contents.
 */

import { usePrefs } from './store';

export type IconStyle = 'symbol' | 'mono' | 'none';

/**
 * The initials to stand for a name.
 *
 * Two letters: the FIRST and the LAST word that carries meaning. One word
 * gives its first two letters.
 *
 * First-and-last rather than first-and-second, because the first two words of
 * a name are often the two it shares with its neighbour. This notebook has
 * both "Checked against the source" and "Checked in another program": taking
 * the first two useful words makes both of them CA, and two squares reading
 * CA in the same menu tell you nothing. First-and-last gives CS and CP.
 */
export function monogram(label: string): string {
  const clean = label.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (!clean) return '·';
  const words = clean.split(/\s+/).filter(Boolean);
  // Skip the little words, which say nothing: "Ion-triggered gelation" should
  // not become "IO" when "IG" is the useful pair.
  const useful = words.filter((w) => !/^(of|in|the|and|a|an|for|to|on|at|by|with)$/i.test(w));
  const pick = useful.length ? useful : words;
  if (pick.length >= 2) return (pick[0]![0]! + pick[pick.length - 1]![0]!).toUpperCase();
  return pick[0]!.slice(0, 2).toUpperCase();
}

/**
 * One icon.
 *
 * `glyph` is whatever the section or the menu carries - usually an emoji.
 * `label` is what it stands for, used for the monogram and for the reading
 * aloud. The icon is always decorative: the label is beside it in the markup,
 * so a screen reader is not told the same thing twice.
 */
export function Icon({ glyph, label, style }: { glyph?: string; label: string; style?: IconStyle }) {
  // Read the preference here rather than making every caller pass it down:
  // there are a dozen places that show a section's icon, and threading the
  // same value through all of them is how one of them gets forgotten.
  const chosen = usePrefs().prefs.icons ?? 'symbol';
  const use = style ?? chosen;
  if (use === 'none') return null;
  if (use === 'mono') {
    return (
      <span className="ico mono-ico" aria-hidden="true" data-mono={monogram(label)}>
        {monogram(label)}
      </span>
    );
  }
  return (
    <span className="ico" aria-hidden="true">
      {glyph}
    </span>
  );
}
