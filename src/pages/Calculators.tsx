import { useState } from 'react';
import {
  BUFFER_RECIPES,
  dilution,
  flux,
  massForMolarity,
  massForPercent,
  mgPerMlToPercent,
  percentFromMass,
  percentOfLabel,
  percentToMgPerMl,
  permeabilityCoefficient,
  scaleRecipe,
  stockDilution,
} from '../calc/calculators';
import { shotWeight } from '../calc/nasal';
import { fmt } from '../calc/stats';
import { parseNum } from '../ui/fields';
import { parseNumbers } from '../ui/numbers';
import { WorkedExampleBox } from '../ui/WorkedExampleBox';
import {
  DiffusionCellCalc,
  EntrapmentCalc,
  MucoadhesionCalc,
  ReleaseCalc,
  SerialDilutionCalc,
  CalciumBudgetCalc,
  SprayDoseCalc,
  TonicityCalc,
  UnitConvertCalc,
} from './NasalCalculators';
import { WeighSheetCalc } from './WeighSheet';
import { Icon } from '../ui/Icon';
import { useRemembered } from '../core/remember';

export function Num({ label, value, onChange, unit, placeholder }: { label: string; value: string; onChange: (s: string) => void; unit?: string; placeholder?: string }) {
  return (
    <label className="field">
      <span className="lbl">
        {label}
        {unit ? ` (${unit})` : ''}
      </span>
      <input type="text" inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Answer({ children }: { children: React.ReactNode }) {
  return <p className="calc-answer">{children}</p>;
}

/**
 * The benches on this screen, written down once.
 *
 * Once was the point: the list was spelled out in the buttons, again in the
 * type, and a third time in the check that decides whether a remembered
 * choice is still valid. Three copies of a list is three chances for one to
 * go stale, and the symptom there is silent - a bench that simply refuses to
 * be remembered, with nothing on screen to say why.
 */
const GROUPS = [
  { id: 'general', glyph: '\u{1F9EE}', label: 'Making up solutions' },
  { id: 'nasal', glyph: '\u{1F443}', label: 'Nasal in situ gel' },
  { id: 'analysis', glyph: '\u{2697}\u{FE0F}', label: 'Release and permeation' },
  { id: 'weigh', glyph: '\u{2696}\u{FE0F}', label: 'Weighing sheet' },
] as const;

type CalcGroup = (typeof GROUPS)[number]['id'];

export function CalculatorsPage() {
  const [group, setGroup] = useRemembered<CalcGroup>('calculators.group', 'general', {
    valid: (k) => GROUPS.some((g) => g.id === k),
  });
  return (
    <div>
      <h1>Calculators</h1>
      <p className="muted">Everything is worked out on this device as you type. Nothing is saved unless you copy it into an entry.</p>
      <div className="row tabs" style={{ flexWrap: 'wrap' }}>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            className={group === g.id ? 'primary' : ''}
            onClick={() => setGroup(g.id)}
          >
            <Icon glyph={g.glyph} label={g.label} /> {g.label}
          </button>
        ))}
      </div>
      {group === 'general' && (
        <>
          <DilutionCalc />
          <SerialDilutionCalc />
          <PercentCalc />
          <BufferCalc />
          <UnitConvertCalc />
        </>
      )}
      {group === 'nasal' && (
        <>
          <CalciumBudgetCalc />
          <TonicityCalc />
          <SprayDoseCalc />
          <ShotWeightCalc />
          <MucoadhesionCalc />
          <EntrapmentCalc />
        </>
      )}
      {group === 'analysis' && (
        <>
          <ContentCalc />
          <ReleaseCalc />
          <DiffusionCellCalc />
          <PermeationCalc />
        </>
      )}
      {group === 'weigh' && <WeighSheetCalc />}
    </div>
  );
}

