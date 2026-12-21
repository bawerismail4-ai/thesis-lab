// Writing a real Word file (.docx) without any library.
//
// A .docx is a zip of XML parts. We build the parts by hand and hand them to
// the zip writer. Word, Pages, LibreOffice and Google Docs all open what comes
// out, and the text stays editable — this is a document, not a picture of one.
//
// The font is named, not embedded: Tinos is metric-compatible with Times New
// Roman, so a machine without Tinos falls back to Times New Roman and every
// line still breaks in the same place.

import type { Block, BuiltThesis, Run } from '../calc/thesis';
import { xml, zip, type ZipEntry } from './zip';

export const DEFAULT_FONT = 'Tinos';

/** English Metric Units: what Word measures pictures in. */
export const EMU_PER_INCH = 914400;
const EMU_PER_PIXEL = 9525;
/** A6.5 x 9 inch text column on A4 with 1 inch margins. */
const MAX_PICTURE_WIDTH = Math.round(6.27 * EMU_PER_INCH);
const MAX_PICTURE_HEIGHT = Math.round(7.5 * EMU_PER_INCH);

export type Spacing = 'single' | 'one-and-a-half' | 'double';

const SPACING_LINES: Record<Spacing, number> = { single: 240, 'one-and-a-half': 360, double: 480 };

export const SPACING_WORDS: Record<Spacing, string> = {
  single: 'Single',
  'one-and-a-half': 'One and a half',
  double: 'Double',
};

export interface Picture {
  fileId: string;
  bytes: Uint8Array;
  mime?: string;
}

export interface DocxInput {
  built: BuiltThesis;
  title?: string;
  author?: string;
  pictures?: Picture[];
  font?: string;
  /** Body text size in points. Headings are sized from it. */
  fontSize?: number;
  spacing?: Spacing;
  /** Put "List of figures" and "List of tables" at the front. */
  lists?: boolean;
  /** Put the reference list at the end. */
  references?: boolean;
  /** Start every chapter on a fresh page. */
  pageBreaks?: boolean;
  now?: Date;
}

// --------------------------------------------------------------- pictures

export interface PixelSize {
  width: number;
  height: number;
}

/** Reads the size out of the picture's own bytes. No canvas, no browser. */
export function imageSize(bytes: Uint8Array): PixelSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // PNG: an IHDR chunk eight bytes in.
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  // GIF
  if (bytes.length > 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
  }
  // JPEG: walk the markers to the start-of-frame.
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) {
        at += 1;
        continue;
      }
      const marker = bytes[at + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        at += 2;
        continue;
      }
      const length = view.getUint16(at + 2);
      const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (frame) return { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
      if (length < 2) return null;
      at += 2 + length;
    }
  }
  return null;
}

/** Shrinks a picture to fit the page, keeping its shape. */
export function fitExtent(size: PixelSize | null): { cx: number; cy: number } {
  const width = size && size.width > 0 ? size.width : 600;
  const height = size && size.height > 0 ? size.height : 400;
  let cx = width * EMU_PER_PIXEL;
  let cy = height * EMU_PER_PIXEL;
  const shrink = Math.min(1, MAX_PICTURE_WIDTH / cx, MAX_PICTURE_HEIGHT / cy);
  cx = Math.round(cx * shrink);
  cy = Math.round(cy * shrink);
  return { cx, cy };
}

export function pictureExtension(mime?: string, bytes?: Uint8Array): string {
  if (mime?.includes('png')) return 'png';
  if (mime?.includes('gif')) return 'gif';
  if (mime?.includes('jpeg') || mime?.includes('jpg')) return 'jpeg';
  if (bytes && bytes[0] === 0x89) return 'png';
  if (bytes && bytes[0] === 0x47) return 'gif';
  return 'jpeg';
}

// ------------------------------------------------------------- xml pieces

const NS = [
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
].join(' ');

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export function runXml(run: Run, font: string): string {
  const props: string[] = [`<w:rFonts w:ascii="${xml(font)}" w:hAnsi="${xml(font)}" w:cs="${xml(font)}"/>`];
  if (run.bold) props.push('<w:b/>');
  if (run.italic) props.push('<w:i/>');
  const text = xml(run.text);
  return `<w:r><w:rPr>${props.join('')}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r>`;
}

