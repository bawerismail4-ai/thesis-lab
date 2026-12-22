/**
 * Opens a backup file and says what is inside it, without changing anything.
 *
 *   npx vite-node scripts/read-backup.ts <file.tlbackup> <passcode>
 *
 * Used by the benchmarks to prove that a backup the app made really opens
 * again, and by hand when a file needs checking. Nothing here talks to the
 * network.
 */
import { readFileSync } from 'node:fs';
import { openBackup } from '../src/core/backup';
import { COL_SCHEMA } from '../src/core/types';

const [path, passcode] = process.argv.slice(2);
if (!path || !passcode) throw new Error('usage: read-backup.ts <file.tlbackup> <passcode>');

const bytes = new Uint8Array(readFileSync(path));
const { header, snapshot } = await openBackup(bytes, passcode);
const user = snapshot.records.filter((r) => !r.col.startsWith('_'));
const sections = snapshot.records.filter((r) => r.col === COL_SCHEMA).length;
const pictures = snapshot.files.filter((f) => f.bytes.byteLength > 0);
const total = pictures.reduce((s, f) => s + f.bytes.byteLength, 0);
console.log(
  `${path}: version ${header.version}, ${header.iterations} rounds, ` +
    `${user.length} entries in ${sections} sections, ${pictures.length} photographs and files ` +
    `(${(total / 1e6).toFixed(1)} MB), ${snapshot.history.length} changes, ${(snapshot.ledger ?? []).length} ledger links`,
);
