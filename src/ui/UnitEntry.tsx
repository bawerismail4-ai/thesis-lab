/**
 * Typing a reading in whatever unit the instrument actually showed.
 *
 * The balance reads 0.0025 g. The field is in mg. Until now the student did
 * the arithmetic in their head, at the bench, usually while holding
 * something, and wrote 2.5 - or wrote 0.0025 and lost three orders of
 * magnitude without noticing, which is the failure this is really about.
 *
 * So beside a number there is now the unit it is being typed in. Change it
 * and the number is converted into the unit the field is stored in, with the
 * conversion shown plainly rather than happening behind your back. What is
 * SAVED is always in the field's own unit, so every entry in a column stays
 * comparable and nothing downstream has to ask.
 *
 * The picker only appears where it can do something: a field whose unit the
 * app knows, and which has more than one unit of its kind. A field in pH, or
 * in a unit that was typed and is not recognised, shows nothing extra - an
 * inert control beside every number would be clutter paid for by nobody.
 */

import { useEffect, useState } from 'react';
import { convertAllowingPercentWeightVolume, findUnit, unitsFor } from '../calc/units';

/** Which units can be offered for a field, and whether it is worth offering. */
export function enteringUnits(fieldUnit: string | undefined): { id: string; name: string }[] {
  const base = findUnit(fieldUnit);
  if (!base) return [];
  const siblings = unitsFor(base.quantity);
  // % w/v is worth offering beside mg/mL and the rest: the conversion is
  // exact, and it is the one students most often have to do by hand.
  const extra =
    base.quantity === 'massConcentration'
      ? unitsFor('percentWeightVolume')
      : base.quantity === 'percentWeightVolume'
        ? unitsFor('massConcentration')
        : [];
  const all = [...siblings, ...extra];
  return all.length > 1 ? all.map((u) => ({ id: u.id, name: u.name })) : [];
}

export function UnitEntry({
  id,
  fieldUnit,
  value,
  onChange,
  ariaLabel,
  children,
}: {
  id?: string;
  fieldUnit: string | undefined;
  /** The stored value, always in the field's own unit. */
  value: number | null;
  onChange: (v: number | null) => void;
  ariaLabel?: string;
  /**
   * The number box, given the value AS TYPED and a setter that takes a number
   * as typed. The box never sees the stored value, so what is on screen and
   * what the unit beside it says are always the same number.
   */
  children: (shown: number | null, setShown: (v: number | null) => void) => React.ReactNode;
}) {
  const options = enteringUnits(fieldUnit);
  const [typedIn, setTypedIn] = useState(fieldUnit);

  // If the field's own unit changes under us, start again from it rather than
  // leaving the entry box claiming a unit the field no longer uses.
  useEffect(() => setTypedIn(fieldUnit), [fieldUnit]);

  if (options.length === 0) return <>{children(value, onChange)}</>;

  const differs = typedIn !== fieldUnit;
  const shown = differs
    ? value == null
      ? null
      : (convertAllowingPercentWeightVolume(value, fieldUnit, typedIn) ?? null)
    : value;

  const setShown = (v: number | null) => {
    if (v == null) return onChange(null);
    if (!differs) return onChange(v);
    const stored = convertAllowingPercentWeightVolume(v, typedIn, fieldUnit);
    onChange(stored ?? v);
  };

  const pick = (next: string) => {
    // The number on screen stays exactly as typed. What changes is the unit it
    // was typed in, and therefore what gets stored. Someone who types 2.5 and
    // then switches g to mg is saying "that 2.5 was milligrams", not asking
    // for 2.5 g to be restated.
    setTypedIn(next);
    if (shown == null) return;
    const stored = convertAllowingPercentWeightVolume(shown, next, fieldUnit);
    if (stored != null) onChange(stored);
  };

  return (
    <>
      <div className="row gap unit-entry">
        {children(shown, setShown)}
        <select
          aria-label={ariaLabel ?? 'Unit this is typed in'}
          value={typedIn ?? ''}
          onChange={(e) => pick(e.target.value)}
          style={{ width: 'auto', flex: '0 0 auto' }}
          id={id ? `${id}-unit` : undefined}
        >
          {options.map((u) => (
            <option key={u.id} value={u.id}>
              {u.id}
            </option>
          ))}
        </select>
      </div>
      {differs && value != null && (
        <span className="help" role="status">
          Typed as {fmt(shown)} {typedIn} &middot;{' '}
          <strong>
            saved as {fmt(value)} {fieldUnit}
          </strong>
          , which is what this field is kept in.
        </span>
      )}
    </>
  );
}

/** Enough digits to be honest, not so many that it reads as false precision. */
function fmt(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '';
  const a = Math.abs(n);
  if (a !== 0 && (a < 1e-4 || a >= 1e7)) return n.toExponential(4).replace(/e([+-])(\d)$/, 'e$10$2');
  return String(Number(n.toPrecision(10)));
}
