// "How safe is my data?" — shown on the dashboard as one line, and on the
// Backup page in full. The judgement itself lives in core/storage.ts.

import { spaceLine, type ProtectionLevel } from '../core/storage';
import { useProtection } from './protection';

const CHIP: Record<ProtectionLevel, string> = {
  protected: 'ok',
  watch: 'blue',
  'at-risk': 'danger',
  empty: '',
};

const ICON: Record<ProtectionLevel, string> = {
  protected: '\u2713',
  watch: '\u26a0',
  'at-risk': '⚠',
  empty: '\u2022',
};

/** One line with a coloured word: for the dashboard. */
export function ProtectionBadge() {
  const { verdict } = useProtection();
  if (!verdict) return null;
  return (
    <p className="small" style={{ margin: '0 0 0.4rem' }}>
      <span className={`chip ${CHIP[verdict.level]}`}>
        {ICON[verdict.level]} {verdict.badge}
      </span>
    </p>
  );
}

/** The full explanation: for the Backup page. */
export function ProtectionCard() {
  const { facts, verdict, refresh } = useProtection();
  if (!verdict) return null;
  const space = facts ? spaceLine(facts) : null;
  return (
    <div className="card">
      <h2>
        {ICON[verdict.level]} How safe your data is{' '}
        <span className={`chip ${CHIP[verdict.level]}`} style={{ fontWeight: 400, verticalAlign: 'middle' }}>
          {verdict.badge}
        </span>
      </h2>
      <p style={{ marginBottom: '0.35rem' }}>{verdict.headline}</p>
      <p className="small muted">{verdict.advice}</p>
      <p className="small muted">
        {facts?.persistence === 'persisted'
          ? 'Storage pinned: the browser has agreed not to clear this app’s data to free up space.'
          : facts?.persistence === 'not-persisted'
            ? 'Storage not pinned: the browser may clear this app’s data if the device runs very low on space, or if the app is unused for a long time. Adding the app to your Home Screen usually fixes this.'
            : 'This browser does not let an app ask for its storage to be pinned.'}
        {space ? ` ${space}` : ''}
      </p>
      <button onClick={refresh}>Check again</button>
    </div>
  );
}
