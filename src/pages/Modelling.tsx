// In-silico modelling: working out what the blood and the tissues would do,
// from numbers you type in. Four benches —
//   • non-compartmental analysis of a measured curve
//   • fitting compartmental models to it
//   • in-vitro/in-vivo correlation between the beaker and the body
//   • a whole-body physiologically based model
// Every one of these is a prediction. It belongs next to the measurement in
// the thesis, never in place of it.

import { useMemo, useState } from 'react';
import { fmt } from '../calc/stats';
import {
  brainTargeting,
  fitAllModels,
  modelConcentration,
  nca,
  type ModelFit,
  type Nca,
  type PkPoint,
} from '../calc/pk';
import {
  deconvolve,
  levelA,
  predictionError,
  unitResponseFrom,
  wagnerNelson,
  type DeconvolvedPoint,
} from '../calc/ivivc';
import { HUMAN, RAT, SPECIES, scaleSpecies, type Species } from '../calc/physiology';
import {
  anatomy,
  flatKp,
  predictPartitioning,
  sensitivity,
  simulate,
  suggestedKpMethod,
  type DrugParameters,
  type KpMethod,
  type Simulation,
} from '../calc/pbpk';
import { LineChart, Legend, type Series } from '../ui/Charts';
import { dataSources, parseNumbers, type DataSource } from '../ui/numbers';
import { go } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { asLines, keepRun } from './modellingSave';
import { Numbers } from './Statistics';
import { Num } from './Calculators';
import { useRemembered } from '../core/remember';

type Bench = 'nca' | 'fit' | 'ivivc' | 'pbpk';

const BENCHES: { id: Bench; icon: string; name: string; blurb: string }[] = [
  {
    id: 'nca',
    icon: '📈',
    name: 'Curve summary',
    blurb:
      'Non-compartmental analysis: Cmax, Tmax, half-life, area under the curve, mean residence time, clearance and volume, straight from the points you measured. No model assumed.',
  },
  {
    id: 'fit',
    icon: '🧩',
    name: 'Model fitting',
    blurb:
      'Fits one- and two-compartment models to the same points and ranks them by the Akaike criterion, so you can say which description the data actually support.',
  },
  {
    id: 'ivivc',
    icon: '',
    name: 'In vitro / in vivo',
    blurb:
      'Works out how much drug entered the blood over time and lines it up against how much the gel released in the beaker. A Level A correlation, with its prediction error.',
  },
  {
    id: 'pbpk',
    icon: '🫀',
    name: 'Whole-body model',
    blurb:
      'A physiologically based model: every organ with its own blood flow and partition coefficient, clearance in the liver and kidney, and a nasal dose that can take the direct nose-to-brain route.',
  },
];

export function ModellingPage() {
  const v = useVault();
  const sources = useMemo(() => dataSources(v), [v]);
  const [bench, setBench] = useRemembered<Bench>('modelling.bench', 'nca', {
    valid: (k) => BENCHES.some((b) => b.id === k),
  });
  return (
    <div>
      <h1>In-silico modelling</h1>
      <p className="muted">
        All of this is worked out on this device with ordinary maths — no internet, no AI. Treat every number here as a
        prediction to be checked against measurement, and say in the thesis which parameters you put in.
      </p>
      <div className="row tabs" style={{ flexWrap: 'wrap' }}>
        {BENCHES.map((b) => (
          <button key={b.id} className={bench === b.id ? 'primary' : ''} onClick={() => setBench(b.id)}>
            {b.icon} {b.name}
          </button>
        ))}
      </div>
      <p className="small muted">{BENCHES.find((b) => b.id === bench)!.blurb}</p>
      {bench === 'nca' && <NcaBench sources={sources} />}
      {bench === 'fit' && <FitBench sources={sources} />}
      {bench === 'ivivc' && <IvivcBench sources={sources} />}
      {bench === 'pbpk' && <PbpkBench />}
    </div>
  );
}

// ---------------- shared ----------------

function pair(times: number[], values: number[]): PkPoint[] {
  const n = Math.min(times.length, values.length);
  return Array.from({ length: n }, (_, i) => ({ time: times[i], concentration: values[i] }))
    .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.concentration))
    .sort((a, b) => a.time - b.time);
}

