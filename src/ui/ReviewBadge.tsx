// The badge at the top of every procedure, and the box that changes it.
//
// It is deliberately loud while the procedure is a draft. A procedure that
// looks finished is a procedure somebody will follow at the bench.
import { useState } from 'react';
import { DRAFT_BADGE, newRecordedReview, recordedReview, reviewStanding, withRecordedReview } from '../core/reviewed';
import { recordTitle } from '../core/records';
import type { Rec, SectionSchema } from '../core/types';
import { toast, useVault } from './store';
import { todayISO } from '../core/records';

export { DRAFT_BADGE };

/** Just the badge, for a list row or the top of a page. */
export function ReviewBadge({ rec }: { rec: Rec }) {
  const s = reviewStanding(rec);
  const tone = s.level === 'signed' ? 'ok' : s.level === 'recorded' ? 'ok' : 'danger';
  return (
    <span className={`chip ${tone}`} title={s.detail}>
      {s.level === 'signed' ? '🔏' : s.level === 'recorded' ? '✅' : '⚠️'} {s.badge}
    </span>
  );
}

/** The badge, what it means, and the way to change it. */
export function ReviewCard({ rec, schema }: { rec: Rec; schema: SectionSchema }) {
  const v = useVault();
  const s = reviewStanding(rec);
  const had = recordedReview(rec);
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState(had?.reviewer ?? '');
  const [when, setWhen] = useState(had?.date ?? todayISO());
  const [note, setNote] = useState(had?.note ?? '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!who.trim()) return toast('Write who went through it with you.', { kind: 'error' });
    setBusy(true);
    try {
      await v.update(rec, withRecordedReview(rec, newRecordedReview(rec, who, when, note)) as never, `Recorded a supervisor review of \u201c${recordTitle(rec, schema)}\u201d`);
      setOpen(false);
      toast('Review recorded. It will show on the screen and in every report.');
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    if (!window.confirm('Remove the recorded review? It goes back to being a draft.')) return;
    await v.update(rec, withRecordedReview(rec, null) as never, `Removed the recorded review of \u201c${recordTitle(rec, schema)}\u201d`);
    toast('Back to draft.');
  };

  return (
    <div className={`card review-card ${s.warn ? 'warn' : 'ok'}`}>
      <div className="spread">
        <h2 style={{ margin: 0 }}>
          {s.level === 'signed' ? '🔏' : s.level === 'recorded' ? '✅' : '⚠️'} {s.badge}
        </h2>
      </div>
      <p className="small">{s.detail}</p>
      {!open ? (
        <div className="row">
          {s.level === 'signed' || s.level === 'lapsed' || s.level === 'changes-needed' ? (
            <a className="btn" href="#/signoff">
              Supervisor sign-off
            </a>
          ) : null}
          <button onClick={() => setOpen(true)}>{had ? 'Change the recorded review…' : 'Record a supervisor review…'}</button>
          {had && (
            <button className="danger" onClick={clear}>
              Remove it
            </button>
          )}
          {s.level === 'draft' && (
            <a className="btn" href="#/signoff">
              Ask for a signed sign-off
            </a>
          )}
        </div>
      ) : (
        <div className="banner">
          <div>
            <p className="small">
              This records <strong>your own account</strong> of a review: who went through this procedure with you and
              when. It is not a signature the app can check \u2014 for that, use the offline{' '}
              <a href="#/signoff">supervisor sign-off</a>, where your supervisor signs it with their own key.
            </p>
            <label className="field">
              <span className="lbl">Who went through it</span>
              <input type="text" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Dr A. Supervisor" />
            </label>
            <label className="field">
              <span className="lbl">On what day</span>
              <input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
            </label>
            <label className="field">
              <span className="lbl">Anything worth saying (optional)</span>
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Agreed the gellan concentration range" />
            </label>
          </div>
          <button className="primary" disabled={busy} onClick={save}>
            {busy ? 'Saving…' : 'Record it'}
          </button>
          <button disabled={busy} onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
