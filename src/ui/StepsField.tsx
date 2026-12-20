import { useState } from 'react';
import { emptySteps, gates, stepsFromText, stepsProgress, usedSteps, type Step, type StepsValue } from '../calc/steps';
import { Progress } from './components';
import { CorrectingText } from './autocorrect';

/** Writing a procedure: numbered steps, details, critical flags, decision gates. */
export function StepsInput({ value, onChange }: { value: StepsValue | undefined; onChange: (v: StepsValue) => void }) {
  const s: StepsValue = value && Array.isArray(value.rows) ? value : emptySteps();
  const [paste, setPaste] = useState(false);
  const [pasted, setPasted] = useState('');

  const set = (i: number, patch: Partial<Step>) =>
    onChange({ ...s, rows: s.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const add = (at = s.rows.length) =>
    onChange({ ...s, rows: [...s.rows.slice(0, at), { text: '' }, ...s.rows.slice(at)] });
  const remove = (i: number) => onChange({ ...s, rows: s.rows.filter((_, j) => j !== i) });
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= s.rows.length) return;
    const rows = [...s.rows];
    [rows[i], rows[j]] = [rows[j], rows[i]];
    onChange({ ...s, rows });
  };

  return (
    <div className="steps-edit">
      {s.rows.map((row, i) => (
        <div className="step-row" key={i}>
          <div className="spread">
            <strong className="step-no">Step {i + 1}</strong>
            <span className="row">
              <button type="button" className="ghost small" aria-label={`Move step ${i + 1} up`} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="ghost small" aria-label={`Move step ${i + 1} down`} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className="ghost small" aria-label={`Remove step ${i + 1}`} onClick={() => remove(i)}>
                🗑
              </button>
            </span>
          </div>
          <label className="field">
            <span className="lbl">What to do</span>
            <CorrectingText
              multiline
              rows={2}
              value={row.text ?? ''}
              onChange={(t) => set(i, { text: t })}
              placeholder="e.g. Disperse the gellan gum in purified water at 90 °C"
            />
          </label>
          <label className="field">
            <span className="lbl">Settings and amounts</span>
            <CorrectingText
              value={row.detail ?? ''}
              onChange={(t) => set(i, { detail: t })}
              placeholder="e.g. 4 °C, 500 rpm, 30 min"
            />
          </label>
          <label className="field">
            <span className="lbl">Decision gate – what must be true before going on</span>
            <CorrectingText
              multiline
              rows={2}
              value={row.gate ?? ''}
              onChange={(t) => set(i, { gate: t })}
              placeholder="e.g. Solution clear; if hazy, keep at 4 °C overnight and check again"
            />
          </label>
          <div className="row">
            <label className="check" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={!!row.critical} onChange={(e) => set(i, { critical: e.target.checked })} />
              <span>Critical step</span>
            </label>
            <label className="check" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={!!row.done} onChange={(e) => set(i, { done: e.target.checked })} />
              <span>Done</span>
            </label>
          </div>
        </div>
      ))}
      <div className="row">
        <button type="button" onClick={() => add()}>
          + Add step
        </button>
        <button type="button" className="ghost" onClick={() => setPaste((p) => !p)}>
          📋 Paste a list
        </button>
      </div>
      {paste && (
        <div className="card" style={{ marginTop: '0.5rem' }}>
          <label className="field">
            <span className="lbl">One step per line</span>
            <textarea value={pasted} rows={5} onChange={(e) => setPasted(e.target.value)} />
          </label>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const imported = stepsFromText(pasted);
              const keep = usedSteps(s);
              onChange({ type: 'steps', rows: [...keep, ...imported.rows].filter((r) => r.text.trim() !== '') });
              setPasted('');
              setPaste(false);
            }}
          >
            Add these steps
          </button>
        </div>
      )}
    </div>
  );
}

/** Reading a procedure: a numbered list you can tick off as you work. */
export function StepsDisplay({ value, onChange }: { value: StepsValue | undefined; onChange?: (v: StepsValue) => void }) {
  const rows = usedSteps(value);
  if (!rows.length) return <span className="muted">No steps yet.</span>;
  const p = stepsProgress(value);
  const g = gates(value);
  const tick = (i: number, done: boolean) => {
    if (!onChange || !value) return;
    let seen = -1;
    onChange({
      ...value,
      rows: value.rows.map((r) => {
        if ((r.text ?? '').trim() === '') return r;
        seen += 1;
        return seen === i ? { ...r, done } : r;
      }),
    });
  };

  return (
    <div className="steps-view">
      <Progress value={p.percent} />
      <p className="small muted">
        {p.done} of {p.total} steps done
        {g.length ? ` · ${g.length} decision gate${g.length === 1 ? '' : 's'}` : ''}
      </p>
      <ol className="steps">
        {rows.map((r, i) => (
          <li key={i} className={r.critical ? 'critical' : ''}>
            <label className="check" style={{ marginBottom: 0, alignItems: 'flex-start' }}>
              <input type="checkbox" checked={!!r.done} disabled={!onChange} onChange={(e) => tick(i, e.target.checked)} />
              <span>
                <span className={r.done ? 'done' : ''}>{r.text}</span>
                {r.critical && <span className="chip warn"> critical</span>}
                {r.detail && <div className="small muted">{r.detail}</div>}
                {r.gate && (
                  <div className="small gate">
                    <strong>Gate:</strong> {r.gate}
                  </div>
                )}
              </span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}
