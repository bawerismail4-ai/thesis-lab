// The calculators that belong to an intranasal in situ gel: tonicity, what a
// spray actually delivers, entrapment, mucoadhesion, reading a release study
// off the spectrophotometer, the diffusion cell, dilution plans and units.

import { useState } from 'react';
import {
  CONVERSIONS,
  COMMON_E_VALUES,
  cellArea,
  cumulativeRelease,
  entrapment,
  eValueFromFreezingPoint,
  eValueFromLiso,
  LISO_VALUES,
  microgramsPerMlToMicromolar,
  micromolarToMicrogramsPerMl,
  mucoadhesion,
  osmolarity,
  permeation,
  serialDilution,
  sprayDose,
  tonicityByEValue,
  tonicityByFreezingPoint,
} from '../calc/nasal';
import { fmt } from '../calc/stats';
import { parseNum } from '../ui/fields';
import { parseNumbers } from '../ui/numbers';
import { Answer, Num } from './Calculators';
import { WorkedExampleBox } from '../ui/WorkedExampleBox';
import { DEFAULT_REPEAT_MW, budget, readBudget, usable, workings } from '../calc/calcium';
import { Icon } from '../ui/Icon';

const n = (s: string) => parseNum(s);

/* ----------------------------------------------------- the calcium budget */

