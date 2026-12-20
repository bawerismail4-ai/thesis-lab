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
  basedOnShort,
  procedureRecord,
  type ProcedureStage,
  type ProcedureTemplate,
} from '../templates/procedures';
import { isSteps } from '../calc/steps';
import { fillCaptures } from '../core/capture';
import type { Rec } from '../core/types';
import { explainError } from '../ui/components';
import { StepsDisplay } from '../ui/StepsField';
import { go, href } from '../ui/router';
import { toast, useVault } from '../ui/store';

const STAGE_ICON: Record<ProcedureStage, string> = {
  Preformulation: '🔬',
  Formulation: '🧴',
  Evaluation: '📐',
  Stability: '⏳',
  'Quality by Design': '🎯',
};

function Block({ title, body }: { title: string; body: string }) {
  if (!body.trim()) return null;
  return (
    <div style={{ marginTop: '0.9rem' }}>
      {title && <h4 style={{ margin: '0 0 0.2rem' }}>{title}</h4>}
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

/** A group of background sections, folded away so the steps stay in view. */
function Folded({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="fold" open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

function Full({ t }: { t: ProcedureTemplate }) {
  const results = t.steps.filter((s) => s.capture);
  return (
    <div className="card" style={{ marginTop: '0.6rem' }}>
      <Folded title="📋 Before you start — what it is for and what you need">
        <Block title="Objective" body={t.objective} />
        <Block title="Scope" body={t.scope} />
        <Block title="Materials" body={t.materials} />
        <Block title="Equipment" body={t.equipment} />
        <Block title="What must be controlled" body={t.critical} />
        <Block title="Safety and waste" body={t.safety} />
      </Folded>

      <h4 style={{ margin: '0.9rem 0 0.2rem' }}>Step by step</h4>
      <p className="small muted" style={{ margin: 0 }}>
        {t.steps.length} steps · {t.steps.filter((s) => s.critical).length} critical ·{' '}
        {t.steps.filter((s) => (s.gate ?? '').trim()).length} decision points
        {results.length ? ` · ${results.length} place${results.length === 1 ? '' : 's'} to write a result` : ''}
      </p>
      <StepsDisplay value={{ type: 'steps', rows: t.steps }} showProgress={false} />

      <Folded title="✔ What a good run looks like, and the sums">
        <Block title="What a good run looks like" body={t.acceptance} />
        <Block title="Calculations" body={t.calculations} />
      </Folded>
      <Folded title="🛠 When it goes wrong">
        <Block title="" body={t.troubleshooting} />
      </Folded>
      <Folded title="📚 References">
        <Block title="Based on these references" body={t.basedOn} />
        <Block title="References this follows" body={t.otherRefs} />
      </Folded>
      <Folded title="📝 Notes">
        <Block title="" body={t.notes} />
      </Folded>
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

  /**
   * Procedures added before the result boxes existed do not have them. This
   * puts them on the steps that still read the same, and leaves every word you
   * have changed alone.
   */
  const withBoxes = (rec: Rec, t: ProcedureTemplate): { rec: Rec; added: number } | null => {
    if (!isSteps(rec.data.steps)) return null;
    const { steps, added } = fillCaptures(rec.data.steps, t.steps);
    if (!added) return null;
    return { rec: { ...rec, data: { ...rec.data, steps }, updatedAt: Date.now() }, added };
  };

  const toBring = useMemo(() => {
    const out: { rec: Rec; added: number }[] = [];
    for (const rec of v.list(PROCEDURE_SECTION.id)) {
      const name = String(rec.data.name ?? '').trim().toLowerCase();
      const t = all.find((x) => x.name.trim().toLowerCase() === name);
      const next = t ? withBoxes(rec, t) : null;
      if (next) out.push(next);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, v.getVersion(), all]);

  const bringBoxes = async () => {
    const total = toBring.reduce((n, x) => n + x.added, 0);
    await v.apply(
      toBring.map((x) => ({ put: x.rec })),
      `Result boxes added to ${toBring.length} procedure${toBring.length === 1 ? '' : 's'}`,
    );
    toast(`${total} place${total === 1 ? '' : 's'} to write a result added to the procedures you already have`, {
      undo: true,
    });
  };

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

      {toBring.length > 0 && (
        <div className="banner info">
          <div>
            <strong>Write results under the steps of the procedures you already have.</strong>
            <p className="small" style={{ margin: '0.3rem 0 0.5rem' }}>
              {toBring.reduce((n, x) => n + x.added, 0)} steps in {toBring.length} procedure
              {toBring.length === 1 ? '' : 's'} you added earlier can take result boxes: you write the reading under the
              step that produced it, and it is copied into the section it belongs to. Nothing you have written is
              changed, and a step you have reworded is left alone.
            </p>
            <button className="primary" onClick={() => void bringBoxes()}>
              📝 Add the result boxes
            </button>
          </div>
        </div>
      )}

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
