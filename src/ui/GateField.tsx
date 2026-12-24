// The decision gate on screen.
//
// Two rules govern the whole component:
//
//  - The verdict is NEVER an input. There is no box anywhere in here that
//    lets a person type "pass". Every chip and the banner at the top are
//    computed from the criteria and the measurements, and they change the
//    instant a number changes.
//
//  - A row that cannot be judged says WHY it cannot, in the place where the
//    verdict would be. "No limit set" and "not measured" look different from
//    each other and different from a pass, because they send you to
//    different places.

import { useMemo, useState } from 'react';
import {
  DECISION_LABEL,
  emptyGate,
  gateFromCqas,
  gateOutcome,
  unsetLimits,
  type Decision,
  type GateCheck,
  type GateValue,
} from '../calc/gate';
import { ruleText, type Rule } from '../calc/qbd';
import { CRITICALITY_NOTE } from '../templates/qbd-dossier';
import { CorrectingText } from './autocorrect';
import { Glyph } from './Glyph';
import { parseNum } from './fields';

const RULES: { value: Rule; label: string }[] = [
  { value: 'none', label: 'no limit set yet' },
  { value: 'between', label: 'between … and …' },
  { value: 'min', label: 'at least' },
  { value: 'max', label: 'at most' },
  { value: 'equals', label: 'exactly' },
  { value: 'contains', label: 'text mentions' },
];

const BASIS: { value: NonNullable<GateCheck['basis']>; label: string }[] = [
  { value: 'unset', label: 'not set yet' },
  { value: 'guideline', label: 'pharmacopoeia or guidance' },
  { value: 'literature', label: 'from a paper' },
  { value: 'reasoned', label: 'my own argument' },
];

const TONE: Record<Decision, string> = {
  carry: 'ok',
  conditional: 'warn',
  reject: 'danger',
  undecided: 'muted',
};

