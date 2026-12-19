import { useState } from 'react';
import {
  actualValue,
  designSummary,
  emptyDesign,
  orderedRuns,
  randomOrder,
  regenerateRuns,
  resolveAlpha,
  type DesignType,
  type DesignValue,
  type Factor,
} from '../calc/doe';
import { fmt } from '../calc/stats';
import { newId } from '../core/id';
import type { FieldDef, Update } from '../core/types';
import { parseNum } from './fields';

const TYPES: { id: DesignType; name: string; hint: string }[] = [
  { id: 'bb', name: 'Box-Behnken', hint: '3–5 factors, 3 levels each, no extreme corner runs. Good for formulation work.' },
  { id: 'ccd', name: 'Central composite', hint: '2–5 factors, with star points outside the range for curvature.' },
  { id: 'factorial', name: 'Full factorial', hint: '2–6 factors at 2 levels. Simple screening.' },
];

const codedText = (c: number) => (Number.isInteger(c) ? String(c) : c.toFixed(3));

function newFactor(n: number): Factor {
  return { id: 'f' + newId().slice(0, 6), name: `X${n}`, unit: '', low: null, high: null };
}

export function DesignInput({ value, onChange }: { field: FieldDef; value: DesignValue | undefined; onChange: (v: Update<DesignValue>) => void }) {
  const d: DesignValue = value && Array.isArray(value.factors) ? value : emptyDesign();
  const [error, setError] = useState('');
  const set = (patch: Partial<DesignValue>) => onChange({ ...d, ...patch });
  const k = d.factors.length;

  const generate = () => {
    setError('');
    try {
      onChange(regenerateRuns(d));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const setFactor = (i: number, patch: Partial<Factor>) => set({ factors: d.factors.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const numInput = (label: string, v: number | null | undefined, on: (n: number | null) => void) => (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      defaultValue={v == null ? '' : String(v)}
      onChange={(e) => on(parseNum(e.target.value))}
    />
  );

  return (
    <div className="stack">
      <div className="grid two">
        <label className="field">
          <span className="lbl">Design type</span>
          <select value={d.type} onChange={(e) => set({ type: e.target.value as DesignType })}>
            {TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <span className="help">{TYPES.find((t) => t.id === d.type)?.hint}</span>
        </label>
        <label className="field">
          <span className="lbl">Centre runs (repeats of the middle point)</span>
          <select value={d.centerPoints} onChange={(e) => set({ centerPoints: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      {d.type === 'ccd' && (
        <label className="field">
          <span className="lbl">Star point distance (alpha)</span>
          <select value={String(d.alpha)} onChange={(e) => set({ alpha: e.target.value === 'face' ? 'face' : 'rotatable' })}>
            <option value="rotatable">Rotatable ({k >= 2 ? resolveAlpha(k, 'rotatable').toFixed(3) : '…'}) – star points outside the range</option>
            <option value="face">Face-centred (1.000) – stays inside the range</option>
          </select>
        </label>
      )}

      <div>
        <div className="spread">
          <h3>Factors (what you change)</h3>
          <button type="button" onClick={() => set({ factors: [...d.factors, newFactor(k + 1)] })} disabled={k >= 6}>
            + Factor
          </button>
        </div>
        {k === 0 ? (
          <p className="small muted">Add the ingredients or settings you will vary, e.g. Poloxamer 407 from 16 to 20 %.</p>
        ) : (
          <div className="table-wrap">
            <table className="data comp-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Unit</th>
                  <th>Low (−1)</th>
                  <th>Centre (0)</th>
                  <th>High (+1)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.factors.map((f, i) => (
                  <tr key={f.id}>
                    <td>
                      <input aria-label={`Factor ${i + 1} name`} value={f.name} onChange={(e) => setFactor(i, { name: e.target.value })} />
                    </td>
                    <td>
                      <input aria-label={`Factor ${i + 1} unit`} value={f.unit ?? ''} onChange={(e) => setFactor(i, { unit: e.target.value })} />
                    </td>
                    <td>{numInput(`Factor ${i + 1} low`, f.low, (n) => setFactor(i, { low: n }))}</td>
                    <td>{numInput(`Factor ${i + 1} centre`, f.center, (n) => setFactor(i, { center: n }))}</td>
                    <td>{numInput(`Factor ${i + 1} high`, f.high, (n) => setFactor(i, { high: n }))}</td>
                    <td>
                      <button type="button" className="ghost icon-btn" aria-label={`Remove factor ${i + 1}`} onClick={() => set({ factors: d.factors.filter((_, j) => j !== i) })}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">Leave “Centre” empty to use the midpoint of low and high.</p>
      </div>

      <div>
        <div className="spread">
          <h3>Responses (what you measure)</h3>
          <button
            type="button"
            onClick={() => set({ responses: [...d.responses, { id: 'r' + newId().slice(0, 6), name: `Y${d.responses.length + 1}`, unit: '' }] })}
          >
            + Response
          </button>
        </div>
        {d.responses.map((r, i) => (
          <div key={r.id} className="row" style={{ marginBottom: '0.4rem' }}>
            <input
              style={{ flex: 2 }}
              aria-label={`Response ${i + 1} name`}
              value={r.name}
              onChange={(e) => set({ responses: d.responses.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
            />
            <input
              style={{ flex: 1 }}
              aria-label={`Response ${i + 1} unit`}
              placeholder="unit"
              value={r.unit ?? ''}
              onChange={(e) => set({ responses: d.responses.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)) })}
            />
            <button type="button" className="ghost icon-btn" aria-label={`Remove response ${i + 1}`} onClick={() => set({ responses: d.responses.filter((_, j) => j !== i) })}>
              ✕
            </button>
          </div>
        ))}
        {d.responses.length === 0 && (
          <p className="small muted">e.g. Gelation temperature (°C), Viscosity (cP), Drug release at 6 h (%).</p>
        )}
      </div>

      <div className="row">
        <button type="button" className="primary" onClick={generate} disabled={k === 0}>
          {d.runs.length ? 'Rebuild run table' : 'Generate run table'}
        </button>
        {d.runs.length > 0 && (
          <>
            <button type="button" onClick={() => set({ order: randomOrder(d.runs.length) })}>
              🎲 Randomise order
            </button>
            {d.order && (
              <button type="button" className="ghost" onClick={() => set({ order: undefined })}>
                Standard order
              </button>
            )}
          </>
        )}
      </div>
      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
      {d.runs.length > 0 && <p className="small muted">{designSummary(d.type, k, d.runs, { alpha: d.alpha })}. Rebuilding keeps results you have already typed in.</p>}

      {d.runs.length > 0 && <RunsTable d={d} onChange={onChange} editable />}
    </div>
  );
}

function RunsTable({ d, onChange, editable }: { d: DesignValue; onChange?: (v: Update<DesignValue>) => void; editable?: boolean }) {
  const runs = orderedRuns(d);
  // built from the value held at this moment, not the one this render saw, so
  // typing quickly across the table cannot lose a result
  const setValue = (std: number, ri: number, s: string) =>
    onChange?.((prev) => {
      const base = prev && Array.isArray((prev as DesignValue).runs) ? (prev as DesignValue) : d;
      return {
        ...base,
        runs: base.runs.map((r) =>
          r.std === std ? { ...r, values: r.values.map((v, j) => (j === ri ? parseNum(s) : v)) } : r,
        ),
      };
    });
  return (
    <div className="table-wrap series-view">
      <table className="data">
        <thead>
          <tr>
            {d.order && <th>Order</th>}
            <th>Run</th>
            {d.factors.map((f) => (
              <th key={f.id}>
                {f.name}
                {f.unit ? ` (${f.unit})` : ''}
              </th>
            ))}
            {d.responses.map((r) => (
              <th key={r.id}>
                {r.name}
                {r.unit ? ` (${r.unit})` : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((r, idx) => (
            <tr key={r.std} className={r.kind === 'center' ? 'center-run' : ''}>
              {d.order && <td className="muted">{idx + 1}</td>}
              <td className="nowrap">
                {r.std}
                {r.kind === 'center' ? ' ·C' : r.kind === 'axial' ? ' ·★' : ''}
              </td>
              {d.factors.map((f, i) => {
                const a = actualValue(f, r.coded[i]);
                return (
                  <td key={f.id} className="nowrap">
                    {a === null ? <span className="muted">set levels</span> : fmt(a, 5)}
                    <span className="coded"> ({codedText(r.coded[i])})</span>
                  </td>
                );
              })}
              {d.responses.map((resp, i) =>
                editable ? (
                  <td key={resp.id}>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Run ${r.std} ${resp.name}`}
                      defaultValue={r.values[i] == null ? '' : String(r.values[i])}
                      onChange={(e) => setValue(r.std, i, e.target.value)}
                    />
                  </td>
                ) : (
                  <td key={resp.id} className="result">
                    {r.values[i] == null ? '' : fmt(r.values[i] as number)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DesignDisplay({ value }: { value: DesignValue | undefined }) {
  if (!value || (!value.factors.length && !value.runs.length)) return <span className="muted">—</span>;
  const done = value.runs.filter((r) => r.values.some((v) => typeof v === 'number')).length;
  return (
    <div>
      <p className="small muted">
        {value.factors.length ? designSummary(value.type, value.factors.length, value.runs, { alpha: value.alpha }) : 'No factors yet'}
        {value.runs.length ? ` · ${done} of ${value.runs.length} runs have results` : ''}
      </p>
      {value.factors.length > 0 && (
        <div className="table-wrap series-view" style={{ marginBottom: '0.75rem' }}>
          <table className="data">
            <thead>
              <tr>
                <th>Factor</th>
                <th>Low (−1)</th>
                <th>Centre (0)</th>
                <th>High (+1)</th>
              </tr>
            </thead>
            <tbody>
              {value.factors.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.name}
                    {f.unit ? ` (${f.unit})` : ''}
                  </td>
                  <td>{f.low ?? '–'}</td>
                  <td>{actualValue(f, 0) ?? '–'}</td>
                  <td>{f.high ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {value.runs.length > 0 && <RunsTable d={value} />}
    </div>
  );
}
