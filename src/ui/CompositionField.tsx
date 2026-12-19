import { useState } from 'react';
import {
  batchSize,
  emptyComposition,
  percentOf,
  remainder,
  scaleComposition,
  sumAmounts,
  usedRows,
  type CompositionValue,
} from '../calc/composition';
import { fmt } from '../calc/stats';
import type { FieldDef, Update } from '../core/types';
import { parseNum } from './fields';

const UNITS = ['g', 'mL', 'mg', 'kg', 'L', '%'];

export function CompositionInput({ value, onChange }: { field: FieldDef; value: CompositionValue | undefined; onChange: (v: Update<CompositionValue>) => void }) {
  const c: CompositionValue = value && Array.isArray(value.rows) ? value : emptyComposition();
  const [totalRaw, setTotalRaw] = useState(c.total == null ? '' : String(c.total));
  const [amountRaw, setAmountRaw] = useState<string[]>(() => c.rows.map((r) => (r.amount == null ? '' : String(r.amount))));

  const push = (next: CompositionValue, amounts = amountRaw) => {
    setAmountRaw(amounts);
    onChange(next);
  };
  // worked out from the recipe held at this moment, so typing quickly down
  // the table cannot lose an amount
  const change = (make: (prev: CompositionValue) => CompositionValue) =>
    onChange((prev) => make(prev && Array.isArray((prev as CompositionValue).rows) ? (prev as CompositionValue) : c));
  const setRow = (i: number, patch: Partial<CompositionValue['rows'][number]>) =>
    change((prev) => ({ ...prev, rows: prev.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setAmount = (i: number, s: string) => {
    setAmountRaw((prevRaw) => prevRaw.map((x, j) => (j === i ? s : x)));
    change((prev) => ({ ...prev, rows: prev.rows.map((r, j) => (j === i ? { ...r, amount: parseNum(s) } : r)) }));
  };
  const addRow = () => push({ ...c, rows: [...c.rows, { name: '', role: '', amount: null }] }, [...amountRaw, '']);
  const removeRow = (i: number) =>
    push({ ...c, rows: c.rows.filter((_, j) => j !== i) }, amountRaw.filter((_, j) => j !== i));

  const left = remainder(c);
  const scale = () => {
    const answer = window.prompt(`Scale this recipe to what batch size, in ${c.unit}?`, String(batchSize(c) || ''));
    const n = answer === null ? null : parseNum(answer);
    if (n === null || n <= 0) return;
    const next = scaleComposition(c, n);
    setTotalRaw(String(n));
    push(next, next.rows.map((r) => (r.amount == null ? '' : String(Number(r.amount.toPrecision(6))))));
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: '0.5rem' }}>
        <label className="row" style={{ gap: '0.35rem' }}>
          <span className="small muted">Batch size</span>
          <input
            style={{ width: '6rem' }}
            type="text"
            inputMode="decimal"
            aria-label="Batch size"
            value={totalRaw}
            onChange={(e) => {
              setTotalRaw(e.target.value);
              onChange({ ...c, total: parseNum(e.target.value) });
            }}
          />
        </label>
        <select style={{ width: 'auto' }} aria-label="Unit" value={c.unit} onChange={(e) => onChange({ ...c, unit: e.target.value })}>
          {UNITS.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <button type="button" onClick={scale} disabled={!batchSize(c)}>
          Scale…
        </button>
      </div>
      <div className="table-wrap">
        <table className="data comp-table">
          <thead>
            <tr>
              <th>Ingredient</th>
              <th>Function</th>
              <th>Amount ({c.unit})</th>
              <th>%</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {c.rows.map((r, i) => {
              const p = percentOf(r, c);
              return (
                <tr key={i}>
                  <td>
                    <input aria-label={`Ingredient ${i + 1}`} value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} />
                  </td>
                  <td>
                    <input aria-label={`Function ${i + 1}`} value={r.role ?? ''} placeholder="e.g. gelling agent" onChange={(e) => setRow(i, { role: e.target.value })} />
                  </td>
                  <td>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Amount ${i + 1}`}
                      value={amountRaw[i] ?? ''}
                      onChange={(e) => setAmount(i, e.target.value)}
                    />
                  </td>
                  <td className="result nowrap">{p === null ? '–' : `${fmt(p, 4)} %`}</td>
                  <td>
                    <button type="button" className="ghost icon-btn" aria-label={`Remove ingredient ${i + 1}`} onClick={() => removeRow(i)} disabled={c.rows.length < 2}>
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th>Total of ingredients</th>
              <th />
              <th className="nowrap">
                {fmt(sumAmounts(c))} {c.unit}
              </th>
              <th />
              <th />
            </tr>
            {left !== null && (
              <tr>
                <th>{left >= 0 ? 'Vehicle / water to make up' : 'Over the batch size by'}</th>
                <th />
                <th className={`nowrap ${left < 0 ? 'over' : ''}`}>
                  {fmt(Math.abs(left))} {c.unit}
                </th>
                <th />
                <th />
              </tr>
            )}
          </tfoot>
        </table>
      </div>
      <button type="button" style={{ marginTop: '0.5rem' }} onClick={addRow}>
        + Ingredient
      </button>
    </div>
  );
}

export function CompositionDisplay({ value }: { value: CompositionValue | undefined }) {
  const rows = usedRows(value);
  if (!value || !rows.length) return <span className="muted">—</span>;
  const left = remainder(value);
  return (
    <div className="table-wrap series-view">
      <table className="data">
        <thead>
          <tr>
            <th>Ingredient</th>
            <th>Function</th>
            <th>Amount ({value.unit})</th>
            <th>%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const p = percentOf(r, value);
            return (
              <tr key={i}>
                <td>{r.name || '—'}</td>
                <td className="muted">{r.role || ''}</td>
                <td>{r.amount == null ? '' : fmt(r.amount)}</td>
                <td className="result">{p === null ? '' : `${fmt(p, 4)} %`}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th>Total of ingredients</th>
            <th />
            <th>
              {fmt(sumAmounts(value))} {value.unit}
            </th>
            <th />
          </tr>
          {left !== null && (
            <tr>
              <th>{left >= 0 ? 'Vehicle to make up' : 'Over batch size by'}</th>
              <th />
              <th className={left < 0 ? 'over' : ''}>
                {fmt(Math.abs(left))} {value.unit}
              </th>
              <th />
            </tr>
          )}
        </tfoot>
      </table>
    </div>
  );
}
