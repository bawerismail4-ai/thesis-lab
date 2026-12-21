import { describe, expect, it } from 'vitest';
import {
  buildDocx,
  docxName,
  documentXml,
  fitExtent,
  imageSize,
  numberingXml,
  pictureExtension,
  runXml,
  stylesXml,
  tableXml,
  EMU_PER_INCH,
} from '../src/export/docx';
import { buildThesis, type ChapterInput, type LibraryEntry } from '../src/calc/thesis';
import { readZip } from './unzip';

const text = (b: Uint8Array) => new TextDecoder().decode(b);

/** A real, if tiny, PNG: signature, IHDR saying 40 x 25, and nothing else we read. */
function png(width: number, height: number): Uint8Array {
  const out = new Uint8Array(33);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const dv = new DataView(out.buffer);
  dv.setUint32(8, 13);
  out.set([0x49, 0x48, 0x44, 0x52], 12);
  dv.setUint32(16, width);
  dv.setUint32(20, height);
  return out;
}

function jpeg(width: number, height: number): Uint8Array {
  const out = new Uint8Array(20);
  const dv = new DataView(out.buffer);
  out.set([0xff, 0xd8], 0);
  out.set([0xff, 0xe0], 2); // an APP0 block we must skip over
  dv.setUint16(4, 4);
  out.set([0xff, 0xc0], 8); // start of frame
  dv.setUint16(10, 11);
  out[12] = 8;
  dv.setUint16(13, height);
  dv.setUint16(15, width);
  return out;
}

describe('reading a picture', () => {
  it('reads the size of a PNG', () => {
    expect(imageSize(png(640, 480))).toEqual({ width: 640, height: 480 });
  });
  it('reads the size of a JPEG, past the blocks before it', () => {
    expect(imageSize(jpeg(1024, 768))).toEqual({ width: 1024, height: 768 });
  });
  it('reads the size of a GIF', () => {
    const gif = new Uint8Array(12);
    gif.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61], 0);
    new DataView(gif.buffer).setUint16(6, 300, true);
    new DataView(gif.buffer).setUint16(8, 200, true);
    expect(imageSize(gif)).toEqual({ width: 300, height: 200 });
  });
  it('says nothing for something that is not a picture', () => {
    expect(imageSize(new TextEncoder().encode('not a picture at all'))).toBeNull();
  });
  it('names the file type from the bytes when the browser did not say', () => {
    expect(pictureExtension(undefined, png(1, 1))).toBe('png');
    expect(pictureExtension('image/jpeg')).toBe('jpeg');
    expect(pictureExtension('image/png')).toBe('png');
  });
});

describe('fitting a picture to the page', () => {
  it('leaves a small picture at its own size', () => {
    const { cx, cy } = fitExtent({ width: 300, height: 200 });
    expect(cx).toBe(300 * 9525);
    expect(cy).toBe(200 * 9525);
  });
  it('shrinks a wide picture to the text width and keeps its shape', () => {
    const { cx, cy } = fitExtent({ width: 4000, height: 2000 });
    expect(cx).toBeLessThanOrEqual(Math.round(6.27 * EMU_PER_INCH));
    expect(cx / cy).toBeCloseTo(2, 2);
  });
  it('shrinks a very tall picture to the page height', () => {
    const { cx, cy } = fitExtent({ width: 1000, height: 5000 });
    expect(cy).toBeLessThanOrEqual(Math.round(7.5 * EMU_PER_INCH));
    expect(cy / cx).toBeCloseTo(5, 1);
  });
  it('falls back to a sensible size when it could not read the picture', () => {
    expect(fitExtent(null).cx).toBeGreaterThan(0);
  });
});

describe('the small pieces of XML', () => {
  it('names the font on every run, and marks bold and italic', () => {
    expect(runXml({ text: 'gellan' }, 'Tinos')).toContain('w:ascii="Tinos"');
    expect(runXml({ text: 'x', bold: true }, 'Tinos')).toContain('<w:b/>');
    expect(runXml({ text: 'x', italic: true }, 'Tinos')).toContain('<w:i/>');
  });
  it('escapes what would break the file', () => {
    expect(runXml({ text: 'a < b & "c"' }, 'Tinos')).toContain('a &lt; b &amp; &quot;c&quot;');
  });
  it('keeps the spaces at the ends of a run', () => {
    expect(runXml({ text: ' and ' }, 'Tinos')).toContain('xml:space="preserve"');
  });
  it('builds a table with a header row and pads short rows', () => {
    const t = tableXml(['Batch', 'Gellan %', 'Note'], [['F1', '0.2']], 'Tinos');
    expect(t.match(/<w:tr>/g) ?? []).toHaveLength(2); // the header and the one data row
    expect(t).toContain('<w:tblHeader/>');
    expect((t.match(/<w:tc>/g) ?? []).length).toBe(6);
    expect(t).toContain('Gellan %');
  });
  it('lays out bullets and numbers', () => {
    expect(numberingXml()).toContain('<w:numFmt w:val="bullet"/>');
    expect(numberingXml()).toContain('<w:numFmt w:val="decimal"/>');
  });
});

