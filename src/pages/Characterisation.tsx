import { useMemo, useState } from 'react';
import {
  TECHNIQUES,
  characterisationReport,
  characterisationText,
  emptyCharacterisation,
  expectedFor,
  packFor,
  type CharacterisationValue,
  type Expected,
  type Technique,
} from '../calc/characterisation';
import { parseNum } from '../ui/fields';
import { toast } from '../ui/store';
import { Icon } from '../ui/Icon';

const AGREEMENT: Record<Expected['agreement'], { label: string; cls: string }> = {
  consistent: { label: 'sources agree', cls: 'small muted' },
  disputed: { label: 'SOURCES DISAGREE', cls: 'small warn-text' },
  single: { label: 'one source only', cls: 'small muted' },
  missing: { label: 'nothing found — you must supply this', cls: 'small warn-text' },
};

function Row({
  e,
  value,
  conditions,
  onValue,
  onConditions,
}: {
  e: Expected;
  value: number | null;
  conditions: string;
  onValue: (n: number | null) => void;
  onConditions: (s: string) => void;
}) {
  const range = e.low != null && e.high != null ? `${e.low} to ${e.high} ${e.unit}` : 'nothing published';
  return (
    <div className="rule-box">
      <p className="small">
        <strong>{e.what}</strong> — expected {range}, {e.conditions}
      </p>
      <p className={AGREEMENT[e.agreement].cls}>{AGREEMENT[e.agreement].label}</p>
      {e.sources.map((s) => (
        <p className="small muted" key={s}>
          {s}
        </p>
      ))}
      {e.note ? <p className="small">{e.note}</p> : null}
      <div className="row wrap gap">
        <label className="field">
          <span className="lbl">What you measured ({e.unit})</span>
          <input
            type="text"
            inputMode="decimal"
            value={value == null ? '' : String(value)}
            onChange={(ev) => onValue(parseNum(ev.target.value))}
          />
        </label>
        <label className="field">
          <span className="lbl">Under what conditions</span>
          <input type="text" value={conditions} placeholder={e.conditions} onChange={(ev) => onConditions(ev.target.value)} />
        </label>
      </div>
    </div>
  );
}

