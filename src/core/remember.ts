/**
 * Screens that come back the way you left them.
 *
 * A notebook is used the same way most days. If you always sort your batches
 * by code, having the app sort them by date every single time you open the
 * screen is a small insult repeated a hundred times. So the choices you make
 * about HOW a screen is arranged are kept, and the screen opens the way you
 * last had it.
 *
 * WHAT IS KEPT, AND WHAT IS DELIBERATELY NOT
 *
 * Kept: the arrangement. Which column you sort by and in which direction,
 * which tab or bench you were on, which status you were looking at, which
 * grouping. None of this is your data - it is a description of a view.
 *
 * NOT kept: what you type into a search box. Two reasons, and the second is
 * the one that matters.
 *
 *   1. A search box holds your own words, and those words can be about the
 *      work - "F7 cloudy", "batch failed". Everything you record is encrypted
 *      on this device; a remembered search term would sit outside that, in
 *      plain text, for no good reason.
 *   2. A search box that is still full when you come back SILENTLY HIDES
 *      entries. You open a section with forty entries, see three, and have no
 *      reason to suspect the other thirty-seven exist. In a laboratory
 *      notebook that is not a convenience, it is a hazard.
 *
 * The status filter is kept, because it is a named choice from a short list
 * rather than free text - but the screen says plainly when a filter is hiding
 * entries, and offers to clear it in one tap. A remembered filter must never
 * be able to mislead you about how much work you have.
 *
 * WHERE IT LIVES
 *
 * On this device only, in the browser's own small store, never in a backup.
 * How you like a screen arranged on your phone is not something to carry to
 * your laptop, and it is certainly not part of your results.
 */

import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'thesis-lab-view:';

/** Read one remembered value, or undefined if there is none worth having. */
export function readRemembered(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return undefined;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Keep one value. Passing undefined forgets it. */
export function writeRemembered(key: string, value: unknown): void {
  try {
    if (value === undefined) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // A full or disabled store is not a reason to stop working. The screen
    // simply opens at its default next time.
  }
}

/** Forget every remembered arrangement. Used by "Start screens fresh". */
export function forgetAllRemembered(): number {
  let n = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) {
      localStorage.removeItem(k);
      n++;
    }
  } catch {
    return n;
  }
  return n;
}

/** How many arrangements are being remembered, for the Settings screen. */
export function rememberedCount(): number {
  let n = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) n++;
    }
  } catch {
    return 0;
  }
  return n;
}

/**
 * Like useState, but the value survives leaving the screen and closing the app.
 *
 * `valid` is not optional decoration. A remembered choice can name something
 * that no longer exists - you sorted by a field and then deleted that field,
 * or a tab was renamed in a new version of the app. Without a check, the
 * screen would open empty or broken with no way for the student to see why.
 * With one, a stale value is quietly dropped and the default is used.
 *
 * `override` is for a value the URL supplies: following a link that says
 * "sorted by date" should show you that, not what you last chose.
 *
 * An override IS remembered. The first version of this did not remember one,
 * on the reasoning that a link is a passing instruction rather than a choice,
 * and the result was a screen that contradicted itself: you followed a link
 * to the rheology bench, worked there, came back from the menu, and were put
 * somewhere else, with nothing to explain it. The rule that actually matches
 * what a person expects is simpler and has no exceptions - a screen opens
 * where you last were, however you got there.
 */
export function useRemembered<T>(
  key: string,
  initial: T,
  opts: { valid?: (value: unknown) => boolean; override?: T | null } = {},
): [T, (next: T) => void] {
  const { valid, override } = opts;

  const [value, setValue] = useState<T>(() => {
    if (override != null) return override;
    const kept = readRemembered(key);
    if (kept === undefined) return initial;
    if (valid && !valid(kept)) return initial;
    return kept as T;
  });

  // A key that changes means a different screen - a different section, say -
  // so re-read rather than carrying one screen's arrangement onto another.
  useEffect(() => {
    if (override != null) {
      setValue(override);
      // Written down, not just shown: see the note above about a screen that
      // puts you somewhere other than where you were.
      writeRemembered(key, override);
      return;
    }
    const kept = readRemembered(key);
    if (kept === undefined || (valid && !valid(kept))) setValue(initial);
    else setValue(kept as T);
    // initial and valid are recreated on every render by most callers; the key
    // is what identifies the screen, and it is the thing worth watching.
    // initial and valid are recreated on every render by most callers; the
    // key and the override are what identify what should be on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, override]);

  const set = useCallback(
    (next: T) => {
      setValue(next);
      writeRemembered(key, next);
    },
    [key],
  );

  return [value, set];
}
