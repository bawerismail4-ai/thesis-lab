// The check the app runs on itself the moment the notebook opens.
//
// Three questions, all answerable without the network and without asking the
// person anything: did every stored row decrypt, does every entry still make
// sense as an entry, and does every photo an entry points at still exist. The
// answer is one plain-language sentence and, when something is wrong, a list
// of what to do about it.
import { collectFileIds, type DamagedRow, type Vault } from './vault';
import type { Rec } from './types';

export type CheckLevel = 'ok' | 'notice' | 'problem';

export interface SelfCheck {
  level: CheckLevel;
  /** One sentence. Always set. */
  headline: string;
  /** What to do, in plain words. Empty when there is nothing to do. */
  advice: string;
  /** The detail, one line each, for the person who wants it. */
  details: string[];
  counts: { records: number; damaged: number; missingFiles: number; odd: number };
}

/** Does this look like an entry at all? */
export function looksLikeRecord(r: unknown): r is Rec {
  const x = r as Partial<Rec> | null;
  return (
    !!x &&
    typeof x === 'object' &&
    typeof x.id === 'string' &&
    typeof x.col === 'string' &&
    typeof x.createdAt === 'number' &&
    typeof x.updatedAt === 'number' &&
    !!x.data &&
    typeof x.data === 'object'
  );
}

function describe(d: DamagedRow): string {
  const what =
    d.table === 'records'
      ? 'an entry'
      : d.table === 'history'
        ? 'a line of the undo history'
        : d.table === 'ledger'
          ? 'a line of the change log'
          : 'a stored file';
  return `${what} (${d.id}) could not be read`;
}

/**
 * Look over everything that was loaded. Pure apart from reading the vault, so
 * the wording can be tested without a browser.
 */
export async function selfCheck(v: Vault): Promise<SelfCheck> {
  const records = v.allRecords();
  const damaged = v.damaged;
  const odd: string[] = [];
  for (const r of records) if (!looksLikeRecord(r)) odd.push(`an entry in "${(r as Rec)?.col ?? '?'}" is not shaped like an entry`);

  // Every photo and file an entry points at should still be on the device.
  // The same walk the backup checker uses, so the two always agree.
  const wanted = new Set<string>();
  for (const r of records) collectFileIds(r.data, wanted);
  const have = new Set(await v.fileIds());
  const missing = [...wanted].filter((id) => !have.has(id));

  const counts = { records: records.length, damaged: damaged.length, missingFiles: missing.length, odd: odd.length };
  const details = [...damaged.map(describe), ...odd, ...missing.map((id) => `a picture or file an entry points at is missing (${id})`)];

  if (damaged.length > 0) {
    return {
      level: 'problem',
      headline:
        damaged.length === 1
          ? 'One thing on this device could not be read.'
          : `${damaged.length} things on this device could not be read.`,
      advice:
        'Nothing has been deleted, and the rest of your notebook opened normally. Restore your most recent backup onto this device to put back what could not be read \u2014 and do it before you add much more.',
      details,
      counts,
    };
  }
  if (missing.length > 0 || odd.length > 0) {
    return {
      level: 'notice',
      headline:
        missing.length > 0
          ? `${missing.length} picture${missing.length === 1 ? '' : 's'} or file${missing.length === 1 ? '' : 's'} an entry points at ${missing.length === 1 ? 'is' : 'are'} missing.`
          : 'An entry on this device is not shaped the way the app expects.',
      advice: 'The writing is all there. If you need the missing pictures, restore a backup made before they went.',
      details,
      counts,
    };
  }
  return {
    level: 'ok',
    headline: `Everything opened cleanly: ${records.length} item${records.length === 1 ? '' : 's'} read, nothing damaged.`,
    advice: '',
    details: [],
    counts,
  };
}
