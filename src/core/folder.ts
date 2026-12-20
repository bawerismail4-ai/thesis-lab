// Writing backups into a folder you choose, by the app itself.
//
// Chrome and Edge on a laptop can be given lasting permission to one folder —
// Documents/Thesis backups, a Dropbox folder, a USB stick. The app then writes
// the backup there without asking each time. The folder handle is kept in the
// device's own database, never sent anywhere, and the file written is the same
// encrypted backup file you would save by hand.
//
// Safari on iPhone has no such thing, so on a phone the app prepares the file
// and opens the Share sheet instead; that is handled in the Backup page.

const FOLDER_KEY = 'backupFolder';

/** Can this browser be given a folder to write into? */
export function supportsFolder(): boolean {
  return typeof window !== 'undefined' && typeof (window as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

type Dir = FileSystemDirectoryHandle;

interface MetaStore {
  getMeta<T>(key: string): Promise<T | undefined>;
  setMeta(key: string, value: unknown): Promise<void>;
  deleteMeta(key: string): Promise<void>;
}

/** Ask for a folder. Returns null if the person closed the picker. */
export async function chooseFolder(): Promise<Dir | null> {
  if (!supportsFolder()) return null;
  try {
    const pick = (window as unknown as { showDirectoryPicker: (o: object) => Promise<Dir> }).showDirectoryPicker;
    return await pick({ id: 'thesis-lab-backups', mode: 'readwrite', startIn: 'documents' });
  } catch {
    return null; // cancelled, or refused
  }
}

type Perm = 'granted' | 'prompt' | 'denied';

interface WithPermission {
  queryPermission?(d: { mode: string }): Promise<Perm>;
  requestPermission?(d: { mode: string }): Promise<Perm>;
}

/**
 * Does the app still have permission to write there? Browsers forget it when
 * the tab is closed, and only a tap from the person can ask for it again,
 * which is why `ask` is false unless a button was just pressed.
 */
export async function folderPermission(dir: Dir, ask = false): Promise<Perm> {
  const h = dir as unknown as WithPermission;
  try {
    const now = (await h.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
    if (now === 'granted' || !ask) return now;
    return (await h.requestPermission?.({ mode: 'readwrite' })) ?? 'denied';
  } catch {
    return 'denied';
  }
}

export async function rememberFolder(store: MetaStore, dir: Dir | null): Promise<void> {
  if (dir) await store.setMeta(FOLDER_KEY, dir);
  else await store.deleteMeta(FOLDER_KEY);
}

export async function rememberedFolder(store: MetaStore): Promise<Dir | null> {
  return (await store.getMeta<Dir>(FOLDER_KEY)) ?? null;
}

/** Write one file into the folder. Returns the name written. */
export async function writeToFolder(dir: Dir, name: string, bytes: Uint8Array): Promise<string> {
  const file = await dir.getFileHandle(name, { create: true });
  const w = await file.createWritable();
  await w.write(bytes as unknown as BufferSource);
  await w.close();
  return name;
}

export async function folderFileNames(dir: Dir): Promise<string[]> {
  const names: string[] = [];
  // Older typings do not know about the async iterator these handles have.
  for await (const [name, handle] of dir as unknown as AsyncIterable<[string, { kind: string }]>) {
    if (handle.kind === 'file') names.push(name);
  }
  return names;
}

export async function deleteFromFolder(dir: Dir, name: string): Promise<void> {
  await dir.removeEntry(name);
}

// ---------------------------------------------------------------------------
// The parts that are plain logic, so they can be tested without a browser
// ---------------------------------------------------------------------------

/** The time inside a backup file name, or null if it is not one of ours. */
export function parseBackupFileName(name: string): number | null {
  const m = /^thesis-lab-backup-(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})(?:-auto)?\.tlbackup$/.exec(name);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as unknown as number[];
  const t = new Date(y, mo - 1, d, h, mi).getTime();
  return Number.isNaN(t) ? null : t;
}

/**
 * Which files in the folder are old backups that may go. Anything that is not
 * one of our backup files is left completely alone — the folder may be the
 * person's own Documents folder.
 */
export function folderFilesToPrune(names: string[], keep: number, keepDays = 14): string[] {
  const ours = names
    .map((name) => ({ name, at: parseBackupFileName(name) }))
    .filter((e): e is { name: string; at: number } => e.at !== null)
    .sort((a, b) => b.at - a.at);
  const keepSet = new Set(ours.slice(0, Math.max(1, keep)).map((e) => e.name));
  const days = new Set<string>();
  for (const e of ours) {
    const day = new Date(e.at).toDateString();
    if (days.has(day)) continue;
    days.add(day);
    if (days.size <= keepDays) keepSet.add(e.name);
  }
  return ours.filter((e) => !keepSet.has(e.name)).map((e) => e.name);
}

export interface AutoBackupInput {
  /** When a backup was last made, by hand or automatically. */
  lastBackupAt: number | null;
  /** When the notebook last changed. */
  lastChangeAt: number | null;
  /** How often at most to write one automatically. */
  everyHours: number;
  now?: number;
}

/**
 * Should the app write a backup right now?
 *
 * Only when there is something new to save. Writing an identical backup every
 * hour would fill the folder with copies of the same thing and push the useful
 * older ones out.
 */
export function dueForAutoBackup(i: AutoBackupInput): boolean {
  const now = i.now ?? Date.now();
  if (i.lastChangeAt === null) return false; // nothing has ever been entered
  if (i.lastBackupAt === null) return true; // there is data and no backup at all
  if (i.lastChangeAt <= i.lastBackupAt) return false; // nothing new since the last one
  return now - i.lastBackupAt >= i.everyHours * 3600_000;
}
