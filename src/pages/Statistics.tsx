// The statistics bench: the tests a formulation thesis reports, each with a
// sentence you can paste into the discussion. Everything runs on this
// device, on numbers you type in or pull from your own records.

import { useMemo, useState } from 'react';
import { pText } from '../calc/distributions';
import { PowerBench } from './PowerBench';
import { fmt, mean, sd } from '../calc/stats';
import {
  arrhenius,
  calibration,
  confidenceInterval,
  grubbs,
  normality,
  oneSampleT,
  oneWayAnova,
  pairedT,
  pearson,
  shelfLife,
  similarityFactors,
  spearman,
  twoSampleT,
  varianceRatioTest,
  type TestResult,
} from '../calc/tests';
import {
  fromAnova,
  fromArrhenius,
  fromCalibration,
  fromCorrelation,
  fromGrubbs,
  fromNormality,
  fromOneSample,
  fromPaired,
  fromShelfLife,
  fromSimilarity,
  fromTwoSample,
} from '../calc/analyses';
import { CrossCheckButton } from '../ui/CrossCheck';
import { residualsOf } from '../calc/reporting';
import { dataSources, parseNumbers, type DataSource } from '../ui/numbers';
import { StatReportBox } from '../ui/StatReportBox';
import { useVault } from '../ui/store';
import { useRemembered } from '../core/remember';
import { REPLICATION_KINDS, type ReplicationKind, type StatQuestion, sameSourceWarning } from '../calc/replication';
import { ReplicationCard } from '../ui/ReplicationCard';
import { StabilityCard } from '../ui/StabilityCard';
import {
  batchShelfLife,
  poolability,
  POOL_ALPHA,
  type BatchSeries,
} from '../calc/stabilityConditions';
import { judgeReplication } from '../calc/replication';
import { F2Card } from '../ui/F2Card';

type Bench = 'compare' | 'groups' | 'calibration' | 'profiles' | 'quality' | 'stability' | 'power';

const BENCHES: { id: Bench; icon: string; name: string; blurb: string }[] = [
  { id: 'compare', icon: '⚖️', name: 'Compare two', blurb: 'Is batch A different from batch B, or from a target?' },
  { id: 'groups', icon: '📶', name: 'Compare several', blurb: 'Three or more formulations at once, and which pairs differ.' },
  { id: 'calibration', icon: '📏', name: 'Calibration', blurb: 'Standard curve, R², LOD and LOQ, and reading back.' },
  { id: 'profiles', icon: '💧', name: 'Release profiles', blurb: 'f1 and f2 similarity, and correlation between two measurements.' },
  { id: 'quality', icon: '', name: 'Outliers & normality', blurb: 'Grubbs, Anderson-Darling and the confidence interval.' },
  { id: 'stability', icon: '⏳', name: 'Stability', blurb: 'Shelf life from the ICH confidence band, and Arrhenius.' },
  { id: 'power', icon: '🧮', name: 'How many?', blurb: 'Sample size before the study, and what a fixed number could actually detect.' },
];

