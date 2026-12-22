// The safety copy taken before the app changes how data is stored.
//
// Two things in this app can rewrite every stored row at once: raising the
// number of rounds the passcode is put through, and any future change to the
// shape of the database. Both are done inside a single transaction, so they
// either finish or leave nothing behind \u2014 but "should" is not good enough for
// a year of laboratory work. So before either one runs, a full encrypted
// backup is made, opened again, and checked against what is on the device. If
// that cannot be done, the change does not happen at all.
import { createBackup } from './backup';
import { keepBackup, verifyBackup, type KeptBackup } from './backupStore';
import type { Vault } from './vault';

export interface SafetyResult {
  ok: boolean;
  /** Plain-language account of what happened, for a toast or the change log. */
  message: string;
  kept?: KeptBackup;
  /** The file itself, so a caller can offer it for download if it wants to. */
  bytes?: Uint8Array;
}

/**
 * Make a backup, prove it opens again, and keep it on the device.
 *
 * `keep` is how many ordinary rolling backups the person has asked to keep;
 * safety copies themselves are never pruned.
 */
export async function safetyBackup(vault: Vault, passcode: string, keep = 5): Promise<SafetyResult> {
  let bytes: Uint8Array;
  let records: number;
  let files: number;
  try {
    const made = await createBackup(vault);
    bytes = made.bytes;
    records = made.info.records;
    files = made.info.files;
    // The device's own count, to compare against what comes back out.
    const onDevice = vault.allUserRecords().length;
    const report = await verifyBackup(bytes, passcode);
    if (!report.ok) {
      return { ok: false, message: `The safety backup could not be checked: ${report.problems.join(' ')}` };
    }
    if (report.records !== onDevice) {
      return {
        ok: false,
        message: `The safety backup holds ${report.records} entries but this device has ${onDevice}. Nothing has been changed.`,
      };
    }
    const kept = await keepBackup(vault.db, bytes, { createdAt: Date.now(), records, files }, 'safety', keep);
    return {
      ok: true,
      ...(kept ? { kept } : {}),
      bytes,
      message: `Safety backup made and checked: ${report.records} entries and ${report.files} files, opened again successfully.`,
    };
  } catch (e) {
    return { ok: false, message: `The safety backup could not be made: ${(e as Error).message}. Nothing has been changed.` };
  }
}

/**
 * The database version this build of the app expects. Kept here rather than
 * read off Dexie so a test can prove the two agree.
 */
export const SCHEMA_SEEN_KEY = 'schemaSeen';

/**
 * A restore point for the first unlock after the stored database has been
 * upgraded to a newer shape.
 *
 * It cannot run *before* the upgrade: the browser upgrades the database the
 * moment it is opened, which is long before anybody has typed a passcode, so
 * there is no key to encrypt a backup with at that point. What it can do — and
 * does — is notice that the shape changed, and take a verified backup at the
 * first possible moment afterwards, so there is always a file to go back to.
 *
 * The upgrades this app has made so far only add new tables and never touch,
 * move or re-encrypt a single stored row (there is a test that says so), which
 * is why "straight afterwards" is good enough.
 *
 * Returns null when the shape has not changed, so the usual unlock is silent.
 */
export async function safetyBackupAfterUpgrade(
  vault: Vault,
  passcode: string,
  dbVersion: number,
  keep = 5,
): Promise<SafetyResult | null> {
  const seen = (await vault.getMeta(SCHEMA_SEEN_KEY)) as number | undefined;
  if (typeof seen === 'number' && seen >= dbVersion) return null;
  // Nothing in the notebook yet? Then there is nothing to make a copy of.
  if (vault.allUserRecords().length === 0) {
    await vault.setMeta(SCHEMA_SEEN_KEY, dbVersion);
    return null;
  }
  const res = await safetyBackup(vault, passcode, keep);
  // Only tick it off once a good copy exists, so a failure is tried again.
  if (res.ok) await vault.setMeta(SCHEMA_SEEN_KEY, dbVersion);
  return res;
}
