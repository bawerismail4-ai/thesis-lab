// What the app found when it looked itself over, on opening.
//
// Silence is the usual case and the right one: this only appears when a row
// would not decrypt, or an entry points at a photograph that is no longer on
// the device. It says what it found, what it means, and what to do \u2014 and it
// can be dismissed for the session once read.
import { useEffect, useState } from 'react';
import { selfCheck, type SelfCheck } from '../core/selfCheck';
import { useVault } from './store';

/** Run the check once per unlock and hand back the answer. */
export function useSelfCheck(): SelfCheck | null {
  const v = useVault();
  const [report, setReport] = useState<SelfCheck | null>(null);
  useEffect(() => {
    let live = true;
    void selfCheck(v).then((r) => {
      if (live) setReport(r);
    });
    return () => {
      live = false;
    };
  }, [v]);
  return report;
}

export function SelfCheckBar() {
  const report = useSelfCheck();
  const [hidden, setHidden] = useState(false);
  if (!report || report.level === 'ok' || hidden) return null;
  const tone = report.level === 'problem' ? 'danger' : 'warn';
  return (
    <div className={`banner page-bar ${tone}`} role="alert">
      <div>
        <strong>{report.level === 'problem' ? '🔴' : '🟠'} {report.headline}</strong>
        <div className="help">{report.advice}</div>
        {report.details.length > 0 && (
          <details>
            <summary>What exactly</summary>
            <ul className="small">
              {report.details.slice(0, 50).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
              {report.details.length > 50 && <li>…and {report.details.length - 50} more.</li>}
            </ul>
          </details>
        )}
      </div>
      <button className="small" onClick={() => setHidden(true)}>
        I have read this
      </button>
    </div>
  );
}
