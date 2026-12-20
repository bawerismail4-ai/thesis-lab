// Merge restore: bring a backup together with what is already on this device,
// instead of throwing one of them away.
//
// The plain "restore" replaces everything. That is right after losing a phone,
// and wrong in the ordinary case: you backed up on Monday, worked on the
// laptop on Tuesday, and now want Monday's phone entries as well. Replacing
// would delete Tuesday.
//
// So this module compares the two sides record by record, using the record id
// (which never changes) and the time it was last saved, and sorts everything
// into four plain piles:
//
//   added     - in the backup only            -> will be added here
//   kept      - on this device only           -> stays, untouched
//   same      - identical on both sides       -> nothing to do
//   conflict  - different on both sides       -> you choose, one by one
//
// Two rules it never breaks: nothing on this device is ever deleted by a
// merge, and the device's own passcode does not change (records taken from
// the backup are re-encrypted with the key already in use here).

import { openBackup } from './backup';
import {
  COL_SCHEMA,
  COL_SECRET,
  COL_SETTINGS,
  SETTINGS_ID,
  type FieldDef,
  type Rec,
  type SectionSchema,
} from './types';
import type { Snapshot, Vault } from './vault';
import { collectFileIds } from './vault';

export type Side = 'device' | 'backup';
export type MergeKind = 'added' | 'kept' | 'same' | 'conflict';

/** One field that reads differently on the two sides. */
export interface FieldChange {
  field: string;
  label: string;
  device: string;
  backup: string;
}

export interface MergeItem {
  id: string;
  col: string;
  /** What this record is called, in the user's own words. */
  title: string;
  /** Which section it belongs to, named the way the menu names it. */
  section: string;
  kind: MergeKind;
  /** True for the app's own records (sections, settings, saved links). */
  internal: boolean;
  deviceAt?: number;
  backupAt?: number;
  /** Which side was saved later; 'tie' when both were saved at the same moment. */
  newer?: Side | 'tie';
  /** What will happen when the merge is applied. */
  choice: Side;
  /** For conflicts: the fields that read differently. */
  changes: FieldChange[];
  /** For conflicts: how many fields differ in all, including ones not listed. */
  changedFields: number;
}

export interface MergePlan {
  createdAt: number;
  items: MergeItem[];
  counts: { added: number; kept: number; same: number; conflict: number };
  /** Photos and files held in the backup that are not on this device. */
  newFiles: number;
}

const MAX_LISTED_CHANGES = 8;

// ---------- naming things ----------

function sectionNames(device: Rec[], backup: Rec[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const r of [...backup, ...device]) {
    if (r.col !== COL_SCHEMA) continue;
    const s = r.data as unknown as SectionSchema;
    if (s?.id && s?.name) names.set(s.id, `${s.icon ? s.icon + ' ' : ''}${s.name}`);
  }
  return names;
}

function fieldsOf(col: string, device: Rec[], backup: Rec[]): FieldDef[] {
  for (const r of [...device, ...backup]) {
    if (r.col !== COL_SCHEMA) continue;
    const s = r.data as unknown as SectionSchema;
    if (s?.id === col) return s.fields ?? [];
  }
  return [];
}

/** A short, human name for one record. */
export function recordTitle(rec: Rec, fields: FieldDef[], titleField?: string): string {
  if (rec.col === COL_SCHEMA) {
    const s = rec.data as unknown as SectionSchema;
    return s?.name ? `${s.name} — how the section is set up` : 'A section';
  }
  if (rec.col === COL_SETTINGS || rec.id === SETTINGS_ID) return 'App settings';
  if (rec.col === COL_SECRET) return 'A saved link or key';
  const keys = [titleField, 'title', 'name', 'code', 'batch', 'label'].filter(Boolean) as string[];
  for (const k of keys) {
    const v = rec.data?.[k];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 60);
  }
  for (const f of fields) {
    const v = rec.data?.[f.id];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 60);
  }
  return 'Untitled entry';
}

// ---------- describing values in plain language ----------

