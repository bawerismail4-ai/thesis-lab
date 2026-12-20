// The rheology bench: paste what the rheometer gave you and get the flow
// model, the thixotropy numbers and the gel point, with a sentence you can
// put in the discussion.
//
// Everything is worked out on this device. Nothing is sent anywhere.

import { useMemo, useState } from 'react';
import { fmt } from '../calc/stats';
import {
  analyseFlow,
  analyseOscillation,
  hysteresis,
  sprayability,
  structureRecovery,
  type FlowPoint,
  type OscPoint,
} from '../calc/rheology';
import { LineChart, Legend, type Series } from '../ui/Charts';

type Bench = 'flow' | 'thixo' | 'osc';

const BENCHES: { id: Bench; icon: string; name: string; blurb: string }[] = [
  { id: 'flow', icon: '🌊', name: 'Flow curve', blurb: 'Fit the five flow models and read the yield stress and shear thinning.' },
  { id: 'thixo', icon: '🔁', name: 'Thixotropy', blurb: 'Hysteresis loop area, and how fast the structure comes back.' },
  { id: 'osc', icon: '〰️', name: 'Oscillation', blurb: "G' and G'', tan delta, the gel point and the linear region." },
];

/** Read two or three numbers per line, separated by anything that is not part of a number. */
export function parseRows(text: string, columns: number): number[][] {
  const out: number[][] = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    const nums = (t.match(/-?\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')));
    if (nums.length >= columns && nums.every((n) => Number.isFinite(n))) out.push(nums.slice(0, columns));
  }
  return out;
}

const toFlow = (text: string): FlowPoint[] =>
  parseRows(text, 2).map(([shear, stress]) => ({ shear, stress }));

const toOsc = (text: string): OscPoint[] =>
  parseRows(text, 3).map(([x, gPrime, gDoublePrime]) => ({ x, gPrime, gDoublePrime }));

function Pasted({
  label,
  help,
  value,
  onChange,
  rows = 7,
  placeholder,
  count,
}: {
  label: string;
  help: string;
  value: string;
  onChange: (s: string) => void;
  rows?: number;
  placeholder: string;
  count: number;
}) {
  return (
    <label className="field">
      <span className="lbl">{label}</span>
      <textarea aria-label={label} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <span className="help">
        {count === 0 ? help : `${count} usable row${count === 1 ? '' : 's'} read. ${help}`}
      </span>
    </label>
  );
}

export function RheologyBench() {
  const [bench, setBench] = useState<Bench>('flow');
  return (
    <div>
      <div className="row tabs">
        {BENCHES.map((b) => (
          <button key={b.id} className={bench === b.id ? 'primary' : ''} onClick={() => setBench(b.id)}>
            {b.icon} {b.name}
          </button>
        ))}
      </div>
      <p className="small muted">{BENCHES.find((b) => b.id === bench)?.blurb}</p>
      <div className="banner info">
        <div>
          <strong>Units, before you paste anything.</strong>
          <p className="small" style={{ margin: '0.3rem 0 0' }}>
            Shear rate in reciprocal seconds (1/s), shear stress in pascals (Pa), viscosity in pascal-seconds (Pa·s) and
            the moduli in pascals. If your instrument reports centipoise or millipascal-seconds, divide by 1000 first:
            1 Pa·s = 1000 cP. Mixing units is the commonest way to get a wrong answer here.
          </p>
        </div>
      </div>
      {bench === 'flow' ? <Flow /> : bench === 'thixo' ? <Thixotropy /> : <Oscillation />}
    </div>
  );
}

// ---------------- flow curve ----------------

const FLOW_EXAMPLE = `0.1\t0.9
0.3\t1.5
1\t2.4
3\t3.8
10\t6.2
30\t9.9
100\t16
300\t26
1000\t42`;

function Flow() {
  const [text, setText] = useState('');
  const [restShear, setRestShear] = useState(10);
  const [deviceShear, setDeviceShear] = useState(3000);
  const points = useMemo(() => toFlow(text), [text]);
  const a = useMemo(() => analyseFlow(points), [points]);
  const spray = useMemo(() => sprayability(a.best, { restShear, deviceShear }), [a.best, restShear, deviceShear]);

  const curves: Series[] = a.best
    ? [
        { name: 'Measured', points: a.points.map((p) => ({ x: p.shear, y: p.stress })), markers: true },
        { name: a.best.name, points: a.best.predicted.map((p) => ({ x: p.shear, y: p.stress })) },
      ]
    : [];
  const viscosity: Series[] = a.viscosity.length
    ? [{ name: 'Apparent viscosity', points: a.viscosity.map((p) => ({ x: p.shear, y: p.eta })), markers: true }]
    : [];

  return (
    <div className="grid two">
      <div className="card">
        <h2>1. Paste the flow curve</h2>
        <Pasted
          label="Shear rate and shear stress"
          help="One reading per line: shear rate, then shear stress. Tabs, commas or spaces between them. Paste straight from the instrument export or from a spreadsheet."
          value={text}
          onChange={setText}
          rows={9}
          placeholder={FLOW_EXAMPLE}
          count={points.length}
        />
        <button className="ghost small" onClick={() => setText(FLOW_EXAMPLE)}>
          Fill in an example
        </button>
        {a.warnings.map((w) => (
          <div key={w} className="banner warn">
            <div className="small">{w}</div>
          </div>
        ))}
        <div className="grid two">
          <label className="field">
            <span className="lbl">Resting shear rate (1/s)</span>
            <input
              type="number"
              aria-label="Resting shear rate"
              value={restShear}
              onChange={(e) => setRestShear(Number(e.target.value))}
            />
            <span className="help">What the gel feels sitting on the mucosa. Set it from your own reference.</span>
          </label>
          <label className="field">
            <span className="lbl">Shear rate in the device (1/s)</span>
            <input
              type="number"
              aria-label="Shear rate in the device"
              value={deviceShear}
              onChange={(e) => setDeviceShear(Number(e.target.value))}
            />
            <span className="help">What it feels passing through the actuator. Thousands, typically.</span>
          </label>
        </div>
      </div>

      <div className="card">
        <h2>2. What the curve says</h2>
        {!a.best ? (
          <p className="small muted">Paste at least four readings to fit a model.</p>
        ) : (
          <>
            <div className="banner info">
              <div>
                <strong>Best fit: {a.best.name}</strong>
                <p className="small" style={{ margin: '0.3rem 0 0' }}>{a.best.note}</p>
              </div>
            </div>
            <table className="data small">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Parameters</th>
                  <th>R²</th>
                  <th>RMSE (Pa)</th>
                  <th>AICc</th>
                </tr>
              </thead>
              <tbody>
                {[...a.fits]
                  .sort((x, y) => x.aicc - y.aicc)
                  .map((f) => (
                    <tr key={f.id} className={f.id === a.best?.id ? 'center-run' : undefined}>
                      <td>
                        {f.name}
                        <div className="muted" style={{ fontSize: '0.75em' }}>{f.equation}</div>
                      </td>
                      <td>
                        {f.params.map((p) => (
                          <div key={p.key}>
                            {p.label} = <span className="result">{fmt(p.value, 4)}</span> {p.unit}
                          </div>
                        ))}
                      </td>
                      <td className="result">{fmt(f.r2, 4)}</td>
                      <td className="result">{fmt(f.rmse, 3)}</td>
                      <td className="result">{fmt(f.aicc, 3)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="small muted">
              The best fit is the one with the smallest corrected AIC, which rewards a close fit and penalises extra
              parameters. Herschel-Bulkley will almost always have the highest R² because it has three parameters; AICc
              is what tells you whether that third parameter earned its place.
            </p>

            <h3>Sprayability</h3>
            <div className={spray.verdict === 'sprayable' ? 'banner info' : 'banner warn'}>
              <div>
                <strong>
                  {spray.verdict === 'sprayable'
                    ? 'Should spray and then stay put'
                    : spray.verdict === 'borderline'
                      ? 'Borderline'
                      : spray.verdict === 'too thick'
                        ? 'Probably too thick for the pump'
                        : spray.verdict === 'too thin'
                          ? 'Probably too thin to stay put'
                          : 'Fit a model first'}
                </strong>
                <p className="small" style={{ margin: '0.3rem 0 0' }}>{spray.reading}</p>
              </div>
            </div>
            <p className="small muted">
              This is read off the fitted model at two shear rates, so it is an extrapolation if those rates lie outside
              the ones you measured. It is a guide for choosing which formulations to put through the spray device, not
              a substitute for measuring shot weight and droplet size.
            </p>
          </>
        )}
      </div>

      {a.best && (
        <>
          <div className="card">
            <h3>Flow curve</h3>
            <LineChart series={curves} xLabel="Shear rate (1/s)" yLabel="Shear stress (Pa)" logX />
            <Legend series={curves} />
          </div>
          <div className="card">
            <h3>Apparent viscosity</h3>
            <LineChart series={viscosity} xLabel="Shear rate (1/s)" yLabel="Viscosity (Pa·s)" logX logY />
            {a.thinningRatio !== null && a.lowShear && a.highShear && (
              <p className="small">
                Viscosity falls from <span className="result">{fmt(a.lowShear.eta, 4)}</span> Pa·s at{' '}
                {fmt(a.lowShear.shear, 3)} 1/s to <span className="result">{fmt(a.highShear.eta, 4)}</span> Pa·s at{' '}
                {fmt(a.highShear.shear, 3)} 1/s, a <span className="result">{fmt(a.thinningRatio, 3)}</span>-fold drop
                across the measured range.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- thixotropy ----------------

function Thixotropy() {
  const [up, setUp] = useState('');
  const [down, setDown] = useState('');
  const [baseline, setBaseline] = useState(10);
  const [sheared, setSheared] = useState(0.5);
  const [recovery, setRecovery] = useState('');
  const [target, setTarget] = useState(80);

  const upPts = useMemo(() => toFlow(up), [up]);
  const downPts = useMemo(() => toFlow(down), [down]);
  const loop = useMemo(() => hysteresis(upPts, downPts), [upPts, downPts]);
  const recPts = useMemo(() => parseRows(recovery, 2).map(([t, eta]) => ({ t, eta })), [recovery]);
  const rec = useMemo(() => structureRecovery(baseline, sheared, recPts, target), [baseline, sheared, recPts, target]);

  const loopSeries: Series[] = loop
    ? [
        { name: 'Up (shear rate rising)', points: upPts.map((p) => ({ x: p.shear, y: p.stress })) },
        { name: 'Down (shear rate falling)', points: downPts.map((p) => ({ x: p.shear, y: p.stress })), dashed: true },
      ]
    : [];
  const recSeries: Series[] = rec
    ? [{ name: '% of resting viscosity', points: rec.curve.map((p) => ({ x: p.t, y: p.percent })) }]
    : [];

  return (
    <div className="grid two">
      <div className="card">
        <h2>Hysteresis loop</h2>
        <p className="small muted">
          Ramp the shear rate up and then straight back down, and paste both halves. The area between the curves is how
          much structure the shearing broke and had not rebuilt by the time the ramp came back.
        </p>
        <Pasted
          label="Up curve: shear rate and stress"
          help="The ascending ramp."
          value={up}
          onChange={setUp}
          placeholder={'0.1\t0.9\n1\t2.4\n10\t6.2\n100\t16'}
          count={upPts.length}
        />
        <Pasted
          label="Down curve: shear rate and stress"
          help="The descending ramp, at the same shear rates."
          value={down}
          onChange={setDown}
          placeholder={'0.1\t0.6\n1\t1.7\n10\t4.6\n100\t13'}
          count={downPts.length}
        />
        {loop && (
          <div className="banner info">
            <div>
              <strong>Loop area {fmt(loop.area, 4)} Pa/s ({fmt(loop.percent, 3)} % of the up curve)</strong>
              <p className="small" style={{ margin: '0.3rem 0 0' }}>{loop.reading}</p>
            </div>
          </div>
        )}
        {loop && (
          <>
            <LineChart series={loopSeries} xLabel="Shear rate (1/s)" yLabel="Shear stress (Pa)" logX />
            <Legend series={loopSeries} />
            <p className="small muted">
              The loop area depends on the ramp rate and on how long you held the top shear rate, so it is only
              comparable between your own formulations run the same way. Report the ramp programme with the number.
            </p>
          </>
        )}
      </div>

      <div className="card">
        <h2>Structure recovery (three-interval test)</h2>
        <p className="small muted">
          Rest, then a burst of high shear like the one inside the actuator, then rest again. What matters for a nasal
          spray is how much viscosity comes back, and how fast.
        </p>
        <div className="grid two">
          <label className="field">
            <span className="lbl">Resting viscosity (Pa·s)</span>
            <input type="number" aria-label="Resting viscosity" value={baseline} onChange={(e) => setBaseline(Number(e.target.value))} />
            <span className="help">Mean of the first, undisturbed interval.</span>
          </label>
          <label className="field">
            <span className="lbl">Viscosity under high shear (Pa·s)</span>
            <input type="number" aria-label="Viscosity under high shear" value={sheared} onChange={(e) => setSheared(Number(e.target.value))} />
            <span className="help">Mean of the second interval.</span>
          </label>
        </div>
        <Pasted
          label="Recovery: seconds and viscosity"
          help="The third interval: time from the end of the high-shear burst, then viscosity."
          value={recovery}
          onChange={setRecovery}
          placeholder={'0\t2\n10\t5\n20\t8\n30\t9'}
          count={recPts.length}
        />
        <label className="field">
          <span className="lbl">Recovery target (%)</span>
          <input type="number" aria-label="Recovery target" value={target} onChange={(e) => setTarget(Number(e.target.value))} />
          <span className="help">The percentage of resting viscosity you are calling recovered. Set it in advance and say so.</span>
        </label>
        {rec && (
          <>
            <div className={rec.finalPercent >= target ? 'banner info' : 'banner warn'}>
              <div>
                <strong>
                  Broken down by {fmt(rec.breakdown, 3)} %, recovered to {fmt(rec.finalPercent, 3)} %
                </strong>
                <p className="small" style={{ margin: '0.3rem 0 0' }}>{rec.reading}</p>
              </div>
            </div>
            <LineChart series={recSeries} xLabel="Seconds after shearing" yLabel="% of resting viscosity" />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------- oscillation ----------------

const OSC_EXAMPLE = `0\t1.2\t4.1
2\t2.0\t3.1
4\t4.4\t2.2
6\t9.0\t1.8
8\t14\t1.6`;

function Oscillation() {
  const [text, setText] = useState('');
  const [label, setLabel] = useState('calcium (mM)');
  const points = useMemo(() => toOsc(text), [text]);
  const a = useMemo(() => analyseOscillation(points, label), [points, label]);

  const series: Series[] = a.points.length
    ? [
        { name: "G' (storage)", points: a.points.map((p) => ({ x: p.x, y: p.gPrime })) },
        { name: "G'' (loss)", points: a.points.map((p) => ({ x: p.x, y: p.gDoublePrime })), dashed: true },
      ]
    : [];

  return (
    <div className="grid two">
      <div className="card">
        <h2>Paste the sweep</h2>
        <label className="field">
          <span className="lbl">What was swept</span>
          <input
            aria-label="What was swept"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="calcium (mM), temperature (C), strain (%), frequency (Hz)"
          />
          <span className="help">
            For an ion-triggered gel this is normally the cation concentration. For a strain sweep it is strain, and the
            answer you want is where the linear region ends.
          </span>
        </label>
        <Pasted
          label="Swept value, G' and G''"
          help="Three numbers per line: the swept value, then the storage modulus, then the loss modulus, both in Pa."
          value={text}
          onChange={setText}
          rows={9}
          placeholder={OSC_EXAMPLE}
          count={points.length}
        />
        <button className="ghost small" onClick={() => setText(OSC_EXAMPLE)}>
          Fill in an example
        </button>
        {a.warnings.map((w) => (
          <div key={w} className="banner warn">
            <div className="small">{w}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>What the sweep says</h2>
        <div className={a.crossover !== null ? 'banner info' : 'banner warn'}>
          <div>
            <strong>
              {a.crossover !== null ? `Crossover at ${fmt(a.crossover, 4)}` : 'No single crossover found'}
            </strong>
            <p className="small" style={{ margin: '0.3rem 0 0' }}>{a.reading}</p>
          </div>
        </div>
        {a.linearLimit !== null && (
          <p className="small">
            G′ stays within 5 % of its plateau of <span className="result">{fmt(a.plateau ?? 0, 4)}</span> Pa up to{' '}
            <span className="result">{fmt(a.linearLimit, 4)}</span>. Beyond that the measurement is outside the linear
            viscoelastic region, so any modulus quoted from there describes a structure that the measurement itself has
            broken.
          </p>
        )}
        {a.points.length > 0 && (
          <>
            <LineChart series={series} xLabel={label} yLabel="Modulus (Pa)" logY />
            <Legend series={series} />
            <table className="data small">
              <thead>
                <tr>
                  <th>{label}</th>
                  <th>G′ (Pa)</th>
                  <th>G″ (Pa)</th>
                  <th>tan δ</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {a.points.map((p, i) => (
                  <tr key={i}>
                    <td className="result">{fmt(p.x, 4)}</td>
                    <td className="result">{fmt(p.gPrime, 4)}</td>
                    <td className="result">{fmt(p.gDoublePrime, 4)}</td>
                    <td className="result">{Number.isFinite(p.tanDelta) ? fmt(p.tanDelta, 3) : '—'}</td>
                    <td>
                      <span className={p.state === 'gel' ? 'chip ok' : 'chip warn'}>
                        {p.state === 'gel' ? 'gel-like' : 'liquid-like'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small muted">
              tan δ is G″ divided by G′. Below 1 the elastic part dominates and the sample behaves as a gel; above 1 it
              behaves as a liquid. The point where tan δ passes 1 is the same crossing shown above.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
