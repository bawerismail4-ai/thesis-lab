import { emptyCharacterisation, isCharacterisation } from '../calc/characterisation';
import { CharacterisationForm, CharacterisationSummary } from '../pages/Characterisation';
import type { FieldValue, Update } from '../core/types';

export function CharacterisationField({ value, onChange }: { value: unknown; onChange: (v: Update<FieldValue>) => void }) {
  const v = isCharacterisation(value) ? value : emptyCharacterisation('uv');
  return <CharacterisationForm value={v} onChange={(next) => onChange(next as Update<FieldValue>)} />;
}

export function CharacterisationDisplay({ value }: { value: unknown }) {
  if (!isCharacterisation(value)) return null;
  return <CharacterisationSummary value={value} />;
}
