// The week, on one page, to print or hand over.

import { useMemo, useState } from 'react';
import { weekReport, weekTitle } from '../core/week';
import { useVault } from '../ui/store';

function clock(t: number): string {
  return new Date(t).toLocaleString(undefined, {
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function WeekPage() {
  const v = useVault();
  const [back, setBack] = useState(0);
  const r = useMemo(() => weekReport(v, back), [v, v.getVersion(), back]);

  return (
    <div className="weekly">
      <div className="row no-print spread">
        <div className="row">
          <button className="small" onClick={() => setBack(back + 1)}>
            &larr; Week before
          </button>
          <button className="small" disabled={back === 0} onClick={() => setBack(Math.max(0, back - 1))}>
            Week after &rarr;
          </button>
          {back > 0 && (
            <button className="small" onClick={() => setBack(0)}>
              This week
            </button>
          )}
        </div>
        <button className="primary" onClick={() => print()}>
          Print or save as PDF
        </button>
      </div>

      <div className="card">
        <header className="week-head">
          <p className="small muted coa-kind">{back === 0 ? 'This week' : `${back} ${back === 1 ? 'week' : 'weeks'} ago`}</p>
          <h1>{weekTitle(r)}</h1>
          <p className="week-say">{r.headline}</p>
        </header>

        {r.bySection.length > 0 && (
          <>
            <h2>Where the work went</h2>
            <ul className="week-bars">
              {r.bySection.map((s) => (
                <li key={s.section}>
                  <span className="week-name">{s.section}</span>
                  <span className="week-track">
                    <span
                      className="week-fill"
                      style={{ width: `${(s.n / r.bySection[0].n) * 100}%` }}
                      aria-hidden="true"
                    />
                  </span>
                  <b className="week-n">{s.n}</b>
                </li>
              ))}
            </ul>
          </>
        )}

        {r.deviations.length > 0 && (
          <>
            <h2>What was done differently</h2>
            <p className="small muted">
              Written at the bench, against the step it happened on. These are the lines a supervisor usually wants
              first, because they are where the method and the day parted company.
            </p>
            <ul className="list">
              {r.deviations.map((d, i) => (
                <li key={`${d.title}-${i}`}>
                  <strong>{d.title}</strong> <span className="small muted">&middot; {d.section}, step {d.step}</span>
                  <p className="small">{d.dev.text}</p>
                  {d.dev.why ? <p className="small muted">Why: {d.dev.why}</p> : null}
                </li>
              ))}
            </ul>
          </>
        )}

        <h2>Everything written this week</h2>
        {r.entries.length === 0 ? (
          <p className="muted">
            Nothing new went into the notebook this week. Weeks like this happen in every thesis, and the record says
            so rather than reaching backwards for something to show.
          </p>
        ) : (
          <ul className="list week-list">
            {r.entries.map((e) => (
              <li key={`${e.to}-${e.at}`}>
                <a href={e.to}>
                  <strong>{e.title}</strong>
                </a>
                <span className="small muted">
                  {' '}
                  &middot; {e.section} &middot; {clock(e.at)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {r.revisited > 0 && (
          <p className="small muted">
            {r.revisited} {r.revisited === 1 ? 'entry' : 'entries'} written earlier {r.revisited === 1 ? 'was' : 'were'}{' '}
            changed this week. Those are not listed above, which only holds work started this week.
          </p>
        )}

        <footer className="coa-foot small muted">
          <p>
            Counted from entries in this notebook, by the date each was written. Nothing here is an estimate, and no
            week is padded out with work from another one.
          </p>
        </footer>
      </div>
    </div>
  );
}
