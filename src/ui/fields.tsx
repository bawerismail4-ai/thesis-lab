import { ScuDisplay, ScuInput } from './ScuField';
import type { ScuValue } from '../calc/scu';
import { useEffect, useState } from 'react';
import { meanSdText, summarize, fmt } from '../calc/stats';
import { linkTargets, recordTitle, sortRecords, valueText, isEmpty } from '../core/records';
import type { FieldDef, FieldValue, FileRef, SectionSchema, Update } from '../core/types';
import type { SeriesValue } from '../calc/series';
import { SeriesDisplay, SeriesInput } from './SeriesField';
import { CompositionDisplay, CompositionInput } from './CompositionField';
import { DesignDisplay, DesignInput } from './DesignField';
import { StepsDisplay, StepsInput } from './StepsField';
import { KeypadButton, VoiceNoteButton } from './bench';
import { ScheduleDisplay, ScheduleInput } from './ScheduleField';
import type { ScheduleValue } from '../calc/schedule';
import { CriteriaDisplay, CriteriaInput } from './CriteriaField';
import { GateDisplay, GateInput } from './GateField';
import { RiskInput, RiskDisplay } from './RiskField';
import type { StepsValue } from '../calc/steps';
import type { CriteriaValue } from '../calc/qbd';
import type { GateValue } from '../calc/gate';
import type { RiskValue } from '../calc/risk';
import type { ScreeningValue } from '../calc/preform';
import { PreformDisplay, PreformInput } from './PreformField';
import type { CompositionValue } from '../calc/composition';
import type { DesignValue } from '../calc/doe';
import { formatBytes, pickFile, safeUrl } from './files';
import { href } from './router';
import { toast, useVault, vault } from './store';
import { CorrectingText } from './autocorrect';
import { Photos, useFileUrl } from './photos';
import { ValidationDisplay, ValidationField } from './ValidationField';
import { CalibrationDisplay, CalibrationField } from './CalibrationField';
import { MicroDisplay, MicroField } from './MicroField';
import { CharacterisationDisplay, CharacterisationField } from './CharacterisationField';
export { Photos, thumbRef, useFileUrl } from './photos';
import { ValueChecks, type Checker } from './checks';
import { UnitEntry, enteringUnits } from './UnitEntry';
import { convertAllowingPercentWeightVolume } from '../calc/units';

/**
 * A box for a number that accepts decimals.
 *
 * Use this rather than <input type="number">. A bare type="number" carries an
 * implied step of 1, so the browser treats 1.5 as invalid: on most browsers
 * reading .value then gives back an empty string, and the half you typed is
 * silently thrown away. For a laboratory notebook, where almost every reading
 * has a decimal point in it, that is the worst possible default.
 *
 * It keeps what you typed as text while you type, so part-finished numbers
 * ("1.", "-", "0.") stay on screen instead of being rewritten under your
 * fingers, and reports the value only once it is a number. A comma is read as
 * a decimal point, because many keyboards give a comma there.
 */
export function DecimalBox({
  value,
  onChange,
  id,
  ariaLabel,
  placeholder,
}: {
  value: number | null;
  onChange: (n: number | null) => void;
  id?: string;
  ariaLabel?: string;
  placeholder?: string;
}) {
  const [raw, setRaw] = useState(value == null ? '' : String(value));
  // Follow the value when it is changed from outside (a preset, a reset
  // button), but never while it still matches what is on screen - that would
  // rewrite "1." to "1" mid-keystroke.
  useEffect(() => {
    if (parseNum(raw) !== value) setRaw(value == null ? '' : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(parseNum(e.target.value));
      }}
    />
  );
}

export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

interface InputProps {
  field: FieldDef;
  value: FieldValue;
  onChange: (v: Update<FieldValue>) => void;
  /** Optional second opinion on the number that was typed. */
  check?: Checker;
}

