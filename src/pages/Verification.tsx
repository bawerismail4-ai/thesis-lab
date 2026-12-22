// The checklist: what has been checked against its source, and what has not.

import { Progress } from '../ui/components';
import { href } from '../ui/router';
import { useVault } from '../ui/store';
import { STATUS_WORDS, standing, standingText, totals, verificationOf } from '../core/verify';
import { VerifyBadge } from '../ui/VerifyCard';
import { Icon } from '../ui/Icon';

const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function VerificationPage() {
  const v = useVault();
  const sections = standing(v);
  const t = totals(sections);

  return (
    <>
      <section className="card">
        <h2><Icon glyph={"\u2705"} label="Checked against the source" /> Checked against the source</h2>
        <p className="small muted">
          A reference typed from a reading list, or a method copied out of a review, is a <strong>draft</strong> until
          somebody has sat down with the paper itself. This page says which ones have been. Editing a verified entry
          puts it back, because what was checked is no longer what is there.
        </p>
        {t.total > 0 && (
          <>
            <Progress value={t.percent} />
            <p>
              <strong>{standingText(t)}</strong>
            </p>
          </>
        )}
        {t.total === 0 && <p className="muted">{standingText(t)}</p>}
      </section>

      {sections.map((s) => (
        <section className="card" key={s.schema.id}>
          <div className="spread">
            <h3>
              {s.schema.icon} {s.schema.name}
            </h3>
            <span className="small muted">
              {s.verified} of {s.total} checked
            </span>
          </div>

          {s.outstanding.length === 0 ? (
            <p className="small muted">
              {s.total === 0 ? 'Nothing here yet.' : 'Everything in this section has been checked against its source.'}
            </p>
          ) : (
            <>
              <p className="small">
                Still to check ({s.outstanding.length}) — {s.kind === 'reference' ? 'open the paper' : 'open the source'}{' '}
                and work through the questions on the entry.
              </p>
              <ul className="list">
                {s.outstanding.map((o) => (
                  <li key={o.rec.id}>
                    <a href={href('s', s.schema.id, 'r', o.rec.id)}>
                      <div className="spread">
                        <span className="item-title">{o.title}</span>
                        <VerifyBadge rec={o.rec} />
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {s.verified > 0 && (
            <details>
              <summary className="small muted">Show the {s.verified} already checked</summary>
              <ul className="list">
                {s.rows
                  .filter((r) => r.status === 'verified')
                  .map((r) => {
                    const mark = verificationOf(r.rec);
                    return (
                      <li key={r.rec.id}>
                        <a href={href('s', s.schema.id, 'r', r.rec.id)}>
                          <div className="spread">
                            <span className="item-title">{r.title}</span>
                            <span className="small muted">
                              {STATUS_WORDS.verified}
                              {mark.at ? ` · ${date(mark.at)}` : ''}
                            </span>
                          </div>
                          {mark.note && <div className="small muted">{mark.note}</div>}
                        </a>
                      </li>
                    );
                  })}
              </ul>
            </details>
          )}
        </section>
      ))}

      <section className="card">
        <h3>What this is for</h3>
        <p className="small muted">
          An examiner can ask of any number in a thesis: where did this come from, and who checked it? This page is the
          answer. It is also printed in the whole-thesis report, so the list of what is still unchecked is in front of
          you rather than in your head.
        </p>
      </section>
    </>
  );
}
