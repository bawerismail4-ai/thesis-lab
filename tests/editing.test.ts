import { describe, expect, it } from 'vitest';
import {
  clearUnsaved,
  forgetUnsaved,
  hasUnsavedWork,
  setUnsaved,
  setWorthKeeping,
  workWorthKeeping,
} from '../src/ui/editing';

describe('asking before you lose something, without crying wolf', () => {
  it('separates "do not reload the page" from "worth asking about"', () => {
    forgetUnsaved();
    // A new entry whose date filled itself in: the page must not be reloaded
    // under it, but there is nothing here anybody would miss.
    setUnsaved('new-entry', true);
    expect(hasUnsavedWork()).toBe(true);
    expect(workWorthKeeping()).toBe(false);

    // Now something has actually been typed.
    setWorthKeeping('new-entry', true);
    expect(workWorthKeeping()).toBe(true);
  });

  it('forgets both when an editor closes', () => {
    forgetUnsaved();
    setUnsaved('e', true);
    setWorthKeeping('e', true);
    clearUnsaved('e');
    expect(hasUnsavedWork()).toBe(false);
    expect(workWorthKeeping()).toBe(false);
  });

  it('counts each editor separately', () => {
    forgetUnsaved();
    setWorthKeeping('a', true);
    setWorthKeeping('b', true);
    clearUnsaved('a');
    expect(workWorthKeeping()).toBe(true);
    clearUnsaved('b');
    expect(workWorthKeeping()).toBe(false);
  });
});
