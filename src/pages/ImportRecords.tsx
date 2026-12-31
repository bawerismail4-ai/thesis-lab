import { useState } from 'react';
import {
  RecordFileError,
  planRecordFile,
  planSummary,
  readRecordFile,
  type RecordPlan,
} from '../core/recordFile';
import type { Op } from '../core/vault';
import type { Rec } from '../core/types';
import { Empty } from '../ui/components';
import { pickFile } from '../ui/files';
import { toast, useVault } from '../ui/store';

// Reading a whole set of finished records in from one file.
//
// The spreadsheet importer next door takes one section at a time and asks
// you to say what each column means. This takes a file that already says
// which section everything belongs to - the shape the app's own open-data
// export writes - and so can carry a whole campaign across several sections
// at once, grids included.
//
// Nothing is written until the plan below has been shown and pressed.

export function ImportRecordsPage() {
  const vault = useVault();
  const [plan, setPlan] = useState<RecordPlan | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);

  async function choose() {
    setError('');
    setPlan(null);
    setDone(0);
    const files = await pickFile('.json,application/json');
    const f = files[0];
    if (!f) return;
    setFileName(f.name);
    try {
      const parsed = readRecordFile(await f.text());
      setPlan(planRecordFile(parsed, vault.schemas(), (id) => vault.list(id)));
    } catch (e) {
      setError(e instanceof RecordFileError ? e.message : 'That file could not be read.');
    }
  }

  async function apply() {
    if (!plan) return;
    setBusy(true);
    try {
      const now = Date.now();
      const ops: Op[] = [];
      for (const s of plan.sections) {
        if (!s.known) continue;
        for (const e of s.entries) {
          // The id comes from the plan, not from here: entries that point at
          // one another were resolved against these ids when the plan was made.
          const rec: Rec = { id: e.id, col: s.id, createdAt: now, updatedAt: now, data: e.data };
          ops.push({ put: rec });
        }
      }
      // One apply, so one press of Undo puts the whole file back. A
      // half-applied import is worse than none.
      await vault.apply(ops, `Imported ${ops.length} entries from a record file`);
      setDone(ops.length);
      setPlan(null);
      toast(`${ops.length} entries added. Undo puts them all back.`, { undo: true });
    } catch {
      setError('Those entries could not be written. Nothing was added.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <p className="lede">
        Work written up somewhere else &mdash; a stack of laboratory reports, or an export from
        another copy of this notebook &mdash; can come in as one file instead of being typed
        back in by hand. The file stays on this device; nothing is sent anywhere.
      </p>

      <button className="primary" onClick={choose} disabled={busy}>
        Choose a record file
      </button>

      {fileName && <p className="muted">Read from {fileName}</p>}

      {error && (
        <div className="card warn">
          <h3>That file was not used</h3>
          <p>{error}</p>
          <p className="muted">Nothing in your notebook has changed.</p>
        </div>
      )}

      {done > 0 && (
        <div className="card">
          <h3>Added</h3>
          <p>
            {done} {done === 1 ? 'entry is' : 'entries are'} now in your notebook. Open the
            sections to check them against your own record before you rely on them.
          </p>
        </div>
      )}

      {plan && (
        <>
          <div className="card">
            <h3>What this would do</h3>
            <p>{planSummary(plan)}</p>
            {plan.note && <p className="muted">The file says: {plan.note}</p>}
          </div>

          {plan.sections.map((s) => (
            <div className="card" key={s.id}>
              <h3>{s.name}</h3>
              {!s.known ? (
                <p className="muted">
                  This notebook has no section called &ldquo;{s.id}&rdquo;, so these entries have
                  nowhere to go and will be skipped. Add the section first if you want them.
                </p>
              ) : (
                <>
                  <p>
                    {s.entries.length} {s.entries.length === 1 ? 'entry' : 'entries'} to add.{' '}
                    {s.existing > 0
                      ? `This section already holds ${s.existing}; those are left exactly as they are.`
                      : 'This section is empty at the moment.'}
                  </p>
                  <ul className="plain">
                    {s.entries.map((e, i) => (
                      <li key={i}>
                        {e.title}
                        <span className="muted">
                          {' '}
                          &mdash; {Object.keys(e.data).length} fields
                          {e.unknownFields.length > 0
                            ? `, ${e.unknownFields.length} left out (${e.unknownFields.join(', ')})`
                            : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ))}

          {plan.unresolvedRefs.length > 0 && (
            <div className="card warn">
              <h3>Links that lead nowhere</h3>
              <p>
                The file points at {plan.unresolvedRefs.length === 1 ? 'an entry' : 'entries'} it
                does not itself contain, so {plan.unresolvedRefs.length === 1 ? 'that link' : 'those links'}{' '}
                will be left empty rather than filled in with a guess: {plan.unresolvedRefs.join(', ')}.
              </p>
            </div>
          )}

          {plan.droppedFields.length > 0 && (
            <div className="card warn">
              <h3>Left out</h3>
              <p>
                These are in the file but the sections have no field for them, so they will not
                be written. Nothing is invented to hold them.
              </p>
              <ul className="plain">
                {plan.droppedFields.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          )}

          <button className="primary" onClick={apply} disabled={busy || plan.adding === 0}>
            {busy ? 'Adding\u2026' : `Add ${plan.adding} ${plan.adding === 1 ? 'entry' : 'entries'}`}
          </button>
          <p className="muted">
            This only ever adds. It never changes or removes anything already in your notebook,
            and one press of Undo takes the whole file back out again.
          </p>
        </>
      )}

      {!plan && !error && done === 0 && (
        <Empty>
          Nothing chosen yet. A record file is a <code>.json</code> file that says which section
          each entry belongs to.
        </Empty>
      )}
    </div>
  );
}
