// The plan of time points, on screen: make a whole study plan at once from a
// ready-made set, or type the moments by hand, then tick each one off as the
// sample is taken.

import { useState } from 'react';
import {
  PLANS,
  buildPlan,
  emptySchedule,
  hasClockTime,
  isoLocal,
  newPull,
  nextPull,
  parseOffsets,
  pullTime,
  scheduleProgress,
  sortPulls,
  urgencyOf,
  usedPulls,
  addUnits,
  offsetWords,
  type Plan,
  type Pull,
  type ScheduleValue,
  type Unit,
} from '../calc/schedule';
import { Progress } from './components';
import type { Update } from '../core/types';

const URGENCY_WORDS: Record<string, string> = {
  overdue: 'late',
  now: 'within the hour',
  today: 'today',
  soon: 'this week',
  later: '',
  done: 'done',
};

function whenText(p: Pull, now = Date.now()): string {
  const t = pullTime(p);
  if (t == null) return 'no date yet';
  const d = new Date(t);
  const day = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const time = hasClockTime(p) ? `, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
  const u = urgencyOf(p, now);
  const word = URGENCY_WORDS[u];
  return `${day}${time}${word && u !== 'done' ? ` · ${word}` : ''}`;
}

export function ScheduleInput({
  value,
  onChange,
}: {
  value: ScheduleValue | undefined;
  onChange: (v: Update<ScheduleValue>) => void;
}) {
  const v = value ?? emptySchedule();
  const rows = sortPulls(v.rows);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [start, setStart] = useState(() => isoLocal(new Date(), true));
  const [label, setLabel] = useState('');
  const [custom, setCustom] = useState('');
  const [unit, setUnit] = useState<Unit>('min');

  const set = (next: Pull[]) => onChange({ type: 'schedule', rows: next });
  const change = (id: string, patch: Partial<Pull>) => set(v.rows.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const makePlan = () => {
    if (!plan) return;
    const built =
      plan.id === 'custom'
        ? parseOffsets(custom).map((n) => {
            const at = isoLocal(addUnits(new Date(start), n, unit), unit === 'min' || unit === 'h');
            const what = n === 0 ? 'At the start' : `After ${offsetWords(n, unit).toLowerCase()}`;
            return newPull(label ? `${label} — ${what}` : what, at);
          })
        : buildPlan(plan, start, label.trim() || undefined);
    if (!built.length) return;
    set([...v.rows, ...built]);
    setPlan(null);
    setCustom('');
  };

  const p = scheduleProgress(v);
  const next = nextPull(v);

  return (
    <div className="schedule-edit">
      {rows.length > 0 && (
        <>
          <Progress value={p.percent} />
          <p className="small muted">
            {p.done} of {p.total} time points done
            {next && !next.done && ` · next: ${next.label} (${whenText(next)})`}
          </p>
        </>
      )}

      <ul className="pulls">
        {rows.map((r) => (
          <li key={r.id} className={`pull ${r.done ? 'done' : urgencyOf(r)}`}>
            <label className="check tick" aria-label={`${r.label || 'Time point'} done`}>
              <input
                type="checkbox"
                checked={!!r.done}
                onChange={(e) => change(r.id, { done: e.target.checked, doneAt: e.target.checked ? Date.now() : undefined })}
              />
            </label>
            <div className="pull-body">
              <input
                className="pull-label"
                aria-label="What to do"
                placeholder="e.g. Pull the 1-month sample"
                value={r.label}
                onChange={(e) => change(r.id, { label: e.target.value })}
              />
              <div className="row wrap">
                <input
                  type={hasClockTime(r) ? 'datetime-local' : 'date'}
                  aria-label="When"
                  value={r.at}
                  onChange={(e) => change(r.id, { at: e.target.value })}
                />
                <button
                  type="button"
                  className="ghost small"
                  onClick={() =>
                    change(r.id, {
                      at: hasClockTime(r) ? r.at.slice(0, 10) : `${r.at || isoLocal(new Date(), false)}T09:00`,
                    })
                  }
                >
                  {hasClockTime(r) ? 'Day only' : 'Add a time'}
                </button>
                <button type="button" className="ghost small danger" onClick={() => set(v.rows.filter((x) => x.id !== r.id))}>
                  🗑
                </button>
              </div>
              <input
                className="small"
                aria-label="Note"
                placeholder="Note (optional)"
                value={r.note ?? ''}
                onChange={(e) => change(r.id, { note: e.target.value })}
              />
              <span className="small muted">{whenText(r)}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="row wrap">
        <button type="button" className="ghost" onClick={() => set([...v.rows, newPull('', isoLocal(new Date(), false))])}>
          + Add one time point
        </button>
        <button type="button" className="ghost" onClick={() => setPlan(PLANS[0])}>
          📅 Make a whole plan at once
        </button>
        {rows.some((r) => r.done) && (
          <button type="button" className="ghost small" onClick={() => set(v.rows.filter((r) => !r.done))}>
            Clear the finished ones
          </button>
        )}
      </div>

      {plan && (
        <div className="plan-maker">
          <div className="field">
            <label htmlFor="plan-kind">What kind of plan</label>
            <select
              id="plan-kind"
              value={plan.id}
              onChange={(e) =>
                setPlan(
                  e.target.value === 'custom'
                    ? { id: 'custom', name: 'My own time points', what: '', unit, offsets: [], clock: true, why: '' }
                    : PLANS.find((x) => x.id === e.target.value) ?? PLANS[0],
                )
              }
            >
              {PLANS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
              <option value="custom">My own time points…</option>
            </select>
            {plan.why && <p className="small muted">{plan.why}</p>}
          </div>
          {plan.id === 'custom' && (
            <>
              <div className="field">
                <label htmlFor="plan-offsets">The time points, counted from the start</label>
                <input
                  id="plan-offsets"
                  placeholder="e.g. 0, 1, 2, 4, 8, 24"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="plan-unit">Counted in</label>
                <select id="plan-unit" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                  <option value="min">minutes</option>
                  <option value="h">hours</option>
                  <option value="day">days</option>
                  <option value="week">weeks</option>
                  <option value="month">months</option>
                </select>
              </div>
            </>
          )}
          <div className="field">
            <label htmlFor="plan-start">Starting</label>
            <input
              id="plan-start"
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plan-label">Which sample (optional)</label>
            <input id="plan-label" placeholder="e.g. F3" value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <div className="row">
            <button type="button" className="primary" onClick={makePlan}>
              Add{' '}
              {plan.id === 'custom' ? parseOffsets(custom).length || '' : plan.offsets.length} time point
              {(plan.id === 'custom' ? parseOffsets(custom).length : plan.offsets.length) === 1 ? '' : 's'}
            </button>
            <button type="button" className="ghost" onClick={() => setPlan(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Read-only: what the plan is and how far through it you are. */
export function ScheduleDisplay({ value }: { value: ScheduleValue | undefined }) {
  const rows = sortPulls(usedPulls(value));
  if (!rows.length) return <span className="muted">No time points planned.</span>;
  const p = scheduleProgress(value);
  const next = nextPull(value);
  return (
    <div>
      <Progress value={p.percent} />
      <p className="small muted">
        {p.done} of {p.total} time points done
        {next && !next.done && ` · next: ${next.label} (${whenText(next)})`}
      </p>
      <ul className="pulls view">
        {rows.map((r) => (
          <li key={r.id} className={`pull ${r.done ? 'done' : urgencyOf(r)}`}>
            <span className="pull-mark" aria-hidden="true">
              {r.done ? '✓' : '○'}
            </span>
            <div>
              <div className={r.done ? 'struck' : ''}>{r.label || 'Time point'}</div>
              <div className="small muted">
                {whenText(r)}
                {r.note ? ` · ${r.note}` : ''}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
