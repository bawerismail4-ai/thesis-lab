/**
 * Makes a big backup file out of a small one, to see how the app copes with a
 * notebook the size of a whole PhD.
 *
 *   npx vite-node scripts/big-backup.ts <in.tlbackup> <passcode> <count> <out.tlbackup> [section] [rounds]
 *
 * With `rounds`, the file is also re-locked with that many rounds of PBKDF2 and
 * a fresh salt, which is how a backup made by an older version of the app is
 * imitated for testing.
 *
 * It opens the real backup with its real passcode, adds `count` made-up
 * entries to one section, chains each of them into the tamper-evident ledger
 * exactly as the app would, and writes the file back out under the same
 * passcode. Nothing here talks to the network, and the file never leaves the
 * folder it is written into.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { openBackup, packSnapshot, BACKUP_FORMAT_VERSION } from '../src/core/backup';
import { deriveKey, encryptBytes, makeVerifier, randomBytes, toB64 } from '../src/core/crypto';
import { linkEntry } from '../src/core/ledger';
import type { LedgerEntry } from '../src/core/ledger';
import type { Rec, SectionSchema } from '../src/core/types';
import { COL_SCHEMA } from '../src/core/types';

const [inPath, passcode, countArg, outPath, sectionArg, roundsArg] = process.argv.slice(2);
if (!inPath || !passcode || !countArg || !outPath) throw new Error('usage: big-backup.ts <in> <passcode> <count> <out> [section]');
const count = Number(countArg);
const section = sectionArg ?? 'notebook';

const bytes = new Uint8Array(readFileSync(inPath));
const { header, key, snapshot } = await openBackup(bytes, passcode);

const schemaRec = snapshot.records.find((r) => r.col === COL_SCHEMA && (r.data as unknown as SectionSchema).id === section);
if (!schemaRec) throw new Error(`No such section in that backup: ${section}`);
const schema = schemaRec.data as unknown as SectionSchema;
const titleField = schema.titleField;
const dateField = schema.dateField;
const longField = schema.fields.find((f) => f.type === 'longtext' && f.id !== titleField)?.id;
const numField = schema.fields.find((f) => f.type === 'number')?.id;

/** Words a real notebook would hold, so that searching has something to chew on. */
const WORDS = 'gellan DDM mannitol sumatriptan viscosity gelation mucoadhesion osmolality droplet spray angle pH clarity filtration autoclave rheology frequency sweep storage modulus nasal cast deposition recovery assay peak area retention'.split(' ');
const pick = (i: number, n: number) => Array.from({ length: n }, (_, k) => WORDS[(i * 7 + k * 3) % WORDS.length]).join(' ');

const day = 86_400_000;
const start = Date.UTC(2025, 0, 6);
const made: Rec[] = [];
for (let i = 0; i < count; i++) {
  const at = start + Math.floor(i / 4) * day + (i % 4) * 3_600_000;
  const data: Record<string, unknown> = { [titleField]: `Run ${String(i + 1).padStart(4, '0')} \u2013 ${WORDS[i % WORDS.length]}` };
  if (dateField) data[dateField] = new Date(at).toISOString().slice(0, 10);
  if (longField) data[longField] = `${pick(i, 18)}. Batch F${(i % 12) + 1}, ${pick(i + 3, 14)}.`;
  if (numField) data[numField] = Math.round((20 + (i % 37) * 1.7) * 100) / 100;
  made.push({ id: `big-${i.toString(36)}-${(i * 2654435761) % 1e9}`, col: section, createdAt: at, updatedAt: at, data: data as Rec['data'] });
}

// Chain every new entry into the ledger, the same way a real save does.
const ledger: LedgerEntry[] = [...(snapshot.ledger ?? [])];
for (const rec of made) {
  const entry = await linkEntry(ledger[ledger.length - 1], {
    at: rec.updatedAt,
    label: `Saved \u201c${String(rec.data[titleField])}\u201d`,
    recordId: rec.id,
    col: rec.col,
    op: 'put',
    after: rec,
  });
  ledger.push(entry);
}

const payload = packSnapshot({ ...snapshot, records: [...snapshot.records, ...made], ledger });

// Normally the file keeps the key it already had. With `rounds`, it is locked
// again with a different number of rounds, under the same passcode.
let outKey = key;
let outHeader = { ...header };
if (roundsArg) {
  const rounds = Number(roundsArg);
  const salt = randomBytes(16);
  outKey = await deriveKey(passcode, salt, rounds);
  const verifier = await makeVerifier(outKey);
  outHeader = { ...header, salt: toB64(salt), iterations: rounds, verifier: { iv: toB64(verifier.iv), ct: toB64(verifier.ct) } };
}

const sealed = await encryptBytes(outKey, payload);
const enc = new TextEncoder();
const head = enc.encode(JSON.stringify({ ...outHeader, version: BACKUP_FORMAT_VERSION, iv: toB64(sealed.iv) }));
const u32 = (n: number) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n);
  return b;
};
const magic = enc.encode('TLBACKUP');
const out = new Uint8Array(magic.length + 4 + head.length + sealed.ct.byteLength);
out.set(magic, 0);
out.set(u32(head.length), magic.length);
out.set(head, magic.length + 4);
out.set(new Uint8Array(sealed.ct), magic.length + 4 + head.length);
writeFileSync(outPath, out);
console.log(
  `${outPath}: ${snapshot.records.length + made.length} records (${made.length} new in "${schema.name}"), ` +
    `${(out.length / 1e6).toFixed(1)} MB, ${outHeader.iterations} rounds`,
);
