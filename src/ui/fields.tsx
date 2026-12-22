import { useEffect, useState } from 'react';
import { meanSdText, summarize, fmt } from '../calc/stats';
import { recordTitle, sortRecords, valueText, isEmpty } from '../core/records';
import type { FieldDef, FieldValue, FileRef, Update } from '../core/types';
import type { SeriesValue } from '../calc/series';
import { SeriesDisplay, SeriesInput } from './SeriesField';
import { CompositionDisplay, CompositionInput } from './CompositionField';
import { DesignDisplay, DesignInput } from './DesignField';
import { StepsDisplay, StepsInput } from './StepsField';
import { KeypadButton, VoiceNoteButton } from './bench';
import { ScheduleDisplay, ScheduleInput } from './ScheduleField';
import type { ScheduleValue } from '../calc/schedule';
import { CriteriaDisplay, CriteriaInput } from './CriteriaField';
import { RiskInput, RiskDisplay } from './RiskField';
import type { StepsValue } from '../calc/steps';
import type { CriteriaValue } from '../calc/qbd';
import type { RiskValue } from '../calc/risk';
import type { ScreeningValue } from '../calc/preform';
import { PreformDisplay, PreformInput } from './PreformField';
import type { CompositionValue } from '../calc/composition';
import type { DesignValue } from '../calc/doe';
import { explainError } from './components';
import { formatBytes, nameForMime, pickFile, safeUrl, shrinkImage, thumbnailOf } from './files';
import { loadPrefs } from '../core/prefs';
import { href } from './router';
import { toast, useVault, vault } from './store';
import { CorrectingText } from './autocorrect';
import { ValueChecks, type Checker } from './checks';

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
          <NumberBox id={id} value={value as number | null} onChange={onChange} />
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
          <StepsInput value={value as StepsValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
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
    case 'risk':
      return (
        <div className="field">
          {label}
          <RiskInput value={value as RiskValue} onChange={(v) => onChange(v as Update<FieldValue>)} />
          {help}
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
          <Replicates value={(value as number[]) ?? []} unit={field.unit} onChange={onChange} />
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

function Replicates({ value, unit, onChange }: { value: number[]; unit?: string; onChange: (v: number[]) => void }) {
  const [raw, setRaw] = useState<string[]>(() => {
    const r = value.map(String);
    while (r.length < 3) r.push('');
    return r;
  });
  const update = (next: string[]) => {
    setRaw(next);
    onChange(next.map(parseNum).filter((n): n is number => n !== null));
  };
  const nums = raw.map(parseNum).filter((n): n is number => n !== null);
  const s = summarize(nums);
  // In bench mode the keypad writes into whichever box was last touched.
  const [here, setHere] = useState(0);
  return (
    <div>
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
          {s.n ? `Mean ± SD: ${meanSdText(nums, unit)}` : 'Enter values; mean and SD appear here'}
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

function LinkSelect({ id, field, value, onChange }: { id: string; field: FieldDef; value: string; onChange: (v: string) => void }) {
  const v = useVault();
  const schema = field.linkTo ? v.schema(field.linkTo) : undefined;
  const recs = schema ? sortRecords(v.list(schema.id), schema) : [];
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">—</option>
      {recs.map((r) => (
        <option key={r.id} value={r.id}>
          {recordTitle(r, schema)}
        </option>
      ))}
    </select>
  );
}

// ---------- photos and files ----------
/**
 * A link to a decrypted file, held for as long as this component is on the
 * screen and let go afterwards, so that looking through a notebook full of
 * photographs does not slowly fill the browser's memory with every picture
 * that was ever shown.
 */
export function useFileUrl(ref: FileRef | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const id = ref?.fileId;
    setUrl(null);
    if (ref) vault.fileUrl(ref, true).then((u) => (alive ? setUrl(u) : vault.releaseFileUrl(ref.fileId)));
    return () => {
      alive = false;
      if (id) vault.releaseFileUrl(id);
    };
  }, [ref?.fileId]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}

/** The small copy of a photograph, where there is one, and the picture itself otherwise. */
export function thumbRef(f: FileRef): FileRef {
  return f.thumbId
    ? { fileId: f.thumbId, name: f.name, mime: 'image/jpeg', size: f.thumbSize ?? 0 }
    : f;
}

/**
 * One photograph in a list. It shows the small copy; the picture itself is
 * only decrypted when it is opened, which is what keeps a notebook of five
 * hundred photographs light enough for a phone.
 */
function Thumb({ fileRef, onRemove }: { fileRef: FileRef; onRemove?: () => void }) {
  const small = thumbRef(fileRef);
  const url = useFileUrl(small);
  const [opening, setOpening] = useState(false);
  const open = async () => {
    setOpening(true);
    try {
      const full = await vault.fileUrl(fileRef);
      if (full) window.open(full, '_blank', 'noreferrer');
    } catch (err) {
      toast(explainError(err, 'open the photo'), { kind: 'error' });
    } finally {
      setOpening(false);
    }
  };
  return (
    <div className="ph">
      {url ? (
        <button
          type="button"
          className="ph-open"
          onClick={open}
          title={opening ? 'Opening…' : 'Open the full-size photo'}
          aria-label={`Open the full-size photo: ${fileRef.name}`}
        >
          <img src={url} alt={fileRef.name} loading="lazy" decoding="async" />
        </button>
      ) : null}
      {onRemove && (
        <button type="button" aria-label={`Remove ${fileRef.name}`} onClick={onRemove}>
          ✕
        </button>
      )}
    </div>
  );
}

export function Photos({ value, onChange, editable }: { value: FileRef[]; onChange?: (v: FileRef[]) => void; editable?: boolean }) {
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const files = await pickFile('image/*', true);
    if (!files.length) return;
    setBusy(true);
    try {
      const keepOriginals = loadPrefs().keepOriginals;
      const refs: FileRef[] = [];
      for (const f of files) {
        const { bytes, mime } = await shrinkImage(f);
        const ref = await vault.putFile(bytes, nameForMime(f.name, mime), mime);
        // A small copy for lists, so a hundred photographs on one screen do
        // not mean a hundred whole pictures in memory.
        const small = await thumbnailOf(new Blob([bytes], { type: mime }));
        if (small) {
          const t = await vault.putFile(small.bytes, `thumb-${ref.name}`, small.mime);
          ref.thumbId = t.fileId;
          ref.thumbSize = t.size;
        }
        // The untouched picture, only when the user asked for it.
        if (keepOriginals && bytes.byteLength < f.size) {
          const o = await vault.putFile(await f.arrayBuffer(), `original-${f.name}`, f.type || 'image/jpeg');
          ref.originalId = o.fileId;
          ref.originalSize = o.size;
        }
        refs.push(ref);
      }
      onChange?.([...value, ...refs]);
    } catch (e) {
      toast(explainError(e, 'add the photo'), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      {value.length > 0 && (
        <div className="photos" style={{ marginBottom: '0.5rem' }}>
          {value.map((f, i) => (
            <Thumb key={f.fileId} fileRef={f} onRemove={editable ? () => onChange?.(value.filter((_, j) => j !== i)) : undefined} />
          ))}
        </div>
      )}
      {editable && (
        <button type="button" onClick={add} disabled={busy}>
          📷 {busy ? 'Adding…' : 'Add photos'}
        </button>
      )}
    </div>
  );
}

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
      return <Photos value={value as FileRef[]} />;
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
    case 'risk':
      return <RiskDisplay value={value as RiskValue} />;
    case 'screening':
      return <PreformDisplay value={value as ScreeningValue} />;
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
