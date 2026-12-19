// The analysis-of-variance table, the term-by-term test and the diagnostic
// plots — the pages a DoE chapter reports after fitting a model.

import { cooksDistance, normalPlotPoints, studentized, type Anova } from '../calc/anova';
import { pText, significance } from '../calc/distributions';
import { fmt } from '../calc/stats';
import type { ResponseFit } from '../calc/rsm';

function Stars({ p }: { p: number }) {
  const s = significance(p);
  return (
    <span className={s.significant ? 'sig' : 'muted'} title={s.text}>
      {s.stars || '–'}
    </span>
  );
}

/** The ANOVA table, the fit statistics and the lack-of-fit test. */
export function AnovaTable({ anova, unit }: { anova: Anova; unit?: string }) {
  const lof = anova.lackOfFit;
  return (
    <div>
      <h3>Analysis of variance</h3>
      <div className="table-wrap series-view">
        <table className="data">
          <thead>
            <tr>
              <th>Source</th>
              <th>Sum of squares</th>
              <th>df</th>
              <th>Mean square</th>
              <th>F</th>
              <th>p-value</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {anova.rows.map((r) => (
              <tr key={r.label} className={r.label === 'Model' ? 'center-run' : ''}>
                <td>{r.label}</td>
                <td className="result">{fmt(r.ss, 5)}</td>
                <td>{r.df}</td>
                <td>{fmt(r.ms, 5)}</td>
                <td>{r.f === undefined ? '' : fmt(r.f, 4)}</td>
                <td>{r.p === undefined ? '' : pText(r.p)}</td>
                <td>{r.p === undefined ? '' : <Stars p={r.p} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        *** p &lt; 0.001 · ** p &lt; 0.01 · * p &lt; 0.05 · · borderline. A term with a small p-value changes the
        response more than the scatter in your own repeats.
      </p>

      <h3>Each term tested</h3>
      <div className="table-wrap series-view">
        <table className="data">
          <thead>
            <tr>
              <th>Term</th>
              <th>Coefficient</th>
              <th>Std. error</th>
              <th>95 % confidence</th>
              <th>t</th>
              <th>p-value</th>
              <th></th>
              <th>VIF</th>
            </tr>
          </thead>
          <tbody>
            {anova.terms.map((t) => (
              <tr key={t.label}>
                <td>{t.label}</td>
                <td className="result">{fmt(t.coefficient, 5)}</td>
                <td>{fmt(t.se, 4)}</td>
                <td className="small">
                  {fmt(t.low, 4)} to {fmt(t.high, 4)}
                </td>
                <td>{fmt(t.t, 3)}</td>
                <td>{pText(t.p)}</td>
                <td>
                  <Stars p={t.p} />
                </td>
                <td className={t.vif > 10 ? 'over' : ''}>{Number.isFinite(t.vif) ? fmt(t.vif, 2) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        A confidence range that does not cross zero means the term has a real effect. VIF above 10 means two terms are
        telling you the same thing — expected in a saturated design, a worry in a hand-made one.
      </p>

      <h3>How good the model is</h3>
      <div className="table-wrap series-view">
        <table className="data">
          <tbody>
            <tr>
              <th>R²</th>
              <td className="result">{fmt(anova.r2, 4)}</td>
              <th>Adjusted R²</th>
              <td className="result">{fmt(anova.adjR2, 4)}</td>
            </tr>
            <tr>
              <th>Predicted R²</th>
              <td className="result">{fmt(anova.predR2, 4)}</td>
              <th>PRESS</th>
              <td>{fmt(anova.press, 5)}</td>
            </tr>
            <tr>
              <th>Adequate precision</th>
              <td className={anova.adequatePrecision >= 4 ? 'result' : 'over'}>{fmt(anova.adequatePrecision, 3)}</td>
              <th>Std. deviation</th>
              <td>
                {fmt(anova.sd, 5)}
                {unit ? ` ${unit}` : ''}
              </td>
            </tr>
            <tr>
              <th>Mean response</th>
              <td>
                {fmt(anova.meanResponse, 5)}
                {unit ? ` ${unit}` : ''}
              </td>
              <th>C.V. %</th>
              <td>{fmt(anova.cv, 3)} %</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Adjusted and predicted R² within about 0.2 of each other is the usual sign of a sound model. Adequate precision
        above 4 means the signal is strong enough to steer by.
      </p>

      <h3>Lack of fit</h3>
      {lof.possible ? (
        <p className="small">
          F = {fmt(lof.f ?? NaN, 4)} on {lof.lofDf} and {lof.pureDf} degrees of freedom, p = {pText(lof.p ?? NaN)}.{' '}
          <strong className={lof.good ? 'sig' : 'over'}>{lof.note}</strong>
        </p>
      ) : (
        <p className="small muted">{lof.note}</p>
      )}

      <div className={anova.significant ? 'banner info' : 'banner warn'} style={{ marginTop: '0.8rem' }}>
        <div>
          <strong>What this means</strong>
          <p className="small" style={{ margin: '0.3rem 0 0' }}>
            {anova.verdict}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Residual plots: the three pictures a reviewer asks for. */
export function Diagnostics({ fit }: { fit: ResponseFit }) {
  const anova = fit.anova;
  if (!anova) return null;
  const sres = studentized(fit.residuals, fit.leverage, anova.residual.ms, anova.residual.df);
  const cooks = cooksDistance(fit.residuals, fit.leverage, anova.residual.ms, fit.termCount);
  const normal = normalPlotPoints(sres);
  const cookLimit = 4 / fit.n;

  const W = 260;
  const Hp = 190;
  const pad = 34;
  const box = (rawXs: number[], rawYs: number[]) => {
    // a run with no leverage left (a saturated model) gives no residual to
    // plot; leaving those out keeps the picture, and the scale, sensible
    const xs = rawXs.filter(Number.isFinite);
    const ys = rawYs.filter(Number.isFinite);
    const xMin = xs.length ? Math.min(...xs) : 0;
    const xMax = xs.length ? Math.max(...xs) : 1;
    const yMin = ys.length ? Math.min(...ys) : 0;
    const yMax = ys.length ? Math.max(...ys) : 1;
    const padX = (xMax - xMin || 1) * 0.08;
    const padY = (yMax - yMin || 1) * 0.08;
    return {
      sx: (x: number) => pad + ((x - xMin + padX) / (xMax - xMin + 2 * padX)) * (W - pad - 8),
      sy: (y: number) => Hp - pad - ((y - yMin + padY) / (yMax - yMin + 2 * padY)) * (Hp - pad - 10),
      xMin,
      xMax,
      yMin,
      yMax,
    };
  };

  // the ±3 lines are part of the picture, so the scale always includes them
  const a = box(fit.predicted, [...sres, -3.2, 3.2]);
  const b = box(
    normal.map((p) => p.x),
    normal.map((p) => p.y),
  );
  const c = box(
    cooks.map((_, i) => i + 1),
    [0, ...cooks, cookLimit],
  );

  const frame = (label: string, xLabel: string, yLabel: string, body: React.ReactNode) => (
    <svg className="surface-plot diag" viewBox={`0 0 ${W} ${Hp}`} role="img" aria-label={label}>
      <rect x={pad} y={10} width={W - pad - 8} height={Hp - pad - 10} fill="none" stroke="var(--border)" />
      {body}
      <text x={pad + (W - pad) / 2} y={Hp - 6} textAnchor="middle" fontSize="8.5" fill="var(--muted)">
        {xLabel}
      </text>
      <text x={9} y={Hp / 2} textAnchor="middle" fontSize="8.5" fill="var(--muted)" transform={`rotate(-90 9 ${Hp / 2})`}>
        {yLabel}
      </text>
    </svg>
  );

  return (
    <div>
      <h3>Diagnostic plots</h3>
      <div className="diag-row">
        {frame(
          'Residuals against predicted values',
          'Predicted',
          'Studentized residual',
          <>
            {[-3, 0, 3].map((t) => (
              <line
                key={t}
                x1={pad}
                x2={W - 8}
                y1={a.sy(t)}
                y2={a.sy(t)}
                stroke={t === 0 ? 'var(--border)' : 'var(--danger)'}
                strokeDasharray={t === 0 ? '' : '3 3'}
                strokeWidth="1"
              />
            ))}
            {fit.predicted.map((p, i) =>
              !Number.isFinite(p) || !Number.isFinite(sres[i]) ? null : (
              <circle
                key={i}
                cx={a.sx(p)}
                cy={a.sy(sres[i])}
                r="2.6"
                fill={Math.abs(sres[i]) > 3 ? 'var(--danger)' : 'var(--primary-strong)'}
              />
              ),
            )}
          </>,
        )}
        {frame(
          'Normal probability plot of the residuals',
          'Studentized residual',
          'Normal score',
          <>
            <line
              x1={b.sx(b.xMin)}
              y1={b.sy(b.yMin)}
              x2={b.sx(b.xMax)}
              y2={b.sy(b.yMax)}
              stroke="var(--border)"
              strokeWidth="1"
            />
            {normal.map((p, i) =>
              !Number.isFinite(p.x) || !Number.isFinite(p.y) ? null : (
                <circle key={i} cx={b.sx(p.x)} cy={b.sy(p.y)} r="2.6" fill="var(--primary-strong)" />
              ),
            )}
          </>,
        )}
        {frame(
          "Cook's distance for each run",
          'Run',
          "Cook's distance",
          <>
            <line
              x1={pad}
              x2={W - 8}
              y1={c.sy(cookLimit)}
              y2={c.sy(cookLimit)}
              stroke="var(--danger)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            {cooks.map((d, i) =>
              !Number.isFinite(d) ? null : (
              <line
                key={i}
                x1={c.sx(i + 1)}
                x2={c.sx(i + 1)}
                y1={c.sy(0)}
                y2={c.sy(d)}
                stroke={d > cookLimit ? 'var(--danger)' : 'var(--primary-strong)'}
                strokeWidth="2"
              />
              ),
            )}
          </>,
        )}
      </div>
      <p className="small muted">
        Points scattered with no pattern, sitting near the straight line, and no bar above the dashed line: that is a
        healthy fit. A point beyond ±3, or a tall bar, is a run worth checking or repeating.
      </p>
      {sres.some((r) => Number.isFinite(r) && Math.abs(r) > 3) && (
        <p className="small over">
          Runs {sres.map((r, i) => (Number.isFinite(r) && Math.abs(r) > 3 ? i + 1 : 0)).filter(Boolean).join(', ')} sit
          far from the model.
          Check the measurement before you trust the surface.
        </p>
      )}
    </div>
  );
}
