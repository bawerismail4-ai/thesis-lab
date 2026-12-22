import { emptyMicro, isMicro } from '../calc/micro';
import { MicroForm, MicroSummary } from '../pages/Micro';
import type { FieldValue, Update } from '../core/types';

export function MicroField({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (v: Update<FieldValue>) => void;
}) {
  const v = isMicro(value) ? value : emptyMicro();
  return <MicroForm value={v} onChange={(next) => onChange(next as Update<FieldValue>)} />;
}

export function MicroDisplay({ value }: { value: unknown }) {
  if (!isMicro(value)) return null;
  return <MicroSummary value={value} />;
}
