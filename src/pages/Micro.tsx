import { useMemo, useState } from 'react';
import {
  countPerMl,
  emptyMicro,
  microReport,
  microValueText,
  type Challenge,
  type MicroCriterion,
  type MicroValue,
} from '../calc/micro';
import { parseNum } from '../ui/fields';
import { parseNumbers } from '../ui/numbers';
import { toast } from '../ui/store';
import { Icon } from '../ui/Icon';

function Line({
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

/** Work out CFU/mL from a plate, without the two mistakes. */
function PlateHelper() {
  const [colonies, setColonies] = useState('');
  const [dilution, setDilution] = useState('1000');
  const [volume, setVolume] = useState('1');
  const [low, setLow] = useState('25');
  const [high, setHigh] = useState('250');
  const r = useMemo(() => {
    const c = parseNum(colonies);
    const d = parseNum(dilution);
    const v = parseNum(volume);
    if (c == null || d == null || v == null) return null;
    return countPerMl(
      { colonies: c, dilution: d, volumePlated: v },
      { low: parseNum(low) ?? 25, high: parseNum(high) ?? 250 },
    );
  }, [colonies, dilution, volume, low, high]);
  return (
    <details>
      <summary>Work out CFU per millilitre from a plate</summary>
      <div className="row wrap gap">
        <Line label="Colonies counted" value={colonies} placeholder="120" onChange={setColonies} />
        <Line
          label="Dilution"
          hint="As the denominator: 1000 for a 1:1000 dilution"
          value={dilution}
          onChange={setDilution}
        />
        <Line label="Millilitres plated" value={volume} onChange={setVolume} />
      </div>
      <div className="row wrap gap">
        <Line label="Countable range, lowest" hint="From your method" value={low} onChange={setLow} />
        <Line label="Countable range, highest" value={high} onChange={setHigh} />
      </div>
      {r && Number.isFinite(r.perMl) && (
        <>
          <p className="calc-answer">
            {r.perMl.toExponential(3)} CFU/mL{Number.isFinite(r.log10) ? ` — log ${r.log10.toFixed(2)}` : ''}
          </p>
          {r.note ? <p className={r.unreliable ? 'warn-text' : 'small muted'}>{r.note}</p> : null}
        </>
      )}
    </details>
  );
}

function CriteriaTable({
  title,
  rows,
  onChange,
}: {
  title: string;
  rows: MicroCriterion[];
  onChange: (rows: MicroCriterion[]) => void;
}) {
  return (
    <div>
      <h4>{title}</h4>
      {rows.map((r, i) => (
        <div className="row wrap gap" key={i}>
          <Line
            label="Day"
            value={String(r.day)}
            onChange={(s) => onChange(rows.map((x, j) => (i === j ? { ...x, day: parseNum(s) ?? 0 } : x)))}
          />
          <label className="field">
            <span className="lbl">Requirement</span>
            <select
              value={r.kind}
              onChange={(e) =>
                onChange(rows.map((x, j) => (i === j ? { ...x, kind: e.target.value as MicroCriterion['kind'] } : x)))
              }
            >
              <option value="reduction">A log reduction from the inoculum</option>
              <option value="noIncrease">No increase</option>
            </select>
          </label>
          {r.kind === 'reduction' && (
            <Line
              label="How many logs"
              value={r.logs == null ? '' : String(r.logs)}
              onChange={(s) => onChange(rows.map((x, j) => (i === j ? { ...x, logs: parseNum(s) ?? 0 } : x)))}
            />
          )}
          <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { day: 14, kind: 'reduction', logs: 2 }])}>
        + Criterion
      </button>
    </div>
  );
}

export function MicroForm({ value, onChange }: { value: MicroValue; onChange: (v: MicroValue) => void }) {
  const v = value;
  const set = (patch: Partial<MicroValue>) => onChange({ ...v, ...patch });
  const setChallenge = (i: number, patch: Partial<Challenge>) =>
    set({ challenges: v.challenges.map((c, j) => (i === j ? { ...c, ...patch } : c)) });

  return (
    <div>
      <div className="card">
        <h2><Icon glyph={"\u1f9a0"} label="Preservative efficacy and microbial limits" /> Preservative efficacy and microbial limits</h2>
        <p className="muted">
          A multi-dose aqueous nasal gel is warm sugar water with a polymer in it. It will grow things. If your product
          is multi-dose it needs a preservative, and the preservative needs this test: a month of plate counts, and then
          arithmetic in logarithms that goes wrong in three predictable ways.
        </p>
        <Line
          label="What is being tested"
          value={v.title ?? ''}
          placeholder="Preservative efficacy of the optimised gel, batch F7"
          onChange={(s) => set({ title: s })}
        />
        <div className="rule-box">
          <p className="small">
            <strong>This app does not supply the acceptance criteria.</strong> The required log reductions differ
            between pharmacopoeias, between product categories and between revisions of the same chapter, and I could
            not reach an authoritative current copy from this device. A compendial number with nothing behind it is
            worse than no number at all. So copy the criteria for your product category out of your own current copy of
            the chapter your laboratory follows, enter them below, and record here which one it was. The app then does
            the judging, which is the part that actually goes wrong.
          </p>
        </div>
        <Line
          label="Which chapter and category these criteria came from"
          hint="Write it down now; you will need it for the methods chapter, and a criterion with no source is not defensible"
          value={v.source ?? ''}
          placeholder="Ph. Eur. 5.1.3, category 2 (topical / nasal), criteria A — 11th edition"
          onChange={(s) => set({ source: s })}
        />
        <PlateHelper />
      </div>

      <div className="card">
        <h3>The criteria you are judging against</h3>
        <CriteriaTable
          title="Bacteria"
          rows={v.criteria.bacterium}
          onChange={(rows) => set({ criteria: { ...v.criteria, bacterium: rows } })}
        />
        <CriteriaTable
          title="Yeasts and moulds"
          rows={v.criteria.fungus}
          onChange={(rows) => set({ criteria: { ...v.criteria, fungus: rows } })}
        />
        <Line
          label={'The allowance in "no increase" (log)'}
          hint="Chapters usually allow the count to drift up by this much before calling it an increase, because plate counts scatter"
          value={String(v.allowance)}
          onChange={(s) => set({ allowance: parseNum(s) ?? 0.5 })}
        />
      </div>

      <div className="card">
        <h3>The organisms challenged</h3>
        {v.challenges.map((c, i) => (
          <div className="rule-box" key={i}>
            <div className="row wrap gap">
              <Line label="Organism" value={c.organism} onChange={(s) => setChallenge(i, { organism: s })} />
              <label className="field">
                <span className="lbl">Kind</span>
                <select
                  value={c.kind}
                  onChange={(e) => setChallenge(i, { kind: e.target.value as Challenge['kind'] })}
                >
                  <option value="bacterium">Bacterium</option>
                  <option value="fungus">Yeast or mould</option>
                </select>
              </label>
              <Line
                label="Inoculum recovered (CFU/mL)"
                hint="What was actually counted in the inoculated product, not what you aimed for"
                value={c.inoculum ? String(c.inoculum) : ''}
                placeholder="5e5"
                onChange={(s) => setChallenge(i, { inoculum: parseNum(s) ?? 0 })}
              />
            </div>
            <Line
              label="Days sampled"
              value={c.counts.map((x) => x.day).join(', ')}
              placeholder="2, 7, 14, 28"
              onChange={(s) =>
                setChallenge(i, {
                  counts: parseNumbers(s).map((day) => {
                    const was = c.counts.find((x) => x.day === day);
                    return was ?? { day, perMl: null };
                  }),
                })
              }
            />
            <Line
              label="Counts at those days (CFU/mL)"
              hint='Write "none" or "0" where nothing grew — the app will treat it as below detection, not as a count of zero'
              value={c.counts.map((x) => (x.perMl == null ? 'none' : String(x.perMl))).join(', ')}
              placeholder="1e4, 1e3, none, none"
              onChange={(s) => {
                const parts = s.split(',').map((x) => x.trim());
                setChallenge(i, {
                  counts: c.counts.map((x, k) => {
                    const raw = parts[k];
                    const n = raw == null || raw === '' ? null : parseNum(raw);
                    return { ...x, perMl: n == null || n <= 0 ? null : n };
                  }),
                });
              }}
            />
            <Line
              label="Limit of detection (CFU/mL)"
              hint="Used to express a reduction as &ldquo;at least&rdquo; where nothing grew"
              value={String(c.counts[0]?.limitOfDetection ?? 10)}
              onChange={(s) =>
                setChallenge(i, {
                  counts: c.counts.map((x) => ({ ...x, limitOfDetection: parseNum(s) ?? 10 })),
                })
              }
            />
            <button type="button" onClick={() => set({ challenges: v.challenges.filter((_, j) => j !== i) })}>
              Remove {c.organism || 'this organism'}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            set({
              challenges: [
                ...v.challenges,
                { organism: '', kind: 'bacterium', inoculum: 0, counts: [] },
              ],
            })
          }
        >
          + Organism
        </button>
      </div>

      <div className="card">
        <h3>Microbial limits</h3>
        <p className="small muted">
          Separate from the preservative test: this is what grew in the product as made, with nothing added to it.
        </p>
        <div className="row wrap gap">
          <Line
            label="Total aerobic microbial count"
            value={v.limits.tamc == null ? '' : String(v.limits.tamc)}
            placeholder="30"
            onChange={(s) => set({ limits: { ...v.limits, tamc: parseNum(s) } })}
          />
          <Line
            label="Limit for it"
            value={v.limits.tamcLimit == null ? '' : String(v.limits.tamcLimit)}
            placeholder="100"
            onChange={(s) => set({ limits: { ...v.limits, tamcLimit: parseNum(s) } })}
          />
        </div>
        <div className="row wrap gap">
          <Line
            label="Total yeasts and moulds"
            value={v.limits.tymc == null ? '' : String(v.limits.tymc)}
            placeholder="5"
            onChange={(s) => set({ limits: { ...v.limits, tymc: parseNum(s) } })}
          />
          <Line
            label="Limit for it"
            value={v.limits.tymcLimit == null ? '' : String(v.limits.tymcLimit)}
            placeholder="10"
            onChange={(s) => set({ limits: { ...v.limits, tymcLimit: parseNum(s) } })}
          />
        </div>
        <h4>Organisms that must be absent</h4>
        {v.limits.specified.map((s, i) => (
          <div className="row wrap gap" key={i}>
            <Line
              label="Organism"
              value={s.organism}
              placeholder="Pseudomonas aeruginosa"
              onChange={(t) =>
                set({
                  limits: {
                    ...v.limits,
                    specified: v.limits.specified.map((x, j) => (i === j ? { ...x, organism: t } : x)),
                  },
                })
              }
            />
            <label className="field">
              <span className="lbl">Result</span>
              <select
                value={s.found ? 'found' : 'absent'}
                onChange={(e) =>
                  set({
                    limits: {
                      ...v.limits,
                      specified: v.limits.specified.map((x, j) =>
                        i === j ? { ...x, found: e.target.value === 'found' } : x,
                      ),
                    },
                  })
                }
              >
                <option value="absent">Not detected</option>
                <option value="found">Detected</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => set({ limits: { ...v.limits, specified: v.limits.specified.filter((_, j) => j !== i) } })}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => set({ limits: { ...v.limits, specified: [...v.limits.specified, { organism: '', found: false }] } })}
        >
          + Organism that must be absent
        </button>
      </div>

      <MicroSummary value={v} />
    </div>
  );
}

export function MicroSummary({ value }: { value: MicroValue }) {
  const r = useMemo(() => microReport(value), [value]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(microValueText(value));
      toast('The microbiology report is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };
  const limitRows = r.limits.rows.filter((x) => x.outcome !== 'nodata');
  return (
    <div className="card">
      <h3>The report</h3>
      {value.title?.trim() ? (
        <p className="small">
          <strong>{value.title.trim()}</strong>
        </p>
      ) : null}
      {value.source?.trim() ? <p className="small muted">Criteria from: {value.source.trim()}</p> : null}
      <p className={r.preservation.passed ? 'found-line' : 'warn-text'}>{r.preservation.summary}</p>

      {r.preservation.organisms.map((o) => (
        <div key={o.organism} className="rule-box">
          <p className="small">
            <strong>{o.organism || 'Unnamed organism'}</strong>
          </p>
          {o.points.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Recovered</th>
                    <th>Log reduction</th>
                  </tr>
                </thead>
                <tbody>
                  {o.points.map((p) => (
                    <tr key={p.day}>
                      <td>{p.day}</td>
                      <td>{p.perMl == null ? 'none detected' : `${p.perMl.toExponential(2)} CFU/mL`}</td>
                      <td>
                        {p.reduction == null ? '—' : `${p.atLeast ? '≥ ' : ''}${p.reduction} log`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {o.checks.map((c) => (
            <p key={c.day + c.requirement} className={c.outcome === 'fail' ? 'warn-text' : 'small'}>
              {c.line}
            </p>
          ))}
          {o.notes.map((n) => (
            <p className="small muted" key={n}>
              {n}
            </p>
          ))}
        </div>
      ))}

      {limitRows.length > 0 && (
        <>
          <h4>Microbial limits</h4>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Found</th>
                  <th>Limit</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {limitRows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.found}</td>
                    <td>{row.against}</td>
                    <td className={row.outcome === 'fail' ? 'warn-text' : ''}>
                      {row.outcome === 'pass' ? '✓ within' : '✗ outside'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {r.limits.notes.map((n) => (
            <p className="small muted" key={n}>
              {n}
            </p>
          ))}
        </>
      )}

      {r.preservation.caveats.map((c) => (
        <p className="small muted" key={c}>
          {c}
        </p>
      ))}
      {r.preservation.organisms.length > 0 && (
        <button type="button" onClick={copy}>
          Copy the report for the results chapter
        </button>
      )}
    </div>
  );
}

export function MicroBench() {
  const [value, setValue] = useState<MicroValue>(() => emptyMicro());
  return (
    <>
      <div className="banner info">
        <div>
          <strong>Nothing on this screen is saved.</strong> It is a calculator. To keep a microbiology test — in your
          backup, in the change log and in the PDF — add a <em>Microbiology</em> field to a section and fill it in on an
          entry instead. Sections → the section you want → + Field → Microbiology.
        </div>
      </div>
      <MicroForm value={value} onChange={setValue} />
    </>
  );
}