/** One field's value, written so it can be read in a list. */
export function describeValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'empty';
  if (typeof v === 'string') return v.length > 70 ? v.slice(0, 70).trimEnd() + '…' : v;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'ticked' : 'not ticked';
  if (Array.isArray(v)) {
    if (v.length === 0) return 'empty';
    if (v.every((x) => typeof x === 'string' || typeof x === 'number')) {
      const text = v.join(', ');
      return text.length > 70 ? `${v.length} values` : text;
    }
    return v.length === 1 ? '1 item' : `${v.length} items`;
  }
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (Array.isArray(o.rows)) return o.rows.length === 1 ? 'a table with 1 row' : `a table with ${o.rows.length} rows`;
    if (Array.isArray(o.steps)) return o.steps.length === 1 ? '1 step' : `${o.steps.length} steps`;
    if (Array.isArray(o.items)) return o.items.length === 1 ? '1 item' : `${o.items.length} items`;
    if (Array.isArray(o.values)) return `${o.values.length} readings`;
    const n = Object.keys(o).length;
    return n === 1 ? 'a filled-in panel' : `a filled-in panel (${n} parts)`;
  }
  return String(v);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Which fields read differently between two versions of the same record. */
export function fieldChanges(device: Rec, backup: Rec, fields: FieldDef[]): FieldChange[] {
  const labels = new Map(fields.map((f) => [f.id, f.label]));
  const keys = [...new Set([...Object.keys(device.data ?? {}), ...Object.keys(backup.data ?? {})])];
  const ordered = [
    ...fields.map((f) => f.id).filter((id) => keys.includes(id)),
    ...keys.filter((k) => !labels.has(k)),
  ];
  const out: FieldChange[] = [];
  for (const k of ordered) {
    const a = device.data?.[k];
    const b = backup.data?.[k];
    if (same(a, b)) continue;
    out.push({ field: k, label: labels.get(k) ?? k, device: describeValue(a), backup: describeValue(b) });
  }
  return out;
}

// ---------- the plan ----------

export interface PlanOptions {
  /** Keep the app's own records (sections, settings) out of the list. */
  hideInternal?: boolean;
}

/**
 * Work out what a merge would do. Nothing is written: this only reads the two
 * lists and sorts them. Conflicts start out set to whichever side was saved
 * later, which is almost always the one wanted, and can be changed one by one.
 */
export function planMerge(
  deviceRecords: Rec[],
  snapshot: Snapshot,
  deviceFileIds: Iterable<string> = [],
  createdAt = 0,
): MergePlan {
  const backupRecords = snapshot.records;
  const names = sectionNames(deviceRecords, backupRecords);
  const deviceById = new Map(deviceRecords.map((r) => [r.id, r]));
  const backupById = new Map(backupRecords.map((r) => [r.id, r]));
  const fieldCache = new Map<string, FieldDef[]>();
  const fieldsFor = (col: string) => {
    let f = fieldCache.get(col);
    if (!f) {
      f = fieldsOf(col, deviceRecords, backupRecords);
      fieldCache.set(col, f);
    }
    return f;
  };
  const titleFieldFor = (col: string) => {
    for (const r of [...deviceRecords, ...backupRecords]) {
      if (r.col !== COL_SCHEMA) continue;
      const s = r.data as unknown as SectionSchema;
      if (s?.id === col) return s.titleField;
    }
    return undefined;
  };

  const items: MergeItem[] = [];
  const ids = [...new Set([...deviceById.keys(), ...backupById.keys()])];
  for (const id of ids) {
    const d = deviceById.get(id);
    const b = backupById.get(id);
    const rec = (d ?? b) as Rec;
    const col = rec.col;
    const fields = fieldsFor(col);
    const internal = col.startsWith('_');
    const base = {
      id,
      col,
      internal,
      section: names.get(col) ?? (internal ? 'The app’s own setup' : col),
      title: recordTitle(rec, fields, titleFieldFor(col)),
      deviceAt: d?.updatedAt,
      backupAt: b?.updatedAt,
      changes: [] as FieldChange[],
      changedFields: 0,
    };
    if (d && !b) {
      items.push({ ...base, kind: 'kept', choice: 'device' });
    } else if (b && !d) {
      items.push({ ...base, kind: 'added', choice: 'backup' });
    } else if (d && b && same(d.data, b.data)) {
      items.push({ ...base, kind: 'same', choice: 'device' });
    } else if (d && b) {
      const changes = fieldChanges(d, b, fields);
      const newer: Side | 'tie' =
        b.updatedAt > d.updatedAt ? 'backup' : d.updatedAt > b.updatedAt ? 'device' : 'tie';
      items.push({
        ...base,
        kind: 'conflict',
        newer,
        choice: newer === 'backup' ? 'backup' : 'device',
        changes: changes.slice(0, MAX_LISTED_CHANGES),
        changedFields: changes.length,
      });
    }
  }

  // Newest first inside each pile, so the day's work is at the top.
  const rank: Record<MergeKind, number> = { conflict: 0, added: 1, kept: 2, same: 3 };
  items.sort(
    (a, b) =>
      rank[a.kind] - rank[b.kind] ||
      Math.max(b.backupAt ?? 0, b.deviceAt ?? 0) - Math.max(a.backupAt ?? 0, a.deviceAt ?? 0) ||
      a.title.localeCompare(b.title),
  );

  const counts = { added: 0, kept: 0, same: 0, conflict: 0 };
  for (const i of items) counts[i.kind]++;

  const here = new Set(deviceFileIds);
  const needed = new Set<string>();
  for (const r of backupRecords) collectFileIds(r.data, needed);
  const newFiles = snapshot.files.filter((f) => !here.has(f.id) && needed.has(f.id)).length;

  return { createdAt, items, counts, newFiles };
}

