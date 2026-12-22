import { useMemo, useState } from 'react';
import { blockedFrom, flowText, followBatches, isSourced, type StageState } from '../core/flow';
import { ruleText } from '../calc/qbd';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';

const WORD: Record<StageState, string> = {
  passed: 'passed',
  failed: 'FAILED',
  incomplete: 'part done',
  ready: 'ready',
  blocked: 'blocked',
  unjudged: 'not judged',
};

const MARK: Record<StageState, string> = {
  passed: '✓',
  failed: '✗',
  incomplete: '◐',
  ready: '→',
  blocked: '⛔',
  unjudged: '?',
};

export function FlowPage() {
  const v = useVault();
  const [open, setOpen] = useState<string | null>(null);
  const { stages, batches } = useMemo(() => followBatches(v), [v, v.getVersion()]);

  const unsourced = useMemo(
    () => stages.flatMap((s) => s.criteria.filter((c) => !isSourced(c)).map((c) => ({ stage: s, c }))),
    [stages],
  );

  if (!stages.length || !batches.length) {
    return (
      <div>
        <h1>Batch flow</h1>
        <div className="card">
          <h2>Nothing to follow yet</h2>
          <p>
            This screen follows each batch through your tests and stops it where it fails. For that it needs two
            things:
          </p>
          <ul>
            <li>
              <strong>Batches to follow</strong> — entries in a section that your test sections link to.
            </li>
            <li>
              <strong>Criteria with sources</strong> — set them in a <em>Criteria</em> field, saying for each one which
              section and field it judges, and where the limit comes from.
            </li>
          </ul>
          <p className="small muted">
            A criterion without a source will be shown but will never stop a batch. Blocking a formulation out of the
            rest of your thesis has to rest on something you can cite.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Batch flow</h1>
      <p className="muted">
        Where every batch has got to, worked out from your own entries. A batch that fails a test is stopped: it is not
        offered to the tests after it, and the reason travels with it to the write-up.
      </p>

      <div className="card">
        <div className="table-wrap">
          <table className="flow-table">
            <thead>
              <tr>
                <th>Batch</th>
                {stages.map((s) => (
                  <th key={s.id} title={s.name}>
                    {s.icon ?? ''} {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.batchId}>
                  <th scope="row">{b.label}</th>
                  {b.stages.map((r) => (
                    <td key={r.stage.id}>
                      <button
                        type="button"
                        className={`flow-cell flow-${r.state}`}
                        aria-label={`${b.label} at ${r.stage.name}: ${WORD[r.state]}`}
                        onClick={() => setOpen(open === `${b.batchId}|${r.stage.id}` ? null : `${b.batchId}|${r.stage.id}`)}
                      >
                        <span aria-hidden="true">{MARK[r.state]}</span> {WORD[r.state]}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {batches.map((b) => {
        const stopped = !!b.stoppedAt;
        return (
          <div className="card" key={b.batchId}>
            <h2>
              {stopped ? '✗ ' : ''}
              {b.label}
            </h2>
            <p className={stopped ? 'warn-text' : 'found-line'}>{flowText(b)}</p>
            {b.stages.map((r) => {
              const id = `${b.batchId}|${r.stage.id}`;
              const isOpen = open === id;
              return (
                <details key={r.stage.id} open={isOpen}>
                  <summary>
                    {MARK[r.state]} {r.stage.name} — {WORD[r.state]}
                  </summary>
                  {r.reasons.map((x) => (
                    <p className={r.state === 'failed' ? 'small warn-text' : 'small muted'} key={x}>
                      {x}
                    </p>
                  ))}
                  {r.results.length > 0 && (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Criterion</th>
                            <th>Must be</th>
                            <th>Found</th>
                            <th>Source</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {r.results.map((x) => (
                            <tr key={x.criterion.id}>
                              <td>{x.criterion.attribute}</td>
                              <td>{ruleText(x.criterion)}</td>
                              <td>{x.value}</td>
                              <td className="small">
                                {x.enforced ? (
                                  x.criterion.source
                                ) : (
                                  <span className="warn-text">no source — not enforced</span>
                                )}
                              </td>
                              <td className={x.verdict === 'fail' && x.enforced ? 'warn-text' : ''}>
                                {x.verdict === 'pass' ? '✓' : x.verdict === 'fail' ? (x.enforced ? '✗' : '(✗)') : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {r.state === 'ready' && (
                    <a className="btn" href={href('s', r.stage.id, 'new')}>
                      Start {b.label} in {r.stage.name}
                    </a>
                  )}
                  {r.state === 'blocked' && (
                    <p className="small warn-text">
                      Do not run this one. {b.label} was stopped at {b.stoppedAt?.name}. If you believe that was wrong,
                      the honest route is to repeat the test that failed and record the repeat, not to carry on past it.
                    </p>
                  )}
                  {r.recordId && (
                    <a className="btn" href={href('s', r.stage.id, 'r', r.recordId)}>
                      Open the entry
                    </a>
                  )}
                </details>
              );
            })}
          </div>
        );
      })}

      {stages.map((s) => {
        const barred = blockedFrom(batches, s.id);
        if (!barred.length) return null;
        return (
          <div className="card" key={`blocked-${s.id}`}>
            <h3>Not to be run in {s.name}</h3>
            {barred.map((x) => (
              <p className="small warn-text" key={x.flow.batchId}>
                {x.why}
              </p>
            ))}
          </div>
        );
      })}

      {unsourced.length > 0 && (
        <div className="card">
          <h3>Criteria that are not being enforced</h3>
          <p className="small">
            {unsourced.length} {unsourced.length === 1 ? 'criterion has' : 'criteria have'} no source, so{' '}
            {unsourced.length === 1 ? 'it is' : 'they are'} shown but {unsourced.length === 1 ? 'does' : 'do'} not stop
            any batch. Stopping a formulation has to rest on something citable — a pharmacopoeial limit, a guideline, a
            published value, or a decision you and your supervisor recorded with its reason. Add that and it takes
            effect immediately.
          </p>
          <ul>
            {unsourced.map(({ stage, c }) => (
              <li className="small" key={`${stage.id}-${c.id}`}>
                <strong>{c.attribute}</strong> in {stage.name}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  unsourced.map(({ stage, c }) => `${stage.name}: ${c.attribute} (${ruleText(c)}) — needs a source`).join('\n'),
                );
                toast('Copied, to go through with your supervisor.');
              } catch {
                toast('This browser would not let the app use the clipboard.', { kind: 'error' });
              }
            }}
          >
            Copy the list for your supervisor
          </button>
        </div>
      )}
    </div>
  );
}
