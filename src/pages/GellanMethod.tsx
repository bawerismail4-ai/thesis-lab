// The gellan ladder written out: why these rungs, how to make each one, and
// every test it has to pass, with the source beside each line.
//
// The student reads this with the bottle in their hand, so it is written as
// instructions rather than as a review, and the reasoning sits next to the
// instruction rather than in a paragraph above it.

import { useState } from 'react';
import { EVIDENCE_LABEL, EVIDENCE_NOTE, GELLAN_SOURCES, gellanSource } from '../templates/gellan-sources';
import { LADDER, OBSERVE, PREP, RUNGS, SNF_PROCEDURE, SPRAY, type TestSpec } from '../templates/gellan-testing';
import type { Evidence } from '../core/evidence';

function Grade({ kind }: { kind: Evidence }) {
  return (
    <span className={`grade grade-${kind}`} title={EVIDENCE_NOTE[kind]}>
      {EVIDENCE_LABEL[kind]}
    </span>
  );
}

function Sources({ ids, open }: { ids: string[]; open: boolean }) {
  const found = ids.map((id) => gellanSource(id)).filter((s) => !!s);
  if (!found.length) return null;
  return (
    <details className="src" key={`${ids.join('-')}-${open ? 'o' : 'c'}`} open={open}>
      <summary>
        {found.length === 1 ? found[0]!.short : `${found.length} sources`}
      </summary>
      <ul className="src-list">
        {found.map((s) => (
          <li key={s.id}>
            <Grade kind={s.kind} /> {s.full}
            {s.doi && (
              <>
                {' '}
                <span className="muted">doi:{s.doi}</span>
              </>
            )}
            {s.note && <div className="muted small">{s.note}</div>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Test({ t, open }: { t: TestSpec; open: boolean }) {
  return (
    <div className="card qbd-row">
      <div className="spread">
        <h3 style={{ margin: 0 }}>{t.name}</h3>
        <Grade kind={t.grade} />
      </div>
      <p className="qbd-target">{t.answers}</p>
      <p>
        <strong>How</strong> &mdash; {t.how}
      </p>
      <p>
        <strong>Record</strong> &mdash; {t.records}
      </p>
      <p>
        <strong>Pass</strong> &mdash; {t.criteria}
      </p>
      {t.caution && <p className="banner warn">{t.caution}</p>}
      <p className="small muted">
        Serves: {t.serves.join(', ')}
      </p>
      <Sources ids={t.sources} open={open} />
    </div>
  );
}

export function GellanMethod() {
  const [open, setOpen] = useState(false);
  const levels = RUNGS.length;

  return (
    <div>
      <div className="spread">
        <h2>The gellan ladder, {LADDER.from.toFixed(1)} to {LADDER.to.toFixed(1)} {LADDER.unit}</h2>
        <button className="btn ghost small" onClick={() => setOpen((o) => !o)}>
          {open ? 'Fold the sources away' : 'Show every source'}
        </button>
      </div>

      <p>
        The polymer on its own, in {levels} rungs, before a single design-of-experiments batch is made. No drug, no
        dodecyl maltoside, no mannitol &mdash; adding those is the next stage, not this one.
      </p>
      <p className="banner warn">
        <strong>Why alone, and why first.</strong> In the finished formulation everything moves at once, so a
        sprayability failure there cannot be pinned on any one component. This ladder answers a single question
        &mdash; what does gellan concentration alone do? &mdash; and every later result is read against it. It also
        fixes the range the design of experiments will explore, which is otherwise guessed.
      </p>

      <h3>Why these rungs</h3>
      <p className="muted">
        The published nasal work sits between about 0.2 and 0.5&nbsp;% w/v. Ten rungs of 0.1 bracket that window at
        both ends, and the ends are not padding: they are where the behaviour changes, and a ladder that covers only
        the window cannot show you the edges of it.
      </p>
      <table className="data">
        <thead>
          <tr>
            <th>Rung</th>
            <th>What to expect</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {RUNGS.map((r) => (
            <tr key={r.pc}>
              <td>
                <strong>{r.pc.toFixed(1)} %</strong>
              </td>
              <td>{r.expect}</td>
              <td>
                <Sources ids={r.sources} open={open} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Making each rung</h3>
      <p className="muted">
        Eight steps, the same for every rung. Three independent nasal in situ gel papers agree on the temperature;
        they do not agree on the time, so the endpoint is what to follow.
      </p>
      {PREP.map((s, i) => (
        <div className="card qbd-row" key={s.id}>
          <div className="spread">
            <h4 style={{ margin: 0 }}>
              {i + 1}. {s.title}
            </h4>
            <span>
              {s.minutes ? <span className="chip">{s.minutes} min</span> : null} <Grade kind={s.grade} />
            </span>
          </div>
          <p>{s.body}</p>
          <p className="muted">
            <strong>Why</strong> &mdash; {s.why}
          </p>
          {s.pitfall && <p className="banner warn">{s.pitfall}</p>}
          <Sources ids={s.sources} open={open} />
        </div>
      ))}

      <h3>The gelation test, step by step</h3>
      <p className="banner warn">
        <strong>One grid per batch, not thirty entries.</strong> Two things vary at once &mdash; how much nasal
        fluid the sol meets, and how long it has had &mdash; so the record is a single table for each gellan batch:
        a row for each fluid strength, a column for each time point. In the{' '}
        <em>Gelation in simulated nasal fluid</em> section, press{' '}
        <em>Gelation time course, one batch</em> and the whole grid is laid out for you. You type grades into it,
        and nothing is entered twice.
      </p>
      {SNF_PROCEDURE.map((s, i) => (
        <div className="card qbd-row" key={s.id}>
          <div className="spread">
            <h4 style={{ margin: 0 }}>
              {i + 1}. {s.title}
            </h4>
            <span>
              {s.minutes ? <span className="chip">{s.minutes} min</span> : null} <Grade kind={s.grade} />
            </span>
          </div>
          <p>{s.body}</p>
          <p className="muted">
            <strong>Why</strong> &mdash; {s.why}
          </p>
          {s.pitfall && <p className="banner warn">{s.pitfall}</p>}
          <Sources ids={s.sources} open={open} />
        </div>
      ))}

      <h3>Looking at it, and gelling it</h3>
      {OBSERVE.map((t) => (
        <Test key={t.id} t={t} open={open} />
      ))}

      <h3>Sprayability</h3>
      <p className="banner warn">
        This is where the ladder usually ends. Expect the upper rungs to fail here rather than anywhere else &mdash;
        and that failure is the result, because it defines the edges of the space the design of experiments may use.
        Every test below is taken from the FDA nasal spray guidance, read directly for this chapter.
      </p>
      {SPRAY.map((t) => (
        <Test key={t.id} t={t} open={open} />
      ))}

      <h3>Every source</h3>
      <ol className="src-list">
        {GELLAN_SOURCES.map((s) => (
          <li key={s.id}>
            <Grade kind={s.kind} /> <strong>{s.short}</strong> &mdash; {s.full}
            {s.doi && (
              <>
                {' '}
                <span className="muted">doi:{s.doi}</span>
              </>
            )}
            {s.url && (
              <>
                {' '}
                <span className="muted">{s.url}</span>
              </>
            )}
            {s.note && <div className="muted small">{s.note}</div>}
          </li>
        ))}
      </ol>
    </div>
  );
}
