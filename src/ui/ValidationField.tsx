import {
  emptyValidation,
  isValidation,
  reportFor,
  type ValidationValue,
} from '../calc/validation';
import { calibration } from '../calc/tests';
import { ValidationForm, ValidationSummary } from '../pages/Validation';

/**
 * A validation kept on an entry, rather than in a calculator that forgets.
 *
 * The same form the calculator uses is reused here, so there is one screen to
 * maintain and no chance of the saved version falling behind the loose one.
 */
export function ValidationField({
  value,
  onChange,
  editable,
}: {
  value: unknown;
  onChange: (v: ValidationValue) => void;
  editable: boolean;
}) {
  const v = isValidation(value) ? value : emptyValidation();
  if (!editable) return <ValidationDisplay value={v} />;
  return <ValidationForm value={v} onChange={onChange} />;
}

export function ValidationDisplay({ value }: { value: unknown }) {
  if (!isValidation(value)) return null;
  const report = reportFor(value, calibration);
  return <ValidationSummary value={value} report={report} />;
}
