import { describe, it, expect } from 'vitest';
import { idTime, newId } from '../src/core/id';

describe('identifiers', () => {
  it('are unique over many at once', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20_000; i++) seen.add(newId());
    expect(seen.size).toBe(20_000);
  });

  it('sort into the order they were made', () => {
    // The point of the whole file. Made in a tight loop, so most of these
    // share a millisecond - which is exactly the case that used to lose the
    // order and let a rising set of readings be drawn as falling.
    const ids = Array.from({ length: 2000 }, () => newId());
    expect([...ids].sort()).toEqual(ids);
  });

  it('keep a fixed width, so sorting the text sorts by time', () => {
    const ids = Array.from({ length: 200 }, () => newId());
    expect(new Set(ids.map((x) => x.length))).toEqual(new Set([16]));
  });

  it('carry the time they were made', () => {
    const before = Date.now();
    const id = newId();
    const after = Date.now();
    const ms = parseInt(id.slice(0, 9), 36);
    expect(ms).toBeGreaterThanOrEqual(before);
    expect(ms).toBeLessThanOrEqual(after + 1);
  });

  it('an identifier from before this scheme carries no time', () => {
    // Twelve random bytes in base 36, which is what identifiers used to be.
    // Their first nine characters decode to a moment thousands of years out,
    // so anything built on them - the results wall deciding whether it can
    // draw a direction - correctly treats their order as unrecoverable
    // instead of ordering them by a number that means nothing.
    expect(idTime('zzzzzzzzzzzzzzzz')).toBeNull();
    expect(idTime('aaaaaaaaaaaaaaaa')).toBeNull();
    expect(idTime('0000000000000000')).toBeNull();
    expect(idTime('short')).toBeNull();
    expect(idTime('')).toBeNull();
  });

  it('every identifier it makes does carry one', () => {
    for (let i = 0; i < 500; i++) expect(idTime(newId())).not.toBeNull();
  });

  it('do not give away anything beyond the time', () => {
    // Two made in the same millisecond differ only in the counter and the
    // random tail, so an identifier says when, and nothing about what.
    const a = newId();
    const b = newId();
    expect(a.slice(11)).not.toBe(b.slice(11));
  });
});
