import { useMemo, useState } from 'react';
import { numericValue, recordDate, recordTitle, sortRecords, formatDate, todayISO } from '../core/records';
import type { Phase, Rec } from '../core/types';
import { fmt } from '../calc/stats';
import { Modal, Progress, Sparkline, timeAgo } from '../ui/components';
import { href } from '../ui/router';
import { toast, usePrefs, useVault } from '../ui/store';
import { daysUntil, inventorySections } from '../core/detect';
import { BackupStatusText, useBackupStatus } from './Backup';
import { ProtectionBadge } from '../ui/ProtectionCard';
import { newId } from '../core/id';
import { dayPlan, daySummary, dueCount, piles } from '../core/day';
import { allTimers } from '../ui/timers';
import { formDue, parseFormDate } from '../calc/supervision';
import { latestForm } from '../core/supervisionDraft';
import { Icon } from '../ui/Icon';
import { buildReport } from '../core/report';
import { FunnelBars, ReportBand } from '../ui/Report';
import { CampusTile } from '../ui/CampusTile';
import { StageDial, arcsFrom } from '../ui/StageDial';
import { chapterProgress } from '../core/progress';
import { Cinema } from '../ui/Cinema';
import { Reel } from '../ui/Reel';
import { useChatEnabled } from '../ui/useAdvanced';
import { reelBlocks } from '../core/reel';

