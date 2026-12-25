import { allProcedures } from '../templates/procedures';
import { useEffect, useRef, useState } from 'react';
import {
  emptyReading,
  emptySteps,
  gates,
  readingCount,
  readingsOf,
  stepsFromText,
  stepsProgress,
  usedSteps,
  type Step,
  type StepCapture,
  type StepReading,
  type StepsValue,
} from '../calc/steps';
import { copyData, mapCapture, readingSummary } from '../core/capture';
import { isEmpty } from '../core/records';
import type { FieldDef, FieldType, FieldValue, SectionSchema } from '../core/types';
import { templateLibrary } from '../templates/library';
import { explainError, Progress } from './components';
import { CorrectingText } from './autocorrect';
import { FieldInput } from './fields';
import { href } from './router';
import { toast, useVault, vault } from './store';
import { DeviationButton, DeviationList } from './DeviationNote';
import { StepTimerButtons } from './timers';
import type { Deviation } from '../core/deviations';
import { Icon } from './Icon';
import { Glyph } from './Glyph';

const today = () => new Date().toISOString().slice(0, 10);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Put a ready-made section into the app, so a reading has somewhere to go. */
async function addMissingSection(id: string): Promise<void> {
  const t = templateLibrary().find((x) => x.id === id);
  if (!t || vault.schema(id)) return;
  await vault.saveSchema(structuredClone(t), `Section “${t.name}” added`);
}

