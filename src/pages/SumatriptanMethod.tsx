// Establishing the working concentration of sumatriptan succinate: what the
// labels and monographs actually say, how to measure it yourself, the
// arithmetic that turns a dose into a concentration, and the three-day hold.
//
// The chapter leads with the arithmetic rather than the chemistry, because
// the arithmetic is where a thesis on this drug most easily goes wrong: the
// dose is quoted as base and weighed as salt, and the two differ by 29 %.

import { useMemo, useState } from 'react';
import { EVIDENCE_LABEL, EVIDENCE_NOTE } from '../templates/gellan-sources';
import { SUMA_SOURCES, sumaSource } from '../templates/suma-sources';
import { FACTS, HOLD, MEDIA, SSF, WORKING } from '../templates/suma-concentration';
import type { PrepStep, TestSpec } from '../templates/gellan-testing';
import type { Evidence } from '../core/evidence';
import {
  HOLD_LIMITS,
  MW_BASE,
  MW_SALT,
  SALT_FACTOR,
  USP_BANDS,
  bandRange,
  doseNeed,
  feasibility,
} from '../calc/doseConc';
/**
 * Decimal places, not significant figures.
 *
 * The app's shared number formatter takes SIGNIFICANT FIGURES, which is wrong
 * for these quantities: 280 mg/mL to one significant figure is 300, and a
 * dose table that rounds 280 to 300 is worse than no table at all. These are
 * numbers a person weighs out, so they want fixed decimals.
 */
function dp(x: number, places: number): string {
  if (!Number.isFinite(x)) return '\u2013';
  return x.toFixed(places);
}

/** A solubility in mg/mL, with the decimals chosen by how small it is. */
function conc(x: number): string {
  if (!Number.isFinite(x)) return '\u2013';
  if (x >= 100) return x.toFixed(0);
  if (x >= 1) return x.toFixed(1);
  return x.toFixed(2);
}

function Grade({ kind }: { kind: Evidence }) {
  return (
    <span className={`grade grade-${kind}`} title={EVIDENCE_NOTE[kind]}>
      {EVIDENCE_LABEL[kind]}
    </span>
  );
}

