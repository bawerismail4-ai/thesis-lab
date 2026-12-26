// The design of experiments chapter, in the three parts the thesis keeps
// separate: the batches that were made, the measurements made on them, and
// what those measurements mean.
//
// Each part is a plain menu heading, so a section moves between them by
// typing one of the three names in Add / edit sections. This page only ever
// shows what the headings say; it decides nothing about where a section
// lives.

import { useMemo, useState } from 'react';
import { NotebookUpdates } from '../ui/NotebookUpdates';
import {
  DOE_GROUPS,
  STAGE_ABOUT,
  STAGE_ICON,
  stageSections,
  type DoeStage,
} from '../core/doe-hub';
import { DECISION_LABEL, type Decision } from '../calc/gate';
import { candidates, carriesForward, carry, type Candidate } from '../core/carry';
import { EVAL_SOURCES } from '../templates/eval-sources';
import { EVIDENCE_LABEL } from '../core/evidence';
import { Empty } from '../ui/components';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { useDoeStage } from './DoeTabs';

export function DoePage() {
  const stage = useDoeStage();
  const v = useVault();
  return (
    <div className="page">
      <h2>
        {STAGE_ICON[stage]} {DOE_GROUPS[stage]}
      </h2>
      <p className="muted">{STAGE_ABOUT[stage]}</p>
      {/* Sections written into a notebook before a rewrite keep the old
          names and fields. This is where a person looking at them stands. */}
      <NotebookUpdates v={v} title="Some of your sections are older than the app" />
      {stage === 'batches' ? <Batches /> : stage === 'evaluation' ? <Evaluation /> : <Analysis />}
    </div>
  );
}

