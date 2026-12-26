/**
 * What is standing between you and a finished chapter - and whether the
 * numbers already in it still match the notebook.
 *
 * Two questions that a progress bar cannot answer, on one screen because a
 * student asks them at the same moment: "can I write this chapter yet?" and
 * "is what I already wrote still true?"
 */

import { useMemo, useState } from 'react';
import { checkDraft, draftSummary, type NumberCheck } from '../calc/draftCheck';
import { weightWords } from '../calc/chapterBlocks';
import { chapterReadiness } from '../core/readiness';
import { SPINE, spineStanding, spineSummary } from '../core/spine';
import { recordedValues, type ValueSource } from '../core/recordedValues';
import { chapterSources, type ChapterSource } from '../core/thesisSource';
import { Empty } from '../ui/components';
import { Icon } from '../ui/Icon';
import { useRemembered } from '../core/remember';
import { href } from '../ui/router';
import { useVault } from '../ui/store';

type Tab = 'blocks' | 'spine' | 'drift' | 'where';

export function ReadinessPage() {
  const v = useVault();
  const [tab, setTab] = useRemembered<Tab>('readiness.tab', 'blocks', {
    valid: (t) => t === 'blocks' || t === 'spine' || t === 'drift' || t === 'where',
  });

  // Keyed on the vault's VERSION, not on the vault. The vault object is a
  // singleton, so a dependency list of [v] never changes and the screen
  // showed whatever was true when it was opened - stale the moment anything
  // was edited, which the section picker below made visible.
  const version = v.getVersion();
  const chapters = useMemo(() => chapterSources(v), [v, version]);
  const readiness = useMemo(() => chapterReadiness(v), [v, version]);
  const values = useMemo(() => recordedValues(v), [v, version]);
  const spine = useMemo(() => spineStanding(v), [v, version]);
  const spineLine = useMemo(() => spineSummary(v), [v, version]);

  // This screen used to stop here when there were no chapter records, which
  // hid the spine at exactly the moment it is most useful: the spine does not
  // need a single draft to tell you what the thesis is supposed to contain
  // and what you could start writing tonight. Only the first tab needs them.


  return (
    <div>
      <h1>Chapter readiness</h1>
      <p className="muted">
        Worked out from what is actually recorded. Nothing here is a guess about your writing; it
        is a list of things with nothing behind them yet.
      </p>

      <div className="row tabs">
        <button className={tab === 'blocks' ? 'primary' : ''} onClick={() => setTab('blocks')}>
          <Icon glyph="\u{1F6A7}" label="blocks" /> What blocks each chapter
        </button>
        <button className={tab === 'spine' ? 'primary' : ''} onClick={() => setTab('spine')}>
          <Icon glyph="\u{1F9B4}" label="spine" /> The whole thesis
        </button>
        <button className={tab === 'drift' ? 'primary' : ''} onClick={() => setTab('drift')}>
          <Icon glyph="\u{1F50D}" label="check" /> Numbers against the data
        </button>
        <button className={tab === 'where' ? 'primary' : ''} onClick={() => setTab('where')}>
          <Icon glyph="\u{1F9ED}" label="source" /> Where a number came from
        </button>
      </div>

      {tab === 'spine' && (
        <>
          <p className="muted">
            Every chapter and subsection this thesis is expected to have, and where each one stands.
            Nothing here is written into your notebook and nothing is compulsory &mdash; it is the
            shape a formulation thesis usually takes, so that something missing can show up as
            missing rather than as nothing at all.
          </p>
          <p><strong>{spineLine}</strong></p>
          {SPINE.filter((e) => e.chapter).map((ch) => {
            const rows = spine.filter((r) => r.entry.number.split('.')[0] === ch.number);
            const done = rows.filter((r) => r.drafted).length;
            return (
              <div className="card" key={ch.number}>
                <div className="spread">
                  <h2 style={{ margin: 0 }}>
                    {ch.number}. {ch.title}
                  </h2>
                  <span className={`chip ${done === rows.length ? 'ok' : 'blue'}`}>
                    {done} of {rows.length} drafted
                  </span>
                </div>
                <p className="small muted" style={{ marginTop: 4 }}>{ch.about}</p>
                <table className="data">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Subsection</th>
                      <th>Evidence in the notebook</th>
                      <th>Draft</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.entry.number}>
                        <td>{r.entry.number}</td>
                        <td>
                          {r.entry.title}
                          <div className="small muted">{r.entry.about}</div>
                        </td>
                        <td className="small">
                          {r.feeds.length === 0 && r.missingFeeds.length === 0 ? (
                            <span className="muted">written, not measured</span>
                          ) : (
                            <>
                              {r.feeds.map((f) => (
                                <div key={f.id}>
                                  <a href={href('s', f.id)}>{f.name}</a>{' '}
                                  <span className={f.entries ? 'ok' : 'warn'}>
                                    {f.entries === 0 ? 'empty' : `${f.entries}`}
                                  </span>
                                </div>
                              ))}
                              {r.missingFeeds.map((id) => (
                                <div key={id} className="danger">
                                  {id} &mdash; not in your notebook
                                </div>
                              ))}
                            </>
                          )}
                        </td>
                        <td>
                          {r.drafted ? (
                            <span className="chip ok">drafted</span>
                          ) : r.readyToWrite ? (
                            <span className="chip blue">could write now</span>
                          ) : (
                            <span className="chip">waiting on data</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </>
      )}

      {tab === 'blocks' && chapters.length === 0 ? (
        <Empty>
          No chapters yet. Add one in Thesis writing and this tab will say what is holding it up.
          <p style={{ marginTop: 12 }}>
            In the meantime, <strong>The whole thesis</strong> above needs nothing written at all: it
            lists every subsection a thesis like this usually has, and marks the ones you could draft
            tonight from your reading.
          </p>
        </Empty>
      ) : tab === 'blocks' ? (
        <>
          {readiness.map((r) => (
            <div className="card" key={r.chapterId}>
              <div className="spread">
                <h2 style={{ margin: 0 }}>{r.title}</h2>
                <span className={`chip ${r.blocks.length === 0 ? 'ok' : 'blue'}`}>
                  {r.blocks.length === 0 ? 'Clear' : `${r.blocks.length} to clear`}
                </span>
              </div>
              <p className="small muted">{r.summary}</p>

              {r.blocks.length > 0 && (
                <ul className="list">
                  {r.blocks.map((b, i) => (
                    <li key={i}>
                      <div className="spread">
                        <span className="item-title">{b.what}</span>
                        <span className={`chip ${b.weight === 'bench' ? 'warn' : ''}`}>
                          {weightWords(b.weight)}
                        </span>
                      </div>
                      <div className="small muted">{b.why}</div>
                      {b.goTo && (
                        <a className="small" href={href(...b.goTo)}>
                          {b.goLabel ?? 'Go there'}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <details>
                <summary className="small muted">
                  Why these: {r.feeds.length} {r.feeds.length === 1 ? 'section' : 'sections'} judged
                  to feed this chapter
                  {r.feeds.some((f) => f.guessed) ? ', some of them guessed' : ''}
                </summary>
                <ul className="small">
                  {r.feeds.map((f) => (
                    <li key={f.sectionId}>
                      <strong>{f.sectionName}</strong> &mdash; {f.reason}
                      {f.guessed && (
                        <span className="muted">
                          {' '}
                          (a guess from the words in the chapter)
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                <SectionPicker chapter={chapters.find((c) => c.rec.id === r.chapterId)} />
              </details>
            </div>
          ))}
        </>
      ) : tab === 'drift' ? (
        <DriftTab chapters={chapters} values={values} />
      ) : tab === 'where' ? (
        <WhereTab values={values} />
      ) : null}
    </div>
  );
}

function DriftTab({
  chapters,
  values,
}: {
  chapters: ReturnType<typeof chapterSources>;
  values: ValueSource[];
}) {
  const [onlyProblems, setOnlyProblems] = useState(true);

  return (
    <>
      <div className="banner info">
        <div>
          <strong>What this does</strong>
          <p style={{ margin: '0.3rem 0 0' }}>
            It takes every number in a chapter and looks for it in what you have recorded. A number
            that is close to a recorded value but not equal to it is the one worth looking at: it is
            usually a figure typed in one draft and changed in the notebook afterwards. A number it
            cannot find at all is usually from a paper, and the app says so rather than complaining.
          </p>
        </div>
      </div>

      <label className="check">
        <input
          type="checkbox"
          checked={onlyProblems}
          onChange={(e) => setOnlyProblems(e.target.checked)}
        />
        <span>Only show numbers that do not match</span>
      </label>

      {chapters.map((c) => {
        const checks = checkDraft(c.draft, values);
        const shown = onlyProblems ? checks.filter((x) => x.state === 'drifted') : checks;
        if (checks.length === 0) return null;
        return (
          <div className="card" key={c.rec.id}>
            <div className="spread">
              <h2 style={{ margin: 0 }}>{c.title || 'Untitled chapter'}</h2>
              <span
                className={`chip ${checks.some((x) => x.state === 'drifted') ? 'warn' : 'ok'}`}
              >
                {checks.filter((x) => x.state === 'drifted').length || 'none'} to check
              </span>
            </div>
            <p className="small muted">{draftSummary(checks)}</p>
            {shown.length === 0 ? (
              <p className="small muted">
                {onlyProblems
                  ? 'Nothing in this chapter disagrees with the data.'
                  : 'No numbers in this chapter.'}
              </p>
            ) : (
              <ul className="list">
                {shown.map((check, i) => (
                  <NumberRow
                    key={i}
                    check={check as NumberCheck & { match?: ValueSource }}
                    chapterId={c.rec.id}
                    col={c.rec.col}
                  />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </>
  );
}

function NumberRow({
  check,
  chapterId,
  col,
}: {
  check: NumberCheck & { match?: ValueSource };
  chapterId: string;
  col: string;
}) {
  const chip =
    check.state === 'drifted'
      ? 'warn'
      : check.state === 'found'
        ? 'ok'
        : check.state === 'derived'
          ? 'blue'
          : '';
  const word =
    check.state === 'drifted'
      ? 'Does not match'
      : check.state === 'found'
        ? 'Matches'
        : check.state === 'derived'
          ? 'Worked out'
          : check.state === 'unmatched'
            ? 'Not in your data'
            : 'Nothing to check against';

  return (
    <li>
      <div className="spread">
        <span className="item-title">
          {check.number.text}
          {check.number.unit ? ` ${check.number.unit}` : ''}
        </span>
        <span className={`chip ${chip}`}>{word}</span>
      </div>
      <div className="small muted">&ldquo;{check.number.context}&rdquo;</div>
      <div className="small">{check.message}</div>
      <div className="row gap small">
        <a href={href('s', col, 'r', chapterId)}>Open the chapter</a>
        {check.match?.sectionId && (
          <a href={href('s', check.match.sectionId, 'r', check.match.recordId)}>
            Open the entry it came from
          </a>
        )}
      </div>
    </li>
  );
}

/**
 * Where did this number come from?
 *
 * The question asked in a viva, and the one nobody can answer six months
 * after the measurement. You type the number as it appears in the thesis and
 * the app finds every recorded value that could be it: the readings behind a
 * mean, when it was entered, and whether anybody has checked it against the
 * instrument.
 */
function WhereTab({ values }: { values: ValueSource[] }) {
  const [typed, setTyped] = useState('');
  const wanted = Number(typed.replace(/[^\d.eE+-]/g, ''));

  const found = useMemo(() => {
    if (!typed.trim() || !Number.isFinite(wanted)) return [];
    // Anything that rounds to what was typed, plus anything within a whisker,
    // so a number quoted to fewer digits still finds its source.
    const decimals = (typed.split('.')[1] ?? '').replace(/[^\d]/g, '').length;
    const step = Math.pow(10, -decimals);
    return values
      .filter((v) => Math.abs(v.value - wanted) <= step / 2 + Math.abs(wanted) * 1e-9)
      .sort((a, b) => Math.abs(a.value - wanted) - Math.abs(b.value - wanted))
      .slice(0, 25);
  }, [typed, wanted, values]);

  return (
    <>
      <div className="banner info">
        <div>
          <strong>The question asked in a viva</strong>
          <p style={{ margin: '0.3rem 0 0' }}>
            Type a number as it appears in your thesis. The app finds every recorded value it could
            be, the readings behind it, when it was entered and whether anybody has checked it.
            Nothing leaves the device to do this.
          </p>
        </div>
      </div>

      <label className="field">
        <span className="lbl">The number</span>
        <input
          aria-label="The number"
          inputMode="decimal"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="e.g. 32.9"
        />
        <span className="help">
          Typed as it is written. 32.9 finds anything that rounds to 32.9; 32.90 is stricter.
        </span>
      </label>

      {!typed.trim() ? null : found.length === 0 ? (
        <div className="banner warn">
          <div>
            <strong>Nothing recorded matches {typed}</strong>
            <p style={{ margin: '0.3rem 0 0' }}>
              If this number is in your thesis, it came from somewhere outside the notebook \u2014 a
              paper, a specification, or a calculation done elsewhere. That is worth knowing before
              a viva, because you will be asked.
            </p>
          </div>
        </div>
      ) : (
        <div className="card">
          <h2>
            {found.length} {found.length === 1 ? 'place' : 'places'} this could be
          </h2>
          <ul className="list">
            {found.map((v, i) => (
              <li key={i}>
                <div className="spread">
                  <span className="item-title">
                    {String(Number(v.value.toPrecision(10)))}
                    {v.unit ? ` ${v.unit}` : ''}
                  </span>
                  <span className={`chip ${v.verified ? 'ok' : 'warn'}`}>
                    {v.verified ? 'Checked' : 'Not checked'}
                  </span>
                </div>
                <div className="small">{v.where}</div>
                <div className="small muted">
                  {v.kind === 'mean' ? 'A mean' : 'A single reading'} in {v.sectionName}
                  {v.changed ? ` \u00b7 last changed ${new Date(v.changed).toLocaleDateString()}` : ''}
                </div>
                {v.readings && v.readings.length > 1 && (
                  <div className="small muted">
                    Made from {v.readings.length} readings:{' '}
                    {v.readings.map((n) => String(Number(n.toPrecision(10)))).join(', ')}
                  </div>
                )}
                <a className="small" href={href('s', v.sectionId, 'r', v.recordId)}>
                  Open the entry
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/**
 * Say which sections a chapter is built from, instead of letting the app
 * guess from the wording.
 *
 * The guess is a text match. It gets "Rheology" right, misses "pH
 * (apparent)", and cannot tell a chapter that reports a section's results
 * from one that mentions the technique in passing. Ticking the boxes takes a
 * few seconds and makes everything downstream - what blocks the chapter,
 * where its numbers came from - exact instead of approximate.
 */
function SectionPicker({ chapter }: { chapter: ChapterSource | undefined }) {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  const sections = useMemo(
    () => v.schemas().filter((s) => s.id !== chapter?.schema.id),
    [v, chapter],
  );
  // The record is re-read from the vault on every render, so the ticks
  // follow what was saved rather than a copy taken when the page opened.
  const rec = chapter?.rec;
  const field = chapter?.schema.fields.find((f) => f.id === 'sources');
  if (!rec || !field) return null;

  const raw = rec.data[field.id];
  const chosen = new Set(
    (Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? raw.split(/[,;]/) : [])
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  );

  const toggle = async (name: string) => {
    const key = name.toLowerCase();
    const next = new Set(chosen);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    const names = sections.filter((x) => next.has(x.name.toLowerCase())).map((x) => x.name);
    setBusy(true);
    await v.update(rec, { ...rec.data, [field.id]: names }, 'Chapter sources');
    setBusy(false);
  };

  return (
    <div className="card" style={{ marginTop: '0.6rem' }}>
      <p className="small">
        <strong>Say it outright instead.</strong> Tick the sections this chapter actually reports.
        While nothing is ticked the app guesses from the wording; once something is, it stops guessing
        and uses exactly what you ticked.
      </p>
      <div className="choice-grid">
        {sections.map((s) => (
          <label key={s.id} className="choice">
            <input
              type="checkbox"
              checked={chosen.has(s.name.toLowerCase())}
              disabled={busy}
              onChange={() => void toggle(s.name)}
            />
            <span>{s.name}</span>
          </label>
        ))}
      </div>
      {chosen.size > 0 && (
        <p className="small muted">
          Guessing is off for this chapter. Untick everything to turn it back on.
        </p>
      )}
    </div>
  );
}