function Sources({ ids, open }: { ids: string[]; open: boolean }) {
  const found = ids.map((id) => sumaSource(id)).filter((s) => !!s);
  if (!found.length) return null;
  return (
    <details className="src" key={`${ids.join('-')}-${open ? 'o' : 'c'}`} open={open}>
      <summary>{found.length === 1 ? found[0]!.short : `${found.length} sources`}</summary>
      <ul className="src-list">
        {found.map((s) => (
          <li key={s.id}>
            <Grade kind={s.kind} /> {s.full}
            {s.doi && (
              <>
                {' '}
                <span className="muted">doi:{s.doi}</span>
              </>
            )}
            {s.note && <div className="muted small">{s.note}</div>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Step({ s, n, open }: { s: PrepStep; n: number; open: boolean }) {
  return (
    <div className="card qbd-row">
      <div className="spread">
        <h4 style={{ margin: 0 }}>
          {n}. {s.title}
        </h4>
        <span>
          {s.minutes ? <span className="chip">{s.minutes} min</span> : null} <Grade kind={s.grade} />
        </span>
      </div>
      <p>{s.body}</p>
      <p className="muted">
        <strong>Why</strong> &mdash; {s.why}
      </p>
      {s.pitfall && <p className="banner warn">{s.pitfall}</p>}
      <Sources ids={s.sources} open={open} />
    </div>
  );
}

function Test({ t, open }: { t: TestSpec; open: boolean }) {
  return (
    <div className="card qbd-row">
      <div className="spread">
        <h3 style={{ margin: 0 }}>{t.name}</h3>
        <Grade kind={t.grade} />
      </div>
      <p className="qbd-target">{t.answers}</p>
      <p>
        <strong>How</strong> &mdash; {t.how}
      </p>
      <p>
        <strong>Record</strong> &mdash; {t.records}
      </p>
      <p>
        <strong>Pass or fail</strong> &mdash; {t.criteria}
      </p>
      {t.caution && <p className="banner warn">{t.caution}</p>}
      <Sources ids={t.sources} open={open} />
    </div>
  );
}

/**
 * The dose arithmetic, live. The numbers start where the marketed product
 * sits, so the first thing the page shows is the finding that matters: the
 * marketed dose, expressed as the succinate, is at or above everything the
 * succinate is reported to dissolve.
 */
function DoseBox() {
  const [dose, setDose] = useState(20);
  const [basis, setBasis] = useState<'base' | 'salt'>('base');
  const [vol, setVol] = useState(0.1);
  const [acts, setActs] = useState(1);
  const [measured, setMeasured] = useState(101);

  const need = useMemo(() => doseNeed(dose, basis, vol, acts), [dose, basis, vol, acts]);
  const feas = useMemo(() => (need ? feasibility(need, measured) : null), [need, measured]);

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>What concentration does the dose need?</h3>
      <div className="grid three">
        <label>
          Dose (mg)
          <input type="number" value={dose} min={0} step={1} onChange={(e) => setDose(Number(e.target.value))} />
        </label>
        <label>
          Expressed as
          <select value={basis} onChange={(e) => setBasis(e.target.value as 'base' | 'salt')}>
            <option value="base">Sumatriptan (base)</option>
            <option value="salt">Sumatriptan succinate (salt)</option>
          </select>
        </label>
        <label>
          One actuation (mL)
          <input type="number" value={vol} min={0} step={0.01} onChange={(e) => setVol(Number(e.target.value))} />
        </label>
        <label>
          Actuations
          <input type="number" value={acts} min={1} step={1} onChange={(e) => setActs(Number(e.target.value))} />
        </label>
        <label>
          Solubility you measured (mg/mL of salt)
          <input type="number" value={measured} min={0} step={1} onChange={(e) => setMeasured(Number(e.target.value))} />
        </label>
      </div>

      {need && (
        <table className="data">
          <tbody>
            <tr>
              <th scope="row">Volume delivered</th>
              <td>{dp(need.volume, 3)} mL</td>
            </tr>
            <tr>
              <th scope="row">Weigh out, as the succinate</th>
              <td>
                <strong>{dp(need.doseSalt, 1)} mg</strong>
              </td>
            </tr>
            <tr>
              <th scope="row">Which contains, as base</th>
              <td>{dp(need.doseBase, 1)} mg</td>
            </tr>
            <tr>
              <th scope="row">Concentration needed, as base</th>
              <td>{dp(need.needBase, 0)} mg/mL</td>
            </tr>
            <tr>
              <th scope="row">Concentration needed, as the succinate</th>
              <td>
                <strong>{dp(need.needSalt, 0)} mg/mL</strong>
              </td>
            </tr>
          </tbody>
        </table>
      )}

      {feas && (
        <p className={feas.headroom === 'over' ? 'banner warn' : feas.headroom === 'tight' ? 'banner warn' : 'qbd-target'}>
          {feas.verdict}
          {feas.headroom !== 'over' && (
            <>
              {' '}
              At this solubility the largest dose this volume can carry is {dp(feas.maxDoseBase, 1)} mg of base.
            </>
          )}
        </p>
      )}

      <p className="small muted">
        The factor is {SALT_FACTOR.toFixed(3)}: sumatriptan base has a relative molecular mass of {MW_BASE} and the
        succinate {MW_SALT}. The FDA injection label states the same equivalence outright, twice over &mdash; 8.4 mg of
        the succinate is equivalent to 6 mg of sumatriptan, and 5.6 mg to 4 mg.
      </p>
    </div>
  );
}

export function SumatriptanMethod() {
  const [open, setOpen] = useState(false);

  return (
    <div className="page">
      <div className="spread">
        <h1 style={{ marginBottom: 0 }}>Sumatriptan: finding the working concentration</h1>
        <button type="button" className="ghost" onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide every source' : 'Show every source'}
        </button>
      </div>

      <p className="muted">
        Three questions in order. How much dissolves, in each medium that matters? How much does the dose actually need?
        And is it still a solution three days later? The last one is the cheapest experiment in the project and the one
        most often skipped.
      </p>

      <p className="banner warn">
        <strong>Before anything else: decide whether your doses are base or salt.</strong> The marketed spray and most
        clinical papers quote the dose as sumatriptan <em>base</em>. Most laboratory work weighs the{' '}
        <em>succinate</em>. They differ by a factor of {SALT_FACTOR.toFixed(3)}, so a 20 mg dose means weighing 28.0 mg
        of the salt. Weigh 20 mg of the salt and you have made a 14.3 mg dose while writing 20 mg in the thesis &mdash;
        a 29 % error that no later statistic will find. Write the basis at the top of the batch record and never mix the
        two.
      </p>

      <h2>What the labels and monographs already say</h2>
      <p className="muted">
        Worth reading before the first flask, because two of these facts decide whether the project is possible, and one
        of them contradicts itself.
      </p>
      {FACTS.map((f) => (
        <div className="card qbd-row" key={f.id}>
          <div className="spread">
            <h4 style={{ margin: 0 }}>{f.label}</h4>
            <Grade kind={f.grade} />
          </div>
          <p className="qbd-target">{f.value}</p>
          <p>{f.meaning}</p>
          <Sources ids={f.sources} open={open} />
        </div>
      ))}

      <DoseBox />

      <h2>The USP scale, and the word that is not on it</h2>
      <p>
        Pharmacopoeial solubility is given as parts of solvent needed for one part of solute. Taking water at 1 g/mL,
        that converts to mg/mL, which is what a bench result is in:
      </p>
      <table className="data">
        <thead>
          <tr>
            <th scope="col">Term</th>
            <th scope="col">Parts of solvent</th>
            <th scope="col">Roughly, in water</th>
          </tr>
        </thead>
        <tbody>
          {USP_BANDS.map((b) => {
            const r = bandRange(b);
            return (
              <tr key={b.term}>
                <th scope="row">{b.term}</th>
                <td>
                  {b.fromParts === 0 ? 'under 1' : b.toParts === Infinity ? '10 000 and over' : `${b.fromParts} to ${b.toParts}`}
                </td>
                <td>
                  {/* Fewer parts of solvent means MORE soluble, so the open
                      end of the scale is "over", not "under". */}
                  {r.high === Infinity
                    ? `over ${conc(r.low)} mg/mL`
                    : r.low === 0
                      ? `under ${conc(r.high)} mg/mL`
                      : `${conc(r.low)} to ${conc(r.high)} mg/mL`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="banner warn">
        <strong>&ldquo;Readily soluble&rdquo; is not a USP term.</strong> It is the phrase the FDA labels use for
        sumatriptan succinate, and it appears nowhere on the scale above. Quote it as label wording if you quote it at
        all, and give a measured figure in mg/mL instead &mdash; USP itself says these descriptions are information, not
        standards of purity.
      </p>
      <Sources ids={['usp-gn-530', 'fda-succinate-label']} open={open} />

      <h2>The {MEDIA.length} media, and why each earns a flask</h2>
      {MEDIA.map((m) => (
        <div className="card qbd-row" key={m.id}>
          <div className="spread">
            <h4 style={{ margin: 0 }}>{m.name}</h4>
            <Grade kind={m.grade} />
          </div>
          <p className="qbd-target">{m.recipe}</p>
          <p>{m.why}</p>
          <Sources ids={m.sources} open={open} />
        </div>
      ))}

      <h2>Measuring it: the saturation shake-flask method, step by step</h2>
      <p className="muted">
        Described in the literature as the gold standard for equilibrium solubility. The two places it goes wrong are
        both here: not proving the solution was saturated, and losing drug during phase separation.
      </p>
      {SSF.map((s, i) => (
        <Step s={s} n={i + 1} open={open} key={s.id} />
      ))}

      <h2>Choosing and making the working concentration</h2>
      {WORKING.map((s, i) => (
        <Step s={s} n={i + 1} open={open} key={s.id} />
      ))}

      <h2>The hold: 0, 24 and 72 hours</h2>
      <p className="banner warn">
        <strong>One grid per record, not a form repeated three times.</strong> In the Sumatriptan concentration section,
        press <em>Hold at 0, 24 and 72 hours</em> and the table is laid out for you: a row for each time point, columns
        for clarity, pH, assay as a percentage of time zero, and colour. A solution that is clear when you make it has
        shown nothing. One that is clear after three days has.
      </p>
      <p className="muted">
        The limits this app applies: any visible precipitate fails outright, a pH move of more than{' '}
        {HOLD_LIMITS.phDrift} units fails, and assay below {HOLD_LIMITS.assayPct} % of time zero fails. The pH limit is
        stated in units rather than as the 10 % the compatibility literature uses, because pH is a logarithm and 10 % of
        5.5 is 0.55 units &mdash; a percentage here quietly means half a unit, so the app says half a unit.
      </p>
      {HOLD.map((t) => (
        <Test t={t} open={open} key={t.id} />
      ))}

      <h2>Every source behind this chapter</h2>
      <ol className="src-list">
        {SUMA_SOURCES.map((s) => (
          <li key={s.id}>
            <Grade kind={s.kind} /> <strong>{s.short}</strong>
            <div>{s.full}</div>
            {s.doi && <div className="muted small">doi:{s.doi}</div>}
            {s.note && <div className="muted small">{s.note}</div>}
          </li>
        ))}
      </ol>
    </div>
  );
}
