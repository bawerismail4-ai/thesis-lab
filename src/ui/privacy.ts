// Keeping the screen private when you are not looking at it.
//
// Two separate things live here:
//  - the blur: while the app is in the background, the page is covered, so the
//    picture the phone keeps for the app switcher shows nothing readable;
//  - the panic lock: one press locks the app at once and leaves the dashboard
//    showing, so nobody reading over your shoulder sees where you were.

import type { Prefs } from '../core/prefs';

/** The class the cover is driven by, put on <body>. */
export const HIDDEN_CLASS = 'privacy-hidden';

/** How long after the app comes back the cover stays, so it cannot flicker off early. */
export const UNCOVER_DELAY_MS = 90;

/** Anything with a list of classes: the page itself, or a stand-in in a test. */
export interface Classed {
  classList: { toggle(name: string, on: boolean): unknown; contains(name: string): boolean };
}

export function setCovered(on: boolean, body: Classed = document.body) {
  body.classList.toggle(HIDDEN_CLASS, on);
}

export function isCovered(body: Classed = document.body): boolean {
  return body.classList.contains(HIDDEN_CLASS);
}

/**
 * Should the screen be covered right now? Only while the app is unlocked (a
 * locked app already shows nothing) and only if the blur is switched on.
 */
export function shouldCover(prefs: Pick<Prefs, 'privacyBlur'>, unlocked: boolean, hidden: boolean): boolean {
  return prefs.privacyBlur && unlocked && hidden;
}

/** Two presses of Escape close together mean panic, one does not. */
export const PANIC_WINDOW_MS = 700;

export class DoublePress {
  private last = Number.NEGATIVE_INFINITY;
  /** Returns true on the second press inside the window. */
  press(now: number): boolean {
    const quick = now - this.last <= PANIC_WINDOW_MS;
    // After it has fired, counting starts afresh: three presses are one panic,
    // not one and a half.
    this.last = quick ? Number.NEGATIVE_INFINITY : now;
    return quick;
  }
}