export function CalciumBudgetCalc() {
  const [gellan, setGellan] = useState('0.5');
  const [calcium, setCalcium] = useState('2.2');
  const [solParts, setSolParts] = useState('1');
  const [fluidParts, setFluidParts] = useState('4');
  const [mw, setMw] = useState(String(DEFAULT_REPEAT_MW));
  const [cic, setCic] = useState('');

  const input = {
    gellanPc: n(gellan) ?? 0,
    fluidCalcium: n(calcium) ?? 0,
    solParts: n(solParts) ?? 0,
    fluidParts: n(fluidParts) ?? 0,
    repeatMw: n(mw) ?? DEFAULT_REPEAT_MW,
    measuredCic: n(cic),
  };
  const ok = usable(input);
  const b = ok ? budget(input) : null;
  const verdict = b ? readBudget(b) : null;

  return (
    <div className="card">
      <h2>
        <Icon glyph={'\u{1F9EA}'} label="Calcium budget" /> Calcium budget
      </h2>
      <p className="small muted">
        Low-acyl gellan gels because calcium bridges the carboxylates on neighbouring chains. The
        nose supplies that calcium, and it does not supply much. This is the sum almost nobody does:
        whether the fluid actually brings enough calcium to bridge the polymer that lands in it.
      </p>
      <div className="grid two">
        <label>
          Gellan in the sol, % w/v
          <input inputMode="decimal" value={gellan} onChange={(e) => setGellan(e.target.value)} />
        </label>
        <label>
          Calcium in the nasal fluid, mM
          <input inputMode="decimal" value={calcium} onChange={(e) => setCalcium(e.target.value)} />
        </label>
        <label>
          Parts of sol
          <input inputMode="decimal" value={solParts} onChange={(e) => setSolParts(e.target.value)} />
        </label>
        <label>
          Parts of nasal fluid
          <input inputMode="decimal" value={fluidParts} onChange={(e) => setFluidParts(e.target.value)} />
        </label>
        <label>
          Repeat unit mass, g/mol
          <input inputMode="decimal" value={mw} onChange={(e) => setMw(e.target.value)} />
        </label>
        <label>
          Critical ionic concentration you measured, mM
          <input inputMode="decimal" value={cic} onChange={(e) => setCic(e.target.value)} />
        </label>
      </div>

      {!ok || !b || !verdict ? (
        <p className="small muted">
          Fill in the gellan, the fluid calcium and the two parts of the mixture.
        </p>
      ) : (
        <>
          <dl className="kv">
            <dt>Gellan after mixing</dt>
            <dd>{b.gellanAfter.toFixed(3)} % w/v</dd>
            <dt>Carboxylate groups</dt>
            <dd>{b.carboxylate.toFixed(2)} mM</dd>
            <dt>Calcium the stoichiometry asks for</dt>
            <dd>{b.demand.toFixed(2)} mM</dd>
            <dt>Calcium the fluid supplies</dt>
            <dd>{b.supply.toFixed(2)} mM</dd>
            <dt>Supply &divide; demand</dt>
            <dd>
              <strong>{b.ratio.toFixed(2)}</strong>
            </dd>
            {b.measuredRatio !== null && (
              <>
                <dt>Supply &divide; what you measured</dt>
                <dd>
                  <strong>{b.measuredRatio.toFixed(2)}</strong>
                </dd>
              </>
            )}
          </dl>
          <p
            className={
              verdict.reading === 'short' || verdict.reading === 'disagrees'
                ? 'danger'
                : verdict.reading === 'marginal'
                  ? 'warn'
                  : 'ok'
            }
          >
            <strong>{verdict.says}</strong>
          </p>
          <p className="small">{verdict.then}</p>
          <details>
            <summary className="small">The sum, written out for your methods</summary>
            <ul className="small">
              {workings(input, b).map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </details>
          <p className="small muted">
            The demand is stoichiometry, not a prediction: it assumes every carboxylate is available
            and every calcium ion bridges one. Sodium competes for the same sites and the helix has
            to form first, so a real system needs more. Only the critical ionic concentration you
            measure on the bench settles it &mdash; this sum tells you whether it is even possible.
          </p>
        </>
      )}
    </div>
  );
}


export function TonicityCalc() {
  const [rows, setRows] = useState([
    { name: '', percent: '', e: '' },
    { name: '', percent: '', e: '' },
  ]);
  const [volume, setVolume] = useState('10');
  const [fp, setFp] = useState('');
  const ingredients = rows
    .map((r) => ({ name: r.name || 'Ingredient', percent: n(r.percent) ?? 0, eValue: n(r.e) ?? 0 }))
    .filter((r) => r.percent > 0);
  const vol = n(volume);
  const result = vol ? tonicityByEValue(ingredients, vol) : null;
  const byFp = vol && n(fp) !== null ? tonicityByFreezingPoint([n(fp) as number], vol) : null;

  const set = (i: number, key: 'name' | 'percent' | 'e', value: string) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  return (
    <div className="card">
      <h2><Icon glyph={"\u1f4a7"} label="Isotonicity" /> Isotonicity</h2>
      <p className="small muted">
        How much sodium chloride a formulation still needs, by the sodium chloride equivalent method. Nasal mucosa
        tolerates roughly 0.8 to 1.5 times isotonic.
      </p>
      <div className="table-wrap series-view">
        <table className="data comp-table">
          <thead>
            <tr>
              <th>Ingredient</th>
              <th>% w/v</th>
              <th>E value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  <input
                    type="text"
                    aria-label={`Ingredient ${i + 1}`}
                    value={r.name}
                    list="common-e"
                    onChange={(e) => {
                      const hit = COMMON_E_VALUES.find((c) => c.name.toLowerCase() === e.target.value.toLowerCase());
                      setRows(
                        rows.map((x, j) =>
                          j === i ? { ...x, name: e.target.value, e: hit ? String(hit.eValue) : x.e } : x,
                        ),
                      );
                    }}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Percent ${i + 1}`}
                    value={r.percent}
                    onChange={(e) => set(i, 'percent', e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`E value ${i + 1}`}
                    value={r.e}
                    onChange={(e) => set(i, 'e', e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <datalist id="common-e">
        {COMMON_E_VALUES.map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>
      <div className="row">
        <button onClick={() => setRows([...rows, { name: '', percent: '', e: '' }])}>Add an ingredient</button>
        {rows.length > 1 && <button onClick={() => setRows(rows.slice(0, -1))}>Remove the last</button>}
      </div>
      <Num label="Batch volume" value={volume} onChange={setVolume} unit="mL" />
      {result && (
        <Answer>
          {result.addNacl >= 0 ? 'Add ' : 'Already over isotonic by '}
          <strong>
            {fmt(Math.abs(result.addNacl), 4)} g ({fmt(Math.abs(result.addPercent), 3)} % w/v)
          </strong>{' '}
          of sodium chloride. <span className="small">{result.note}</span>
        </Answer>
      )}
      <details>
        <summary className="small muted">Work the E value out, or use the freezing-point method</summary>
        <Num
          label="Freezing point depression of your solution as made"
          value={fp}
          onChange={setFp}
          unit="°C"
          placeholder="e.g. 0.13"
        />
        {byFp && (
          <Answer>
            By the freezing-point method: <strong>{fmt(byFp.percent, 4)} % w/v</strong> ({fmt(byFp.grams, 4)} g) of
            sodium chloride. <span className="small">{byFp.note}</span>
          </Answer>
        )}
        <EValueHelper />
      </details>
      <WorkedExampleBox id="tonicity-evalue" />
      <OsmolarityCalc />
    </div>
  );
}

function EValueHelper() {
  const [mw, setMw] = useState('');
  const [liso, setLiso] = useState('3.4');
  const [d1, setD1] = useState('');
  const fromLiso = n(mw) ? eValueFromLiso(n(mw) as number, n(liso) ?? 0) : null;
  const fromFp = n(d1) !== null ? eValueFromFreezingPoint(n(d1) as number) : null;
  return (
    <div>
      <h3>Finding an E value</h3>
      <div className="grid two">
        <Num label="Molecular weight" value={mw} onChange={setMw} />
        <label className="field">
          <span className="lbl">Kind of substance (Liso)</span>
          <select value={liso} onChange={(e) => setLiso(e.target.value)}>
            {LISO_VALUES.map((l) => (
              <option key={l.kind} value={l.liso}>
                {l.kind} – {l.liso} ({l.example})
              </option>
            ))}
          </select>
        </label>
      </div>
      {fromLiso !== null && Number.isFinite(fromLiso) && (
        <Answer>
          E ≈ <strong>{fmt(fromLiso, 4)}</strong> <span className="small">(17 × Liso ÷ molecular weight)</span>
        </Answer>
      )}
      <Num label="Or: freezing point depression of a 1 % w/v solution" value={d1} onChange={setD1} unit="°C" />
      {fromFp !== null && Number.isFinite(fromFp) && (
        <Answer>
          E = <strong>{fmt(fromFp, 4)}</strong> <span className="small">(ΔTf ÷ 0.58)</span>
        </Answer>
      )}
      <p className="small muted">
        Published tables differ a little, and E changes with concentration. Quote the value from the reference you cite.
      </p>
      <WorkedExampleBox id="evalue-from-liso" />
    </div>
  );
}

function OsmolarityCalc() {
  const [rows, setRows] = useState([{ name: 'Sodium chloride', c: '9', mw: '58.44', i: '2' }]);
  const parts = rows.map((r) => ({
    name: r.name || 'Part',
    gramsPerLitre: n(r.c) ?? 0,
    molecularWeight: n(r.mw) ?? 0,
    particles: n(r.i) ?? 1,
  }));
  const result = osmolarity(parts.filter((p) => p.gramsPerLitre > 0 && p.molecularWeight > 0));
  const set = (idx: number, key: 'name' | 'c' | 'mw' | 'i', value: string) =>
    setRows(rows.map((r, j) => (j === idx ? { ...r, [key]: value } : r)));
  return (
    <div>
      <h3>Osmolarity</h3>
      <div className="table-wrap series-view">
        <table className="data comp-table">
          <thead>
            <tr>
              <th>Substance</th>
              <th>g/L (= mg/mL)</th>
              <th>Molecular weight</th>
              <th>Particles</th>
              <th>mOsm/L</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  <input type="text" aria-label={`Osmolarity substance ${i + 1}`} value={r.name} onChange={(e) => set(i, 'name', e.target.value)} />
                </td>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`Grams per litre ${i + 1}`} value={r.c} onChange={(e) => set(i, 'c', e.target.value)} />
                </td>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`Molecular weight ${i + 1}`} value={r.mw} onChange={(e) => set(i, 'mw', e.target.value)} />
                </td>
                <td>
                  <input type="text" inputMode="decimal" aria-label={`Particles ${i + 1}`} value={r.i} onChange={(e) => set(i, 'i', e.target.value)} />
                </td>
                <td className="result">{fmt(result.each[i]?.mOsm ?? NaN, 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button onClick={() => setRows([...rows, { name: '', c: '', mw: '', i: '1' }])}>Add a substance</button>
        {rows.length > 1 && <button onClick={() => setRows(rows.slice(0, -1))}>Remove the last</button>}
      </div>
      {result.total > 0 && (
        <Answer>
          Total <strong>{fmt(result.total, 5)} mOsm/L</strong> <span className="small">{result.note}</span>
        </Answer>
      )}
      <WorkedExampleBox id="osmolarity" />
    </div>
  );
}

export function SprayDoseCalc() {
  const [conc, setConc] = useState('');
  const [vol, setVol] = useState('100');
  const [dose, setDose] = useState('');
  const [fill, setFill] = useState('');
  const [prime, setPrime] = useState('4');
  const r = sprayDose({
    concentrationMgPerMl: n(conc) ?? 0,
    volumePerActuationUl: n(vol) ?? 0,
    wantedDoseMg: n(dose) ?? undefined,
    fillVolumeMl: n(fill) ?? undefined,
    primingActuations: n(prime) ?? 0,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f443"} label="Dose per actuation" /> Dose per actuation</h2>
      <div className="grid two">
        <Num label="Drug concentration" value={conc} onChange={setConc} unit="mg/mL" />
        <label className="field">
          <span className="lbl">Volume per actuation (µL)</span>
          <select value={vol} onChange={(e) => setVol(e.target.value)}>
            <option value="25">25 – fine mist</option>
            <option value="50">50 – common metered pump</option>
            <option value="100">100 – common metered pump</option>
            <option value="140">140 – large metered pump</option>
            <option value="200">200 – above what a nostril holds comfortably</option>
          </select>
        </label>
        <Num label="Dose wanted" value={dose} onChange={setDose} unit="mg" />
        <Num label="Fill volume of the bottle" value={fill} onChange={setFill} unit="mL" />
        <Num label="Actuations used to prime" value={prime} onChange={setPrime} />
      </div>
      {r && (
        <>
          <Answer>
            One spray delivers <strong>{fmt(r.perActuation, 5)} mg</strong>
            {r.actuationsNeeded !== null && (
              <>
                {' · '}dose needs <strong>{fmt(r.actuationsNeeded, 3)}</strong> sprays (use {Math.ceil(r.actuationsNeeded)})
              </>
            )}
            {r.dosesPerBottle !== null && (
              <>
                {' · '}
                <strong>{r.dosesPerBottle}</strong> doses per bottle
              </>
            )}
          </Answer>
          <p className="small muted">{r.note}</p>
          {r.concentrationForWholeSprays !== null && (
            <p className="small">
              For a whole number of sprays, make it{' '}
              <strong>{fmt(r.concentrationForWholeSprays, 5)} mg/mL</strong>.
            </p>
          )}
        </>
      )}
      <WorkedExampleBox id="spray-dose" />
    </div>
  );
}

export function EntrapmentCalc() {
  const [total, setTotal] = useState('');
  const [free, setFree] = useState('');
  const [carrier, setCarrier] = useState('');
  const [recovered, setRecovered] = useState('');
  const [theoretical, setTheoretical] = useState('');
  const r = entrapment({
    totalDrug: n(total) ?? 0,
    freeDrug: n(free) ?? undefined,
    carrierMass: n(carrier) ?? undefined,
    recoveredParticleMass: n(recovered) ?? undefined,
    theoreticalParticleMass: n(theoretical) ?? undefined,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f9ec"} label="Entrapment efficiency and drug loading" /> Entrapment efficiency and drug loading</h2>
      <p className="small muted">
        The indirect method: weigh in the drug, measure what is left free in the supernatant, and the difference is what
        the particles hold. All the amounts must be in the same unit.
      </p>
      <div className="grid two">
        <Num label="Drug weighed in (total)" value={total} onChange={setTotal} unit="mg" />
        <Num label="Free drug in the supernatant" value={free} onChange={setFree} unit="mg" />
        <Num label="Polymer / lipid used" value={carrier} onChange={setCarrier} unit="mg" />
        <Num label="Particles recovered (dry)" value={recovered} onChange={setRecovered} unit="mg" />
        <Num label="Particles expected (drug + carrier)" value={theoretical} onChange={setTheoretical} unit="mg" />
      </div>
      {r && (
        <>
          <Answer>
            EE = <strong>{fmt(r.entrapmentEfficiency, 4)} %</strong>
            {r.drugLoading !== null && (
              <>
                {' · '}drug loading = <strong>{fmt(r.drugLoading, 4)} %</strong>
              </>
            )}
            {r.yieldPercent !== null && (
              <>
                {' · '}yield = <strong>{fmt(r.yieldPercent, 4)} %</strong>
              </>
            )}
          </Answer>
          <p className="small muted">{r.note}</p>
        </>
      )}
    </div>
  );
}

export function MucoadhesionCalc() {
  const [weight, setWeight] = useState('');
  const [area, setArea] = useState('');
  const [diameter, setDiameter] = useState('');
  const [travel, setTravel] = useState('');
  const fromDiameter = n(diameter) ? cellArea(n(diameter) as number) : null;
  const a = n(area) ?? fromDiameter;
  const r = mucoadhesion({ weightGrams: n(weight) ?? -1, contactAreaCm2: a ?? 0, travelMm: n(travel) ?? undefined });
  return (
    <div className="card">
      <h2><Icon glyph={"\u1fa9d"} label="Mucoadhesive force" /> Mucoadhesive force</h2>
      <p className="small muted">
        The weight that had to be added before the gel let go of the mucosa, turned into force, stress and work of
        adhesion.
      </p>
      <div className="grid two">
        <Num label="Detachment weight" value={weight} onChange={setWeight} unit="g" />
        <Num label="Contact area" value={area} onChange={setArea} unit="cm²" />
        <Num label="…or the diameter of the contact disc" value={diameter} onChange={setDiameter} unit="cm" />
        <Num label="Travel to detachment" value={travel} onChange={setTravel} unit="mm" />
      </div>
      {fromDiameter !== null && !n(area) && (
        <p className="small muted">A {diameter} cm disc has an area of {fmt(fromDiameter, 4)} cm².</p>
      )}
      {r && (
        <>
          <Answer>
            Force = <strong>{fmt(r.forceN, 5)} N</strong> · stress = <strong>{fmt(r.stressPa / 1000, 5)} kPa</strong> (
            {fmt(r.stressNPerCm2, 5)} N/cm²)
            {r.workMilliJoule !== null && (
              <>
                {' · '}work = <strong>{fmt(r.workMilliJoule, 4)} mJ</strong>
              </>
            )}
          </Answer>
          <p className="small muted">{r.note}</p>
        </>
      )}
    </div>
  );
}

export function ReleaseCalc() {
  const [times, setTimes] = useState('');
  const [abs, setAbs] = useState('');
  const [slope, setSlope] = useState('');
  const [intercept, setIntercept] = useState('0');
  const [vessel, setVessel] = useState('');
  const [sample, setSample] = useState('');
  const [dose, setDose] = useState('');
  const [dilution, setDilution] = useState('1');
  const t = parseNumbers(times);
  const a = parseNumbers(abs);
  const points = t.slice(0, Math.min(t.length, a.length)).map((time, i) => ({
    time,
    absorbance: a[i],
    dilution: n(dilution) ?? 1,
  }));
  const r = cumulativeRelease({
    points,
    slope: n(slope) ?? 0,
    intercept: n(intercept) ?? 0,
    vesselVolumeMl: n(vessel) ?? 0,
    sampleVolumeMl: n(sample) ?? 0,
    doseMg: n(dose) ?? 0,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f9ea"} label="Absorbance to cumulative release" /> Absorbance to cumulative release</h2>
      <p className="small muted">
        Puts back the drug carried away in every sample, which is the correction a release study needs when the medium
        is replaced each time.
      </p>
      <label className="field">
        <span className="lbl">Time points</span>
        <textarea rows={2} aria-label="Release time points" value={times} onChange={(e) => setTimes(e.target.value)} placeholder="e.g. 0.5, 1, 2, 4, 6, 8" />
      </label>
      <label className="field">
        <span className="lbl">Absorbance at each time</span>
        <textarea rows={2} aria-label="Absorbance readings" value={abs} onChange={(e) => setAbs(e.target.value)} placeholder="e.g. 0.112, 0.205, …" />
      </label>
      <div className="grid two">
        <Num label="Calibration slope" value={slope} onChange={setSlope} placeholder="absorbance per µg/mL" />
        <Num label="Calibration intercept" value={intercept} onChange={setIntercept} />
        <Num label="Volume in the vessel" value={vessel} onChange={setVessel} unit="mL" />
        <Num label="Volume taken each time" value={sample} onChange={setSample} unit="mL" />
        <Num label="Dose in the formulation" value={dose} onChange={setDose} unit="mg" />
        <Num label="Dilution before reading" value={dilution} onChange={setDilution} placeholder="1 = not diluted" />
      </div>
      {r ? (
        <>
          <div className="table-wrap series-view">
            <table className="data">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Concentration (µg/mL)</th>
                  <th>In the vessel (mg)</th>
                  <th>Cumulative (mg)</th>
                  <th>Cumulative (%)</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={row.time}>
                    <td>{fmt(row.time, 4)}</td>
                    <td>{fmt(row.concentration, 5)}</td>
                    <td>{fmt(row.amountInVessel, 5)}</td>
                    <td>{fmt(row.cumulativeAmount, 5)}</td>
                    <td className="result">{fmt(row.cumulativePercent, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">{r.note}</p>
          <p className="small muted">
            Copy the time and cumulative % columns into a profile field to fit the release models on the Analysis page.
          </p>
        </>
      ) : (
        <p className="small muted">Fill in the readings, the calibration slope, the volumes and the dose.</p>
      )}
    </div>
  );
}

export function DiffusionCellCalc() {
  const [diameter, setDiameter] = useState('1.5');
  const [area, setArea] = useState('');
  const [times, setTimes] = useState('');
  const [amounts, setAmounts] = useState('');
  const [from, setFrom] = useState('');
  const [donor, setDonor] = useState('');
  const [thickness, setThickness] = useState('');
  const [control, setControl] = useState('');
  const fromDiameter = n(diameter) ? cellArea(n(diameter) as number) : null;
  const a = n(area) ?? fromDiameter ?? 0;
  const r = permeation({
    times: parseNumbers(times),
    cumulativeAmount: parseNumbers(amounts),
    areaCm2: a,
    fromTime: n(from) ?? undefined,
    donorConcentration: n(donor) ?? undefined,
    membraneThicknessCm: n(thickness) ?? undefined,
    controlFlux: n(control) ?? undefined,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u2697\ufe0f"} label="Diffusion cell: flux and lag time" /> Diffusion cell: flux and lag time</h2>
      <div className="grid two">
        <Num label="Bore diameter" value={diameter} onChange={setDiameter} unit="cm" />
        <Num label="…or the area directly" value={area} onChange={setArea} unit="cm²" />
      </div>
      {fromDiameter !== null && !n(area) && (
        <p className="small muted">A {diameter} cm bore gives an area of {fmt(fromDiameter, 5)} cm².</p>
      )}
      <label className="field">
        <span className="lbl">Times (h)</span>
        <textarea rows={2} aria-label="Permeation times" value={times} onChange={(e) => setTimes(e.target.value)} placeholder="e.g. 0.5, 1, 2, 4, 6, 8" />
      </label>
      <label className="field">
        <span className="lbl">Cumulative amount permeated (µg)</span>
        <textarea rows={2} aria-label="Cumulative amount permeated" value={amounts} onChange={(e) => setAmounts(e.target.value)} placeholder="e.g. 12, 40, 95, 210, 330, 450" />
      </label>
      <div className="grid two">
        <Num label="Use points from this time on" value={from} onChange={setFrom} unit="h" placeholder="leave blank for all" />
        <Num label="Donor concentration" value={donor} onChange={setDonor} unit="µg/mL" />
        <Num label="Membrane thickness" value={thickness} onChange={setThickness} unit="cm" />
        <Num label="Flux of the control, for the enhancement ratio" value={control} onChange={setControl} unit="µg/cm²/h" />
      </div>
      {r && (
        <>
          <Answer>
            Flux = <strong>{fmt(r.flux, 5)} µg/cm²/h</strong>
            {r.lagTime !== null && (
              <>
                {' · '}lag time = <strong>{fmt(r.lagTime, 4)} h</strong>
              </>
            )}
            {r.permeability !== null && (
              <>
                {' · '}Kp = <strong>{fmt(r.permeability, 5)} cm/h</strong>
              </>
            )}
            {r.enhancementRatio !== null && (
              <>
                {' · '}enhancement = <strong>{fmt(r.enhancementRatio, 4)}×</strong>
              </>
            )}
          </Answer>
          <p className="small muted">
            {r.note}
            {r.diffusionCoefficient !== null && ` Apparent diffusion coefficient ${fmt(r.diffusionCoefficient, 4)} cm²/h.`}
          </p>
        </>
      )}
      <WorkedExampleBox id="flux-papp" />
    </div>
  );
}

export function SerialDilutionCalc() {
  const [stock, setStock] = useState('');
  const [targets, setTargets] = useState('');
  const [volume, setVolume] = useState('10');
  const [direct, setDirect] = useState(false);
  const r = serialDilution({
    stock: n(stock) ?? 0,
    targets: parseNumbers(targets),
    volumeMl: n(volume) ?? 0,
    fromStockEachTime: direct,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f9eb"} label="Dilution plan for a set of standards" /> Dilution plan for a set of standards</h2>
      <div className="grid two">
        <Num label="Stock concentration" value={stock} onChange={setStock} unit="µg/mL" />
        <Num label="Final volume of each standard" value={volume} onChange={setVolume} unit="mL" />
      </div>
      <label className="field">
        <span className="lbl">Concentrations wanted</span>
        <textarea rows={2} aria-label="Concentrations wanted" value={targets} onChange={(e) => setTargets(e.target.value)} placeholder="e.g. 50, 25, 10, 5, 2" />
      </label>
      <label className="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
        <input type="checkbox" checked={direct} onChange={(e) => setDirect(e.target.checked)} />
        <span>Make each standard straight from the stock, not from the one above</span>
      </label>
      {r && r.steps.length > 0 && (
        <>
          <div className="table-wrap series-view">
            <table className="data">
              <thead>
                <tr>
                  <th>Step</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Take</th>
                  <th>Add diluent</th>
                </tr>
              </thead>
              <tbody>
                {r.steps.map((s) => (
                  <tr key={s.step}>
                    <td>{s.step}</td>
                    <td>{fmt(s.fromConcentration, 5)}</td>
                    <td>{fmt(s.toConcentration, 5)}</td>
                    <td className={s.takeMl < 0.05 ? 'over' : 'result'}>
                      {s.takeMl < 1 ? `${fmt(s.takeMl * 1000, 4)} µL` : `${fmt(s.takeMl, 4)} mL`}
                    </td>
                    <td>{fmt(s.diluentMl, 4)} mL</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">{r.note}</p>
        </>
      )}
      <WorkedExampleBox id="dilution" />
    </div>
  );
}

export function UnitConvertCalc() {
  const [pick, setPick] = useState(0);
  const [value, setValue] = useState('');
  const [reverse, setReverse] = useState(false);
  const [mw, setMw] = useState('');
  const [conc, setConc] = useState('');
  const [molar, setMolar] = useState('');
  const c = CONVERSIONS[pick];
  const v = n(value);
  const out = v === null ? null : reverse ? v / c.factor : v * c.factor;
  const weight = n(mw);
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f501"} label="Unit conversions" /> Unit conversions</h2>
      <div className="grid two">
        <label className="field">
          <span className="lbl">Convert</span>
          <select value={pick} onChange={(e) => setPick(Number(e.target.value))}>
            {CONVERSIONS.map((x, i) => (
              <option key={`${x.from}-${x.to}`} value={i}>
                {x.group}: {x.from} ↔ {x.to}
              </option>
            ))}
          </select>
        </label>
        <Num label={`Value in ${reverse ? c.to : c.from}`} value={value} onChange={setValue} />
      </div>
      <label className="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
        <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} />
        <span>The other way round</span>
      </label>
      {out !== null && Number.isFinite(out) && (
        <Answer>
          <strong>
            {fmt(out, 6)} {reverse ? c.from : c.to}
          </strong>
        </Answer>
      )}
      <h3>µg/mL and µM</h3>
      <div className="grid two">
        <Num label="Molecular weight" value={mw} onChange={setMw} unit="g/mol" />
        <Num
          label="Concentration"
          value={conc}
          onChange={(s) => {
            setConc(s);
            const x = parseNum(s);
            setMolar(x !== null && weight ? String(Number(microgramsPerMlToMicromolar(x, weight).toPrecision(8))) : '');
          }}
          unit="µg/mL"
        />
        <Num
          label="Same thing in"
          value={molar}
          onChange={(s) => {
            setMolar(s);
            const x = parseNum(s);
            setConc(x !== null && weight ? String(Number(micromolarToMicrogramsPerMl(x, weight).toPrecision(8))) : '');
          }}
          unit="µM"
        />
      </div>
      {!weight && <p className="small muted">The molecular weight is needed before these two can be converted.</p>}
    </div>
  );
}
