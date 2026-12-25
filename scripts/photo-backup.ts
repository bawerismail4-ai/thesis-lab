/**
 * Makes a backup file carrying a given number of photographs, to see how the
 * app copes with a notebook full of pictures.
 *
 *   npx vite-node scripts/photo-backup.ts <in.tlbackup> <passcode> <count> <out.tlbackup> <photoDir> [section]
 *
 * The photographs in <photoDir> are used over and over, each stored under its
 * own id so the app sees <count> separate files, spread across <count>/3
 * entries the way a real study spreads them. Nothing here talks to the
 * network, and the file never leaves the folder it is written into.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openBackup, packSnapshot, BACKUP_FORMAT_VERSION } from '../src/core/backup';
import { encryptBytes, toB64 } from '../src/core/crypto';
import { linkEntry } from '../src/core/ledger';
import type { LedgerEntry } from '../src/core/ledger';
import type { FileRef, Rec, SectionSchema } from '../src/core/types';
import { COL_SCHEMA } from '../src/core/types';

const [inPath, passcode, countArg, outPath, photoDir, sectionArg] = process.argv.slice(2);
if (!inPath || !passcode || !countArg || !outPath || !photoDir) {
  throw new Error('usage: photo-backup.ts <in> <passcode> <count> <out> <photoDir> [section]');
}
const count = Number(countArg);
// Formulation batches: a section every notebook has from the first day, with
// a photo field. Deliberately NOT the lab notebook, which is where
// big-backup.ts puts its ten thousand plain entries - the bench wants the
// photographed records on their own, so that opening "the first entry" opens
// one that actually has photographs in it.
const section = sectionArg ?? 'batches';

const bytes = new Uint8Array(readFileSync(inPath));
const { header, key, snapshot } = await openBackup(bytes, passcode);

const schemaRec = snapshot.records.find((r) => r.col === COL_SCHEMA && (r.data as unknown as SectionSchema).id === section);
if (!schemaRec) throw new Error(`No such section in that backup: ${section}`);
const schema = schemaRec.data as unknown as SectionSchema;
const photoField = schema.fields.find((f) => f.type === 'photos');
if (!photoField) throw new Error(`Section "${schema.name}" has no photo field`);
const titleField = schema.titleField;
const dateField = schema.dateField;

const sources = readdirSync(photoDir)
  .filter((n) => /\.(jpe?g|png)$/i.test(n))
  .sort()
  .map((n) => ({ name: n, bytes: new Uint8Array(readFileSync(`${photoDir}/${n}`)), mime: /\.png$/i.test(n) ? 'image/png' : 'image/jpeg' }));
if (!sources.length) throw new Error(`No photographs in ${photoDir}`);

const perEntry = 3;
const entries = Math.ceil(count / perEntry);
const day = 86_400_000;
const start = Date.UTC(2025, 0, 6);
const made: Rec[] = [];
const files: { id: string; bytes: Uint8Array }[] = [];
let photoNo = 0;

for (let i = 0; i < entries && photoNo < count; i++) {
  const at = start + i * day;
  const refs: FileRef[] = [];
  for (let k = 0; k < perEntry && photoNo < count; k++, photoNo++) {
    const src = sources[photoNo % sources.length];
    const id = `ph-${photoNo.toString(36)}-${(photoNo * 2654435761) % 1e9}`;
    files.push({ id, bytes: src.bytes });
    refs.push({ fileId: id, name: `bench-${photoNo + 1}.jpg`, mime: src.mime, size: src.bytes.byteLength });
  }
  const data: Record<string, unknown> = {
    [titleField]: `Photo set ${String(i + 1).padStart(4, '0')}`,
    [photoField.id]: refs,
  };
  if (dateField) data[dateField] = new Date(at).toISOString().slice(0, 10);
  made.push({ id: `phrec-${i.toString(36)}`, col: section, createdAt: at, updatedAt: at, data: data as Rec['data'] });
}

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

const payload = packSnapshot({
  ...snapshot,
  records: [...snapshot.records, ...made],
  files: [...snapshot.files, ...files],
  ledger,
});
const sealed = await encryptBytes(key, payload);
const enc = new TextEncoder();
const head = enc.encode(JSON.stringify({ ...header, version: BACKUP_FORMAT_VERSION, iv: toB64(sealed.iv) }));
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
const mb = (n: number) => (n / 1e6).toFixed(1);
console.log(
  `${outPath}: ${files.length} photographs in ${made.length} entries of "${schema.name}", ` +
    `${mb(files.reduce((s, f) => s + f.bytes.byteLength, 0))} MB of pictures, file ${mb(out.length)} MB`,
);
