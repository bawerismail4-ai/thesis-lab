// The risk assessment table: the fishbone groups, the three scores, the
// reason behind each score and the control that lowered it.
//
// It is an ordinary field, so it is encrypted with everything else, it goes
// into the PDF, and a change can be undone from the history like any other.

import {
  CAUSE_GROUPS,
  DETECTION_SCALE,
  OCCURRENCE_SCALE,
  SEVERITY_SCALE,
  SCALE_MAX,
  bandLabel,
  emptyRisk,
  rankRisks,
  scoreRisk,
  summariseRisk,
  usedRisk,
  type CauseGroup,
  type RiskItem,
  type RiskValue,
} from '../calc/risk';
import { newId } from '../core/id';
import { CorrectingText } from './autocorrect';
import { Glyph } from './Glyph';

const SCORES: { key: 'severity' | 'occurrence' | 'detection'; label: string; scale: Record<number, string> }[] = [
  { key: 'severity', label: 'Severity', scale: SEVERITY_SCALE },
  { key: 'occurrence', label: 'Occurrence', scale: OCCURRENCE_SCALE },
  { key: 'detection', label: 'Detectability', scale: DETECTION_SCALE },
];

const LEVELS = Array.from({ length: SCALE_MAX }, (_, i) => i + 1);

function bandClass(band: 'low' | 'medium' | 'high') {
  return band === 'high' ? 'chip danger' : band === 'medium' ? 'chip warn' : 'chip ok';
}

