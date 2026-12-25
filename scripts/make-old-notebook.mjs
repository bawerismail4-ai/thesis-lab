/**
 * Build tests/fixtures/old-notebook.tlb: a backup that looks like a notebook
 * made before the preformulation chapter was rewritten - the old section
 * names, the two fields that duplicated the inventory, four sections the app
 * has since retired, and one real measurement sitting in a field that the
 * update would otherwise remove.
 *
 * The browser suite restores it and presses the update button, which is the
 * only way to prove the thing works on the notebooks people actually have:
 * a notebook made today is already up to date and proves nothing.
 *
 * Run with:  npx vite-node scripts/make-old-notebook.mjs
 */
import 'fake-indexeddb/auto';
import { writeFileSync } from 'node:fs';
import { ThesisDB } from '../src/core/db.ts';
import { Vault } from '../src/core/vault.ts';
import { createBackup } from '../src/core/backup.ts';
import { templateLibrary } from '../src/templates/library.ts';

const PASS = 'violet kettle maple otter';
const v = new Vault(new ThesisDB('old-notebook'));
await v.setup(PASS, 1000);

const lib = new Map(templateLibrary().map((s) => [s.id, s]));
// The old names, exactly as the screenshot shows them.
const OLD = {
  'pre-binding': 'Drug and polymer interaction',
  'pre-compatibility': 'Drug and excipient compatibility',
  'pre-handover': 'What carries into the design',
  'pre-irritation': 'Irritation screening',
};
for (const [id, name] of Object.entries(OLD)) {
  const t = lib.get(id);
  if (!t) { console.error('missing template', id); continue; }
  await v.saveSchema({ ...t, name, description: 'The old wording.' }, 'old notebook');
}
// Materials as received, with the two fields that duplicated the inventory.
const mats = lib.get('pre-materials');
await v.saveSchema({
  ...mats,
  order: 30.1,
  fields: [
    { ...mats.fields.find((f) => f.id === 'material'), type: 'select',
      options: ['Sumatriptan succinate', 'Gellan gum (low acyl)', 'Dodecyl maltoside', 'Mannitol'] },
    ...mats.fields.filter((f) => f.id !== 'material'),
    { id: 'expiry', label: 'Expiry or retest date', type: 'date' },
    { id: 'coaNote', label: 'Where the certificate of analysis is filed', type: 'text' },
  ],
}, 'old notebook');
// And four sections the app has since retired, empty, as in the screenshot.
for (const [id, name, order] of [
  ['pre-solubility', 'Solubility and the calibration', 30.2],
  ['pre-hydration', 'Gellan hydration trials', 30.3],
  ['pre-gelation', 'Gelation screening', 30.6],
  ['pre-spray', 'Spray feasibility', 30.7],
]) {
  await v.saveSchema({
    id, name, icon: '🧪', group: 'Preformulation', description: 'A section the app has replaced.',
    titleField: 'title', order, fields: [{ id: 'title', label: 'What you did', type: 'text' }],
  }, 'old notebook');
}
// One real measurement, in a field the update would otherwise remove.
await v.create('pre-materials',
  { material: 'Gellan gum (low acyl)', appearance: 'off-white powder', expiry: '2027-06-30' },
  'a measurement that must survive');

const { bytes } = await createBackup(v);
writeFileSync(new URL('../tests/fixtures/old-notebook.tlb', import.meta.url), bytes);
console.log('wrote', bytes.length, 'bytes;', v.schemas().length, 'sections');
