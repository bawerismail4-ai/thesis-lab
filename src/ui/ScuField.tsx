// Spray content uniformity on screen.
//
// The same two rules as the decision gate:
//
//  - The verdict is NEVER an input. Nothing here lets anyone type "pass".
//    The banner is computed from the determinations and changes the instant
//    one of them changes.
//
//  - A condition that cannot be judged yet says so, and says it differently
//    from a condition that was missed. "Not measured yet" and "failed" send
//    you to different places.
//
// The grid is one row per container with a beginning and an end column,
// because that is how the sampling is actually done and how a mistake shows
// itself: a container whose two numbers differ wildly is a different problem
// from a batch whose numbers all sit low.

import { useMemo } from 'react';
import {
  DECISION_LABEL,
  INNER,
  MEAN_BAND,
  OUTER,
  TIER1_N,
  containerCount,
  emptyScu,
  judgeScu,
  layOutTier,
  readings,
  type Determination,
  type Position,
  type Reading,
  type ScuValue,
} from '../calc/scu';
import { parseNum } from './fields';

const POSITIONS: Position[] = ['beginning', 'end'];
const POSITION_LABEL: Record<Position, string> = {
  beginning: 'Beginning of container',
  end: 'End of container',
};

/** Rows of the grid: one container, its determinations by position. */
function rowsOf(v: ScuValue | undefined, tier: 1 | 2) {
  const map = new Map<string, Partial<Record<Position, Reading>>>();
  for (const r of readings(v)) {
    if (r.tier !== tier) continue;
    const key = r.container ?? '';
    if (!map.has(key)) map.set(key, {});
    map.get(key)![r.position] = r;
  }
  return [...map.entries()].map(([container, cells]) => ({ container, cells }));
}

function Cell({ r, unit, onChange }: {
  r?: Reading;
  unit?: string;
  onChange: (amount: number | null) => void;
}) {
  if (!r) return <td className="muted small">&mdash;</td>;
  const cls = r.outsideOuter ? 'scu-outer' : r.outsideInner ? 'scu-inner' : r.percent !== undefined ? 'scu-ok' : '';
  return (
    <td className={cls}>
      <input
        type="number"
        inputMode="decimal"
        aria-label={`${POSITION_LABEL[r.position]}, ${r.container ?? 'container'}${unit ? ` (${unit})` : ''}`}
        value={r.amount ?? ''}
        onChange={(e) => onChange(parseNum(e.target.value))}
      />
      <span className="small scu-pct">
        {r.percent === undefined ? '' : `${r.percent.toFixed(1)} %`}
      </span>
    </td>
  );
}