export function CharacterisationForm({
  value,
  onChange,
}: {
  value: CharacterisationValue;
  onChange: (v: CharacterisationValue) => void;
}) {
  const v = value;
  const set = (patch: Partial<CharacterisationValue>) => onChange({ ...v, ...patch });
  const pack = packFor(v.technique);
  const technique = TECHNIQUES.find((t) => t.id === v.technique);

  return (
    <div>
      <div className="card">
        <h2><Icon glyph={"\u1f50e"} label="Characterisation" /> Characterisation</h2>
        <label className="field">
          <span className="lbl">Technique</span>
          <select value={v.technique} onChange={(e) => set({ technique: e.target.value as Technique, readings: {} })}>
            {TECHNIQUES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        {technique ? <p className="small muted">{technique.what}</p> : null}
        <label className="field">
          <span className="lbl">What was characterised</span>
          <input
            type="text"
            value={v.subject ?? ''}
            placeholder="Sumatriptan succinate as received, lot A"
            onChange={(e) => set({ subject: e.target.value })}
          />
        </label>
        <div className="rule-box">
          <p className="small">
            <strong>A published value is a bearing, not a verdict.</strong> The numbers below came from the literature
            and each says where it came from. Where the sources disagree — and for this drug they do, over the melting
            point and over some of the infrared assignments — the range covers all of them and says so, rather than
            averaging them into a figure nobody reported. Where nothing reliable was found, the app says so and tells
            you what to fetch instead of inventing something.
          </p>
          <p className="small">
            <strong>What settles identity is your own reference standard</strong>, run on your instrument, the same day,
            at the same settings. Record it below. Until it is there, every comparison on this screen is against
            somebody else&apos;s instrument.
          </p>
        </div>
      </div>

      <div className="card">
        <h3>Your own reference standard</h3>
        <div className="row wrap gap">
          <label className="field">
            <span className="lbl">What it gave</span>
            <input
              type="text"
              inputMode="decimal"
              value={v.ownStandard?.value == null ? '' : String(v.ownStandard.value)}
              onChange={(e) =>
                set({ ownStandard: { ...(v.ownStandard ?? { what: '' }), value: parseNum(e.target.value) } })
              }
            />
          </label>
          <label className="field">
            <span className="lbl">Of what</span>
            <input
              type="text"
              value={v.ownStandard?.what ?? ''}
              placeholder="λmax of the pharmacopoeial standard"
              onChange={(e) =>
                set({ ownStandard: { ...(v.ownStandard ?? { value: null }), what: e.target.value } })
              }
            />
          </label>
          <label className="field">
            <span className="lbl">When</span>
            <input
              type="text"
              value={v.ownStandard?.at ?? ''}
              placeholder="the same day as the sample"
              onChange={(e) =>
                set({ ownStandard: { ...(v.ownStandard ?? { value: null, what: '' }), at: e.target.value } })
              }
            />
          </label>
        </div>
      </div>

      <div className="card">
        <h3>What is expected, and what you found</h3>
        {expectedFor(v).map((e) => (
          <Row
            key={e.id}
            e={e}
            value={v.readings[e.id]?.value ?? null}
            conditions={v.readings[e.id]?.conditions ?? ''}
            onValue={(n) => set({ readings: { ...v.readings, [e.id]: { ...(v.readings[e.id] ?? { expectedId: e.id }), expectedId: e.id, value: n } } })}
            onConditions={(s) => set({ readings: { ...v.readings, [e.id]: { ...(v.readings[e.id] ?? { expectedId: e.id, value: null }), expectedId: e.id, conditions: s } } })}
          />
        ))}
        <button
          type="button"
          onClick={() =>
            set({
              extra: [
                ...v.extra,
                {
                  id: `own-${Date.now()}`,
                  what: '',
                  low: null,
                  high: null,
                  unit: '',
                  conditions: '',
                  sources: [],
                  agreement: 'missing',
                  note: 'Added by you.',
                },
              ],
            })
          }
        >
          + Something else this technique should show
        </button>
      </div>

      {v.extra.length > 0 && (
        <div className="card">
          <h3>The expectations you added</h3>
          {v.extra.map((e, i) => (
            <div className="rule-box" key={e.id}>
              <div className="row wrap gap">
                <label className="field">
                  <span className="lbl">What</span>
                  <input
                    type="text"
                    value={e.what}
                    onChange={(ev) => set({ extra: v.extra.map((x, j) => (i === j ? { ...x, what: ev.target.value } : x)) })}
                  />
                </label>
                <label className="field">
                  <span className="lbl">From</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={e.low == null ? '' : String(e.low)}
                    onChange={(ev) => set({ extra: v.extra.map((x, j) => (i === j ? { ...x, low: parseNum(ev.target.value) } : x)) })}
                  />
                </label>
                <label className="field">
                  <span className="lbl">To</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={e.high == null ? '' : String(e.high)}
                    onChange={(ev) => set({ extra: v.extra.map((x, j) => (i === j ? { ...x, high: parseNum(ev.target.value) } : x)) })}
                  />
                </label>
                <label className="field">
                  <span className="lbl">Unit</span>
                  <input
                    type="text"
                    value={e.unit}
                    onChange={(ev) => set({ extra: v.extra.map((x, j) => (i === j ? { ...x, unit: ev.target.value } : x)) })}
                  />
                </label>
              </div>
              <label className="field">
                <span className="lbl">Conditions it holds under</span>
                <input
                  type="text"
                  value={e.conditions}
                  placeholder="in water, at 25 °C"
                  onChange={(ev) => set({ extra: v.extra.map((x, j) => (i === j ? { ...x, conditions: ev.target.value } : x)) })}
                />
              </label>
              <label className="field">
                <span className="lbl">Where it came from</span>
                <span className="small muted">A paper, a monograph, a certificate of analysis, or your own measurement with its date</span>
                <input
                  type="text"
                  value={e.sources.join('; ')}
                  onChange={(ev) =>
                    set({
                      extra: v.extra.map((x, j) =>
                        i === j
                          ? {
                              ...x,
                              sources: ev.target.value.split(';').map((t) => t.trim()).filter(Boolean),
                              agreement: ev.target.value.trim() ? 'single' : 'missing',
                            }
                          : x,
                      ),
                    })
                  }
                />
              </label>
              <button type="button" onClick={() => set({ extra: v.extra.filter((_, j) => j !== i) })}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <label className="field">
          <span className="lbl">Anything else about this run</span>
          <textarea rows={3} value={v.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} />
        </label>
      </div>

      <CharacterisationSummary value={v} />

      {pack && pack.bring.length > 0 && (
        <div className="card">
          <h3>Still to bring</h3>
          <p className="small muted">
            Things this app cannot get for you. Each replaces a borrowed number with one that belongs to your work.
          </p>
          <ul>
            {pack.bring.map((b) => (
              <li className="small" key={b}>
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CharacterisationSummary({ value }: { value: CharacterisationValue }) {
  const r = useMemo(() => characterisationReport(value), [value]);
  const measured = r.interpretations.filter((i) => i.fit !== 'not-measured');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(characterisationText(value));
      toast('The characterisation report is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };
  return (
    <div className="card">
      <h3>What it means</h3>
      {value.subject?.trim() ? (
        <p className="small">
          <strong>{value.subject.trim()}</strong>
        </p>
      ) : null}
      <p className={r.interpretations.some((i) => i.fit === 'outside') ? 'warn-text' : 'found-line'}>{r.summary}</p>
      {measured.map((i) => (
        <div key={i.expected.id}>
          <p className={i.fit === 'outside' ? 'small warn-text' : 'small'}>{i.line}</p>
          {i.conditionsMismatch && (
            <p className="small warn-text">
              The conditions you typed do not look like the ones that range belongs to. It may simply be the wrong
              expected value to compare against.
            </p>
          )}
        </div>
      ))}
      {r.caveats.map((c) => (
        <p className="small muted" key={c}>
          {c}
        </p>
      ))}
      {measured.length > 0 && (
        <button type="button" onClick={copy}>
          Copy for the results chapter
        </button>
      )}
    </div>
  );
}

export function CharacterisationBench() {
  const [value, setValue] = useState<CharacterisationValue>(() => emptyCharacterisation('uv'));
  return (
    <>
      <div className="banner info">
        <div>
          <strong>Nothing on this screen is saved.</strong> To keep a characterisation — in your backup, in the change
          log and in the PDF — add a <em>Characterisation</em> field to a section and fill it in on an entry instead.
        </div>
      </div>
      <CharacterisationForm value={value} onChange={setValue} />
    </>
  );
}