/** The sections of one part, with how much is in each. */
function SectionCards({ stage }: { stage: DoeStage }) {
  const v = useVault();
  const list = useMemo(() => stageSections(v, stage), [v, v.getVersion(), stage]);
  if (!list.length) {
    return (
      <Empty>
        Nothing is filed under &ldquo;{DOE_GROUPS[stage]}&rdquo; yet. Give a section that menu
        heading in Add / edit sections and it appears here.
      </Empty>
    );
  }
  return (
    <div className="grid two">
      {list.map((s) => {
        const n = v.list(s.id).length;
        // A section can be named after the part it sits in - "Formulation
        // batches" is both - and showing the name twice, once as the tab and
        // again as the card under it, reads as a duplicate. Where they match,
        // the card says what it opens instead of repeating the heading.
        const sameName = s.name.trim() === DOE_GROUPS[stage];
        return (
          <a key={s.id} className="card doe-card" href={href('s', s.id)}>
            <div className="item-title">
              {s.icon || '📁'}{' '}
              {sameName
                ? n === 0
                  ? 'Write down your first batch'
                  : `Open the ${n} record${n === 1 ? '' : 's'}`
                : s.name}
            </div>
            <p className="small muted">{s.description}</p>
            {!sameName && (
              <p className="small">
                {n === 0 ? 'Nothing recorded yet' : `${n} record${n === 1 ? '' : 's'}`}
              </p>
            )}
          </a>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------- the batches */

const DECISION_ORDER: Decision[] = ['carry', 'conditional', 'undecided', 'reject'];

function Batches() {
  const v = useVault();
  const all = useMemo<Candidate[]>(() => candidates(v), [v, v.getVersion()]);
  const ready = all.filter((c) => carriesForward(c.decision) && !c.alreadyThere);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const chosen = ready.filter((c) => picked[c.recordId] !== false);

  const bring = async () => {
    const n = await carry(v, chosen);
    toast(`${n} formulation${n === 1 ? '' : 's'} carried into the batches`);
  };

  return (
    <>
      {all.length > 0 && (
        <div className="card">
          <h3>From the decision gate</h3>
          <p className="small muted">
            Worked out again from the limits and the measurements on each gate record, every time
            this screen opens. No verdict is stored anywhere, so a formulation that stops passing
            stops being offered here.
          </p>
          <table className="data doe-gate">
            <thead>
              <tr>
                <th>Formulation</th>
                <th>The gate says</th>
                <th>Attributes judged</th>
                <th>In the batches?</th>
              </tr>
            </thead>
            <tbody>
              {[...all]
                .sort(
                  (a, b) =>
                    DECISION_ORDER.indexOf(a.decision) - DECISION_ORDER.indexOf(b.decision),
                )
                .map((c) => (
                  <tr key={c.recordId} className={`doe-cand doe-${c.decision}`}>
                    <td>{c.name}</td>
                    <td>{DECISION_LABEL[c.decision]}</td>
                    <td className="small muted">
                      {c.judged} judged{c.failed ? `, ${c.failed} failed` : ''}
                    </td>
                    <td className="small">
                      {c.alreadyThere ? 'already carried' : carriesForward(c.decision) ? 'not yet' : '\u2014'}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {ready.length > 0 ? (
            <>
              <p>
                {ready.length} formulation{ready.length === 1 ? '' : 's'} can be carried into the
                batches now. The composition comes across as it stands, because retyping a
                composition between two chapters is exactly where a formulation drifts.
              </p>
              <ul className="list">
                {ready.map((c) => (
                  <li key={c.recordId}>
                    <label className="choice">
                      <input
                        type="checkbox"
                        checked={picked[c.recordId] !== false}
                        onChange={(e) =>
                          setPicked({ ...picked, [c.recordId]: e.target.checked })
                        }
                      />
                      <span>
                        {c.name} <span className="muted small">{DECISION_LABEL[c.decision]}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <button className="primary" disabled={!chosen.length} onClick={bring}>
                Carry {chosen.length} formulation{chosen.length === 1 ? '' : 's'} into the batches
              </button>
            </>
          ) : (
            <p className="small muted">
              Nothing is waiting to be carried. Either every formulation that passed is already in
              the batches, or the gate has not decided one yet.
            </p>
          )}
        </div>
      )}

      {all.length === 0 && (
        <div className="banner warn">
          <strong>The decision gate has not judged anything yet</strong>
          <p className="small">
            The gate is the last subsection of preformulation. Fill one in and the formulations
            that pass can be carried straight into the batches here, composition and all, instead
            of being typed out a second time.
          </p>
          <a className="btn" href={href('s', 'pre-gate')}>
            Open the decision gate
          </a>
        </div>
      )}

      <SectionCards stage="batches" />
    </>
  );
}

/* ---------------------------------------------------------- the evaluation */

function Evaluation() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="small muted">
        Each of these is a response the design can model. A measurement with no batch attached to
        it cannot be a row in the design, so record the batch on every one.
      </p>
      <SectionCards stage="evaluation" />

      {/* The dossier behind the evaluation tests. It was written when the
          evaluation sections were grounded in real guidance and then reached
          from nowhere, which is worse than not having it: it looks like
          evidence you cannot open. */}
      <div className="card">
        <div className="spread">
          <h3 style={{ margin: 0 }}>Where every evaluation test comes from</h3>
          <button onClick={() => setOpen(!open)}>{open ? 'Hide' : `Show all ${EVAL_SOURCES.length}`}</button>
        </div>
        <p className="small muted">
          Each release test in this chapter has a named source, and most of them come from one FDA
          guidance on nasal sprays. It states of itself that it contains nonbinding recommendations,
          so it is a defensible default and a good answer to &ldquo;where did your specification come
          from&rdquo; &mdash; but it is not the law everywhere. If your examiners work to the
          European Pharmacopoeia, say which you followed and why.
        </p>
        {open &&
          EVAL_SOURCES.map((src) => (
            <div key={src.id} className="qbd-row">
              <p className="small">
                <strong>{src.short}</strong>{' '}
                <span className="chip">{EVIDENCE_LABEL[src.kind]}</span>
              </p>
              <p className="small">{src.full}</p>
              {src.locator && (
                <p className="small muted">
                  <strong>Where:</strong> {src.locator}
                </p>
              )}
              {src.note && <p className="small">{src.note}</p>}
              {src.url && (
                <p className="small">
                  <a href={src.url} target="_blank" rel="noreferrer">
                    {src.url}
                  </a>
                </p>
              )}
            </div>
          ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------ the analysis */

const TOOLS = [
  {
    href: '#/analysis',
    icon: '📊',
    label: 'Analysis',
    about:
      'Release kinetics, the response surface and the model behind it, the statistics, the rheology fits, the method validation and the microbiology.',
  },
  {
    href: '#/modelling',
    icon: '🫀',
    label: 'In-silico modelling',
    about: 'Pharmacokinetics, the in vitro to in vivo correlation, and the PBPK model.',
  },
  {
    href: '#/calculators',
    icon: '🧮',
    label: 'Calculators',
    about: 'The arithmetic behind a formulation, each one showing its working.',
  },
  {
    href: '#/crosscheck',
    icon: '🔁',
    label: 'Checked in another program',
    about:
      'Put the same numbers through R, Minitab or SPSS and record that they agreed. An examiner is entitled to ask.',
  },
  {
    href: '#/figures',
    icon: '🖼️',
    label: 'Figures and tables',
    about: 'What the analysis produced, ready for the thesis.',
  },
];

function Analysis() {
  return (
    <>
      <SectionCards stage="analysis" />
      <h3>The screens that do the work</h3>
      <p className="small muted">
        These are tools rather than sections: they read what you have already recorded, so there is
        nothing to type into them twice.
      </p>
      <div className="grid two">
        {TOOLS.map((t) => (
          <a key={t.href} className="card doe-card" href={t.href}>
            <div className="item-title">
              {t.icon} {t.label}
            </div>
            <p className="small muted">{t.about}</p>
          </a>
        ))}
      </div>
    </>
  );
}