function DilutionCalc() {
  const [c1, setC1] = useState('');
  const [v1, setV1] = useState('');
  const [c2, setC2] = useState('');
  const [v2, setV2] = useState('');
  const n = (s: string) => parseNum(s) ?? undefined;
  const filled = [c1, v1, c2, v2].filter((x) => parseNum(x) !== null).length;
  const missing = [c1, v1, c2, v2].findIndex((x) => parseNum(x) === null);
  const names = ['Stock concentration (C1)', 'Stock volume (V1)', 'Final concentration (C2)', 'Final volume (V2)'];
  const answer = filled === 3 ? dilution({ c1: n(c1), v1: n(v1), c2: n(c2), v2: n(v2) }) : null;

  const stock = parseNum(c1);
  const want = parseNum(c2);
  const fin = parseNum(v2);
  const split = stock !== null && want !== null && fin !== null ? stockDilution(stock, want, fin) : null;

  return (
    <div className="card">
      <h2><Icon glyph={"\u1f4a7"} label="Dilution (C1 × V1 = C2 × V2)" /> Dilution (C1 × V1 = C2 × V2)</h2>
      <p className="small muted">Fill in any three boxes and the fourth is calculated. Use the same units throughout.</p>
      <div className="grid two">
        <Num label="C1 – stock concentration" value={c1} onChange={setC1} placeholder="e.g. 10" />
        <Num label="V1 – volume of stock" value={v1} onChange={setV1} />
        <Num label="C2 – final concentration" value={c2} onChange={setC2} placeholder="e.g. 2" />
        <Num label="V2 – final volume" value={v2} onChange={setV2} placeholder="e.g. 25" />
      </div>
      {answer !== null && missing >= 0 && (
        <Answer>
          {names[missing]} = <strong>{fmt(answer)}</strong>
        </Answer>
      )}
      {split && (
        <Answer>
          Take <strong>{fmt(split.stock)}</strong> of stock and add <strong>{fmt(split.diluent)}</strong> of diluent to reach{' '}
          {fmt(fin!)} in total.
        </Answer>
      )}
      {filled === 4 && answer === null && <p className="small muted">All four boxes are filled; clear one to calculate it.</p>}
      <WorkedExampleBox id="dilution" />
    </div>
  );
}

function PercentCalc() {
  const [percent, setPercent] = useState('');
  const [total, setTotal] = useState('');
  const [mass, setMass] = useState('');
  const [conc, setConc] = useState('');
  const [molarity, setMolarity] = useState('');
  const [mw, setMw] = useState('');
  const [vol, setVol] = useState('');
  const p = parseNum(percent);
  const t = parseNum(total);
  const m = parseNum(mass);
  const c = parseNum(conc);
  const mol = parseNum(molarity);
  const w = parseNum(mw);
  const vl = parseNum(vol);
  return (
    <div className="card">
      <h2><Icon glyph={"\u2696\ufe0f"} label="Percentage strength" /> Percentage strength</h2>
      <p className="small muted">For % w/w (grams in grams) or % w/v (grams in mL).</p>
      <div className="grid two">
        <Num label="Strength wanted" value={percent} onChange={setPercent} unit="%" placeholder="e.g. 18" />
        <Num label="Batch size" value={total} onChange={setTotal} unit="g or mL" placeholder="e.g. 50" />
      </div>
      {p !== null && t !== null && (
        <Answer>
          You need <strong>{fmt(massForPercent(p, t))} g</strong> of the ingredient, made up to {fmt(t)} g or mL in total.
        </Answer>
      )}
      <hr className="rule" />
      <div className="grid two">
        <Num label="Amount weighed" value={mass} onChange={setMass} unit="g" />
        <Num label="Batch size" value={total} onChange={setTotal} unit="g or mL" />
      </div>
      {m !== null && t !== null && (
        <Answer>
          That is <strong>{fmt(percentFromMass(m, t))} %</strong>.
        </Answer>
      )}
      <hr className="rule" />
      <div className="grid two">
        <Num label="Convert % w/v" value={percent} onChange={setPercent} unit="%" />
        <Num label="…or mg/mL" value={conc} onChange={setConc} unit="mg/mL" />
      </div>
      {p !== null && (
        <Answer>
          {fmt(p)} % w/v = <strong>{fmt(percentToMgPerMl(p))} mg/mL</strong> = {fmt(percentToMgPerMl(p) * 1000)} µg/mL
        </Answer>
      )}
      {c !== null && (
        <Answer>
          {fmt(c)} mg/mL = <strong>{fmt(mgPerMlToPercent(c))} % w/v</strong>
        </Answer>
      )}
      <hr className="rule" />
      <h3>Molar solution</h3>
      <div className="grid three">
        <Num label="Concentration" value={molarity} onChange={setMolarity} unit="mol/L" placeholder="e.g. 0.1" />
        <Num label="Volume" value={vol} onChange={setVol} unit="L" placeholder="e.g. 0.5" />
        <Num label="Molecular weight" value={mw} onChange={setMw} unit="g/mol" placeholder="e.g. 58.44" />
      </div>
      {mol !== null && vl !== null && w !== null && (
        <Answer>
          Weigh <strong>{fmt(massForMolarity(mol, vl, w))} g</strong> and make up to {fmt(vl)} L.
        </Answer>
      )}
      <WorkedExampleBox id="percent-to-mg" />
    </div>
  );
}

