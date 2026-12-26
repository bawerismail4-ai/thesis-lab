import { describe, it, expect, vi } from 'vitest';
import { startUpdateChecks, browserDeps, CHECK_EVERY_MS, type UpdateCheckDeps } from '../src/core/swUpdate';

function harness(over: Partial<UpdateCheckDeps> = {}) {
  const listeners: Record<string, (() => void)[]> = {};
  let asked = 0;
  const checks: { at: number; asked: boolean }[] = [];
  let timerFn: (() => void) | null = null;
  const deps: UpdateCheckDeps = {
    online: () => true,
    visible: () => true,
    on: (e, f) => void (listeners[e] = [...(listeners[e] ?? []), f]),
    off: (e, f) => void (listeners[e] = (listeners[e] ?? []).filter((g) => g !== f)),
    every: (f) => {
      timerFn = f;
      return 7;
    },
    stop: () => void (timerFn = null),
    onCheck: (at, ok) => void checks.push({ at, asked: ok }),
    now: () => 1000,
    ...over,
  };
  const reg = { update: async () => void asked++ };
  return {
    deps,
    reg,
    checks,
    listeners,
    asked: () => asked,
    fire: (e: string) => (listeners[e] ?? []).forEach((f) => f()),
    tick: () => timerFn?.(),
    running: () => timerFn !== null,
  };
}

describe('asking whether there is a new version', () => {
  it('asks once as soon as it starts, without waiting for the first interval', () => {
    const h = harness();
    startUpdateChecks(h.reg, h.deps);
    expect(h.asked()).toBe(1);
  });

  it('asks again on a timer', () => {
    const h = harness();
    startUpdateChecks(h.reg, h.deps);
    h.tick();
    h.tick();
    expect(h.asked()).toBe(3);
  });

  it('asks when the app comes back to the front, which is the phone case', () => {
    // An iPhone home-screen app is frozen and resumed, never re-loaded, so
    // this is the ONLY moment a check can happen there.
    const h = harness();
    startUpdateChecks(h.reg, h.deps);
    h.fire('visibilitychange');
    expect(h.asked()).toBe(2);
  });

  it('does not ask when it comes back hidden', () => {
    let seen = true;
    const h = harness({ visible: () => seen });
    startUpdateChecks(h.reg, h.deps);
    seen = false;
    h.fire('visibilitychange');
    expect(h.asked()).toBe(1);
  });

  it('asks when the network returns', () => {
    const h = harness();
    startUpdateChecks(h.reg, h.deps);
    h.fire('online');
    expect(h.asked()).toBe(2);
  });

  it('skips the check offline rather than failing it, because offline is normal here', () => {
    const h = harness({ online: () => false });
    startUpdateChecks(h.reg, h.deps);
    expect(h.asked()).toBe(0);
    expect(h.checks).toEqual([{ at: 1000, asked: false }]);
  });

  it('does not poll while the app is in the background', () => {
    const h = harness({ visible: () => false });
    startUpdateChecks(h.reg, h.deps);
    h.tick();
    expect(h.asked()).toBe(0);
  });

  it('reports every attempt, so a screen can say when it last asked', () => {
    const h = harness();
    startUpdateChecks(h.reg, h.deps);
    h.tick();
    expect(h.checks).toEqual([
      { at: 1000, asked: true },
      { at: 1000, asked: true },
    ]);
  });

  it('stops the timer and lets go of both listeners when told to stop', () => {
    const h = harness();
    const stop = startUpdateChecks(h.reg, h.deps);
    expect(h.running()).toBe(true);
    stop();
    expect(h.running()).toBe(false);
    expect(h.listeners['visibilitychange']).toEqual([]);
    expect(h.listeners['online']).toEqual([]);
  });

  it('does nothing, and does not throw, where the browser has no service worker', () => {
    const h = harness();
    const stop = startUpdateChecks(null, h.deps);
    expect(h.asked()).toBe(0);
    expect(h.running()).toBe(false);
    expect(() => stop()).not.toThrow();
  });

  it('checks every half hour: free enough to leave on, soon enough to matter', () => {
    expect(CHECK_EVERY_MS).toBe(30 * 60 * 1000);
    const h = harness();
    const every = vi.fn(() => 7);
    startUpdateChecks(h.reg, { ...h.deps, every });
    expect(every).toHaveBeenCalledWith(expect.any(Function), CHECK_EVERY_MS);
  });

  it('listens for visibility on the document and for the network on the window', () => {
    // They live on different objects; getting it wrong means a listener that
    // never fires, which is exactly the bug this file exists to prevent.
    const doc: string[] = [];
    const win: string[] = [];
    const stub = (name: string, value: unknown) =>
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    stub('document', { addEventListener: (e: string) => doc.push(e), removeEventListener: () => {} });
    stub('window', { addEventListener: (e: string) => win.push(e), removeEventListener: () => {} });
    const d = browserDeps();
    d.on('visibilitychange', () => {});
    d.on('online', () => {});
    expect(doc).toEqual(['visibilitychange']);
    expect(win).toEqual(['online']);
  });
});
