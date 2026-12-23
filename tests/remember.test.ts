import { beforeEach, describe, expect, it } from 'vitest';
import {
  forgetAllRemembered,
  readRemembered,
  rememberedCount,
  writeRemembered,
} from '../src/core/remember';

// The node test environment has no browser store, so stand one in.
class FakeStore {
  map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}

let store: FakeStore;
beforeEach(() => {
  store = new FakeStore();
  (globalThis as unknown as { localStorage: FakeStore }).localStorage = store;
});

describe('keeping how a screen was arranged', () => {
  it('gives back what was put in, with its type intact', () => {
    writeRemembered('sort:batches', 'f:code');
    writeRemembered('sortDesc:batches', true);
    expect(readRemembered('sort:batches')).toBe('f:code');
    expect(readRemembered('sortDesc:batches')).toBe(true);
  });

  it('says nothing is remembered when nothing is', () => {
    expect(readRemembered('sort:batches')).toBeUndefined();
  });

  it('forgets a value when it is set to undefined', () => {
    writeRemembered('a', 'x');
    writeRemembered('a', undefined);
    expect(readRemembered('a')).toBeUndefined();
  });

  it('keeps each section apart, because they are read differently', () => {
    writeRemembered('sort:batches', 'f:code');
    writeRemembered('sort:notebook', 'f:date');
    expect(readRemembered('sort:batches')).toBe('f:code');
    expect(readRemembered('sort:notebook')).toBe('f:date');
  });

  it('survives a value that is not readable, rather than throwing', () => {
    // Something else wrote over the key, or the store was corrupted. The
    // screen opening at its default beats the app refusing to open.
    store.setItem('thesis-lab-view:sort:batches', '{not json');
    expect(readRemembered('sort:batches')).toBeUndefined();
  });

  it('carries on when the store refuses to be written to', () => {
    // A phone in private mode, or a full store. Losing the arrangement is a
    // small annoyance; crashing on every click is not.
    (globalThis as unknown as { localStorage: unknown }).localStorage = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceededError'); },
      removeItem: () => {},
      key: () => null,
      length: 0,
    };
    expect(() => writeRemembered('sort:batches', 'f:code')).not.toThrow();
    expect(readRemembered('sort:batches')).toBeUndefined();
  });

  it('counts and clears only its own keys', () => {
    // The passcode, the device settings and the encrypted data live in the
    // same places. "Start screens fresh" must not touch any of them.
    store.setItem('thesis-lab-prefs', '{"theme":"dark"}');
    store.setItem('something-else', 'keep me');
    writeRemembered('sort:batches', 'f:code');
    writeRemembered('analysis.tab', 'stats');
    expect(rememberedCount()).toBe(2);

    expect(forgetAllRemembered()).toBe(2);
    expect(rememberedCount()).toBe(0);
    expect(store.getItem('thesis-lab-prefs')).toBe('{"theme":"dark"}');
    expect(store.getItem('something-else')).toBe('keep me');
  });

  it('removes every one of its keys, not every other one', () => {
    // Deleting from a list while walking it is the classic way to leave half
    // the entries behind.
    for (let i = 0; i < 20; i++) writeRemembered(`k${i}`, i);
    expect(rememberedCount()).toBe(20);
    forgetAllRemembered();
    expect(rememberedCount()).toBe(0);
  });

  it('keeps nothing under a name that is not its own', () => {
    writeRemembered('sort:batches', 'f:code');
    expect(store.getItem('sort:batches')).toBeNull();
    expect(store.getItem('thesis-lab-view:sort:batches')).toBe('"f:code"');
  });
});
