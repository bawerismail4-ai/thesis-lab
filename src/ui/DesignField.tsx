import { useMemo, useState } from 'react';
import {
  actualValue,
  designSummary,
  emptyDesign,
  isMixtureDesign,
  mixtureRow,
  mixtureTotal,
  optionsOf,
  orderedRuns,
  randomOrder,
  regenerateRuns,
  resolveAlpha,
  type DesignType,
  type DesignValue,
  type Factor,
} from '../calc/doe';
import { checkBounds, outOfBounds } from '../calc/mixture';
import { aliasStructure, fractionChoices, generatorsFor, LETTERS, PB_SIZES, pbNote, pbSizeFor, resolutionMeaning, ROMAN, word } from '../calc/screening';
import { fmt } from '../calc/stats';
import { newId } from '../core/id';
import { applyRanges, designSpace, factorsFor } from '../core/designSpace';
import { screensIn } from '../core/observers';
import { toast, useVault } from './store';
import type { FieldDef, Update } from '../core/types';
import { parseNum } from './fields';

const TYPES: { id: DesignType; name: string; group: string; hint: string }[] = [
  { id: 'bb', name: 'Box-Behnken', group: 'Optimisation (find the best settings)', hint: '3–5 factors, 3 levels each, no extreme corner runs. Good for formulation work.' },
  { id: 'ccd', name: 'Central composite', group: 'Optimisation (find the best settings)', hint: '2–5 factors, with star points outside the range for curvature.' },
  { id: 'factorial', name: 'Full factorial', group: 'Screening (find the factors that matter)', hint: '2–6 factors at 2 levels, every combination. Nothing is confounded, but the runs double with each factor.' },
  {
    id: 'fractional',
    name: 'Fractional factorial',
    group: 'Screening (find the factors that matter)',
    hint: '3–8 factors in half, a quarter or an eighth of the runs. Effects are confounded in a known way — the alias table below says exactly how.',
  },
  {
    id: 'pb',
    name: 'Plackett-Burman',
    group: 'Screening (find the factors that matter)',
    hint: 'Up to 11, 19 or 23 factors in 12, 20 or 24 runs. The cheapest way to ask “which of these matter at all?”, and it tells you nothing about interactions.',
  },
  {
    id: 'lattice',
    name: 'Simplex lattice',
    group: 'Mixture (the components add up to the whole)',
    hint: 'For a formulation where the components are proportions of one batch, so raising one lowers another. Points on the edges of the simplex, plus the centre.',
  },
  {
    id: 'centroid',
    name: 'Simplex centroid',
    group: 'Mixture (the components add up to the whole)',
    hint: 'Every equal blend: each component alone, every pair 50:50, every triple in thirds, and so on. 2^q − 1 blends.',
  },
];

const GROUPS = [...new Set(TYPES.map((t) => t.group))];

/** The most factors each kind of design can take here. */
function maxFactors(type: DesignType): number {
  if (type === 'pb') return 23;
  if (type === 'fractional') return 8;
  if (type === 'centroid') return 6;
  if (type === 'lattice') return 8;
  return 6;
}

/** Half, a quarter, an eighth… in words, which is how a methods section says it. */
function fractionName(p: number): string {
  const names = ['', 'Half', 'Quarter', 'Eighth', 'Sixteenth', 'Thirty-second', 'Sixty-fourth'];
  return names[p] ?? `1/${2 ** p}`;
}

const codedText = (c: number) => (Number.isInteger(c) ? String(c) : c.toFixed(3));

function newFactor(n: number): Factor {
  return { id: 'f' + newId().slice(0, 6), name: `X${n}`, unit: '', low: null, high: null };
}

