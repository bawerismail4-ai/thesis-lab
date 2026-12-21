// "I did this differently" — one tap on a step, a few words, and it is kept
// with the step, found by the search, and printed in the report.

import { useState } from 'react';
import {
  IMPACT_WORDS,
  deviationText,
  newDeviation,
  type Deviation,
  type Impact,
} from '../core/deviations';
import { formatDate } from '../core/records';
import { href } from './router';
import { useVault } from './store';
import { recordTitle } from '../core/records';

const IMPACTS: Impact[] = ['none', 'maybe', 'yes'];

function when(ms: number) {
  const d = new Date(ms);
  return `${formatDate(d.toISOString().slice(0, 10))}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** The list of differences already written on a step, with a way to remove one. */
export function DeviationList({
  list,
  onRemove,
}: {
  list: Deviation[];
  onRemove?: (id: string) => void;
}) {
  const v = useVault();
  if (!list.length) return null;
  return (
    <ul className="deviations">
      {list.map((d) => {
        const linked = d.recordId ? v.get(d.recordId) : undefined;
        return (
          <li key={d.id} className={`deviation${d.impact === 'yes' ? ' matters' : ''}`}>
            <div className="spread">
              <strong className="small">⚠️ Done differently</strong>
              <span className="small muted">{when(d.at)}</span>
            </div>
            <p className="small">{deviationText(d)}</p>
            <p className="small muted">
              {IMPACT_WORDS[d.impact ?? 'maybe']}
              {linked && (
                <>
                  {' · '}
                  <a href={href('s', linked.col, 'r', linked.id)}>
                    {recordTitle(linked, v.schema(linked.col))}
                  </a>
                </>
              )}
            </p>
            {onRemove && (
              <button className="ghost small danger" onClick={() => onRemove(d.id)}>
                Remove this note
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The button and the little form behind it.
 *
 * `sections` is where the resulting entry can be picked from — usually the
 * section this step writes its readings into, plus the batch list.
 */
export function DeviationButton({
  onAdd,
  suggestSample,
  linkTo,
}: {
  onAdd: (d: Deviation) => void;
  /** The sample the step is about right now, offered as a starting point. */
  suggestSample?: string;
  /** Sections whose entries can be pointed at. */
  linkTo?: string[];
}) {
  const v = useVault();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [why, setWhy] = useState('');
  const [sample, setSample] = useState(suggestSample ?? '');
  const [impact, setImpact] = useState<Impact>('maybe');
  const [recordId, setRecordId] = useState('');

  const choices = (linkTo ?? [])
    .flatMap((col) => v.list(col))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 25);

  const close = () => {
    setOpen(false);
    setText('');
    setWhy('');
    setImpact('maybe');
    setRecordId('');
  };

  if (!open) {
    return (
      <button className="ghost small" onClick={() => setOpen(true)} title="Write down what you did differently">
        ⚠️ I did this differently
      </button>
    );
  }

  return (
    <div className="deviation-form">
      <div className="field">
        <label htmlFor="dev-what">What did you actually do?</label>
        <textarea
          id="dev-what"
          rows={2}
          autoFocus
          placeholder="e.g. the bath read 92 °C, not 90"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="dev-why">Why? (optional)</label>
        <input
          id="dev-why"
          placeholder="e.g. the thermostat drifts"
          value={why}
          onChange={(e) => setWhy(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="dev-sample">Which sample? (optional)</label>
        <input id="dev-sample" placeholder="e.g. F3" value={sample} onChange={(e) => setSample(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="dev-impact">Do you think it changed the result?</label>
        <select id="dev-impact" value={impact} onChange={(e) => setImpact(e.target.value as Impact)}>
          {IMPACTS.map((i) => (
            <option key={i} value={i}>
              {IMPACT_WORDS[i]}
            </option>
          ))}
        </select>
      </div>
      {choices.length > 0 && (
        <div className="field">
          <label htmlFor="dev-rec">The entry this produced (optional)</label>
          <select id="dev-rec" value={recordId} onChange={(e) => setRecordId(e.target.value)}>
            <option value="">— none —</option>
            {choices.map((r) => (
              <option key={r.id} value={r.id}>
                {recordTitle(r, v.schema(r.col))} · {v.schema(r.col)?.name ?? r.col}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="row">
        <button
          className="primary"
          disabled={!text.trim()}
          onClick={() => {
            onAdd(
              newDeviation(text, {
                why: why.trim() || undefined,
                sample: sample.trim() || undefined,
                impact,
                recordId: recordId || undefined,
              }),
            );
            close();
          }}
        >
          Save the note
        </button>
        <button className="ghost" onClick={close}>
          Cancel
        </button>
      </div>
      <p className="small muted">
        It stays with this step, the search finds it, and it is printed in the report — both under the step and in one
        list of everything that was done differently.
      </p>
    </div>
  );
}
