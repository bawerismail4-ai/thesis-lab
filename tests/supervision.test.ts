import { describe, expect, it } from 'vitest';
import {
  carryForward,
  formDate,
  formDue,
  FORM_TITLE_KU,
  FORM_FIELDS,
  MEETING_FIELDS,
  missingFrom,
  parseFormDate,
  STANDING_FIELDS,
  type FormValues,
} from '../src/calc/supervision';
import { formDocumentXml, formsDocumentXml } from '../src/export/formDocx';
import { formsFromXml, valuesFromXml } from '../src/core/formRead';

describe('the form\u2019s own date format', () => {
  // Every form handed in so far reads 24/9/2025 and 6/12/2026. Writing
  // 06/12/2026 would make the new ones look like they came from elsewhere.
  it('writes d/m/yyyy with no leading zeros', () => {
    expect(formDate(new Date(2026, 11, 6))).toBe('6/12/2026');
    expect(formDate(new Date(2025, 8, 24))).toBe('24/9/2025');
  });

  it('reads back what it writes', () => {
    const d = new Date(2026, 11, 13);
    expect(parseFormDate(formDate(d))?.getTime()).toBe(d.getTime());
  });

  it('tolerates the spacing a person types', () => {
    expect(parseFormDate(' 13 / 12 / 2026 ')?.getDate()).toBe(13);
  });

  it('refuses a date that is not one', () => {
    expect(parseFormDate('next Tuesday')).toBeUndefined();
    expect(parseFormDate('')).toBeUndefined();
    expect(parseFormDate(undefined)).toBeUndefined();
  });

  it('refuses 31/2, rather than rolling it into March', () => {
    // Date() would happily make this the 3rd of March and nobody would notice.
    expect(parseFormDate('31/2/2026')).toBeUndefined();
  });
});

describe('asking once a week', () => {
  const monday = new Date(2026, 11, 21);

  it('asks when nothing has been recorded at all', () => {
    const v = formDue(undefined, monday);
    expect(v.due).toBe(true);
    expect(v.message).toMatch(/No supervision form has been recorded/);
  });

  it('stays quiet inside the week', () => {
    expect(formDue(new Date(2026, 11, 18), monday).due).toBe(false);
    expect(formDue(new Date(2026, 11, 15), monday).due).toBe(false);
  });

  it('asks on the seventh day', () => {
    const v = formDue(new Date(2026, 11, 14), monday);
    expect(v.due).toBe(true);
    expect(v.days).toBe(7);
    expect(v.message).toMatch(/7 days since your last supervision form/);
  });

  it('counts from the last meeting, not from when the app was opened', () => {
    // A fortnight away from the bench should produce one question, not
    // fourteen.
    expect(formDue(new Date(2026, 11, 7), monday).days).toBe(14);
  });

  it('says more when the gap is long enough for the college to notice', () => {
    expect(formDue(new Date(2026, 10, 1), monday).message).toMatch(/may ask about the gap/);
    expect(formDue(new Date(2026, 11, 14), monday).message).not.toMatch(/may ask about the gap/);
  });

  it('does not ask twice on the day a form was filled in', () => {
    const v = formDue(monday, monday);
    expect(v.due).toBe(false);
    expect(v.message).toMatch(/already recorded/);
  });

  it('ignores the clock, counting whole days', () => {
    // 23:50 on Sunday to 00:10 on Monday is one day, not zero.
    const late = new Date(2026, 11, 20, 23, 50);
    const early = new Date(2026, 11, 21, 0, 10);
    expect(formDue(late, early).days).toBe(1);
  });

  it('does not ask on a form dated in the future', () => {
    expect(formDue(new Date(2027, 0, 5), monday).due).toBe(false);
  });
});

describe('carrying the standing details forward', () => {
  const previous = {
    studentName: 'Ada Lovelace',
    email: 'ada@example.edu',
    supervisor: 'Prof. Dr. Someone',
    startDate: '24/9/2025',
    researchTitle: 'A study of something',
    studyType: 'Master\u2019s degree',
    submissionDate: '8/11/2026',
    meetingDate: '13/12/2026',
    duration: '15 minutes',
    discussed: 'Gellan hydration.',
    recommendations: 'Follow the method.',
    studentTasks: 'Prepare the batches.',
    supervisorTasks: 'Advise on concentration.',
  };

  it('carries every detail that does not change', () => {
    const next = carryForward(previous);
    for (const f of STANDING_FIELDS) expect(next[f.id]).toBe(previous[f.id as keyof typeof previous]);
  });

  it('carries nothing about the meeting itself', () => {
    const next = carryForward(previous);
    for (const f of MEETING_FIELDS) expect(next[f.id]).toBeUndefined();
  });

  it('copes with there being no previous form', () => {
    expect(carryForward(undefined)).toEqual({});
  });
});

describe('what is still missing', () => {
  it('lists every empty box', () => {
    expect(missingFrom({}).length).toBe(FORM_FIELDS.length - 1);
  });

  it('does not count the supervisor\u2019s comments, which are usually blank', () => {
    // All four forms already handed in leave this empty.
    expect(missingFrom({}).map((f) => f.id)).not.toContain('comments');
  });

  it('treats whitespace as empty', () => {
    expect(missingFrom({ duration: '   ' }).map((f) => f.id)).toContain('duration');
  });
});

