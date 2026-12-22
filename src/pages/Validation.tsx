import { useMemo, useState } from 'react';
import {
  emptyValidation,
  reportFor,
  reportText,
  type Judged,
  type ValidationReport,
  type ValidationValue,
} from '../calc/validation';
import { accuracy, precision, specificity } from '../calc/validation';
import { calibration } from '../calc/tests';
import { parseNumbers } from '../ui/numbers';
import { parseNum } from '../ui/fields';
import { toast } from '../ui/store';
import { Icon } from '../ui/Icon';

const nums = (xs: number[]) => (xs.length ? xs.join(', ') : '');
const mark = (o: Judged['outcome']) =>
  o === 'pass' ? '✓ pass' : o === 'fail' ? '✗ fail' : o === 'unjudged' ? '— not judged' : '— no data';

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
      <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/**
 * The whole validation, as a form over a stored value.
 *
 * Everything typed goes straight into the value, and nothing computed is kept:
 * the report is worked out again from the measurements every time it is shown,
 * so a saved report can never drift away from the data behind it.
 */
export function ValidationForm({
  value,
  onChange,
}: {
  value: ValidationValue;
  onChange: (v: ValidationValue) => void;
}) {
  const v = value;
  const set = (patch: Partial<ValidationValue>) => onChange({ ...v, ...patch });
  const report = useMemo(() => reportFor(v, calibration), [v]);

  const acc = useMemo(
    () => accuracy(v.levels.filter((l) => l.added.length && l.found.length), {
      low: { value: v.band.low, source: '' },
      high: { value: v.band.high, source: '' },
    }),
    [v.levels, v.band],
  );
  const prec = useMemo(() => precision(v.precision.filter((p) => p.values.length >= 2)), [v.precision]);
  const spec = useMemo(
    () => (v.placebo != null && v.analyte != null ? specificity(v.placebo, v.analyte) : null),
    [v.placebo, v.analyte],
  );
  const cal = useMemo(
    () =>
      v.calibration.concentrations.length >= 3 && v.calibration.signals.length >= 3
        ? calibration(v.calibration.concentrations, v.calibration.signals)
        : null,
    [v.calibration],
  );

  return (
    <div>
      <div className="card">
        <h2><Icon glyph={"\u1f52c"} label="Validating the analytical procedure" /> Validating the analytical procedure</h2>
        <p className="muted">
          Before any result from your assay means anything, the assay itself has to be shown fit for what you are using
          it for. The arithmetic is small; what matters is what the numbers are allowed to claim.
        </p>
        <Box
          label="What is being validated"
          value={v.procedure ?? ''}
          placeholder="HPLC assay for sumatriptan in the gel"
          onChange={(s) => set({ procedure: s })}
        />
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
        {v.levels.map((l, i) => (
          <div key={i}>
            <Box
              label={`Level ${i + 1} name`}
              value={l.label}
              onChange={(s) => set({ levels: v.levels.map((x, j) => (i === j ? { ...x, label: s } : x)) })}
            />
            <Box
              label={`Added at ${l.label}`}
              value={nums(l.added)}
              placeholder="8, 8, 8"
              onChange={(s) => set({ levels: v.levels.map((x, j) => (i === j ? { ...x, added: parseNumbers(s) } : x)) })}
            />
            <Box
              label={`Found at ${l.label}`}
              value={nums(l.found)}
              placeholder="7.98, 8.04, 7.95"
              onChange={(s) => set({ levels: v.levels.map((x, j) => (i === j ? { ...x, found: parseNumbers(s) } : x)) })}
            />
          </div>
        ))}
        <div className="row wrap gap">
          <Box
            label="Band, lower (%)"
            value={String(v.band.low)}
            onChange={(s) => set({ band: { ...v.band, low: parseNum(s) ?? 98 } })}
          />
          <Box
            label="Band, upper (%)"
            value={String(v.band.high)}
            onChange={(s) => set({ band: { ...v.band, high: parseNum(s) ?? 102 } })}
          />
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
        {v.precision.map((g, i) => (
          <Box
            key={i}
            label={g.label}
            value={nums(g.values)}
            placeholder="100.2, 99.8, 100.1, 99.9, 100.0, 100.1"
            onChange={(s) => set({ precision: v.precision.map((x, j) => (i === j ? { ...x, values: parseNumbers(s) } : x)) })}
          />
        ))}
        <button
          type="button"
          onClick={() => set({ precision: [...v.precision, { label: `Group ${v.precision.length + 1}`, values: [] }] })}
        >
          + Another day, analyst or instrument
        </button>
        <div className="row wrap gap">
          <Box
            label="Repeatability RSD limit (%)"
            value={String(v.limits.repeatability)}
            onChange={(s) => set({ limits: { ...v.limits, repeatability: parseNum(s) ?? 2 } })}
          />
          <Box
            label="Intermediate RSD limit (%)"
            value={String(v.limits.intermediate)}
            onChange={(s) => set({ limits: { ...v.limits, intermediate: parseNum(s) ?? 3 } })}
          />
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
          <Box
            label="Placebo response at the analyte's retention time"
            value={v.placebo == null ? '' : String(v.placebo)}
            placeholder="1200"
            onChange={(s) => set({ placebo: parseNum(s) })}
          />
          <Box
            label="Analyte response at the working concentration"
            value={v.analyte == null ? '' : String(v.analyte)}
            placeholder="250000"
            onChange={(s) => set({ analyte: parseNum(s) })}
          />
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
          {(
            [
              ['Retention time', 'retentionTime', '6.2'],
              ['Width at 5 % height', 'widthAt5', '0.42'],
              ['Front distance at 5 % height', 'frontAt5', '0.20'],
              ['Width at half height', 'widthAtHalf', '0.18'],
              ['Neighbouring peak: retention time', 'neighbourRetention', '7.4'],
              ['Neighbouring peak: width at half height', 'neighbourWidthAtHalf', '0.20'],
            ] as [string, keyof ValidationValue['suitability'], string][]
          ).map(([label, key, ph]) => (
            <Box
              key={key as string}
              label={label}
              value={v.suitability[key] == null ? '' : String(v.suitability[key])}
              placeholder={ph}
              onChange={(s) => set({ suitability: { ...v.suitability, [key]: parseNum(s) } })}
            />
          ))}
        </div>
        <Box
          label="Areas of replicate injections of the standard"
          value={nums(v.suitability.replicateAreas)}
          placeholder="250100, 249800, 250300, 249950, 250050"
          onChange={(s) => set({ suitability: { ...v.suitability, replicateAreas: parseNumbers(s) } })}
        />
      </div>

      <div className="card">
        <h3>Quantitation limit, and whether it was confirmed</h3>
        <p className="small muted">
          Paste the calibration standards to get the estimate, then enter what samples made up at that level actually
          measured. The estimate alone is a prediction about a concentration that was never analysed.
        </p>
        <div className="row wrap gap">
          <Box
            label="Calibration concentrations"
            value={nums(v.calibration.concentrations)}
            placeholder="2, 5, 10, 20, 40"
            onChange={(s) => set({ calibration: { ...v.calibration, concentrations: parseNumbers(s) } })}
          />
          <Box
            label="Calibration signals"
            value={nums(v.calibration.signals)}
            placeholder="5100, 12600, 25200, 50100, 100200"
            onChange={(s) => set({ calibration: { ...v.calibration, signals: parseNumbers(s) } })}
          />
        </div>
        {cal && (
          <p className="small">
            {cal.equation}. R² = {cal.r2.toFixed(5)}. Estimated detection limit {cal.lod.toFixed(4)}, quantitation limit{' '}
            <strong>{cal.loq.toFixed(4)}</strong> (3.3σ/S and 10σ/S, σ being the residual standard deviation of the
            line).
          </p>
        )}
        <div className="row wrap gap">
          <Box
            label="Determinations made at the quantitation limit"
            value={nums(v.loq.values)}
            placeholder="0.41, 0.43, 0.42, 0.44, 0.40, 0.42"
            onChange={(s) => set({ loq: { ...v.loq, values: parseNumbers(s) } })}
          />
          <Box
            label="Nominal concentration of those samples"
            value={v.loq.nominal == null ? '' : String(v.loq.nominal)}
            placeholder="0.42"
            onChange={(s) => set({ loq: { ...v.loq, nominal: parseNum(s) } })}
          />
        </div>
      </div>

      <ValidationSummary value={v} report={report} />
    </div>
  );
}

/** The verdict table and the standing caveats. Shown when reading, too. */
export function ValidationSummary({ value, report }: { value: ValidationValue; report: ValidationReport }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        reportText(report, value.procedure || 'Validation of the analytical procedure'),
      );
      toast('The validation report is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };
  return (
    <div className="card">
      <h3>The report</h3>
      {value.procedure?.trim() ? (
        <p className="small">
          <strong>{value.procedure.trim()}</strong>
        </p>
      ) : null}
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
  );
}

/**
 * The loose calculator on the Analysis screen. Nothing here is saved, and the
 * screen says so and points at the field that is: a validation is a chapter of
 * the thesis, and a chapter that lives in a text box is one power cut from
 * being gone.
 */
export function ValidationBench() {
  const [value, setValue] = useState<ValidationValue>(() => emptyValidation());
  return (
    <>
      <div className="banner info">
        <div>
          <strong>Nothing on this screen is saved.</strong> It is a calculator. To keep a validation — in your backup,
          in the change log and in the PDF — add a <em>Method validation</em> field to a section and fill it in on an
          entry instead. Sections → the section you want → + Field → Method validation.
        </div>
      </div>
      <ValidationForm value={value} onChange={setValue} />
    </>
  );
}