export function RiskInput({ value, onChange }: { value: RiskValue | undefined; onChange: (v: RiskValue) => void }) {
  const c: RiskValue = value && Array.isArray(value.rows) ? value : emptyRisk();
  const set = (i: number, patch: Partial<RiskItem>) =>
    onChange({ ...c, rows: c.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const add = () =>
    onChange({
      ...c,
      rows: [
        ...c.rows,
        {
          id: newId(),
          cause: '',
          group: 'Materials',
          affects: '',
          effect: '',
          severity: 3,
          occurrence: 3,
          detection: 3,
          justification: '',
          reference: '',
          control: '',
        },
      ],
    });
  const remove = (i: number) => onChange({ ...c, rows: c.rows.filter((_, j) => j !== i) });

  return (
    <div>
      {c.rows.length === 0 && (
        <p className="small muted">
          Nothing listed yet. Start with the fishbone: write down every cause of variation you can think of, under
          materials, method, equipment, measurement, environment and people, before scoring any of them. Score each one
          from 1 to {SCALE_MAX} for how bad it would be, how likely it is and how hard it would be to notice, and write
          down why. The three multiplied together give the risk priority number, and the ranking tells you what the
          design of experiments should study.
        </p>
      )}
      {c.rows.map((row, i) => {
        const s = scoreRisk(row);
        return (
          <div className="step-row" key={row.id ?? i}>
            <div className="spread">
              <strong className="step-no">
                Cause {i + 1} <span className={bandClass(s.band)}>RPN {s.rpn} · {bandLabel(s.band)}</span>
                {s.afterRpn !== null && (
                  <>
                    {' → '}
                    <span className={bandClass(s.afterBand ?? 'low')}>
                      {s.afterRpn} after control
                    </span>
                  </>
                )}
              </strong>
              <button type="button" className="ghost small" aria-label={`Remove cause ${i + 1}`} onClick={() => remove(i)}>
                <Glyph name="trash" size={16} />
              </button>
            </div>

            <label className="field">
              <span className="lbl">What could go wrong</span>
              <CorrectingText
                value={row.cause ?? ''}
                onChange={(t) => set(i, { cause: t })}
                placeholder="e.g. Gellan gum grade varies between batches"
              />
            </label>

            <div className="grid two">
              <label className="field">
                <span className="lbl">Fishbone group</span>
                <select
                  aria-label={`Group for cause ${i + 1}`}
                  value={row.group}
                  onChange={(e) => set(i, { group: e.target.value as CauseGroup })}
                >
                  {CAUSE_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="lbl">Quality attribute it threatens</span>
                <CorrectingText
                  value={row.affects ?? ''}
                  onChange={(t) => set(i, { affects: t })}
                  placeholder="e.g. Gel strength"
                />
              </label>
            </div>

            <label className="field">
              <span className="lbl">How it shows up</span>
              <CorrectingText
                value={row.effect ?? ''}
                onChange={(t) => set(i, { effect: t })}
                placeholder="e.g. The gel is too weak to stay on the mucosa and runs out"
              />
            </label>

            <div className="grid three">
              {SCORES.map(({ key, label, scale }) => (
                <label className="field" key={key}>
                  <span className="lbl">{label}</span>
                  <select
                    aria-label={`${label} for cause ${i + 1}`}
                    value={row[key] ?? 3}
                    onChange={(e) => set(i, { [key]: Number(e.target.value) } as Partial<RiskItem>)}
                  >
                    {LEVELS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <span className="help">{scale[Math.min(SCALE_MAX, Math.max(1, Math.round(Number(row[key] ?? 3))))]}</span>
                </label>
              ))}
            </div>

            <label className="field">
              <span className="lbl">Why those scores</span>
              <CorrectingText
                multiline
                rows={2}
                value={row.justification ?? ''}
                onChange={(t: string) => set(i, { justification: t })}
                placeholder="What you saw, or what the paper reports. A score with no reason behind it is only an opinion."
              />
            </label>

            <label className="field">
              <span className="lbl">Reference</span>
              <CorrectingText
                value={row.reference ?? ''}
                onChange={(t) => set(i, { reference: t })}
                placeholder="e.g. Kirchmajer et al. (2014)"
              />
            </label>

            <label className="field">
              <span className="lbl">Control you put in place</span>
              <CorrectingText
                multiline
                rows={2}
                value={row.control ?? ''}
                onChange={(t: string) => set(i, { control: t })}
                placeholder="e.g. One lot of gellan for the whole study, certificate of analysis checked on receipt"
              />
            </label>

            <p className="small muted">
              Score it again once the control is working. Leave these blank until it is.
            </p>
            <div className="grid three">
              {(['afterSeverity', 'afterOccurrence', 'afterDetection'] as const).map((key, k) => (
                <label className="field" key={key}>
                  <span className="lbl">After: {SCORES[k].label}</span>
                  <select
                    aria-label={`${SCORES[k].label} after control for cause ${i + 1}`}
                    value={row[key] ?? ''}
                    onChange={(e) =>
                      set(i, { [key]: e.target.value === '' ? undefined : Number(e.target.value) } as Partial<RiskItem>)
                    }
                  >
                    <option value="">— not yet —</option>
                    {LEVELS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <button type="button" onClick={add}>
        + Add a cause
      </button>
    </div>
  );
}

export function RiskDisplay({ value }: { value: RiskValue | undefined }) {
  const rows = rankRisks(value);
  if (!rows.length) return <span className="muted">Nothing listed yet.</span>;
  const s = summariseRisk(rows);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>#</th>
            <th>What could go wrong</th>
            <th>Group</th>
            <th>Threatens</th>
            <th>S</th>
            <th>O</th>
            <th>D</th>
            <th>RPN</th>
            <th>After</th>
            <th>Control</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td>{i + 1}</td>
              <td>
                {r.cause}
                {r.effect && <div className="small muted">{r.effect}</div>}
                {r.reference && <div className="small muted">{r.reference}</div>}
              </td>
              <td className="small">{r.group}</td>
              <td className="small">{r.affects}</td>
              <td className="result">{r.severity}</td>
              <td className="result">{r.occurrence}</td>
              <td className="result">{r.detection}</td>
              <td>
                <span className={bandClass(r.band)}>{r.rpn}</span>
              </td>
              <td>
                {r.afterRpn === null ? (
                  <span className="muted small">—</span>
                ) : (
                  <span className={bandClass(r.afterBand ?? 'low')}>{r.afterRpn}</span>
                )}
              </td>
              <td className="small muted">{r.control || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">
        S = severity, O = occurrence, D = detectability, each 1 to {SCALE_MAX}. RPN = S × O × D, so it runs from 1 to{' '}
        {SCALE_MAX ** 3}. {s.reading}
      </p>
    </div>
  );
}

/** Count of rows, for the one-line summary in a list. */
export function riskCount(value: RiskValue | undefined): number {
  return usedRisk(value).length;
}