/** Writing a procedure: numbered steps, details, critical flags, decision gates. */
export function StepsInput({
  value,
  onChange,
  fromProcedure,
}: {
  value: StepsValue | undefined;
  onChange: (v: StepsValue) => void;
  /** A ready-made procedure these steps can be filled from while empty. */
  fromProcedure?: string;
}) {
  const s: StepsValue = value && Array.isArray(value.rows) ? value : emptySteps();
  const [paste, setPaste] = useState(false);
  const [pasted, setPasted] = useState('');
  const ready = fromProcedure ? allProcedures().find((t) => t.id === fromProcedure) : undefined;
  const blank = usedSteps(s).length === 0;

  const set = (i: number, patch: Partial<Step>) =>
    onChange({ ...s, rows: s.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const add = (at = s.rows.length) =>
    onChange({ ...s, rows: [...s.rows.slice(0, at), { text: '' }, ...s.rows.slice(at)] });
  const remove = (i: number) => onChange({ ...s, rows: s.rows.filter((_, j) => j !== i) });
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= s.rows.length) return;
    const rows = [...s.rows];
    [rows[i], rows[j]] = [rows[j], rows[i]];
    onChange({ ...s, rows });
  };

  // The master copy stays in Experimental steps. What lands here is this
  // run's own copy, to tick through and write deviations into. Offered only
  // while the field is empty, so it can never overwrite work already done.
  const loadReady = () => {
    if (!ready) return;
    onChange({ ...s, rows: structuredClone(ready.steps) });
  };

  return (
    <>
      {ready && blank && (
        <div className="banner warn no-print">
          <strong>Start from the ready-made procedure</strong>
          <p className="small">
            &ldquo;{ready.name}&rdquo; has {ready.steps.length} steps already written, each with
            its reference. Loading them gives this record its OWN copy to work through and write
            deviations into; the master stays in Experimental steps, and editing it later does not
            rewrite a batch that was already made.
          </p>
          <button className="primary" onClick={loadReady}>
            Load the {ready.steps.length} steps of this procedure
          </button>
        </div>
      )}
    <div className="steps-edit">
      {s.rows.map((row, i) => (
        <div className="step-row" key={i}>
          <div className="spread">
            <strong className="step-no">Step {i + 1}</strong>
            <span className="row">
              <button type="button" className="ghost small" aria-label={`Move step ${i + 1} up`} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="ghost small" aria-label={`Move step ${i + 1} down`} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className="ghost small" aria-label={`Remove step ${i + 1}`} onClick={() => remove(i)}>
                <Glyph name="trash" size={16} />
              </button>
            </span>
          </div>
          <label className="field">
            <span className="lbl">What to do</span>
            <CorrectingText
              multiline
              rows={2}
              value={row.text ?? ''}
              onChange={(t) => set(i, { text: t })}
              placeholder="e.g. Disperse the gellan gum in purified water at 90 °C"
            />
          </label>
          <label className="field">
            <span className="lbl">What to have in front of you (one per line)</span>
            <CorrectingText
              multiline
              rows={3}
              value={(row.needs ?? []).join('\n')}
              onChange={(t) => set(i, { needs: t.split('\n').filter((x) => x.trim() !== '') })}
              placeholder={'250 mL glass beaker\nHot plate stirrer with a thermometer\n0.30 g low-acyl gellan gum, weighed'}
            />
          </label>
          <label className="field">
            <span className="lbl">Do this, in order (one per line)</span>
            <CorrectingText
              multiline
              rows={4}
              value={(row.how ?? []).join('\n')}
              onChange={(t) => set(i, { how: t.split('\n').filter((x) => x.trim() !== '') })}
              placeholder={'Pour 80 mL of distilled water into the beaker.\nSet the stirrer to 90 °C and 500 rpm.'}
            />
          </label>
          <label className="field">
            <span className="lbl">Settings and amounts</span>
            <CorrectingText
              value={row.detail ?? ''}
              onChange={(t) => set(i, { detail: t })}
              placeholder="e.g. 4 °C, 500 rpm, 30 min"
            />
          </label>
          <div className="row">
            <label className="field grow">
              <span className="lbl">⚠ Watch out – the mistake or the hazard</span>
              <CorrectingText
                value={row.watch ?? ''}
                onChange={(t) => set(i, { watch: t })}
                placeholder="e.g. tipping the powder in makes lumps that never dissolve"
              />
            </label>
            <label className="field" style={{ width: '9rem' }}>
              <span className="lbl">⏱ How long</span>
              <input
                value={row.time ?? ''}
                onChange={(e) => set(i, { time: e.target.value })}
                placeholder="e.g. 45 min"
              />
            </label>
          </div>
          <label className="field">
            <span className="lbl">Tip – the trick that is not in the paper</span>
            <CorrectingText
              value={row.tip ?? ''}
              onChange={(t) => set(i, { tip: t })}
              placeholder="e.g. warm the pipette tip first so the gel does not stick in it"
            />
          </label>
          <label className="field">
            <span className="lbl">Decision gate – what must be true before going on</span>
            <CorrectingText
              multiline
              rows={2}
              value={row.gate ?? ''}
              onChange={(t) => set(i, { gate: t })}
              placeholder="e.g. Solution clear; if hazy, keep at 4 °C overnight and check again"
            />
          </label>
          <div className="row">
            <label className="check" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={!!row.critical} onChange={(e) => set(i, { critical: e.target.checked })} />
              <span>Critical step</span>
            </label>
            <label className="check" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={!!row.done} onChange={(e) => set(i, { done: e.target.checked })} />
              <span>Done</span>
            </label>
          </div>
          <CaptureEditor step={i + 1} capture={row.capture} onChange={(capture) => set(i, { capture })} />
        </div>
      ))}
      <div className="row">
        <button type="button" onClick={() => add()}>
          + Add step
        </button>
        <button type="button" className="ghost" onClick={() => setPaste((p) => !p)}>
          Paste a list
        </button>
      </div>
      {paste && (
        <div className="card" style={{ marginTop: '0.5rem' }}>
          <label className="field">
            <span className="lbl">One step per line</span>
            <textarea value={pasted} rows={5} onChange={(e) => setPasted(e.target.value)} />
          </label>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const imported = stepsFromText(pasted);
              const keep = usedSteps(s);
              onChange({ type: 'steps', rows: [...keep, ...imported.rows].filter((r) => r.text.trim() !== '') });
              setPasted('');
              setPaste(false);
            }}
          >
            Add these steps
          </button>
        </div>
      )}
      </div>
    </>
  );
}

