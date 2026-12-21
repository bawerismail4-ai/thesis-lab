import { describe, expect, it } from 'vitest';
import { loadPrefs } from '../src/core/prefs';
import {
  DoublePress,
  HIDDEN_CLASS,
  PANIC_WINDOW_MS,
  UNCOVER_DELAY_MS,
  isCovered,
  setCovered,
  shouldCover,
} from '../src/ui/privacy';

const prefs = (over: Partial<{ privacyBlur: boolean }> = {}) => ({ privacyBlur: true, ...over });

describe('covering the screen', () => {
  it('covers only while the app is unlocked and in the background', () => {
    expect(shouldCover(prefs(), true, true)).toBe(true);
    expect(shouldCover(prefs(), true, false)).toBe(false);
    // A locked app already shows nothing worth hiding.
    expect(shouldCover(prefs(), false, true)).toBe(false);
    // Switched off by the person.
    expect(shouldCover(prefs({ privacyBlur: false }), true, true)).toBe(false);
  });

  it('is on by default, because a shoulder is easier to meet than a thief', () => {
    expect(loadPrefs().privacyBlur).toBe(true);
    // The two stricter ones are the person's own choice.
    expect(loadPrefs().panicLock).toBe(false);
    expect(loadPrefs().lockWhenHidden).toBe(false);
  });

  it('puts the class on the page and takes it off again', () => {
    // A stand-in for <body>: the tests run without a browser.
    const names = new Set<string>();
    const body = {
      classList: {
        toggle: (name: string, on: boolean) => (on ? names.add(name) : names.delete(name)),
        contains: (name: string) => names.has(name),
      },
    };
    expect(isCovered(body)).toBe(false);
    setCovered(true, body);
    expect(names.has(HIDDEN_CLASS)).toBe(true);
    expect(isCovered(body)).toBe(true);
    setCovered(false, body);
    expect(isCovered(body)).toBe(false);
  });

  it('waits a moment before uncovering, so the switcher picture stays blank', () => {
    expect(UNCOVER_DELAY_MS).toBeGreaterThan(0);
    expect(UNCOVER_DELAY_MS).toBeLessThan(500);
  });
});

describe('two presses of Escape mean panic', () => {
  it('ignores one press, acts on the second one close behind', () => {
    const twice = new DoublePress();
    expect(twice.press(1000)).toBe(false);
    expect(twice.press(1000 + PANIC_WINDOW_MS - 50)).toBe(true);
  });

  it('ignores a second press that comes too late', () => {
    const twice = new DoublePress();
    expect(twice.press(1000)).toBe(false);
    expect(twice.press(1000 + PANIC_WINDOW_MS + 50)).toBe(false);
  });

  it('starts counting again after it has fired, so three presses are not two panics', () => {
    const twice = new DoublePress();
    expect(twice.press(0)).toBe(false);
    expect(twice.press(100)).toBe(true);
    expect(twice.press(200)).toBe(false);
    expect(twice.press(300)).toBe(true);
  });
});