function para(style: string, runs: Run[], font: string, extra = ''): string {
  const body = runs.length ? runs.map((r) => runXml(r, font)).join('') : '';
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${body}</w:p>`;
}

function listPara(style: string, runs: Run[], font: string, numId: number): string {
  return para(style, runs, font, `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`);
}

function pictureXml(id: number, relId: string, cx: number, cy: number, caption: string): string {
  const name = xml(`Picture ${id}`);
  const alt = xml(caption);
  return (
    '<w:p><w:pPr><w:pStyle w:val="FigureImage"/></w:pPr><w:r><w:drawing>' +
    '<wp:inline distT="0" distB="0" distL="0" distR="0">' +
    `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    `<wp:docPr id="${id}" name="${name}" descr="${alt}"/>` +
    '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
    '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
    `<pic:nvPicPr><pic:cNvPr id="${id}" name="${name}" descr="${alt}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
    '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  );
}

function cell(text: string, font: string, header: boolean, width: number): string {
  const runs: Run[] = [{ text, bold: header }];
  return (
    `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="pct"/>` +
    (header ? '<w:shd w:val="clear" w:color="auto" w:fill="EFEFEF"/>' : '') +
    `</w:tcPr>${para('TableText', runs, font)}</w:tc>`
  );
}

export function tableXml(headers: string[], rows: string[][], font: string): string {
  const columns = Math.max(headers.length, ...rows.map((r) => r.length), 1);
  const width = Math.floor(5000 / columns);
  const grid = Array.from({ length: columns }, () => '<w:gridCol w:w="2000"/>').join('');
  const lines: string[] = [
    '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' +
      ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
        .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`)
        .join('') +
      '</w:tblBorders></w:tblPr>' +
      `<w:tblGrid>${grid}</w:tblGrid>`,
  ];
  if (headers.length) {
    lines.push(
      '<w:tr><w:trPr><w:tblHeader/></w:trPr>' +
        Array.from({ length: columns }, (_, i) => cell(headers[i] ?? '', font, true, width)).join('') +
        '</w:tr>',
    );
  }
  for (const row of rows) {
    lines.push(
      '<w:tr>' + Array.from({ length: columns }, (_, i) => cell(row[i] ?? '', font, false, width)).join('') + '</w:tr>',
    );
  }
  lines.push('</w:tbl>');
  return lines.join('');
}

const PAGE_BREAK = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

// ------------------------------------------------------------- the styles

/**
 * Word reads these parts strictly: inside a paragraph's properties the
 * elements have to come in the order the schema lays down — keepNext, then
 * numbering, then spacing, then indent, then alignment. Out of order, Word
 * refuses to open the file even though other readers forgive it.
 */
