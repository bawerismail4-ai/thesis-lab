// Cards arrive as you reach them, instead of all being there at once.
//
// WHAT IT ACTUALLY DOES
// Every card on a screen starts a little low and a little faint, and lifts
// into place when it comes into view. That is all. It is the cheapest thing
// in this app that makes it feel considered rather than assembled, and it
// costs one IntersectionObserver per screen - no scroll handler, no work on
// any frame where nothing is entering.
//
// THE THREE RULES IT KEEPS
// 1. It never hides anything that cannot come back. If the observer never
//    fires - an old browser, a screen with no scrolling, a printed page -
//    everything is visible, because the hidden state is only ever applied
//    by this file, and only after it has checked it can undo it.
// 2. Anyone who has asked their device to reduce motion gets no movement at
//    all, immediately.
// 3. It happens once per card. A card that fades every time it scrolls past
//    is a card you end up waiting for.

const SEEN = 'revealed';

export function stillness(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Watch a screen's cards.
 *
 * Returns the function that stops watching; call it when the screen goes.
 */
export function revealIn(root: HTMLElement | null): () => void {
  if (!root || stillness() || typeof IntersectionObserver !== 'function') return () => undefined;

  const cards = Array.from(root.querySelectorAll<HTMLElement>('.card, .report, .banner')).filter((el) => {
    // Never move something that is pinned to the screen.
    //
    // A sticky or fixed element that is sliding into place is a moving
    // target: a press can land on it at one position and be released at
    // another, and the browser then fires no click at all. The message
    // composer is sticky, and that is exactly what happened to it - the
    // button took the press and nothing was added to the conversation.
    // A transform also makes such an element a containing block, which
    // changes where it sticks. So these are left where they are.
    const how = getComputedStyle(el).position;
    return how !== 'sticky' && how !== 'fixed';
  });
  if (!cards.length) return () => undefined;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add(SEEN);
        io.unobserve(el);
      }
    },
    // WELL before it reaches the bottom of the screen - half a screen below
    // it - so that a card has finished arriving long before it is anywhere
    // you could touch it.
    //
    // It was first written the other way, to fire a little LATE, and that
    // was wrong in a way that only showed up under a test: a card just
    // below the fold was still transparent and still sliding when a scroll
    // brought it up, so a tap on a link inside it landed on empty air and
    // did nothing. A card you can reach must already be still.
    { rootMargin: '0px 0px 50% 0px', threshold: 0 },
  );

  for (let i = 0; i < cards.length; i++) {
    const el = cards[i];
    if (el.classList.contains(SEEN)) continue;
    el.classList.add('reveal');
    // A stagger, but a short one and only for the first few: a long cascade
    // down a screen of twenty cards is a screen you cannot read yet.
    if (i < 6) el.style.setProperty('--wait', `${i * 55}ms`);
    io.observe(el);
  }

  // Anything already on screen when the page opens should simply be there.
  // Waiting for the observer's first callback shows one empty frame, which
  // is exactly the flash this is meant to avoid.
  requestAnimationFrame(() => {
    for (const el of cards) {
      const r = el.getBoundingClientRect();
      // The same half-screen of grace as the observer above, so the first
      // paint and every later scroll agree about what is already here.
      if (r.top < innerHeight * 1.5 && r.bottom > 0) {
        el.classList.add(SEEN);
        io.unobserve(el);
      }
    }
  });

  return () => io.disconnect();
}
