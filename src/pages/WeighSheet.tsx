import { useMemo, useState } from 'react';
import {
  minimumWeight,
  readable,
  sheetText,
  weighSheet,
  type Balance,
  type BatchIngredient,
} from '../calc/batch';
import { loadPrefs, savePrefs } from '../core/prefs';
import { toast } from '../ui/store';
import { parseNum } from '../ui/fields';
import { Icon } from '../ui/Icon';

/** A small labelled number box. Defined here rather than imported from the
 * calculators page, because that page imports this one. */
function Num({ label, value, onChange, unit, placeholder }: { label: string; value: string; onChange: (s: string) => void; unit?: string; placeholder?: string }) {
  return (
    <label className="field">
      <span className="lbl">
        {label}
        {unit ? ` (${unit})` : ''}
      </span>
      <input type="text" inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

interface Line {
  id: string;
  name: string;
  value: string;
  unit: string;
  role: string;
}

const UNITS = ['% w/v', '% w/w', 'mg/mL', 'mg/g', 'mg', 'g'];

function blank(): Line {
  return { id: Math.random().toString(36).slice(2), name: '', value: '', unit: '% w/v', role: '' };
}

/**
 * From a formulation on paper to a weighing sheet at the balance.
 *
 * The arithmetic is easy and the mistakes are not: a ten-fold slip in a hurry,
 * and - the quieter one - an amount too small for the balance it is weighed
 * on, which puts an error into every result the batch produces.
 */
export function WeighSheetCalc({ prefill }: { prefill?: BatchIngredient[] }) {
  const [lines, setLines] = useState<Line[]>(() =>
    prefill?.length
      ? prefill.map((p) => ({
          id: Math.random().toString(36).slice(2),
          name: p.name,
          value: String(p.value),
          unit: p.unit,
          role: p.role ?? '',
        }))
      : [blank()],
  );
  const [size, setSize] = useState('50');
  const [sizeUnit, setSizeUnit] = useState<'mL' | 'g'>('mL');
  const prefs = loadPrefs();
  const [readabilityText, setReadability] = useState(String(prefs.balanceReadability));
  const [repeatText, setRepeat] = useState(prefs.balanceRepeatability == null ? '' : String(prefs.balanceRepeatability));
  const [diluent, setDiluent] = useState('');

  const balance = useMemo<Balance | undefined>(() => {
    const r = parseNum(readabilityText);
    if (r == null || !(r > 0)) return undefined;
    const sd = parseNum(repeatText);
    return { readability: r, ...(sd != null && sd > 0 ? { repeatabilitySd: sd } : {}) };
  }, [readabilityText, repeatText]);

  const sheet = useMemo(() => {
    const amount = parseNum(size);
    const ingredients: BatchIngredient[] = lines
      .filter((l) => l.name.trim())
      .map((l) => ({
        name: l.name.trim(),
        value: parseNum(l.value) ?? NaN,
        unit: l.unit,
        ...(l.role.trim() ? { role: l.role.trim() } : {}),
      }));
    if (!ingredients.length || amount == null || !(amount > 0)) return null;
    return weighSheet(ingredients, { amount, unit: sizeUnit }, balance, {
      ...(diluent.trim() ? { diluentName: diluent.trim() } : {}),
    });
  }, [lines, size, sizeUnit, balance, diluent]);

  const min = balance ? minimumWeight(balance) : null;

  const set = (id: string, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const rememberBalance = () => {
    const r = parseNum(readabilityText);
    const sd = parseNum(repeatText);
    savePrefs({
      ...loadPrefs(),
      balanceReadability: r != null && r > 0 ? r : 0.1,
      balanceRepeatability: sd != null && sd > 0 ? sd : null,
    });
    toast('This device will remember your balance.');
  };

  const copy = async () => {
    if (!sheet) return;
    try {
      await navigator.clipboard.writeText(sheetText(sheet, 'Weighing sheet'));
      toast('The weighing sheet is on the clipboard.');
    } catch {
      toast('This browser would not let the app use the clipboard.', { kind: 'error' });
    }
  };

  return (
    <div className="card">
      <h2><Icon glyph={"\u2696\ufe0f"} label="Weighing sheet" /> Weighing sheet</h2>
      <p className="muted">
        Write the formulation as concentrations and this works out what to put on the balance for the batch size you
        want. It also checks each amount against your balance, which is the part that matters: an amount below what a
        balance can be trusted to weigh is not approximately right, it is a number with no information in it, and every
        result from that batch carries the error.
      </p>

      <h3>The formulation</h3>
      {lines.map((l, i) => (
        <div className="weigh-line" key={l.id}>
          <label className="field">
            <span className="lbl">Ingredient {i + 1}</span>
            <input
              type="text"
              value={l.name}
              placeholder="e.g. Gellan gum (low acyl)"
              onChange={(e) => set(l.id, { name: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="lbl">Amount</span>
            <input
              type="text"
              inputMode="decimal"
              value={l.value}
              placeholder="0.55"
              onChange={(e) => set(l.id, { value: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="lbl">Written as</span>
            <select value={l.unit} onChange={(e) => set(l.id, { unit: e.target.value })}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="lbl">What it is for</span>
            <input
              type="text"
              value={l.role}
              placeholder="e.g. Gelling polymer"
              onChange={(e) => set(l.id, { role: e.target.value })}
            />
          </label>
          {lines.length > 1 && (
            <button type="button" className="link" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}>
              Remove
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => setLines((ls) => [...ls, blank()])}>
        + Ingredient
      </button>

      <h3>The batch</h3>
      <div className="row wrap gap">
        <Num label="Batch size" value={size} onChange={setSize} />
        <label className="field">
          <span className="lbl">As a</span>
          <select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value as 'mL' | 'g')}>
            <option value="mL">volume (mL)</option>
            <option value="g">mass (g)</option>
          </select>
        </label>
      </div>

      <h3>Your balance</h3>
      <div className="row wrap gap">
        <Num label="Smallest division it shows" value={readabilityText} onChange={setReadability} unit="mg" placeholder="0.1" />
        <Num
          label="Repeatability, if you measured it"
          value={repeatText}
          onChange={setRepeat}
          unit="mg, standard deviation"
          placeholder="leave empty if unknown"
        />
      </div>
      <button type="button" onClick={rememberBalance}>
        Remember this balance on this device
      </button>
      {min?.use != null && (
        <p className="small">
          <strong>Smallest mass this balance may be used to weigh: {readable(min.use)}.</strong> {min.basis}
        </p>
      )}

      {sheet && (
        <>
          <h3>What to weigh</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Written as</th>
                  <th>Weigh</th>
                  <th>Against your balance</th>
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((r) => {
                  const j = sheet.judgements[r.name];
                  return (
                    <tr key={r.name}>
                      <td>
                        {r.name}
                        {r.role ? <span className="muted"> — {r.role}</span> : null}
                      </td>
                      <td>{r.states}</td>
                      <td>
                        <strong>{r.reads}</strong>
                      </td>
                      <td className={j?.verdict === 'tooSmall' ? 'warn-text' : ''}>
                        {r.problem ? r.problem : j ? j.line : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="small">
            <strong>{sheet.makeUpTo}.</strong> The solids come to {readable(sheet.totalMg)} in total.
          </p>

          {Object.keys(sheet.aliquots).length > 0 && (
            <div className="rule-box">
              <h3>Amounts too small to weigh: use an aliquot</h3>
              <label className="field">
                <span className="lbl">Diluent to triturate with</span>
                <input
                  type="text"
                  value={diluent}
                  placeholder="e.g. mannitol, which the formulation already contains"
                  onChange={(e) => setDiluent(e.target.value)}
                />
              </label>
              {Object.entries(sheet.aliquots).map(([name, a]) => (
                <div key={name}>
                  <p className="small">
                    <strong>{name}</strong> — needs {readable((sheet.rows.find((r) => r.name === name)?.mg ?? 0))}, which
                    this balance cannot weigh.
                  </p>
                  <ol className="small">
                    {a.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}

          {sheet.notes.map((n) => (
            <p className="small muted" key={n}>
              {n}
            </p>
          ))}
          <button type="button" onClick={copy}>
            Copy the sheet
          </button>
        </>
      )}
    </div>
  );
}
