// The screening table: a ladder of concentrations, a matrix of combinations,
// or a row of conditions, with the same few observations written down for
// every row.
//
// It is built for a bench, not a desk. You line up ten tubes, then you walk
// down one column tapping a grade for each tube, rather than opening ten
// separate entries. The column you are filling stays on screen; the rest fold
// away on a narrow phone.
//
// It is an ordinary field, so it is encrypted with everything else, it goes
// into the PDF and the Word file, and any change can be undone from the
// history like any other.

import { useState } from 'react';
import {
  BUILT_IN_SCALES,
  AET_DAYS,
  AET_ORGANISMS,
  GELLAN_LADDER,
  HOLD_HOURS,
  HOLD_HOUR_UNIT,
  SNF_STRENGTHS,
  SNF_STRENGTH_UNIT,
  SNF_TIMES,
  buildLadder,
  buildMatrix,
  emptyScreening,
  findings,
  judgeAll,
  ladderLevels,
  meaningOf,
  scaleById,
  scaleMax,
  type GoRule,
  type ObsColumn,
  type ObsValue,
  type RuleClause,
  type ScreenRow,
  type ScreeningValue,
} from '../calc/preform';
import { newId } from '../core/id';
import { CorrectingText } from './autocorrect';
import { Photos } from './photos';
import { parseNum } from './fields';

const verdictChip = (v: string) =>
  v === 'pass' ? 'chip ok' : v === 'fail' ? 'chip danger' : v === 'incomplete' ? 'chip warn' : 'chip';

const verdictWord = (v: string) =>
  v === 'pass' ? 'passes' : v === 'fail' ? 'fails' : v === 'incomplete' ? 'not finished' : '';

function GradeButtons({
  scaleId,
  extra,
  value,
  onPick,
  label,
}: {
  scaleId: string;
  extra: ScreeningValue['scales'];
  value: ObsValue;
  onPick: (v: number | null) => void;
  label: string;
}) {
  const scale = scaleById(scaleId, extra ?? []);
  if (!scale) return <span className="small muted">Scale missing</span>;
  return (
    <div className="grade-row" role="group" aria-label={label}>
      {scale.levels.map((l) => (
        <button
          key={l.value}
          type="button"
          className={`grade ${value === l.value ? 'on' : ''}`}
          aria-pressed={value === l.value}
          aria-label={`${label}: ${l.value} — ${l.meaning}`}
          title={l.meaning}
          onClick={() => onPick(value === l.value ? null : l.value)}
        >
          {l.value}
        </button>
      ))}
    </div>
  );
}

