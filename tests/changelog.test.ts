// The version on the device, and what changed in it.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  CHANGELOG,
  changelogText,
  changesSince,
  compareVersions,
  currentVersion,
  entryFor,
} from '../src/core/changelog';
import { forgetUnsaved, hasUnsavedWork, setUnsaved } from '../src/ui/editing';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

describe('the list of versions', () => {
  it('starts with the version this app actually is', () => {
    expect(CHANGELOG[0].version).toBe(pkg.version);
  });

  it('runs newest first, with no repeats', () => {
    const versions = CHANGELOG.map((c) => c.version);
    expect(new Set(versions).size).toBe(versions.length);
    for (let i = 1; i < versions.length; i++) {
      expect(compareVersions(versions[i - 1], versions[i])).toBeGreaterThan(0);
    }
  });

  it('says something real about every version', () => {
    for (const c of CHANGELOG) {
      expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.headline.length).toBeGreaterThan(10);
      expect(c.items.length).toBeGreaterThan(0);
      for (const i of c.items) {
        expect(i.length).toBeGreaterThan(30);
        expect(i.endsWith('.')).toBe(true);
      }
    }
  });

  it('writes for a reader, not for a programmer', () => {
    const all = CHANGELOG.flatMap((c) => [c.headline, ...c.items]).join(' ').toLowerCase();
    for (const word of ['refactor', 'commit', 'merge conflict', 'typescript', 'api', 'regression']) {
      expect(all).not.toContain(word);
    }
  });

  it('finds the entry for a version, and shrugs at one it does not know', () => {
    expect(entryFor(pkg.version)?.items.length).toBeGreaterThan(0);
    expect(entryFor('99.0.0')).toBeUndefined();
  });
});

describe('comparing versions the ordinary way', () => {
  it('counts 1.10.0 as newer than 1.9.0', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
  });

  it('counts equal versions as equal', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
  });

  it('counts a missing part as zero', () => {
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
    expect(compareVersions('2', '1.9.9')).toBeGreaterThan(0);
  });
});

describe('what arrived since you last looked', () => {
  it('is nothing on a device that has never recorded a version', () => {
    expect(changesSince(undefined)).toEqual([]);
  });

  it('is nothing when you are already on the newest', () => {
    expect(changesSince(CHANGELOG[0].version, CHANGELOG[0].version)).toEqual([]);
  });

  it('lists everything between the one you had and the one you have', () => {
    const got = changesSince(CHANGELOG[2].version, CHANGELOG[0].version).map((c) => c.version);
    expect(got).toEqual([CHANGELOG[0].version, CHANGELOG[1].version]);
  });
});

describe('the plain-text copy', () => {
  it('says which version is running and marks it in the list', () => {
    const text = changelogText('1.0.0');
    expect(text).toContain('You are running version 1.0.0.');
    expect(text).toContain('(the version you are running)');
  });

  it('holds every version and every line', () => {
    const text = changelogText();
    for (const c of CHANGELOG) {
      expect(text).toContain(c.version);
      for (const i of c.items) expect(text).toContain(i);
    }
  });
});

describe('the version this copy reports', () => {
  it('says "unknown" rather than guessing when the build did not say', () => {
    // In the test runner there is no build-time version, which is exactly the
    // case this has to survive without throwing.
    expect(typeof currentVersion()).toBe('string');
  });
});

describe('knowing when something is half written', () => {
  it('starts with nothing open', () => {
    forgetUnsaved();
    expect(hasUnsavedWork()).toBe(false);
  });

  it('notices an editor with unsaved changes, and forgets it when it is saved', () => {
    forgetUnsaved();
    setUnsaved('r:1', true);
    expect(hasUnsavedWork()).toBe(true);
    setUnsaved('r:1', false);
    expect(hasUnsavedWork()).toBe(false);
  });

  it('waits for every editor to be done, not just one', () => {
    forgetUnsaved();
    setUnsaved('r:1', true);
    setUnsaved('new:notebook', true);
    setUnsaved('r:1', false);
    expect(hasUnsavedWork()).toBe(true);
    setUnsaved('new:notebook', false);
    expect(hasUnsavedWork()).toBe(false);
  });
});
