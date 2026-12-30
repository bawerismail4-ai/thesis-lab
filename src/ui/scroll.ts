// Things that move as you scroll.
//
// WHY THIS FILE EXISTS
// Everything in the app so far has been still. Pictures with text on them.
// What makes a page feel expensive is not the picture, it is that the page
// responds to you: the background drifting slower than the words over it,
// a figure counting up as it arrives, a scene that stays put while the
// story beside it advances. None of that can be drawn in a mockup, which
// is why it has to be built to be judged.
//
// ONE SCROLL HANDLER, NOT TWENTY
// Every effect on a screen is driven from a single passive scroll listener
// that does its work inside one requestAnimationFrame. Each registered
// element is asked for the properties it wants set, and they are written in
// one pass. Twenty separate listeners each doing their own layout read is
// how a page like this turns into a slideshow on a phone.
//
// READS BEFORE WRITES
// getBoundingClientRect forces the browser to work out the layout. Doing
// that, then writing a style, then reading again, makes the browser redo it
// every time - "layout thrashing", and on an iPhone it is the difference
// between smooth and not. So every rect is read first, into an array, and
// only then is anything written.
//
// AND IT STOPS
// No scroll, no work. Screen off or tab in the background, no work. Anyone
// who has asked for reduced motion gets no movement at all and every effect
// settles immediately into its finished state - never its starting one,
// because the starting state of a fade is invisible.

import { stillness } from './reveal';

/** What one moving thing wants, given how far through the screen it is. */
export interface Mover {
  el: HTMLElement;
  /**
   * Called with the element's rect and the viewport height.
   * Returns the styles to set, or null to leave it alone this frame.
   */
  at(rect: DOMRect, vh: number): Record<string, string> | null;
  /** Set once, immediately, for anyone who does not want motion. */
  settled?: Record<string, string>;
}

/**
 * How far an element has travelled through the screen, 0 to 1.
 *
 * 0 when its top edge first touches the bottom of the screen, 1 when its
 * bottom edge leaves the top. This is the number almost every effect here
 * is a function of.
 */
export function progress(rect: DOMRect, vh: number): number {
  const span = rect.height + vh;
  if (span <= 0) return 0;
  const travelled = vh - rect.top;
  return Math.min(1, Math.max(0, travelled / span));
}

/** The same, but 0 while the element is still below the fold. */
export function entering(rect: DOMRect, vh: number): number {
  if (rect.top > vh) return 0;
  if (rect.bottom < 0) return 1;
  const span = Math.min(rect.height, vh) || 1;
  return Math.min(1, Math.max(0, (vh - rect.top) / span));
}

/** Ease that starts fast and settles, for anything arriving. */
export function settle(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Drive a set of movers from one scroll listener.
 *
 * Returns the function that stops it.
 */
export function drive(movers: Mover[]): () => void {
  if (!movers.length) return () => {};

  if (stillness()) {
    for (const m of movers) {
      // The finished state, not the starting one: a fade's start is
      // invisible, and someone who asked for less motion must still be able
      // to read the page.
      if (m.settled) Object.assign(m.el.style, m.settled);
    }
    return () => {};
  }

  let queued = false;
  let alive = true;

  const pass = () => {
    queued = false;
    if (!alive) return;
    const vh = innerHeight;
    // Read every rect first. Writing between reads makes the browser work
    // out the layout again for each one.
    const rects = movers.map((m) => m.el.getBoundingClientRect());
    for (let i = 0; i < movers.length; i++) {
      const r = rects[i]!;
      // Nothing to do for something far off screen.
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const want = movers[i]!.at(r, vh);
      if (want) Object.assign(movers[i]!.el.style, want);
    }
  };

  const ask = () => {
    if (queued || !alive) return;
    queued = true;
    requestAnimationFrame(pass);
  };

  const onVisible = () => {
    if (!document.hidden) ask();
  };

  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  document.addEventListener('visibilitychange', onVisible);
  ask();

  return () => {
    alive = false;
    removeEventListener('scroll', ask);
    removeEventListener('resize', ask);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

/**
 * A background that moves slower than the page over it.
 *
 * `depth` is how much slower: 0.3 means it travels 30% of the distance the
 * page does, so it reads as further away. Above about 0.5 it stops looking
 * like distance and starts looking like a bug.
 */
export function parallax(el: HTMLElement, depth = 0.3): Mover {
  return {
    el,
    settled: { transform: 'translate3d(0, 0, 0)' },
    at(rect, vh) {
      // How far the middle of this element is from the middle of the screen.
      const off = rect.top + rect.height / 2 - vh / 2;
      return { transform: `translate3d(0, ${(-off * depth).toFixed(1)}px, 0)` };
    },
  };
}

/** Grows very slightly as it arrives: the scene opening up, not zooming. */
export function breathe(el: HTMLElement, from = 1.12, to = 1): Mover {
  return {
    el,
    settled: { transform: `scale(${to})` },
    at(rect, vh) {
      const t = settle(entering(rect, vh));
      return { transform: `scale(${(from + (to - from) * t).toFixed(4)})` };
    },
  };
}

/** Fades and lifts into place as it enters, then is left alone. */
export function lift(el: HTMLElement, rise = 26): Mover {
  return {
    el,
    settled: { opacity: '1', transform: 'none' },
    at(rect, vh) {
      const t = settle(entering(rect, vh));
      if (t >= 0.999) return { opacity: '1', transform: 'none' };
      return {
        opacity: t.toFixed(3),
        transform: `translate3d(0, ${(rise * (1 - t)).toFixed(1)}px, 0)`,
      };
    },
  };
}

/**
 * A pinned scene: the picture holds still while the words beside it change.
 *
 * The element is expected to be `position: sticky`. This reports which step
 * of `steps` the reader has reached, as a fraction, by setting a custom
 * property the stylesheet and the component can both read.
 */
export function pinned(el: HTMLElement, onStep: (i: number, within: number) => void, steps: number): Mover {
  let last = -1;
  return {
    el,
    at(_rect, vh) {
      // The scroller is the element's parent, which is taller than the
      // screen by exactly the distance the story takes to tell.
      const box = el.parentElement?.getBoundingClientRect();
      if (!box) return null;
      const run = Math.max(1, box.height - vh);
      const t = Math.min(1, Math.max(0, -box.top / run));
      const exact = t * steps;
      const i = Math.min(steps - 1, Math.floor(exact));
      if (i !== last) {
        last = i;
        onStep(i, exact - i);
      }
      return null;
    },
  };
}

/**
 * The camera descending: the picture grows steadily as the page moves past,
 * so scrolling reads as flying down into the scene rather than past it.
 *
 * This is the move in the property films - sky, then city, then the building,
 * then one floor of it - and it works here because the campus render is a
 * photograph of a real model, so growing it is the camera closing in, not a
 * flat image being stretched.
 */
export function descend(el: HTMLElement, from = 1, to = 1.5): Mover {
  return {
    el,
    settled: { transform: `scale(${from})` },
    at(rect, vh) {
      const t = progress(rect, vh);
      return { transform: `scale(${(from + (to - from) * t).toFixed(4)})` };
    },
  };
}

/** Fades out as it leaves, so the words clear before the next scene arrives. */
export function fadeOut(el: HTMLElement, startAt = 0.45): Mover {
  return {
    el,
    settled: { opacity: '1' },
    at(rect, vh) {
      const t = progress(rect, vh);
      if (t < startAt) return { opacity: '1' };
      const g = Math.min(1, (t - startAt) / (1 - startAt));
      return { opacity: (1 - g).toFixed(3) };
    },
  };
}
