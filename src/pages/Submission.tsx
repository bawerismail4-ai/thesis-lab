/**
 * The submissions desk.
 *
 * Reads the one record in Submission and format, and says what is left: the
 * preliminary pages not ticked, the format rules not written down, and how
 * the length budget compares with what is drafted.
 */

import { useMemo } from 'react';
import {
  BUDGET,
  FORMAT_RULES,
  PRELIM_PAGES,
  SUBMISSION_ID,
  WORDS_PER_PAGE,
  budgetStanding,
  formatStanding,
  prelimStanding,
  submissionRecord,
  submissionSummary,
  totalPages,
} from '../core/submission';
import { Empty } from '../ui/components';
import { href } from '../ui/router';
import { useRemembered } from '../core/remember';
import { useVault } from '../ui/store';

type Tab = 'pages' | 'format' | 'budget';

export function SubmissionPage() {
  const v = useVault();
  const version = v.getVersion();
  const [tab, setTab] = useRemembered<Tab>('submission.tab', 'pages', {
    valid: (t) => t === 'pages' || t === 'format' || t === 'budget',
  });

  const rec = useMemo(() => submissionRecord(v), [v, version]);
  const prelim = useMemo(() => prelimStanding(v), [v, version]);
  const format = useMemo(() => formatStanding(v), [v, version]);
  const pages = useMemo(() => totalPages(v), [v, version]);
  const budget = useMemo(() => budgetStanding(v, pages), [v, version, pages]);
  const line = useMemo(() => submissionSummary(v), [v, version]);

  if (!rec) {
    return (
      <div>
        <h1>Submissions desk</h1>
        <Empty>
          Nothing recorded yet. Open <a href={href('s', SUBMISSION_ID, 'new')}>Submission and format</a>{' '}
          and make one record — your deadline, your handbook, and your page limit.
          <p style={{ marginTop: 12 }}>
            There are {PRELIM_PAGES.length} preliminary pages and {FORMAT_RULES.length} format rules
            waiting in it. None of them is difficult. All of them are invisible until they are late.
          </p>
        </Empty>
      </div>
    );
  }

  const left = prelim.filter((p) => !p.done);
  const canDoNow = left.filter((p) => !p.page.last);
  const mustWait = left.filter((p) => p.page.last);

  return (
    <div>
      <h1>Submissions desk</h1>
      <p className="muted" style={{ marginTop: -6 }}>
        {line} · <a href={href('s', SUBMISSION_ID, rec.id)}>edit the record</a>
      </p>

      <div className="row tabs">
        <button className={tab === 'pages' ? 'primary' : ''} onClick={() => setTab('pages')}>
          Preliminary pages ({left.length} left)
        </button>
        <button className={tab === 'format' ? 'primary' : ''} onClick={() => setTab('format')}>
          Format rules
        </button>
        <button className={tab === 'budget' ? 'primary' : ''} onClick={() => setTab('budget')}>
          Page budget
        </button>
      </div>

      {tab === 'pages' && (
        <>
          {left.length === 0 ? (
            <Empty>Every preliminary page is done.</Empty>
          ) : (
            <>
              {canDoNow.length > 0 && (
                <div className="card">
                  <h2 style={{ marginTop: 0 }}>You could do these today</h2>
                  <p className="small muted">
                    None of them needs the results. Several need somebody else’s signature, which is
                    the reason to start now rather than in the last week.
                  </p>
                  {canDoNow.map((p) => (
                    <div key={p.page.id} style={{ marginBottom: 10 }}>
                      <strong>{p.page.name}</strong>
                      <div className="small">{p.page.about}</div>
                      <div className="small warn">{p.page.watch}</div>
                    </div>
                  ))}
                </div>
              )}
              {mustWait.length > 0 && (
                <div className="card">
                  <h2 style={{ marginTop: 0 }}>These can only be finished last</h2>
                  <p className="small muted">
                    They depend on the final page numbers or the final text, so leave them until the
                    chapters have stopped moving — then do them all in one sitting.
                  </p>
                  {mustWait.map((p) => (
                    <div key={p.page.id} style={{ marginBottom: 10 }}>
                      <strong>{p.page.name}</strong>
                      <div className="small">{p.page.about}</div>
                      <div className="small warn">{p.page.watch}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          <p className="small muted">
            Tick them off in <a href={href('s', SUBMISSION_ID, rec.id)}>the record</a>.
          </p>
        </>
      )}

      {tab === 'format' && (
        <>
          <p className="muted">
            What your own handbook says, written down once so a draft can be checked against it
            instead of remembered. The &ldquo;commonly&rdquo; column is only a hint — the app has not
            read your handbook and will not pretend to.
          </p>
          <table className="data">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Yours</th>
                <th>Commonly</th>
              </tr>
            </thead>
            <tbody>
              {format.map((f) => (
                <tr key={f.rule.id}>
                  <td>
                    {f.rule.name}
                    <div className="small muted">{f.rule.why}</div>
                  </td>
                  <td>{f.set ? <strong>{f.set}</strong> : <span className="warn">not written down</span>}</td>
                  <td className="small muted">{f.rule.common}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === 'budget' && (
        <>
          <p className="muted">
            {pages === null ? (
              <>
                No target length set. Put one in{' '}
                <a href={href('s', SUBMISSION_ID, rec.id)}>the record</a> and these become pages.
              </>
            ) : (
              <>A budget for {pages} pages, against what is drafted now.</>
            )}
          </p>
          <table className="data">
            <thead>
              <tr>
                <th>Chapter</th>
                <th>Share</th>
                {pages !== null && <th>Target</th>}
                <th>Drafted (est.)</th>
              </tr>
            </thead>
            <tbody>
              {budget.map((b) => {
                const over = b.target !== null && b.drafted !== null && b.drafted > b.target * 1.25;
                return (
                  <tr key={b.line.chapter}>
                    <td>
                      {b.line.chapter}. {b.line.title}
                      <div className="small muted">{b.line.why}</div>
                    </td>
                    <td>{Math.round(b.line.share * 100)}%</td>
                    {pages !== null && <td>{b.target}</td>}
                    <td className={over ? 'danger' : ''}>
                      {b.drafted === null ? <span className="muted">nothing yet</span> : `${b.drafted}`}
                      {over && <div className="small">well over budget</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="small muted">
            Drafted pages are estimated at {WORDS_PER_PAGE} words a page from the text in Thesis
            writing. It is an estimate and nothing more: the real count depends on your spacing, your
            font and how many figures sit in the chapter. Use it to see the shape, not the number.
          </p>
          <p className="small muted">
            The shares are the usual shape of a formulation thesis, not a rule:{' '}
            {BUDGET.map((b) => `${b.chapter} at ${Math.round(b.share * 100)}%`).join(', ')}.
          </p>
        </>
      )}
    </div>
  );
}