describe('the styles', () => {
  it('asks for Tinos everywhere, at the size chosen', () => {
    const s = stylesXml('Tinos', 12, 'double');
    expect(s).toContain('w:ascii="Tinos"');
    expect(s).toContain('<w:sz w:val="24"/>');
    expect(s).toContain('w:line="480"');
  });
  it('follows the spacing asked for', () => {
    expect(stylesXml('Tinos', 11, 'single')).toContain('w:line="240"');
    expect(stylesXml('Tinos', 11, 'one-and-a-half')).toContain('w:line="360"');
    expect(stylesXml('Tinos', 11, 'single')).toContain('<w:sz w:val="22"/>');
  });
  it('writes each paragraph property in the order Word insists on', () => {
    const s = stylesXml('Tinos', 12, 'double');
    for (const id of ['Heading1', 'Heading2', 'Heading3', 'FigureImage']) {
      const block = s.slice(s.indexOf(`w:styleId="${id}"`));
      const pPr = block.slice(block.indexOf('<w:pPr>'), block.indexOf('</w:pPr>'));
      const order = (pPr.match(/<w:(keepNext|numPr|spacing|ind|jc)\b/g) ?? []).map((m) => m.slice(3));
      const wanted = ['keepNext', 'numPr', 'spacing', 'ind', 'jc'];
      expect(order).toEqual([...order].sort((a, b) => wanted.indexOf(a) - wanted.indexOf(b)));
    }
    for (const id of ['ListParagraph', 'ReferenceItem', 'Caption', 'TableText', 'Title']) {
      const block = s.slice(s.indexOf(`w:styleId="${id}"`));
      const pPr = block.slice(block.indexOf('<w:pPr>'), block.indexOf('</w:pPr>'));
      expect(pPr.indexOf('<w:spacing')).toBeLessThan(pPr.indexOf('<w:jc') === -1 ? Infinity : pPr.indexOf('<w:jc'));
      if (pPr.includes('<w:ind')) expect(pPr.indexOf('<w:ind')).toBeGreaterThan(pPr.indexOf('<w:spacing'));
    }
  });

  it('gives the reference list a hanging indent', () => {
    expect(stylesXml('Tinos', 12, 'double')).toContain('w:hanging="720"');
  });
});

const library: LibraryEntry[] = [
  { id: 'r1', authors: 'Carlson JD', year: 2011, title: 'Gellan gum for nasal delivery', journal: 'Int J Pharm' },
];

const chapters: ChapterInput[] = [
  {
    id: 'c1',
    number: 3,
    title: 'Results',
    figures: 'Viscosity of F1 to F9',
    tables: 'Composition of the batches',
    attachments: {
      'Figure 3.1': { fileId: 'pic', mime: 'image/png' },
      'Table 3.1': { headers: ['Batch', 'Gellan %'], rows: [['F1', '0.2']] },
    },
    draft: [
      'The viscosity rose [[fig: 1]] as others found [[cite: Carlson gellan]].',
      '',
      '# A closer look',
      '## Closer still',
      '- first point',
      '1. second point',
      'A **bold** word and an *italic* one.',
      '',
      'The batches are in [[tab: composition]].',
    ].join('\n'),
  },
  { id: 'c2', number: 4, title: 'Discussion', draft: 'Short and to the point.' },
];

