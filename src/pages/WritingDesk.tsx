// The writing desk, in the succinate pavilion.
//
// What this screen is for: you finish a piece of work, and the paragraphs
// for that piece of work appear here, in the chapter and under the number
// the Hawler Medical University guideline gives them, in the past tense,
// citing the references the procedure was built on.
//
// What it refuses to do matters as much. It writes from the records and
// from your answers, and from nothing else. Where a sentence needs
// something neither holds - which viscometer, how many replicates, what
// medium - it leaves a marked hole and asks. Answer, and the sentence
// finishes itself. The questions are not an afterthought on this screen:
// they are the mechanism that keeps the prose honest.

import { useMemo, useState } from 'react';
import { buildDraft, checkGuideline, markWritten, saveAnswer } from '../thesis/draft';
import { DEFAULT_GUIDELINE } from '../thesis/guideline';
import { buildReferenceList } from '../calc/citations';
import { HOLE_OPEN } from '../thesis/pen';
import type { Gap, PlacedPassage, UnitState } from '../thesis/types';
import { Empty } from '../ui/components';
import { href } from '../ui/router';
import { useVault } from '../ui/store';

const STATE_WORD: Record<UnitState, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  ready: 'Ready to write',
  waiting: 'Waiting on you',
  written: 'Written',
  stale: 'Out of date',
};

/** The prose, with every hole marked so it cannot be handed in by accident. */
function Prose({ text }: { text: string }) {
  if (!text.includes(HOLE_OPEN)) return <p className="wr-para">{text}</p>;
  const bits = text.split(/(\[\?[^\]]*\])/g);
  return (
    <p className="wr-para">
      {bits.map((b, i) =>
        b.startsWith(HOLE_OPEN) ? (
          <mark className="wr-hole" key={i}>
            {b}
          </mark>
        ) : (
          <span key={i}>{b}</span>
        ),
      )}
    </p>
  );
}