export function GateInput({
  value,
  onChange,
}: {
  value: GateValue | undefined;
  onChange: (v: GateValue) => void;
}) {
  const g: GateValue = value && Array.isArray(value.rows) ? value : emptyGate();
  const [open, setOpen] = useState<string | null>(null);

  // Recomputed on every render, from the stored criteria and values alone.
  const out = useMemo(() => gateOutcome(g), [g]);
  const needLimits = unsetLimits(g);

  const set = (i: number, patch: Partial<GateCheck>) =>
    onChange({ ...g, rows: g.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const remove = (i: number) => onChange({ ...g, rows: g.rows.filter((_, j) => j !== i) });
  const load = () => {
    const seeded = gateFromCqas(g.candidate);
    // keep anything already typed in, matched by the attribute it came from
    const byCqa = new Map(g.rows.filter((r) => r.cqa).map((r) => [r.cqa!, r]));
    onChange({
      ...g,
      rows: seeded.rows.map((r) => {
        const had = r.cqa ? byCqa.get(r.cqa) : undefined;
        return had ? { ...r, ...had, measured: r.measured, target: r.target, level: r.level } : r;
      }),
    });
  };

  return (
    <div>
      {/* ---------------------------------------------- the decision itself */}
      <div className={`card gate-verdict gate-${out.decision}`}>
        <div className="spread">
          <strong>{DECISION_LABEL[out.decision]}</strong>
          <span className={`chip ${TONE[out.decision]}`}>
            {out.passed.length} met · {out.criticalFail.length + out.highFail.length + out.otherFail.length} failed ·{' '}
            {out.criticalNoLimit.length + out.criticalNoValue.length} blocking
          </span>
        </div>
        <p className="small">{out.why}</p>
        <p className="small muted">{out.next}</p>
        <p className="small muted">
          Worked out by the app from the limits and the measurements below. There is nowhere here to type a verdict,
          and nothing stores one &mdash; change a number and this changes with it.
        </p>
      </div>

      {g.rows.length === 0 && (
        <>
          <p className="small muted">
            No criteria yet. Load the critical quality attributes from your Quality by Design work, then set a limit
            for each one &mdash; <strong>before</strong> you enter what you measured.
          </p>
          <button type="button" className="btn primary" onClick={load}>
            Load the quality attributes from my QbD work
          </button>
        </>
      )}

      {g.rows.length > 0 && (
        <>
          {needLimits > 0 && (
            <p className="banner warn small">
              {needLimits} {needLimits === 1 ? 'attribute has' : 'attributes have'} no limit set. For this dosage form
              most limits are not in any pharmacopoeia &mdash; there is no monograph for an in situ nasal gel &mdash;
              so they are yours to set and defend. Set them now, before the measurements, or the gate becomes a
              justification rather than a decision.
            </p>
          )}
          <table className="data gate-table">
            <thead>
              <tr>
                <th>Quality attribute</th>
                <th>How critical</th>
                <th>Limit</th>
                <th>Measured</th>
                <th>Verdict</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {out.checks.map((c, i) => {
                const row = c.check;
                const isOpen = open === row.id;
                return (
                  <tr key={row.id ?? i} className={`gate-row gate-${c.verdict} gate-gap-${c.gap.replace(/ /g, '-')}`}>
                    <td>
                      <button
                        type="button"
                        className="ghost small"
                        aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : row.id)}
                      >
                        {row.attribute || 'Untitled'}
                      </button>
                      {isOpen && (
                        <div className="small muted gate-detail">
                          {row.target && (
                            <p>
                              <strong>What the dossier says:</strong> {row.target}
                            </p>
                          )}
                          {row.measured && (
                            <p>
                              <strong>How it is measured:</strong> {row.measured}
                            </p>
                          )}
                          <p>{CRITICALITY_NOTE[row.level]}</p>
                          <label className="field">
                            <span className="lbl">Where this limit comes from</span>
                            <select
                              value={row.basis ?? 'unset'}
                              onChange={(e) => set(i, { basis: e.target.value as GateCheck['basis'] })}
                            >
                              {BASIS.map((b) => (
                                <option key={b.value} value={b.value}>
                                  {b.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="field">
                            <span className="lbl">The source, or the argument</span>
                            <CorrectingText
                              value={row.source ?? ''}
                              onChange={(t) => set(i, { source: t })}
                              placeholder="The chapter and edition, the paper, or your reasoning in one line"
                            />
                          </label>
                          <label className="field">
                            <input
                              type="checkbox"
                              checked={!!row.skipped}
                              onChange={(e) => set(i, { skipped: e.target.checked })}
                            />{' '}
                            Out of scope at this stage
                          </label>
                          {row.skipped && (
                            <label className="field">
                              <span className="lbl">Why it is out of scope</span>
                              <CorrectingText
                                value={row.skipReason ?? ''}
                                onChange={(t) => set(i, { skipReason: t })}
                                placeholder="e.g. needs a laser diffractometer and the design batches"
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        aria-label={`How critical is ${row.attribute}`}
                        value={row.level}
                        onChange={(e) => set(i, { level: e.target.value as GateCheck['level'] })}
                      >
                        <option value="critical">critical</option>
                        <option value="high">high</option>
                        <option value="medium">medium</option>
                        <option value="low">low</option>
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={`Limit type for ${row.attribute}`}
                        value={row.rule}
                        onChange={(e) => set(i, { rule: e.target.value as Rule })}
                      >
                        {RULES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      {(row.rule === 'min' || row.rule === 'between' || row.rule === 'equals') && (
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label={`Lower limit for ${row.attribute}`}
                          value={row.min ?? ''}
                          onChange={(e) => set(i, { min: parseNum(e.target.value) ?? undefined })}
                        />
                      )}
                      {(row.rule === 'max' || row.rule === 'between') && (
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label={`Upper limit for ${row.attribute}`}
                          value={row.max ?? ''}
                          onChange={(e) => set(i, { max: parseNum(e.target.value) ?? undefined })}
                        />
                      )}
                      {row.rule === 'contains' && (
                        <CorrectingText
                          value={row.text ?? ''}
                          onChange={(t) => set(i, { text: t })}
                          placeholder="the words that must appear"
                        />
                      )}
                      {row.rule !== 'none' && row.rule !== 'contains' && (
                        <input
                          type="text"
                          aria-label={`Unit for ${row.attribute}`}
                          value={row.unit ?? ''}
                          onChange={(e) => set(i, { unit: e.target.value })}
                          placeholder="unit"
                        />
                      )}
                      <div className="small muted">{ruleText(row) || 'no limit set'}</div>
                    </td>
                    <td>
                      {row.rule === 'contains' || row.rule === 'equals' ? (
                        <CorrectingText
                          value={String(row.value ?? '')}
                          onChange={(t) => set(i, { value: t })}
                          placeholder="what you observed"
                        />
                      ) : (
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label={`Measured value for ${row.attribute}`}
                          value={row.value == null ? '' : String(row.value)}
                          onChange={(e) => set(i, { value: parseNum(e.target.value) })}
                        />
                      )}
                    </td>
                    <td>
                      {c.gap === 'none' ? (
                        <span className={`chip ${c.verdict === 'pass' ? 'ok' : 'danger'}`}>
                          {c.verdict === 'pass' ? 'meets it' : 'FAILS'}
                        </span>
                      ) : (
                        <span className="chip muted">
                          {c.gap === 'no limit' ? 'no limit set' : c.gap === 'skipped' ? 'out of scope' : 'not measured'}
                        </span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="ghost small"
                        aria-label={`Remove ${row.attribute}`}
                        onClick={() => remove(i)}
                      >
                        <Glyph name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="button" className="ghost small" onClick={load}>
            Reload the attributes from my QbD work
          </button>
        </>
      )}
    </div>
  );
}

/**
 * The gate read-only: the decision, the reason, and every criterion with what
 * it was judged against.
 *
 * Judged again here from the stored criteria and values, exactly as the input
 * does, so the saved record and the screen cannot disagree.
 */
export function GateDisplay({ value }: { value: GateValue | undefined }) {
  const out = useMemo(() => gateOutcome(value), [value]);
  if (!out.checks.length) return <span className="muted">No criteria set yet</span>;
  return (
    <div>
      <div className={`card gate-verdict gate-${out.decision}`}>
        <strong>{DECISION_LABEL[out.decision]}</strong>
        <p className="small">{out.why}</p>
        <p className="small muted">{out.next}</p>
      </div>
      <table className="data gate-table">
        <thead>
          <tr>
            <th>Quality attribute</th>
            <th>How critical</th>
            <th>Limit</th>
            <th>Measured</th>
            <th>Verdict</th>
          </tr>
        </thead>
        <tbody>
          {out.checks.map((c) => (
            <tr key={c.check.id} className={`gate-row gate-${c.verdict}`}>
              <td>
                {c.check.attribute}
                {c.check.source && <div className="small muted">{c.check.source}</div>}
                {c.check.skipped && c.check.skipReason && (
                  <div className="small muted">Out of scope: {c.check.skipReason}</div>
                )}
              </td>
              <td>{c.check.level}</td>
              <td>{ruleText(c.check) || <span className="muted">no limit set</span>}</td>
              <td>{c.check.value == null || c.check.value === '' ? <span className="muted">&ndash;</span> : String(c.check.value)}</td>
              <td>
                {c.gap === 'none' ? (
                  <span className={`chip ${c.verdict === 'pass' ? 'ok' : 'danger'}`}>
                    {c.verdict === 'pass' ? 'meets it' : 'FAILS'}
                  </span>
                ) : (
                  <span className="chip muted">
                    {c.gap === 'no limit' ? 'no limit set' : c.gap === 'skipped' ? 'out of scope' : 'not measured'}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
