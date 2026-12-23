/**
 * The college's supervision record form, kept and printed from the app.
 *
 * فۆرمی تۆماری سەرپەرشتیکردنی توێژینەوەی قوتابی خوێندنی باڵا
 *
 * ON THE PDF, AND WHY IT IS PRINTED RATHER THAN DRAWN
 *
 * The form is bilingual: Kurdish headings, English answers. Kurdish is
 * written in the Arabic script, which is cursive - every letter changes shape
 * depending on what sits beside it - and runs right to left with the English
 * and the dates embedded left to right inside it.
 *
 * The app's other PDFs are drawn with jsPDF, which places one glyph after
 * another at fixed positions. It has no idea that ب followed by ا is a
 * different shape from ب alone, and no idea which way either of them runs. A
 * Kurdish form drawn that way comes out as disconnected letters in reverse
 * order: unmistakably wrong, and wrong on a document that goes to a supervisor
 * with two signatures on it.
 *
 * The browser already does this correctly - it shapes and orders Arabic script
 * for every web page in the region - so the form is laid out as a page and
 * handed to the browser's own "Save as PDF". The PDF that comes out is a real
 * PDF, made offline, with the Kurdish right. One extra tap, and the form is
 * correct rather than nearly correct.
 *
 * The same form also downloads as .docx, because the original is a Word file
 * and a supervisor may want to type into it.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  carryForward,
  formDate,
  formDue,
  FORM_FIELDS,
  FORM_TITLE_EN,
  FORM_TITLE_KU,
  MEETING_FIELDS,
  missingFrom,
  parseFormDate,
  SIGNATURE_KU,
  STANDING_FIELDS,
  type FormValues,
} from '../calc/supervision';
import { draftForm, latestForm, previousWording } from '../core/supervisionDraft';
import { FormReadError, readFormDocx } from '../core/formRead';
import { formDocx } from '../export/formDocx';
import { Empty } from '../ui/components';
import { useRemembered } from '../core/remember';
import { download } from '../ui/download';
import { toast, useVault } from '../ui/store';
import type { Rec } from '../core/types';

const SECTION = 'supervision';

type Tab = 'forms' | 'new';

export function SupervisionPage() {
  const v = useVault();
  const [tab, setTab] = useRemembered<Tab>('supervision.tab', 'forms', {
    valid: (t) => t === 'forms' || t === 'new',
  });
  const [printing, setPrinting] = useState<FormValues | null>(null);
  const [tick, setTick] = useState(0);

  const recs = useMemo(() => v.list(SECTION), [v, tick]);
  const forms = useMemo(() => recs.map((r) => r.data as FormValues), [recs]);
  const previous = useMemo(() => latestForm(forms), [forms]);
  const lastMeeting = parseFormDate(previous?.meetingDate);
  const due = useMemo(() => formDue(lastMeeting, new Date()), [previous]);

  const schema = v.schemas().find((s) => s.id === SECTION);
  if (!schema) {
    return (
      <>
        <h1>Supervision forms</h1>
        <Empty>
          This section is not in your notebook yet. Add it in Settings &rarr; Sections &amp; fields,
          or with &ldquo;+ Add a ready-made section&rdquo;.
        </Empty>
      </>
    );
  }

  if (printing) {
    return <PrintableForm values={printing} onBack={() => setPrinting(null)} />;
  }

  return (
    <>
      <h1 className="no-print">Supervision forms</h1>

      {tab === 'forms' && (
      <div className={`banner ${due.due ? 'warn' : 'info'} no-print`}>
        <strong>{due.due ? 'Another form?' : 'Up to date'}</strong>
        <p>{due.message}</p>
        {due.due && (
          <button className="primary" onClick={() => setTab('new')}>
            Fill in this week&rsquo;s form
          </button>
        )}
      </div>
      )}

      <div className="tabs no-print" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'forms'}
          className={tab === 'forms' ? 'active' : ''}
          onClick={() => setTab('forms')}
        >
          The forms ({forms.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'new'}
          className={tab === 'new' ? 'active' : ''}
          onClick={() => setTab('new')}
        >
          A new form
        </button>
      </div>

      {tab === 'forms' ? (
        <FormList recs={recs} onPrint={setPrinting} onChanged={() => setTick((t) => t + 1)} />
      ) : (
        <NewForm
          previous={previous}
          lastMeeting={lastMeeting}
          onSaved={() => {
            setTick((t) => t + 1);
            setTab('forms');
          }}
          onPrint={setPrinting}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ list */

