import { describe, expect, it } from 'vitest';
import { textIn, valuesFromXml } from '../src/core/formRead';

/**
 * The shape of a real supervision form, with the identities replaced.
 *
 * The table is right-to-left, so Word writes the answer cell first and the
 * Kurdish heading second. The last rows put the heading and the answer in one
 * cell, because the boxes are tall.
 */
const row = (a: string, b: string) =>
  `<w:tr><w:tc><w:p><w:r><w:t>${a}</w:t></w:r></w:p></w:tc>` +
  `<w:tc><w:p><w:r><w:t>${b}</w:t></w:r></w:p></w:tc></w:tr>`;
const tall = (heading: string, answer: string) =>
  `<w:tr><w:tc><w:p><w:r><w:t>${heading}</w:t></w:r><w:r><w:t> ${answer}</w:t></w:r></w:p></w:tc></w:tr>`;

const FORM = `<?xml version="1.0"?><w:document><w:body><w:tbl>
${row('Ada Lovelace', 'ناوی سیانی')}
${row('ada@example.edu', 'ئیمەڵ')}
${row('Prof. Dr. Someone', 'ناوی سەرپەرشتیار')}
${row('24/9/2025', 'بەرواری دەسپێکی خوێندن')}
${row('A study of something', 'ناونیشانی توێژینەوە')}
${row('Master&#8217;s degree', 'جۆری خوێندن')}
${row('8/11/2026', 'دوایین بەرواری پێشکەشکردنی توێژینەوە')}
${row('13/12/2026', 'بەرواری چاوپێکەوتنی سەرپەرشتیار')}
${row('15 minutes', 'ماوەی کۆبوونەوە')}
${row('Gellan hydration screening.', 'ئەو بابەتانەی گفتووگۆیان لەسەر کرا')}
${row('Follow established methods.', 'ئەو پێشنیازانەی کراون')}
${tall('ئەو کارانەی کە پێویستە قوتابی ئەنجامی بدات', 'The student should prepare the formulations.')}
${tall('ئەو کارانەی کە پێویستە سەرپەرشتیار بیکات', 'The supervisor should assist in choosing.')}
${tall('کۆمێنتی زیاتری سەرپەرشتیار (ئەگەر پێویست بێت)', '')}
</w:tbl></w:body></w:document>`;

describe('reading a supervision form out of Word', () => {
  const { values, missing, unknown } = valuesFromXml(FORM);

  it('reads the standing details', () => {
    expect(values.studentName).toBe('Ada Lovelace');
    expect(values.email).toBe('ada@example.edu');
    expect(values.supervisor).toBe('Prof. Dr. Someone');
    expect(values.startDate).toBe('24/9/2025');
    expect(values.submissionDate).toBe('8/11/2026');
  });

  it('reads the meeting details', () => {
    expect(values.meetingDate).toBe('13/12/2026');
    expect(values.duration).toBe('15 minutes');
    expect(values.discussed).toBe('Gellan hydration screening.');
    expect(values.recommendations).toBe('Follow established methods.');
  });

  it('reads the tall boxes, where the heading shares a cell with the answer', () => {
    expect(values.studentTasks).toBe('The student should prepare the formulations.');
    expect(values.supervisorTasks).toBe('The supervisor should assist in choosing.');
  });

  it('reports a box the supervisor left empty rather than inventing one', () => {
    expect(values.comments).toBeUndefined();
    expect(missing).toEqual(['comments']);
  });

  it('un-escapes the entities Word writes', () => {
    expect(values.studyType).toBe('Master\u2019s degree');
  });

  it('finds nothing it does not recognise in a form of the usual shape', () => {
    expect(unknown).toEqual([]);
  });
});

describe('headings that differ between copies', () => {
  // Four forms written over four weeks already disagree on these. A reader
  // that insisted on an exact string would have failed on the second file.
  const variant = (heading: string) =>
    valuesFromXml(`<w:tbl>${row('42 minutes', heading)}</w:tbl>`).values.duration;

  it('ignores zero-width and bidi marks', () => {
    expect(variant('\u200fماوەی\u200e کۆبوونەوە\u200b')).toBe('42 minutes');
  });

  it('ignores stray spaces and a trailing colon', () => {
    expect(variant('  ماوەی   کۆبوونەوە :')).toBe('42 minutes');
  });

  it('treats Arabic yeh and Farsi yeh as the same letter', () => {
    // Keyboards across the region disagree about this one, and both reach the
    // same form.
    expect(variant('ماوەی کۆبوونەوە'.replace(/\u06cc/g, '\u064a'))).toBe('42 minutes');
  });

  it('treats kaf and keheh as the same letter', () => {
    expect(variant('ماوەی کۆبوونەوە'.replace(/\u06a9/g, '\u0643'))).toBe('42 minutes');
  });
});

describe('reading the text of Word markup', () => {
  it('joins the runs Word splits a sentence into', () => {
    // Word breaks a line at every change of formatting or spell-check state.
    expect(
      textIn('<w:p><w:r><w:t>The student </w:t></w:r><w:r><w:t>should prepare</w:t></w:r></w:p>'),
    ).toBe('The student should prepare');
  });

  it('keeps a numbered list as separate lines', () => {
    expect(
      textIn(
        '<w:p><w:r><w:t>1. Materials</w:t></w:r></w:p><w:p><w:r><w:t>2. Dissolution</w:t></w:r></w:p>',
      ),
    ).toBe('1. Materials\n2. Dissolution');
  });

  it('keeps the space inside xml:space="preserve" runs', () => {
    expect(textIn('<w:r><w:t xml:space="preserve">a </w:t></w:r><w:r><w:t>b</w:t></w:r>')).toBe('a b');
  });
});
