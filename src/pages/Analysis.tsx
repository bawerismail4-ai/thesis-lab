import { useMemo, useState } from 'react';
import { fitKinetics, profileToPoints, type KineticFit } from '../calc/kinetics';
import { seriesStats, type SeriesValue } from '../calc/series';
import { fmt } from '../calc/stats';
import { isDesign, isMixtureDesign, isScreeningDesign, mixtureRow, mixtureTotal, type DesignValue } from '../calc/doe';
import { designUnitNotes, unitSummary } from '../calc/designUnits';
import {
  effectSizes,
  fitResponse,
  isMixtureModel,
  MODEL_NAMES,
  observedVsPredicted,
  optimize,
  reduceModel,
  type Goal,
  type ModelType,
  type ResponseGoal,
} from '../calc/rsm';
import { designAnalysis, fromKinetics } from '../calc/analyses';
import { blendingReading } from '../calc/mixture';
import { CrossCheckButton } from '../ui/CrossCheck';
import { AnovaTable, Diagnostics } from '../ui/AnovaView';
import { StatReportBox } from '../ui/StatReportBox';
import { RheologyBench } from './Rheology';
import { ContourPlot, SurfacePlot3D, TernaryPlot } from '../ui/SurfacePlots';
import { recordTitle, sortRecords } from '../core/records';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import { Empty } from '../ui/components';
import { href, useRoute } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { confirmBatch, confirmText } from '../calc/confirm';
import { WeighSheetCalc } from './WeighSheet';
import { ValidationBench } from './Validation';
import { MicroBench } from './Micro';
import { StatisticsBench } from './Statistics';
import { useRemembered } from '../core/remember';

interface Holder {
  rec: Rec;
  schema: SectionSchema;
  field: FieldDef;
}

export function AnalysisPage() {
  const { query } = useRoute();
  const asked = query.get('tab');
  const TABS = ['kinetics', 'surface', 'stats', 'rheology', 'validation', 'micro'] as const;
  type Tab = (typeof TABS)[number];
  const fromLink = (TABS as readonly string[]).includes(asked ?? '') ? (asked as Tab) : null;
  const [tab, setTab] = useRemembered<Tab>('analysis.tab', 'kinetics', {
    valid: (k) => (TABS as readonly string[]).includes(k as string),
    override: fromLink,
  });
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
          Statistics
        </button>
        <button className={tab === 'validation' ? 'primary' : ''} onClick={() => setTab('validation')}>
          🔬 Method validation
        </button>
        <button className={tab === 'micro' ? 'primary' : ''} onClick={() => setTab('micro')}>
          🦠 Microbiology
        </button>
      </div>
      {tab === 'kinetics' ? (
        <Kinetics />
      ) : tab === 'surface' ? (
        <Surface />
      ) : tab === 'rheology' ? (
        <RheologyBench />
      ) : tab === 'validation' ? (
        <ValidationBench />
      ) : tab === 'micro' ? (
        <MicroBench />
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
          <CrossCheckButton
            analysis={fromKinetics(
              `${display.name} fit${chosen ? ` \u2014 ${recordTitle(chosen.rec, chosen.schema)}` : ''}`,
              display.points.map((pt) => pt.x),
              display.points.map((pt) => pt.y),
              display,
              axisNames(display.axes),
            )}
          />
        </div>
      )}
    </div>
  );
}

/**
 * The model’s own description of its plot, e.g. “ln(100 − Q) against time”,
 * split into the two axis names the other program will need.
 */
