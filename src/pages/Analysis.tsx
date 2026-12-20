import { useMemo, useState } from 'react';
import { fitKinetics, profileToPoints, type KineticFit } from '../calc/kinetics';
import { seriesStats, type SeriesValue } from '../calc/series';
import { fmt } from '../calc/stats';
import { isDesign, type DesignValue } from '../calc/doe';
import {
  effectSizes,
  fitResponse,
  observedVsPredicted,
  optimize,
  reduceModel,
  type Goal,
  type ModelType,
  type ResponseGoal,
} from '../calc/rsm';
import { AnovaTable, Diagnostics } from '../ui/AnovaView';
import { RheologyBench } from './Rheology';
import { ContourPlot, SurfacePlot3D } from '../ui/SurfacePlots';
import { recordTitle, sortRecords } from '../core/records';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import { Empty } from '../ui/components';
import { href, useRoute } from '../ui/router';
import { useVault } from '../ui/store';
import { StatisticsBench } from './Statistics';

interface Holder {
  rec: Rec;
  schema: SectionSchema;
  field: FieldDef;
}

export function AnalysisPage() {
  const { query } = useRoute();
  const asked = query.get('tab');
  const [tab, setTab] = useState<'kinetics' | 'surface' | 'stats' | 'rheology'>(
    asked === 'surface'
      ? 'surface'
      : asked === 'stats'
        ? 'stats'
        : asked === 'rheology'
          ? 'rheology'
          : 'kinetics',
  );
  return (
    <div>
      <h1>Analysis</h1>
      <p className="muted">
        Everything here is worked out on this device with ordinary maths: straight-line fits and least squares. No AI, no
        internet.
      </p>
      <div className="row tabs">
        <button className={tab === 'kinetics' ? 'primary' : ''} onClick={() => setTab('kinetics')}>
          📉 Release kinetics
        </button>
        <button className={tab === 'surface' ? 'primary' : ''} onClick={() => setTab('surface')}>
          🧮 Response surface
        </button>
        <button className={tab === 'rheology' ? 'primary' : ''} onClick={() => setTab('rheology')}>
          🌊 Rheology
        </button>
        <button className={tab === 'stats' ? 'primary' : ''} onClick={() => setTab('stats')}>
          📐 Statistics
        </button>
      </div>
      {tab === 'kinetics' ? (
        <Kinetics />
      ) : tab === 'surface' ? (
        <Surface />
      ) : tab === 'rheology' ? (
        <RheologyBench />
      ) : (
        <StatisticsBench />
      )}
    </div>
  );
}

// ---------------- release kinetics ----------------

