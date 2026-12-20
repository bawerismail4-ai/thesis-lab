import { describe, expect, it } from 'vitest';
import { protection, spaceLine, type ProtectionInput } from '../src/core/storage';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 20, 12, 0, 0);

const base: ProtectionInput = {
  persistence: 'persisted',
  lastBackupAt: NOW - 2 * DAY,
  records: 40,
  reminderDays: 7,
  now: NOW,
};

describe('how safe the data is', () => {
  it('says there is nothing to lose when the notebook is empty', () => {
    const p = protection({ ...base, records: 0, lastBackupAt: null });
    expect(p.level).toBe('empty');
    expect(p.urgent).toBe(false);
  });

  it('is urgent when there is data and no backup has ever been made', () => {
    const p = protection({ ...base, lastBackupAt: null });
    expect(p.level).toBe('at-risk');
    expect(p.urgent).toBe(true);
    expect(p.headline).toMatch(/never made a backup/);
  });

  it('is urgent when the backup is older than the reminder', () => {
    const p = protection({ ...base, lastBackupAt: NOW - 9 * DAY });
    expect(p.level).toBe('at-risk');
    expect(p.urgent).toBe(true);
  });

  it('says how many days when the backup is very old', () => {
    const p = protection({ ...base, lastBackupAt: NOW - 40 * DAY });
    expect(p.headline).toMatch(/40 days old/);
  });

  it('is protected when the backup is recent and the storage is pinned', () => {
    const p = protection(base);
    expect(p.level).toBe('protected');
    expect(p.badge).toBe('Protected');
    expect(p.urgent).toBe(false);
    expect(p.headline).toMatch(/2 days ago/);
  });

  it('says "today" for a backup made this morning', () => {
    const p = protection({ ...base, lastBackupAt: NOW - 3 * 3600_000 });
    expect(p.headline).toMatch(/today/);
  });

  it('warns, without alarm, when the browser has not pinned the storage', () => {
    const p = protection({ ...base, persistence: 'not-persisted' });
    expect(p.level).toBe('watch');
    expect(p.urgent).toBe(false);
    expect(p.advice).toMatch(/Home Screen/);
  });

  it('words it differently when the browser cannot pin storage at all', () => {
    const p = protection({ ...base, persistence: 'unsupported' });
    expect(p.level).toBe('watch');
    expect(p.headline).toMatch(/will not promise/);
  });

  it('an old backup matters more than pinned storage', () => {
    const p = protection({ ...base, persistence: 'persisted', lastBackupAt: NOW - 30 * DAY });
    expect(p.level).toBe('at-risk');
  });

  it('mentions automatic backup when it is on', () => {
    expect(protection({ ...base, autoBackup: true }).advice).toMatch(/Automatic backup is on/);
    expect(protection({ ...base, autoBackup: true, lastBackupAt: NOW - 30 * DAY }).advice).toMatch(/has not run/);
  });

  it('never says everything is fine when it is not', () => {
    for (const lastBackupAt of [null, NOW - 8 * DAY, NOW - 365 * DAY]) {
      expect(protection({ ...base, lastBackupAt }).level).not.toBe('protected');
    }
  });
});

describe('the space line', () => {
  it('says nothing when the browser will not say', () => {
    expect(spaceLine({ persistence: 'persisted' })).toBe(null);
    expect(spaceLine({ persistence: 'persisted', usage: 100 })).toBe(null);
    expect(spaceLine({ persistence: 'persisted', usage: 100, quota: 0 })).toBe(null);
  });

  it('reports megabytes and gigabytes readably', () => {
    const line = spaceLine({ persistence: 'persisted', usage: 52 * 1024 ** 2, quota: 8 * 1024 ** 3 })!;
    expect(line).toContain('52 MB');
    expect(line).toContain('8.0 GB');
  });

  it('does not print a meaningless 0 % for a tiny notebook', () => {
    const line = spaceLine({ persistence: 'persisted', usage: 1024, quota: 8 * 1024 ** 3 })!;
    expect(line).toContain('under 0.1 %');
  });
});