function Cell({
  col,
  value,
  scales,
  onChange,
  rowLabel,
}: {
  col: ObsColumn;
  value: ObsValue;
  scales: ScreeningValue['scales'];
  onChange: (v: ObsValue) => void;
  rowLabel: string;
}) {
  const name = `${rowLabel}, ${col.label}`;
  if (col.kind === 'grade' && col.scaleId) {
    return <GradeButtons scaleId={col.scaleId} extra={scales} value={value} onPick={onChange} label={name} />;
  }
  if (col.kind === 'yesno') {
    return (
      <div className="grade-row" role="group" aria-label={name}>
        {[true, false].map((b) => (
          <button
            key={String(b)}
            type="button"
            className={`grade wide ${value === b ? 'on' : ''}`}
            aria-pressed={value === b}
            aria-label={`${name}: ${b ? 'yes' : 'no'}`}
            onClick={() => onChange(value === b ? null : b)}
          >
            {b ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    );
  }
  if (col.kind === 'number') {
    return (
      <input
        type="text"
        inputMode="decimal"
        aria-label={`${name}${col.unit ? ` in ${col.unit}` : ''}`}
        value={value === null || value === undefined ? '' : String(value)}
        onChange={(e) => {
          const n = parseNum(e.target.value);
          onChange(e.target.value.trim() === '' ? null : (n ?? e.target.value));
        }}
      />
    );
  }
  return (
    <CorrectingText
      value={typeof value === 'string' ? value : ''}
      onChange={(v: string) => onChange(v === '' ? null : v)}
    />
  );
}

export function PreformInput({
  value,
  onChange,
}: {
  value: ScreeningValue | undefined;
  onChange: (v: ScreeningValue) => void;
}) {
  const c: ScreeningValue =
    value && Array.isArray(value.rows) && Array.isArray(value.columns) ? value : emptyScreening();
  const [column, setColumn] = useState(0);
  const [showRule, setShowRule] = useState(false);

  const setRow = (id: string, patch: Partial<ScreenRow>) =>
    onChange({ ...c, rows: c.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  const setObs = (id: string, colId: string, v: ObsValue) => {
    const row = c.rows.find((r) => r.id === id);
    if (!row) return;
    const obs = { ...row.obs };
    if (v === null || v === '') delete obs[colId];
    else obs[colId] = v;
    setRow(id, { obs });
  };

  const addColumn = (kind: ObsColumn['kind']) =>
    onChange({
      ...c,
      columns: [
        ...c.columns,
        {
          id: newId(),
          label: kind === 'grade' ? 'Gelation' : kind === 'number' ? 'Viscosity' : 'Note',
          kind,
          ...(kind === 'grade' ? { scaleId: 'gelation' } : {}),
        },
      ],
    });

  const setColumnDef = (id: string, patch: Partial<ObsColumn>) =>
    onChange({ ...c, columns: c.columns.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  const removeColumn = (id: string) =>
    onChange({
      ...c,
      columns: c.columns.filter((x) => x.id !== id),
      rule: c.rule ? { ...c.rule, clauses: c.rule.clauses.filter((cl) => cl.columnId !== id) } : undefined,
      rows: c.rows.map((r) => {
        const obs = { ...r.obs };
        delete obs[id];
        return { ...r, obs };
      }),
    });

  const judged = judgeAll(c);
  const found = findings(c);
  const current = c.columns[Math.min(column, Math.max(0, c.columns.length - 1))];

  // ---------------------------------------------------------- empty state
  if (c.rows.length === 0) {
    return (
      <div className="screen-empty">
        <p className="small muted">
          A screening table: one row per thing you are comparing, and the same few observations written down for every
          one. Start from one of these, then change the rows and columns to suit the experiment.
        </p>
        <div className="row wrap gap">
          <button
            type="button"
            onClick={() =>
              onChange(
                buildLadder(
                  'Gellan gum',
                  ladderLevels(GELLAN_LADDER.from, GELLAN_LADDER.to, GELLAN_LADDER.step),
                  [
                    { id: newId(), label: 'Clarity', kind: 'grade', scaleId: 'clarity' },
                    { id: newId(), label: 'Gelation at 1:4 nasal fluid', kind: 'grade', scaleId: 'gelation' },
                    { id: newId(), label: 'What the pump did', kind: 'grade', scaleId: 'spray' },
                    { id: newId(), label: 'Note', kind: 'text' },
                  ],
                  GELLAN_LADDER.unit,
                ),
              )
            }
          >
            Gellan ladder, 0.1 to 1.0 %
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(
                buildLadder(
                  'Simulated nasal fluid strength',
                  SNF_STRENGTHS,
                  [
                    ...SNF_TIMES.map((t) => ({
                      id: newId(),
                      label: t.label,
                      kind: 'grade' as const,
                      scaleId: 'gelation',
                    })),
                    { id: newId(), label: 'First reached grade 3', kind: 'number', unit: 's' },
                    { id: newId(), label: 'Note', kind: 'text' },
                  ],
                  SNF_STRENGTH_UNIT,
                ),
              )
            }
          >
            Gelation time course, one batch
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(
                buildLadder(
                  'Time since the solution was made',
                  HOLD_HOURS,
                  [
                    { id: newId(), label: 'Clear', kind: 'yesno' },
                    { id: newId(), label: 'pH', kind: 'number' },
                    { id: newId(), label: 'Assay, % of time zero', kind: 'number', unit: '%' },
                    { id: newId(), label: 'Colour', kind: 'text' },
                  ],
                  HOLD_HOUR_UNIT,
                ),
              )
            }
          >
            Hold at 0, 24 and 72 hours
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                type: 'screening',
                shape: 'conditions',
                varying: 'Organism',
                columns: AET_DAYS.map((d) => ({
                  id: newId(),
                  label: `Day ${d}`,
                  kind: 'number' as const,
                  unit: 'log',
                })),
                rows: AET_ORGANISMS.map((o) => ({ id: newId(), label: o, obs: {} })),
              })
            }
          >
            Preservative challenge, 28 days
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(
                buildMatrix(
                  ['Gellan gum', 'Sumatriptan succinate', 'Dodecyl maltoside', 'Mannitol'],
                  [
                    { id: newId(), label: 'Clarity', kind: 'grade', scaleId: 'clarity' },
                    { id: newId(), label: 'pH', kind: 'number' },
                    { id: newId(), label: 'Still clear at 24 h', kind: 'yesno' },
                    { id: newId(), label: 'Note', kind: 'text' },
                  ],
                ),
              )
            }
          >
            Combination matrix, all 15
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(
                buildLadder('Level', [1, 2, 3], [{ id: newId(), label: 'Observation', kind: 'text' }], ''),
              )
            }
          >
            Empty table
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-field">
      <div className="spread">
        <strong>{c.varying || 'Screening table'}</strong>
        <span className="small muted">
          {c.rows.length} rows · {c.columns.length} observations
        </span>
      </div>

      {/* ------------------------------------------------ the go/no-go rule */}
      <div className={`rule-box ${c.rule?.setAt ? 'set' : ''}`}>
        <div className="spread">
          <span className="small">
            {c.rule?.setAt ? (
              <>
                <strong>Rule fixed</strong> on {new Date(c.rule.setAt).toLocaleDateString()} ·{' '}
                {c.rule.wording || '(no wording)'}
              </>
            ) : (
              <strong>No go/no-go rule yet</strong>
            )}
          </span>
          <button type="button" className="link" onClick={() => setShowRule(!showRule)}>
            {showRule ? 'Hide' : c.rule?.setAt ? 'Change' : 'Write the rule'}
          </button>
        </div>
        {!c.rule?.setAt && !showRule && (
          <p className="small muted">
            Write the rule before the numbers arrive. The app saves the date you fixed it, and that date is what shows a
            screen was a screen rather than a story told afterwards. Nothing is ever hidden: rows that fail are marked,
            not removed.
          </p>
        )}
        {showRule && (
          <RuleEditor
            rule={c.rule}
            columns={c.columns}
            onChange={(rule) => onChange({ ...c, rule })}
            scales={c.scales}
          />
        )}
      </div>

      {/* ------------------------------------------------- column by column */}
      {c.columns.length > 0 && (
        <>
          <div className="col-tabs" role="tablist" aria-label="Which observation to fill in">
            {c.columns.map((col, i) => (
              <button
                key={col.id}
                type="button"
                role="tab"
                aria-selected={i === column}
                className={`col-tab ${i === column ? 'on' : ''}`}
                onClick={() => setColumn(i)}
              >
                {col.label}
                {col.surrogate ? ' *' : ''}
              </button>
            ))}
          </div>
          {current?.surrogate && (
            <p className="small warn-text">
              Stand-in for an instrument reading{current.surrogateNote ? `: ${current.surrogateNote}` : ''}. Reports say
              so wherever this column appears.
            </p>
          )}
        </>
      )}

      <table className="screen-table">
        <thead>
          <tr>
            <th scope="col">{c.varying || 'Row'}</th>
            <th scope="col">
              {current?.label ?? 'Observation'}
              {current?.unit ? ` (${current.unit})` : ''}
            </th>
            <th scope="col">Against the rule</th>
          </tr>
        </thead>
        <tbody>
          {judged.map((r) => (
            <tr key={r.id} className={`v-${r.verdict}`}>
              <th scope="row">{r.label}</th>
              <td>
                {current && (
                  <Cell
                    col={current}
                    value={r.obs[current.id] ?? null}
                    scales={c.scales}
                    rowLabel={r.label}
                    onChange={(v) => setObs(r.id, current.id, v)}
                  />
                )}
              </td>
              <td>
                {r.verdict !== 'norule' && (
                  <span className={verdictChip(r.verdict)}>{verdictWord(r.verdict)}</span>
                )}
                {r.failed.length > 0 && <div className="small muted">{r.failed.join('; ')}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="small found-line">{found.line}</p>

      <details>
        <summary>Notes, observers and photographs, row by row</summary>
        {c.rows.map((r) => (
          <div className="step-row" key={r.id}>
            <strong className="step-no">{r.label}</strong>
            <label>
              <span>What you saw</span>
              <CorrectingText
                multiline
                rows={2}
                value={r.note ?? ''}
                onChange={(v: string) => setRow(r.id, { note: v })}
              />
            </label>
            <label>
              <span>Who looked</span>
              <input
                type="text"
                value={r.observer ?? ''}
                onChange={(e) => setRow(r.id, { observer: e.target.value })}
              />
            </label>
            <div className="field">
              <span className="small muted">
                The tube itself. A grade by eye is an assertion until the photograph is beside it.
              </span>
              <Photos
                value={r.photos ?? []}
                onChange={(photos) => setRow(r.id, { photos })}
                editable
              />
            </div>
          </div>
        ))}
      </details>

      <details>
        <summary>Change the rows and the observations</summary>
        <div className="row wrap gap">
          <button type="button" onClick={() => addColumn('grade')}>
            Add a grade column
          </button>
          <button type="button" onClick={() => addColumn('number')}>
            Add a number column
          </button>
          <button type="button" onClick={() => addColumn('yesno')}>
            Add a yes/no column
          </button>
          <button type="button" onClick={() => addColumn('text')}>
            Add a note column
          </button>
        </div>
        {c.columns.map((col) => (
          <div className="step-row" key={col.id}>
            <label>
              <span>Observation name</span>
              <input
                type="text"
                value={col.label}
                onChange={(e) => setColumnDef(col.id, { label: e.target.value })}
              />
            </label>
            {col.kind === 'number' && (
              <label>
                <span>Unit</span>
                <input
                  type="text"
                  value={col.unit ?? ''}
                  onChange={(e) => setColumnDef(col.id, { unit: e.target.value })}
                />
              </label>
            )}
            {col.kind === 'grade' && (
              <label>
                <span>Scale</span>
                <select
                  value={col.scaleId ?? 'gelation'}
                  onChange={(e) => setColumnDef(col.id, { scaleId: e.target.value })}
                >
                  {[...BUILT_IN_SCALES, ...(c.scales ?? [])].map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={!!col.surrogate}
                onChange={(e) => setColumnDef(col.id, { surrogate: e.target.checked })}
              />
              <span>This is a visual stand-in, not an instrument reading</span>
            </label>
            {col.surrogate && (
              <label>
                <span>What the stand-in was</span>
                <input
                  type="text"
                  placeholder="dye imprint at 3 cm, not laser diffraction"
                  value={col.surrogateNote ?? ''}
                  onChange={(e) => setColumnDef(col.id, { surrogateNote: e.target.value })}
                />
              </label>
            )}
            <button type="button" className="link danger" onClick={() => removeColumn(col.id)}>
              Remove this observation
            </button>
          </div>
        ))}
        <div className="row wrap gap">
          <button
            type="button"
            onClick={() =>
              onChange({ ...c, rows: [...c.rows, { id: newId(), label: `Row ${c.rows.length + 1}`, obs: {} }] })
            }
          >
            Add a row
          </button>
        </div>
        {c.rows.map((r) => (
          <div className="row gap" key={r.id}>
            <input
              type="text"
              aria-label={`Name of row ${r.label}`}
              value={r.label}
              onChange={(e) => setRow(r.id, { label: e.target.value })}
            />
            <button
              type="button"
              className="link danger"
              onClick={() => onChange({ ...c, rows: c.rows.filter((x) => x.id !== r.id) })}
            >
              Remove
            </button>
          </div>
        ))}
      </details>
    </div>
  );
}

function RuleEditor({
  rule,
  columns,
  scales,
  onChange,
}: {
  rule: GoRule | undefined;
  columns: ObsColumn[];
  scales: ScreeningValue['scales'];
  onChange: (r: GoRule) => void;
}) {
  const r: GoRule = rule ?? { wording: '', clauses: [] };
  const save = (patch: Partial<GoRule>) =>
    onChange({ ...r, ...patch, setAt: r.setAt ?? Date.now() });
  const setClause = (i: number, patch: Partial<RuleClause>) =>
    save({ clauses: r.clauses.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <div className="rule-editor">
      <label>
        <span>The rule, in your own words</span>
        <CorrectingText
          multiline
          rows={2}
          placeholder="Goes forward only if it sprays, stays clear for 7 days, and reaches grade 3 at 1:4 nasal fluid."
          value={r.wording}
          onChange={(v: string) => save({ wording: v })}
        />
      </label>
      {r.clauses.map((c, i) => {
        const col = columns.find((x) => x.id === c.columnId);
        const scale = col?.scaleId ? scaleById(col.scaleId, scales ?? []) : null;
        return (
          <div className="row wrap gap clause" key={i}>
            <select value={c.columnId} onChange={(e) => setClause(i, { columnId: e.target.value })} aria-label="Which observation">
              {columns.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
            <select
              value={c.test}
              onChange={(e) => setClause(i, { test: e.target.value as RuleClause['test'] })}
              aria-label="How it is tested"
            >
              <option value="atLeast">at least</option>
              <option value="atMost">at most</option>
              <option value="equals">exactly</option>
              <option value="notEmpty">is filled in</option>
            </select>
            {c.test !== 'notEmpty' &&
              (scale ? (
                <select
                  value={String(c.against ?? scaleMax(scale))}
                  onChange={(e) => setClause(i, { against: Number(e.target.value) })}
                  aria-label="Which grade"
                >
                  {scale.levels.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.value} — {meaningOf(scale, l.value).slice(0, 40)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="The value it is tested against"
                  value={String(c.against ?? '')}
                  onChange={(e) => setClause(i, { against: parseNum(e.target.value) ?? e.target.value })}
                />
              ))}
            <button
              type="button"
              className="link danger"
              onClick={() => save({ clauses: r.clauses.filter((_, j) => j !== i) })}
            >
              Remove
            </button>
          </div>
        );
      })}
      <button
        type="button"
        disabled={columns.length === 0}
        onClick={() => save({ clauses: [...r.clauses, { columnId: columns[0].id, test: 'atLeast', against: 3 }] })}
      >
        Add a condition
      </button>
      <p className="small muted">
        Every condition has to hold for a row to pass. A screen that lets a level through on one good result out of four
        is not a screen.
      </p>
    </div>
  );
}

export function PreformDisplay({ value }: { value: ScreeningValue | undefined }) {
  if (!value || !Array.isArray(value.rows) || value.rows.length === 0) return null;
  const judged = judgeAll(value);
  const found = findings(value);
  return (
    <div className="screen-display">
      {value.rule?.wording && (
        <p className="small">
          <strong>Rule</strong> (fixed{' '}
          {value.rule.setAt ? new Date(value.rule.setAt).toLocaleDateString() : 'date not recorded'}):{' '}
          {value.rule.wording}
        </p>
      )}
      <table className="screen-table">
        <thead>
          <tr>
            <th scope="col">{value.varying || 'Row'}</th>
            {value.columns.map((c) => (
              <th scope="col" key={c.id}>
                {c.label}
                {c.unit ? ` (${c.unit})` : ''}
                {c.surrogate ? ' *' : ''}
              </th>
            ))}
            <th scope="col">Rule</th>
          </tr>
        </thead>
        <tbody>
          {judged.map((r) => (
            <tr key={r.id} className={`v-${r.verdict}`}>
              <th scope="row">{r.label}</th>
              {value.columns.map((c) => {
                const v = r.obs[c.id];
                return (
                  <td key={c.id}>
                    {v === undefined || v === null || v === ''
                      ? '—'
                      : typeof v === 'boolean'
                        ? v
                          ? 'yes'
                          : 'no'
                        : String(v)}
                  </td>
                );
              })}
              <td>
                {r.verdict !== 'norule' && <span className={verdictChip(r.verdict)}>{verdictWord(r.verdict)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {value.columns.some((c) => c.surrogate) && (
        <p className="small muted">
          * A visual stand-in, not an instrument reading
          {value.columns
            .filter((c) => c.surrogate && c.surrogateNote)
            .map((c) => `: ${c.label} — ${c.surrogateNote}`)
            .join('; ')}
          .
        </p>
      )}
      <p className="small found-line">{found.line}</p>
      {value.rows.some((r) => (r.photos?.length ?? 0) > 0) && (
        <div className="screen-photos">
          <h4 className="small">The tubes themselves</h4>
          {value.rows
            .filter((r) => (r.photos?.length ?? 0) > 0)
            .map((r) => (
              <div key={r.id}>
                <span className="small muted">{r.label}</span>
                <Photos value={r.photos ?? []} />
              </div>
            ))}
        </div>
      )}
      {value.rows.some((r) => (r.note ?? '').trim()) && (
        <details>
          <summary className="small">What was written beside each row</summary>
          <ul className="small">
            {value.rows
              .filter((r) => (r.note ?? '').trim())
              .map((r) => (
                <li key={r.id}>
                  <strong>{r.label}</strong>: {r.note}
                  {r.observer ? ` (${r.observer})` : ''}
                </li>
              ))}
          </ul>
        </details>
      )}
    </div>
  );
}
