// The screening workbench: every ladder and matrix in the notebook on one
// screen, with the window that is still open for each.
//
// The point of it is the sentence at the top of each card. After a morning of
// tubes you do not want to re-read fifteen rows to remember what survived; you
// want to be told "0.4 to 0.7 % w/v passes the rule", and to see at a glance
// which screens have no rule written down yet.

import { useMemo } from 'react';
import { findings, judgeAll, type ScreeningValue } from '../calc/preform';
import { pairingsFor, screensIn, type Screen } from '../core/observers';
import { inPreform } from '../core/preform-hub';
import type { Vault } from '../core/vault';
import { designSpace, spaceText } from '../core/designSpace';
import { recordTitle } from '../core/records';
import { PREFORM_SECTIONS } from '../templates/preform-sections';
import { Empty } from '../ui/components';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { Icon } from '../ui/Icon';
import { NotebookUpdates } from '../ui/NotebookUpdates';
import { GellanMethod } from './GellanMethod';
import { SumatriptanMethod } from './SumatriptanMethod';
import { usePreformView } from './PreformTabs';


/**
 * The stages, in the order the work is done, for the map at the top.
 *
 * Read from the NOTEBOOK, not from the template list. The two are not the
 * same: a notebook made before a stage existed will not have it, and a
 * notebook made long ago still holds stages this app has since replaced.
 * The strip above shows only the three views now, so this map is the way
 * into every preformulation section - and a section it left out would be a
 * section with no way in at all.
 */
/**
 * Is this section id one of the preformulation chapter's?
 *
 * Built from the templates as well as the notebook, so a section that is in
 * the chapter TODAY still counts when the copy in the notebook carries an
 * older heading - which is exactly the case the update banner is for.
 */
function chapterIds(v: Vault): (id: string) => boolean {
  const ids = new Set<string>(PREFORM_SECTIONS.map((s) => s.id));
  for (const s of v.schemas()) if (inPreform(s)) ids.add(s.id);
  return (id) => ids.has(id);
}

function stagesIn(v: Vault) {
  return v
    .schemas()
    .filter(inPreform)
    .slice()
    // Each section carries the position it belongs in, from the material on
    // its own at the start to the decision gate at the end. Sorting by an
    // index into one template file instead - which is what this did - put
    // every section defined in another file at the back in whatever order
    // the notebook happened to hold them, which is why the decision gate
    // was sitting in the middle with four retired sections after it.
    .sort((a, b) => a.order - b.order)
    .map((s) => ({ id: s.id, name: s.name, icon: s.icon }));
}

export function PreformulationPage() {
  const view = usePreformView();
  if (view === 'gellan') return <GellanMethod />;
  if (view === 'drug') return <SumatriptanMethod />;
  return <PreformPlan />;
}

function PreformPlan() {
  const v = useVault();
  const inPreformId = useMemo(() => chapterIds(v), [v, v.getVersion()]);

  // useVault() hands back the same object every time, so [v] alone never
  // changes and this would never recompute after the first render. The
  // version is what actually moves when a record is saved.
  const screens = useMemo<Screen[]>(() => screensIn(v), [v, v.getVersion()]);

  const have = new Set(v.schemas().map((s) => s.id));
  const missing = PREFORM_SECTIONS.filter((s) => !have.has(s.id));
  const stages = useMemo(() => stagesIn(v), [v, v.getVersion()]);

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
  // What the screening has actually earned: the overlap of every rule that
  // speaks to each factor, with the table each end came from.
  const space = useMemo(() => designSpace(screens), [screens]);
  const copySpace = async () => {
    try {
      await navigator.clipboard.writeText(spaceText(space));
      toast('The justification is on the clipboard, ready to paste into your methods chapter.');
    } catch {
      toast('This browser would not let the app use the clipboard. Open the entry and copy it by hand.', {
        kind: 'error',
      });
    }
  };
  const withRule = screens.filter((s) => s.value.rule?.clauses.length);
  const noRule = screens.filter((s) => !s.value.rule?.clauses.length);

  return (
    <div className="page">
      <h1><Icon glyph={"\u2697\ufe0f"} label="Preformulation and screening" /> Preformulation and screening</h1>
      <p className="small muted">
        The work that comes before the formulation batches: each material on its own, then each with each, then whether
        the sol gels when it meets nasal fluid and whether it can be sprayed at all. Every ladder and matrix you have
        started appears here, with the window that is still open for each one.
      </p>

      {/* The chapter has been rewritten more than once. A notebook made
          before a rewrite keeps the old names and the old fields, so this is
          the first thing to see on the page it is about. */}
      <NotebookUpdates
        v={v}
        only={inPreformId}
        title="These preformulation sections are older than the app"
      />

      {missing.length > 0 && (
        <div className="card">
          <h2>The {PREFORM_SECTIONS.length} stages</h2>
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
                <Icon glyph={s.icon} label={s.name} /> <strong>{s.name}</strong> — {s.description}
              </li>
            ))}
          </ul>
          <button type="button" onClick={addAll}>
            Add {missing.length === PREFORM_SECTIONS.length ? `all ${missing.length}` : `the missing ${missing.length}`} to my notebook
          </button>
          <p className="small muted">
            Nothing is overwritten: a section you already have is left exactly as it is. You can rename or remove any of
            them afterwards in Settings.
          </p>
        </div>
      )}

      {stages.length > 0 && (
        <div className="card">
          <h2>The {stages.length} stages</h2>
          <div className="stage-map">
            {stages.map((s, i) => (
              <a key={s.id} className="stage-chip" href={href('s', s.id)}>
                <span className="stage-no">{i + 1}</span> <Icon glyph={s.icon} label={s.name} /> {s.name}
                <span className="small muted"> · {v.list(s.id).length}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {space.length > 0 && (
        <div className="card">
          <h2>The design space your screening has earned</h2>
          <p className="small muted">
            Every preformulation procedure ends by telling you to write the range you found into the design. This reads
            it off the tables instead, so the range in the thesis is the range in the notebook. The floor is the
            strictest any screen demands and the ceiling the lowest any screen allows, because the space is what every
            screen agrees on &mdash; not what the most generous one would permit.
          </p>
          {space.map((f) => (
            <div className="found-block" key={f.key}>
              <p className={f.impossible ? 'warn-text' : 'found-line'}>{f.line}</p>
              {f.caveats.map((c) => (
                <p className="small muted" key={c}>
                  {c}
                </p>
              ))}
              <p className="small">
                {f.from.map((r) => (
                  <span key={r.recId + r.fieldLabel}>
                    <a href={href('s', r.sectionId, 'r', r.recId)}>{r.title}</a>
                    {' \u00b7 '}
                    {r.passed} of {r.passed + r.failed} levels met the rule
                    {r.ruleSetAt ? `, fixed ${new Date(r.ruleSetAt).toLocaleDateString()}` : ', with no date on the rule'}
                    {'. '}
                  </span>
                ))}
              </p>
            </div>
          ))}
          <div className="row wrap gap">
            <button type="button" onClick={copySpace}>
              Copy the justification for the thesis
            </button>
            <a className="btn" href={href('design')}>
              Build a design from these ranges
            </a>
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
              <a href={href('s', p.sectionId, 'r', p.recId)}>{p.title}</a> &middot; {p.column} on &ldquo;{p.scaleName}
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
                    <a href={href('s', s.schema.id, 'r', s.rec.id)}>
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
          <a href={href('s', schema.id, 'r', rec.id)}>{recordTitle(rec, schema)}</a>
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
