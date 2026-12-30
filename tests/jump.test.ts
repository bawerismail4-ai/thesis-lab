// The box that goes anywhere has to put the right thing first.
//
// A finder that is usually right is worse than no finder, because you stop
// reading the list and press Enter on whatever is at the top. These tests
// are about the order, not about whether something was found at all.

import { describe, expect, it } from 'vitest';
import { score } from '../src/core/jump';

describe('how a name is scored', () => {
  it('puts an exact name above everything', () => {
    expect(score('stability', 'Stability')).toBeGreaterThan(score('stability', 'Stability study'));
  });

  it('puts the start of a name above the middle of one', () => {
    expect(score('spray', 'Spray performance')).toBeGreaterThan(score('spray', 'Nasal spray cast'));
  });

  it('finds the start of any word inside a name', () => {
    expect(score('gel', 'Ion-triggered gelation')).toBeGreaterThan(0);
  });

  it('prefers the shorter of two names that both match at the start', () => {
    expect(score('cal', 'Calibration')).toBeGreaterThan(score('cal', 'Calibration bench and its standards'));
  });

  it('ignores letter case', () => {
    expect(score('UV', 'uv and calibration')).toBeGreaterThan(0);
    expect(score('uv', 'UV and calibration')).toBeGreaterThan(0);
  });

  it('finds nothing for a query that is not there', () => {
    expect(score('zzz', 'Stability chambers')).toBe(0);
  });

  it('does not match letters scattered across a whole phrase', () => {
    // This is the real fault this guards. "stab" picked out the s of
    // "design" and the tab of "table", and so "The design table" came above
    // everything in the stability wing. One result like that and the box
    // stops being worth opening.
    expect(score('stab', 'The design table')).toBe(0);
    expect(score('stab', 'Stability chambers')).toBeGreaterThan(0);
  });

  it('still steps over a hyphen or a space', () => {
    // This is what the loose match is actually for: nobody types the
    // punctuation, and "Ion-triggered" should answer to "iontrig".
    expect(score('iontrig', 'Ion-triggered gelation')).toBeGreaterThan(0);
  });

  it('ranks a loose match below every real one', () => {
    const loose = score('iontrig', 'Ion-triggered gelation');
    expect(loose).toBeGreaterThan(0);
    expect(loose).toBeLessThan(score('ion', 'Ion-triggered gelation'));
  });

  it('scores an empty query as nothing at all', () => {
    expect(score('', 'Anything')).toBe(0);
    expect(score('   ', 'Anything')).toBe(0);
  });
});
