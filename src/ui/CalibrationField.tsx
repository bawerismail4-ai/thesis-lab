import { fmt } from '../calc/stats';
import {
  MAX_STANDARDS,
  calibrationReport,
  emptyCalibration,
  isCalibration,
  levelSpread,
  type CalPoint,
  type CalibrationValue,
} from '../calc/calibration';
import { MEDIA } from '../templates/uv-method';
import type { FieldValue, Update } from '../core/types';
import { LineChart, type Series } from './Charts';

const MARK: Record<string, string> = {
  pass: '✓ pass',
  fail: '✗ fail',
  nodata: '– no data',
  unjudged: '– not judged',
};

function num(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Readings typed as "0.201, 0.199, 0.203" or with spaces between them. */
function parseReadings(s: string): number[] {
  return s
    .split(/[,;\s]+/)
    .map((t) => Number(t))
    .filter((n) => Number.isFinite(n));
}

export function CalibrationForm({
  value,
  onChange,
}: {
  value: CalibrationValue;
  onChange: (v: CalibrationValue) => void;
}) {
  const set = (patch: Partial<CalibrationValue>) => onChange({ ...value, ...patch });
  const setPoint = (i: number, patch: Partial<CalPoint>) =>
    set({ points: value.points.map((p, j) => (i === j ? { ...p, ...patch } : p)) });

  const report = calibrationReport(value);
  const medium = MEDIA.find((m) => m.name === value.medium);

  return (
    <div className="cal">
      <div className="grid two">
        <label>
          Medium
          <input
            list="cal-media"
            value={value.medium}
            onChange={(e) => set({ medium: e.target.value })}
            placeholder="Purified water"
          />
          <datalist id="cal-media">
            {MEDIA.map((m) => (
              <option key={m.id} value={m.name} />
            ))}
          </datalist>
        </label>
        <label>
          Wavelength you found (nm)
          <input
            type="number"
            inputMode="decimal"
            value={value.lambda ?? ''}
            onChange={(e) => set({ lambda: num(e.target.value) })}
            placeholder="scan it, do not copy it"
          />
        </label>
      </div>
      {medium?.reported && (
        <p className="small muted">
          The literature reports <strong>{medium.reported}</strong> for this medium. That is a citation, not your
          result &mdash; type what your own scan gave.
        </p>
      )}

      <table className="data cal-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Concentration ({value.unit})</th>
            <th>Absorbance readings</th>
            <th>Mean</th>
            <th>RSD&nbsp;%</th>
            <th>Use</th>
          </tr>
        </thead>
        <tbody>
          {value.points.map((p, i) => {
            const spread = levelSpread(p.readings);
            return (
              <tr key={i} className={p.excluded ? 'muted' : ''}>
                <td>{i + 1}</td>
                <td>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={Number.isFinite(p.conc) ? p.conc : ''}
                    onChange={(e) => setPoint(i, { conc: num(e.target.value) ?? NaN })}
                  />
                </td>
                <td>
                  <input
                    value={p.readings.join(', ')}
                    onChange={(e) => setPoint(i, { readings: parseReadings(e.target.value) })}
                    placeholder="0.201, 0.199, 0.203"
                  />
                </td>
                <td>{spread ? fmt(spread.mean, 4) : p.readings[0] != null ? fmt(p.readings[0], 4) : '–'}</td>
                <td>{spread ? fmt(spread.rsd, 2) : '–'}</td>
                <td>
                  <label className="small">
                    <input
                      type="checkbox"
                      checked={!p.excluded}
                      onChange={(e) => setPoint(i, { excluded: !e.target.checked })}
                    />{' '}
                    in
                  </label>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {value.points.some((p) => p.excluded) && (
        <label className="small">
          Why a level was left out (this stays with the entry; the level is never deleted)
          <input
            value={value.points.find((p) => p.excluded)?.why ?? ''}
            onChange={(e) =>
              set({ points: value.points.map((p) => (p.excluded ? { ...p, why: e.target.value } : p)) })
            }
            placeholder="cuvette scratched; standard re-made"
          />
        </label>
      )}
      <div className="row">
        <button
          className="ghost"
          disabled={value.points.length >= MAX_STANDARDS}
          onClick={() => set({ points: [...value.points, { conc: NaN, readings: [] }] })}
        >
          + Add a standard ({value.points.length} of {MAX_STANDARDS})
        </button>
        {value.points.length > 3 && (
          <button className="ghost" onClick={() => set({ points: value.points.slice(0, -1) })}>
            Remove the last
          </button>
        )}
      </div>

      <div className="grid two">
        <label>
          Placebo absorbance at this wavelength
          <input
            type="number"
            inputMode="decimal"
            value={value.placebo ?? ''}
            onChange={(e) => set({ placebo: num(e.target.value) })}
          />
        </label>
        <label>
          A standard read alongside it
          <input
            type="number"
            inputMode="decimal"
            value={value.analyte ?? ''}
            onChange={(e) => set({ analyte: num(e.target.value) })}
          />
        </label>
      </div>

      <details>
        <summary className="small">The limits this is judged against &mdash; yours to set</summary>
        <div className="grid two">
          <label>
            Smallest acceptable r&sup2;
            <input
              type="number"
              step="0.0001"
              value={value.limits.r2}
              onChange={(e) => set({ limits: { ...value.limits, r2: num(e.target.value) ?? 0.999 } })}
            />
          </label>
          <label>
            Back-calculated standards within (%)
            <input
              type="number"
              step="0.1"
              value={value.limits.backCalculation}
              onChange={(e) =>
                set({ limits: { ...value.limits, backCalculation: num(e.target.value) ?? 2 } })
              }
            />
          </label>
        </div>
        <p className="small muted">
          ICH Q2 names linearity as something to assess. It does <strong>not</strong> set these numbers &mdash; they are
          laboratory conventions. Write them in the thesis as your own criteria.
        </p>
      </details>

      <CalibrationSummary value={value} report={report} />
    </div>
  );
}

export function CalibrationSummary({
  value,
  report,
}: {
  value: CalibrationValue;
  report?: ReturnType<typeof calibrationReport>;
}) {
  const r = report ?? calibrationReport(value);
  if (r.blocked) return <p className="small muted">{r.blocked}</p>;
  const fit = r.fit!;

  const lo = fit.range[0];
  const hi = fit.range[1];
  const line: Series = {
    name: 'Fitted line',
    points: [
      { x: lo, y: fit.slope * lo + fit.intercept },
      { x: hi, y: fit.slope * hi + fit.intercept },
    ],
  };
  const measured: Series = {
    name: 'Standards',
    points: fit.residuals.map((p) => ({ x: p.conc, y: p.observed })),
    markers: true,
    colour: 'var(--ok)',
  };
  // A residual plot is the one picture that shows the shape of a misfit. A
  // straight line gives scatter with no pattern; a curve gives a smile or a
  // frown, which is obvious by eye long before any test is run.
  const resid: Series = {
    name: 'Residual',
    points: fit.residuals.map((p) => ({ x: p.conc, y: p.residual })),
    markers: true,
    colour: 'var(--danger)',
  };
  const zero: Series = {
    name: 'Zero',
    points: [
      { x: lo, y: 0 },
      { x: hi, y: 0 },
    ],
    dashed: true,
  };

  return (
    <div className="cal-out">
      <p className="cal-eq">
        {fit.equation} &nbsp;&nbsp; r&sup2; = {fmt(fit.r2, 5)}
      </p>
      <p className="small muted">
        {fit.levels} levels, {fit.n} readings, {fmt(fit.range[0], 3)} to {fmt(fit.range[1], 3)} {value.unit}
        {value.lambda != null && <> at {value.lambda} nm</>}
        {value.medium && <> in {value.medium}</>}.
      </p>

      <div className="grid two">
        <div>
          <LineChart
            series={[line, measured]}
            xLabel={`Concentration (${value.unit})`}
            yLabel="Absorbance"
            label="The calibration curve"
          />
        </div>
        <div>
          <LineChart series={[zero, resid]} xLabel={`Concentration (${value.unit})`} yLabel="Residual" label="Residuals: look for a pattern, not a size" />
        </div>
      </div>

      <table className="data">
        <thead>
          <tr>
            <th>Nominal</th>
            <th>Mean absorbance</th>
            <th>Read back off the line</th>
            <th>% of nominal</th>
          </tr>
        </thead>
        <tbody>
          {fit.residuals.map((p) => (
            <tr key={p.conc}>
              <td>{fmt(p.conc, 3)}</td>
              <td>{fmt(p.observed, 4)}</td>
              <td>{Number.isFinite(p.backCalculated) ? fmt(p.backCalculated, 3) : '–'}</td>
              <td>{Number.isFinite(p.percentOfNominal) ? fmt(p.percentOfNominal, 2) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="small muted">
        Slope {fmt(fit.slope, 5)} (95&nbsp;% CI {fmt(fit.ciSlope[0], 5)} to {fmt(fit.ciSlope[1], 5)}) &middot; intercept{' '}
        {fmt(fit.intercept, 5)} (95&nbsp;% CI {fmt(fit.ciIntercept[0], 5)} to {fmt(fit.ciIntercept[1], 5)}) &middot;
        residual SD {fmt(fit.residualSd, 5)} &middot; estimated LOD {fmt(fit.lod, 3)} and LOQ {fmt(fit.loq, 3)}{' '}
        {value.unit}
      </p>
      <p className="small muted">
        The detection and quantitation limits are <strong>estimates from the line</strong>, about concentrations that
        were never measured. Before reporting either as a limit, analyse samples at that level and show the precision
        and recovery hold.
      </p>

      <ul className="list">
        {r.rows.map((row) => (
          <li key={row.label} className={`judged ${row.outcome}`}>
            <span className="item-title">
              {MARK[row.outcome]} {row.label}
            </span>
            <div className="small">{row.line}</div>
            {row.notes?.map((n) => (
              <div key={n} className="small muted">
                {n}
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CalibrationField({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (v: Update<FieldValue>) => void;
}) {
  const v = isCalibration(value) ? value : emptyCalibration();
  return <CalibrationForm value={v} onChange={(next) => onChange(next as Update<FieldValue>)} />;
}

export function CalibrationDisplay({ value }: { value: unknown }) {
  if (!isCalibration(value)) return null;
  return <CalibrationSummary value={value} />;
}
