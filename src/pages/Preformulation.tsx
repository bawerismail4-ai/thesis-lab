// The screening workbench: every ladder and matrix in the notebook on one
// screen, with the window that is still open for each.
//
// The point of it is the sentence at the top of each card. After a morning of
// tubes you do not want to re-read fifteen rows to remember what survived; you
// want to be told "0.4 to 0.7 % w/v passes the rule", and to see at a glance
// which screens have no rule written down yet.

import { useMemo } from 'react';
import { findings, isScreening, judgeAll, type ScreeningValue } from '../calc/preform';
import { pairingsFor, type Screen } from '../core/observers';
import { screeningSections } from '../core/detect';
import { recordTitle, sortRecords } from '../core/records';
import { PREFORM_SECTIONS } from '../templates/preform-sections';
import { Empty } from '../ui/components';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';


/** The stages, in the order the work is done, for the map at the top. */
const STAGES = PREFORM_SECTIONS.map((s) => ({ id: s.id, name: s.name, icon: s.icon }));

export function PreformulationPage() {
  const v = useVault();

  const screens = useMemo<Screen[]>(() => {
    const out: Screen[] = [];
    for (const { schema, fields } of screeningSections(v)) {
      for (const rec of sortRecords(v.list(schema.id), schema)) {
        for (const field of fields) {
          const value = rec.data[field.id];
          if (isScreening(value) && value.rows.length > 0) out.push({ schema, rec, field, value });
        }
      }
    }
    return out;
  }, [v]);

  const have = new Set(v.schemas().map((s) => s.id));
  const missing = PREFORM_SECTIONS.filter((s) => !have.has(s.id));

  const addAll = async () => {
    const now = Date.now();
    await v.apply(
      missing.map((t) => ({
        put: {
          id: `schema:${t.id}`,
          col: '_schema',
          createdAt: now,
          updatedAt: now,
          data: structuredClone(t) as never,
        },
      })),
      `${missing.length} preformulation sections added`,
    );
    toast(`${missing.length} sections added`, { undo: true });
  };

  const pairings = useMemo(() => pairingsFor(screens), [screens]);
  const withRule = screens.filter((s) => s.value.rule?.clauses.length);
  const noRule = screens.filter((s) => !s.value.rule?.clauses.length);

  return (
    <div className="page">
      <h1>⚗️ Preformulation and screening</h1>
      <p className="small muted">
        The work that comes before the formulation batches: each material on its own, then each with each, then whether
        the sol gels when it meets nasal fluid and whether it can be sprayed at all. Every ladder and matrix you have
        started appears here, with the window that is still open for each one.
      </p>

      {missing.length > 0 && (
        <div className="card">
          <h2>The ten stages</h2>
          <p className="small">
            {missing.length === PREFORM_SECTIONS.length
              ? 'None of the preformulation sections are in your notebook yet.'
              : `${missing.length} of the ${PREFORM_SECTIONS.length} preformulation sections are not in your notebook yet.`}{' '}
            They are kept separate from the formulation batches, so the boundary in the app is the boundary in the
            thesis.
          </p>
          <ul className="small">
            {missing.map((s) => (
              <li key={s.id}>
                {s.icon} <strong>{s.name}</strong> — {s.description}
              </li>
            ))}
          </ul>
          <button type="button" onClick={addAll}>
            Add {missing.length === PREFORM_SECTIONS.length ? 'all ten' : `the missing ${missing.length}`} to my notebook
          </button>
          <p className="small muted">
            Nothing is overwritten: a section you already have is left exactly as it is. You can rename or remove any of
            them afterwards in Settings.
          </p>
        </div>
      )}

      {missing.length === 0 && (
        <div className="card">
          <h2>The ten stages</h2>
          <div className="stage-map">
            {STAGES.map((s, i) => (
              <a key={s.id} className="stage-chip" href={href(`#/s/${s.id}`)}>
                <span className="stage-no">{i + 1}</span> {s.icon} {s.name}
                <span className="small muted"> · {v.list(s.id).length}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {pairings.length > 0 && (
        <div className="card">
          <h2>Where two people graded the same tubes</h2>
          <p className="small muted">
            A scale nobody else can apply is one person&rsquo;s impression. These are the figures to quote in the
            methods chapter, and the worst single disagreement is shown beside the average, because 90 % agreement can
            still hide a tube one person called a gel and the other called a liquid.
          </p>
          {pairings.map((p) => (
            <p className="small" key={`${p.recId}-${p.first}-${p.second}`}>
              <a href={href(`#/s/${p.sectionId}/${p.recId}`)}>{p.title}</a> &middot; {p.column} on &ldquo;{p.scaleName}
              &rdquo;: <strong>{p.result.same} of {p.result.compared}</strong> tubes graded the same (
              {p.result.percent === null ? 'n/a' : `${p.result.percent.toFixed(0)} %`})
              {p.result.worstGap !== null && p.result.worstGap > 0
                ? `, the widest gap being ${p.result.worstGap} ${p.result.worstGap === 1 ? 'grade' : 'grades'}`
                : ', with no tube graded differently'}
              . Compared {p.first} against {p.second}
              {p.result.compared < 10 ? `; only ${p.result.compared} tubes were graded by both` : ''}.
            </p>
          ))}
        </div>
      )}

      <h2>Screening tables</h2>
      {screens.length === 0 ? (
        <Empty>
          <p>
            No screening table has anything in it yet. Open any preformulation entry, add a screening table field, and
            the app will offer the gellan ladder from 0.1 to 1.0 % and the fifteen-row combination matrix to start from.
          </p>
        </Empty>
      ) : (
        <>
          {withRule.length > 0 && (
            <>
              {withRule.map((s) => (
                <ScreenCard key={`${s.rec.id}-${s.field.id}`} screen={s} />
              ))}
            </>
          )}
          {noRule.length > 0 && (
            <div className="card warn-card">
              <h3>{noRule.length} screening table(s) with no go/no-go rule</h3>
              <p className="small">
                A rule written after the numbers are in is a story; one written before them is a screen. Open each of
                these and write the rule — the app records the date it was fixed, and that date is what shows which came
                first.
              </p>
              <ul className="small">
                {noRule.map((s) => (
                  <li key={`${s.rec.id}-${s.field.id}`}>
                    <a href={href(`#/s/${s.schema.id}/${s.rec.id}`)}>
                      {recordTitle(s.rec, s.schema)} — {s.field.label}
                    </a>{' '}
                    ({s.value.rows.length} rows, {filledRows(s.value)} filled in)
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function filledRows(value: ScreeningValue): number {
  return value.rows.filter((r) => Object.keys(r.obs).length > 0).length;
}

function ScreenCard({ screen }: { screen: Screen }) {
  const { schema, rec, field, value } = screen;
  const found = findings(value);
  const judged = judgeAll(value);
  const done = judged.filter((r) => r.verdict !== 'incomplete').length;
  const surrogates = value.columns.filter((c) => c.surrogate);

  return (
    <div className="card">
      <div className="spread">
        <h3>
          <a href={href(`#/s/${schema.id}/${rec.id}`)}>{recordTitle(rec, schema)}</a>
          <span className="small muted"> · {field.label}</span>
        </h3>
        <span className="small muted">
          {done} of {value.rows.length} rows filled in
        </span>
      </div>
      <p className="found-line">{found.line}</p>
      {found.passing.length > 0 && (
        <p className="small">
          Still alive: {found.passing.join(', ')}.
          {found.failing > 0 && ` ${found.failing} failed, and are kept in the table.`}
        </p>
      )}
      {value.rule?.wording && (
        <p className="small muted">
          Rule, fixed {value.rule.setAt ? new Date(value.rule.setAt).toLocaleDateString() : 'date not recorded'}:{' '}
          {value.rule.wording}
        </p>
      )}
      {surrogates.length > 0 && (
        <p className="small muted">
          Visual stand-ins, not instrument readings:{' '}
          {surrogates.map((c) => c.label + (c.surrogateNote ? ` (${c.surrogateNote})` : '')).join('; ')}.
        </p>
      )}
    </div>
  );
}
