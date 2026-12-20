import { useState } from 'react';
import { live } from '../net/live';
import { BackupError } from '../core/backup';
import {
  applyMerge,
  choose,
  chooseAllConflicts,
  mergeSummary,
  planMergeFromFile,
  type MergeItem,
  type MergePlan,
} from '../core/merge';
import type { Snapshot } from '../core/vault';
import { dropAllDrafts } from './drafts';
import { go } from './router';
import { toast, vault } from './store';

/** Both versions of one field, side by side. */
function Changes({ item }: { item: MergeItem }) {
  if (!item.changes.length) return null;
  return (
    <table className="merge-diff">
      <thead>
        <tr>
          <th>What</th>
          <th>On this device</th>
          <th>In the backup</th>
        </tr>
      </thead>
      <tbody>
        {item.changes.map((c) => (
          <tr key={c.field}>
            <td>{c.label}</td>
            <td>{c.device}</td>
            <td>{c.backup}</td>
          </tr>
        ))}
      </tbody>
      {item.changedFields > item.changes.length && (
        <tfoot>
          <tr>
            <td colSpan={3} className="small muted">
              … and {item.changedFields - item.changes.length} more fields differ.
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}

function when(t?: number) {
  return t ? new Date(t).toLocaleString() : 'unknown';
}

function Conflict({ item, onChoose }: { item: MergeItem; onChoose: (side: 'device' | 'backup') => void }) {
  return (
    <div className={`merge-item ${item.choice === 'backup' ? 'takes-backup' : 'keeps-device'}`}>
      <div className="merge-head">
        <strong>{item.title}</strong> <span className="small muted">· {item.section}</span>
      </div>
      <p className="small muted">
        Saved here {when(item.deviceAt)}, saved in the backup {when(item.backupAt)}
        {item.newer === 'backup' && ' — the backup is the newer one'}
        {item.newer === 'device' && ' — this device is the newer one'}
        {item.newer === 'tie' && ' — both at the same moment'}
      </p>
      <Changes item={item} />
      <div className="row merge-choice">
        <button
          type="button"
          className={item.choice === 'device' ? 'primary' : ''}
          onClick={() => onChoose('device')}
        >
          Keep mine
        </button>
        <button
          type="button"
          className={item.choice === 'backup' ? 'primary' : ''}
          onClick={() => onChoose('backup')}
        >
          Take the backup’s
        </button>
      </div>
    </div>
  );
}

function List({ title, items, note }: { title: string; items: MergeItem[]; note: string }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <div className="merge-list">
      <button type="button" className="ghost small" onClick={() => setOpen((o) => !o)}>
        {open ? '▾' : '▸'} {title} ({items.length})
      </button>
      {open && (
        <>
          <p className="small muted">{note}</p>
          <ul className="small">
            {items.slice(0, 200).map((i) => (
              <li key={i.id}>
                {i.title} <span className="muted">· {i.section}</span>
              </li>
            ))}
            {items.length > 200 && <li className="muted">… and {items.length - 200} more.</li>}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * The merge restore: compare a backup with what is here, show the difference
 * in plain words, and only write what was asked for. Nothing on this device is
 * deleted, and the passcode here does not change.
 */
export function MergeReview({ bytes, onCancel }: { bytes: Uint8Array; onCancel: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [state, setState] = useState<{ snapshot: Snapshot; plan: MergePlan } | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const compare = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      setState(await planMergeFromFile(vault, bytes, pass));
    } catch (x) {
      setErr(x instanceof BackupError ? x.message : `Could not read the backup: ${(x as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!state) return;
    setBusy(true);
    setErr('');
    try {
      const r = await applyMerge(vault, state.snapshot, state.plan);
      dropAllDrafts();
      await live.restart(vault);
      setDone(
        `Added ${r.added} ${r.added === 1 ? 'entry' : 'entries'}, updated ${r.replaced}, ` +
          `kept ${r.keptAsIs} that only exist here` +
          (r.files ? `, and brought ${r.files} ${r.files === 1 ? 'file' : 'files'}` : '') +
          '.',
      );
      toast('Merge finished. Nothing was deleted.');
    } catch (x) {
      setErr(`Merge failed: ${(x as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="banner info">
        <div>{done}</div>
        <p className="small muted">
          Every change can be undone from Version history, one step at a time.
        </p>
        <div className="row">
          <button className="primary" onClick={() => go('#/')}>
            Go to the dashboard
          </button>
          <button onClick={onCancel}>Close</button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <form onSubmit={compare}>
        <p className="small muted">
          The backup is opened only to be read. Nothing on this device is changed until you have seen the list and
          pressed the last button.
        </p>
        <label className="field">
          <span className="lbl">Passcode used for this backup</span>
          <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
        </label>
        <div className="row">
          <button className="primary" type="submit" disabled={busy || !pass}>
            {busy ? 'Comparing…' : 'Compare with this device'}
          </button>
          <button type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        </div>
        {err && <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{err}</p>}
      </form>
    );
  }

  const { plan } = state;
  const conflicts = plan.items.filter((i) => i.kind === 'conflict');
  const added = plan.items.filter((i) => i.kind === 'added');
  const kept = plan.items.filter((i) => i.kind === 'kept');
  const setPlan = (p: MergePlan) => setState({ ...state, plan: p });

  return (
    <div>
      <div className="merge-counts">
        <span className="chip">➕ New in the backup: {plan.counts.added}</span>
        <span className="chip">🖥️ Only on this device: {plan.counts.kept}</span>
        <span className="chip">⚖️ Different on both: {plan.counts.conflict}</span>
        <span className="chip">= Identical: {plan.counts.same}</span>
      </div>
      <p className="small">{mergeSummary(plan)}</p>

      {conflicts.length > 0 && (
        <>
          <h3>Differences to decide</h3>
          <p className="small muted">
            These exist on both sides but do not match. The newer one is chosen for you; change any of them.
          </p>
          <div className="row">
            <button type="button" onClick={() => setPlan(chooseAllConflicts(plan, 'device'))}>
              Keep all of mine
            </button>
            <button type="button" onClick={() => setPlan(chooseAllConflicts(plan, 'backup'))}>
              Take all from the backup
            </button>
          </div>
          {conflicts.map((i) => (
            <Conflict key={i.id} item={i} onChoose={(side) => setPlan(choose(plan, i.id, side))} />
          ))}
        </>
      )}

      <List
        title="➕ Will be added from the backup"
        items={added}
        note="These are not on this device at all, so they are simply added."
      />
      <List
        title="🖥️ Only on this device"
        items={kept}
        note="The backup does not have these. They stay exactly as they are — a merge never deletes anything."
      />

      <div className="row" style={{ marginTop: '1rem' }}>
        <button className="primary" onClick={apply} disabled={busy}>
          {busy ? 'Merging…' : 'Merge into this device'}
        </button>
        <button onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
      {err && <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{err}</p>}
    </div>
  );
}