function Kinetics() {
  const v = useVault();
  const { query } = useRoute();
  const holders: Holder[] = [];
  for (const schema of v.schemas()) {
    const seriesFields = schema.fields.filter((f) => f.type === 'series');
    if (!seriesFields.length) continue;
    for (const rec of sortRecords(v.list(schema.id), schema)) {
      for (const field of seriesFields) {
        if (seriesStats(rec.data[field.id] as SeriesValue).length >= 3) holders.push({ rec, schema, field });
      }
    }
  }
  const [key, setKey] = useState(() => {
    const want = query.get('record');
    const found = want && holders.find((h) => h.rec.id === want);
    return found ? `${found.rec.id}|${found.field.id}` : holders.length ? `${holders[0].rec.id}|${holders[0].field.id}` : '';
  });
  const chosen = holders.find((h) => `${h.rec.id}|${h.field.id}` === key) ?? holders[0];
  const [limit, setLimit] = useState(60);
  const [shown, setShown] = useState<string | null>(null);

  const fits = useMemo(
    () => (chosen ? fitKinetics(profileToPoints(chosen.rec.data[chosen.field.id] as SeriesValue), { peppasLimit: limit }) : []),
    [chosen, limit],
  );
  if (!holders.length) {
    return (
      <Empty>
        No release profile to analyse yet.
        <br />
        <span className="small">
          Enter at least three time points in a measurement table, for example in{' '}
          <a href={href('s', 'eval-release')}>In vitro release</a>.
        </span>
      </Empty>
    );
  }
  const best = fits[0];
  const display = fits.find((f) => f.id === shown) ?? best;

  return (
    <div>
      <div className="card">
        <label className="field">
          <span className="lbl">Profile to analyse</span>
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            {holders.map((h) => (
              <option key={`${h.rec.id}|${h.field.id}`} value={`${h.rec.id}|${h.field.id}`}>
                {recordTitle(h.rec, h.schema)} – {h.field.label} ({h.schema.name})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Fit Korsmeyer-Peppas up to {limit} % released</span>
          <input type="range" min={30} max={100} step={5} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
          <span className="help">The usual choice is the first 60 % of release.</span>
        </label>
        {chosen && (
          <p className="small">
            <a href={href('s', chosen.rec.col, 'r', chosen.rec.id)}>Open this entry</a>
          </p>
        )}
      </div>

      {best && (
        <div className="card">
          <h2>Best fit: {best.name}</h2>
          <p>
            <span className="result">R² = {fmt(best.r2, 5)}</span> · {best.equation} · {best.kLabel} ={' '}
            <strong>{fmt(best.k, 4)}</strong>
            {best.exponent !== undefined && (
              <>
                {' '}
                · release exponent n = <strong>{fmt(best.exponent, 3)}</strong>
              </>
            )}
          </p>
          {best.note && <p className="small muted">{best.note}</p>}
        </div>
      )}

      <div className="card">
        <h2>All models</h2>
        <div className="table-wrap series-view">
          <table className="data">
            <thead>
              <tr>
                <th>Model</th>
                <th>R²</th>
                <th>Rate constant</th>
                <th>Slope</th>
                <th>Intercept</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {fits.map((f) => (
                <tr key={f.id} className={f === best ? 'center-run' : ''} onClick={() => setShown(f.id)} style={{ cursor: 'pointer' }}>
                  <td>
                    {f === best ? '★ ' : ''}
                    {f.name}
                    {f.exponent !== undefined ? ` (n = ${fmt(f.exponent, 3)})` : ''}
                  </td>
                  <td className="result">{fmt(f.r2, 5)}</td>
                  <td>
                    {f.kLabel} = {fmt(f.k, 4)}
                  </td>
                  <td>{fmt(f.slope, 4)}</td>
                  <td>{fmt(f.intercept, 4)}</td>
                  <td>{f.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">Tap a row to see its straight-line plot. The model with the highest R² is marked ★.</p>
      </div>

      {display && (
        <div className="card">
          <h2>{display.name} plot</h2>
          <p className="small muted">{display.axes}</p>
          <FitChart fit={display} />
          <p className="small">
            {display.equation} · {display.kLabel} = {fmt(display.k, 4)} · R² = {fmt(display.r2, 5)}
          </p>
          {display.note && <p className="small muted">{display.note}</p>}
        </div>
      )}
    </div>
  );
}

/** The transformed points with the fitted straight line through them. */
function FitChart({ fit }: { fit: KineticFit }) {
  const W = 320;
  const H = 180;
  const pad = { l: 38, r: 10, t: 10, b: 26 };
  const xs = fit.points.map((p) => p.x);
  const ys = fit.points.map((p) => p.y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys, fit.intercept + fit.slope * xMin);
  const yMax = Math.max(...ys, fit.intercept + fit.slope * xMax);
  const sx = (x: number) => pad.l + ((x - xMin) / (xMax - xMin || 1)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - ((y - yMin) / (yMax - yMin || 1)) * (H - pad.t - pad.b);
  const ticks = [0, 0.5, 1].map((f) => yMin + (yMax - yMin) * f);
  return (
    <svg className="series-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fit.name} straight-line plot`}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--border)" />
          <text x={pad.l - 4} y={sy(t) + 3} textAnchor="end" fontSize="8" fill="var(--muted)">
            {fmt(t, 3)}
          </text>
        </g>
      ))}
      <line
        x1={sx(xMin)}
        y1={sy(fit.intercept + fit.slope * xMin)}
        x2={sx(xMax)}
        y2={sy(fit.intercept + fit.slope * xMax)}
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      {fit.points.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="3" fill="var(--primary-strong)" />
      ))}
      <text x={(W + pad.l) / 2} y={H - 4} textAnchor="middle" fontSize="8" fill="var(--muted)">
        {fit.axes}
      </text>
    </svg>
  );
}

// ---------------- response surface ----------------

function Surface() {
  const v = useVault();
  const holders: Holder[] = [];
  for (const schema of v.schemas()) {
    const designFields = schema.fields.filter((f) => f.type === 'design');
    for (const rec of sortRecords(v.list(schema.id), schema)) {
      for (const field of designFields) {
        const d = rec.data[field.id];
        if (isDesign(d) && d.runs.some((r) => r.values.some((x) => typeof x === 'number'))) holders.push({ rec, schema, field });
      }
    }
  }
  const [key, setKey] = useState(() => (holders.length ? `${holders[0].rec.id}|${holders[0].field.id}` : ''));
  const chosen = holders.find((h) => `${h.rec.id}|${h.field.id}` === key) ?? holders[0];
  const design = chosen ? (chosen.rec.data[chosen.field.id] as DesignValue) : undefined;
  const [model, setModel] = useState<ModelType>('quadratic');
  const [reduced, setReduced] = useState(false);
  const [goals, setGoals] = useState<Record<number, ResponseGoal>>({});
  const [xIndex, setXIndex] = useState(0);
  const [yIndex, setYIndex] = useState(1);
  const [view, setView] = useState<'contour' | 'surface'>('contour');

  const fits = useMemo(() => {
    if (!design) return [];
    return design.responses
      .map((_, i) => (reduced ? reduceModel(design, i, model) : fitResponse(design, i, model)))
      .filter((f): f is NonNullable<typeof f> => !!f);
  }, [design, model, reduced]);

  const goalList: ResponseGoal[] = design ? design.responses.map((_, i) => goals[i] ?? { responseIndex: i, goal: 'none' }) : [];
  const best = useMemo(() => (design && fits.length ? optimize(design, fits, goalList) : null), [design, fits, goalList]);

  if (!holders.length) {
    return (
      <Empty>
        No design with results yet.
        <br />
        <span className="small">
          Create an <a href={href('s', 'design')}>experimental design</a>, generate its run table and type in at least a
          few results.
        </span>
      </Empty>
    );
  }

  return (
    <div>
      <div className="card">
        <label className="field">
          <span className="lbl">Design to analyse</span>
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            {holders.map((h) => (
              <option key={`${h.rec.id}|${h.field.id}`} value={`${h.rec.id}|${h.field.id}`}>
                {recordTitle(h.rec, h.schema)} ({h.schema.name})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Model</span>
          <select value={model} onChange={(e) => setModel(e.target.value as ModelType)}>
            <option value="linear">Linear (main effects only)</option>
            <option value="2fi">Linear + interactions</option>
            <option value="quadratic">Quadratic (full response surface)</option>
          </select>
          <span className="help">A quadratic model needs more runs with results than it has terms.</span>
        </label>
        <label className="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
          <span>
            Drop the terms that do not matter (p ≥ 0.05)
            <br />
            <span className="help">
              Fits the model again without the terms that fail the test, keeping main effects their squares and
              interactions still need. This is the reduced model a thesis usually reports.
            </span>
          </span>
        </label>
        {chosen && (
          <p className="small">
            <a href={href('s', chosen.rec.col, 'r', chosen.rec.id)}>Open this design</a>
          </p>
        )}
      </div>

      {fits.length === 0 && (
        <div className="card">
          <p className="muted">
            Not enough results yet for this model. Type in more run results, or choose a simpler model above.
          </p>
        </div>
      )}

      {design &&
        fits.map((fit) => {
          const rows = observedVsPredicted(design, fit);
          const effects = effectSizes(fit);
          return (
            <div className="card" key={fit.responseIndex}>
              <h2>
                {fit.responseName}
                {design.responses[fit.responseIndex]?.unit ? ` (${design.responses[fit.responseIndex].unit})` : ''}
              </h2>
              <p>
                <span className="result">R² = {fmt(fit.r2, 4)}</span> · adjusted R² = {fmt(fit.adjR2, 4)} · {fit.n} runs ·{' '}
                {fit.terms.length} terms
              </p>
              <p className="small equation">{fit.equation}</p>
              <p className="small muted">In coded levels (−1 = low, 0 = centre, +1 = high).</p>
              {fit.reducedFrom && fit.reducedFrom.length > 0 && (
                <p className="small muted">Terms dropped as not significant: {fit.reducedFrom.join(', ')}.</p>
              )}
              {fit.anova ? (
                <AnovaTable anova={fit.anova} unit={design.responses[fit.responseIndex]?.unit} />
              ) : (
                <p className="small muted">
                  Not enough runs left over to test the terms. Add more runs, or choose a simpler model.
                </p>
              )}
              {design.factors.length >= 2 && (
                <>
                  <h3>Response surface</h3>
                  <div className="row" style={{ gap: '0.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <label className="field" style={{ margin: 0 }}>
                      <span className="lbl">Across</span>
                      <select
                        aria-label="Factor on the horizontal axis"
                        value={xIndex}
                        onChange={(e) => {
                          const i = Number(e.target.value);
                          setXIndex(i);
                          if (i === yIndex) setYIndex(design.factors.findIndex((_, j) => j !== i));
                        }}
                      >
                        {design.factors.map((f, i) => (
                          <option key={f.id} value={i}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field" style={{ margin: 0 }}>
                      <span className="lbl">And</span>
                      <select
                        aria-label="Factor on the vertical axis"
                        value={yIndex}
                        onChange={(e) => {
                          const i = Number(e.target.value);
                          setYIndex(i);
                          if (i === xIndex) setXIndex(design.factors.findIndex((_, j) => j !== i));
                        }}
                      >
                        {design.factors.map((f, i) => (
                          <option key={f.id} value={i}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="tabs">
                      <button className={view === 'contour' ? 'primary' : ''} onClick={() => setView('contour')}>
                        Contour map
                      </button>
                      <button className={view === 'surface' ? 'primary' : ''} onClick={() => setView('surface')}>
                        3D surface
                      </button>
                    </div>
                  </div>
                  {view === 'contour' ? (
                    <ContourPlot
                      fit={fit}
                      factors={design.factors}
                      xIndex={xIndex}
                      yIndex={yIndex}
                      unit={design.responses[fit.responseIndex]?.unit}
                    />
                  ) : (
                    <SurfacePlot3D fit={fit} factors={design.factors} xIndex={xIndex} yIndex={yIndex} />
                  )}
                  {design.factors.length > 2 && (
                    <p className="small muted">
                      The other factors are held at their middle setting while you look at these two.
                    </p>
                  )}
                </>
              )}
              <Diagnostics fit={fit} />
              <h3>Which terms matter most</h3>
              <div className="table-wrap series-view">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Term</th>
                      <th>Coefficient</th>
                      <th>Share of the effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effects.map((e) => (
                      <tr key={e.label}>
                        <td>{e.label}</td>
                        <td className="result">{fmt(e.coefficient, 4)}</td>
                        <td>
                          <span className="bar" style={{ width: `${Math.max(2, e.share)}%` }} /> {fmt(e.share, 3)} %
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details>
                <summary className="small muted">Measured against predicted ({rows.length} runs)</summary>
                <div className="table-wrap series-view">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Run</th>
                        <th>Measured</th>
                        <th>Predicted</th>
                        <th>Difference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.std}>
                          <td>{r.std}</td>
                          <td>{fmt(r.observed)}</td>
                          <td>{fmt(r.predicted)}</td>
                          <td className={Math.abs(r.residual) > 3 * fit.rmse ? 'over' : ''}>{fmt(r.residual, 3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </div>
          );
        })}

      {design && fits.length > 0 && (
        <div className="card">
          <h2>🎯 Find the best combination</h2>
          <p className="small muted">Say what you want from each response, then read off the amounts.</p>
          {design.responses.map((r, i) => {
            const g = goals[i] ?? { responseIndex: i, goal: 'none' as Goal };
            const hasFit = fits.some((f) => f.responseIndex === i);
            return (
              <div className="row goal-row" key={r.id}>
                <span className="grow">
                  {r.name}
                  {r.unit ? ` (${r.unit})` : ''}
                  {!hasFit && <span className="small muted"> – no model yet</span>}
                </span>
                <select
                  aria-label={`Goal for ${r.name}`}
                  style={{ width: 'auto' }}
                  value={g.goal}
                  disabled={!hasFit}
                  onChange={(e) => setGoals({ ...goals, [i]: { ...g, goal: e.target.value as Goal } })}
                >
                  <option value="none">Ignore</option>
                  <option value="max">Maximise</option>
                  <option value="min">Minimise</option>
                  <option value="target">Aim at…</option>
                </select>
                {g.goal === 'target' && (
                  <input
                    style={{ width: '6rem' }}
                    type="text"
                    inputMode="decimal"
                    aria-label={`Target for ${r.name}`}
                    value={g.target ?? ''}
                    onChange={(e) => setGoals({ ...goals, [i]: { ...g, target: Number(e.target.value) } })}
                  />
                )}
              </div>
            );
          })}
          {best ? (
            <div className="banner info" style={{ marginTop: '1rem' }}>
              <div>
                <strong>Suggested formulation</strong>
                <ul className="small" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
                  {design.factors.map((f, i) => (
                    <li key={f.id}>
                      {f.name}: <strong>{best.actual[i] === null ? `coded ${fmt(best.coded[i], 3)}` : fmt(best.actual[i] as number, 4)}</strong>
                      {f.unit ? ` ${f.unit}` : ''} <span className="muted">(coded {fmt(best.coded[i], 2)})</span>
                    </li>
                  ))}
                </ul>
                <p className="small" style={{ margin: '0.5rem 0 0' }}>
                  Predicted:{' '}
                  {best.predicted.map((p) => `${p.name} = ${fmt(p.value, 4)}`).join(' · ')} · overall desirability{' '}
                  {fmt(best.desirability, 3)}
                </p>
                <p className="small muted" style={{ margin: '0.35rem 0 0' }}>
                  A prediction from your own data, not a measurement. Prepare this batch and check it.
                </p>
              </div>
            </div>
          ) : (
            <p className="small muted">Choose a goal for at least one response.</p>
          )}
        </div>
      )}
    </div>
  );
}
