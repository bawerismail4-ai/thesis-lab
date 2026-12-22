// The list only a person with a phone in their hand can fill in: the wording,
// the counting, and the plain-text copy that can be kept with the thesis.

import { describe, expect, it } from 'vitest';
import {
  CRITICAL_CHECKS,
  DEVICE_CHECKS,
  checkReportText,
  describeDevice,
  emptyRecord,
  progressOf,
  stateOf,
  type DeviceCheckRecord,
} from '../src/core/deviceCheck';

const ids = DEVICE_CHECKS.map((c) => c.id);

describe('the list itself', () => {
  it('covers everything a phone has to prove', () => {
    for (const id of ['install', 'offline', 'camera', 'voice', 'timer', 'backup', 'passcode', 'pdf', 'word']) {
      expect(ids).toContain(id);
    }
  });

  it('has no repeated ids', () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tells you what to do and what you should see, every time', () => {
    for (const c of DEVICE_CHECKS) {
      expect(c.title.length).toBeGreaterThan(5);
      expect(c.why.length).toBeGreaterThan(20);
      expect(c.steps.length).toBeGreaterThanOrEqual(2);
      expect(c.expect.length).toBeGreaterThan(20);
      for (const s of c.steps) expect(s.length).toBeGreaterThan(10);
    }
  });

  it('marks the ones that would cost you data as important', () => {
    expect(CRITICAL_CHECKS).toContain('backup');
    expect(CRITICAL_CHECKS).toContain('passcode');
    expect(CRITICAL_CHECKS).toContain('offline');
    expect(CRITICAL_CHECKS).toContain('install');
    expect(CRITICAL_CHECKS).toContain('timer');
  });

  it('writes in plain words, with no jargon', () => {
    const all = DEVICE_CHECKS.map((c) => `${c.title} ${c.why} ${c.expect} ${c.steps.join(' ')}`).join(' ');
    for (const word of ['service worker', 'IndexedDB', 'PWA', 'cache', 'manifest', 'AES']) {
      expect(all.toLowerCase()).not.toContain(word.toLowerCase());
    }
  });
});

describe('counting what has been checked', () => {
  const rec = (results: DeviceCheckRecord['results']): DeviceCheckRecord => ({ results });

  it('starts with nothing checked', () => {
    const p = progressOf(emptyRecord());
    expect(p.worked).toBe(0);
    expect(p.untested).toBe(DEVICE_CHECKS.length);
    expect(p.done).toBe(false);
    expect(p.line).toMatch(/0 of \d+ checked/);
  });

  it('is not done while anything is untried', () => {
    const results: DeviceCheckRecord['results'] = {};
    for (const id of ids.slice(0, -1)) results[id] = { state: 'worked' };
    const p = progressOf(rec(results));
    expect(p.done).toBe(false);
    expect(p.untested).toBe(1);
  });

  it('says so plainly when everything passed', () => {
    const results: DeviceCheckRecord['results'] = {};
    for (const id of ids) results[id] = { state: 'worked' };
    const p = progressOf(rec(results));
    expect(p.done).toBe(true);
    expect(p.failed).toBe(0);
    expect(p.line).toMatch(/All \d+ checks passed/);
  });

  it('leads with the failures when something did not work', () => {
    const results: DeviceCheckRecord['results'] = {};
    for (const id of ids) results[id] = { state: 'worked' };
    results.timer = { state: 'failed', note: 'it went back to zero' };
    const p = progressOf(rec(results));
    expect(p.failed).toBe(1);
    expect(p.criticalFailed).toEqual(['timer']);
    expect(p.line).toMatch(/1 of \d+ did not work/);
  });

  it('names the important checks still to try', () => {
    const p = progressOf(rec({ backup: { state: 'worked' } }));
    expect(p.criticalLeft).not.toContain('backup');
    expect(p.criticalLeft).toContain('passcode');
  });

  it('reads an unanswered check as untested', () => {
    expect(stateOf(undefined, 'install')).toBe('untested');
    expect(stateOf(rec({ install: { state: 'failed' } }), 'install')).toBe('failed');
  });
});

describe('describing the device, without saying who you are', () => {
  it('names the phone and the browser', () => {
    expect(describeDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Version/17.0 Safari/605')).toBe(
      'iPhone, Safari',
    );
    expect(describeDevice('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537 Chrome/120 Mobile Safari/537')).toBe(
      'Android phone or tablet, Chrome',
    );
    expect(describeDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605 Version/17 Safari/605')).toBe(
      'Mac, Safari',
    );
  });

  it('falls back politely on something it does not know', () => {
    expect(describeDevice('something else entirely')).toBe('this device, this browser');
  });
});

describe('the plain-text copy', () => {
  const full: DeviceCheckRecord = {
    device: 'iPhone, Safari',
    version: '1.2.3',
    results: {
      install: { state: 'worked', at: 1 },
      timer: { state: 'failed', note: 'rang only after I opened the app', at: 2 },
    },
  };

  it('says which device and which version it is about', () => {
    const text = checkReportText(full, new Date('2026-12-22T10:00:00Z'));
    expect(text).toContain('iPhone, Safari');
    expect(text).toContain('1.2.3');
  });

  it('ticks what worked, flags what did not, and leaves the rest open', () => {
    const text = checkReportText(full);
    expect(text).toMatch(/\[x\] It installs on this device/);
    expect(text).toMatch(/\[!\] A timer still finishes/);
    expect(text).toMatch(/\[ \] The camera button/);
  });

  it('carries the note the person wrote', () => {
    expect(checkReportText(full)).toContain('rang only after I opened the app');
  });

  it('gathers the important failures at the end', () => {
    const text = checkReportText(full);
    expect(text).toContain('Important checks that did not work:');
    expect(text.split('Important checks that did not work:')[1]).toContain('A timer still finishes');
  });

  it('says the list belongs to this device alone', () => {
    expect(checkReportText(full)).toMatch(/kept on this device only/i);
    expect(checkReportText(full)).toMatch(/not part of a backup/i);
  });

  it('works even when nothing has been answered', () => {
    const text = checkReportText(undefined);
    expect(text).toContain('Thesis Lab');
    expect(text).toMatch(/\[ \]/);
  });
});
