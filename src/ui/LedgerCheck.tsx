// "Has anything been changed behind my back?" — the card that answers it.
//
// It walks the chain of changes from the very first one and reports the first
// link that does not hold. It cannot stop anyone with the passcode from
// altering the data; it makes the alteration show.

import { useEffect, useState } from 'react';
import { activity, problemText, type ChainResult } from '../core/ledger';
import { useVault, vault } from './store';
import { timeAgo } from './components';

const when = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function LedgerCheck({ compact = false }: { compact?: boolean }) {
  const v = useVault();
  const [result, setResult] = useState<ChainResult | null>(null);
  const [busy, setBusy] = useState(false);
  const entries = v.ledgerEntries();

  const run = async () => {
    setBusy(true);
    try {
      setResult(await vault.checkLedger());
    } finally {
      setBusy(false);
    }
  };

  // Check once when the card appears: it is fast, and a silent "all well" is
  // worth more than a button nobody presses.
  useEffect(() => {
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries.length]);

  const ok = result?.ok ?? true;
  const by = activity(entries).slice(0, 5);

  return (
    <section className="card">
      <div className="spread">
        <h2>{compact ? '🔗 Is the record whole?' : '🔗 Tamper-evident record of changes'}</h2>
        <button className="ghost small" onClick={run} disabled={busy}>
          {busy ? 'Checking…' : 'Check again'}
        </button>
      </div>

      {!compact && (
        <p className="small muted">
          Every change is written into a chain, each link holding the fingerprint of the one before it. Altering or
          removing any one of them breaks every link that follows, and the break can be found and named. This is not a
          regulated audit trail — it is being able to say, with evidence, that the notebook has not been quietly
          rewritten.
        </p>
      )}

      {result && (
        <div className={`banner ${ok ? 'info' : 'warn'}`} style={{ marginTop: '0.5rem' }}>
          <div>
            <strong>{ok ? '✓ The chain holds.' : '⚠ The chain is broken.'}</strong>
            <div className="small">{problemText(result.problem, when)}</div>
            {result.entries > 0 && (
              <div className="small muted">
                {result.entries} change{result.entries === 1 ? '' : 's'} recorded
                {result.from ? `, from ${when(result.from)}` : ''}
                {result.to ? ` to ${when(result.to)} (${timeAgo(result.to)})` : ''}.
              </div>
            )}
          </div>
        </div>
      )}

      {!ok && (
        <p className="small">
          What to do: compare this device with a backup you trust (<a href="#/backup">Backup</a> → <strong>Verify</strong>,
          then <strong>Add what is missing</strong>), and treat anything after the broken link as needing a second look.
          A broken chain does not always mean someone tampered: a browser that lost part of its storage can do it too.
        </p>
      )}

      {!compact && by.length > 0 && (
        <>
          <h3 className="small">Where the changes have been</h3>
          <ul className="list">
            {by.map((a) => (
              <li key={a.col}>
                <div className="spread">
                  <span>{v.schema(a.col)?.name ?? (a.col.startsWith('_') ? 'The app’s own settings' : a.col || '—')}</span>
                  <span className="small muted">
                    {a.changes} change{a.changes === 1 ? '' : 's'} · last {timeAgo(a.last)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** One line for a record's own page: does it still match what was last written? */
export function RecordIntegrity({ recordId }: { recordId: string }) {
  const v = useVault();
  const [state, setState] = useState<string | null>(null);

  useEffect(() => {
    let dead = false;
    void vault.ledgerCheckRecord(recordId).then((s) => {
      if (!dead) setState(s);
    });
    return () => {
      dead = true;
    };
  }, [recordId, v.getVersion()]);

  if (state === null || state === 'matches' || state === 'gone') return null;
  if (state === 'unlogged') {
    return (
      <p className="small muted">
        🔗 This entry is older than the change record, so there is nothing to compare it with.
      </p>
    );
  }
  return (
    <p className="small" style={{ color: 'var(--danger)' }}>
      ⚠ This entry is not what the change record last saw. It was altered without going through the app.
    </p>
  );
}