export function Dashboard() {
  const v = useVault();
  const backup = useBackupStatus();
  const schemas = v.schemas();
  const has = (id: string) => !!v.schema(id);

  // Items whose status is "In progress" in sections that opt in.
  const inProgress: Rec[] = [];
  for (const s of schemas) {
    if (!s.showInProgress) continue;
    const statusField = s.fields.find((f) => f.type === 'select' && f.options?.includes('In progress'));
    if (!statusField) continue;
    inProgress.push(...v.list(s.id).filter((r) => r.data[statusField.id] === 'In progress'));
  }
  inProgress.sort((a, b) => b.updatedAt - a.updatedAt);

  // Key results: number fields marked "show on dashboard".
  const keyResults: { label: string; unit?: string; series: number[]; last: number; lastRec: Rec }[] = [];
  for (const s of schemas) {
    for (const f of s.fields) {
      if (!f.dashboard) continue;
      const recs = sortRecords(v.list(s.id), s).reverse();
      const pts = recs.map((r) => ({ r, y: numericValue(f, r.data[f.id]) })).filter((p) => p.y !== null) as { r: Rec; y: number }[];
      if (!pts.length) continue;
      keyResults.push({
        label: `${f.label} · ${s.name}`,
        unit: f.unit,
        series: pts.map((p) => p.y),
        last: pts[pts.length - 1].y,
        lastRec: pts[pts.length - 1].r,
      });
    }
  }

  // Tasks and meetings.
  const ms = v.schema('meetings');
  const today = todayISO();
  const upcoming = ms
    ? v
        .list('meetings')
        .filter((r) => r.data.status !== 'Done' && (r.data.kind !== 'Meeting' || !r.data.date || String(r.data.date) >= today))
        .sort((a, b) => String(a.data.date || '9999').localeCompare(String(b.data.date || '9999')))
        .slice(0, 6)
    : [];

  const recent = v
    .allUserRecords()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  const st = v.settings();
  // Counted fresh whenever anything in the notebook changes. getVersion() is
  // what makes that true: the vault is one object, so without it this screen
  // would keep showing the figures from whenever it first opened.
  const report = useMemo(() => buildReport(v), [v, v.getVersion()]);
  // The dial's order is the plan you wrote: materials, QbD, calibration,
  // preformulation, the design batches, stability, analysis.
  const chatOn = useChatEnabled() === true;
  // The whole app, as blocks to scroll through: sections first, in the order
  // they already have, then the app's own screens.
  const blocks = useMemo(() => reelBlocks(v, chatOn), [v, v.getVersion(), chatOn]);

  const arcs = useMemo(
    () => arcsFrom(chapterProgress(v), ['qbd', 'uv', 'preformulation', 'doe', 'analysis']),
    [v, v.getVersion()],
  );
  // The first name only. A greeting that reads out somebody's full legal
  // name is not a greeting, it is a summons.
  const firstName = (st.author || '').trim().split(/\s+/)[0] || undefined;
  return (
    <div className="dash">
      {/* The opening shot carries the thesis title, so it is not said twice. */}
      <Cinema title={st.thesisTitle || 'My thesis'} who={st.author || ''} />
      {/* Everything else the app has, in order, so the page runs on. */}
      <Reel blocks={blocks} />
      <ReportBand report={report} name={firstName} />
      <div className="grid two dash-top">
        {arcs.length > 0 && (
          <div className="card">
            <h2>The thesis, stage by stage</h2>
            <StageDial arcs={arcs} />
          </div>
        )}
        <CampusTile />
      </div>

      {report.funnel && (
        <div className="card">
          <h3>The formulations, and how far each has got</h3>
          <FunnelBars report={report} />
          <p className="small muted" style={{ marginTop: '0.5rem' }}>
            Green is what passed a criterion that has a source behind it. Red is what a criterion
            stopped. <a href={href('flow')}>Open the board</a> to see which criterion, and why.
          </p>
        </div>
      )}

      {backup.overdue && (
        <div className="banner warn">
          <div>
            <strong>Time for a backup.</strong>{' '}
            {backup.last ? `Your last backup was ${timeAgo(backup.last)}.` : 'You have not made a backup yet.'}
          </div>
          <a className="btn primary" href="#/backup">
            Back up now
          </a>
        </div>
      )}

      <FormDue />

      <DueToday />

      <div className="quick">
        {has('notebook') && (
          <a className="btn" href={href('s', 'notebook', 'new') + `?type=Experiment&status=${encodeURIComponent('In progress')}&date=${today}`}>
            <Icon glyph="🧪" label="New experiment" />New experiment
          </a>
        )}
        {has('notebook') && (
          <a className="btn" href={href('s', 'notebook', 'new') + `?type=Note&date=${today}`}>
            <Icon glyph="📝" label="New note" />New note
          </a>
        )}
        {has('library') && (
          <a className="btn" href={href('s', 'library', 'new') + '?read=' + encodeURIComponent('To read')}>
            <Icon glyph="📚" label="Add reference" />Add reference
          </a>
        )}
      </div>

      <div className="grid two">
        <Phases />

        <section className="card">
          <h2><Icon glyph={"\u1f52c"} label="In progress" /> In progress</h2>
          {inProgress.length === 0 ? (
            <p className="muted small">Nothing in progress. Items with status “In progress” appear here.</p>
          ) : (
            <ul className="list">
              {inProgress.slice(0, 6).map((r) => {
                const s = v.schema(r.col);
                const d = recordDate(r, s);
                return (
                  <li key={r.id}>
                    <a href={href('s', r.col, 'r', r.id)}>
                      <div className="item-title">{recordTitle(r, s)}</div>
                      <div className="small muted">
                        {s?.icon} {s?.name}
                        {d ? ` · ${formatDate(d)}` : ''}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Expiring />

        <section className="card">
          <h2><Icon glyph={"\u1f4c8"} label="Key results" /> Key results</h2>
          {keyResults.length === 0 ? (
            <p className="muted small">
              No key results yet. In <a href="#/sections">Sections &amp; fields</a>, tick “Show on dashboard” for a number
              field (for example gelation temperature) and its latest values appear here with a mini chart.
            </p>
          ) : (
            <ul className="list">
              {keyResults.map((k) => (
                <li key={k.label}>
                  <a href={href('s', k.lastRec.col, 'r', k.lastRec.id)} className="spread" style={{ display: 'flex' }}>
                    <span>
                      <span className="small muted">{k.label}</span>
                      <br />
                      <span className="result">
                        {fmt(k.last)} {k.unit}
                      </span>{' '}
                      <span className="small muted">({recordTitle(k.lastRec, v.schema(k.lastRec.col))})</span>
                    </span>
                    <Sparkline values={k.series} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="spread">
            <h2><Icon glyph={"\u1f4c5"} label="Tasks &amp; meetings" /> Tasks &amp; meetings</h2>
            {ms && (
              <a className="btn icon-btn" href={href('s', 'meetings', 'new') + `?kind=Task&status=${encodeURIComponent('To do')}`} aria-label="New task">
                +
              </a>
            )}
          </div>
          {upcoming.length === 0 ? (
            <p className="muted small">No open tasks or upcoming meetings.</p>
          ) : (
            <ul className="list">
              {upcoming.map((r) => {
                const overdue = r.data.date && String(r.data.date) < today;
                return (
                  <li key={r.id}>
                    <a href={href('s', 'meetings', 'r', r.id)}>
                      <div className="spread">
                        <span className="item-title">
                          {r.data.kind === 'Meeting' ? '👥 ' : '☑️ '}
                          {recordTitle(r, ms)}
                        </span>
                        {r.data.date ? (
                          <span className={`chip ${overdue ? 'danger' : 'blue'}`}>
                            {overdue ? 'Overdue · ' : ''}
                            {formatDate(String(r.data.date))}
                            {r.data.time ? ` ${r.data.time}` : ''}
                          </span>
                        ) : null}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <h2><Icon glyph={"\u1f4be"} label="Backup" /> Backup</h2>
          <ProtectionBadge />
          <p className="small">
            <BackupStatusText />
          </p>
          <a className="btn" href="#/backup">
            Open backup
          </a>
        </section>

        <section className="card">
          <h2><Icon glyph={"\u1f558"} label="Recently changed" /> Recently changed</h2>
          {recent.length === 0 ? (
            <p className="muted small">Nothing yet. Use the buttons above or open a section from the menu.</p>
          ) : (
            <ul className="list">
              {recent.map((r) => {
                const s = v.schema(r.col);
                return (
                  <li key={r.id}>
                    <a href={href('s', r.col, 'r', r.id)}>
                      <div className="item-title">{recordTitle(r, s)}</div>
                      <div className="small muted">
                        {s?.icon} {s?.name} · {timeAgo(r.updatedAt)}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Phases() {
  const v = useVault();
  const phases = v.settings().phases;
  const [editing, setEditing] = useState<Phase[] | null>(null);
  const overall = phases.length ? Math.round(phases.reduce((s, p) => s + p.percent, 0) / phases.length) : 0;

  const save = async () => {
    if (!editing) return;
    await v.saveSettings({ ...v.settings(), phases: editing.filter((p) => p.name.trim()) });
    setEditing(null);
    toast('Progress updated', { undo: true });
  };

  return (
    <section className="card">
      <div className="spread">
        <h2><Icon glyph={"\u1f393"} label="Thesis progress" /> Thesis progress</h2>
        <button className="icon-btn" onClick={() => setEditing(structuredClone(phases))}>
          Edit
        </button>
      </div>
      <p className="small muted">Overall: {overall} %</p>
      <div className="stack">
        {phases.map((p) => (
          <div key={p.id}>
            <div className="spread small">
              <span>{p.name}</span>
              <span className="muted">{p.percent} %</span>
            </div>
            <Progress value={p.percent} />
          </div>
        ))}
      </div>
      {editing && (
        <Modal onClose={() => setEditing(null)}>
          <h2>Thesis progress</h2>
          <p className="small muted">Drag the sliders. You can rename, add or remove phases.</p>
          {editing.map((p, i) => (
            <div key={p.id} style={{ marginBottom: '1rem' }}>
              <div className="row">
                <input
                  style={{ flex: 1 }}
                  aria-label="Phase name"
                  value={p.name}
                  onChange={(e) => setEditing(editing.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <button className="ghost icon-btn" aria-label={`Remove ${p.name}`} onClick={() => setEditing(editing.filter((_, j) => j !== i))}>
                  🗑
                </button>
              </div>
              <div className="row">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  style={{ flex: 1 }}
                  aria-label={`${p.name} percent`}
                  value={p.percent}
                  onChange={(e) => setEditing(editing.map((x, j) => (j === i ? { ...x, percent: Number(e.target.value) } : x)))}
                />
                <span className="nowrap" style={{ width: '3.5rem', textAlign: 'right' }}>
                  {p.percent} %
                </span>
              </div>
            </div>
          ))}
          <div className="spread">
            <button onClick={() => setEditing([...editing, { id: newId(), name: 'New phase', percent: 0 }])}>+ Add phase</button>
            <div className="row">
              <button onClick={() => setEditing(null)}>Cancel</button>
              <button className="primary" onClick={save}>
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}


/**
 * Anything that has expired or expires soon.
 *
 * It began as materials alone. A formulation batch now carries a use-by date
 * too, and a batch evaluated after its use-by is the same mistake as a
 * reagent used after its expiry - so both are watched, and the card no
 * longer says "materials".
 */
function Expiring() {
  const v = useVault();
  const { prefs } = usePrefs();
  const sections = inventorySections(v);
  if (!sections.length) return null;

  const items: { rec: Rec; name: string; days: number; date: string }[] = [];
  for (const { schema, expiry } of sections) {
    for (const rec of v.list(schema.id)) {
      const raw = rec.data[expiry.id];
      if (!raw) continue;
      const date = String(raw);
      const days = daysUntil(date);
      if (!Number.isFinite(days) || days > prefs.expiryWarnDays) continue;
      items.push({ rec, name: recordTitle(rec, schema), days, date });
    }
  }
  items.sort((a, b) => a.days - b.days);
  const expired = items.filter((i) => i.days < 0).length;

  return (
    <section className="card">
      <h2><Icon glyph={"\u23f3"} label="Expiring soon" /> Expiring soon</h2>
      {items.length === 0 ? (
        <p className="muted small">
          Nothing expires in the next {prefs.expiryWarnDays} days. Anything with an expiry or a
          use-by date is watched here &mdash; materials, and the batches you made.
        </p>
      ) : (
        <>
          <p className="small">
            {expired > 0 && (
              <strong>
                {expired} expired
                {items.length > expired ? ', ' : '. '}
              </strong>
            )}
            {items.length > expired
              ? `${items.length - expired} expiring within ${prefs.expiryWarnDays} days.`
              : ''}
          </p>
          <ul className="list">
            {items.slice(0, 6).map((i) => (
              <li key={i.rec.id}>
                <a href={href('s', i.rec.col, 'r', i.rec.id)}>
                  <div className="spread">
                    <span className="item-title">{i.name}</span>
                    <span className={`chip ${i.days < 0 ? 'danger' : 'warn'}`}>
                      {i.days < 0
                        ? `Expired ${formatDate(i.date)}`
                        : i.days === 0
                          ? 'Expires today'
                          : `${i.days} day${i.days === 1 ? '' : 's'} left`}
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
          {items.length > 6 && <p className="small muted">and {items.length - 6} more.</p>}
        </>
      )}
    </section>
  );
}

/** What is due, in one line, with a way through to the Today screen. */
function DueToday() {
  const v = useVault();
  const { prefs } = usePrefs();
  const list = dayPlan(v, { warnDays: prefs.expiryWarnDays, timers: allTimers(v) });
  const n = dueCount(list);
  const p = piles(list);
  if (!list.length) return null;
  const first = [...p.overdue, ...p.now, ...p.today, ...p.soon].slice(0, 3);
  return (
    <div className={`banner ${p.overdue.length ? 'warn' : 'info'}`}>
      <div>
        <strong>{daySummary(list)}</strong>
        <div className="small">
          {first.map((d) => d.what).join(' · ')}
          {list.length > first.length ? ` · and ${list.length - first.length} more` : ''}
        </div>
      </div>
      <a className="btn primary" href="#/today">
        {n ? 'See today' : 'See the week'}
      </a>
    </div>
  );
}

/**
 * The weekly question about the supervision form.
 *
 * Asked here rather than only inside the section, because a form nobody is
 * reminded of is a form filled in from memory in June for a meeting in
 * December. It is a question with a button, not a badge: either it is worth
 * acting on or it should not be on the screen.
 *
 * It goes quiet for a week after each form, counted from the meeting date
 * written on the form rather than from when the app was last opened.
 */
function FormDue() {
  const v = useVault();
  const due = useMemo(() => {
    if (!v.schemas().some((s) => s.id === 'supervision')) return null;
    const forms = v.list('supervision').map((r) => r.data as Record<string, string>);
    const last = latestForm(forms);
    return formDue(parseFormDate(last?.meetingDate), new Date());
  }, [v]);

  if (!due || !due.due) return null;
  return (
    <div className="banner info">
      <div>
        <strong>Another supervision form?</strong> {due.message}
      </div>
      <a className="btn primary" href="#/supervision">
        Fill it in
      </a>
    </div>
  );
}

