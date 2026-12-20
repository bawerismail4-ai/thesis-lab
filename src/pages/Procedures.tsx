// Ready-made experimental procedures.
//
// Browse the written procedures, read one in full, and add the ones you want
// to your own Experimental steps section, where every word of them can be
// edited. Nothing is added until you press the button.

import { useMemo, useState } from 'react';
import type { Op } from '../core/vault';
import { PROCEDURE_SECTION } from '../templates/library';
import {
  STAGE_ORDER,
  allProcedures,
  procedureRecord,
  type ProcedureStage,
  type ProcedureTemplate,
} from '../templates/procedures';
import { explainError } from '../ui/components';
import { go, href } from '../ui/router';
import { toast, useVault } from '../ui/store';

const STAGE_ICON: Record<ProcedureStage, string> = {
  Preformulation: '🔬',
  Formulation: '🧴',
  Evaluation: '📐',
  Stability: '⏳',
  'Quality by Design': '🎯',
};

/** The first authors of the references a method is built on, for the browse list. */
function basedOnShort(basedOn: string): string {
  const lines = basedOn
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const names = lines.map((l) => {
    const cut = l.split(/,\s*(?:[A-Z]\.|et al\.)/)[0];
    const year = l.match(/\((\d{4}[a-z]?)\)/);
    return year ? `${cut} ${year[1]}` : cut;
  });
  const shown = names.slice(0, 3).join('; ');
  return names.length > 3 ? `${shown}; and ${names.length - 3} more` : shown;
}

function Block({ title, body }: { title: string; body: string }) {
  if (!body.trim()) return null;
  return (
    <div style={{ marginTop: '0.9rem' }}>
      <h4 style={{ margin: '0 0 0.2rem' }}>{title}</h4>
      {body.split('\n').map((line, i) =>
        line.trim() ? (
          <p key={i} className="small" style={{ margin: '0 0 0.3rem' }}>
            {line}
          </p>
        ) : (
          <div key={i} style={{ height: '0.4rem' }} />
        ),
      )}
    </div>
  );
}