/** A box of numbers, typed or pulled from a record. */
export function Numbers({
  label,
  value,
  onChange,
  sources,
  placeholder,
  rows = 3,
  takeTimes,
  onSource,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  sources: DataSource[];
  placeholder?: string;
  rows?: number;
  takeTimes?: boolean;
  /** Told which saved set these came from, so the bench can see its unit. */
  onSource?: (s: DataSource | null) => void;
}) {
  const nums = parseNumbers(value);
  const id = `n-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const usable = takeTimes ? sources.filter((s) => s.times) : sources;
  return (
    <label className="field">
      <span className="lbl">{label}</span>
      <textarea
        id={id}
        aria-label={label}
        rows={rows}
        value={value}
        placeholder={placeholder ?? 'e.g. 32.1, 31.8, 32.4'}
        onChange={(e) => {
          onChange(e.target.value);
          // Typed over by hand: whatever was pulled no longer describes this.
          onSource?.(null);
        }}
      />
      {usable.length > 0 && (
        <select
          aria-label={`Use saved numbers for ${label}`}
          value=""
          onChange={(e) => {
            const s = usable.find((x) => x.id === e.target.value);
            if (s) {
              onChange((takeTimes ? s.times! : s.values).map((n) => String(Number(n.toPrecision(10)))).join(', '));
              onSource?.(s);
            }
          }}
        >
          <option value="">Use numbers already saved…</option>
          {usable.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      )}
      <span className="help">
        {nums.length === 0
          ? 'Type the readings, separated by commas, spaces or new lines.'
          : nums.length === 1
            ? '1 number'
            : `${nums.length} numbers · mean ${fmt(mean(nums), 5)} · SD ${fmt(sd(nums), 4)}`}
      </span>
    </label>
  );
}

function Answer({ result, notReportable }: { result: TestResult | null; notReportable?: string }) {
  if (!result) return <p className="small muted">Type at least two readings in each box.</p>;
  // A warning that is followed by the inflated p-value printed in full is
  // decoration: the eye goes to the small number and the warning is read as a
  // technicality. So when the n is wrong, the answer says so IN the answer.
  // The arithmetic is still shown, because it is not wrong arithmetic - what
  // is wrong is the claim it would be used to make.
  if (notReportable) {
    return (
      <div className="banner warn not-reportable">
        <div>
          <strong>{result.name} — not reportable as it stands</strong>
          <p style={{ margin: '0.3rem 0 0.5rem' }}>{notReportable}</p>
          <details>
            <summary>Show the arithmetic anyway</summary>
            <p className="small" style={{ margin: '0.5rem 0' }}>
              These numbers are correct for the values typed in. They describe the difference
              between two sets of readings. They do <strong>not</strong> describe a difference
              between formulations, and the p-value below is the one that must not be quoted.
            </p>
            <table className="data small struck">
              <tbody>
                <tr>
                  <th>Test statistic</th>
                  <td className="result">{fmt(result.statistic, 5)}</td>
                </tr>
                <tr>
                  <th>Degrees of freedom</th>
                  <td>{fmt(result.df, 4)}</td>
                </tr>
                <tr>
                  <th>p-value</th>
                  <td className="result">{pText(result.p)}</td>
                </tr>
                {result.detail.map((d) => (
                  <tr key={d.label}>
                    <th>{d.label}</th>
                    <td>{d.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </div>
    );
  }
  return (
    <div className={result.significant ? 'banner info' : 'banner warn'}>
      <div>
        <strong>{result.name}</strong>
        <p style={{ margin: '0.3rem 0 0.5rem' }}>{result.verdict}</p>
        <table className="data small">
          <tbody>
            <tr>
              <th>Test statistic</th>
              <td className="result">{fmt(result.statistic, 5)}</td>
            </tr>
            <tr>
              <th>Degrees of freedom</th>
              <td>{fmt(result.df, 4)}</td>
            </tr>
            <tr>
              <th>p-value</th>
              <td className="result">{pText(result.p)}</td>
            </tr>
            {result.detail.map((d) => (
              <tr key={d.label}>
                <th>{d.label}</th>
                <td>{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatisticsBench() {
  const v = useVault();
  const sources = useMemo(() => dataSources(v), [v]);
  const [bench, setBench] = useRemembered<Bench>('statistics.bench', 'compare', {
    valid: (k) => BENCHES.some((b) => b.id === k),
  });

  return (
    <div>
      <div className="row tabs" style={{ flexWrap: 'wrap' }}>
        {BENCHES.map((b) => (
          <button key={b.id} className={bench === b.id ? 'primary' : ''} onClick={() => setBench(b.id)}>
            {b.icon} {b.name}
          </button>
        ))}
      </div>
      <p className="small muted">{BENCHES.find((b) => b.id === bench)!.blurb}</p>
      {bench === 'compare' && <Compare sources={sources} />}
      {bench === 'groups' && <Groups sources={sources} />}
      {bench === 'calibration' && <CalibrationBench sources={sources} />}
      {bench === 'profiles' && <Profiles sources={sources} />}
      {bench === 'quality' && <Quality sources={sources} />}
      {bench === 'stability' && <Stability sources={sources} />}
      {bench === 'power' && <PowerBench />}
    </div>
  );
}

// ---------------- compare two ----------------

function Compare({ sources }: { sources: DataSource[] }) {
  const [kind, setKind] = useState<'two' | 'one' | 'paired'>('two');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  // What the numbers are, and what the test is for. Remembered, because
  // nobody wants to answer the same question on every visit - and asked
  // before any p-value is reported, because it decides what n is.
  const [question, setQuestion] = useRemembered<StatQuestion>(
    'stats.question',
    'betweenFormulations',
    { valid: (k) => k === 'betweenFormulations' || k === 'withinOneBatch' },
  );
  const [kindA, setKindA] = useRemembered<ReplicationKind>('stats.kindA', 'unstated', {
    valid: (k) => REPLICATION_KINDS.some((r) => r.id === k),
  });
  const [kindB, setKindB] = useRemembered<ReplicationKind>('stats.kindB', 'unstated', {
    valid: (k) => REPLICATION_KINDS.some((r) => r.id === k),
  });
  const [srcA, setSrcA] = useState<DataSource | null>(null);
  const [srcB, setSrcB] = useState<DataSource | null>(null);
  const [claimed, setClaimed] = useState('');
  const [welch, setWelch] = useState(true);
  const av = parseNumbers(a);
  const bv = parseNumbers(b);

  const result =
    kind === 'one'
      ? oneSampleT(av, Number(claimed))
      : kind === 'paired'
        ? pairedT(av, bv)
        : twoSampleT(av, bv, { welch });
  const spread = kind === 'two' ? varianceRatioTest(av, bv) : null;
  const normA = normality(av);
  const normB = kind === 'one' ? null : normality(bv);
  // Choosing the same entry on both sides compares a batch with itself. It is
  // easy to do by accident from a list of saved numbers, and it looks exactly
  // like a real comparison once the p-value is printed.
  const sameWarning = kind === 'one' ? undefined : sameSourceWarning(srcA?.id, srcB?.id);

  // Whether the answer may be quoted at all. A p-value worked out from six
  // readings of two preparations is not a statement about formulations, and
  // printing it beside a warning is how it ends up in a thesis regardless.
  const replication = judgeReplication(
    kind === 'one'
      ? [{ name: 'Group 1', count: av.length, kind: kindA }]
      : [
          { name: kind === 'paired' ? 'Before' : 'Group 1', count: av.length, kind: kindA },
          { name: kind === 'paired' ? 'After' : 'Group 2', count: bv.length, kind: kindB },
        ],
    question,
  );
  const notReportable =
    replication.state === 'collapse'
      ? `${replication.message} The p-value below was worked out as though every reading were a separate preparation, so it cannot be quoted as a difference between formulations.`
      : sameWarning
        ? `${sameWarning} Whatever the p-value says, it is not a comparison between formulations.`
        : undefined;

  return (
    <div className="card">
      <label className="field">
        <span className="lbl">What are you comparing?</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="two">Two separate groups (two batches, two methods)</option>
          <option value="paired">The same samples twice (before and after)</option>
          <option value="one">One group against a claimed value</option>
        </select>
      </label>
      <Numbers
        label={kind === 'paired' ? 'Before' : 'Group 1'}
        value={a}
        onChange={setA}
        sources={sources}
        onSource={setSrcA}
      />
      {kind === 'one' ? (
        <label className="field">
          <span className="lbl">Claimed value</span>
          <input
            type="text"
            inputMode="decimal"
            value={claimed}
            onChange={(e) => setClaimed(e.target.value)}
            placeholder="e.g. 100"
          />
          <span className="help">The label claim, the specification, or the value from the literature.</span>
        </label>
      ) : (
        <Numbers
          label={kind === 'paired' ? 'After' : 'Group 2'}
          value={b}
          onChange={setB}
          sources={sources}
          onSource={setSrcB}
        />
      )}
      {kind === 'two' && (
        <label className="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={welch} onChange={(e) => setWelch(e.target.checked)} />
          <span>
            Do not assume the two groups scatter equally (Welch)
            <br />
            <span className="help">Leave this ticked unless the F-test below says the spreads match.</span>
          </span>
        </label>
      )}
      <ReplicationCard
        groups={
          kind === 'one'
            ? [{ name: 'Group 1', count: av.length, kind: kindA, unit: srcA?.unit }]
            : [
                { name: kind === 'paired' ? 'Before' : 'Group 1', count: av.length, kind: kindA, unit: srcA?.unit },
                { name: kind === 'paired' ? 'After' : 'Group 2', count: bv.length, kind: kindB, unit: srcB?.unit },
              ]
        }
        question={question}
        onQuestion={setQuestion}
        onKind={(i, k) => (i === 0 ? setKindA(k) : setKindB(k))}
      />
      {sameWarning && (
        <div className="banner warn" role="status">
          <div>
            <strong>Both columns are the same batch</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{sameWarning}</p>
          </div>
        </div>
      )}
      <Answer result={result} notReportable={notReportable} />
      {result && !notReportable && (
        <StatReportBox
          test={result.name}
          kind={kind === 'one' ? 'one-sample-t' : kind === 'paired' ? 'paired-t' : welch ? 'welch-t' : 'pooled-t'}
          samples={
            kind === 'one'
              ? [{ label: 'Group 1', values: av }]
              : [
                  { label: kind === 'paired' ? 'Before' : 'Group 1', values: av },
                  { label: kind === 'paired' ? 'After' : 'Group 2', values: bv },
                ]
          }
          extras={['Significance level: 0.05, two-sided']}
        />
      )}
      <CrossCheckButton
        analysis={
          !result
            ? null
            : kind === 'one'
              ? fromOneSample(`One group against ${claimed}`, av, Number(claimed), result)
              : kind === 'paired'
                ? fromPaired('Before and after, same samples', av, bv, result)
                : fromTwoSample('Two groups compared', av, bv, ['Group 1', 'Group 2'], result, welch)
        }
      />
      {spread && (
        <p className="small muted">
          <strong>Spread check:</strong> {spread.verdict}
        </p>
      )}
      {(normA || normB) && (
        <p className="small muted">
          <strong>Normality:</strong> {normA ? `Group 1 — ${normA.note}` : ''} {normB ? `Group 2 — ${normB.note}` : ''}
          {!normA && !normB ? 'Five or more readings are needed before normality can be judged.' : ''}
        </p>
      )}
    </div>
  );
}

// ---------------- several groups ----------------

function Groups({ sources }: { sources: DataSource[] }) {
  const [names, setNames] = useState(['Formulation A', 'Formulation B', 'Formulation C']);
  const [texts, setTexts] = useState(['', '', '']);
  const groups = names.map((name, i) => ({ name: name || `Group ${i + 1}`, values: parseNumbers(texts[i] ?? '') }));
  const result = oneWayAnova(groups);

  // Comparing F1 against F2 against F3 is where a thesis makes its central
  // claim, so it is the last place that should take "three readings" on
  // trust. One answer covers every group: a student does not prepare one
  // formulation in triplicate and sample the next one three times.
  const [question, setQuestion] = useRemembered<StatQuestion>(
    'stats.anovaQuestion',
    'betweenFormulations',
    { valid: (k) => k === 'betweenFormulations' || k === 'withinOneBatch' },
  );
  const [kind, setKind] = useRemembered<ReplicationKind>('stats.anovaKind', 'unstated', {
    valid: (k) => REPLICATION_KINDS.some((r) => r.id === k),
  });
  const [srcs, setSrcs] = useState<(DataSource | null)[]>([]);
  const setSrc = (i: number, src: DataSource | null) =>
    setSrcs((prev) => {
      const next = [...prev];
      next[i] = src;
      return next;
    });

  const live = groups.filter((g) => g.values.length > 0);
  const replication = judgeReplication(
    live.map((g) => ({ name: g.name, count: g.values.length, kind })),
    question,
  );
  const notReportable =
    replication.state === 'collapse'
      ? `${replication.message} The F-test below was worked out as though every reading were a separate preparation, so it cannot be quoted as a difference between formulations.`
      : undefined;

  const setText = (i: number, s: string) => setTexts(texts.map((t, j) => (j === i ? s : t)));
  const setName = (i: number, s: string) => setNames(names.map((t, j) => (j === i ? s : t)));

  return (
    <div className="card">
      {names.map((n, i) => (
        <div key={i} className="row" style={{ gap: '0.6rem', alignItems: 'flex-start' }}>
          <label className="field" style={{ flex: '0 0 11rem' }}>
            <span className="lbl">Name</span>
            <input type="text" value={n} onChange={(e) => setName(i, e.target.value)} />
          </label>
          <div className="grow">
            <Numbers
              label={`Readings ${i + 1}`}
              value={texts[i] ?? ''}
              onChange={(s) => setText(i, s)}
              sources={sources}
              rows={2}
              onSource={(src) => setSrc(i, src)}
            />
          </div>
        </div>
      ))}
      <div className="row">
        <button
          onClick={() => {
            setNames([...names, `Formulation ${String.fromCharCode(65 + names.length)}`]);
            setTexts([...texts, '']);
          }}
        >
          Add a group
        </button>
        {names.length > 2 && (
          <button
            onClick={() => {
              setNames(names.slice(0, -1));
              setTexts(texts.slice(0, -1));
            }}
          >
            Remove the last
          </button>
        )}
      </div>
      <ReplicationCard
        groups={live.map((g) => ({
          name: g.name,
          count: g.values.length,
          kind,
          // live is a filtered view of groups, so the source index has to come
          // from the unfiltered list or the units land on the wrong group.
          unit: srcs[groups.indexOf(g)]?.unit,
        }))}
        question={question}
        onQuestion={setQuestion}
        onKind={(_, k) => setKind(k)}
        oneAnswer="All of these groups were made the same way"
      />
      {result ? (
        <>
          <Answer result={result} notReportable={notReportable} />
          {notReportable && (
            <p className="small muted">
              The groups and their means are still shown below, because seeing them is how you
              decide what to prepare next. What is withheld is the claim that they differ.
            </p>
          )}
          {!notReportable && <StatReportBox
            test={`${result.name}, followed by ${result.postHocName}`}
            kind="anova"
            samples={groups.filter((g) => g.values.length >= 2).map((g) => ({ label: g.name, values: g.values }))}
            extras={['Significance level: 0.05, two-sided']}
          />}
          <CrossCheckButton
            analysis={fromAnova(
              `${result.groups.length} groups compared`,
              names.map((n, i) => ({ name: n, values: parseNumbers(texts[i] ?? '') })).filter((g) => g.values.length >= 2),
              result,
            )}
          />
          <h3>The groups</h3>
          <div className="table-wrap series-view">
            <table className="data">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>n</th>
                  <th>Mean</th>
                  <th>SD</th>
                </tr>
              </thead>
              <tbody>
                {result.groups.map((g) => (
                  <tr key={g.name}>
                    <td>{g.name}</td>
                    <td>{g.n}</td>
                    <td className="result">{fmt(g.mean, 5)}</td>
                    <td>{fmt(g.sd, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>{result.postHocName}</h3>
          <div className="table-wrap series-view">
            <table className="data">
              <thead>
                <tr>
                  <th>Pair</th>
                  <th>Difference</th>
                  <th>95 % confidence</th>
                  <th>q</th>
                  <th>p-value</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {result.postHoc.map((p) => (
                  <tr key={`${p.a}-${p.b}`}>
                    <td>
                      {p.a} vs {p.b}
                    </td>
                    <td className="result">{fmt(p.difference, 5)}</td>
                    <td className="small">
                      {fmt(p.low, 4)} to {fmt(p.high, 4)}
                    </td>
                    <td>{fmt(p.q, 4)}</td>
                    <td>{pText(p.p)}</td>
                    <td className={p.significant ? 'sig' : 'muted'}>{p.significant ? 'differ' : 'same'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            A pair whose confidence range does not include zero differs. The correction is already in these numbers, so
            they can be quoted as they are.
          </p>
        </>
      ) : (
        <p className="small muted">Put at least two readings in at least two of the groups.</p>
      )}
    </div>
  );
}

// ---------------- calibration ----------------

function CalibrationBench({ sources }: { sources: DataSource[] }) {
  const [xs, setXs] = useState('');
  const [ys, setYs] = useState('');
  const [reading, setReading] = useState('');
  const [unit, setUnit] = useState('µg/mL');
  const c = calibration(parseNumbers(xs), parseNumbers(ys));
  const back = c && reading.trim() !== '' ? c.concentrationFor(Number(reading)) : null;

  return (
    <div className="card">
      <Numbers label="Concentrations of the standards" value={xs} onChange={setXs} sources={sources} placeholder="e.g. 0, 2, 4, 6, 8, 10" />
      <Numbers label="Readings (absorbance, area…)" value={ys} onChange={setYs} sources={sources} placeholder="e.g. 0.012, 0.145, …" />
      <label className="field">
        <span className="lbl">Concentration unit</span>
        <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} />
      </label>
      {c ? (
        <>
          <div className="banner info">
            <div>
              <strong>{c.equation}</strong>
              <p className="small" style={{ margin: '0.3rem 0 0' }}>
                {c.note}
              </p>
            </div>
          </div>
          <div className="table-wrap series-view">
            <table className="data">
              <tbody>
                <tr>
                  <th>Slope (sensitivity)</th>
                  <td className="result">
                    {fmt(c.slope, 6)} ± {fmt(c.slopeSe, 3)}
                  </td>
                  <th>95 % range of the slope</th>
                  <td>
                    {fmt(c.slopeLow, 5)} to {fmt(c.slopeHigh, 5)}
                  </td>
                </tr>
                <tr>
                  <th>Intercept</th>
                  <td>
                    {fmt(c.intercept, 6)} ± {fmt(c.interceptSe, 3)}
                  </td>
                  <th>Intercept vs zero</th>
                  <td>p = {pText(c.interceptP)}</td>
                </tr>
                <tr>
                  <th>R²</th>
                  <td className="result">{fmt(c.r2, 6)}</td>
                  <th>r</th>
                  <td>{fmt(c.r, 6)}</td>
                </tr>
                <tr>
                  <th>Residual SD (σ)</th>
                  <td>{fmt(c.residualSd, 5)}</td>
                  <th>Standards</th>
                  <td>{c.n}</td>
                </tr>
                <tr>
                  <th>LOD (3.3 σ / slope)</th>
                  <td className="result">
                    {fmt(c.lod, 4)} {unit}
                  </td>
                  <th>LOQ (10 σ / slope)</th>
                  <td className="result">
                    {fmt(c.loq, 4)} {unit}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <label className="field">
            <span className="lbl">Read a concentration back from a measurement</span>
            <input
              type="text"
              inputMode="decimal"
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              placeholder="e.g. 0.350"
            />
          </label>
          {back !== null && Number.isFinite(back) && (
            <div className="calc-answer">
              <strong>
                {fmt(back, 5)} {unit}
              </strong>{' '}
              <span className="small">
                {back < c.loq ? ' — below the limit of quantification, so report it as "below LOQ".' : ' — within the working range.'}
              </span>
            </div>
          )}
          <p className="small muted">
            LOD and LOQ here follow the ICH Q2 formula from the residual standard deviation of the line. State in the
            thesis which of the ICH approaches you used.
          </p>
          <StatReportBox
            test="Unweighted least-squares straight line, with LOD and LOQ by the ICH Q2 residual-standard-deviation formula"
            kind="regression"
            samples={[
              { label: 'Standards', values: parseNumbers(xs) },
              { label: 'Readings', values: parseNumbers(ys) },
            ]}
            residuals={residualsOf(parseNumbers(xs), parseNumbers(ys), c.slope, c.intercept)}
            extras={[`Standards: ${c.n} · R² = ${fmt(c.r2, 6)} · residual SD = ${fmt(c.residualSd, 5)}`]}
          />
          <CrossCheckButton analysis={fromCalibration('Calibration curve', parseNumbers(xs), parseNumbers(ys), c)} />
        </>
      ) : (
        <p className="small muted">Three or more standards are needed, with a reading for each.</p>
      )}
    </div>
  );
}

// ---------------- release profiles ----------------

function Profiles({ sources }: { sources: DataSource[] }) {
  const [ref, setRef] = useState('');
  const [test, setTest] = useState('');
  const [cx, setCx] = useState('');
  const [cy, setCy] = useState('');
  const sim = similarityFactors(parseNumbers(ref), parseNumbers(test));

  // f2 is the number that travels furthest with the least qualification, so
  // the conditions the guidance puts on it are checked beside it. When a
  // profile is pulled from a saved release study the app has the vessels and
  // can check the spread itself; typed in as means, it says it cannot.
  const [refSrc, setRefSrc] = useState<DataSource | null>(null);
  const [testSrc, setTestSrc] = useState<DataSource | null>(null);
  const [refBatches, setRefBatches] = useRemembered<number>('stats.f2RefBatches', 0, {
    valid: (n) => typeof n === 'number' && n >= 0 && n <= 99,
  });
  const [testBatches, setTestBatches] = useRemembered<number>('stats.f2TestBatches', 0, {
    valid: (n) => typeof n === 'number' && n >= 0 && n <= 99,
  });
  const p = pearson(parseNumbers(cx), parseNumbers(cy));
  const s = spearman(parseNumbers(cx), parseNumbers(cy));

  return (
    <>
      <div className="card">
        <h2>f1 and f2 similarity</h2>
        <p className="small muted">
          Percentage released at each time point, in the same order for both. The comparison keeps only the first point
          past 85 % release, as the guidance asks.
        </p>
        <Numbers
          label="Reference profile (% released)"
          value={ref}
          onChange={setRef}
          sources={sources}
          placeholder="e.g. 20, 45, 65, 80, 88"
          onSource={setRefSrc}
        />
        <Numbers
          label="Test profile (% released)"
          value={test}
          onChange={setTest}
          sources={sources}
          placeholder="e.g. 18, 42, 62, 78, 85"
          onSource={setTestSrc}
        />
        <div className="grid two">
          <label className="field">
            <span className="lbl">Independent batches behind the reference</span>
            <select
              aria-label="Independent batches behind the reference"
              value={String(refBatches)}
              onChange={(e) => setRefBatches(Number(e.target.value))}
            >
              <option value="0">— not said —</option>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'batch' : 'batches'}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="lbl">Independent batches behind the test</span>
            <select
              aria-label="Independent batches behind the test"
              value={String(testBatches)}
              onChange={(e) => setTestBatches(Number(e.target.value))}
            >
              <option value="0">— not said —</option>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'batch' : 'batches'}
                </option>
              ))}
            </select>
          </label>
        </div>
        {sim ? (
          <div className={sim.similar ? 'banner info' : 'banner warn'}>
            <div>
              <strong>
                f2 = {fmt(sim.f2, 4)} · f1 = {fmt(sim.f1, 3)}
              </strong>
              <p className="small" style={{ margin: '0.3rem 0 0' }}>
                {sim.note} Points compared: {sim.points}.
              </p>
            </div>
          </div>
        ) : (
          <p className="small muted">Three or more time points are needed in each profile.</p>
        )}
        {sim && (
          <F2Card
            input={{
              reference: parseNumbers(ref),
              test: parseNumbers(test),
              times: refSrc?.times ?? testSrc?.times,
              referenceCounts: refSrc?.counts,
              testCounts: testSrc?.counts,
              referenceRsd: refSrc?.rsd,
              testRsd: testSrc?.rsd,
              referenceBatches: refBatches || undefined,
              testBatches: testBatches || undefined,
              pointsUsed: sim.points,
            }}
          />
        )}
        {sim && (
          <StatReportBox
            test="f1 (difference factor) and f2 (similarity factor)"
            kind="profile"
            samples={[
              { label: 'Reference', values: parseNumbers(ref) },
              { label: 'Test', values: parseNumbers(test) },
            ]}
            extras={[
              `Time points compared: ${sim.points}`,
              ...(refBatches && testBatches
                ? [
                    `Independent batches: ${refBatches} reference, ${testBatches} test`,
                  ]
                : []),
            ]}
          />
        )}
        {sim && (
          <CrossCheckButton analysis={fromSimilarity('Release profiles compared (f1, f2)', parseNumbers(ref), parseNumbers(test), sim)} />
        )}
      </div>
      <div className="card">
        <h2>Correlation between two measurements</h2>
        <p className="small muted">
          For example gel strength against polymer level, or an in-vitro result against an in-vivo one.
        </p>
        <Numbers label="First measurement" value={cx} onChange={setCx} sources={sources} rows={2} />
        <Numbers label="Second measurement" value={cy} onChange={setCy} sources={sources} rows={2} />
        {p ? (
          <div className="banner info">
            <div>
              <strong>Pearson r = {fmt(p.r, 5)}</strong>
              <p className="small" style={{ margin: '0.3rem 0 0' }}>
                {p.note} 95 % confidence {fmt(p.low, 3)} to {fmt(p.high, 3)}.
                {s ? ` Spearman (rank) r = ${fmt(s.r, 4)}, p = ${pText(s.p)} — use this one if the relationship bends.` : ''}
              </p>
            </div>
          </div>
        ) : (
          <p className="small muted">Three or more pairs are needed.</p>
        )}
        {p && (
          <StatReportBox
            test={`Pearson correlation${s ? ', with Spearman rank correlation alongside' : ''}`}
            kind="correlation"
            samples={[
              { label: 'First measurement', values: parseNumbers(cx) },
              { label: 'Second measurement', values: parseNumbers(cy) },
            ]}
            extras={[`Pairs: ${p.n} · two-sided test of r against zero`]}
          />
        )}
        {p && (
          <CrossCheckButton
            analysis={fromCorrelation('Correlation between two measurements', parseNumbers(cx), parseNumbers(cy), p, [
              'First measurement',
              'Second measurement',
            ])}
          />
        )}
      </div>
    </>
  );
}

// ---------------- outliers and normality ----------------

function Quality({ sources }: { sources: DataSource[] }) {
  const [text, setText] = useState('');
  const values = parseNumbers(text);
  const g = grubbs(values);
  const n = normality(values);
  const ci = confidenceInterval(values);

  return (
    <div className="card">
      <Numbers label="The readings to check" value={text} onChange={setText} sources={sources} rows={4} />
      {ci && (
        <div className="calc-answer">
          <strong>{ci.text}</strong>
          <br />
          <span className="small">
            SD {fmt(ci.sd, 4)} · standard error {fmt(ci.sem, 4)} · RSD {fmt((ci.sd / ci.mean) * 100, 3)} %
          </span>
        </div>
      )}
      {g && (
        <div className={g.isOutlier ? 'banner warn' : 'banner info'}>
          <div>
            <strong>Grubbs' test for a single outlier</strong>
            <p className="small" style={{ margin: '0.3rem 0 0' }}>
              {g.note} G = {fmt(g.g, 4)}, critical value {fmt(g.critical, 4)}, p = {pText(g.p)}.
            </p>
          </div>
        </div>
      )}
      {n ? (
        <div className={n.normal ? 'banner info' : 'banner warn'}>
          <div>
            <strong>Anderson-Darling test for normality</strong>
            <p className="small" style={{ margin: '0.3rem 0 0' }}>
              {n.note} Skewness {fmt(n.skewness, 3)}, excess kurtosis {fmt(n.kurtosis, 3)}, n = {n.n}.
            </p>
          </div>
        </div>
      ) : (
        <p className="small muted">Five or more readings are needed to judge normality; three for Grubbs' test.</p>
      )}
      {(g || n || ci) && (
        <StatReportBox
          test={[
            ci ? '95 % confidence interval for the mean (t-based)' : '',
            g ? 'Grubbs’ test for a single outlier' : '',
            n ? 'Anderson-Darling test for normality' : '',
          ]
            .filter(Boolean)
            .join('; ')}
          kind="outlier"
          samples={[{ label: 'Readings', values }]}
          extras={['Significance level: 0.05, two-sided']}
        />
      )}
      {n ? (
        <CrossCheckButton analysis={fromNormality('Normality of the readings', values, n)} />
      ) : g ? (
        <CrossCheckButton analysis={fromGrubbs('Outlier check (Grubbs)', values, g)} />
      ) : null}
    </div>
  );
}

// ---------------- stability ----------------

function Stability({ sources }: { sources: DataSource[] }) {
  const [times, setTimes] = useState('');
  const [values, setValues] = useState('');
  const [limit, setLimit] = useState('95');
  // How many independent batches, and - when there is more than one - each
  // batch's own readings, which is what Q1E's poolability test needs.
  const [batches, setBatches] = useRemembered<string>('stats.stabilityBatches', '0', {
    valid: (t) => typeof t === 'string' && /^[0-5]$/.test(t),
  });
  const [perBatch, setPerBatch] = useState<string[]>(['', '', '']);
  const [temps, setTemps] = useState('');
  const [rates, setRates] = useState('');
  const [predictAt, setPredictAt] = useState('25');
  const life = shelfLife(parseNumbers(times), parseNumbers(values), Number(limit));
  const arr = arrhenius(parseNumbers(temps), parseNumbers(rates));

  const nBatches = Number(batches);
  const series: BatchSeries[] = useMemo(
    () =>
      perBatch
        .slice(0, Math.max(0, nBatches))
        .map((text, i) => ({
          label: `Batch ${i + 1}`,
          times: parseNumbers(times),
          values: parseNumbers(text),
        }))
        .filter((b) => b.values.length >= 3),
    [perBatch, nBatches, times],
  );
  const pooled = series.length >= 2 ? poolability(series) : undefined;
  const individual = series.map((b) => ({
    label: b.label,
    months: batchShelfLife(b, Number(limit)),
  }));
  const lastObserved = Math.max(0, ...parseNumbers(times));

  return (
    <>
      <div className="card">
        <h2>Shelf life (ICH Q1E)</h2>
        <Numbers label="Time points (months)" value={times} onChange={setTimes} sources={sources} placeholder="e.g. 0, 3, 6, 9, 12" rows={2} takeTimes />
        <Numbers label="Assay or content at each time" value={values} onChange={setValues} sources={sources} placeholder="e.g. 100.2, 99.1, …" rows={2} />
        <label className="field">
          <span className="lbl">Specification limit</span>
          <input type="text" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} />
          <span className="help">The value the product must stay above (or below), e.g. 95 % of label.</span>
        </label>
        {life ? (
          <>
            <div className={life.shelfLife === null ? 'banner info' : 'banner warn'}>
              <div>
                <strong>
                  {life.shelfLife === null ? 'No shelf life needed from this data' : `Shelf life ≈ ${fmt(life.shelfLife, 4)} months`}
                </strong>
                <p className="small" style={{ margin: '0.3rem 0 0' }}>
                  {life.note}
                </p>
              </div>
            </div>
            <StabilityChart life={life} times={parseNumbers(times)} values={parseNumbers(values)} />
            <p className="small muted">
              The dashed line is the 95 % one-sided confidence band of the fitted line — ICH Q1E sets the shelf life
              where that band, not the line itself, reaches the limit.
            </p>
          </>
        ) : (
          <p className="small muted">Three or more time points with a result are needed.</p>
        )}
        {life && (
          <StatReportBox
            test="Least-squares regression of content against time, with the one-sided 95 % confidence band (ICH Q1E)"
            kind="stability"
            samples={[
              { label: 'Time points', values: parseNumbers(times) },
              { label: 'Results', values: parseNumbers(values) },
            ]}
            residuals={residualsOf(parseNumbers(times), parseNumbers(values), life.slope, life.intercept)}
            extras={[`Time points: ${life.n} · R² = ${fmt(life.r2, 5)} · limit ${fmt(life.limit, 5)}`]}
          />
        )}
        {life && <CrossCheckButton analysis={fromShelfLife('Shelf life (ICH Q1E)', parseNumbers(times), parseNumbers(values), life)} />}
      </div>

      <div className="card">
        <h3>Where these readings came from</h3>
        <p className="help">
          A shelf life is a statement about the product, and ICH asks for three batches before anyone may
          make one. The arithmetic above will run on a single batch and give you a confident-looking
          answer either way, so this is the question that decides what the answer is worth.
        </p>
        <label className="field">
          <span className="lbl">Independent batches behind these readings</span>
          <select value={batches} onChange={(e) => setBatches(e.target.value)} aria-label="Independent batches behind these readings">
            <option value="0">Not said yet</option>
            <option value="1">1 &mdash; one batch, sampled through time</option>
            <option value="2">2 batches</option>
            <option value="3">3 batches</option>
            <option value="4">4 batches</option>
            <option value="5">5 or more batches</option>
          </select>
        </label>

        {nBatches >= 2 && (
          <>
            <p className="help">
              Enter each batch&rsquo;s results separately, at the same time points as above, and the app will
              run the analysis of covariance Q1E asks for before the batches are combined &mdash; slopes
              first, then intercepts, at a significance level of {POOL_ALPHA}.
            </p>
            {Array.from({ length: Math.min(nBatches, 5) }, (_, i) => (
              <label className="field" key={i}>
                <span className="lbl">Batch {i + 1} results</span>
                <textarea
                  rows={2}
                  aria-label={`Batch ${i + 1} results`}
                  value={perBatch[i] ?? ''}
                  placeholder="e.g. 100.2, 99.3, 98.6, 97.5, 96.9"
                  onChange={(e) =>
                    setPerBatch((p) => {
                      const next = [...p];
                      while (next.length <= i) next.push('');
                      next[i] = e.target.value;
                      return next;
                    })
                  }
                />
              </label>
            ))}
            {pooled && (
              <div className={`banner ${pooled.verdict === 'poolAll' ? 'ok' : 'warn'}`}>
                <strong>
                  {pooled.verdict === 'poolAll'
                    ? 'These batches may be combined'
                    : pooled.verdict === 'tooFew'
                      ? 'The test could not be run'
                      : 'These batches may not simply be combined'}
                </strong>
                <p>{pooled.message}</p>
              </div>
            )}
            {individual.filter((b) => b.months !== null).length > 1 && (
              <table className="data small">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Its own shelf life</th>
                  </tr>
                </thead>
                <tbody>
                  {individual.map((b) => (
                    <tr key={b.label}>
                      <td>{b.label}</td>
                      <td>{b.months === null ? '\u2014' : `${fmt(b.months, 3)} months`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      <StabilityCard
        input={{
          batches: nBatches,
          lastObserved,
          shelfLife: life ? life.shelfLife : null,
          pooled,
          individual,
        }}
      />
      <div className="card">
        <h2>Arrhenius: carrying an accelerated result to room temperature</h2>
        <Numbers label="Temperatures (°C)" value={temps} onChange={setTemps} sources={sources} placeholder="e.g. 25, 40, 60" rows={2} />
        <Numbers label="Rate constant at each temperature" value={rates} onChange={setRates} sources={sources} placeholder="e.g. 0.0012, 0.0048, 0.0251" rows={2} />
        <label className="field">
          <span className="lbl">Predict the rate at (°C)</span>
          <input type="text" inputMode="decimal" value={predictAt} onChange={(e) => setPredictAt(e.target.value)} />
        </label>
        {arr ? (
          <div className="banner info">
            <div>
              <strong>Activation energy {fmt(arr.activationEnergy / 1000, 4)} kJ/mol</strong>
              <p className="small" style={{ margin: '0.3rem 0 0' }}>
                {arr.note}
                {Number.isFinite(Number(predictAt)) && (
                  <>
                    {' '}
                    Predicted rate constant at {predictAt} °C: <strong>{fmt(arr.rateAt(Number(predictAt)), 5)}</strong>.
                  </>
                )}
              </p>
            </div>
          </div>
        ) : (
          <p className="small muted">Two or more temperatures with a positive rate constant are needed.</p>
        )}
        {arr && (
          <StatReportBox
            test="Arrhenius plot: least-squares fit of ln k against 1/T"
            kind="regression"
            samples={[
              { label: 'Temperatures', values: parseNumbers(temps) },
              { label: 'Rate constants', values: parseNumbers(rates) },
            ]}
            extras={['Extrapolating below the temperatures studied assumes the same degradation pathway throughout.']}
          />
        )}
        {arr && <CrossCheckButton analysis={fromArrhenius('Arrhenius fit', parseNumbers(temps), parseNumbers(rates), arr)} />}
      </div>
    </>
  );
}

function StabilityChart({
  life,
  times,
  values,
}: {
  life: NonNullable<ReturnType<typeof shelfLife>>;
  times: number[];
  values: number[];
}) {
  const W = 340;
  const H = 200;
  const padL = 40;
  const padB = 28;
  const xMax = Math.max(life.shelfLife ?? 0, ...life.band.map((b) => b.t)) || 1;
  const ys = [...values, ...life.band.map((b) => b.bound), life.limit];
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const sx = (x: number) => padL + (x / xMax) * (W - padL - 10);
  const sy = (y: number) => H - padB - ((y - yMin) / (yMax - yMin || 1)) * (H - padB - 12);
  return (
    <svg className="surface-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Stability line with its confidence band">
      <line x1={padL} x2={W - 10} y1={sy(life.limit)} y2={sy(life.limit)} stroke="var(--danger)" strokeWidth="1.2" />
      <text x={W - 12} y={sy(life.limit) - 3} textAnchor="end" fontSize="8" fill="var(--danger)">
        limit {fmt(life.limit, 5)}
      </text>
      <polyline
        points={life.band.map((b) => `${sx(b.t)},${sy(b.fit)}`).join(' ')}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="1.6"
      />
      <polyline
        points={life.band.map((b) => `${sx(b.t)},${sy(b.bound)}`).join(' ')}
        fill="none"
        stroke="var(--primary)"
        strokeDasharray="4 3"
        strokeWidth="1.2"
      />
      {times.map((t, i) => (
        <circle key={i} cx={sx(t)} cy={sy(values[i])} r="2.8" fill="var(--primary-strong)" />
      ))}
      {life.shelfLife !== null && (
        <line
          x1={sx(life.shelfLife)}
          x2={sx(life.shelfLife)}
          y1={12}
          y2={H - padB}
          stroke="var(--muted)"
          strokeDasharray="2 3"
        />
      )}
      <line x1={padL} x2={W - 10} y1={H - padB} y2={H - padB} stroke="var(--border)" />
      <line x1={padL} x2={padL} y1={12} y2={H - padB} stroke="var(--border)" />
      <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" fontSize="8.5" fill="var(--muted)">
        Time (months)
      </text>
      <text x={padL - 4} y={sy(yMax) + 4} textAnchor="end" fontSize="8" fill="var(--muted)">
        {fmt(yMax, 4)}
      </text>
      <text x={padL - 4} y={sy(yMin)} textAnchor="end" fontSize="8" fill="var(--muted)">
        {fmt(yMin, 4)}
      </text>
    </svg>
  );
}
