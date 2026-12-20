import { describe, expect, it } from 'vitest';
import { backupFileName } from '../src/core/backup';
import { dueForAutoBackup, folderFilesToPrune, parseBackupFileName } from '../src/core/folder';

const DAY = 86_400_000;
const H = 3600_000;

describe('reading the time out of a backup file name', () => {
  it('reads back what backupFileName wrote', () => {
    const t = new Date(2026, 11, 20, 19, 41).getTime();
    const name = backupFileName(t);
    expect(parseBackupFileName(name)).toBe(t);
  });

  it('accepts the automatic ones too', () => {
    const t = new Date(2026, 0, 5, 7, 3).getTime();
    expect(parseBackupFileName(`thesis-lab-backup-2026-01-05_0703-auto.tlbackup`)).toBe(t);
  });

  it('ignores anything that is not one of ours', () => {
    for (const name of [
      'thesis.docx',
      'my notes.txt',
      'thesis-lab-backup.tlbackup',
      'thesis-lab-backup-2026-13-45_9999.tlbackup'.replace('9999', '99xx'),
      'backup-2026-01-05_0703.tlbackup',
      '.DS_Store',
    ]) {
      expect(parseBackupFileName(name)).toBe(null);
    }
  });
});

describe('tidying the backup folder', () => {
  const nameAt = (t: number) => backupFileName(t);

  it('leaves files that are not ours completely alone', () => {
    const t = Date.now();
    const names = ['thesis chapter 3.docx', 'HPLC run 12.csv', nameAt(t)];
    expect(folderFilesToPrune(names, 1)).toEqual([]);
  });

  it('keeps the newest N and one from each recent day', () => {
    const base = new Date(2026, 5, 10, 9).getTime();
    const today = [0, 1, 2, 3].map((i) => nameAt(base + i * H));
    const older = [1, 2, 3].map((d) => nameAt(base - d * DAY));
    const gone = folderFilesToPrune([...today, ...older, 'readme.txt'], 2);
    expect(gone).not.toContain('readme.txt');
    for (const n of older) expect(gone).not.toContain(n);
    expect(gone).toContain(today[0]);
    expect(gone).not.toContain(today[3]);
  });

  it('drops files older than the day window', () => {
    const base = new Date(2026, 5, 10, 9).getTime();
    const names = [0, 5, 20, 40].map((d) => nameAt(base - d * DAY));
    const gone = folderFilesToPrune(names, 1, 3);
    expect(gone).toEqual([names[3]]);
  });

  it('never empties the folder of backups', () => {
    const only = nameAt(Date.now());
    expect(folderFilesToPrune([only], 0)).toEqual([]);
  });
});

describe('when an automatic backup is due', () => {
  const now = Date.UTC(2026, 5, 10, 12);

  it('does nothing when nothing has ever been entered', () => {
    expect(dueForAutoBackup({ lastBackupAt: null, lastChangeAt: null, everyHours: 6, now })).toBe(false);
  });

  it('runs when there is data and no backup at all', () => {
    expect(dueForAutoBackup({ lastBackupAt: null, lastChangeAt: now - H, everyHours: 6, now })).toBe(true);
  });

  it('does nothing when nothing has changed since the last backup', () => {
    expect(dueForAutoBackup({ lastBackupAt: now - 48 * H, lastChangeAt: now - 50 * H, everyHours: 6, now })).toBe(false);
  });

  it('waits out the interval even when there are changes', () => {
    expect(dueForAutoBackup({ lastBackupAt: now - 2 * H, lastChangeAt: now - H, everyHours: 6, now })).toBe(false);
  });

  it('runs once the interval has passed and there are changes', () => {
    expect(dueForAutoBackup({ lastBackupAt: now - 7 * H, lastChangeAt: now - H, everyHours: 6, now })).toBe(true);
  });

  it('treats a change at the same moment as the backup as already saved', () => {
    const t = now - 10 * H;
    expect(dueForAutoBackup({ lastBackupAt: t, lastChangeAt: t, everyHours: 1, now })).toBe(false);
  });
});