function Full({ t }: { t: ProcedureTemplate }) {
  return (
    <div className="card" style={{ marginTop: '0.6rem' }}>
      <Block title="Based on these references" body={t.basedOn} />
      <Block title="Objective" body={t.objective} />
      <Block title="Scope" body={t.scope} />
      <Block title="Materials" body={t.materials} />
      <Block title="Equipment" body={t.equipment} />
      <Block title="What must be controlled" body={t.critical} />
      <h4 style={{ margin: '0.9rem 0 0.2rem' }}>Step by step</h4>
      <table className="data small">
        <thead>
          <tr>
            <th style={{ width: '2rem' }}>#</th>
            <th>What to do</th>
            <th>Detail</th>
            <th>Before going on</th>
          </tr>
        </thead>
        <tbody>
          {t.steps.map((st, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>
                {st.text}
                {st.critical && (
                  <>
                    {' '}
                    <span className="chip warn">critical</span>
                  </>
                )}
              </td>
              <td className="muted">{st.detail ?? ''}</td>
              <td className="muted">{st.gate ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Block title="What a good run looks like" body={t.acceptance} />
      <Block title="Calculations" body={t.calculations} />
      <Block title="Safety and waste" body={t.safety} />
      <Block title="When it goes wrong" body={t.troubleshooting} />
      <Block title="References this follows" body={t.otherRefs} />
      <Block title="Notes" body={t.notes} />
    </div>
  );
}

export function ProceduresPage() {
  const v = useVault();
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const all = useMemo(() => allProcedures(), []);
  const already = useMemo(() => {
    const names = new Set<string>();
    for (const rec of v.list(PROCEDURE_SECTION.id)) {
      const n = rec.data.name;
      if (typeof n === 'string') names.add(n.trim().toLowerCase());
    }
    return names;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, v.getVersion()]);

  const toggle = (id: string) => {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };

  const add = async (list: ProcedureTemplate[]) => {
    if (!list.length) {
      toast('Tick at least one procedure first.', { kind: 'error' });
      return;
    }
    setBusy(true);
    try {
      if (!v.schema(PROCEDURE_SECTION.id)) {
        await v.saveSchema(PROCEDURE_SECTION, 'Experimental steps section added');
      }
      const ops: Op[] = list.map((t) => ({ put: procedureRecord(t) }));
      await v.apply(ops, `Added ${list.length} ready-made procedure${list.length === 1 ? '' : 's'}`);
      toast(`${list.length} added as drafts. Read them through before you run them.`, { undo: true });
      setPicked(new Set());
      go(href('s', PROCEDURE_SECTION.id));
    } catch (e) {
      toast(explainError(e, 'add these procedures'), { kind: 'error' });
      setBusy(false);
    }
  };

  const chosen = all.filter((t) => picked.has(t.id));

  return (
    <div>
      <h1>Ready-made procedures</h1>
      <p className="muted">
        Full working drafts of the laboratory work for an intranasal in situ gel: what you need, what to do, what must
        be controlled, what a good result looks like, and what to do when it goes wrong. Add the ones you want to your
        Experimental steps section, where you can change every word.
      </p>

      <div className="banner warn">
        <div>
          <strong>Read this before you run anything.</strong>
          <p className="small" style={{ margin: '0.3rem 0 0' }}>
            These are written from the general method literature for nasal in situ gels, and each one names the papers
            it follows. They are not copied from a single paper and they are not validated for your drug, your polymer
            batch or your equipment. Every amount, time and temperature is a starting point. Open the references, check
            the numbers, change what your equipment requires, and have your supervisor read the procedure before the
            first run. Each one arrives marked <strong>Draft</strong> for that reason.
          </p>
        </div>
      </div>

      <div className="card">
        <p className="small muted" style={{ margin: 0 }}>
          {all.length} procedures · {picked.size} ticked
          <button className="ghost small" onClick={() => setPicked(new Set(all.map((t) => t.id)))}>
            Tick all
          </button>
          <button className="ghost small" onClick={() => setPicked(new Set())}>
            Untick all
          </button>
        </p>
        <button className="primary" disabled={busy || !picked.size} onClick={() => add(chosen)}>
          {busy ? 'Adding…' : `📋 Add ${picked.size || ''} to Experimental steps`}
        </button>
        <p className="small muted">
          They go in as one step, so a single undo takes them all back out. Adding a procedure you already have makes a
          second copy rather than replacing the first, so your edits are never lost.
        </p>
      </div>

      {STAGE_ORDER.map((stage) => {
        const list = all.filter((t) => t.stage === stage);
        if (!list.length) return null;
        return (
          <div key={stage} className="card">
            <h2>
              {STAGE_ICON[stage]} {stage}
            </h2>
            <ul className="list">
              {list.map((t) => (
                <li key={t.id}>
                  <div className="item row" style={{ alignItems: 'flex-start', gap: '0.6rem' }}>
                    <input
                      type="checkbox"
                      aria-label={`Choose ${t.name}`}
                      checked={picked.has(t.id)}
                      onChange={() => toggle(t.id)}
                    />
                    <span className="grow">
                      <strong>{t.name}</strong>
                      {already.has(t.name.trim().toLowerCase()) && (
                        <>
                          {' '}
                          <span className="chip ok">already added</span>
                        </>
                      )}
                      <div className="small muted">{t.summary}</div>
                      <div className="small">
                        <span className="muted">Based on: </span>
                        {basedOnShort(t.basedOn)}
                      </div>
                      <div className="small muted">
                        {t.steps.length} steps · {t.steps.filter((x) => x.critical).length} critical ·{' '}
                        {t.steps.filter((x) => (x.gate ?? '').trim()).length} decision points · {t.duration}
                      </div>
                    </span>
                    <button className="ghost small" onClick={() => setOpen(open === t.id ? null : t.id)}>
                      {open === t.id ? 'Hide' : 'Read it'}
                    </button>
                  </div>
                  {open === t.id && <Full t={t} />}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
