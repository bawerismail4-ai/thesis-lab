/**
 * Asking what the numbers are, before a p-value is believed.
 *
 * See calc/replication.ts for why this exists. In short: three samples from
 * one batch is not n = 3, every statistics package in the world will happily
 * say it is, and the result is a thesis claiming a reproducibility nobody
 * measured.
 *
 * It is asked ONCE per set of numbers and then shown quietly. A question the
 * student has to dismiss on every keystroke is a question they learn to stop
 * reading.
 */

import {
  REPLICATION_KINDS,
  type ReplicationKind,
  type StatQuestion,
  judgeReplication,
  listOf,
} from '../calc/replication';
import { compareManyUnits } from '../calc/unitCheck';

export function ReplicationCard({
  groups,
  question,
  onQuestion,
  onKind,
  oneAnswer,
}: {
  groups: { name: string; count: number; kind: ReplicationKind; unit?: string }[];
  question: StatQuestion;
  onQuestion: (q: StatQuestion) => void;
  onKind: (index: number, kind: ReplicationKind) => void;
  /**
   * For a bench with many groups: ask once rather than per group. Nobody
   * prepares one formulation in triplicate and samples the next one three
   * times, and five identical dropdowns is a question people stop reading.
   */
  oneAnswer?: string;
}) {
  const live = groups.filter((g) => g.count > 0);
  if (live.length === 0) return null;

  const verdict = judgeReplication(
    groups.map((g) => ({ name: g.name, count: g.count, kind: g.kind })),
    question,
  );
  const units = compareManyUnits(groups.filter((g) => g.count > 0).map((g) => ({ name: g.name, unit: g.unit })));

  const tone =
    verdict.state === 'collapse' ? 'banner warn' : verdict.state === 'ask' ? 'banner info' : 'banner ok';

  return (
    <div className="card">
      <h3>What these numbers are</h3>

      <label className="field">
        <span className="lbl">What is this test meant to answer?</span>
        <select
          aria-label="What is this test meant to answer"
          value={question}
          onChange={(e) => onQuestion(e.target.value as StatQuestion)}
        >
          <option value="betweenFormulations">
            Do these formulations or batches differ from each other?
          </option>
          <option value="withinOneBatch">
            Is one batch uniform, on target, or the method repeatable?
          </option>
        </select>
        <span className="help">
          This changes what counts as n. For a question about the formulation, only separate
          preparations are independent.
        </span>
      </label>

      {oneAnswer ? (
        <label className="field">
          <span className="lbl">{oneAnswer}</span>
          <select
            aria-label="What these numbers are"
            value={groups[0]?.kind ?? 'unstated'}
            onChange={(e) => onKind(0, e.target.value as ReplicationKind)}
          >
            {REPLICATION_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
          <span className="help">
            {REPLICATION_KINDS.find((k) => k.id === (groups[0]?.kind ?? 'unstated'))?.note}{' '}
            {live.length} {live.length === 1 ? 'group has' : 'groups have'} numbers in{' '}
            {live.length === 1 ? 'it' : 'them'}:{' '}
            {live.map((g) => `${g.name} (${g.count})`).join(', ')}.
          </span>
        </label>
      ) : (
      <div className="grid two">
        {groups.map((g, i) =>
          g.count > 0 ? (
            <label className="field" key={g.name}>
              <span className="lbl">
                {g.name} &mdash; {g.count} {g.count === 1 ? 'number' : 'numbers'}
              </span>
              <select
                aria-label={`What the numbers in ${g.name} are`}
                value={g.kind}
                onChange={(e) => onKind(i, e.target.value as ReplicationKind)}
              >
                {REPLICATION_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
              <span className="help">
                {REPLICATION_KINDS.find((k) => k.id === g.kind)?.note}
              </span>
            </label>
          ) : null,
        )}
      </div>
      )}

      <div className={tone} role="status">
        <div>
          <strong>
            {verdict.state === 'collapse'
              ? 'This is not the n you think it is'
              : verdict.state === 'ask'
                ? 'Say what these numbers are'
                : verdict.state === 'tooFew'
                  ? 'Not enough independent preparations'
                  : `n = ${listOf(verdict.reportedN.map(String))}`}
          </strong>
          <p style={{ margin: '0.3rem 0 0' }}>{verdict.message}</p>
        </div>
      </div>

      {units.verdict === 'mismatched' && (
        <div className="banner warn" role="status">
          <div>
            <strong>These are not in the same unit</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{units.message}</p>
          </div>
        </div>
      )}
      {units.verdict === 'convertible' && (
        <div className="banner info" role="status">
          <div>
            <strong>Different units, same kind of thing</strong>
            <p style={{ margin: '0.3rem 0 0' }}>
              {units.message} Put them in one unit before reading anything into the result.
            </p>
          </div>
        </div>
      )}

      {verdict.sentence && (
        <>
          <p className="small muted" style={{ marginTop: '0.75rem' }}>
            For your methods section, where this is nearly always left out:
          </p>
          <p className="rule-box small">{verdict.sentence}</p>
        </>
      )}
    </div>
  );
}