function Rows({ rows }: { rows: { label: string; value: string; strong?: boolean }[] }) {
  return (
    <table className="data small">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th>{r.label}</th>
            <td className={r.strong ? 'result' : undefined}>{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Writes the run into the notebook, where the PDF report picks it up. */
function Keep({ make }: { make: () => Parameters<typeof keepRun>[1] | null }) {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  return (
    <div className="row" style={{ marginTop: '0.75rem' }}>
      <button
        className="ghost"
        disabled={busy}
        onClick={async () => {
          const run = make();
          if (!run) {
            toast('There is nothing to keep yet.', { kind: 'error' });
            return;
          }
          setBusy(true);
          try {
            const to = await keepRun(v, run);
            toast('Kept in “In-silico runs”', { undo: true });
            go(to);
          } catch {
            toast('Could not keep this run.', { kind: 'error' });
            setBusy(false);
          }
        }}
      >
        Keep this run in the notebook
      </button>
      <span className="small muted">Saved runs appear in the search and in the PDF report.</span>
    </div>
  );
}

const DEMO_TIMES = '0, 0.25, 0.5, 1, 2, 3, 4, 6, 8, 12, 24';
const DEMO_PLASMA = '0, 38, 61, 78, 70, 56, 45, 29, 19, 7.7, 0.9';

/** Times and concentrations, shared by three of the benches. */
function ProfileInput({
  sources,
  times,
  setTimes,
  values,
  setValues,
  valueLabel,
}: {
  sources: DataSource[];
  times: string;
  setTimes: (s: string) => void;
  values: string;
  setValues: (s: string) => void;
  valueLabel: string;
}) {
  return (
    <div className="grid two">
      <Numbers label="Times (h)" value={times} onChange={setTimes} sources={sources} placeholder={DEMO_TIMES} takeTimes />
      <Numbers label={valueLabel} value={values} onChange={setValues} sources={sources} placeholder={DEMO_PLASMA} />
    </div>
  );
}

// ---------------- non-compartmental analysis ----------------

function NcaBench({ sources }: { sources: DataSource[] }) {
  const [times, setTimes] = useState(DEMO_TIMES);
  const [values, setValues] = useState(DEMO_PLASMA);
  const [dose, setDose] = useState('100');
  const [route, setRoute] = useState<'iv' | 'extravascular'>('extravascular');
  const [logScale, setLogScale] = useState(false);

  const points = pair(parseNumbers(times), parseNumbers(values));
  const doseValue = Number(dose);
  const result = nca(points, { dose: Number.isFinite(doseValue) && doseValue > 0 ? doseValue : undefined, route });

  const [brainNasal, setBrainNasal] = useState('');
  const [plasmaNasal, setPlasmaNasal] = useState('');
  const [brainIv, setBrainIv] = useState('');
  const [plasmaIv, setPlasmaIv] = useState('');
  const targeting = (() => {
    const n = [brainNasal, plasmaNasal, brainIv, plasmaIv].map(Number);
    if (!n.every((x) => Number.isFinite(x) && x > 0)) return null;
    return brainTargeting({ brainAucNasal: n[0], plasmaAucNasal: n[1], brainAucIv: n[2], plasmaAucIv: n[3] });
  })();

  const series: Series[] = result
    ? [
        { name: 'Measured', points: points.map((p) => ({ x: p.time, y: p.concentration })), markers: true },
        {
          name: 'Terminal line',
          points: points
            .filter((p) => p.time >= result.lambdaZStart && p.concentration > 0)
            .map((p) => ({ x: p.time, y: p.concentration })),
          dashed: true,
          colour: 'var(--danger)',
        },
      ]
    : [];

  return (
    <div className="card">
      <h2>Summarise a measured curve</h2>
      <ProfileInput
        sources={sources}
        times={times}
        setTimes={setTimes}
        values={values}
        setValues={setValues}
        valueLabel="Concentration at each time"
      />
      <div className="grid two">
        <Num label="Dose given" value={dose} onChange={setDose} unit="same mass units as the concentration × volume" />
        <label className="field">
          <span className="lbl">How it was given</span>
          <select aria-label="How it was given" value={route} onChange={(e) => setRoute(e.target.value as 'iv' | 'extravascular')}>
            <option value="extravascular">Nasal, oral or any other route</option>
            <option value="iv">Straight into a vein</option>
          </select>
        </label>
      </div>
      {!result ? (
        <p className="small muted">Type at least three times and three concentrations, with the times increasing.</p>
      ) : (
        <>
          <div className="banner info">
            <p style={{ margin: 0 }}>{result.note}</p>
          </div>
          <NcaTable result={result} />
          <label className="row small" style={{ gap: '0.4rem', alignItems: 'center' }}>
            <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} />
            Log scale (a straight tail means first-order elimination)
          </label>
          <LineChart series={series} xLabel="Time (h)" yLabel="Concentration" logY={logScale} label="Measured concentration against time" />
          <Legend series={series} />
          <Keep
            make={() => ({
              title: `Curve summary, ${points.length} points`,
              method: 'Non-compartmental analysis',
              parameters: asLines([
                { label: 'Times (h)', value: points.map((p) => p.time).join(', ') },
                { label: 'Concentrations', value: points.map((p) => p.concentration).join(', ') },
                { label: 'Dose', value: dose },
                { label: 'Route', value: route === 'iv' ? 'intravenous' : 'extravascular' },
              ]),
              findings: asLines([
                { label: 'Cmax', value: `${fmt(result.cmax, 5)} at ${fmt(result.tmax, 4)} h` },
                { label: 'Terminal rate constant', value: `${fmt(result.lambdaZ, 5)} /h over ${result.lambdaZPoints} points, R² ${fmt(result.lambdaZr2, 4)}` },
                { label: 'Half-life', value: `${fmt(result.halfLife, 4)} h` },
                { label: 'AUC to the last point', value: fmt(result.aucLast, 5) },
                { label: 'AUC to infinity', value: `${fmt(result.aucInf, 5)} (${fmt(result.aucExtrapolatedPercent, 3)} % extrapolated)` },
                { label: 'Mean residence time', value: `${fmt(result.mrt, 4)} h` },
                { label: result.route === 'iv' ? 'Clearance' : 'CL/F', value: result.clearance === null ? '' : fmt(result.clearance, 5) },
                { label: result.route === 'iv' ? 'Vz' : 'Vz/F', value: result.volumeZ === null ? '' : fmt(result.volumeZ, 5) },
                { label: 'Vss', value: result.volumeSs === null ? '' : fmt(result.volumeSs, 5) },
                { label: 'Note', value: result.note },
              ]),
              curve: points.map((p) => ({ t: p.time, value: p.concentration })),
            })}
          />
        </>
      )}

      <h3>Nose-to-brain targeting</h3>
      <p className="small muted">
        Drug targeting efficiency and direct transport percentage, from the areas under the curve of a nasal study and an
        intravenous one. You need both studies: the intravenous arm is what tells you how much of the brain exposure came
        through the blood.
      </p>
      <div className="grid two">
        <Num label="Brain AUC, nasal" value={brainNasal} onChange={setBrainNasal} />
        <Num label="Plasma AUC, nasal" value={plasmaNasal} onChange={setPlasmaNasal} />
        <Num label="Brain AUC, intravenous" value={brainIv} onChange={setBrainIv} />
        <Num label="Plasma AUC, intravenous" value={plasmaIv} onChange={setPlasmaIv} />
      </div>
      {targeting && (
        <div className={targeting.dte > 100 ? 'banner info' : 'banner warn'}>
          <div>
            <p style={{ margin: '0 0 0.4rem' }}>{targeting.note}</p>
            <Rows
              rows={[
                { label: 'Drug targeting efficiency (DTE)', value: `${fmt(targeting.dte, 4)} %`, strong: true },
                { label: 'Direct transport percentage (DTP)', value: `${fmt(targeting.dtp, 4)} %`, strong: true },
                { label: 'Brain-to-plasma ratio, nasal', value: fmt(targeting.brainRatioNasal, 4) },
                { label: 'Brain-to-plasma ratio, intravenous', value: fmt(targeting.brainRatioIv, 4) },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function NcaTable({ result }: { result: Nca }) {
  return (
    <Rows
      rows={[
        { label: 'Cmax', value: fmt(result.cmax, 5), strong: true },
        { label: 'Tmax', value: `${fmt(result.tmax, 4)} h`, strong: true },
        { label: 'Last measured concentration', value: `${fmt(result.clast, 5)} at ${fmt(result.tlast, 4)} h` },
        { label: 'Terminal rate constant (λz)', value: `${fmt(result.lambdaZ, 5)} /h, from ${result.lambdaZPoints} points (R² ${fmt(result.lambdaZr2, 4)})` },
        { label: 'Half-life', value: `${fmt(result.halfLife, 4)} h`, strong: true },
        { label: 'AUC to the last point', value: fmt(result.aucLast, 5) },
        { label: 'AUC to infinity', value: fmt(result.aucInf, 5), strong: true },
        { label: 'Extrapolated beyond the data', value: `${fmt(result.aucExtrapolatedPercent, 3)} %` },
        { label: 'Mean residence time', value: `${fmt(result.mrt, 4)} h` },
        ...(result.clearance !== null ? [{ label: result.route === 'iv' ? 'Clearance' : 'Clearance over bioavailability (CL/F)', value: fmt(result.clearance, 5), strong: true }] : []),
        ...(result.volumeZ !== null ? [{ label: result.route === 'iv' ? 'Volume of distribution (Vz)' : 'Vz/F', value: fmt(result.volumeZ, 5) }] : []),
        ...(result.volumeSs !== null ? [{ label: 'Volume at steady state (Vss)', value: fmt(result.volumeSs, 5) }] : []),
      ]}
    />
  );
}

// ---------------- compartmental fitting ----------------

function FitBench({ sources }: { sources: DataSource[] }) {
  const [times, setTimes] = useState(DEMO_TIMES);
  const [values, setValues] = useState(DEMO_PLASMA);
  const [dose, setDose] = useState('100');
  const [route, setRoute] = useState<'iv' | 'extravascular'>('extravascular');
  const [weighting, setWeighting] = useState<'none' | '1/y' | '1/y2'>('1/y2');
  const [fitLag, setFitLag] = useState(false);
  const [chosen, setChosen] = useState(0);

  const points = pair(parseNumbers(times), parseNumbers(values));
  const doseValue = Number(dose);
  const fits = useMemo(
    () => fitAllModels(points, { dose: Number.isFinite(doseValue) && doseValue > 0 ? doseValue : undefined, route, weighting, fitLag }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [times, values, dose, route, weighting, fitLag],
  );
  const fit = fits[Math.min(chosen, Math.max(0, fits.length - 1))];

  return (
    <div className="card">
      <h2>Fit a compartmental model</h2>
      <ProfileInput
        sources={sources}
        times={times}
        setTimes={setTimes}
        values={values}
        setValues={setValues}
        valueLabel="Concentration at each time"
      />
      <div className="grid two">
        <Num label="Dose given" value={dose} onChange={setDose} />
        <label className="field">
          <span className="lbl">How it was given</span>
          <select aria-label="Route for the fit" value={route} onChange={(e) => setRoute(e.target.value as 'iv' | 'extravascular')}>
            <option value="extravascular">Nasal, oral or any other route</option>
            <option value="iv">Straight into a vein</option>
          </select>
        </label>
        <label className="field">
          <span className="lbl">Weighting</span>
          <select aria-label="Weighting" value={weighting} onChange={(e) => setWeighting(e.target.value as 'none' | '1/y' | '1/y2')}>
            <option value="1/y2">1/y² — treat every point as equally important in percentage terms</option>
            <option value="1/y">1/y — in between</option>
            <option value="none">None — the big concentrations dominate</option>
          </select>
        </label>
        <label className="field">
          <span className="lbl">Lag time</span>
          <label className="row small" style={{ gap: '0.4rem', alignItems: 'center' }}>
            <input type="checkbox" checked={fitLag} onChange={(e) => setFitLag(e.target.checked)} />
            Fit a delay before absorption starts
          </label>
        </label>
      </div>
      {!fit ? (
        <p className="small muted">Type at least four times and four concentrations.</p>
      ) : (
        <>
          <table className="data small">
            <thead>
              <tr>
                <th>Model</th>
                <th>Weighted sum of squares</th>
                <th>AIC</th>
                <th>R²</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {fits.map((f, i) => (
                <tr key={f.model}>
                  <th>{f.name}</th>
                  <td>{fmt(f.wss, 5)}</td>
                  <td className={i === 0 ? 'result' : undefined}>{fmt(f.aic, 5)}</td>
                  <td>{fmt(f.r2, 4)}</td>
                  <td>
                    <button className={fit.model === f.model ? 'primary' : 'ghost'} onClick={() => setChosen(i)}>
                      Show
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted">
            The lowest AIC is the model the data support best. A richer model always fits more closely, so a lower sum of
            squares on its own proves nothing.
          </p>
          <FitDetail fit={fit} points={points} dose={Number.isFinite(doseValue) ? doseValue : 1} />
          <Keep
            make={() => ({
              title: `${fit.name} fitted to ${points.length} points`,
              method: 'Compartmental model fitting',
              parameters: asLines([
                { label: 'Times (h)', value: points.map((p) => p.time).join(', ') },
                { label: 'Concentrations', value: points.map((p) => p.concentration).join(', ') },
                { label: 'Dose', value: dose },
                { label: 'Route', value: route === 'iv' ? 'intravenous' : 'extravascular' },
                { label: 'Weighting', value: weighting },
                { label: 'Lag time fitted', value: fitLag ? 'yes' : 'no' },
              ]),
              findings: asLines([
                { label: 'Model', value: `${fit.name} — ${fit.equation}` },
                { label: 'Models compared', value: fits.map((f) => `${f.name} AIC ${fmt(f.aic, 5)}`).join('; ') },
                ...fit.parameters.map((x) => ({ label: `${x.name} (${x.unit})`, value: fmt(x.value, 5) })),
                ...fit.derived.map((x) => ({ label: `${x.name} (${x.unit})`, value: fmt(x.value, 5) })),
                { label: 'Weighted sum of squares', value: fmt(fit.wss, 5) },
                { label: 'R²', value: fmt(fit.r2, 5) },
                { label: 'Note', value: fit.note },
                { label: 'Equally good alternative', value: fit.alternative ? fit.alternative.description : '' },
              ]),
              curve: points.map((p, i) => ({ t: p.time, value: fit.predicted[i] })),
            })}
          />
        </>
      )}
    </div>
  );
}

function FitDetail({ fit, points, dose }: { fit: ModelFit; points: PkPoint[]; dose: number }) {
  const last = points.length ? points[points.length - 1].time : 1;
  const curve = Array.from({ length: 201 }, (_, i) => {
    const t = (last * i) / 200;
    return { x: t, y: modelConcentration(fit.model, fit.parameters.map((p) => p.value), t, dose) };
  });
  const series: Series[] = [
    { name: 'Measured', points: points.map((p) => ({ x: p.time, y: p.concentration })), markers: true },
    { name: fit.name, points: curve },
  ];
  return (
    <>
      <div className="banner info">
        <div>
          <strong>{fit.name}</strong>
          <p style={{ margin: '0.3rem 0 0' }}>{fit.equation}</p>
          <p style={{ margin: '0.3rem 0 0' }}>{fit.note}</p>
        </div>
      </div>
      <LineChart series={series} xLabel="Time (h)" yLabel="Concentration" label="Fitted curve against the measured points" />
      <Legend series={series} />
      <div className="grid two">
        <div>
          <h3>Fitted parameters</h3>
          <Rows rows={fit.parameters.map((p) => ({ label: `${p.name} (${p.unit})`, value: fmt(p.value, 5), strong: true }))} />
        </div>
        <div>
          <h3>Worked out from them</h3>
          <Rows rows={fit.derived.map((p) => ({ label: `${p.name} (${p.unit})`, value: fmt(p.value, 5) }))} />
        </div>
      </div>
      {fit.alternative && (
        <div className="banner warn">
          <div>
            <strong>Two readings fit equally well</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{fit.alternative.description}</p>
            <Rows
              rows={[
                { label: 'Absorption rate constant', value: `${fmt(fit.alternative.ka, 5)} /h` },
                { label: 'Elimination rate constant', value: `${fmt(fit.alternative.k, 5)} /h` },
                { label: 'Apparent volume', value: fmt(fit.alternative.volume, 5) },
              ]}
            />
          </div>
        </div>
      )}
      <h3>Residuals</h3>
      <LineChart
        series={[{ name: 'Residual', points: points.map((p, i) => ({ x: p.time, y: fit.residuals[i] })), markers: true }]}
        xLabel="Time (h)"
        yLabel="Measured − fitted"
        label="Residuals against time"
        height={170}
      />
      <p className="small muted">
        Residuals scattered either side of zero mean the shape is right. A run of them all on one side means the model is
        the wrong shape, however good the R² looks.
      </p>
    </>
  );
}

// ---------------- in vitro / in vivo correlation ----------------

function IvivcBench({ sources }: { sources: DataSource[] }) {
  // the worked example starts as a sustained-release gel: the blood curve here
  // is what the release profile below would actually produce
  const [times, setTimes] = useState(DEMO_TIMES);
  const [values, setValues] = useState('0, 16, 27.6, 40.5, 50.5, 52.1, 48.4, 36.9, 26.3, 11.8, 1.07');
  const [releaseTimes, setReleaseTimes] = useState('0, 0.25, 0.5, 1, 2, 3, 4, 6, 8');
  const [released, setReleased] = useState('0, 18, 32, 50, 71, 84, 91, 97, 99');
  const [method, setMethod] = useState<'wagner' | 'deconvolve'>('wagner');
  const [k, setK] = useState('');
  const [dose, setDose] = useState('100');
  const [scaleTime, setScaleTime] = useState(false);

  const blood = pair(parseNumbers(times), parseNumbers(values));
  const release = pair(parseNumbers(releaseTimes), parseNumbers(released)).map((p) => ({ time: p.time, percent: p.concentration }));
  const doseValue = Number(dose);

  const absorbed: DeconvolvedPoint[] | null = useMemo(() => {
    if (method === 'wagner') {
      const given = Number(k);
      return wagnerNelson(blood, Number.isFinite(given) && given > 0 ? given : undefined);
    }
    const iv = fitAllModels(blood, { dose: Number.isFinite(doseValue) ? doseValue : 1, route: 'iv' })[0];
    if (!iv) return null;
    const uir = unitResponseFrom(iv, Number.isFinite(doseValue) && doseValue > 0 ? doseValue : 1);
    return uir ? deconvolve(uir, blood) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times, values, method, k, dose]);

  const correlation = useMemo(() => {
    if (!absorbed) return null;
    const points = absorbed.map((a) => ({ time: a.time, percent: a.percent }));
    if (!scaleTime) return levelA(release, points);
    // a simple two-step search for the time scaling that straightens the line
    let best: ReturnType<typeof levelA> = null;
    for (let a = 0.2; a <= 5.0001; a += 0.05) {
      for (let b = -2; b <= 2.0001; b += 0.25) {
        const got = levelA(release, points, { timeScale: { a: Number(a.toFixed(3)), b } });
        if (got && (!best || got.r2 > best.r2)) best = got;
      }
    }
    return best ?? levelA(release, points);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [absorbed, releaseTimes, released, scaleTime]);

  const measured = nca(blood, { dose: Number.isFinite(doseValue) ? doseValue : undefined, route: 'extravascular' });
  const [predCmax, setPredCmax] = useState('');
  const [predAuc, setPredAuc] = useState('');
  const errors = (() => {
    if (!measured) return null;
    const c = Number(predCmax);
    const a = Number(predAuc);
    if (!Number.isFinite(c) || !Number.isFinite(a) || c <= 0 || a <= 0) return null;
    return predictionError({ cmax: measured.cmax, auc: measured.aucInf }, { cmax: c, auc: a });
  })();

  const curves: Series[] = [
    { name: 'Released in the beaker', points: release.map((r) => ({ x: r.time, y: r.percent })) },
    ...(absorbed ? [{ name: 'Entered the blood', points: absorbed.map((a) => ({ x: a.time, y: a.percent })), colour: 'var(--ok)' }] : []),
  ];
  const scatter: Series[] = correlation
    ? [
        { name: 'Point pairs', points: correlation.pairs.map((p) => ({ x: p.released, y: p.absorbed })), markers: true },
        {
          name: 'Fitted line',
          points: [0, 100].map((x) => ({ x, y: correlation.intercept + correlation.slope * x })),
          colour: 'var(--danger)',
          dashed: true,
        },
      ]
    : [];

  return (
    <div className="card">
      <h2>Line the beaker up against the body</h2>
      <h3>What the blood did</h3>
      <ProfileInput
        sources={sources}
        times={times}
        setTimes={setTimes}
        values={values}
        setValues={setValues}
        valueLabel="Plasma concentration"
      />
      <h3>What the gel released</h3>
      <div className="grid two">
        <Numbers label="Release times (h)" value={releaseTimes} onChange={setReleaseTimes} sources={sources} takeTimes />
        <Numbers label="Percentage released" value={released} onChange={setReleased} sources={sources} placeholder="0, 18, 32, 50" />
      </div>
      <div className="grid two">
        <label className="field">
          <span className="lbl">How to work out what entered the blood</span>
          <select aria-label="Deconvolution method" value={method} onChange={(e) => setMethod(e.target.value as 'wagner' | 'deconvolve')}>
            <option value="wagner">Wagner-Nelson (one compartment)</option>
            <option value="deconvolve">Numerical deconvolution (uses a fitted unit response)</option>
          </select>
        </label>
        <Num label="Elimination rate constant, if you know it" value={k} onChange={setK} unit="1/h" placeholder="left blank: taken from the tail" />
        <Num label="Dose given" value={dose} onChange={setDose} />
        <label className="field">
          <span className="lbl">Time scaling</span>
          <label className="row small" style={{ gap: '0.4rem', alignItems: 'center' }}>
            <input type="checkbox" checked={scaleTime} onChange={(e) => setScaleTime(e.target.checked)} />
            Let the beaker run on a different clock
          </label>
        </label>
      </div>
      {!absorbed ? (
        <p className="small muted">Type the blood curve first — at least four points, with a falling tail.</p>
      ) : (
        <>
          <LineChart series={curves} xLabel="Time (h)" yLabel="Cumulative percentage" label="Released and absorbed against time" />
          <Legend series={curves} />
          {correlation && (
            <>
              <div className={correlation.r2 >= 0.95 ? 'banner info' : 'banner warn'}>
                <div>
                  <strong>Level A correlation</strong>
                  <p style={{ margin: '0.3rem 0 0' }}>{correlation.note}</p>
                </div>
              </div>
              <Rows
                rows={[
                  { label: 'Slope', value: fmt(correlation.slope, 5), strong: true },
                  { label: 'Intercept', value: fmt(correlation.intercept, 5) },
                  { label: 'R²', value: fmt(correlation.r2, 5), strong: true },
                  { label: 'Pairs used', value: String(correlation.pairs.length) },
                  ...(correlation.timeScale
                    ? [
                        {
                          label: 'Time scaling found',
                          value: `in-vivo time = ${fmt(correlation.timeScale.a, 4)} × in-vitro time ${correlation.timeScale.b >= 0 ? '+' : '−'} ${fmt(Math.abs(correlation.timeScale.b), 4)} h`,
                        },
                      ]
                    : []),
                ]}
              />
              <LineChart series={scatter} xLabel="Percentage released in vitro" yLabel="Percentage absorbed in vivo" label="Percentage absorbed against percentage released" />
              <Legend series={scatter} />
            </>
          )}
          <h3>Does the correlation predict?</h3>
          <p className="small muted">
            Put in the Cmax and AUC your correlation predicts for this formulation. The usual internal-validation limits
            are 10 % on average and 15 % for either one on its own.
          </p>
          <div className="grid two">
            <Num label="Predicted Cmax" value={predCmax} onChange={setPredCmax} />
            <Num label="Predicted AUC" value={predAuc} onChange={setPredAuc} />
          </div>
          {errors && (
            <div className={errors.passes ? 'banner info' : 'banner warn'}>
              <div>
                <p style={{ margin: '0 0 0.4rem' }}>{errors.note}</p>
                <table className="data small">
                  <thead>
                    <tr>
                      <th>What</th>
                      <th>Measured</th>
                      <th>Predicted</th>
                      <th>Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {errors.rows.map((r) => (
                      <tr key={r.name}>
                        <th>{r.name}</th>
                        <td>{fmt(r.observed, 5)}</td>
                        <td>{fmt(r.predicted, 5)}</td>
                        <td className="result">{fmt(r.percentError, 3)} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Keep
            make={() =>
              !correlation
                ? null
                : {
                    title: `Level A correlation, ${correlation.pairs.length} pairs`,
                    method: method === 'wagner' ? 'Wagner-Nelson and Level A correlation' : 'Numerical deconvolution and Level A correlation',
                    parameters: asLines([
                      { label: 'Blood times (h)', value: blood.map((p) => p.time).join(', ') },
                      { label: 'Plasma concentrations', value: blood.map((p) => p.concentration).join(', ') },
                      { label: 'Release times (h)', value: release.map((r) => r.time).join(', ') },
                      { label: 'Percentage released', value: release.map((r) => r.percent).join(', ') },
                      { label: 'Dose', value: dose },
                      { label: 'Elimination rate constant given', value: k },
                      { label: 'Time scaling searched', value: scaleTime ? 'yes' : 'no' },
                    ]),
                    findings: asLines([
                      { label: 'Slope', value: fmt(correlation.slope, 5) },
                      { label: 'Intercept', value: fmt(correlation.intercept, 5) },
                      { label: 'R²', value: fmt(correlation.r2, 5) },
                      {
                        label: 'Time scaling found',
                        value: correlation.timeScale
                          ? `in-vivo time = ${fmt(correlation.timeScale.a, 4)} × in-vitro time + ${fmt(correlation.timeScale.b, 4)} h`
                          : '',
                      },
                      { label: 'Note', value: correlation.note },
                      { label: 'Prediction error', value: errors ? errors.note : '' },
                    ]),
                    curve: (absorbed ?? []).map((a) => ({ t: a.time, value: a.percent })),
                  }
            }
          />
        </>
      )}
    </div>
  );
}

// ---------------- whole-body model ----------------

type KpMode = 'predict' | 'flat' | 'manual';

function PbpkBench() {
  const [speciesId, setSpeciesId] = useState('human');
  const [weight, setWeight] = useState('');
  const [logP, setLogP] = useState('1.9');
  const [pKa, setPKa] = useState('9.7');
  const [kind, setKind] = useState<'acid' | 'base' | 'neutral'>('base');
  const [fuP, setFuP] = useState('0.6');
  const [bp, setBp] = useState('1');
  const [clint, setClint] = useState('120');
  const [clr, setClr] = useState('6');
  const [kpMode, setKpMode] = useState<KpMode>('predict');
  const [kpMethod, setKpMethod] = useState<KpMethod | 'auto'>('auto');
  const [manualKp, setManualKp] = useState<Record<string, string>>({});
  const [route, setRoute] = useState<'iv' | 'infusion' | 'nasal'>('nasal');
  const [dose, setDose] = useState('5');
  const [infusionHours, setInfusionHours] = useState('1');
  const [ka, setKa] = useState('1.2');
  const [kmc, setKmc] = useState('0.6');
  const [kdb, setKdb] = useState('0.3');
  const [gut, setGut] = useState('0');
  const [hours, setHours] = useState('24');
  const [logScale, setLogScale] = useState(false);

  const base = SPECIES.find((s) => s.id === speciesId) ?? HUMAN;
  const wanted = Number(weight);
  const species: Species = Number.isFinite(wanted) && wanted > 0 ? scaleSpecies(base, wanted) : base;

  const num = (s: string, fallback = 0) => {
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  };

  const chemistry = {
    logP: num(logP),
    pKa: kind === 'neutral' ? undefined : num(pKa, 7.4),
    kind,
    fuP: Math.min(1, Math.max(1e-4, num(fuP, 1))),
    bloodPlasma: Math.max(0.05, num(bp, 1)),
  };
  const prediction = useMemo(
    () => predictPartitioning(species, chemistry, kpMethod === 'auto' ? suggestedKpMethod(chemistry) : kpMethod),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [speciesId, weight, logP, pKa, kind, fuP, bp, kpMethod],
  );
  const predicted = prediction.kp;

  const kp = useMemo(() => {
    if (kpMode === 'flat') return flatKp(species, 1);
    if (kpMode === 'predict') return predicted;
    const out: Record<string, number> = {};
    for (const t of species.tissues) {
      const typed = Number(manualKp[t.id]);
      out[t.id] = Number.isFinite(typed) && typed > 0 ? typed : predicted[t.id];
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kpMode, predicted, manualKp, speciesId, weight]);

  const drug: DrugParameters = {
    name: 'This drug',
    fuP: Math.min(1, Math.max(1e-4, num(fuP, 1))),
    bloodPlasma: Math.max(0.05, num(bp, 1)),
    intrinsicClearance: Math.max(0, num(clint)),
    renalClearance: Math.max(0, num(clr)),
    kp,
  };
  const amount = Math.max(0, num(dose));
  const dosing =
    route === 'iv'
      ? { ivBolus: amount }
      : route === 'infusion'
        ? { infusionRate: amount / Math.max(0.01, num(infusionHours, 1)), infusionHours: Math.max(0.01, num(infusionHours, 1)) }
        : {
            nasalDose: amount,
            nasalKa: Math.max(0, num(ka)),
            mucociliaryK: Math.max(0, num(kmc)),
            noseToBrainK: Math.max(0, num(kdb)),
            swallowedAbsorbed: Math.max(0, num(gut)),
          };
  const opts = { hours: Math.max(0.5, num(hours, 24)), outputPoints: 241 };

  const run: Simulation | null = useMemo(
    () => simulate(species, drug, dosing, opts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [speciesId, weight, fuP, bp, clint, clr, kp, route, dose, infusionHours, ka, kmc, kdb, gut, hours],
  );
  const effects = useMemo(
    () => (run ? sensitivity(species, drug, dosing, opts, 'brainAuc') : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run],
  );

  const anat = anatomy(species);
  const curves: Series[] = run
    ? [
        { name: 'Plasma', points: run.times.map((t, i) => ({ x: t, y: run.plasma[i] })) },
        ...(['brain', 'liver', 'kidney'] as const).flatMap((id, j): Series[] => {
          const tissue = run.tissues.find((t) => t.id === id);
          if (!tissue) return [];
          return [
            {
              name: tissue.name,
              points: run.times.map((t, i) => ({ x: t, y: tissue.concentration[i] })),
              colour: ['var(--ok)', '#8a5cf6', '#d97706'][j],
            },
          ];
        }),
      ]
    : [];

  return (
    <div className="card">
      <h2>Whole-body model</h2>
      <div className="banner warn">
        <p style={{ margin: 0 }}>
          The organ volumes and blood flows below are the commonly quoted literature values. Check them against the source
          you actually cite, change anything that differs, and report in the thesis which values you used.
        </p>
      </div>

      <h3>Who</h3>
      <div className="grid two">
        <label className="field">
          <span className="lbl">Species</span>
          <select aria-label="Species" value={speciesId} onChange={(e) => setSpeciesId(e.target.value)}>
            {SPECIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <Num label="Body weight, if different" value={weight} onChange={setWeight} unit="kg" placeholder={String(base.bodyWeight)} />
      </div>
      <p className="small muted">
        Body weight {fmt(species.bodyWeight, 4)} kg, cardiac output {fmt(anat.cardiacOutput, 4)} L/h, blood volume{' '}
        {fmt(anat.bloodVolume, 4)} L. A different weight scales the cardiac output by the three-quarter power, as is usual.
      </p>

      <h3>The drug</h3>
      <div className="grid two">
        <Num label="log P" value={logP} onChange={setLogP} />
        <label className="field">
          <span className="lbl">Ionisation</span>
          <select aria-label="Ionisation" value={kind} onChange={(e) => setKind(e.target.value as 'acid' | 'base' | 'neutral')}>
            <option value="base">Base (most 5-HT1 agonists)</option>
            <option value="acid">Acid</option>
            <option value="neutral">Neither</option>
          </select>
        </label>
        {kind !== 'neutral' && <Num label="pKa" value={pKa} onChange={setPKa} />}
        <Num label="Unbound fraction in plasma" value={fuP} onChange={setFuP} placeholder="0 to 1" />
        <Num label="Blood-to-plasma ratio" value={bp} onChange={setBp} />
        <Num label="Intrinsic hepatic clearance" value={clint} onChange={setClint} unit="L/h, unbound, whole liver" />
        <Num label="Renal clearance" value={clr} onChange={setClr} unit="L/h of plasma" />
      </div>

      <h3>How it spreads into the tissues</h3>
      <div className="row tabs" style={{ flexWrap: 'wrap' }}>
        <button className={kpMode === 'predict' ? 'primary' : ''} onClick={() => setKpMode('predict')}>
          Predict from log P
        </button>
        <button className={kpMode === 'manual' ? 'primary' : ''} onClick={() => setKpMode('manual')}>
          Type them in
        </button>
        <button className={kpMode === 'flat' ? 'primary' : ''} onClick={() => setKpMode('flat')}>
          All equal to 1
        </button>
      </div>
      {kpMode === 'predict' && (
        <label className="field">
          <span className="lbl">Which method</span>
          <select aria-label="Partition coefficient method" value={kpMethod} onChange={(e) => setKpMethod(e.target.value as KpMethod | 'auto')}>
            <option value="auto">Let the app choose from the chemistry</option>
            <option value="rodgers">Rodgers and Rowland — for bases, uses the blood-to-plasma ratio</option>
            <option value="poulin">Poulin and Theil — fat, phospholipid and water only</option>
          </select>
        </label>
      )}
      <p className="small muted">
        {kpMode === 'predict'
          ? prediction.note
          : kpMode === 'manual'
            ? 'Measured partition coefficients, if you have them. Anything left blank falls back to the prediction.'
            : 'Every tissue the same as the plasma: useful for checking the model, not for a real drug.'}
      </p>
      {kpMode === 'predict' && prediction.method === 'rodgers' && (
        <p className="small muted">
          A base is protonated inside the cell, where the pH is lower, so more of it is held there than the pH of plasma
          would suggest, and the cation sticks to the acidic phospholipid of the membranes. How strongly it sticks is not
          guessed: it is worked backwards from the blood-to-plasma ratio you measured, because red cells are a tissue
          whose partitioning can actually be measured. So that ratio matters here — get it from your own data if you can.
        </p>
      )}
      <table className="data small">
        <thead>
          <tr>
            <th>Organ</th>
            <th>Volume (L)</th>
            <th>Blood flow (L/h)</th>
            <th>Tissue-to-plasma ratio</th>
          </tr>
        </thead>
        <tbody>
          {species.tissues.map((t) => (
            <tr key={t.id}>
              <th>{t.name}</th>
              <td>{fmt(anat.volumes[t.id], 4)}</td>
              <td>{fmt(anat.flows[t.id], 4)}</td>
              <td>
                {kpMode === 'manual' ? (
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Tissue-to-plasma ratio for ${t.name}`}
                    value={manualKp[t.id] ?? ''}
                    placeholder={fmt(predicted[t.id], 4)}
                    onChange={(e) => setManualKp((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  />
                ) : (
                  fmt(kp[t.id], 4)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>The dose</h3>
      <div className="grid two">
        <label className="field">
          <span className="lbl">How it is given</span>
          <select aria-label="How the dose is given" value={route} onChange={(e) => setRoute(e.target.value as 'iv' | 'infusion' | 'nasal')}>
            <option value="nasal">Into the nose</option>
            <option value="iv">Straight into a vein, all at once</option>
            <option value="infusion">Infused into a vein</option>
          </select>
        </label>
        <Num label="Dose" value={dose} onChange={setDose} unit="mg" />
        {route === 'infusion' && <Num label="Over how long" value={infusionHours} onChange={setInfusionHours} unit="h" />}
        {route === 'nasal' && (
          <>
            <Num label="Absorption into the blood" value={ka} onChange={setKa} unit="1/h" />
            <Num label="Mucociliary clearance (swallowed)" value={kmc} onChange={setKmc} unit="1/h" />
            <Num label="Direct nose-to-brain transfer" value={kdb} onChange={setKdb} unit="1/h" />
            <Num label="Swallowed drug later absorbed from the gut" value={gut} onChange={setGut} unit="1/h" />
          </>
        )}
        <Num label="Simulate for" value={hours} onChange={setHours} unit="h" />
      </div>

      {!run ? (
        <p className="small muted">Put in a dose greater than zero.</p>
      ) : (
        <>
          <div className="banner info">
            <p style={{ margin: 0 }}>{run.note}</p>
          </div>
          <label className="row small" style={{ gap: '0.4rem', alignItems: 'center' }}>
            <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} />
            Log scale
          </label>
          <LineChart series={curves} xLabel="Time (h)" yLabel="Concentration (mg/L)" logY={logScale} label="Predicted concentration in the plasma and the organs" />
          <Legend series={curves} />
          <Rows
            rows={[
              { label: 'Plasma Cmax', value: `${fmt(run.plasmaCmax, 5)} mg/L at ${fmt(run.plasmaTmax, 4)} h`, strong: true },
              { label: 'Plasma AUC (venous, what you would sample)', value: fmt(run.plasmaAuc, 5) },
              { label: 'Plasma AUC (arterial, equals dose over clearance)', value: fmt(run.arterialPlasmaAuc, 5) },
              { label: 'Brain AUC', value: fmt(run.brainAuc, 5), strong: true },
              { label: 'Brain-to-plasma exposure ratio', value: fmt(run.brainPlasmaRatio, 4), strong: true },
              { label: 'Systemic clearance', value: `${fmt(run.systemicClearance, 5)} L/h` },
              { label: 'Fraction of the dose reaching the blood', value: `${fmt(run.bioavailability * 100, 4)} %` },
              { label: 'Worst drift in the total amount', value: `${(run.massBalanceError * 100).toExponential(2)} % of the dose` },
            ]}
          />
          <h3>Every organ</h3>
          <table className="data small">
            <thead>
              <tr>
                <th>Organ</th>
                <th>Cmax (mg/L)</th>
                <th>Tmax (h)</th>
                <th>AUC</th>
                <th>AUC ÷ plasma AUC</th>
              </tr>
            </thead>
            <tbody>
              {run.tissues.map((t) => (
                <tr key={t.id}>
                  <th>{t.name}</th>
                  <td>{fmt(t.cmax, 5)}</td>
                  <td>{fmt(t.tmax, 4)}</td>
                  <td>{fmt(t.auc, 5)}</td>
                  <td className={t.id === 'brain' ? 'result' : undefined}>{fmt(t.auc / run.plasmaAuc, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {effects.length > 0 && (
            <>
              <h3>Which numbers the answer depends on</h3>
              <p className="small muted">
                Each parameter turned 20 % up and 20 % down in turn, and what that does to the brain exposure. The ones at
                the top are the ones worth measuring properly.
              </p>
              <table className="data small">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>20 % lower</th>
                    <th>20 % higher</th>
                    <th>Swing</th>
                  </tr>
                </thead>
                <tbody>
                  {effects.map((e) => (
                    <tr key={e.parameter}>
                      <th>{e.parameter}</th>
                      <td>{fmt(e.low, 5)}</td>
                      <td>{fmt(e.high, 5)}</td>
                      <td className="result">{fmt(e.effect, 3)} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <Keep
            make={() => ({
              title: `Whole-body model, ${species.name}, ${route === 'nasal' ? 'nasal' : route === 'iv' ? 'intravenous bolus' : 'infusion'} ${dose} mg`,
              method: 'Physiologically based model (perfusion limited)',
              parameters: asLines([
                { label: 'Species', value: `${species.name}, ${fmt(species.bodyWeight, 4)} kg` },
                { label: 'Cardiac output', value: `${fmt(anat.cardiacOutput, 4)} L/h` },
                { label: 'log P', value: logP },
                { label: 'Ionisation', value: kind === 'neutral' ? 'neither acid nor base' : `${kind}, pKa ${pKa}` },
                { label: 'Unbound fraction in plasma', value: fuP },
                { label: 'Blood-to-plasma ratio', value: bp },
                { label: 'Intrinsic hepatic clearance (L/h)', value: clint },
                { label: 'Renal clearance (L/h)', value: clr },
                {
                  label: 'Partition coefficients',
                  value:
                    (kpMode === 'predict'
                      ? `predicted (${prediction.method === 'rodgers' ? 'Rodgers and Rowland' : 'Poulin and Theil'}): `
                      : kpMode === 'manual'
                        ? 'entered by hand: '
                        : 'all equal to 1: ') +
                    species.tissues.map((t) => `${t.name} ${fmt(kp[t.id], 4)}`).join(', '),
                },
                { label: 'Dose', value: `${dose} mg, ${route === 'nasal' ? 'into the nose' : route === 'iv' ? 'intravenous bolus' : `infused over ${infusionHours} h`}` },
                {
                  label: 'Nasal rate constants (1/h)',
                  value: route === 'nasal' ? `absorption ${ka}, mucociliary ${kmc}, direct nose-to-brain ${kdb}, gut pick-up ${gut}` : '',
                },
                { label: 'Simulated for', value: `${hours} h` },
              ]),
              findings: asLines([
                { label: 'Plasma Cmax', value: `${fmt(run.plasmaCmax, 5)} mg/L at ${fmt(run.plasmaTmax, 4)} h` },
                { label: 'Plasma AUC (venous)', value: fmt(run.plasmaAuc, 5) },
                { label: 'Plasma AUC (arterial)', value: fmt(run.arterialPlasmaAuc, 5) },
                { label: 'Brain AUC', value: fmt(run.brainAuc, 5) },
                { label: 'Brain-to-plasma exposure ratio', value: fmt(run.brainPlasmaRatio, 4) },
                { label: 'Systemic clearance', value: `${fmt(run.systemicClearance, 5)} L/h` },
                { label: 'Fraction reaching the blood', value: `${fmt(run.bioavailability * 100, 4)} %` },
                {
                  label: 'Per organ (Cmax, Tmax, AUC)',
                  value: run.tissues.map((t) => `${t.name} ${fmt(t.cmax, 4)} mg/L at ${fmt(t.tmax, 3)} h, AUC ${fmt(t.auc, 4)}`).join('; '),
                },
                {
                  label: 'Most influential parameters for brain exposure',
                  value: effects.slice(0, 4).map((e) => `${e.parameter} ${fmt(e.effect, 3)} %`).join('; '),
                },
                { label: 'Note', value: run.note },
              ]),
              // thinned to about forty rows: enough for the chart in the report
              // without burying the entry in numbers
              curve: run.times
                .map((t, i) => ({ t, value: run.plasma[i] }))
                .filter((_, i, all) => i % Math.max(1, Math.ceil(all.length / 40)) === 0 || i === all.length - 1),
            })}
          />
        </>
      )}
      <p className="small muted">
        Reference physiology: {base.name}. {base === RAT ? 'Rat' : 'Human'} organ volumes and blood flows as commonly
        tabulated; partition coefficients predicted, not measured. Nothing here replaces an animal or clinical study.
      </p>
    </div>
  );
}