describe('the whole Word file', () => {
  const built = buildThesis(chapters, library, 'vancouver');
  const picture = png(800, 600);

  async function open(extra: Record<string, unknown> = {}) {
    const bytes = await buildDocx({
      built,
      title: 'Intranasal in situ gel of sumatriptan',
      author: 'B. Ismail',
      pictures: [{ fileId: 'pic', bytes: picture, mime: 'image/png' }],
      now: new Date('2026-12-21T10:00:00Z'),
      ...extra,
    });
    const files = await readZip(bytes);
    const find = (path: string) => files.find((f) => f.path === path);
    return { bytes, files, find, doc: text(find('word/document.xml')!.body) };
  }

  it('holds every part Word needs', async () => {
    const { files } = await open();
    const paths = files.map((f) => f.path);
    for (const needed of [
      '[Content_Types].xml',
      '_rels/.rels',
      'word/document.xml',
      'word/_rels/document.xml.rels',
      'word/styles.xml',
      'word/numbering.xml',
      'docProps/core.xml',
    ]) {
      expect(paths).toContain(needed);
    }
  });

  it('starts with the content types, as a package should', async () => {
    const { files } = await open();
    expect(files[0].path).toBe('[Content_Types].xml');
  });

  it('writes the title and the chapter headings', async () => {
    const { doc } = await open();
    expect(doc).toContain('Intranasal in situ gel of sumatriptan');
    expect(doc).toContain('Chapter 3. Results');
    expect(doc).toContain('Chapter 4. Discussion');
    expect(doc).toContain('<w:pStyle w:val="Heading2"/>');
    expect(doc).toContain('<w:pStyle w:val="Heading3"/>');
  });

  it('puts the citation number into the sentence and the reference at the end', async () => {
    const { doc } = await open();
    expect(doc).toContain('as others found [1]');
    expect(doc).toContain('References');
    expect(doc).toContain('Carlson');
  });

  it('places the picture, with its caption under it', async () => {
    const { doc, find } = await open();
    expect(doc).toContain('<w:drawing>');
    expect(doc).toContain('r:embed="rId3"');
    expect(doc).toContain('Figure 3.1. Viscosity of F1 to F9');
    const image = find('word/media/image1.png');
    expect(image).toBeDefined();
    expect([...image!.body]).toEqual([...picture]);
  });

  it('sizes the picture from its own pixels, shrunk to the page', async () => {
    const { doc } = await open();
    const { cx, cy } = fitExtent({ width: 800, height: 600 });
    expect(doc).toContain(`cx="${cx}"`);
    expect(doc).toContain(`cy="${cy}"`);
    expect(cx / cy).toBeCloseTo(800 / 600, 2);
  });

  it('declares the picture in the content types and the relationships', async () => {
    const { find } = await open();
    expect(text(find('[Content_Types].xml')!.body)).toContain('Extension="png"');
    const rels = text(find('word/_rels/document.xml.rels')!.body);
    expect(rels).toContain('Target="media/image1.png"');
    expect(rels).toContain('Target="styles.xml"');
  });

  it('writes the table with its data', async () => {
    const { doc } = await open();
    expect(doc).toContain('<w:tbl>');
    expect(doc).toContain('Table 3.1. Composition of the batches');
    expect(doc).toContain('Gellan %');
  });

  it('keeps bullets, numbers, bold and italic', async () => {
    const { doc } = await open();
    expect(doc).toContain('<w:numId w:val="1"/>');
    expect(doc).toContain('<w:numId w:val="2"/>');
    expect(doc).toContain('<w:b/>');
    expect(doc).toContain('<w:i/>');
  });

  it('lists the figures and tables at the front unless told not to', async () => {
    expect((await open()).doc).toContain('List of figures');
    expect((await open({ lists: false })).doc).not.toContain('List of figures');
  });

  it('leaves the references out when asked', async () => {
    expect((await open({ references: false })).doc).not.toContain('<w:t xml:space="preserve">References</w:t>');
  });

  it('starts each chapter on a new page unless told not to', async () => {
    const withBreaks = (await open()).doc.match(/<w:br w:type="page"\/>/g) ?? [];
    const without = (await open({ pageBreaks: false })).doc.match(/<w:br w:type="page"\/>/g) ?? [];
    expect(withBreaks.length).toBeGreaterThan(without.length);
  });

  it('names the font the student chose', async () => {
    const { find } = await open({ font: 'Cambria', fontSize: 11 });
    const styles = text(find('word/styles.xml')!.body);
    expect(styles).toContain('w:ascii="Cambria"');
    expect(styles).toContain('<w:sz w:val="22"/>');
  });

  it('records who wrote it and when', async () => {
    const { find } = await open();
    const core = text(find('docProps/core.xml')!.body);
    expect(core).toContain('B. Ismail');
    expect(core).toContain('2026-12-21T10:00:00Z');
  });

  it('is a document, not a picture of one: the words are really in there', async () => {
    const { doc } = await open();
    expect(doc).toContain('The viscosity rose Figure 3.1');
    expect(doc).toContain('Short and to the point.');
  });

  it('works with no pictures at all', async () => {
    const bare = buildThesis([{ id: 'c', title: 'Intro', draft: 'Plain text only.' }], [], 'apa');
    const files = await readZip(await buildDocx({ built: bare }));
    expect(files.some((f) => f.path.startsWith('word/media/'))).toBe(false);
    expect(text(files.find((f) => f.path === 'word/document.xml')!.body)).toContain('Plain text only.');
  });

  it('builds a file name a student can find again', () => {
    expect(docxName('Intranasal in situ gel: results', new Date('2026-12-21T00:00:00Z'))).toBe(
      'Intranasal-in-situ-gel-results-2026-12-21.docx',
    );
    expect(docxName('', new Date('2026-12-21T00:00:00Z'))).toBe('Thesis-2026-12-21.docx');
  });

  it('keeps the picture out of the parts that must be XML', async () => {
    const { find } = await open();
    expect(find('word/media/image1.png')!.method).toBe(0);
  });

  it('separates the two sides of documentXml: text, links and pictures', () => {
    const parts = documentXml({
      built,
      pictures: [{ fileId: 'pic', bytes: picture, mime: 'image/png' }],
    });
    expect(parts.media).toHaveLength(1);
    expect(parts.media[0].relId).toBe('rId3');
    expect(parts.document.startsWith('<?xml')).toBe(true);
  });
});
