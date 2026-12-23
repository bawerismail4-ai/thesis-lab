import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { openExport } from '../src/export/openData';
import { buildPdf } from '../src/export/pdf';
import { unzip } from '../src/export/unzip';

const PASS = 'violet kettle maple otter';
const IT = 1000;
let n = 0;

async function withForm() {
  const v = new Vault(new ThesisDB('supexp-' + ++n));
  await v.setup(PASS, IT);
  await v.create(
    'supervision',
    { meetingDate: '1/3/2026', discussed: 'The gellan ladder, 0.1 to 1.0 %w/v.' },
    'form',
  );
  return v;
}

/**
 * The supervision forms are an ordinary section, so the exports carry them
 * without being told about them by name. That is worth a test: it is exactly
 * the kind of thing that looks absent when you search the export code for
 * the word "supervision", and the next person to look will search for it.
 */
describe('supervision forms in the exports', () => {
  it('are in the open-format ZIP as their own folder', async () => {
    const v = await withForm();
    const files = await unzip((await openExport(v)).bytes);
    const paths = files.map((f) => f.path);
    expect(paths).toContain('sections/Supervision forms/entries.csv');
    expect(paths).toContain('sections/Supervision forms/fields.json');
  });

  it('carry the answers, not just the headings', async () => {
    const v = await withForm();
    const files = await unzip((await openExport(v)).bytes);
    const csv = files.find((f) => f.path === 'sections/Supervision forms/entries.csv');
    const text = new TextDecoder().decode(csv!.bytes);
    expect(text).toContain('1/3/2026');
    expect(text).toContain('gellan ladder');
  });

  it('are counted in the export summary', async () => {
    const v = await withForm();
    const counts = (await openExport(v)).counts;
    expect(counts.perSection.find((p) => p.name === 'Supervision forms')?.count).toBe(1);
  });

  it('are in the whole-thesis PDF', async () => {
    const v = await withForm();
    const pdf = await buildPdf(v, { kind: 'all' }, {} as never);
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdf.blob.arrayBuffer()));
    expect(text).toMatch(/Supervision/);
    expect(text).toContain('1/3/2026');
  });
});
