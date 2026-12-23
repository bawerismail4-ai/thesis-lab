/**
 * The supervision record form, as the college actually issues it.
 *
 * فۆرمی تۆماری سەرپەرشتیکردنی توێژینەوەی قوتابی خوێندنی باڵا
 *
 * Every field below is taken from forms already filled in and handed over, so
 * the shape here is the shape of the paper, not a guess at it. The labels are
 * Kurdish because the form is, and the English beside each is what the
 * student writes in the box - the forms are bilingual by design: Kurdish
 * headings, English answers.
 *
 * TWO KINDS OF FIELD, AND WHY IT MATTERS
 *
 *   standing   name, email, supervisor, title, start date, submission date.
 *              The same on every form, for two years. Typed once and carried
 *              forward, because re-typing them forty times is how a date ends
 *              up wrong on one form and nobody notices.
 *   meeting    the date, the length, and the five paragraphs. New each week.
 *
 * WHAT THE APP MAY AND MAY NOT WRITE FOR YOU
 *
 * It drafts the student's half from what is actually recorded in the
 * notebook: which stage the work reached, what was entered since the last
 * form, what is blocked. That is a summary of facts the app holds.
 *
 * It does NOT write the supervisor's recommendations, or the supervisor's
 * tasks, or the supervisor's comments. Those are a record of what another
 * person said in a meeting. An app inventing them would be inventing minutes,
 * and the form carries a signature underneath. Those boxes are offered with
 * the previous form's wording as a starting point and nothing more.
 */

export interface FormField {
  id: string;
  /** The Kurdish heading, exactly as the form prints it. */
  ku: string;
  /** What it is in English, for the app's own screen. */
  en: string;
  /** Standing fields carry forward; meeting fields do not. */
  standing: boolean;
  /** A long box rather than a line. */
  long?: boolean;
  /** Whether the app may draft it. */
  draftable?: boolean;
}

export const FORM_TITLE_KU = 'فۆرمی تۆماری سەرپەرشتیکردنی توێژینەوەی قوتابی خوێندنی باڵا';
export const FORM_TITLE_EN = 'Research supervision record form for a postgraduate student';

export const FORM_FIELDS: FormField[] = [
  { id: 'studentName', ku: 'ناوی سیانی', en: 'Full name', standing: true },
  { id: 'email', ku: 'ئیمەڵ', en: 'Email', standing: true },
  { id: 'supervisor', ku: 'ناوی سەرپەرشتیار', en: 'Supervisor', standing: true },
  { id: 'startDate', ku: 'بەرواری دەسپێکی خوێندن', en: 'Date studies began', standing: true },
  { id: 'researchTitle', ku: 'ناونیشانی توێژینەوە', en: 'Research title', standing: true, long: true },
  { id: 'studyType', ku: 'جۆری خوێندن', en: 'Type of study', standing: true },
  { id: 'submissionDate', ku: 'دوایین بەرواری پێشکەشکردنی توێژینەوە', en: 'Final submission date', standing: true },
  { id: 'meetingDate', ku: 'بەرواری چاوپێکەوتنی سەرپەرشتیار', en: 'Date of the meeting', standing: false },
  { id: 'duration', ku: 'ماوەی کۆبوونەوە', en: 'Length of the meeting', standing: false },
  {
    id: 'discussed',
    ku: 'ئەو بابەتانەی گفتووگۆیان لەسەر کرا',
    en: 'What was discussed',
    standing: false,
    long: true,
    draftable: true,
  },
  {
    id: 'recommendations',
    ku: 'ئەو پێشنیازانەی کراون',
    en: 'Recommendations made',
    standing: false,
    long: true,
  },
  {
    id: 'studentTasks',
    ku: 'ئەو کارانەی کە پێویستە قوتابی ئەنجامی بدات',
    en: 'What the student should do',
    standing: false,
    long: true,
    draftable: true,
  },
  {
    id: 'supervisorTasks',
    ku: 'ئەو کارانەی کە پێویستە سەرپەرشتیار بیکات',
    en: 'What the supervisor should do',
    standing: false,
    long: true,
  },
  {
    id: 'comments',
    ku: 'کۆمێنتی زیاتری سەرپەرشتیار (ئەگەر پێویست بێت)',
    en: 'Further comments from the supervisor (if any)',
    standing: false,
    long: true,
  },
];