export function DesignInput({ value, onChange }: { field: FieldDef; value: DesignValue | undefined; onChange: (v: Update<DesignValue>) => void }) {
  const d: DesignValue = value && Array.isArray(value.factors) ? value : emptyDesign();
  // What the screening tables have earned. Offered, never applied by itself:
  // the student accepts it, and then owns it.
  const vault = useVault();
  const space = useMemo(() => designSpace(screensIn(vault)), [vault]);
  const offers = useMemo(() => factorsFor(space), [space]);
  const impossible = space.filter((f) => f.impossible);
  const useScreened = () => {
    const result = applyRanges<Factor>(d.factors, offers, maxFactors(d.type), (o) => ({
      id: newId(),
      name: o.name,
      ...(o.unit ? { unit: o.unit } : {}),
      low: o.low,
      high: o.high,
      center: o.center,
    }));
    set({ factors: result.factors });
    toast(
      result.updated + result.added === 0
        ? 'Nothing to take: the screening has not fixed a range yet.'
        : 'The ranges came from your screening tables. Check them before you build the design.',
    );
  };
  const [error, setError] = useState('');
  const set = (patch: Partial<DesignValue>) => onChange({ ...d, ...patch });
  const k = d.factors.length;
  const mix = isMixtureDesign(d.type);
  const choices = d.type === 'fractional' && k >= 3 && k <= 8 ? fractionChoices(k) : [];
  const total = mixtureTotal(d);
  const unit = d.totalUnit?.trim() || (total === 100 ? '%' : '');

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
            {GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {TYPES.filter((t) => t.group === g).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <span className="help">{TYPES.find((t) => t.id === d.type)?.hint}</span>
        </label>
        <label className="field">
          <span className="lbl">{mix ? 'Extra centroid repeats' : 'Centre runs (repeats of the middle point)'}</span>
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
      {d.type === 'fractional' && (
        <label className="field">
          <span className="lbl">How much of the full factorial to run</span>
          {choices.length ? (
            <select value={String(d.fraction ?? choices[choices.length - 1].p)} onChange={(e) => set({ fraction: Number(e.target.value) })}>
              {choices.map((c) => (
                <option key={c.p} value={c.p}>
                  {fractionName(c.p)} – {c.runs} runs, resolution {ROMAN[c.resolution] ?? c.resolution}
                </option>
              ))}
            </select>
          ) : (
            <span className="help">Add 3 to 8 factors first.</span>
          )}
          <span className="help">A higher resolution confounds less. Pick the highest you can afford the runs for.</span>
        </label>
      )}
      {d.type === 'pb' && (
        <label className="field">
          <span className="lbl">How many runs</span>
          <select value={String(d.pbRuns ?? pbSizeFor(k) ?? 12)} onChange={(e) => set({ pbRuns: Number(e.target.value) })}>
            {PB_SIZES.filter((n) => n - 1 >= Math.max(2, k)).map((n) => (
              <option key={n} value={n}>
                {n} runs – up to {n - 1} factors
              </option>
            ))}
          </select>
          <span className="help">Any columns you do not use become dummy factors, and the spread of their estimates is your error estimate.</span>
        </label>
      )}
      {mix && (
        <div className="grid two">
          {d.type === 'lattice' && (
            <label className="field">
              <span className="lbl">Degree of the lattice (m)</span>
              <select value={String(d.degree ?? 2)} onChange={(e) => set({ degree: Number(e.target.value) })}>
                <option value="1">1 – the pure components only</option>
                <option value="2">2 – adds the 50:50 blends (fits a quadratic)</option>
                <option value="3">3 – adds the thirds (fits a special cubic)</option>
                <option value="4">4 – adds the quarters</option>
              </select>
              <span className="help">{'{q, m}: every blend whose parts are whole multiples of 1/m. The overall centroid is always added.'}</span>
            </label>
          )}
          <label className="field">
            <span className="lbl">Batch size the components add up to</span>
            <div className="row">
              <input
                type="text"
                inputMode="decimal"
                aria-label="Mixture total"
                style={{ flex: 2 }}
                defaultValue={String(mixtureTotal(d))}
                onChange={(e) => set({ total: parseNum(e.target.value) ?? 100 })}
              />
              <input
                type="text"
                aria-label="Mixture total unit"
                style={{ flex: 1 }}
                placeholder="g"
                value={d.totalUnit ?? ''}
                onChange={(e) => set({ totalUnit: e.target.value })}
              />
            </div>
            <span className="help">100 with no unit means the components are read as per cent of the batch.</span>
          </label>
          <label className="field check">
            <input type="checkbox" checked={!!d.axial} onChange={(e) => set({ axial: e.target.checked })} />
            <span>Add the axial check blends</span>
            <span className="help">
              One extra blend per component, inside the simplex rather than on its edges. They are where a model fitted to the edges is least tested,
              so they are what lets you check the fit rather than just report it.
            </span>
          </label>
        </div>
      )}

      <div>
        <div className="spread">
          <h3>{mix ? 'Components (what the batch is made of)' : 'Factors (what you change)'}</h3>
          <button type="button" onClick={() => set({ factors: [...d.factors, newFactor(k + 1)] })} disabled={k >= maxFactors(d.type)}>
            + {mix ? 'Component' : 'Factor'}
          </button>
        </div>
        {offers.length > 0 && (
          <div className="rule-box set">
            <p className="small">
              Your screening has already fixed {offers.length === 1 ? 'a range' : 'ranges'} by experiment:{' '}
              {offers.map((o, i) => (
                <span key={o.id}>
                  {i > 0 ? '; ' : ''}
                  <strong>
                    {o.name} {fmt(o.low)} to {fmt(o.high)}
                    {o.unit ? ` ${o.unit}` : ''}
                  </strong>
                </span>
              ))}
              . Taking {offers.length === 1 ? 'it' : 'them'} from the table rather than retyping is how the range in
              the thesis stays the range in the notebook.
            </p>
            <button type="button" onClick={useScreened}>
              Use the {offers.length === 1 ? 'range' : 'ranges'} my screening found
            </button>
          </div>
        )}
        {impossible.length > 0 && (
          <p className="warn-text small">
            {impossible.map((f) => f.line).join(' ')} Nothing is offered for{' '}
            {impossible.length === 1 ? 'that factor' : 'those factors'}, because a design cannot be built inside a
            window that does not exist.
          </p>
        )}
        {k === 0 ? (
          <p className="small muted">
            {mix
              ? `Add the components of the batch, e.g. gellan gum, DDM and water. Give each one the least you would ever put in; leave it at 0 if it may be left out altogether.`
              : 'Add the ingredients or settings you will vary, e.g. gellan gum from 0.3 to 0.6 %.'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data comp-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Unit</th>
                  <th>{mix ? `Least (${unit || 'of the batch'})` : 'Low (−1)'}</th>
                  {!mix && <th>Centre (0)</th>}
                  <th>{mix ? `Most (optional)` : 'High (+1)'}</th>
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
                    {!mix && <td>{numInput(`Factor ${i + 1} centre`, f.center, (n) => setFactor(i, { center: n }))}</td>}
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
        <p className="small muted">
          {mix
            ? `“Least” is the lower bound: the design is built in the smaller triangle left above those bounds and mapped back, so every blend respects them. “Most” is only checked, not designed around.`
            : 'Leave “Centre” empty to use the midpoint of low and high.'}
        </p>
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
        {mix && <BoundsNote d={d} />}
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
      {d.runs.length > 0 && (
        <p className="small muted">{designSummary(d.type, k, d.runs, optionsOf(d))}. Rebuilding keeps results you have already typed in.</p>
      )}

      {d.runs.length > 0 && <RunsTable d={d} onChange={onChange} editable />}
      <DesignNotes d={d} />
    </div>
  );
}

function RunsTable({ d, onChange, editable }: { d: DesignValue; onChange?: (v: Update<DesignValue>) => void; editable?: boolean }) {
  const runs = orderedRuns(d);
  const mix = isMixtureDesign(d.type);
  const total = mixtureTotal(d);
  const unit = d.totalUnit?.trim() || (total === 100 ? '%' : '');
  const broken = mix ? new Set(outOfBounds(runs.map((r) => mixtureRow(d, r).map((x) => x / (total || 1))), boundsOf(d))) : new Set<number>();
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
                {mix ? (unit ? ` (${unit})` : '') : f.unit ? ` (${f.unit})` : ''}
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
          {runs.map((r, idx) => {
            const amounts = mix ? mixtureRow(d, r) : null;
            return (
            <tr key={r.std} className={r.kind === 'center' || r.kind === 'centroid' ? 'center-run' : ''}>
              {d.order && <td className="muted">{idx + 1}</td>}
              <td className="nowrap">
                {r.std}
                {r.kind === 'center' ? ' ·C' : r.kind === 'axial' ? ' ·★' : r.kind === 'centroid' ? ' ·centroid' : r.kind === 'check' ? ' ·check' : ''}
                {broken.has(idx) ? <span title="This blend is above a “most” bound you set."> ⚠</span> : null}
              </td>
              {d.factors.map((f, i) => {
                if (amounts) {
                  // The real share of the batch, not the pseudo-component: a
                  // component sitting on its lower bound is a small part of the
                  // batch, not zero, and the table should say so.
                  return (
                    <td key={f.id} className="nowrap">
                      {fmt(amounts[i], 5)}
                      {unit === '%' ? null : <span className="coded"> ({((amounts[i] / (total || 1)) * 100).toFixed(1)} %)</span>}
                    </td>
                  );
                }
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
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The bounds as the mixture maths wants them: fractions of the whole batch. */
function boundsOf(d: DesignValue) {
  const total = mixtureTotal(d) || 100;
  return {
    low: d.factors.map((f) => (typeof f.low === 'number' && Number.isFinite(f.low) ? f.low / total : 0)),
    high: d.factors.map((f) => (typeof f.high === 'number' && Number.isFinite(f.high) ? f.high / total : null)),
  };
}

function BoundsNote({ d }: { d: DesignValue }) {
  if (!d.factors.length) return null;
  const bounds = boundsOf(d);
  const check = checkBounds(bounds, d.factors.map((f) => f.name));
  const unit = d.totalUnit?.trim() || (mixtureTotal(d) === 100 ? '%' : '');
  if (!check.ok) {
    return (
      <div className="banner warn">
        {check.problems.map((p) => (
          <p key={p} className="small">
            {p}
          </p>
        ))}
      </div>
    );
  }
  return (
    <p className="small muted">
      The lower bounds use up {fmt((1 - check.span) * mixtureTotal(d), 4)} {unit} of the batch, leaving{' '}
      {fmt(check.span * mixtureTotal(d), 4)} {unit} to move between the components.
    </p>
  );
}

/** What the design confounds, or what a mixture design is really asking. */
function DesignNotes({ d }: { d: DesignValue }) {
  const k = d.factors.length;
  if (!k) return null;
  if (d.type === 'fractional') {
    const gens = generatorsFor(k, d.fraction ?? 1);
    if (!gens) return null;
    const chains = aliasStructure(k, gens);
    const resolution = Math.min(...chains.filter((c) => c.with.length).map((c) => c.effect.length + Math.min(...c.with.map((w) => w.length))));
    return (
      <details className="card">
        <summary>What this design cannot tell apart ({chains.filter((c) => c.troubling).length} tangled effects)</summary>
        <p className="small">{resolutionMeaning(Number.isFinite(resolution) ? resolution : 0)}</p>
        <p className="small muted">
          Generators: {gens.map((g) => `${word([g.factor])} = ${word(g.from)}`).join(', ')}. Every effect below is measured together with the ones
          beside it; you cannot separate them without more runs.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>You measure</th>
                <th>You are really measuring</th>
              </tr>
            </thead>
            <tbody>
              {chains.map((c) => (
                <tr key={c.effect} className={c.troubling ? 'center-run' : undefined}>
                  <td className="nowrap">{nameEffect(c.effect, d)}</td>
                  <td>{[c.effect, ...c.with].map((e) => nameEffect(e, d)).join('  +  ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">A row is marked when what it is tangled with is a main effect or a two-factor interaction, which are the ones you would want to report.</p>
      </details>
    );
  }
  if (d.type === 'pb') {
    return <p className="small muted">{pbNote(k, d.pbRuns ?? pbSizeFor(k) ?? 12)}</p>;
  }
  if (isMixtureDesign(d.type)) {
    return (
      <p className="small muted">
        The components are proportions of one batch, so they are not independent: raise one and another has to come down. That is why the model has no
        constant — each component’s coefficient is the predicted response for that component on its own, and a coefficient on a pair says whether the
        two together beat the straight line between them.
      </p>
    );
  }
  return null;
}

/** Turn "AB" back into the factor names, so the alias table reads in English. */
function nameEffect(effect: string, d: DesignValue): string {
  return [...effect]
    .map((ch) => d.factors[LETTERS.indexOf(ch)]?.name ?? ch)
    .join(' × ');
}

export function DesignDisplay({ value }: { value: DesignValue | undefined }) {
  if (!value || (!value.factors.length && !value.runs.length)) return <span className="muted">—</span>;
  const done = value.runs.filter((r) => r.values.some((v) => typeof v === 'number')).length;
  const mix = isMixtureDesign(value.type);
  const unit = value.totalUnit?.trim() || (mixtureTotal(value) === 100 ? '%' : '');
  return (
    <div>
      <p className="small muted">
        {value.factors.length ? designSummary(value.type, value.factors.length, value.runs, optionsOf(value)) : 'No factors yet'}
        {value.runs.length ? ` · ${done} of ${value.runs.length} runs have results` : ''}
      </p>
      {value.factors.length > 0 && (
        <div className="table-wrap series-view" style={{ marginBottom: '0.75rem' }}>
          <table className="data">
            <thead>
              <tr>
                <th>{mix ? 'Component' : 'Factor'}</th>
                <th>{mix ? `Least (${unit || 'of the batch'})` : 'Low (−1)'}</th>
                {!mix && <th>Centre (0)</th>}
                <th>{mix ? 'Most' : 'High (+1)'}</th>
              </tr>
            </thead>
            <tbody>
              {value.factors.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.name}
                    {!mix && f.unit ? ` (${f.unit})` : ''}
                  </td>
                  <td>{f.low ?? '–'}</td>
                  {!mix && <td>{actualValue(f, 0) ?? '–'}</td>}
                  <td>{f.high ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {value.runs.length > 0 && <RunsTable d={value} />}
      <DesignNotes d={value} />
    </div>
  );
}
