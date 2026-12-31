// Identifiers that remember the order things were written in.
//
// These used to be twelve random bytes. That was fine for telling records
// apart and quietly wrong for everything else, because it threw away a
// piece of real information: which entry was written first.
//
// It mattered. Three entries saved in the same millisecond - which is what
// bringing in a spreadsheet, or a quick run of readings, actually does -
// have identical createdAt stamps, so the only thing left to order them by
// is the identifier. With random identifiers that order was luck, and a
// rising set of readings could be drawn falling.
//
// So the identifier now begins with the time it was made, in base 36, at a
// fixed width, followed by a counter that separates identifiers made within
// the same millisecond, and then randomness so that two devices writing at
// the same instant still cannot collide. Sorting the text sorts by time.
//
// Nine characters hold the millisecond clock well past the year 5000, so
// the width does not change and the sort does not break.

const STAMP = 9;
let lastMs = 0;
let seq = 0;

export function newId(): string {
  const now = Date.now();
  if (now === lastMs) {
    // 1,296 identifiers in one millisecond is far past anything this app
    // does; past that it borrows from the next millisecond rather than
    // handing back an identifier that sorts out of order.
    seq += 1;
    if (seq >= 36 * 36) {
      lastMs = now + 1;
      seq = 0;
    }
  } else {
    lastMs = Math.max(now, lastMs);
    seq = 0;
  }

  const stamp = lastMs.toString(36).padStart(STAMP, '0').slice(-STAMP);
  const count = seq.toString(36).padStart(2, '0');
  const b = new Uint8Array(4);
  crypto.getRandomValues(b);
  const rand = Array.from(b, (x) => x.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 5);
  return `${stamp}${count}${rand}`;
}

/** 2020-01-01 and 2200-01-01, as milliseconds. */
const FLOOR = 1_577_836_800_000;
const CEIL = 7_258_118_400_000;

/**
 * The moment an identifier was made, or null if it does not carry one.
 *
 * Identifiers written before this scheme are random, so their first nine
 * characters decode to a time that is almost never inside a plausible
 * range. Anything outside it is treated as carrying no time at all, which
 * keeps the old records honest rather than ordering them by a number that
 * means nothing.
 */
export function idTime(id: string): number | null {
  if (id.length !== 16) return null;
  const head = id.slice(0, STAMP);
  if (!/^[0-9a-z]+$/.test(head)) return null;
  const ms = parseInt(head, 36);
  if (!Number.isFinite(ms) || ms < FLOOR || ms > CEIL) return null;
  return ms;
}
