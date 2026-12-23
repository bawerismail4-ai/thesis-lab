/**
 * The conditions ICH Q1E puts on a shelf life, shown beside the shelf life.
 *
 * Not on another screen and not behind a disclosure: a shelf life is copied
 * out the moment it appears, and anything not next to it at that moment does
 * not exist.
 */

import { judgeStability, type StabilityCondition, type StabilityInput } from '../calc/stabilityConditions';

const MARK: Record<StabilityCondition['state'], string> = {
  met: '\u2713',
  failed: '\u2715',
  caution: '!',
  unknown: '?',
};
const CHIP: Record<StabilityCondition['state'], string> = {
  met: 'ok',
  failed: 'warn',
  caution: 'warn',
  unknown: '',
};
const WORD: Record<StabilityCondition['state'], string> = {
  met: 'Met',
  failed: 'Not met',
  caution: 'Say this',
  unknown: 'Cannot tell',
};

export function StabilityCard({ input }: { input: StabilityInput }) {
  const v = judgeStability(input);
  return (
    <div className="card">
      <h3>Is this shelf life allowed to mean what it looks like it means?</h3>
      <div className={`banner ${v.usable ? 'ok' : 'warn'}`}>
        <strong>{v.headline}</strong>
        {v.sentence && <p>{v.sentence}</p>}
      </div>
      <ul className="list">
        {v.conditions.map((c) => (
          <li key={c.name} className="item">
            <div className="spread">
              <div className="item-title">
                <span className={`f2-mark ${c.state}`} aria-hidden="true">
                  {MARK[c.state]}
                </span>{' '}
                {c.name}
              </div>
              <span className={`chip ${CHIP[c.state]}`}>{WORD[c.state]}</span>
            </div>
            <p className="small">{c.detail}</p>
            {c.source && <p className="small muted">{c.source}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