function FormList({
  recs,
  onPrint,
  onChanged,
}: {
  recs: Rec[];
  onPrint: (v: FormValues) => void;
  onChanged: () => void;
}) {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const sorted = useMemo(
    () =>
      [...recs].sort((a, b) => {
        const da = parseFormDate((a.data as FormValues).meetingDate)?.getTime() ?? a.createdAt;
        const db = parseFormDate((b.data as FormValues).meetingDate)?.getTime() ?? b.createdAt;
        return db - da;
      }),
    [recs],
  );

  async function openFiles(list: FileList | null) {
    if (!list || !list.length) return;
    setBusy(true);
    let added = 0;
    const problems: string[] = [];
    for (const f of Array.from(list)) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const { values, missing } = await readFormDocx(bytes);
        if (!values.meetingDate && !values.discussed) {
          problems.push(`${f.name}: this is a Word file, but not one of these forms.`);
          continue;
        }
        await v.create(SECTION, values as Rec['data'], `Opened from ${f.name}`);
        added++;
        if (missing.length > 1) {
          problems.push(
            `${f.name}: ${missing.length} boxes were empty or could not be read (${missing.join(', ')}).`,
          );
        }
      } catch (err) {
        problems.push(
          `${f.name}: ${err instanceof FormReadError ? err.message : 'could not be read.'}`,
        );
      }
    }
    setBusy(false);
    if (file.current) file.current.value = '';
    onChanged();
    toast(
      added
        ? `${added} ${added === 1 ? 'form' : 'forms'} opened.${problems.length ? ' ' + problems[0] : ''}`
        : problems[0] ?? 'Nothing was opened.',
    );
  }

  return (
    <>
      <div className="card no-print">
        <h2>Forms you already have</h2>
        <p className="help">
          Open the Word files your supervisor signed, or the ones you have filled in before. They are
          read on this device and nothing is uploaded. The details that never change &mdash; your
          name, your supervisor, the title, the dates &mdash; are then carried into every new form.
        </p>
        <input
          ref={file}
          type="file"
          accept=".docx"
          multiple
          aria-label="Word files to open"
          onChange={(e) => void openFiles(e.target.files)}
        />
        {busy && <p className="small muted">Reading&hellip;</p>}
      </div>

      {sorted.length === 0 ? (
        <Empty>
          No forms yet. Open the Word files you already have above, or fill in this week&rsquo;s form.
        </Empty>
      ) : (
        <ul className="list">
          {sorted.map((r) => {
            const d = r.data as FormValues;
            const gaps = missingFrom(d);
            return (
              <li key={r.id} className="item">
                <div className="spread">
                  <div>
                    <div className="item-title">{d.meetingDate || 'No date'}</div>
                    <div className="small muted">
                      {(d.discussed || '').split('\n')[0].slice(0, 110) || 'Nothing recorded'}
                    </div>
                  </div>
                  <div className="row gap">
                    {gaps.length > 0 && <span className="chip warn">{gaps.length} to fill</span>}
                    {d.signed && d.signed !== 'Not yet' && (
                      <span className="chip ok">{d.signed}</span>
                    )}
                  </div>
                </div>
                <div className="row gap wrap">
                  <button onClick={() => onPrint(d)}>Open the printable form</button>
                  <button
                    className="ghost"
                    onClick={() => void saveDocx(d)}
                  >
                    Download as Word
                  </button>
                  <a className="btn ghost" href={`#/s/${SECTION}/${encodeURIComponent(r.id)}`}>
                    Edit
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

async function saveDocx(values: FormValues) {
  const bytes = await formDocx(values);
  const name = `Supervision form ${(values.meetingDate || '').replace(/\//g, '-')}.docx`.trim();
  download(
    new Blob([bytes as BlobPart], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    name,
  );
}

/* -------------------------------------------------------------- new form */

function NewForm({
  previous,
  lastMeeting,
  onSaved,
  onPrint,
}: {
  previous: FormValues | undefined;
  lastMeeting: Date | undefined;
  onSaved: () => void;
  onPrint: (v: FormValues) => void;
}) {
  const v = useVault();
  const [values, setValues] = useState<FormValues>({});
  const [drafted, setDrafted] = useState<string[]>([]);
  const wording = previousWording(previous);

  useEffect(() => {
    const base = carryForward(previous);
    base.meetingDate = formDate(new Date());
    base.duration = previous?.duration ?? '15 minutes';
    const draft = draftForm(v, lastMeeting);
    if (draft.discussed) base.discussed = draft.discussed;
    if (draft.studentTasks) base.studentTasks = draft.studentTasks;
    setValues(base);
    setDrafted(draft.basedOn);
  }, [previous, v]);

  const set = (id: string, text: string) => setValues((p) => ({ ...p, [id]: text }));
  const gaps = missingFrom(values);

  async function save() {
    await v.create(SECTION, values as Rec['data'], 'Supervision form');
    toast('Form saved.');
    onSaved();
  }

  return (
    <>
      {previous ? (
        <div className="banner info no-print">
          <strong>Carried over from {previous.meetingDate}</strong>
          <p>
            Your name, your supervisor, the title and both dates are already filled in, so they
            cannot drift between forms. Change them here if any of them has actually changed.
          </p>
        </div>
      ) : (
        <div className="banner warn no-print">
          <strong>The first form</strong>
          <p>
            Fill in the seven standing details once. Every form after this one carries them forward.
            If you already have a filled-in form as a Word file, opening it on the previous tab is
            quicker than typing them.
          </p>
        </div>
      )}

      <div className="card">
        <h2>Details that stay the same</h2>
        {STANDING_FIELDS.map((f) => (
          <div className="field" key={f.id}>
            <label className="lbl" htmlFor={`sf-${f.id}`}>
              {f.en} <span className="ku-label">{f.ku}</span>
            </label>
            {f.long ? (
              <textarea
                id={`sf-${f.id}`}
                rows={2}
                value={values[f.id] ?? ''}
                onChange={(e) => set(f.id, e.target.value)}
              />
            ) : (
              <input
                id={`sf-${f.id}`}
                value={values[f.id] ?? ''}
                onChange={(e) => set(f.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h2>This meeting</h2>
        {drafted.length > 0 && (
          <div className="banner info">
            <strong>Two boxes are drafted from your notebook</strong>
            <p>
              Built from {drafted.join('; ')}. Read them before you hand the form in &mdash; they are
              a summary of what you recorded, not of what was said.
            </p>
          </div>
        )}
        {MEETING_FIELDS.map((f) => (
          <div className="field" key={f.id}>
            <label className="lbl" htmlFor={`mf-${f.id}`}>
              {f.en} <span className="ku-label">{f.ku}</span>
              {f.draftable && values[f.id] && <span className="chip blue">drafted</span>}
            </label>
            {f.long ? (
              <textarea
                id={`mf-${f.id}`}
                rows={f.id === 'comments' ? 2 : 4}
                value={values[f.id] ?? ''}
                onChange={(e) => set(f.id, e.target.value)}
              />
            ) : (
              <input
                id={`mf-${f.id}`}
                value={values[f.id] ?? ''}
                onChange={(e) => set(f.id, e.target.value)}
              />
            )}
            {f.id === 'recommendations' && wording.recommendations && !values.recommendations && (
              <LastTime
                text={wording.recommendations}
                onUse={() => set('recommendations', wording.recommendations)}
              />
            )}
            {f.id === 'supervisorTasks' && wording.supervisorTasks && !values.supervisorTasks && (
              <LastTime
                text={wording.supervisorTasks}
                onUse={() => set('supervisorTasks', wording.supervisorTasks)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="card no-print">
        {gaps.length > 0 && (
          <p className="warn-text">
            Still empty: {gaps.map((g) => g.en.toLowerCase()).join(', ')}. You can save it anyway and
            finish it after the meeting.
          </p>
        )}
        <div className="row gap wrap">
          <button className="primary" onClick={() => void save()}>
            Save the form
          </button>
          <button onClick={() => onPrint(values)}>See the printable form</button>
          <button className="ghost" onClick={() => void saveDocx(values)}>
            Download as Word
          </button>
        </div>
      </div>
    </>
  );
}

/** What the supervisor said last time, offered rather than inserted. */
function LastTime({ text, onUse }: { text: string; onUse: () => void }) {
  return (
    <details className="last-time">
      <summary>What your supervisor said last time</summary>
      <p className="small">{text}</p>
      <button className="ghost" onClick={onUse}>
        Use this wording again
      </button>
      <p className="small muted">
        Only if they said it again. This box is part of a signed record of what another person said,
        so the app will not fill it in for you.
      </p>
    </details>
  );
}

/* ------------------------------------------------------------ the paper */

/**
 * The form as it is printed, laid out like the original.
 *
 * The table is `dir="rtl"`: the Kurdish heading sits on the right and the
 * answer on the left, which is the order the paper uses and the order Word
 * writes the cells in.
 */
function PrintableForm({ values, onBack }: { values: FormValues; onBack: () => void }) {
  return (
    <>
      <div className="card no-print">
        <div className="row gap wrap">
          <button className="primary" onClick={() => window.print()}>
            Save as PDF or print
          </button>
          <button className="ghost" onClick={() => void saveDocx(values)}>
            Download as Word
          </button>
          <button className="ghost" onClick={onBack}>
            Back
          </button>
        </div>
        <p className="help">
          Choose <strong>Save as PDF</strong> as the printer. On an iPhone: the share button, then
          Print, then pinch outwards on the preview to turn it into a PDF. It is made on this device
          and goes nowhere.
        </p>
      </div>

      <div className="form-paper" dir="rtl" lang="ckb">
        <h2 className="form-title">{FORM_TITLE_KU}</h2>
        <table className="form-table">
          <tbody>
            {FORM_FIELDS.filter((f) => !f.long || f.id === 'researchTitle').map((f) => (
              <tr key={f.id}>
                <th>{f.ku}</th>
                <td dir="auto">{values[f.id] || '\u00a0'}</td>
              </tr>
            ))}
            {FORM_FIELDS.filter((f) => f.long && f.id !== 'researchTitle').map((f) => (
              <tr key={f.id}>
                <td colSpan={2} className="form-tall">
                  <div className="form-tall-head">{f.ku}</div>
                  <div className="form-tall-body" dir="auto">
                    {values[f.id] || '\u00a0'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="form-signatures">
          <div>
            <div>
              {SIGNATURE_KU.studentSignature} : ................................
            </div>
            <div>
              {SIGNATURE_KU.studentName} : <span dir="auto">{values.studentName || ''}</span>
            </div>
            <div>
              {SIGNATURE_KU.date} : <span dir="auto">{values.meetingDate || ''}</span>
            </div>
          </div>
          <div>
            <div>
              {SIGNATURE_KU.supervisorSignature} : ................................
            </div>
            <div>
              {SIGNATURE_KU.supervisorName} : <span dir="auto">{values.supervisor || ''}</span>
            </div>
            <div>
              {SIGNATURE_KU.date} : <span dir="auto">{values.meetingDate || ''}</span>
            </div>
          </div>
        </div>
        <p className="form-en no-print">{FORM_TITLE_EN}</p>
      </div>
    </>
  );
}
