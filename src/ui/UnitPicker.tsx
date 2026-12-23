/**
 * Choosing a unit, rather than spelling one.
 *
 * This was a text box. A text box means the app has no idea what you wrote,
 * so it can never convert anything, never notice that two fields are in
 * different units, and never catch "NM" when you meant nm. It also means
 * three fields that are all in milligrams can be spelled mg, MG and "mg "
 * and be three different things as far as the app is concerned.
 *
 * So the unit is picked from a list, grouped by what it measures. Choosing
 * the quantity first keeps the list short: fourteen quantities, a handful of
 * units under each, instead of one list of a hundred.
 *
 * ANYTHING ALREADY TYPED STILL WORKS. If a field holds a unit from before
 * this existed, it is shown, kept, and printed exactly as it was. Where the
 * app recognises the spelling it quietly adopts it; where it does not, it
 * says so plainly - that unit is a label, nothing will be converted, and
 * nothing is broken. There is a box to type one anyway, because no list of
 * units is ever complete and a student must not be stopped by that.
 */

import { useState } from 'react';
import {
  type Quantity,
  type Unit,
  ambiguousSpelling,
  couldHaveMeant,
  findUnit,
  unitGroups,
} from '../calc/units';

export function UnitPicker({
  value,
  onChange,
  label = 'Unit',
  help,
}: {
  value: string | undefined;
  onChange: (next: string | undefined) => void;
  label?: string;
  help?: string;
}) {
  const groups = unitGroups();
  const known = findUnit(value);
  const [quantity, setQuantity] = useState<Quantity | ''>(known?.quantity ?? '');
  // Opened by hand for a unit the list does not have, and opened for you when
  // the field already holds one the app does not recognise.
  const [typing, setTyping] = useState(!!value && !known);

  const pickQuantity = (q: string) => {
    setQuantity(q as Quantity | '');
    if (!q) {
      onChange(undefined);
      return;
    }
    // Move to the first unit of the new quantity rather than leaving the old
    // one in place, which would say "mass" above a unit of volume.
    const first = groups.find((g) => g.quantity === q)?.units[0];
    if (first) onChange(first.id);
  };

  const here: Unit[] = quantity ? (groups.find((g) => g.quantity === quantity)?.units ?? []) : [];
  const maybe = value && ambiguousSpelling(value) ? couldHaveMeant(value) : [];

  return (
    <div className="field">
      <span className="lbl">{label}</span>
      {typing ? (
        <>
          <input
            aria-label={`${label} typed out`}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value || undefined)}
            placeholder="e.g. mg/mL"
          />
          <span className="help">
            {known ? (
              <>
                The app knows this one: {known.name}. It can be converted.{' '}
                <button type="button" className="linkish" onClick={() => {
                  setQuantity(known.quantity);
                  setTyping(false);
                }}>
                  Pick it from the list instead
                </button>
              </>
            ) : maybe.length > 1 ? (
              <>
                <strong>Check the capital letters.</strong> &ldquo;{value}&rdquo; could be{' '}
                {maybe.map((u) => `${u.id} (${u.name})`).join(' or ')}. Written one of those exact
                ways, the app can convert it.
              </>
            ) : value ? (
              <>
                The app does not know this unit, so it will print it beside your numbers and never
                convert them. That is fine &mdash; nothing is broken by it.
              </>
            ) : (
              'Leave it empty if the number has no unit.'
            )}
          </span>
          <button type="button" className="ghost" onClick={() => setTyping(false)}>
            Choose from the list instead
          </button>
        </>
      ) : (
        <>
          <div className="row gap wrap">
            <select
              aria-label={`What ${label.toLowerCase()} measures`}
              value={quantity}
              onChange={(e) => pickQuantity(e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value="">No unit</option>
              {groups.map((g) => (
                <option key={g.quantity} value={g.quantity}>
                  {g.name}
                </option>
              ))}
            </select>
            {quantity && (
              <select
                aria-label={label}
                value={known?.id ?? ''}
                onChange={(e) => onChange(e.target.value || undefined)}
                style={{ width: 'auto' }}
              >
                {here.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.id} &mdash; {u.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <span className="help">
            {help ? `${help} ` : ''}
            {quantity
              ? 'Readings can be typed in any unit of this kind and the app will convert them.'
              : 'Pick what the number measures, then its unit.'}{' '}
            <button type="button" className="linkish" onClick={() => setTyping(true)}>
              Or type a unit that is not here
            </button>
          </span>
        </>
      )}
    </div>
  );
}