export function FieldInput({ field, value, onChange, check }: InputProps) {
  const id = `f-${field.id}`;
  const label = (
    <span className="lbl">
      {field.label}
      {field.unit && field.type !== 'replicates' ? ` (${field.unit})` : ''}
    </span>
  );
  const help = (
    <>
      {field.help ? <span className="help">{field.help}</span> : null}
      {check ? <ValueChecks checks={check(field, value)} /> : null}
    </>
  );

  switch (field.type) {
    case 'longtext':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <CorrectingText id={id} multiline value={(value as string) ?? ''} onChange={(t) => onChange(t)} />
          {help}
        </label>
      );
    case 'number':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <UnitEntry
            id={id}
            fieldUnit={field.unit}
            value={value as number | null}
            onChange={onChange}
            ariaLabel={`Unit for ${field.label}`}
          >
            {(shown, setShown) => <NumberBox id={id} value={shown} onChange={setShown} />}
          </UnitEntry>
          {help}
        </label>
      );
    case 'date':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <input id={id} type="date" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
          {help}
        </label>
      );
    case 'url':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <input id={id} type="url" inputMode="url" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
          {help}
        </label>
      );
    case 'select':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <select id={id} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            {(field.options ?? []).map((o) => (
              <option key={o}>{o}</option>
            ))}
            {value && !(field.options ?? []).includes(value as string) && <option>{value as string}</option>}
          </select>
          {help}
        </label>
      );
    case 'checkbox':
      return (
        <label className="check">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>{field.label}</span>
        </label>
      );
    case 'tags':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <TagsBox id={id} value={(value as string[]) ?? []} onChange={onChange} />
          <span className="help">{field.help ?? 'Separate tags with commas'}</span>
        </label>
      );
    case 'composition':
      return (
        <div className="field">
          {label}
          <CompositionInput field={field} value={value as CompositionValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'design':
      return (
        <div className="field">
          {label}
          <DesignInput field={field} value={value as DesignValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'series':
      return (
        <div className="field">
          {label}
          <SeriesInput field={field} value={value as SeriesValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'steps':
      return (
        <div className="field">
          {label}
          <StepsInput
            value={value as StepsValue}
            onChange={(v) => onChange(v as Update<FieldValue>)}
            fromProcedure={field.fromProcedure}
          />
          {help}
        </div>
      );
    case 'schedule':
      return (
        <div className="field">
          {label}
          <ScheduleInput value={value as ScheduleValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'criteria':
      return (
        <div className="field">
          {label}
          <CriteriaInput value={value as CriteriaValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'gate':
      return (
        <div className="field">
          {label}
          <GateInput value={value as GateValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'risk':
      return (
        <div className="field">
          {label}
          <RiskInput value={value as RiskValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'validation':
      return (
        <div className="field">
          {label}
          <ValidationField value={value} onChange={(v) => onChange(v as Update<FieldValue>)} editable />
        </div>
      );
    case 'calibration':
      return (
        <div className="field">
          {label}
          <CalibrationField value={value} onChange={(v) => onChange(v as Update<FieldValue>)} />
        </div>
      );
    case 'scu':
      return (
        <div className="field">
          {label}
          <ScuInput value={value as ScuValue | undefined} onChange={(v) => onChange(v as Update<FieldValue>)} />
        </div>
      );
    case 'micro':
      return (
        <div className="field">
          {label}
          <MicroField value={value} onChange={onChange} />
        </div>
      );
    case 'characterisation':
      return (
        <div className="field">
          {label}
          <CharacterisationField value={value} onChange={onChange} />
        </div>
      );
    case 'screening':
      return (
        <div className="field">
          {label}
          <PreformInput value={value as ScreeningValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
        </div>
      );
    case 'replicates':
      return (
        <div className="field">
          {label}
          <Replicates
            value={(value as number[]) ?? []}
            unit={field.unit}
            onChange={onChange}
            label={field.label}
          />
          {help}
        </div>
      );
    case 'link':
      return (
        <label className="field" htmlFor={id}>
          {label}
          <LinkSelect id={id} field={field} value={value as string} onChange={onChange} />
          {help}
        </label>
      );
    case 'photos':
      return (
        <div className="field">
          {label}
          <Photos value={(value as FileRef[]) ?? []} onChange={onChange} editable />
          {help}
        </div>
      );
    case 'files':
      return (
        <div className="field">
          {label}
          <Files value={(value as FileRef[]) ?? []} onChange={onChange} editable />
          <VoiceNoteButton onAdd={(f) => onChange([...(((value as FileRef[]) ?? [])), f])} />
          {help}
        </div>
      );
    default:
      return (
        <label className="field" htmlFor={id}>
          {label}
          <CorrectingText id={id} value={(value as string) ?? ''} onChange={(t) => onChange(t)} />
          {help}
        </label>
      );
  }
}

function NumberBox({ id, value, onChange }: { id?: string; value: number | null; onChange: (v: number | null) => void }) {
  const [raw, setRaw] = useState(value == null ? '' : String(value));
  const type = (t: string) => {
    setRaw(t);
    onChange(parseNum(t));
  };
  return (
    <>
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(parseNum(e.target.value));
      }}
    />
    <KeypadButton value={raw} onChange={type} />
    </>
  );
}

function TagsBox({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [raw, setRaw] = useState(value.join(', '));
  return (
    <input
      id={id}
      type="text"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(
          e.target.value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

function Replicates({
  value,
  unit,
  onChange,
  label,
}: {
  value: number[];
  unit?: string;
  onChange: (v: number[]) => void;
  label?: string;
}) {
  const [raw, setRaw] = useState<string[]>(() => {
    const r = value.map(String);
    while (r.length < 3) r.push('');
    return r;
  });
  // What is on screen is in whatever unit the student says they are typing
  // in; what is stored is always the field's own unit, so a column never ends
  // up half in one unit and half in another.
  const [typedIn, setTypedIn] = useState(unit);
  const store = (text: string[], from: string | undefined) => {
    const nums = text.map(parseNum).filter((n): n is number => n !== null);
    if (from === unit) return onChange(nums);
    onChange(nums.map((n) => convertAllowingPercentWeightVolume(n, from, unit) ?? n));
  };
  const update = (next: string[]) => {
    setRaw(next);
    store(next, typedIn);
  };
  const nums = raw.map(parseNum).filter((n): n is number => n !== null);
  const s = summarize(nums);
  const storedNums =
    typedIn === unit
      ? nums
      : nums.map((n) => convertAllowingPercentWeightVolume(n, typedIn, unit) ?? n);
  // In bench mode the keypad writes into whichever box was last touched.
  const [here, setHere] = useState(0);

  // Repeats are read off one instrument, so they share one unit. Changing it
  // converts every box at once rather than asking for the arithmetic value by
  // value - which is where a set of readings ends up half in one unit.
  const unitOptions = enteringUnits(unit);
  useEffect(() => setTypedIn(unit), [unit]);
  const retype = (next: string) => {
    // The numbers on screen stay exactly as typed; saying "these were in
    // kelvin" changes what they mean, not what was written down.
    setTypedIn(next);
    store(raw, next);
  };

  return (
    <div>
      {unitOptions.length > 0 && (
        <label className="row gap small" style={{ alignItems: 'center', marginBottom: '0.4rem' }}>
          <span className="muted">Typed in</span>
          <select
            aria-label={label ? `Unit for ${label}` : 'Unit these are typed in'}
            value={typedIn ?? ''}
            onChange={(e) => retype(e.target.value)}
            style={{ width: 'auto' }}
          >
            {unitOptions.map((u) => (
              <option key={u.id} value={u.id}>
                {u.id}
              </option>
            ))}
          </select>
          {typedIn !== unit && (
            <span className="muted">
              &mdash; saved in {unit}, which is what this field is kept in
              {nums.length > 0 && `: ${meanSdText(storedNums, unit)}`}
            </span>
          )}
        </label>
      )}
      <div className="rep-grid">
        {raw.map((r, i) => (
          <input
            key={i}
            type="text"
            inputMode="decimal"
            aria-label={`Value ${i + 1}`}
            placeholder={`#${i + 1}`}
            value={r}
            onFocus={() => setHere(i)}
            onChange={(e) => update(raw.map((x, j) => (j === i ? e.target.value : x)))}
          />
        ))}
      </div>
      <KeypadButton
        value={raw[Math.min(here, raw.length - 1)] ?? ''}
        onChange={(t) => update(raw.map((x, j) => (j === Math.min(here, raw.length - 1) ? t : x)))}
      />
      <div className="spread">
        <span className="result">
          {s.n ? `Mean ± SD: ${meanSdText(nums, typedIn)}` : 'Enter values; mean and SD appear here'}
          {s.n > 1 && <span className="muted small"> · RSD {fmt(s.rsd, 3)} %</span>}
        </span>
        <span className="row">
          {raw.length > 1 && (
            <button type="button" className="ghost" onClick={() => update(raw.slice(0, -1))}>
              − value
            </button>
          )}
          <button type="button" onClick={() => update([...raw, ''])}>
            + value
          </button>
        </span>
      </div>
    </div>
  );
}

/**
 * Pick a record from another section.
 *
 * A link can offer more than one section, and when it does the choices are
 * grouped under each section's name. That is what lets one test cover
 * several kinds of sample: gelation in nasal fluid is run on a rung of the
 * gellan ladder, on a combination matrix and later on a design batch, and
 * the person says which at the bench instead of the app deciding for them
 * by having three near-identical sections.
 */
function LinkSelect({ id, field, value, onChange }: { id: string; field: FieldDef; value: string; onChange: (v: string) => void }) {
  const v = useVault();
  const groups = linkTargets(field)
    .map((sectionId) => v.schema(sectionId))
    .filter((x): x is SectionSchema => !!x)
    .map((schema) => ({ schema, recs: sortRecords(v.list(schema.id), schema) }));
  // A section with nothing in it yet is not offered as an empty heading -
  // formulation batches do not exist for the first weeks of the work, and a
  // dropdown listing a group with no entries under it just looks broken.
  const filled = groups.filter((g) => g.recs.length > 0);
  // Grouped whenever the link offers a choice of sections, even if only one
  // of them has anything in it yet: the heading is what tells you a sample
  // came from the gellan ladder rather than from the matrices, and it would
  // be odd for it to appear only once a second section fills up.
  const many = groups.length > 1;
  const empty = filled.length === 0;
  return (
    <>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {filled.map(({ schema, recs }) =>
          many ? (
            <optgroup key={schema.id} label={schema.name}>
              {recs.map((r) => (
                <option key={r.id} value={r.id}>
                  {recordTitle(r, schema)}
                </option>
              ))}
            </optgroup>
          ) : (
            recs.map((r) => (
              <option key={r.id} value={r.id}>
                {recordTitle(r, schema)}
              </option>
            ))
          ),
        )}
      </select>
      {empty && (
        <p className="small muted">
          Nothing to choose from yet. Write down{' '}
          {groups.map((g, i) => (
            <span key={g.schema.id}>
              {i > 0 && (i === groups.length - 1 ? ' or ' : ', ')}
              <a href={href('s', g.schema.id)}>{g.schema.name.toLowerCase()}</a>
            </span>
          ))}{' '}
          first, then come back and pick one here.
        </p>
      )}
    </>
  );
}

// ---------- photos and files ----------
/**
 * A link to a decrypted file, held for as long as this component is on the
 * screen and let go afterwards, so that looking through a notebook full of
 * photographs does not slowly fill the browser's memory with every picture
 * that was ever shown.
 */
function FileItem({ fileRef, onRemove }: { fileRef: FileRef; onRemove?: () => void }) {
  const url = useFileUrl(fileRef);
  return (
    <li>
      <span>📄 {fileRef.name}</span>
      <span className="muted small nowrap" style={{ flex: 'none' }}>
        {formatBytes(fileRef.size)}
      </span>
      {url && (
        <a className="btn icon-btn" href={url} target="_blank" rel="noreferrer">
          Open
        </a>
      )}
      {onRemove && (
        <button type="button" className="ghost icon-btn" aria-label={`Remove ${fileRef.name}`} onClick={onRemove}>
          ✕
        </button>
      )}
    </li>
  );
}

export function Files({ value, onChange, editable }: { value: FileRef[]; onChange?: (v: FileRef[]) => void; editable?: boolean }) {
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const files = await pickFile('', true);
    if (!files.length) return;
    setBusy(true);
    try {
      const refs: FileRef[] = [];
      for (const f of files) refs.push(await vault.putFile(await f.arrayBuffer(), f.name, f.type || 'application/octet-stream'));
      onChange?.([...value, ...refs]);
    } catch (e) {
      toast(`Could not add file: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      {value.length > 0 && (
        <ul className="file-list">
          {value.map((f, i) => (
            <FileItem key={f.fileId} fileRef={f} onRemove={editable ? () => onChange?.(value.filter((_, j) => j !== i)) : undefined} />
          ))}
        </ul>
      )}
      {editable && (
        <button type="button" onClick={add} disabled={busy}>
          📎 {busy ? 'Adding…' : 'Add files'}
        </button>
      )}
    </div>
  );
}

/** Read-only display of a value. */
export function FieldDisplay({
  field,
  value,
  onChange,
  recordName,
  where,
}: {
  field: FieldDef;
  value: FieldValue;
  onChange?: (v: FieldValue) => void;
  /** The record this field belongs to, named when a result is copied elsewhere. */
  recordName?: string;
  /** Where the record is, so a step can start a timer or note a difference. */
  where?: { col: string; recId: string };
}) {
  const v = useVault();
  if (isEmpty(value)) return <span className="muted">—</span>;
  switch (field.type) {
    case 'photos':
      // `where` carries the entry, so a calibrated photograph can draw its
      // scale bar in the lightbox.
      return <Photos value={value as FileRef[]} where={where} />;
    case 'files':
      return <Files value={value as FileRef[]} />;
    case 'url': {
      const link = safeUrl(String(value));
      return link ? (
        <a href={link} target="_blank" rel="noreferrer">
          {String(value)}
        </a>
      ) : (
        <span>{String(value)}</span>
      );
    }
    case 'tags':
      return (
        <span className="row">
          {(value as string[]).map((t) => (
            <span key={t} className="chip blue">
              {t}
            </span>
          ))}
        </span>
      );
    case 'series':
      return <SeriesDisplay field={field} value={value as SeriesValue} />;
    case 'composition':
      return <CompositionDisplay value={value as CompositionValue} />;
    case 'design':
      return <DesignDisplay value={value as DesignValue} />;
    case 'steps':
      return (
        <StepsDisplay
          value={value as StepsValue}
          procedure={recordName}
          where={where}
          onChange={onChange ? (v) => onChange(v as FieldValue) : undefined}
        />
      );
    case 'schedule':
      return <ScheduleDisplay value={value as ScheduleValue} />;
    case 'criteria':
      return <CriteriaDisplay value={value as CriteriaValue} />;
    case 'gate':
      return <GateDisplay value={value as GateValue} />;
    case 'risk':
      return <RiskDisplay value={value as RiskValue} />;
    case 'screening':
      return <PreformDisplay value={value as ScreeningValue} />;
    case 'validation':
      return <ValidationDisplay value={value} />;
    case 'calibration':
      return <CalibrationDisplay value={value} />;
    case 'scu':
      return <ScuDisplay value={value as ScuValue | undefined} />;
    case 'micro':
      return <MicroDisplay value={value} />;
    case 'characterisation':
      return <CharacterisationDisplay value={value} />;
    case 'replicates': {
      const nums = value as number[];
      return (
        <span>
          <span className="result">{meanSdText(nums, field.unit)}</span>
          <br />
          <span className="muted small">Values: {nums.join('; ')}</span>
        </span>
      );
    }
    case 'link': {
      const r = v.get(String(value));
      return r ? <a href={href('s', r.col, 'r', r.id)}>{recordTitle(r, v.schema(r.col))}</a> : <span className="muted">(deleted)</span>;
    }
    default:
      return <span>{valueText(field, value, v)}</span>;
  }
}