/** Change what happens to one record. Returns a new plan; the old one is untouched. */
export function choose(plan: MergePlan, id: string, side: Side): MergePlan {
  return {
    ...plan,
    items: plan.items.map((i) => (i.id === id && i.kind === 'conflict' ? { ...i, choice: side } : i)),
  };
}

/** Set every conflict at once, for people who know which side they trust. */
export function chooseAllConflicts(plan: MergePlan, side: Side): MergePlan {
  return {
    ...plan,
    items: plan.items.map((i) => (i.kind === 'conflict' ? { ...i, choice: side } : i)),
  };
}

/** What the merge will do, in one sentence. */
export function mergeSummary(plan: MergePlan): string {
  const taken = plan.items.filter((i) => i.kind === 'conflict' && i.choice === 'backup').length;
  const parts: string[] = [];
  parts.push(plan.counts.added === 1 ? '1 entry will be added' : `${plan.counts.added} entries will be added`);
  if (plan.counts.conflict) {
    parts.push(
      taken === 0
        ? `none of the ${plan.counts.conflict} differences will be taken from the backup`
        : `${taken} of ${plan.counts.conflict} differences will be taken from the backup`,
    );
  }
  if (plan.newFiles) parts.push(plan.newFiles === 1 ? '1 photo or file comes with it' : `${plan.newFiles} photos and files come with them`);
  parts.push('nothing on this device will be deleted');
  return parts.join(', ') + '.';
}

export interface MergeResult {
  added: number;
  replaced: number;
  keptAsIs: number;
  files: number;
}

/**
 * Carry out the plan. Records taken from the backup are written through the
 * normal save path, so they land encrypted with this device's passcode and
 * can be undone from Version history like any other change.
 */
export async function applyMerge(vault: Vault, snapshot: Snapshot, plan: MergePlan): Promise<MergeResult> {
  const backupById = new Map(snapshot.records.map((r) => [r.id, r]));
  const take = plan.items.filter((i) => i.choice === 'backup' && backupById.has(i.id));
  const added = take.filter((i) => i.kind === 'added').length;
  const replaced = take.filter((i) => i.kind === 'conflict').length;

  // Files first: a record must never point at a photo that is not there yet.
  const needed = new Set<string>();
  for (const i of take) collectFileIds(backupById.get(i.id)!.data, needed);
  let files = 0;
  for (const f of snapshot.files) {
    if (!needed.has(f.id)) continue;
    if (await vault.hasFile(f.id)) continue;
    await vault.putFileWithId(f.id, f.bytes);
    files++;
  }

  if (take.length) {
    await vault.apply(
      take.map((i) => ({ put: backupById.get(i.id)! })),
      `Merged ${take.length === 1 ? '1 entry' : take.length + ' entries'} from a backup`,
    );
  }
  return { added, replaced, keptAsIs: plan.counts.kept, files };
}

/** Open a backup and work out the merge in one go, writing nothing. */
export async function planMergeFromFile(
  vault: Vault,
  bytes: Uint8Array,
  passcode: string,
): Promise<{ snapshot: Snapshot; plan: MergePlan }> {
  const { header, snapshot } = await openBackup(bytes, passcode);
  const deviceRecords = vault.allRecords();
  const here = await vault.fileIds();
  return { snapshot, plan: planMerge(deviceRecords, snapshot, here, header.createdAt) };
}
