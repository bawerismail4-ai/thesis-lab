/**
 * The conditions on an f2, shown beside the f2.
 *
 * Not on another screen, not behind a disclosure, not in the help. An f2 is
 * copied out of the app and into a thesis in one movement, and anything that
 * is not next to the number at that moment does not exist.
 */

import { judgeF2, type Condition, type F2Input } from '../calc/f2Conditions';

const MARK: Record<Condition['state'], string> = {
  met: '\u2713',
  failed: '\u2715',
  caution: '!',
  unknown: '?',
};

const CHIP: Record<Condition['state'], string> = {
  met: 'ok',
  failed: 'warn',
  caution: 'warn',
  unknown: '',
};

export function F2Card({ input }: { input: F2Input }) {
  const v = judgeF2(input);

  return (
    <div className="card">
      <h3>Is this f2 allowed to mean what it looks like it means?</h3>
      <div className={v.usable ? 'banner info' : 'banner warn'} role="status">
        <div>
          <strong>{v.headline}</strong>
          {v.notAboutFormulations && (
            <p style={{ margin: '0.4rem 0 0' }}>{v.notAboutFormulations}</p>
          )}
        </div>
      </div>

      <ul className="list">
        {v.conditions.map((c) => (
          <li key={c.name}>
            <div className="spread">
              <span className="item-title">
                <span className={`f2-mark ${c.state}`} aria-hidden="true">
                  {MARK[c.state]}
                </span>{' '}
                {c.name}
              </span>
              <span className={`chip ${CHIP[c.state]}`}>
                {c.state === 'met'
                  ? 'Met'
                  : c.state === 'failed'
                    ? 'Not met'
                    : c.state === 'caution'
                      ? 'Say this'
                      : 'Cannot tell'}
              </span>
            </div>
            <div className="small">{c.detail}</div>
            {c.source && <div className="small muted">{c.source}</div>}
          </li>
        ))}
      </ul>

      {v.sentence && (
        <>
          <p className="small muted" style={{ marginTop: '0.75rem' }}>
            To put beside the f2 where you report it:
          </p>
          <p className="rule-box small">{v.sentence}</p>
        </>
      )}
    </div>
  );
}
