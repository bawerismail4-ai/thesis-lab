import { useMemo, useState } from 'react';
import {
  accuracy,
  precision,
  quantitationLimit,
  reportText,
  specificity,
  suitability,
  validationReport,
  type Judged,
  type PrecisionGroup,
  type RecoveryLevel,
} from '../calc/validation';
import { calibration } from '../calc/tests';
import { parseNumbers } from '../ui/numbers';
import { parseNum } from '../ui/fields';
import { toast } from '../ui/store';

function Box({
  label,
  hint,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span className="lbl">{label}</span>
      {hint ? <span className="small muted">{hint}</span> : null}
      <input type="text" inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

const mark = (o: Judged['outcome']) =>
  o === 'pass' ? '✓ pass' : o === 'fail' ? '✗ fail' : o === 'unjudged' ? '— not judged' : '— no data';

/**
 * Validating the analytical procedure.
 *
 * The statistics are small; the care is in what the numbers are allowed to
 * claim. Three things this screen insists on, because they are the three
 * mistakes a methods chapter usually makes:
 *
 *   - the numeric limits belong to the laboratory, not to ICH Q2;
 *   - a quantitation limit estimated from the calibration line has not been
 *     measured until samples have been analysed at that level;
 *   - a clean placebo is not specificity.
 */
export function ValidationBench() {
  // Accuracy
  const [levelRows, setLevelRows] = useState([
    { id: 'a', label: '80 %', added: '', found: '' },
    { id: 'b', label: '100 %', added: '', found: '' },
    { id: 'c', label: '120 %', added: '', found: '' },
  ]);
  const [bandLow, setBandLow] = useState('98');
  const [bandHigh, setBandHigh] = useState('102');

  // Precision
  const [precRows, setPrecRows] = useState([
    { id: 'p1', label: 'Day 1', values: '' },
    { id: 'p2', label: 'Day 2', values: '' },
  ]);
  const [repLimit, setRepLimit] = useState('2');
  const [intLimit, setIntLimit] = useState('3');

  // Specificity
  const [placebo, setPlacebo] = useState('');
  const [analyte, setAnalyte] = useState('');

  // System suitability
  const [tR, setTR] = useState('');
  const [w5, setW5] = useState('');
  const [f5, setF5] = useState('');
  const [wHalf, setWHalf] = useState('');
  const [nbR, setNbR] = useState('');
  const [nbW, setNbW] = useState('');
  const [areas, setAreas] = useState('');

  // Quantitation limit
  const [calConc, setCalConc] = useState('');
  const [calSig, setCalSig] = useState('');
  const [loqValues, setLoqValues] = useState('');
  const [loqNominal, setLoqNominal] = useState('');

  const acc = useMemo(() => {
    const levels: RecoveryLevel[] = levelRows
      .map((r) => ({ label: r.label, added: parseNumbers(r.added), found: parseNumbers(r.found) }))
      .filter((l) => l.added.length && l.found.length);
    if (!levels.length) return null;
    const lo = parseNum(bandLow) ?? 98;
    const hi = parseNum(bandHigh) ?? 102;
    return accuracy(levels, {
      low: { value: lo, source: `A ${lo} to ${hi} % band, set by this laboratory for this procedure. ICH Q2 names accuracy as a characteristic to assess; it does not set the band.` },
      high: { value: hi, source: 'See above.' },
    });
  }, [levelRows, bandLow, bandHigh]);

  const prec = useMemo(() => {
    const groups: PrecisionGroup[] = precRows
      .map((r) => ({ label: r.label, values: parseNumbers(r.values) }))
      .filter((g) => g.values.length >= 2);
    if (!groups.length) return null;
    return precision(groups, {
      repeatability: {
        value: parseNum(repLimit) ?? 2,
        source: 'Set by this laboratory. ICH Q2 sets no number.',
      },
      intermediate: {
        value: parseNum(intLimit) ?? 3,
        source: 'Set by this laboratory. ICH Q2 sets no number.',
      },
    });
  }, [precRows, repLimit, intLimit]);

  const spec = useMemo(() => {
    const p = parseNum(placebo);
    const a = parseNum(analyte);
    return p != null && a != null ? specificity(p, a) : null;
  }, [placebo, analyte]);

  const suit = useMemo(() => {
    const got = {
      ...(parseNum(tR) != null ? { retentionTime: parseNum(tR)! } : {}),
      ...(parseNum(w5) != null ? { widthAt5: parseNum(w5)! } : {}),
      ...(parseNum(f5) != null ? { frontAt5: parseNum(f5)! } : {}),
      ...(parseNum(wHalf) != null ? { widthAtHalf: parseNum(wHalf)! } : {}),
      ...(parseNum(nbR) != null ? { neighbourRetention: parseNum(nbR)! } : {}),
      ...(parseNum(nbW) != null ? { neighbourWidthAtHalf: parseNum(nbW)! } : {}),
      replicateAreas: parseNumbers(areas),
    };
    const s = suitability(got);
    return s.judged.length ? s : null;
  }, [tR, w5, f5, wHalf, nbR, nbW, areas]);

  const cal = useMemo(() => {
    const xs = parseNumbers(calConc);
    const ys = parseNumbers(calSig);
    return xs.length >= 3 && ys.length >= 3 ? calibration(xs, ys) : null;
  }, [calConc, calSig]);

  const loq = useMemo(() => {
    if (!cal) return null;
    const vals = parseNumbers(loqValues);
    const nominal = parseNum(loqNominal);
    return quantitationLimit(
      cal.loq,
      vals.length >= 2 && nominal != null && nominal > 0 ? { values: vals, nominal } : undefined,
    );
  }, [cal, loqValues, loqNominal]);

  const report = useMemo(
    () => validationReport([acc?.judged, prec?.judged, spec?.judged, suit?.judged, loq?.judged]),
    [acc, prec, spec, suit, loq],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText(report, 'Validation of the analytical procedure'));
      toast('The validation report is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };

  return (
    <div>
      <div className="card">
        <h2>🔬 Validating the analytical procedure</h2>
        <p className="muted">
          Before any result from your assay means anything, the assay itself has to be shown fit for what you are using
          it for. The arithmetic is small; what matters is what the numbers are allowed to claim.
        </p>
        <div className="rule-box">
          <p className="small">
            <strong>The limits below are yours, not ICH&apos;s.</strong> ICH Q2 names the characteristics that must be
            assessed — specificity and selectivity, accuracy, precision, the reportable range, detection and
            quantitation limits, linearity — and says the criteria should follow from the intended purpose of the
            procedure. It does <em>not</em> fix the numbers. &ldquo;RSD not more than 2 %&rdquo; and &ldquo;recovery 98
            to 102 %&rdquo; are conventions from laboratory practice and the pharmacopoeias. Writing &ldquo;ICH requires
            an RSD below 2 %&rdquo; in your thesis is wrong, and an examiner who knows the guideline will say so. Write
            that you set it, and why.
          </p>
        </div>
      </div>

      <div className="card">
        <h3>Accuracy — recovery from spiked samples</h3>
        <p className="small muted">
          Three levels across the range, three replicates at each, is the usual design. Enter how much you added and how
          much you found, in the same unit and the same order.
        </p>
        {levelRows.map((r) => (
          <div key={r.id}>
            <label className="field">
              <span className="lbl">Level name</span>
              <input
                type="text"
                value={r.label}
                onChange={(e) => setLevelRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))}
              />
            </label>
            <label className="field">
              <span className="lbl">Added at {r.label}</span>
              <input
                type="text"
                value={r.added}
                placeholder="8, 8, 8"
                onChange={(e) => setLevelRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, added: e.target.value } : x)))}
              />
            </label>
            <label className="field">
              <span className="lbl">Found at {r.label}</span>
              <input
                type="text"
                value={r.found}
                placeholder="7.98, 8.04, 7.95"
                onChange={(e) => setLevelRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, found: e.target.value } : x)))}
              />
            </label>
          </div>
        ))}
        <div className="row wrap gap">
          <Box label="Band, lower (%)" value={bandLow} onChange={setBandLow} />
          <Box label="Band, upper (%)" value={bandHigh} onChange={setBandHigh} />
        </div>
        {acc && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Level</th>
                    <th>n</th>
                    <th>Mean recovery</th>
                    <th>RSD</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {acc.levels.map((l) => (
                    <tr key={l.label}>
                      <td>{l.label}</td>
                      <td>{l.n}</td>
                      <td>{l.meanRecovery.toFixed(2)} %</td>
                      <td>{Number.isFinite(l.rsdRecovery) ? `${l.rsdRecovery.toFixed(2)} %` : '—'}</td>
                      <td className={l.outcome === 'fail' ? 'warn-text' : ''}>{mark(l.outcome)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small">
              Pooled: <strong>{acc.meanRecovery.toFixed(2)} %</strong> over {acc.n} determinations, 95 % confidence{' '}
              {acc.ciLow.toFixed(2)} to {acc.ciHigh.toFixed(2)} %.
            </p>
            {(acc.judged.notes ?? []).map((n) => (
              <p className="small muted" key={n}>
                {n}
              </p>
            ))}
          </>
        )}
      </div>

      <div className="card">
        <h3>Precision</h3>
        <p className="small muted">
          One group is repeatability — the method on one day, by one person. Add a second group for a different day,
          analyst or instrument, and the day-to-day component is separated out by analysis of variance, which is the
          honest way to report intermediate precision.
        </p>
        {precRows.map((r) => (
          <label className="field" key={r.id}>
            <span className="lbl">{r.label}</span>
            <input
              type="text"
              value={r.values}
              placeholder="100.2, 99.8, 100.1, 99.9, 100.0, 100.1"
              onChange={(e) => setPrecRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, values: e.target.value } : x)))}
            />
          </label>
        ))}
        <button
          type="button"
          onClick={() =>
            setPrecRows((rs) => [...rs, { id: Math.random().toString(36).slice(2), label: `Group ${rs.length + 1}`, values: '' }])
          }
        >
          + Another day, analyst or instrument
        </button>
        <div className="row wrap gap">
          <Box label="Repeatability RSD limit (%)" value={repLimit} onChange={setRepLimit} />
          <Box label="Intermediate RSD limit (%)" value={intLimit} onChange={setIntLimit} />
        </div>
        {prec && (
          <p className="small">
            Repeatability SD <strong>{prec.repeatabilitySd.toFixed(4)}</strong> (RSD {prec.repeatabilityRsd.toFixed(2)} %)
            {prec.intermediateSd != null ? (
              <>
                ; between-group SD <strong>{(prec.betweenSd ?? 0).toFixed(4)}</strong>; intermediate precision SD{' '}
                <strong>{prec.intermediateSd.toFixed(4)}</strong> (RSD {prec.intermediateRsd!.toFixed(2)} %)
              </>
            ) : null}
            .
          </p>
        )}
      </div>

      <div className="card">
        <h3>Specificity — the placebo</h3>
        <div className="row wrap gap">
          <Box label="Placebo response at the analyte's retention time" value={placebo} onChange={setPlacebo} placeholder="1200" />
          <Box label="Analyte response at the working concentration" value={analyte} onChange={setAnalyte} placeholder="250000" />
        </div>
        {spec && (
          <>
            <p className="small">
              The placebo gives <strong>{spec.interference.toFixed(3)} %</strong> of the analyte response.
            </p>
            {(spec.judged.notes ?? []).map((n) => (
              <p className="small muted" key={n}>
                {n}
              </p>
            ))}
          </>
        )}
      </div>

      <div className="card">
        <h3>System suitability</h3>
        <p className="small muted">
          Measure these off one standard chromatogram. Anything you leave empty is left out of the report rather than
          filled in with a default.
        </p>
        <div className="row wrap gap">
          <Box label="Retention time" value={tR} onChange={setTR} placeholder="6.2" />
          <Box label="Width at 5 % height" value={w5} onChange={setW5} placeholder="0.42" />
          <Box label="Front distance at 5 % height" value={f5} onChange={setF5} placeholder="0.20" />
          <Box label="Width at half height" value={wHalf} onChange={setWHalf} placeholder="0.18" />
          <Box label="Neighbouring peak: retention time" value={nbR} onChange={setNbR} placeholder="7.4" />
          <Box label="Neighbouring peak: width at half height" value={nbW} onChange={setNbW} placeholder="0.20" />
        </div>
        <label className="field">
          <span className="lbl">Areas of replicate injections of the standard</span>
          <input type="text" value={areas} placeholder="250100, 249800, 250300, 249950, 250050" onChange={(e) => setAreas(e.target.value)} />
        </label>
      </div>

      <div className="card">
        <h3>Quantitation limit, and whether it was confirmed</h3>
        <p className="small muted">
          Paste the calibration standards to get the estimate, then enter what samples made up at that level actually
          measured. The estimate alone is a prediction about a concentration that was never analysed.
        </p>
        <div className="row wrap gap">
          <Box label="Calibration concentrations" value={calConc} onChange={setCalConc} placeholder="2, 5, 10, 20, 40" />
          <Box label="Calibration signals" value={calSig} onChange={setCalSig} placeholder="…" />
        </div>
        {cal && (
          <p className="small">
            {cal.equation}. R² = {cal.r2.toFixed(5)}. Estimated detection limit {cal.lod.toFixed(4)}, quantitation limit{' '}
            <strong>{cal.loq.toFixed(4)}</strong> (3.3σ/S and 10σ/S, σ being the residual standard deviation of the
            line).
          </p>
        )}
        <div className="row wrap gap">
          <Box label="Determinations made at the quantitation limit" value={loqValues} onChange={setLoqValues} placeholder="0.41, 0.43, 0.42, 0.44, 0.40, 0.42" />
          <Box label="Nominal concentration of those samples" value={loqNominal} onChange={setLoqNominal} placeholder="0.42" />
        </div>
      </div>

      <div className="card">
        <h3>The report</h3>
        <p className={report.failed ? 'warn-text' : report.valid ? 'found-line' : 'small'}>{report.summary}</p>
        {report.rows.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Characteristic</th>
                  <th>Found</th>
                  <th>Criterion set</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td>{r.found}</td>
                    <td>{r.against}</td>
                    <td className={r.outcome === 'fail' ? 'warn-text' : ''}>{mark(r.outcome)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {report.caveats.map((c) => (
          <p className="small muted" key={c}>
            {c}
          </p>
        ))}
        {report.rows.length > 0 && (
          <button type="button" onClick={copy}>
            Copy the report for the methods chapter
          </button>
        )}
      </div>
    </div>
  );
}