export function stylesXml(font: string, sizePt: number, spacing: Spacing): string {
  const half = Math.round(sizePt * 2);
  const line = SPACING_LINES[spacing];
  const fonts = `<w:rFonts w:ascii="${xml(font)}" w:hAnsi="${xml(font)}" w:cs="${xml(font)}" w:eastAsia="${xml(font)}"/>`;
  const style = (id: string, name: string, rPr: string, pPr: string, base = 'Normal') =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="${base}"/>` +
    `<w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${fonts}${rPr}</w:rPr></w:style>`;
  const spaced = `<w:spacing w:line="${line}" w:lineRule="auto" w:after="120"/>`;
  return (
    HEAD +
    `<w:styles ${NS}>` +
    `<w:docDefaults><w:rPrDefault><w:rPr>${fonts}<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>` +
    '<w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>' +
    `<w:pPrDefault><w:pPr>${spaced}</w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>` +
    `<w:pPr>${spaced}<w:jc w:val="both"/></w:pPr><w:rPr>${fonts}<w:sz w:val="${half}"/></w:rPr></w:style>` +
    style('Title', 'Title', `<w:b/><w:sz w:val="${half + 12}"/>`, '<w:spacing w:after="360"/><w:jc w:val="center"/>') +
    style('Heading1', 'heading 1', `<w:b/><w:sz w:val="${half + 8}"/>`, '<w:keepNext/><w:spacing w:before="360" w:after="200"/><w:jc w:val="left"/>') +
    style('Heading2', 'heading 2', `<w:b/><w:sz w:val="${half + 4}"/>`, '<w:keepNext/><w:spacing w:before="280" w:after="160"/><w:jc w:val="left"/>') +
    style('Heading3', 'heading 3', `<w:b/><w:i/><w:sz w:val="${half + 2}"/>`, '<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="left"/>') +
    style('Caption', 'caption', `<w:sz w:val="${Math.max(16, half - 2)}"/>`, '<w:spacing w:line="240" w:lineRule="auto" w:after="240"/><w:jc w:val="center"/>') +
    style('FigureImage', 'Figure image', '', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:jc w:val="center"/>') +
    style('TableText', 'Table text', `<w:sz w:val="${Math.max(16, half - 2)}"/>`, '<w:spacing w:line="240" w:lineRule="auto" w:after="40"/><w:jc w:val="left"/>') +
    style('ListParagraph', 'List Paragraph', '', `${spaced}<w:ind w:left="720"/><w:jc w:val="left"/>`) +
    style('ReferenceItem', 'Reference', '', '<w:spacing w:line="240" w:lineRule="auto" w:after="120"/><w:ind w:left="720" w:hanging="720"/><w:jc w:val="left"/>') +
    '</w:styles>'
  );
}

export function numberingXml(): string {
  const abstract = (id: number, format: string, text: string) =>
    `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="hybridMultilevel"/>` +
    `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/>` +
    '<w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr>' +
    (format === 'bullet' ? '<w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"/></w:rPr>' : '') +
    '</w:lvl></w:abstractNum>';
  return (
    HEAD +
    `<w:numbering ${NS}>` +
    abstract(0, 'bullet', '\uF0B7') +
    abstract(1, 'decimal', '%1.') +
    '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>' +
    '<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>' +
    '</w:numbering>'
  );
}

// ----------------------------------------------------------- the document

interface Media {
  path: string;
  relId: string;
  bytes: Uint8Array;
  extension: string;
}

export interface DocumentParts {
  document: string;
  rels: string;
  media: Media[];
}

export function documentXml(input: DocxInput): DocumentParts {
  const font = input.font ?? DEFAULT_FONT;
  const pictures = new Map((input.pictures ?? []).map((p) => [p.fileId, p]));
  const media: Media[] = [];
  const relOf = new Map<string, string>();
  let nextRel = 3; // 1 styles, 2 numbering
  let pictureCount = 0;
  const body: string[] = [];

  const relFor = (p: Picture): string => {
    const seen = relOf.get(p.fileId);
    if (seen) return seen;
    const extension = pictureExtension(p.mime, p.bytes);
    const relId = `rId${nextRel++}`;
    const path = `media/image${media.length + 1}.${extension}`;
    media.push({ path, relId, bytes: p.bytes, extension });
    relOf.set(p.fileId, relId);
    return relId;
  };

  if (input.title) {
    body.push(para('Title', [{ text: input.title }], font));
    if (input.author) body.push(para('Caption', [{ text: input.author }], font));
  }

  const { built } = input;

  if (input.lists !== false && built.figures.length) {
    body.push(para('Heading1', [{ text: 'List of figures' }], font));
    for (const f of built.figures) body.push(para('TableText', [{ text: `${f.label}. ${f.caption}`.trim() }], font));
  }
  if (input.lists !== false && built.tables.length) {
    body.push(para('Heading1', [{ text: 'List of tables' }], font));
    for (const t of built.tables) body.push(para('TableText', [{ text: `${t.label}. ${t.caption}`.trim() }], font));
  }
  if (input.lists !== false && (built.figures.length || built.tables.length)) body.push(PAGE_BREAK);

  built.chapters.forEach((chapter, index) => {
    if (input.pageBreaks !== false && index > 0) body.push(PAGE_BREAK);
    for (const block of chapter.blocks) body.push(blockXml(block, font, pictures, relFor, () => ++pictureCount));
  });

  if (input.references !== false && built.references.length) {
    body.push(PAGE_BREAK);
    body.push(para('Heading1', [{ text: 'References' }], font));
    for (const r of built.references) {
      const text = r.label ? `${r.label} ${r.text}` : r.text;
      body.push(para('ReferenceItem', [{ text }], font));
    }
  }

  const sectPr =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/>' +
    '</w:sectPr>';

  const document = `${HEAD}<w:document ${NS}><w:body>${body.join('')}${sectPr}</w:body></w:document>`;

  const rels =
    `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
    media
      .map(
        (m) =>
          `<Relationship Id="${m.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.path}"/>`,
      )
      .join('') +
    '</Relationships>';

  return { document, rels, media };
}