function axisNames(axes: string): [string, string] {
  const m = axes.split(/\s+against\s+|\s+vs\.?\s+/i);
  return m.length >= 2 ? [m[1].trim(), m[0].trim()] : ['x', 'y'];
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
  // What was measured on the batch made at the predicted optimum, as typed.
  // Seeded from whatever was saved on the design, so it survives a reload.
  const [confirmRaw, setConfirmRaw] = useState<Record<number, string>>({});
  const [confirmKey, setConfirmKey] = useState('');

  // When the chosen design changes, load its saved confirmation into the boxes.
  const designKey = chosen ? `${chosen.rec.id}|${chosen.field.id}` : '';
  if (designKey !== confirmKey) {
    setConfirmKey(designKey);
    const saved = design?.confirm?.measured ?? {};
    const seeded: Record<number, string> = {};
    for (const [k, list] of Object.entries(saved)) {
      if (Array.isArray(list) && list.length) seeded[Number(k)] = list.join(' ');
    }
    setConfirmRaw(seeded);
  }

  /** Numbers out of what was typed; anything that is not one is ignored. */
  const parsed = (text: string): number[] =>
    text
      .split(/[\s,;]+/)
      .filter((t) => t.trim() !== '')
      .map((t) => Number(t))
      .filter((n) => Number.isFinite(n));
  const [xIndex, setXIndex] = useState(0);
  const [yIndex, setYIndex] = useState(1);
  const [view, setView] = useRemembered<'contour' | 'surface'>('analysis.surfaceView', 'contour', {
    valid: (k) => k === 'contour' || k === 'surface',
  });
  const [corner, setCorner] = useState<[number, number, number]>([0, 1, 2]);

  const mix = design ? isMixtureDesign(design.type) : false;
  // A mixture needs a Scheffé model and an ordinary design needs a polynomial
  // one, so switching between designs never leaves the wrong model selected.
  const effModel: ModelType = mix
    ? isMixtureModel(model)
      ? model
      : 'mix-quadratic'
    : isMixtureModel(model)
      ? 'quadratic'
      : model;

  const fits = useMemo(() => {
    if (!design) return [];
    return design.responses
      .map((_, i) => (reduced ? reduceModel(design, i, effModel) : fitResponse(design, i, effModel)))
      .filter((f): f is NonNullable<typeof f> => !!f);
  }, [design, effModel, reduced]);

  const goalList: ResponseGoal[] = design ? design.responses.map((_, i) => goals[i] ?? { responseIndex: i, goal: 'none' }) : [];
  const best = useMemo(() => (design && fits.length ? optimize(design, fits, goalList) : null), [design, fits, goalList]);

  // The confirmation batch, judged against each model's own prediction
  // interval. Numbers are read out of what was typed; anything that is not a
  // number is ignored rather than counted as a zero.
  // The point the batch was actually made at. A saved confirmation is judged
  // for ever at its own settings, not at whatever optimum the goals currently
  // suggest: change a goal next week and the batch you made last week was
  // still made where it was made.
  const confirmPoint = useMemo(
    () => design?.confirm?.coded ?? best?.coded ?? null,
    [design, best],
  );

  const confirmation = useMemo(() => {
    if (!design || !confirmPoint || !fits.length) return null;
    const measured: Record<number, number[]> = {};
    const units: Record<number, string | undefined> = {};
    design.responses.forEach((r, i) => {
      units[i] = r.unit;
      measured[i] = parsed(confirmRaw[i] ?? '');
    });
    return confirmBatch(fits, confirmPoint, measured, units);
  }, [design, confirmPoint, fits, confirmRaw]);

  /** Write the confirmation onto the design, so it is saved with the entry. */
  const saveConfirmation = async () => {
    if (!chosen || !design || !confirmPoint) return;
    const measured: Record<number, number[]> = {};
    design.responses.forEach((_, i) => {
      const nums = parsed(confirmRaw[i] ?? '');
      if (nums.length) measured[i] = nums;
    });
    const settings = best
      ? design.factors
          .map(
            (f, i) =>
              `${f.name} ${best.actual[i] === null ? `coded ${fmt(best.coded[i], 3)}` : fmt(best.actual[i] as number, 4)}${f.unit ? ` ${f.unit}` : ''}`,
          )
          .join(', ')
      : design.confirm?.settings;
    const next: DesignValue = {
      ...design,
      confirm: { coded: confirmPoint, settings, measured, at: Date.now(), model, reduced },
    };
    await v.apply(
      [{ put: { ...chosen.rec, data: { ...chosen.rec.data, [chosen.field.id]: next }, updatedAt: Date.now() } }],
      'Confirmation batch recorded',
    );
    toast('Saved onto the entry, so it is in the backup and the report.', { undo: true });
  };

  const copyConfirmation = async () => {
    if (!confirmation || !design) return;
    const settings =
      (best
        ? design.factors
            .map((f, i) => `${f.name} ${best.actual[i] === null ? `coded ${fmt(best.coded[i], 3)}` : fmt(best.actual[i] as number, 4)}${f.unit ? ` ${f.unit}` : ''}`)
            .join(', ')
        : design.confirm?.settings) ?? '';
    try {
      await navigator.clipboard.writeText(confirmText(confirmation, settings));
      toast('The confirmation paragraph is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };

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
          <select aria-label="Model to fit" value={effModel} onChange={(e) => setModel(e.target.value as ModelType)}>
            {mix ? (
              <>
                <option value="mix-linear">Scheffé linear (each component on its own)</option>
                <option value="mix-quadratic">Scheffé quadratic (adds every pair)</option>
                <option value="mix-cubic">Scheffé special cubic (adds every triple)</option>
              </>
            ) : (
              <>
                <option value="linear">Linear (main effects only)</option>
                <option value="2fi">Linear + interactions</option>
                <option value="quadratic">Quadratic (full response surface)</option>
              </>
            )}
          </select>
          <span className="help">
            {mix
              ? 'A mixture model has no constant: each component’s coefficient is the predicted response for that component on its own.'
              : 'A quadratic model needs more runs with results than it has terms.'}
          </span>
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
        {design && isScreeningDesign(design.type) && (
          <p className="small muted">
            This is a screening design: it is built to find out which factors matter, not to find the best settings. Read the size of each effect
            here, then take the two or three that matter into a Box-Behnken or central composite design to optimise them.
          </p>
        )}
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

      {design && <DesignUnits design={design} />}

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
              <p className="small muted">
                {mix
                  ? 'In proportions of the batch, which add up to one. There is no constant: a single component’s coefficient is the response predicted for that component on its own.'
                  : 'In coded levels (−1 = low, 0 = centre, +1 = high).'}
              </p>
              {fit.reducedFrom && fit.reducedFrom.length > 0 && (
                <p className="small muted">Terms dropped as not significant: {fit.reducedFrom.join(', ')}.</p>
              )}
              {fit.anova ? (
                <>
                  <AnovaTable anova={fit.anova} unit={design.responses[fit.responseIndex]?.unit} />
                  <StatReportBox
                    test={`${MODEL_NAMES[fit.modelType] ?? fit.modelType} model fitted by least squares, with analysis of variance`}
                    kind="model"
                    samples={[{ label: 'Runs used', values: fit.residuals }]}
                    residuals={fit.residuals}
                    extras={[`Lack of fit: ${fit.anova.lackOfFit.note}`]}
                  />
                  <CrossCheckButton analysis={designAnalysis(design, fit)} />
                </>
              ) : (
                <p className="small muted">
                  Not enough runs left over to test the terms. Add more runs, or choose a simpler model.
                </p>
              )}
              {mix && design.factors.length >= 3 && (
                <>
                  <h3>The mixture triangle</h3>
                  {design.factors.length > 3 && (
                    <div className="row" style={{ gap: '0.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                      {[0, 1, 2].map((slot) => (
                        <label className="field" style={{ margin: 0 }} key={slot}>
                          <span className="lbl">{slot === 0 ? 'Top corner' : slot === 1 ? 'Bottom left' : 'Bottom right'}</span>
                          <select
                            aria-label={`Component at corner ${slot + 1}`}
                            value={corner[slot]}
                            onChange={(e) => {
                              const i = Number(e.target.value);
                              const next: [number, number, number] = [...corner] as [number, number, number];
                              const clash = next.indexOf(i);
                              if (clash >= 0) next[clash] = next[slot];
                              next[slot] = i;
                              setCorner(next);
                            }}
                          >
                            {design.factors.map((f, i) => (
                              <option key={f.id} value={i}>
                                {f.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  )}
                  <TernaryPlot
                    fit={fit}
                    factors={design.factors}
                    idx={corner.map((i) => Math.min(i, design.factors.length - 1)) as [number, number, number]}
                    unit={design.responses[fit.responseIndex]?.unit}
                    total={mixtureTotal(design)}
                    totalUnit={design.totalUnit}
                    points={design.runs
                      .filter((r) => typeof r.values[fit.responseIndex] === 'number')
                      .map((r) => ({
                        blend: corner.map((i) => r.coded[i] ?? 0) as [number, number, number],
                        label: `Blend ${r.std}: ${design.factors
                          .map((f, i) => `${f.name} ${fmt(mixtureRow(design, r)[i], 3)}`)
                          .join(', ')}`,
                      }))}
                  />
                  <p className="small muted">
                    Each corner is that component at the most the bounds allow, each edge is a blend of two with none of the third, and the middle is
                    all three together. The circles are the blends you ran; the ring is the best blend the model predicts.
                    {design.factors.length > 3
                      ? ' The components not on show are held at equal shares of the batch, so the corners are not pure.'
                      : ''}
                  </p>
                </>
              )}
              {!mix && design.factors.length >= 2 && (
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
              <h3>{mix ? 'What each component and each blend does' : 'Which terms matter most'}</h3>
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
              {mix && (
                <ul className="small" style={{ paddingLeft: '1.1rem' }}>
                  {effects.map((e) => (
                    <li key={e.label} style={{ marginBottom: '0.3rem' }}>
                      {blendingReading(e.label, e.coefficient, e.label.includes('×'))}
                    </li>
                  ))}
                </ul>
              )}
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
          <h2>🎯 Find the best {mix ? 'blend' : 'combination'}</h2>
          <p className="small muted">
            {mix
              ? 'Say what you want from each response and the search walks the whole triangle, keeping the parts adding up to the batch.'
              : 'Say what you want from each response, then read off the amounts.'}
          </p>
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
                      {mix ? (design.totalUnit ? ` ${design.totalUnit}` : mixtureTotal(design) === 100 ? ' %' : '') : f.unit ? ` ${f.unit}` : ''}{' '}
                      <span className="muted">
                        {mix ? `(${fmt(best.coded[i] * 100, 3)} % of the batch)` : `(coded ${fmt(best.coded[i], 2)})`}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="small" style={{ margin: '0.5rem 0 0' }}>
                  Predicted:{' '}
                  {best.predicted.map((p) => `${p.name} = ${fmt(p.value, 4)}`).join(' · ')} · overall desirability{' '}
                  {fmt(best.desirability, 3)}
                </p>
                <p className="small muted" style={{ margin: '0.35rem 0 0' }}>
                  A prediction from your own data, not a measurement. Prepare this batch and check it below.
                </p>
              </div>
            </div>
          ) : null}
          {best && (
            <details style={{ marginTop: '0.75rem' }}>
              <summary>Weigh this batch</summary>
              <p className="small muted">
                The settings above are concentrations. This turns them into what goes on the balance for the batch size
                you choose, and checks each amount against your balance before you make the mistake, not after.
              </p>
              <WeighSheetCalc
                prefill={design.factors.map((f, i) => ({
                  name: f.name,
                  value: best.actual[i] === null ? best.coded[i] : (best.actual[i] as number),
                  unit: f.unit ?? '% w/v',
                }))}
              />
            </details>
          )}
          {!best && <p className="small muted">Choose a goal for at least one response.</p>}

          {(best || design.confirm) && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <h3>Confirmation batch</h3>
              <p className="small muted">
                {best
                  ? `The prediction above is an extrapolation through a surface fitted to ${fits[0]?.n ?? 0} runs. It is worth nothing until the formulation has been made at those settings and measured.`
                  : 'A confirmation batch was recorded for this design. It is judged at the settings it was made at, which do not change when you change a goal.'}{' '}
                The app says whether what you measured fell inside the interval the model itself gives &mdash; which is
                the difference between &ldquo;close enough&rdquo; and &ldquo;I decided it was close enough&rdquo;.
              </p>
              {design.responses.map((r, i) => (
                <label className="field" key={r.id}>
                  <span>
                    {r.name}
                    {r.unit ? ` (${r.unit})` : ''} &mdash; what you measured, separated by spaces or commas
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={confirmRaw[i] ?? ''}
                    placeholder="e.g. 41.2 40.8 41.5"
                    onChange={(e) => setConfirmRaw({ ...confirmRaw, [i]: e.target.value })}
                  />
                </label>
              ))}
              {confirmation && confirmation.judged > 0 ? (
                <>
                  <p className={confirmation.held ? 'found-line' : 'warn-text'}>{confirmation.summary}</p>
                  {confirmation.checks
                    .filter((c) => c.verdict !== 'nodata')
                    .map((c) => (
                      <p className="small" key={c.responseIndex}>
                        {c.line}
                      </p>
                    ))}
                  {confirmation.notes.map((n) => (
                    <p className="small muted" key={n}>
                      {n}
                    </p>
                  ))}
                  <div className="row wrap gap">
                    <button type="button" onClick={saveConfirmation}>
                      Save this onto the entry
                    </button>
                    <button type="button" onClick={copyConfirmation}>
                      Copy this for the results chapter
                    </button>
                  </div>
                  {design.confirm?.at && (
                    <p className="small muted">
                      Last saved {new Date(design.confirm.at).toLocaleString()}
                      {design.confirm.settings ? `, made at ${design.confirm.settings}` : ''}.
                    </p>
                  )}
                </>
              ) : (
                <p className="small muted">
                  Nothing measured yet. Until then the optimum is a prediction, and should be called one in the thesis.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * What the design's units will do to the thesis.
 *
 * A design is written once and then quoted for a year: on the contour axes,
 * in the optimiser's best settings, and in the confirmation batch's
 * prediction interval. All three print the unit without ever asking whether
 * it is one.
 */
function DesignUnits({ design }: { design: DesignValue }) {
  const notes = designUnitNotes(
    design.factors.map((f) => ({ name: f.name, unit: f.unit, low: f.low, high: f.high })),
    design.responses.map((r) => ({ name: r.name, unit: r.unit })),
  );
  if (!notes.length) return null;
  return (
    <div className="card">
      <h2>Before these numbers go into the thesis</h2>
      <div className="banner warn">
        <strong>{unitSummary(notes)}</strong>
        <p>
          The contour axes, the best settings and the confirmation batch all print these units. Nothing
          below is wrong yet &mdash; it is what will be printed.
        </p>
      </div>
      <ul className="list">
        {notes.map((n) => (
          <li key={`${n.where}:${n.name}`} className="item">
            <div className="spread">
              <div className="item-title">{n.name}</div>
              <span className={`chip ${n.state === 'impossible' ? 'warn' : ''}`}>
                {n.where === 'factor' ? 'Factor' : 'Response'}
              </span>
            </div>
            <p className="small">{n.message}</p>
            {n.suggestions && <p className="small muted">Did you mean {n.suggestions.join(' or ')}?</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

