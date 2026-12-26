/**
 * The gaps wall.
 *
 * Every gap you have identified, the studies behind it, and the objective
 * that closes it — read in both directions, so that a hole in the argument
 * shows up as a hole rather than as nothing at all.
 */

import { useMemo } from 'react';
import {
  GAPS_ID,
  OBJECTIVES_ID,
  PRIOR_ID,
  gapLabel,
  gapRows,
  objectiveLabel,
  objectiveRows,
  questions,
  summary,
} from '../core/gaps';
import { Empty } from '../ui/components';
import { Icon } from '../ui/Icon';
import { href } from '../ui/router';
import { useRemembered } from '../core/remember';
import { useVault } from '../ui/store';

type Tab = 'wall' | 'questions' | 'objectives';

export function GapsPage() {
  const v = useVault();
  const version = v.getVersion();
  const [tab, setTab] = useRemembered<Tab>('gaps.tab', 'wall', {
    valid: (t) => t === 'wall' || t === 'questions' || t === 'objectives',
  });

  const gaps = useMemo(() => gapRows(v), [v, version]);
  const objectives = useMemo(() => objectiveRows(v), [v, version]);
  const asks = useMemo(() => questions(v), [v, version]);
  const line = useMemo(() => summary(v), [v, version]);

  if (!gaps.length && !objectives.length) {
    return (
      <div>
        <h1>The gaps wall</h1>
        <Empty>
          Nothing here yet. The wall joins three things: the studies you have read, the gaps they
          leave, and the objectives that close them.
          <p style={{ marginTop: 12 }}>
            Start with <a href={href('s', PRIOR_ID)}>Prior art</a> — one record per paper, with what
            it did <em>not</em> settle. Those sentences become your gaps.
          </p>
        </Empty>
      </div>
    );
  }

  return (
    <div>
      <h1>The gaps wall</h1>
      <p className="muted" style={{ marginTop: -6 }}>{line}</p>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'wall'} className={tab === 'wall' ? 'on' : ''} onClick={() => setTab('wall')}>
          The wall
        </button>
        <button role="tab" aria-selected={tab === 'objectives'} className={tab === 'objectives' ? 'on' : ''} onClick={() => setTab('objectives')}>
          Objectives ({objectives.length})
        </button>
        <button role="tab" aria-selected={tab === 'questions'} className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}>
          Questions ({asks.length})
        </button>
      </div>

      {tab === 'wall' && (
        <>
          <p className="muted">
            Each gap with the studies that show it and the objective that closes it. A gap in red is
            one you named and then walked past.
          </p>
          {gaps.length === 0 ? (
            <Empty>
              No gaps recorded. Open <a href={href('s', GAPS_ID)}>Gaps in the literature</a> and write
              the first one as a single sentence in the negative.
            </Empty>
          ) : (
            <div className="list">
              {gaps.map((g) => (
                <section key={g.rec.id} className="card" style={{ marginBottom: 10 }}>
                  <h3 style={{ marginBottom: 4 }}>
                    <a href={href('s', GAPS_ID, g.rec.id)}>{gapLabel(g)}</a>
                  </h3>
                  {g.statement && <p style={{ marginTop: 0 }}>{g.statement}</p>}
                  <dl className="kv">
                    <dt>Shown by</dt>
                    <dd>
                      {g.studies.length === 0 ? (
                        <span className="warn">no study points at it</span>
                      ) : (
                        g.studies.map((s, i) => (
                          <span key={s.id}>
                            {i > 0 && ', '}
                            <a href={href('s', PRIOR_ID, s.id)}>{String(s.data.study ?? 'study')}</a>
                          </span>
                        ))
                      )}
                    </dd>
                    <dt>Answered by</dt>
                    <dd>
                      {g.objectives.length === 0 ? (
                        <strong className="danger">NOT ANSWERED</strong>
                      ) : (
                        g.objectives.map((o, i) => (
                          <span key={o.id}>
                            {i > 0 && ', '}
                            <a href={href('s', OBJECTIVES_ID, o.id)}>
                              {typeof o.data.number === 'number'
                                ? `Objective ${o.data.number}`
                                : String(o.data.objective ?? 'objective')}
                            </a>
                          </span>
                        ))
                      )}
                    </dd>
                    {g.kind && (
                      <>
                        <dt>Kind</dt>
                        <dd>{g.kind}</dd>
                      </>
                    )}
                    {g.confidence && (
                      <>
                        <dt>Confidence</dt>
                        <dd>
                          {g.confidence}
                          {g.checked ? ' · checked with the supervisor' : ''}
                        </dd>
                      </>
                    )}
                  </dl>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'objectives' && (
        <>
          <p className="muted">
            Each objective, the gap behind it, and whether the sections that are meant to answer it
            hold anything yet.
          </p>
          {objectives.length === 0 ? (
            <Empty>
              No objectives yet. Open <a href={href('s', OBJECTIVES_ID)}>Objectives</a>.
            </Empty>
          ) : (
            <div className="list">
              {objectives.map((o) => (
                <section key={o.rec.id} className="card" style={{ marginBottom: 10 }}>
                  <h3 style={{ marginBottom: 4 }}>
                    <a href={href('s', OBJECTIVES_ID, o.rec.id)}>{objectiveLabel(o)}</a>
                  </h3>
                  <dl className="kv">
                    <dt>Closes</dt>
                    <dd>
                      {o.gap ? (
                        <a href={href('s', GAPS_ID, o.gap.id)}>
                          {typeof o.gap.data.number === 'number'
                            ? `Gap ${o.gap.data.number} — ${String(o.gap.data.gap ?? '')}`
                            : String(o.gap.data.gap ?? 'a gap')}
                        </a>
                      ) : (
                        <strong className="danger">no gap named</strong>
                      )}
                    </dd>
                    <dt>Evidence</dt>
                    <dd>
                      {o.evidence.length === 0 ? (
                        <span className="warn">no section named</span>
                      ) : (
                        o.evidence.map((e, i) => (
                          <span key={e.typed}>
                            {i > 0 && ', '}
                            {e.section ? (
                              <>
                                <a href={href('s', e.section.id)}>{e.section.name}</a>{' '}
                                <span className={e.entries ? 'ok' : 'warn'}>
                                  ({e.entries === 0 ? 'empty' : `${e.entries} entries`})
                                </span>
                              </>
                            ) : (
                              <span className="danger">“{e.typed}” — no such section</span>
                            )}
                          </span>
                        ))
                      )}
                    </dd>
                    {o.measure && (
                      <>
                        <dt>Satisfied by</dt>
                        <dd>{o.measure}</dd>
                      </>
                    )}
                    {o.chapter && (
                      <>
                        <dt>Reported in</dt>
                        <dd>{o.chapter}</dd>
                      </>
                    )}
                    {o.status && (
                      <>
                        <dt>Status</dt>
                        <dd>{o.status}</dd>
                      </>
                    )}
                  </dl>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'questions' && (
        <>
          <p className="muted">
            Not errors. Each of these has a perfectly good answer — the point is that it is better to
            give it now than in a viva.
          </p>
          {asks.length === 0 ? (
            <Empty>
              <Icon glyph="&#10003;" label="all joined up" /> Every gap has an objective, every objective has a gap, and every
              objective names sections that exist. That is the whole of Chapter One's argument,
              joined up.
            </Empty>
          ) : (
            <ul className="list">
              {asks.map((q, i) => (
                <li key={i} className="card" style={{ marginBottom: 10 }}>
                  <strong>{q.what}</strong>
                  <p className="muted" style={{ margin: '6px 0 8px' }}>{q.why}</p>
                  <a className="btn" href={href(...q.goTo)}>{q.goLabel}</a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
