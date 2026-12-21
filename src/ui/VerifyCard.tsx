// The Draft / Verified card that sits on a reference or a procedure, and the
// badge that shows where it stands at a glance.

import { useState } from 'react';
import {
  STATUS_WORDS,
  VERIFY_KEY,
  asDraft,
  checksFor,
  kindOfSection,
  makeVerification,
  statusOf,
  verificationOf,
  type Status,
  type VerifyKind,
} from '../core/verify';
import { recordTitle } from '../core/records';
import type { Rec } from '../core/types';
import { toast, useVault, vault } from './store';

const CHIP: Record<Status, string> = { draft: 'chip', verified: 'chip ok', lapsed: 'chip warn' };
const MARK: Record<Status, string> = { draft: '○', verified: '✓', lapsed: '!' };

export function VerifyBadge({ rec }: { rec: Rec }) {
  const status = statusOf(rec);
  return (
    <span className={CHIP[status]} title={STATUS_WORDS[status]}>
      {MARK[status]} {STATUS_WORDS[status]}
    </span>
  );
}

const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function VerifyCard({ rec }: { rec: Rec }) {
  const v = useVault();
  const kind = kindOfSection(v, rec.col);
  const [open, setOpen] = useState(false);
  const [ticks, setTicks] = useState<string[]>([]);
  const [note, setNote] = useState('');
  if (!kind) return null;

  const schema = v.schema(rec.col);
  const status = statusOf(rec);
  const mark = verificationOf(rec);
  const checks = checksFor(kind);
  const ready = checks.every((c) => ticks.includes(c.id));

  const save = async () => {
    const made = makeVerification(kind, rec, ticks, note);
    if (!made) return;
    await vault.update(rec, { ...rec.data, [VERIFY_KEY]: made as never }, `“${recordTitle(rec, schema)}” marked verified`);
    toast('Marked as verified', { undo: true });
    setOpen(false);
    setTicks([]);
    setNote('');
  };

  const backToDraft = async () => {
    await vault.update(rec, { ...rec.data, [VERIFY_KEY]: asDraft() as never }, `“${recordTitle(rec, schema)}” put back to draft`);
    toast('Put back to draft', { undo: true });
  };

  return (
    <div className={`verify-card ${status}`}>
      <div className="spread">
        <strong>
          {MARK[status]} {STATUS_WORDS[status]}
        </strong>
        {status === 'verified' ? (
          <button className="ghost small" onClick={backToDraft}>
            Put back to draft
          </button>
        ) : (
          <button className="primary small" onClick={() => setOpen(!open)}>
            {open ? 'Not now' : status === 'lapsed' ? 'Check it again' : 'Mark as verified'}
          </button>
        )}
      </div>

      {status === 'verified' && (
        <p className="small muted">
          Checked against the source{mark.at ? ` on ${date(mark.at)}` : ''}
          {mark.note ? ` — ${mark.note.replace(/[.\s]+$/, '')}` : ''}. Editing it puts it back to needing a check.
        </p>
      )}
      {status === 'lapsed' && (
        <p className="small">
          This was checked{mark.at ? ` on ${date(mark.at)}` : ''}, and has been edited since. What was checked is not
          what is here now.
        </p>
      )}
      {status === 'draft' && !open && (
        <p className="small muted">
          {kind === 'reference'
            ? 'Nobody has yet confirmed that this matches the paper itself.'
            : 'Nobody has yet confirmed that this matches the source it came from.'}
        </p>
      )}

      {open && (
        <div className="verify-checks">
          <p className="small">
            Tick each one only if it is true. The app cannot know whether you opened the paper; this is you saying that
            you did.
          </p>
          {checks.map((c) => (
            <label className="check" key={c.id}>
              <input
                type="checkbox"
                checked={ticks.includes(c.id)}
                onChange={(e) => setTicks((old) => (e.target.checked ? [...old, c.id] : old.filter((x) => x !== c.id)))}
              />
              <span>{c.text}</span>
            </label>
          ))}
          <label className="field">
            <span className="lbl">Anything worth noting (optional)</span>
            <input
              placeholder="e.g. checked against the PDF, p. 114; the year in PubMed is wrong"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <div className="row">
            <button className="primary" disabled={!ready} onClick={save}>
              Mark as verified
            </button>
            <button className="ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
          {!ready && <p className="small muted">All of the boxes have to be ticked before it can be called verified.</p>}
        </div>
      )}
    </div>
  );
}

export type { VerifyKind };
