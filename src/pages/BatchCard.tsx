// One batch, on one page, ready to print or hand over.

import { useMemo } from 'react';
import { batchCard, batchCards } from '../core/batchCard';
import { Empty } from '../ui/components';
import { useRoute } from '../ui/router';
import { useVault } from '../ui/store';

const MARK: Record<string, string> = { pass: '✓', fail: '✗', unknown: '—' };

function when(t?: number): string {
  if (!t) return '';
  return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export function BatchCardPage() {
  const v = useVault();
  const route = useRoute();
  const id = route.path[1] ?? '';
  const card = useMemo(() => (id ? batchCard(v, id) : null), [v, v.getVersion(), id]);
  const all = useMemo(() => (id ? [] : batchCards(v)), [v, v.getVersion(), id]);

  if (!id) {
    return (
      <div>
        <h1>Batch cards</h1>
        <p className="muted">
          One page per batch: what went into it, what came out, and what each result was judged against. Open one and
          print it, or save it as a PDF to send on.
        </p>
        {all.length === 0 ? (
          <Empty>
            <h2>No batches yet</h2>
            <p className="muted">
              A batch card is built from a batch you have written down and the tests you have run on it. Make a batch
              in the DoE chapter and its card appears here.
            </p>
          </Empty>
        ) : (
          <div className="card">
            <ul className="list">
              {all.map((b) => (
                <li key={b.batchId}>
                  <a href={`#/batch/${b.batchId}`}>
                    <strong>{b.label}</strong>
                    <span className={b.stopped ? 'small warn-text' : 'small muted'}> — {b.standing}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (!card) {
    return (
      <Empty>
        <h2>That batch is not in this notebook</h2>
        <p className="muted">
          It may have been deleted, or the link may be from another device. The list of batches is on the{' '}
          <a href="#/batch">Batch cards</a> screen.
        </p>
      </Empty>
    );
  }

  return (
    <div className="coa">
      <div className="card">
        <header className="coa-head">
          <div>
            <p className="small muted coa-kind">Batch record</p>
            <h1>{card.label}</h1>
            {card.madeIn && <p className="small muted">Written in {card.madeIn}</p>}
          </div>
          <span className={`chip ${card.stopped ? 'danger' : 'ok'}`}>{card.standing}</span>
        </header>

        <div className="coa-dates small muted">
          {card.made ? <span>Made {when(card.made)}</span> : null}
          {card.touched && card.touched !== card.made ? <span>Last changed {when(card.touched)}</span> : null}
        </div>

        <h2>What went into it</h2>
        {card.composition.length === 0 ? (
          <p className="muted small">Nothing has been filled in for this batch yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="coa-table">
              <tbody>
                {card.composition.map((l) => (
                  <tr key={l.label}>
                    <th scope="row">{l.label}</th>
                    <td className="data">
                      {l.value}
                      {l.unit ? <span className="muted small"> {l.unit}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h2>What came out</h2>
        {card.results.length === 0 ? (
          <p className="muted small">No test on this batch has a criterion to judge it by yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="coa-table">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Attribute</th>
                  <th>Must be</th>
                  <th>Found</th>
                  <th>Source</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {card.results.map((r, i) => (
                  <tr key={`${r.stage}-${r.attribute}-${i}`}>
                    <td>{r.stage}</td>
                    <td>{r.attribute}</td>
                    <td>{r.mustBe}</td>
                    <td className="data">{r.found}</td>
                    <td className={r.enforced ? 'small' : 'small warn-text'}>{r.source}</td>
                    <td className={r.verdict === 'fail' && r.enforced ? 'warn-text' : ''}>
                      {r.enforced ? MARK[r.verdict] : `(${MARK[r.verdict]})`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {card.unjudged.length > 0 && (
          <p className="small muted">
            Recorded but not judged, because no criterion with a source covers them: {card.unjudged.join(', ')}.
          </p>
        )}
        {card.notYet.length > 0 && (
          <p className="small muted">Not run yet: {card.notYet.join(', ')}.</p>
        )}

        <footer className="coa-foot small muted">
          <p>
            This is a student&rsquo;s own record of a batch, laid out the way a certificate of analysis is laid out
            because that order reads clearly. It is not a certificate of analysis: no laboratory has released this
            batch, and nothing here has been checked by anyone but you.
          </p>
          <p>
            Every value is one you entered, in this notebook, on this device. Nothing on this page was averaged in,
            estimated or filled in for you.
          </p>
        </footer>
      </div>

      <div className="row no-print">
        <button className="primary" onClick={() => print()}>
          Print or save as PDF
        </button>
        <a className="btn" href="#/batch">
          All batch cards
        </a>
        <a className="btn" href="#/flow">
          Batch flow
        </a>
      </div>
    </div>
  );
}