function Exhibits({ p }: { p: PlacedPassage }) {
  if (!p.exhibits.length) return null;
  return (
    <>
      {p.exhibits.map((ex, i) => (
        <figure className="wr-exhibit" key={i}>
          {/* Clause 14.4.9: a table carries its title above it. */}
          <figcaption className="wr-cap">
            <strong>{ex.label}.</strong> {ex.caption}
          </figcaption>
          {ex.columns && ex.rows ? (
            <div className="wr-tablewrap">
              <table className="wr-table">
                <thead>
                  <tr>
                    {ex.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ex.rows.map((r, ri) => (
                    <tr key={ri}>
                      {r.map((cell, ci) => (
                        <td key={ci}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </figure>
      ))}
    </>
  );
}

function Question({ gap, onAnswer }: { gap: Gap; onAnswer: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <form
      className="card wr-q"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onAnswer(text.trim());
      }}
    >
      <label className="wr-qtext" htmlFor={`q-${gap.id}`}>
        {gap.question}
      </label>
      <p className="small wr-why">{gap.why}</p>
      <div className="wr-qrow">
        <input
          id={`q-${gap.id}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={gap.placeholder}
          inputMode={gap.kind === 'number' ? 'decimal' : undefined}
        />
        <button type="submit" disabled={!text.trim()}>
          Answer
        </button>
      </div>
    </form>
  );
}

export function WritingDesk() {
  const v = useVault();
  const g = DEFAULT_GUIDELINE;
  const stamp = v.getVersion();
  const draft = useMemo(() => buildDraft(v, { guideline: g }), [v, stamp, g]);
  const checks = useMemo(() => checkGuideline(v, g), [v, stamp, g]);
  const [showAll, setShowAll] = useState(false);

  const written = draft.units.filter((u) => u.passages.length > 0);
  const methodsCh = g.chapters.find((c) => c.part === 'methods');
  const resultsCh = g.chapters.find((c) => c.part === 'results');

  const byChapter = useMemo(() => {
    const m = new Map<number, { title: string; items: PlacedPassage[] }>();
    for (const p of draft.placed) {
      const e = m.get(p.chapter) ?? { title: p.chapterTitle, items: [] };
      e.items.push(p);
      m.set(p.chapter, e);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [draft]);

  return (
    <>
      <section className="card">
        <h1>The writing desk</h1>
        <p className="lede">
          {written.length === 0
            ? 'Nothing is written yet, because nothing has been recorded yet. Finish one piece of work \u2014 not a whole stage, one experiment \u2014 and its paragraphs appear here.'
            : `${written.length} ${written.length === 1 ? 'piece of work has' : 'pieces of work have'} been written up, into ${draft.placed.length} ${draft.placed.length === 1 ? 'numbered section' : 'numbered sections'} of the thesis.`}
        </p>
        <p className="small">
          Laid out to {g.provenance} Methods is {methodsCh?.title}, results is {resultsCh?.title}
          {' \u2014 '}
          not the numbering most pharmaceutics theses use, so it is worth seeing once.
        </p>
        {draft.open.length > 0 && (
          <p className="small wr-open">
            {draft.open.length} {draft.open.length === 1 ? 'question is' : 'questions are'} waiting
            on you. Each is something the thesis has to state and the notebook does not hold.
          </p>
        )}
      </section>

      {draft.open.length > 0 && (
        <section className="card">
          <h2>What the writing still needs from you</h2>
          <p className="small">
            Nothing below is guessed. A sentence that needs one of these carries a marked gap until
            you answer, and completes itself the moment you do.
          </p>
          {draft.open.slice(0, showAll ? undefined : 5).map((gap) => (
            <Question
              key={gap.id}
              gap={gap}
              onAnswer={(text) => {
                void saveAnswer(v, gap.id, text);
              }}
            />
          ))}
          {draft.open.length > 5 && (
            <button className="ghost" onClick={() => setShowAll((s) => !s)}>
              {showAll ? 'Show fewer' : `Show all ${draft.open.length} questions`}
            </button>
          )}
        </section>
      )}

      {byChapter.map(([n, ch]) => (
        <section className="card wr-chapter" key={n}>
          <h2 className="wr-chtitle">{ch.title}</h2>
          {ch.items.map((p) => (
            <article className="wr-passage" key={`${p.unitId}-${p.part}`}>
              <h3 className="wr-head">
                <span className="wr-num">{p.number}</span> {p.heading}
              </h3>
              {p.paragraphs.map((t, i) => (
                <Prose key={i} text={t} />
              ))}
              <Exhibits p={p} />
              <div className="wr-actions">
                <button
                  className="ghost"
                  onClick={() => {
                    const unit = draft.units.find((u) => u.unit.id === p.unitId);
                    if (unit?.readiness.fingerprint) {
                      void markWritten(v, p.unitId, unit.readiness.fingerprint);
                    }
                  }}
                >
                  Mark as written
                </button>
                <a className="ghost" href={href('s', p.unitId)}>
                  Open the entries
                </a>
              </div>
            </article>
          ))}
        </section>
      ))}

      <section className="card">
        <h2>Every piece of work</h2>
        {draft.units.length === 0 ? (
          <Empty plain>Nothing recorded anywhere yet.</Empty>
        ) : (
          <ul className="wr-states">
            {[...draft.units]
              .sort((a, b) => a.unit.order - b.unit.order)
              .map((u) => (
                <li key={u.unit.id} className={`wr-state wr-${u.readiness.state}`}>
                  <a href={href('s', u.unit.id)}>{u.unit.name}</a>
                  <span className="wr-badge">{STATE_WORD[u.readiness.state]}</span>
                  <span className="small wr-why2">{u.readiness.why}</span>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>References, as they stand</h2>
        {draft.references.length === 0 ? (
          <Empty plain>
            Nothing is cited yet. Citations appear here as methods are written, taken from the
            sources each procedure was built on \u2014 and only where the work is in your library.
          </Empty>
        ) : (
          <pre className="wr-refs">{buildReferenceList(draft.references, g.citationStyle)}</pre>
        )}

        {draft.missingReferences.length > 0 && (
          <>
            <h3>Relied on, but not in your library</h3>
            <p className="small">
              These were named by procedures you followed. They are not cited in the text, because a
              citation with no entry in the reference list is the error an examiner always finds.
              Add them to the library and they will be cited.
            </p>
            <ul className="small wr-missing">
              {draft.missingReferences.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </>
        )}

        <h3>What the guideline asks for</h3>
        <ul className="wr-checks">
          {checks.map((c) => (
            <li key={c.what} className={c.ok ? 'wr-ok' : 'wr-not'}>
              <strong>{c.what}</strong> <span className="small">(clause {c.clause})</span>
              <br />
              <span className="small">{c.detail}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
