// "Today": the one screen to look at before putting the gloves on.
//
// Everything on it is already written down somewhere else — a time point in a
// study plan, a task, a meeting, a reagent's expiry date, a running timer. It
// is gathered here so that the day does not depend on remembering.

import { useEffect, useState } from 'react';
import { dayPlan, daySummary, dueCount, piles, tickPull, type Due } from '../core/day';
import { hasClockTime } from '../calc/schedule';
import { href } from '../ui/router';
import { toast, usePrefs, useVault } from '../ui/store';
import { allTimers, alarmsState, askForAlarms } from '../ui/timers';
import { formatLeft } from '../core/timers';
import { scheduleSections } from '../core/day';
import { Icon } from '../ui/Icon';

const ICON: Record<Due['kind'], string> = {
  pull: '',
  task: '✓',
  meeting: '👥',
  expiry: '⏳',
  timer: '⏱',
};

const KIND_WORD: Record<Due['kind'], string> = {
  pull: 'Sample due',
  task: 'Task',
  meeting: 'Meeting',
  expiry: 'Expiry',
  timer: 'Timer',
};

function clock(at: number | null, withTime: boolean): string {
  if (at == null) return '';
  const d = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  const day = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  return withTime ? `${day}, ${two(d.getHours())}:${two(d.getMinutes())}` : day;
}

function DueRow({ d }: { d: Due }) {
  const v = useVault();
  const link = d.link && 'href' in d.link ? d.link.href : d.link ? href('s', d.link.col, 'r', d.link.recId) : undefined;
  const withTime = d.kind === 'timer' || (d.at != null && new Date(d.at).getHours() + new Date(d.at).getMinutes() > 0);

  return (
    <li className={`due ${d.urgency}`}>
      <span className="due-icon" aria-hidden="true">
        {ICON[d.kind]}
      </span>
      <div className="due-body">
        <div className="item-title">
          {link ? <a href={link}>{d.what}</a> : d.what}
        </div>
        <div className="small muted">
          {KIND_WORD[d.kind]} · {d.where}
          {d.at != null && ` · ${clock(d.at, withTime)}`}
          {d.kind === 'timer' && d.at != null && d.at > Date.now() && ` · ${formatLeft(d.at - Date.now())} left`}
          {d.note && ` · ${d.note}`}
        </div>
      </div>
      {d.tick && (
        <button
          className="primary small"
          onClick={async () => {
            await tickPull(v, d.tick!, true);
            toast(`Ticked off: ${d.what}`, { undo: true });
          }}
        >
          Done
        </button>
      )}
    </li>
  );
}

function Pile({ title, list, note }: { title: string; list: Due[]; note?: string }) {
  if (!list.length) return null;
  return (
    <section className="card">
      <h3>
        {title} <span className="chip">{list.length}</span>
      </h3>
      {note && <p className="small muted">{note}</p>}
      <ul className="due-list">
        {list.map((d, i) => (
          <DueRow key={`${d.kind}-${i}-${d.what}`} d={d} />
        ))}
      </ul>
    </section>
  );
}

export function TodayPage() {
  const v = useVault();
  const { prefs } = usePrefs();
  const [, setN] = useState(0);
  const timers = allTimers(v);
  const list = dayPlan(v, { warnDays: prefs.expiryWarnDays, timers });
  const p = piles(list);
  const [perm, setPerm] = useState(alarmsState());

  // The clock moves, so "within the hour" and the countdowns must too.
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const plans = scheduleSections(v);
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <section className="card">
        <div className="spread">
          <h2><Icon glyph={"\u1f4c6"} label="Today" /> Today</h2>
          <span className="small muted">{today}</span>
        </div>
        <p className={dueCount(list) ? '' : 'muted'}>
          <strong>{daySummary(list)}</strong>
        </p>
        <p className="small muted">
          Everything here is already written in your sections — study plans, tasks, meetings, expiry dates and timers.
          Nothing is kept twice.
        </p>
        <div className="row wrap">
          <a className="btn ghost" href="#/timers">
            ⏱ Timers
          </a>
          <a className="btn ghost" href="#/dashboard">
            🏠 Dashboard
          </a>
        </div>
      </section>

      <Pile title="Late" list={p.overdue} note="Due before now. Tick it off, or move its date." />
      <Pile title="Within the hour" list={p.now} />
      <Pile title="Today" list={p.today} />
      <Pile title="This week" list={p.soon} />

      {list.length === 0 && (
        <section className="card">
          <p className="muted">
            Nothing is due. Time points appear here once a section has a <strong>Plan of time points</strong> field —
            add one in <a href="#/sections">Add / edit sections</a>, then make a whole stability or release plan in one
            go.
          </p>
        </section>
      )}

      {plans.length === 0 && (
        <section className="card">
          <h3>No study plan yet</h3>
          <p className="small muted">
            A <strong>Plan of time points</strong> field turns “0, 1, 2, 3 and 6 months” into a list the app can remind
            you about. Add one to your stability or release section (<a href="#/sections">Add / edit sections</a> → the
            section → <strong>+ Add field</strong> → <em>Plan of time points</em>), then press{' '}
            <strong>Make a whole plan at once</strong>.
          </p>
        </section>
      )}

      {perm === 'default' && (
        <section className="card">
          <h3>Be told when a timer finishes</h3>
          <p className="small muted">
            The phone shows its own notification when a timer goes off. Nothing is sent anywhere.
          </p>
          <button
            className="primary"
            onClick={async () => {
              setPerm(await askForAlarms());
            }}
          >
            Allow notifications
          </button>
        </section>
      )}
    </>
  );
}

export { hasClockTime };