function BufferCalc() {
  const [id, setId] = useState(BUFFER_RECIPES[0].id);
  const [volume, setVolume] = useState('1000');
  const recipe = BUFFER_RECIPES.find((r) => r.id === id)!;
  const vol = parseNum(volume);
  const parts = vol !== null && vol > 0 ? scaleRecipe(recipe, vol) : [];
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f9ea"} label="Buffers and media" /> Buffers and media</h2>
      <div className="grid two">
        <label className="field">
          <span className="lbl">Buffer</span>
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {BUFFER_RECIPES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <Num label="Volume to prepare" value={volume} onChange={setVolume} unit="mL" />
      </div>
      <p className="small muted">{recipe.note}</p>
      {parts.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>For {fmt(vol!)} mL</th>
                  <th>per litre</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="result nowrap">{fmt(p.grams, 4)} g</td>
                    <td className="muted nowrap">{fmt(p.gramsPerLitre, 4)} g</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small">{recipe.finish}</p>
          <p className="small muted">
            Always check the pH with a calibrated meter and adjust as needed. Components marked “mL” are liquids.
          </p>
        </>
      )}
      <WorkedExampleBox id="buffer" />
    </div>
  );
}

function ShotWeightCalc() {
  const [weights, setWeights] = useState('');
  const [density, setDensity] = useState('1.00');
  const [conc, setConc] = useState('');
  const [band, setBand] = useState('15');
  const [rsdLimit, setRsdLimit] = useState('6');
  // The calculator ignores anything that is not a positive number, so the
  // table below has to ignore the same ones or the rows would not line up.
  const ws = parseNumbers(weights).filter((x) => Number.isFinite(x) && x > 0);
  const r = shotWeight({
    weightsMg: ws,
    densityMgPerUl: parseNum(density) ?? undefined,
    concentrationMgPerMl: parseNum(conc) ?? undefined,
    bandPercent: parseNum(band) ?? undefined,
    rsdLimit: parseNum(rsdLimit) ?? undefined,
  });
  return (
    <div className="card">
      <h2><Icon glyph={"\u2696\ufe0f"} label="Shot weight uniformity" /> Shot weight uniformity</h2>
      <p className="small muted">
        Weigh what the pump actually delivers, one actuation at a time, and see whether the shots agree with each other.
      </p>
      <label className="field">
        <span className="lbl">Weight of each actuation (mg)</span>
        <textarea
          rows={2}
          aria-label="Weight of each actuation"
          value={weights}
          onChange={(e) => setWeights(e.target.value)}
          placeholder="e.g. 101.2, 99.4, 100.1, 98.7, 102.3, 99.8"
        />
      </label>
      <div className="grid two">
        <Num label="Density of the formulation" value={density} onChange={setDensity} unit="mg/µL" />
        <Num label="Drug concentration in the formulation" value={conc} onChange={setConc} unit="mg/mL" />
        <Num label="Each shot must be within" value={band} onChange={setBand} unit="% of the mean" />
        <Num label="RSD must not exceed" value={rsdLimit} onChange={setRsdLimit} unit="%" />
      </div>
      {r && (
        <>
          <Answer>
            Mean <strong>{fmt(r.mean, 5)} mg</strong>
            {' · '}SD <strong>{fmt(r.sd, 4)} mg</strong>
            {' · '}RSD <strong>{fmt(r.rsd, 3)} %</strong>
            {r.volumeUl !== null && (
              <>
                {' · '}
                <strong>{fmt(r.volumeUl, 5)} µL</strong> delivered
              </>
            )}
            {r.drugPerActuationMg !== null && (
              <>
                {' · '}
                <strong>{fmt(r.drugPerActuationMg, 5)} mg</strong> of drug
              </>
            )}
          </Answer>
          <p className={r.uniform ? 'small ok-text' : 'small danger-text'}>{r.note}</p>
          <div className="table-wrap series-view">
            <table className="data">
              <thead>
                <tr>
                  <th>Shot</th>
                  <th>Weight (mg)</th>
                  <th>% of the mean</th>
                </tr>
              </thead>
              <tbody>
                {r.percentOfMean.map((p, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{fmt(ws[i], 5)}</td>
                    <td className={Math.abs(p - 100) > r.bandPercent ? 'over' : 'result'}>{fmt(p, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <WorkedExampleBox id="shot-weight" />
    </div>
  );
}

function ContentCalc() {
  const [measured, setMeasured] = useState('');
  const [theoretical, setTheoretical] = useState('');
  const [abs, setAbs] = useState('');
  const [slope, setSlope] = useState('');
  const [intercept, setIntercept] = useState('0');
  const [df, setDf] = useState('1');
  const me = parseNum(measured);
  const th = parseNum(theoretical);
  const a = parseNum(abs);
  const sl = parseNum(slope);
  const ic = parseNum(intercept) ?? 0;
  const d = parseNum(df) ?? 1;
  const fromCurve = a !== null && sl !== null && sl !== 0 ? ((a - ic) / sl) * d : null;
  return (
    <div className="card">
      <h2><Icon glyph={"\u1f48a"} label="Drug content" /> Drug content</h2>
      <h3>From a calibration curve (y = m·x + c)</h3>
      <div className="grid two">
        <Num label="Absorbance (y)" value={abs} onChange={setAbs} />
        <Num label="Slope (m)" value={slope} onChange={setSlope} />
        <Num label="Intercept (c)" value={intercept} onChange={setIntercept} />
        <Num label="Dilution factor" value={df} onChange={setDf} />
      </div>
      {fromCurve !== null && (
        <Answer>
          Concentration = <strong>{fmt(fromCurve)}</strong> (in the units of your calibration curve)
        </Answer>
      )}
      <hr className="rule" />
      <h3>As a percentage of the label amount</h3>
      <div className="grid two">
        <Num label="Measured amount" value={measured} onChange={setMeasured} />
        <Num label="Theoretical (label) amount" value={theoretical} onChange={setTheoretical} />
      </div>
      {me !== null && th !== null && (
        <Answer>
          Drug content = <strong>{fmt(percentOfLabel(me, th))} %</strong> of label
        </Answer>
      )}
    </div>
  );
}

function PermeationCalc() {
  const [amount, setAmount] = useState('');
  const [area, setArea] = useState('');
  const [time, setTime] = useState('');
  const [donor, setDonor] = useState('');
  const am = parseNum(amount);
  const ar = parseNum(area);
  const t = parseNum(time);
  const dc = parseNum(donor);
  const j = am !== null && ar !== null && t !== null ? flux(am, ar, t) : null;
  return (
    <div className="card">
      <h2><Icon glyph={"\u1fad9"} label="Flux and permeability" /> Flux and permeability</h2>
      <div className="grid two">
        <Num label="Amount permeated" value={amount} onChange={setAmount} unit="µg" />
        <Num label="Diffusion area" value={area} onChange={setArea} unit="cm²" />
        <Num label="Time" value={time} onChange={setTime} unit="h" />
        <Num label="Donor concentration" value={donor} onChange={setDonor} unit="µg/mL" />
      </div>
      {j !== null && Number.isFinite(j) && (
        <Answer>
          Flux (J) = <strong>{fmt(j)} µg/cm²/h</strong>
          {dc !== null && dc !== 0 && (
            <>
              {' · '}Permeability coefficient (Kp) = <strong>{fmt(permeabilityCoefficient(j, dc))} cm/h</strong>
            </>
          )}
        </Answer>
      )}
      <p className="small muted">
        Flux is normally taken from the straight part of the permeation curve (the slope of amount per cm² against time).
      </p>
      <WorkedExampleBox id="flux-papp" />
    </div>
  );
}
