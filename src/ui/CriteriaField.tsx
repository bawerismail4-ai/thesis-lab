import {
  emptyCriteria,
  ruleText,
  usedCriteria,
  type CriteriaValue,
  type Criterion,
  type Rule,
} from '../calc/qbd';
import { newId } from '../core/id';
import { useVault } from './store';
import { parseNum } from './fields';
import { CorrectingText } from './autocorrect';
import { Glyph } from './Glyph';

const RULES: { value: Rule; label: string }[] = [
  { value: 'between', label: 'between … and …' },
  { value: 'min', label: 'at least' },
  { value: 'max', label: 'at most' },
  { value: 'equals', label: 'exactly' },
  { value: 'contains', label: 'text mentions' },
  { value: 'none', label: 'no target yet' },
];

/** Setting the targets: what must be met, where the result is, and why. */
export function CriteriaInput({ value, onChange }: { value: CriteriaValue | undefined; onChange: (v: CriteriaValue) => void }) {
  const v = useVault();
  const c: CriteriaValue = value && Array.isArray(value.rows) ? value : emptyCriteria();
  const schemas = v.schemas();

  const set = (i: number, patch: Partial<Criterion>) =>
    onChange({ ...c, rows: c.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const add = () =>
    onChange({ ...c, rows: [...c.rows, { id: newId(), attribute: '', rule: 'between', critical: true }] });
  const remove = (i: number) => onChange({ ...c, rows: c.rows.filter((_, j) => j !== i) });

  const fieldsOf = (sectionId?: string) =>
    (v.schema(sectionId ?? '')?.fields ?? []).filter((f) =>
      ['number', 'replicates', 'series', 'text', 'longtext', 'select'].includes(f.type),
    );

  return (
    <div>
      {c.rows.length === 0 && (
        <p className="small muted">
          No targets yet. Add the quality attributes your formulation must meet – gelation temperature, pH, drug
          content, release at 6 h – with the limits from the literature.
        </p>
      )}
      {c.rows.map((row, i) => (
        <div className="step-row" key={row.id ?? i}>
          <div className="spread">
            <strong className="step-no">Target {i + 1}</strong>
            <button type="button" className="ghost small" aria-label={`Remove target ${i + 1}`} onClick={() => remove(i)}>
              <Glyph name="trash" size={16} />
            </button>
          </div>
          <label className="field">
            <span className="lbl">Quality attribute</span>
            <CorrectingText
              value={row.attribute ?? ''}
              onChange={(t) => set(i, { attribute: t })}
              placeholder="e.g. Gelation temperature"
            />
          </label>
          <div className="grid two">
            <label className="field">
              <span className="lbl">Measured in</span>
              <select
                aria-label={`Section for target ${i + 1}`}
                value={row.section ?? ''}
                onChange={(e) => set(i, { section: e.target.value || undefined, field: undefined })}
              >
                <option value="">— choose a section —</option>
                {schemas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="lbl">Result field</span>
              <select
                aria-label={`Field for target ${i + 1}`}
                value={row.field ?? ''}
                onChange={(e) => set(i, { field: e.target.value || undefined })}
                disabled={!row.section}
              >
                <option value="">— choose a field —</option>
                {fieldsOf(row.section).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid two">
            <label className="field">
              <span className="lbl">Target</span>
              <select aria-label={`Rule for target ${i + 1}`} value={row.rule} onChange={(e) => set(i, { rule: e.target.value as Rule })}>
                {RULES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              {(row.rule === 'between' || row.rule === 'min') && (
                <label className="field grow">
                  <span className="lbl">{row.rule === 'between' ? 'From' : 'Value'}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Lower limit for target ${i + 1}`}
                    value={row.min ?? ''}
                    onChange={(e) => set(i, { min: parseNum(e.target.value) ?? undefined })}
                  />
                </label>
              )}
              {(row.rule === 'between' || row.rule === 'max') && (
                <label className="field grow">
                  <span className="lbl">{row.rule === 'between' ? 'To' : 'Value'}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Upper limit for target ${i + 1}`}
                    value={row.max ?? ''}
                    onChange={(e) => set(i, { max: parseNum(e.target.value) ?? undefined })}
                  />
                </label>
              )}
              {row.rule === 'equals' && (
                <label className="field grow">
                  <span className="lbl">Value or words</span>
                  <input
                    type="text"
                    aria-label={`Exact value for target ${i + 1}`}
                    value={row.text ?? (row.min ?? '')}
                    onChange={(e) =>
                      set(i, parseNum(e.target.value) === null ? { text: e.target.value, min: undefined } : { min: parseNum(e.target.value) ?? undefined, text: undefined })
                    }
                  />
                </label>
              )}
              {row.rule === 'contains' && (
                <label className="field grow">
                  <span className="lbl">Must mention</span>
                  <input
                    type="text"
                    aria-label={`Words for target ${i + 1}`}
                    value={row.text ?? ''}
                    onChange={(e) => set(i, { text: e.target.value })}
                  />
                </label>
              )}
              <label className="field" style={{ width: '5.5rem' }}>
                <span className="lbl">Unit</span>
                <input
                  type="text"
                  aria-label={`Unit for target ${i + 1}`}
                  value={row.unit ?? ''}
                  onChange={(e) => set(i, { unit: e.target.value })}
                />
              </label>
            </div>
          </div>
          <label className="field">
            <span className="lbl">Why – reference or guideline</span>
            <CorrectingText
              value={row.source ?? ''}
              onChange={(t) => set(i, { source: t })}
              placeholder="e.g. Nasal in situ gels should gel between room and body temperature (Smith 2021)"
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={row.critical !== false} onChange={(e) => set(i, { critical: e.target.checked })} />
            <span>Must pass (critical quality attribute)</span>
          </label>
          <p className="small muted">Reads as: {row.attribute || 'attribute'} {ruleText(row) || '— no target set'}</p>
        </div>
      ))}
      <button type="button" onClick={add}>
        + Add target
      </button>
    </div>
  );
}

export function CriteriaDisplay({ value }: { value: CriteriaValue | undefined }) {
  const rows = usedCriteria(value);
  const v = useVault();
  if (!rows.length) return <span className="muted">No targets set.</span>;
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>Quality attribute</th>
            <th>Target</th>
            <th>Measured in</th>
            <th>Why</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.attribute}
                {r.critical !== false ? ' *' : ''}
              </td>
              <td>{ruleText(r)}</td>
              <td className="small muted">
                {r.section ? v.schema(r.section)?.name ?? r.section : '—'}
                {r.field ? ` · ${v.schema(r.section ?? '')?.fields.find((f) => f.id === r.field)?.label ?? r.field}` : ''}
              </td>
              <td className="small muted">{r.source ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">* must pass</p>
    </div>
  );
}
