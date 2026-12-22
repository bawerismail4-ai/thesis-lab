import { useMemo, useState } from 'react';
import {
  anovaSize,
  detectableDifference,
  pairedSize,
  proportionSize,
  twoSampleSize,
  type SizeResult,
  type Tail,
} from '../calc/power';
import { parseNum } from '../ui/fields';
import { parseNumbers } from '../ui/numbers';
import { toast } from '../ui/store';
import { Icon } from '../ui/Icon';

type Design = 'two' | 'paired' | 'anova' | 'proportion';

function Field({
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

/**
 * How many, and what could this study have seen?
 *
 * The in vivo procedure in this app asks for "a justified number from a power
 * calculation" and an ethics committee asks for the same. This is that
 * calculation, worked from the noncentral t rather than the normal shortcut,
 * because the shortcut is optimistic exactly at the sample sizes a thesis
 * uses.
 */
export function PowerBench() {
  const [design, setDesign] = useState<Design>('two');
  const [difference, setDifference] = useState('');
  const [spread, setSpread] = useState('');
  const [means, setMeans] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [power, setPower] = useState('80');
  const [alpha, setAlpha] = useState('5');
  const [tail, setTail] = useState<Tail>('two');
  const [fixedN, setFixedN] = useState('');

  const want = (parseNum(power) ?? 80) / 100;
  const a = (parseNum(alpha) ?? 5) / 100;

  const result = useMemo<SizeResult | null>(() => {
    const d = parseNum(difference);
    const s = parseNum(spread);
    if (design === 'proportion') {
      const a1 = parseNum(p1);
      const a2 = parseNum(p2);
      return a1 != null && a2 != null ? proportionSize(a1 / 100, a2 / 100, { power: want, alpha: a, tail }) : null;
    }
    if (design === 'anova') {
      const ms = parseNumbers(means);
      return ms.length >= 2 && s != null ? anovaSize(ms, s, { power: want, alpha: a }) : null;
    }
    if (d == null || s == null) return null;
    return design === 'paired'
      ? pairedSize({ difference: d, sd: s, power: want, alpha: a, tail })
      : twoSampleSize({ difference: d, sd: s, power: want, alpha: a, tail });
  }, [design, difference, spread, means, p1, p2, want, a, tail]);

  const detectable = useMemo(() => {
    const n = parseNum(fixedN);
    const s = parseNum(spread);
    if (n == null || s == null || design === 'proportion' || design === 'anova') return null;
    return detectableDifference(n, s, { power: want, alpha: a, tail, paired: design === 'paired' });
  }, [fixedN, spread, design, want, a, tail]);

  const copy = async () => {
    const lines: string[] = [];
    if (result) {
      lines.push('Sample size', '', result.line, '');
      for (const n of result.notes) lines.push(`Note: ${n}`);
    }
    if (detectable) {
      lines.push('', 'What this study can see', '', detectable.line);
    }
    if (!lines.length) return;
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast('The sample-size paragraph is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };

  return (
    <>
      <div className="card">
        <h2><Icon glyph={"\u1f9ee"} label="How many do I need?" /> How many do I need?</h2>
        <p className="muted">
          A study too small to see the difference it was built to find wastes the animals, the materials and the months.
          This works out the number before you start — and, just as usefully, what a number already fixed for you could
          actually detect.
        </p>
        <div className="row tabs" style={{ flexWrap: 'wrap' }}>
          <button className={design === 'two' ? 'primary' : ''} onClick={() => setDesign('two')}>
            Two separate groups
          </button>
          <button className={design === 'paired' ? 'primary' : ''} onClick={() => setDesign('paired')}>
            Paired (before and after)
          </button>
          <button className={design === 'anova' ? 'primary' : ''} onClick={() => setDesign('anova')}>
            Three or more groups
          </button>
          <button className={design === 'proportion' ? 'primary' : ''} onClick={() => setDesign('proportion')}>
            A percentage or a rate
          </button>
        </div>

        {design === 'proportion' ? (
          <div className="row wrap gap">
            <Field label="Rate now (%)" value={p1} onChange={setP1} placeholder="50" />
            <Field label="Rate you want to detect (%)" value={p2} onChange={setP2} placeholder="80" />
          </div>
        ) : design === 'anova' ? (
          <>
            <label className="field">
              <span className="lbl">The means you expect, one per group</span>
              <span className="small muted">
                The answer depends on the whole pattern, not just the biggest gap — so write all of them.
              </span>
              <input type="text" value={means} placeholder="100, 108, 115" onChange={(e) => setMeans(e.target.value)} />
            </label>
            <Field label="Standard deviation within a group" value={spread} onChange={setSpread} placeholder="8" />
          </>
        ) : (
          <div className="row wrap gap">
            <Field
              label="Difference worth detecting"
              hint="In the units you measure — not a standardised effect size."
              value={difference}
              onChange={setDifference}
              placeholder="e.g. 15 (seconds, %, mPa·s)"
            />
            <Field
              label={design === 'paired' ? 'Standard deviation OF THE DIFFERENCES' : 'Standard deviation of one measurement'}
              hint={
                design === 'paired'
                  ? 'Not the scatter of the measurements — the scatter of each subject’s before-minus-after. Using the wrong one here badly understates the number you need.'
                  : 'From a pilot run, or from a paper using the same method.'
              }
              value={spread}
              onChange={setSpread}
              placeholder="e.g. 8"
            />
          </div>
        )}

        <div className="row wrap gap">
          <Field label="Power wanted (%)" value={power} onChange={setPower} placeholder="80" />
          <Field label="Significance level (%)" value={alpha} onChange={setAlpha} placeholder="5" />
          {design !== 'anova' && (
            <label className="field">
              <span className="lbl">Test</span>
              <select value={tail} onChange={(e) => setTail(e.target.value as Tail)}>
                <option value="two">Two-sided (the usual choice)</option>
                <option value="one">One-sided</option>
              </select>
            </label>
          )}
        </div>
        {tail === 'one' && design !== 'anova' && (
          <p className="small muted">
            A one-sided test needs fewer subjects because it refuses in advance to report a difference in the other
            direction. Choose it only if a difference the other way would genuinely be of no interest, and say in the
            protocol that you chose it before seeing the data.
          </p>
        )}

        {result ? (
          <>
            <p className="calc-answer">
              <strong>{result.n}</strong> {design === 'paired' ? 'pairs' : 'per group'}
            </p>
            <p className="small">{result.line}</p>
            {result.notes.map((n) => (
              <p className="small muted" key={n}>
                {n}
              </p>
            ))}
          </>
        ) : (
          <p className="small muted">Fill in the boxes above and the number appears here.</p>
        )}
      </div>

      {design !== 'proportion' && design !== 'anova' && (
        <div className="card">
          <h3>And the other way round: what could this study see?</h3>
          <p className="small muted">
            If the number is already fixed — by the ethics committee, by how much drug you have, by how many weeks are
            left — then the question is no longer how many, but what size of difference this study is capable of
            finding. This is also the number to put beside a result of &ldquo;no significant difference&rdquo;, which on
            its own tells a reader almost nothing.
          </p>
          <Field
            label={design === 'paired' ? 'Pairs you will have' : 'Subjects per group you will have'}
            value={fixedN}
            onChange={setFixedN}
            placeholder="12"
          />
          {detectable ? (
            <>
              <p className="calc-answer">
                Smallest detectable difference: <strong>{Number(detectable.difference.toFixed(4))}</strong>
              </p>
              <p className="small">{detectable.line}</p>
            </>
          ) : (
            <p className="small muted">Enter the number you will have, and the standard deviation above.</p>
          )}
        </div>
      )}

      {(result || detectable) && (
        <div className="card">
          <button type="button" onClick={copy}>
            Copy this for the protocol or the ethics application
          </button>
          <p className="small muted">
            Worked from the noncentral <em>t</em> distribution, not from the normal approximation. The approximation is
            optimistic by a subject or two at the sizes a thesis actually uses, which is where being wrong costs the
            most.
          </p>
        </div>
      )}
    </>
  );
}