describe('writing the form back out as Word', () => {
  const values = {
    studentName: 'Ada Lovelace',
    supervisor: 'Prof. Dr. Someone',
    meetingDate: '13/12/2026',
    duration: '15 minutes',
    discussed: 'Gellan hydration screening.',
    studentTasks: 'Prepare the batches.\nMeasure the gelation.',
  };
  const doc = formDocumentXml(values);

  it('lays the table out right to left, as the paper does', () => {
    expect(doc).toContain('<w:bidiVisual/>');
  });

  /** The one <w:r> element that holds this text, and nothing around it. */
  const runHolding = (text: string) => {
    const at = doc.indexOf(text);
    expect(at).toBeGreaterThan(-1);
    const from = doc.lastIndexOf('<w:r>', at);
    return doc.slice(from, doc.indexOf('</w:r>', at));
  };

  it('marks the Kurdish headings as right-to-left text', () => {
    // Without this Word guesses from the characters, and a heading ending in
    // a bracket comes out with the bracket on the wrong side.
    const heading = FORM_FIELDS.find((f) => f.id === 'comments')!.ku;
    expect(runHolding(heading.slice(0, 10))).toContain('<w:rtl/>');
  });

  it('does not mark the English answers as right-to-left', () => {
    // The same document has to get both directions right, not one of them.
    expect(runHolding('Gellan hydration screening.')).not.toContain('<w:rtl/>');
  });

  it('keeps a line break as a line break', () => {
    expect(doc).toContain('<w:br/>');
    expect(doc).toContain('Measure the gelation.');
  });

  it('comes back out of its own reader unchanged', () => {
    // The strongest check there is: write it, read it, compare.
    const back = valuesFromXml(doc).values;
    expect(back.studentName).toBe('Ada Lovelace');
    expect(back.meetingDate).toBe('13/12/2026');
    expect(back.duration).toBe('15 minutes');
    expect(back.discussed).toBe('Gellan hydration screening.');
    expect(back.studentTasks).toBe('Prepare the batches.\nMeasure the gelation.');
  });

  it('leaves an empty box empty rather than writing something into it', () => {
    const back = valuesFromXml(formDocumentXml({ meetingDate: '1/1/2027' })).values;
    expect(back.comments).toBeUndefined();
    expect(back.discussed).toBeUndefined();
  });

  it('escapes what would otherwise break the XML', () => {
    const d = formDocumentXml({ discussed: 'pH < 6 & "gelation" at >30 \u00b0C' });
    expect(d).toContain('pH &lt; 6 &amp; &quot;gelation&quot; at &gt;30');
    expect(valuesFromXml(d).values.discussed).toBe('pH < 6 & "gelation" at >30 \u00b0C');
  });
});

describe('handing in the whole set', () => {
  const week = (date: string, discussed: string): FormValues => ({
    studentName: 'Ada Lovelace',
    supervisor: 'Dr Example',
    meetingDate: date,
    discussed,
  });

  it('puts every form in one document', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'First'), week('8/3/2026', 'Second')]);
    expect(xml).toContain('First');
    expect(xml).toContain('Second');
  });

  it('starts each form on a fresh page', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'A'), week('8/3/2026', 'B'), week('15/3/2026', 'C')]);
    // Three forms, two breaks between them - never a leading or trailing one.
    expect(xml.split('<w:br w:type="page"/>').length - 1).toBe(2);
    expect(xml.indexOf('<w:br w:type="page"/>')).toBeGreaterThan(xml.indexOf('A'));
  });

  it('writes one form without any page break', () => {
    expect(formsDocumentXml([week('1/3/2026', 'Only')])).not.toContain('w:type="page"');
  });

  it('keeps the title on every form, not just the first', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'A'), week('8/3/2026', 'B')]);
    expect(xml.split(FORM_TITLE_KU).length - 1).toBe(2);
  });

  it('carries each week\u2019s own answers, not the first week\u2019s', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'A'), week('8/3/2026', 'B')]);
    expect(xml).toContain('1/3/2026');
    expect(xml).toContain('8/3/2026');
  });

  it('reads the whole set back again', () => {
    // The round trip matters: a student who keeps only the handed-in file and
    // then reinstalls must get every week back, not just the first.
    const xml = formsDocumentXml([week('1/3/2026', 'First week'), week('8/3/2026', 'Second week')]);
    const forms = formsFromXml(xml);
    expect(forms).toHaveLength(2);
    expect(forms[0].values.discussed).toBe('First week');
    expect(forms[1].values.discussed).toBe('Second week');
    expect(forms[1].values.meetingDate).toBe('8/3/2026');
  });

  it('reads a single form as a set of one', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'Only')]);
    expect(formsFromXml(xml)).toHaveLength(1);
    expect(valuesFromXml(xml).values.discussed).toBe('Only');
  });

  it('writes a valid document even when asked for nothing', () => {
    const xml = formsDocumentXml([]);
    expect(xml).toContain('<w:body>');
    expect(xml).toContain('</w:document>');
  });

  it('closes the document exactly once however many forms there are', () => {
    const xml = formsDocumentXml([week('1/3/2026', 'A'), week('8/3/2026', 'B'), week('15/3/2026', 'C')]);
    expect(xml.split('</w:body>').length - 1).toBe(1);
    expect(xml.split('<w:sectPr>').length - 1).toBe(1);
  });
});
