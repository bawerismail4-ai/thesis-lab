/**
 * The supervision form as a Word file.
 *
 * The original the college issues is a .docx, so this writes one back in the
 * same shape - a right-to-left table, Kurdish heading on the right, answer on
 * the left - rather than a picture of one. The supervisor can type their
 * comments straight into it and sign it.
 *
 * TWO THINGS THIS HAS TO GET RIGHT THAT AN ENGLISH DOCUMENT NEVER NEEDS
 *
 * `w:bidiVisual` on the table makes Word lay the columns out right to left,
 * so the first cell written is the rightmost one.
 *
 * `w:rtl` on a run tells Word the text runs right to left. Without it Word
 * guesses from the characters, and a Kurdish heading that happens to end in a
 * bracket or a number comes out with the punctuation on the wrong side. The
 * English answers are written as separate runs WITHOUT that flag, so a
 * bilingual document gets both directions right rather than one of them.
 *
 * The font is named rather than embedded, the same as the thesis builder:
 * Word falls back sensibly, and nothing has to be downloaded.
 */

import {
  FORM_FIELDS,
  FORM_TITLE_KU,
  SIGNATURE_KU,
  type FormValues,
} from '../calc/supervision';
import { xml, zip, utf8, type ZipEntry } from './zip';

/** A font that has the Kurdish letters and is on most machines. */
const FONT = 'Calibri';

/** Characters that mean the text runs right to left. */
const RTL = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;

function run(text: string, opts: { bold?: boolean; size?: number } = {}): string {
  const rtl = RTL.test(text);
  const half = String((opts.size ?? 11) * 2);
  return (
    '<w:r><w:rPr>' +
    `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>` +
    (opts.bold ? '<w:b/><w:bCs/>' : '') +
    `<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>` +
    (rtl ? '<w:rtl/>' : '') +
    '</w:rPr>' +
    `<w:t xml:space="preserve">${xml(text)}</w:t></w:r>`
  );
}

function para(text: string, opts: { bold?: boolean; size?: number; rtl?: boolean; align?: string } = {}): string {
  const rtl = opts.rtl ?? RTL.test(text);
  const lines = text.split('\n');
  return (
    '<w:p><w:pPr>' +
    (rtl ? '<w:bidi/>' : '') +
    (opts.align ? `<w:jc w:val="${opts.align}"/>` : '') +
    '</w:pPr>' +
    lines
      .map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + run(l, opts))
      .join('') +
    '</w:p>'
  );
}

function cell(widthPct: number, body: string, shaded = false): string {
  return (
    '<w:tc><w:tcPr>' +
    `<w:tcW w:w="${widthPct}" w:type="pct"/>` +
    (shaded ? '<w:shd w:val="clear" w:fill="EFEFEF"/>' : '') +
    '<w:vAlign w:val="center"/>' +
    '</w:tcPr>' +
    (body || '<w:p/>') +
    '</w:tc>'
  );
}

function borders(): string {
  const side = (n: string) => `<w:${n} w:val="single" w:sz="6" w:space="0" w:color="000000"/>`;
  return (
    '<w:tblBorders>' +
    ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(side).join('') +
    '</w:tblBorders>'
  );
}

/**
 * One form's worth of body XML, without the document wrapper.
 *
 * Split out so a year of forms can be handed in as one file. The college
 * asks for them weekly and then, at the end, wants the set - and a folder of
 * forty files named "form (3).docx" is not a set. One file, one form per
 * page, in date order.
 */
function formBody(values: FormValues): string {
  const short = FORM_FIELDS.filter((f) => !f.long || f.id === 'researchTitle');
  const tall = FORM_FIELDS.filter((f) => f.long && f.id !== 'researchTitle');

  const rows = [
    ...short.map(
      (f) =>
        '<w:tr>' +
        // bidiVisual means the FIRST cell is the RIGHTMOST one, so the
        // Kurdish heading is written first.
        cell(35, para(f.ku, { bold: true, rtl: true }), true) +
        cell(65, para(values[f.id] ?? '', { rtl: false })) +
        '</w:tr>',
    ),
    ...tall.map(
      (f) =>
        '<w:tr>' +
        '<w:tc><w:tcPr><w:tcW w:w="100" w:type="pct"/>' +
        '<w:gridSpan w:val="2"/></w:tcPr>' +
        para(f.ku, { bold: true, rtl: true }) +
        para(values[f.id] ?? '', { rtl: false }) +
        '</w:tc></w:tr>',
    ),
  ].join('');

  const sign = (sigLabel: string, nameLabel: string, name: string) =>
    para(
      `${sigLabel} : ................................   ${nameLabel} : ${name}   ${SIGNATURE_KU.date} : ${values.meetingDate ?? ''}`,
      { rtl: true },
    );

  return (
    para(FORM_TITLE_KU, { bold: true, size: 14, rtl: true, align: 'center' }) +
    '<w:tbl><w:tblPr>' +
    '<w:tblW w:w="5000" w:type="pct"/>' +
    '<w:bidiVisual/>' +
    borders() +
    '</w:tblPr>' +
    '<w:tblGrid><w:gridCol w:w="3200"/><w:gridCol w:w="6000"/></w:tblGrid>' +
    rows +
    '</w:tbl>' +
    '<w:p/>' +
    sign(SIGNATURE_KU.studentSignature, SIGNATURE_KU.studentName, values.studentName ?? '') +
    '<w:p/>' +
    sign(SIGNATURE_KU.supervisorSignature, SIGNATURE_KU.supervisorName, values.supervisor ?? '')
  );
}

/** A page break, so each form starts on a fresh sheet. */
const PAGE_BREAK = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

const SECT_PR =
  '<w:sectPr>' +
  '<w:pgSz w:w="11906" w:h="16838"/>' +
  '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/>' +
  '<w:bidi/>' +
  '</w:sectPr>';

/** Several forms in one document, one per page. */
export function formsDocumentXml(forms: FormValues[]): string {
  const bodies = (forms.length ? forms : [{}]).map(formBody);
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' +
    bodies.join(PAGE_BREAK) +
    SECT_PR +
    '</w:body></w:document>'
  );
}

/** One form, which is the weekly case. */
export function formDocumentXml(values: FormValues): string {
  return formsDocumentXml([values]);
}

const CONTENT_TYPES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
  '</Types>';

const ROOT_RELS =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
  '</Relationships>';

export async function formDocx(values: FormValues): Promise<Uint8Array> {
  return formsDocx([values]);
}

/** Every form in one file, to hand in as a set. */
export async function formsDocx(forms: FormValues[]): Promise<Uint8Array> {
  const entries: ZipEntry[] = [
    { path: '[Content_Types].xml', bytes: utf8(CONTENT_TYPES) },
    { path: '_rels/.rels', bytes: utf8(ROOT_RELS) },
    { path: 'word/document.xml', bytes: utf8(formsDocumentXml(forms)) },
  ];
  return zip(entries);
}