function blockXml(
  block: Block,
  font: string,
  pictures: Map<string, Picture>,
  relFor: (p: Picture) => string,
  nextId: () => number,
): string {
  switch (block.kind) {
    case 'heading':
      return para(`Heading${block.level}`, block.runs, font);
    case 'para':
      return para('Normal', block.runs, font);
    case 'bullet':
      return listPara('ListParagraph', block.runs, font, 1);
    case 'numbered':
      return listPara('ListParagraph', block.runs, font, 2);
    case 'pagebreak':
      return PAGE_BREAK;
    case 'figure': {
      const caption = `${block.label}. ${block.caption}`;
      const picture = block.fileId ? pictures.get(block.fileId) : undefined;
      const parts: string[] = [];
      if (picture) {
        const { cx, cy } = fitExtent(imageSize(picture.bytes));
        parts.push(pictureXml(nextId(), relFor(picture), cx, cy, caption));
      }
      parts.push(para('Caption', [{ text: caption }], font));
      return parts.join('');
    }
    case 'table': {
      const parts = [para('Caption', [{ text: `${block.label}. ${block.caption}` }], font)];
      if (block.headers.length || block.rows.length) parts.push(tableXml(block.headers, block.rows, font));
      return parts.join('');
    }
    default:
      return '';
  }
}

// -------------------------------------------------------------- the whole

function contentTypes(extensions: string[]): string {
  const defaults = new Set(['rels', 'xml', ...extensions]);
  const type = (e: string) =>
    e === 'rels'
      ? 'application/vnd.openxmlformats-package.relationships+xml'
      : e === 'xml'
        ? 'application/xml'
        : e === 'png'
          ? 'image/png'
          : e === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
  return (
    HEAD +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    [...defaults].map((e) => `<Default Extension="${e}" ContentType="${type(e)}"/>`).join('') +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    '</Types>'
  );
}

function coreXml(title: string, author: string, now: Date): string {
  const when = now.toISOString().replace(/\.\d+Z$/, 'Z');
  return (
    HEAD +
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    `<dc:title>${xml(title)}</dc:title><dc:creator>${xml(author)}</dc:creator>` +
    `<cp:lastModifiedBy>${xml(author)}</cp:lastModifiedBy>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${when}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${when}</dcterms:modified>` +
    '</cp:coreProperties>'
  );
}

const PACKAGE_RELS =
  HEAD +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
  '</Relationships>';

const encoder = new TextEncoder();

/** Builds the whole .docx and gives back its bytes. */
export async function buildDocx(input: DocxInput): Promise<Uint8Array> {
  const font = input.font ?? DEFAULT_FONT;
  const size = input.fontSize ?? 12;
  const spacing = input.spacing ?? 'double';
  const parts = documentXml({ ...input, font });
  const now = input.now ?? new Date();
  const entries: ZipEntry[] = [
    { path: '[Content_Types].xml', bytes: encoder.encode(contentTypes(parts.media.map((m) => m.extension))) },
    { path: '_rels/.rels', bytes: encoder.encode(PACKAGE_RELS) },
    { path: 'docProps/core.xml', bytes: encoder.encode(coreXml(input.title ?? 'Thesis', input.author ?? '', now)) },
    { path: 'word/document.xml', bytes: encoder.encode(parts.document) },
    { path: 'word/_rels/document.xml.rels', bytes: encoder.encode(parts.rels) },
    { path: 'word/styles.xml', bytes: encoder.encode(stylesXml(font, size, spacing)) },
    { path: 'word/numbering.xml', bytes: encoder.encode(numberingXml()) },
    // Pictures are already compressed; packing them again only costs time.
    ...parts.media.map((m) => ({ path: `word/${m.path}`, bytes: m.bytes, store: true })),
  ];
  return zip(entries, now);
}

/** A file name a student can find again. */
export function docxName(title: string, now = new Date()): string {
  const stem = (title || 'Thesis').replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'Thesis';
  return `${stem}-${now.toISOString().slice(0, 10)}.docx`;
}