// ---------- setting up the result boxes of a step ----------

const BOX_TYPES: { id: FieldType; label: string }[] = [
  { id: 'replicates', label: 'Several readings (mean and SD worked out)' },
  { id: 'number', label: 'One number' },
  { id: 'text', label: 'A short note' },
  { id: 'longtext', label: 'A longer note' },
  { id: 'select', label: 'A choice from a list' },
  { id: 'checkbox', label: 'Yes / no' },
  { id: 'date', label: 'A date' },
  { id: 'photos', label: 'Photos' },
];

const slug = (label: string, taken: string[]): string => {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) || 'box';
  let id = base;
  let n = 2;
  while (taken.includes(id)) id = `${base}-${n++}`;
  return id;
};

/** Choosing what gets written down under a step, and which section it goes to. */
function CaptureEditor({
  step,
  capture,
  onChange,
}: {
  step: number;
  capture: StepCapture | undefined;
  onChange: (c: StepCapture | undefined) => void;
}) {
  const v = useVault();
  const sections = v.schemas().filter((s) => !s.id.startsWith('_'));
  const fields = capture?.fields ?? [];
  const setField = (i: number, patch: Partial<FieldDef>) =>
    onChange({ ...(capture as StepCapture), fields: fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) });

  if (!capture) {
    return (
      <button
        type="button"
        className="ghost small"
        onClick={() => onChange({ label: '', fields: [{ id: 'reading', label: 'Reading', type: 'replicates' }] })}
      >
        + Write results under this step
      </button>
    );
  }

  return (
    <details className="capture-edit" open>
      <summary>Result boxes under step {step}</summary>
      <label className="field">
        <span className="lbl">What is being measured</span>
        <input
          value={capture.label}
          onChange={(e) => onChange({ ...capture, label: e.target.value })}
          placeholder="e.g. Gelation time"
        />
      </label>
      <label className="field">
        <span className="lbl">Also save it in this section</span>
        <select value={capture.into ?? ''} onChange={(e) => onChange({ ...capture, into: e.target.value || undefined })}>
          <option value="">Keep it here only</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              <Icon glyph={s.icon} label={s.name} /> {s.name}
            </option>
          ))}
        </select>
        <span className="help">
          Anything you write will be copied into a record there, so it also reaches the dashboard and the analysis.
        </span>
      </label>
      <label className="field">
        <span className="lbl">What a good result looks like (optional)</span>
        <input
          value={capture.expect ?? ''}
          onChange={(e) => onChange({ ...capture, expect: e.target.value || undefined })}
          placeholder="e.g. under 60 s at 34 °C"
        />
      </label>
      <table className="data small">
        <thead>
          <tr>
            <th>Box</th>
            <th>Kind</th>
            <th>Unit</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {fields.map((f, i) => (
            <tr key={i}>
              <td>
                <input
                  value={f.label}
                  aria-label={`Name of box ${i + 1}`}
                  onChange={(e) => setField(i, { label: e.target.value })}
                />
              </td>
              <td>
                <select
                  value={f.type}
                  aria-label={`Kind of box ${i + 1}`}
                  onChange={(e) => setField(i, { type: e.target.value as FieldType })}
                >
                  {BOX_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                {f.type === 'select' && (
                  <input
                    value={(f.options ?? []).join(', ')}
                    aria-label={`Choices for box ${i + 1}`}
                    placeholder="Choices, separated by commas"
                    onChange={(e) =>
                      setField(i, { options: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })
                    }
                  />
                )}
              </td>
              <td>
                <input
                  value={f.unit ?? ''}
                  aria-label={`Unit of box ${i + 1}`}
                  size={6}
                  onChange={(e) => setField(i, { unit: e.target.value || undefined })}
                />
              </td>
              <td>
                <button
                  type="button"
                  className="ghost small"
                  aria-label={`Remove box ${i + 1}`}
                  onClick={() => onChange({ ...capture, fields: fields.filter((_, j) => j !== i) })}
                >
                  <Glyph name="trash" size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <button
          type="button"
          className="small"
          onClick={() =>
            onChange({
              ...capture,
              fields: [...fields, { id: slug(`box ${fields.length + 1}`, fields.map((f) => f.id)), label: '', type: 'text' }],
            })
          }
        >
          + Add a box
        </button>
        <button type="button" className="ghost small" onClick={() => onChange(undefined)}>
          Remove the result boxes
        </button>
      </div>
      <p className="small muted">
        A box whose name matches a field of the section above goes straight into that field; anything else is written into
        that record’s notes.
      </p>
    </details>
  );
}

// ---------- reading a procedure, and writing the results down ----------

/** Reading a procedure: a numbered list you can tick off and write results into. */
export function StepsDisplay({
  value,
  onChange,
  procedure,
  showProgress = true,
  where,
}: {
  value: StepsValue | undefined;
  onChange?: (v: StepsValue) => void;
  procedure?: string;
  /** Off when the steps are only being previewed, not worked through. */
  showProgress?: boolean;
  /** The entry these steps live in, so a timer and a note know where they came from. */
  where?: { col: string; recId: string };
}) {
  const rows = usedSteps(value);
  if (!rows.length) return <span className="muted">No steps yet.</span>;
  const p = stepsProgress(value);
  const g = gates(value);
  const results = readingCount(value);
  const asks = rows.filter((r) => r.capture).length;

  /** Change one used step, counting blank rows out. */
  const edit = (i: number, patch: (r: Step) => Step) => {
    if (!onChange || !value) return;
    let seen = -1;
    onChange({
      ...value,
      rows: value.rows.map((r) => {
        if ((r.text ?? '').trim() === '') return r;
        seen += 1;
        return seen === i ? patch(r) : r;
      }),
    });
  };

  return (
    <div className="steps-view">
      {showProgress && (
        <>
          <Progress value={p.percent} />
          <p className="small muted">
            {p.done} of {p.total} steps done
            {g.length ? ` · ${g.length} decision gate${g.length === 1 ? '' : 's'}` : ''}
            {asks ? ` · ${results} result${results === 1 ? '' : 's'} written down` : ''}
          </p>
        </>
      )}
      <ol className="steps">
        {rows.map((r, i) => (
          <li key={i} className={r.critical ? 'critical' : ''}>
            <div className="step-head">
              {onChange && (
                <label className="check tick" aria-label={`Step ${i + 1} done`}>
                  <input
                    type="checkbox"
                    checked={!!r.done}
                    onChange={(e) => edit(i, (row) => ({ ...row, done: e.target.checked }))}
                  />
                </label>
              )}
              <p className={`step-text${r.done ? ' done' : ''}`}>
                {r.text}
                {r.critical && <span className="chip warn"> critical</span>}
                {r.time && <span className="chip"> ⏱ {r.time}</span>}
              </p>
            </div>
            {r.needs && r.needs.length > 0 && (
              <div className="step-needs">
                <strong className="small">Have these in front of you</strong>
                <ul>
                  {r.needs.map((n, k) => (
                    <li key={k}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            {r.how && r.how.length > 0 && (
              <ol className="step-how">
                {r.how.map((h, k) => (
                  <li key={k}>{h}</li>
                ))}
              </ol>
            )}
            {r.detail && <p className="step-detail">{r.detail}</p>}
            {r.watch && (
              <p className="step-watch">
                <strong>Watch out:</strong> {r.watch}
              </p>
            )}
            {r.tip && (
              <p className="step-tip">
                <strong>Tip:</strong> {r.tip}
              </p>
            )}
            {r.gate && (
              <p className="step-gate">
                <strong>Before going on:</strong> {r.gate}
              </p>
            )}
            {r.capture && (
              <StepResults
                capture={r.capture}
                readings={r.readings ?? []}
                step={i + 1}
                procedure={procedure ?? 'this procedure'}
                onChange={onChange ? (readings) => edit(i, (row) => ({ ...row, readings })) : undefined}
              />
            )}
            <DeviationList
              list={r.deviations ?? []}
              onRemove={
                onChange
                  ? (id) => edit(i, (row) => ({ ...row, deviations: (row.deviations ?? []).filter((d) => d.id !== id) }))
                  : undefined
              }
            />
            {onChange && where && (
              <div className="step-tools row wrap">
                <StepTimerButtons
                  label={`${procedure ?? 'Step'} — step ${i + 1}`}
                  text={[r.text, r.detail, ...(r.how ?? []), r.time].filter(Boolean).join(' ')}
                  from={{ col: where.col, recId: where.recId, step: i, stepText: r.text.slice(0, 60) }}
                />
                <DeviationButton
                  suggestSample={readingsOf(r)[0]?.sample}
                  linkTo={[r.capture?.into, where.col].filter((x): x is string => !!x)}
                  onAdd={(d: Deviation) =>
                    edit(i, (row) => ({ ...row, deviations: [...(row.deviations ?? []), d] }))
                  }
                />
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The result boxes under one step.
 *
 * The panel owns every row it shows and writes them all back in one go. The
 * rows cannot look after their own saving: two of them saving at the same
 * moment would each write the whole list from its own copy of it, and the
 * later write would quietly drop the other row.
 */
function StepResults({
  capture,
  readings,
  step,
  procedure,
  onChange,
}: {
  capture: StepCapture;
  readings: StepReading[];
  step: number;
  procedure: string;
  onChange?: (r: StepReading[]) => void;
}) {
  const v = useVault();
  const target = capture.into ? v.schema(capture.into) : undefined;
  const missing = capture.into && !target ? templateLibrary().find((t) => t.id === capture.into) : undefined;
  const into = target ?? missing;

  const [drafts, setDrafts] = useState<StepReading[]>(readings);
  const saved = useRef<StepReading[]>(readings);
  const latest = useRef<StepReading[]>(drafts);
  const busy = useRef(false);
  latest.current = drafts;

  useEffect(() => {
    saved.current = readings;
    setDrafts((d) => (same(d, readings) ? d : readings));
    // Only when what is stored really changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(readings)]);

  const dirty = !same(drafts, saved.current);
  const written = readingsOf({ text: 'x', capture, readings: drafts });

  /** One row: into the section it belongs to, and back with the record's id. */
  const copyOut = async (row: StepReading): Promise<StepReading> => {
    const blank = (row.sample ?? '').trim() === '' && !Object.values(row.values ?? {}).some((x) => !isEmpty(x));
    if (!into || blank) return { ...row, at: Date.now() };
    if (!vault.schema(into.id)) await addMissingSection(into.id);
    const schema = vault.schema(into.id);
    if (!schema) return { ...row, at: Date.now() };
    const existing = row.recordId ? vault.get(row.recordId) : undefined;
    const data = copyData({ capture, reading: row, schema, procedure, step, existing, today: today() });
    const rec = existing
      ? await vault.update(existing, data, `Result from step ${step} saved in “${schema.name}”`)
      : await vault.create(schema.id, data, `Result from step ${step} saved in “${schema.name}”`);
    return { ...row, recordId: rec.id, at: Date.now() };
  };

  /** Write every row that has changed, then put the whole list back on the step. */
  const commit = async () => {
    if (!onChange || busy.current) return;
    if (same(latest.current, saved.current)) return;
    busy.current = true;
    try {
      const before = saved.current;
      const rows: StepReading[] = [];
      for (let i = 0; i < latest.current.length; i++) {
        const row = latest.current[i];
        rows.push(same(row, before[i]) ? row : await copyOut(row));
      }
      saved.current = rows;
      latest.current = rows;
      setDrafts(rows);
      onChange(rows);
    } catch (e) {
      toast(explainError(e, 'save this result'), { kind: 'error' });
    } finally {
      busy.current = false;
    }
    // Something may have been typed while that was going on.
    if (!same(latest.current, saved.current)) void commit();
  };

  // Saved on its own a moment after you stop typing, so nothing is lost if you
  // put the phone down and go back to the bench.
  useEffect(() => {
    if (!onChange || !dirty) return;
    const timer = setTimeout(() => void commit(), 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, JSON.stringify(drafts)]);

  const setRow = (i: number, row: StepReading) => setDrafts(drafts.map((x, j) => (j === i ? row : x)));

  const removeRow = async (i: number) => {
    const row = drafts[i];
    const name = into ? (vault.schema(into.id)?.name ?? into.name) : '';
    if (row.recordId && into && vault.get(row.recordId)) {
      if (window.confirm(`Also delete the record this made in ${name}? (You can undo it.)`)) {
        await vault.remove(row.recordId, `Result removed from ${name}`);
      }
    }
    const rows = drafts.filter((_, j) => j !== i);
    saved.current = rows;
    latest.current = rows;
    setDrafts(rows);
    onChange?.(rows);
  };

  return (
    <div className="capture">
      <div className="spread">
        <strong>{capture.label || 'Write the result here'}</strong>
        {target && (
          <a className="small" href={href('s', target.id)}>
            {target.icon} {target.name} →
          </a>
        )}
      </div>
      {capture.expect && <p className="small muted">Expect: {capture.expect}</p>}
      {missing && (
        <p className="small muted">
          These also go to <strong>{missing.name}</strong>, which is added for you the first time you write one.
        </p>
      )}
      {drafts.map((r, i) => (
        <ReadingBox
          key={i}
          capture={capture}
          reading={r}
          target={into}
          editable={!!onChange}
          saving={!same(r, saved.current[i])}
          onChange={(row) => setRow(i, row)}
          onRemove={() => void removeRow(i)}
        />
      ))}
      {onChange && (
        <button type="button" className="small" onClick={() => setDrafts([...drafts, emptyReading()])}>
          + {written.length ? 'Another sample' : 'Write a result'}
        </button>
      )}
      {!onChange && !written.length && (
        <p className="small muted">You write the result here while you work through the step.</p>
      )}
    </div>
  );
}

/** One sample’s worth of results, which is also one record in the section. */
function ReadingBox({
  capture,
  reading,
  target,
  editable,
  saving,
  onChange,
  onRemove,
}: {
  capture: StepCapture;
  reading: StepReading;
  target: SectionSchema | undefined;
  editable: boolean;
  saving: boolean;
  onChange: (r: StepReading) => void;
  onRemove: () => void;
}) {
  const loose = target ? mapCapture(capture, target).loose.length : 0;
  const setValue = (id: string, val: FieldValue) => onChange({ ...reading, values: { ...reading.values, [id]: val } });

  if (!editable) {
    return (
      <div className="reading">
        <p className="small">{readingSummary(capture, reading)}</p>
      </div>
    );
  }

  return (
    <div className="reading">
      <label className="field">
        <span className="lbl">Sample</span>
        <input
          value={reading.sample ?? ''}
          placeholder="e.g. F3"
          onChange={(e) => onChange({ ...reading, sample: e.target.value })}
        />
      </label>
      {capture.fields.map((f) => (
        <FieldInput
          key={f.id}
          field={{ ...f, id: `cap-${f.id}-${reading.recordId ?? 'new'}` }}
          value={reading.values[f.id] ?? null}
          onChange={(val) => setValue(f.id, typeof val === 'function' ? val(reading.values[f.id] ?? null) : val)}
        />
      ))}
      <div className="spread">
        <span className="small muted">
          {saving
            ? 'Saving…'
            : reading.recordId && target
              ? `Saved · also in ${target.name}`
              : reading.at
                ? 'Saved'
                : ''}
          {!saving && reading.recordId && loose > 0 ? ' (extra boxes went into its notes)' : ''}
        </span>
        <span className="row">
          {reading.recordId && target && (
            <a className="small" href={href('s', target.id, 'r', reading.recordId)}>
              Open it ↗
            </a>
          )}
          <button type="button" className="ghost small" aria-label="Remove this result" onClick={onRemove}>
            <Glyph name="trash" size={16} />
          </button>
        </span>
      </div>
    </div>
  );
}