/** The signature block, which the form prints under the table. */
export const SIGNATURE_KU = {
  studentSignature: 'واژۆی قوتابی',
  studentName: 'ناوی قوتابی',
  supervisorSignature: 'واژۆی سەرپەرشتیار',
  supervisorName: 'ناوی سەرپەرشتیار',
  date: 'بەروار',
};

export const STANDING_FIELDS = FORM_FIELDS.filter((f) => f.standing);
export const MEETING_FIELDS = FORM_FIELDS.filter((f) => !f.standing);

export type FormValues = Record<string, string>;

/**
 * The form's own date format: d/m/yyyy, no leading zeros.
 *
 * Every form handed in so far reads 24/9/2025, 6/12/2026, 29/11/2026. An app
 * that started writing 06/12/2026 would make the new forms look like they came
 * from somewhere else.
 */
export function formDate(d: Date): string {
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/** Read the form's own date format back. Returns undefined if it is not one. */
export function parseFormDate(text: string | undefined): Date | undefined {
  if (!text) return undefined;
  const m = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})\s*$/.exec(text);
  if (!m) return undefined;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isFinite(d.getTime()) && d.getMonth() === Number(m[2]) - 1 ? d : undefined;
}

const DAY = 24 * 60 * 60 * 1000;

export interface DueVerdict {
  due: boolean;
  /** Whole days since the last form, or undefined when there is none. */
  days?: number;
  /** Said in full, for the student. */
  message: string;
}

/**
 * Is it time for another form?
 *
 * Asked once a week, counted from the last meeting recorded rather than from
 * when the app was last opened - a week away from the bench should not produce
 * four questions on the Monday.
 *
 * The question is never a nag with no answer: it says how long it has been and
 * what the last meeting was about, so the student can judge.
 */
export function formDue(
  lastMeeting: Date | undefined,
  now: Date,
  everyDays = 7,
): DueVerdict {
  if (!lastMeeting) {
    return {
      due: true,
      message:
        'No supervision form has been recorded yet. If you have met your supervisor, the form is easier to fill in now than from memory in six months.',
    };
  }
  const days = Math.floor((startOfDay(now) - startOfDay(lastMeeting)) / DAY);
  if (days < 0) {
    return { due: false, days, message: 'The last form is dated in the future.' };
  }
  if (days < everyDays) {
    return {
      due: false,
      days,
      message:
        days === 0
          ? 'Today\u2019s form is already recorded.'
          : `The last form was ${days} ${days === 1 ? 'day' : 'days'} ago.`,
    };
  }
  return {
    due: true,
    days,
    message:
      `It has been ${days} days since your last supervision form. ` +
      (days > 21
        ? 'That is long enough that the college may ask about the gap \u2014 the forms are a record of regular supervision, and a run of them with holes is harder to explain at the end than to keep up with now.'
        : 'If you have met your supervisor since, filling the form in now is easier than from memory.'),
  };
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Carry the standing details forward from the most recent form. */
export function carryForward(previous: FormValues | undefined): FormValues {
  const out: FormValues = {};
  if (!previous) return out;
  for (const f of STANDING_FIELDS) {
    if (previous[f.id]) out[f.id] = previous[f.id];
  }
  return out;
}

/** Everything a form needs before it can be handed in. */
export function missingFrom(values: FormValues): FormField[] {
  return FORM_FIELDS.filter(
    (f) => f.id !== 'comments' && !(values[f.id] ?? '').trim(),
  );
}