function Grid({ v, tier, onChange }: {
  v: ScuValue;
  tier: 1 | 2;
  onChange: (next: ScuValue) => void;
}) {
  const rows = rowsOf(v, tier);
  if (!rows.length) return null;
  const setAmount = (id: string, amount: number | null) =>
    onChange({
      ...v,
      determinations: v.determinations.map((d) => (d.id === id ? { ...d, amount } : d)),
    });
  return (
    <table className="data scu-table">
      <thead>
        <tr>
          <th>Container</th>
          {POSITIONS.map((p) => (
            <th key={p}>{POSITION_LABEL[p]}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ container, cells }) => (
          <tr key={container}>
            <th scope="row">{container}</th>
            {POSITIONS.map((p) => (
              <Cell
                key={p}
                r={cells[p]}
                unit={v.unit}
                onChange={(amount) => cells[p] && setAmount(cells[p]!.id, amount)}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Verdict({ v }: { v: ScuValue | undefined }) {
  const out = useMemo(() => judgeScu(v), [v]);
  return (
    <div className={`card scu-verdict scu-${out.decision.replace(/ /g, '-')}`}>
      <strong>{DECISION_LABEL[out.decision]}</strong>
      <p className="small">
        {out.counted} of {out.expected} measured &middot; {out.outsideInner} outside {INNER.low}&ndash;
        {INNER.high} % (at most {out.allowedOutside} allowed) &middot; {out.outsideOuter} outside{' '}
        {OUTER.low}&ndash;{OUTER.high} %
      </p>
      <p>{out.why}</p>
      <p className="small muted">{out.next}</p>
      <table className="data scu-checks">
        <tbody>
          {out.checks.map((c) => (
            <tr key={c.label} className={`scu-check-${c.met === null ? 'unknown' : c.met ? 'met' : 'missed'}`}>
              <td>{c.met === null ? 'not yet' : c.met ? 'met' : 'MISSED'}</td>
              <td>{c.label}</td>
              <td className="small muted">{c.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ScuInput({ value, onChange }: {
  value: ScuValue | undefined;
  onChange: (v: ScuValue) => void;
}) {
  const v = value ?? emptyScu();
  const t1 = containerCount(v, 1);
  const t2 = containerCount(v, 2);
  const out = judgeScu(v);
  const set = (patch: Partial<ScuValue>) => onChange({ ...v, ...patch });
  const addTier = (tier: 1 | 2, containers: number) => {
    const startAt = tier === 1 ? 1 + t1 : 1 + t1 + t2;
    const made: Determination[] = layOutTier(containers, tier, startAt);
    onChange({ ...v, determinations: [...v.determinations, ...made] });
  };

  return (
    <div className="scu">
      <Verdict v={v} />

      <div className="grid two">
        <label className="field">
          <span className="lbl">What one determination should contain</span>
          <input
            type="number"
            inputMode="decimal"
            aria-label="Label claim per determination"
            value={v.labelClaim ?? ''}
            onChange={(e) => set({ labelClaim: parseNum(e.target.value) })}
          />
          <span className="help">
            The label claim. Everything below is a percentage of this, so without it nothing can be
            judged &mdash; and a percentage of an unknown target is not a small error, it is a
            meaningless number.
          </span>
        </label>
        <label className="field">
          <span className="lbl">Unit</span>
          <input
            aria-label="Unit for the amount found"
            value={v.unit ?? ''}
            placeholder="e.g. mg"
            onChange={(e) => set({ unit: e.target.value || undefined })}
          />
        </label>
      </div>

      <label className="field">
        <span className="lbl">Sprays per determination</span>
        <input
          type="number"
          inputMode="numeric"
          aria-label="Sprays per determination"
          value={v.spraysPerDetermination ?? ''}
          onChange={(e) => set({ spraysPerDetermination: parseNum(e.target.value) })}
        />
        <span className="help">
          At most two, and one if the label says the minimum dose is a single spray. Worth writing
          down because it changes what a determination means, and a reader cannot tell from the
          numbers alone.
        </span>
      </label>

      {t1 === 0 ? (
        <div className="row">
          <button className="primary" onClick={() => addTier(1, 10)}>
            Lay out the first tier: 10 containers
          </button>
        </div>
      ) : (
        <>
          <h4>First tier &mdash; {t1} container{t1 === 1 ? '' : 's'}</h4>
          <Grid v={v} tier={1} onChange={onChange} />
          {t1 < 10 && (
            <div className="row">
              <button className="ghost" onClick={() => addTier(1, 10 - t1)}>
                Add the remaining {10 - t1} container{10 - t1 === 1 ? '' : 's'}
              </button>
            </div>
          )}
        </>
      )}

      {out.decision === 'second tier' && t2 === 0 && (
        <div className="banner warn">
          <strong>A second tier is allowed here</strong>
          <p className="small">
            {out.outsideInner} of {TIER1_N} fell outside {INNER.low}&ndash;{INNER.high} %, which is
            past the allowance but inside the range that permits retesting. Nothing left{' '}
            {OUTER.low}&ndash;{OUTER.high} % and both means held, so the batch is not failed.
          </p>
          <button className="primary" onClick={() => addTier(2, 20)}>
            Lay out a second tier: 20 more containers
          </button>
        </div>
      )}

      {t2 > 0 && (
        <>
          <h4>Second tier &mdash; {t2} container{t2 === 1 ? '' : 's'}</h4>
          <p className="small muted">
            Judged over all {out.expected} determinations together, the first twenty included &mdash;
            not over these on their own.
          </p>
          <Grid v={v} tier={2} onChange={onChange} />
        </>
      )}

      <p className="small muted">
        There is nowhere here to type a verdict, and none is stored. The decision above is worked
        out again from these numbers every time it is shown, on screen and in a report, so
        correcting one of them re-decides the batch rather than leaving a stale conclusion behind.
        The rule is the tiered one in the FDA nasal spray guidance, section III.F.1(g); the means
        band is {MEAN_BAND.low}&ndash;{MEAN_BAND.high} %.
      </p>
    </div>
  );
}

export function ScuDisplay({ value }: { value: ScuValue | undefined }) {
  const out = useMemo(() => judgeScu(value), [value]);
  if (!value?.determinations.length) {
    void out;
    return <span className="muted">Nothing measured yet</span>;
  }
  return (
    <div className="scu">
      <Verdict v={value} />
      <table className="data scu-table">
        <thead>
          <tr>
            <th>Container</th>
            <th>Tier</th>
            {POSITIONS.map((p) => (
              <th key={p}>{POSITION_LABEL[p]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {([1, 2] as const).flatMap((tier) =>
            rowsOf(value, tier).map(({ container, cells }) => (
              <tr key={`${tier}-${container}`}>
                <th scope="row">{container}</th>
                <td className="small muted">{tier}</td>
                {POSITIONS.map((p) => {
                  const r = cells[p];
                  const cls = r?.outsideOuter ? 'scu-outer' : r?.outsideInner ? 'scu-inner' : '';
                  return (
                    <td key={p} className={cls}>
                      {r?.percent === undefined ? '\u2013' : `${r.percent.toFixed(1)} %`}
                    </td>
                  );
                })}
              </tr>
            )),
          )}
        </tbody>
      </table>
      <p className="small muted">
        Percentages of a label claim of {value.labelClaim ?? '\u2013'}
        {value.unit ? ` ${value.unit}` : ''}
        {value.spraysPerDetermination ? `, ${value.spraysPerDetermination} spray(s) per determination` : ''}.
      </p>
    </div>
  );
}
