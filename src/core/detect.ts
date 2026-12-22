import type { FieldDef, SectionSchema } from './types';
import type { Vault } from './vault';

// The tools (citations, expiry alerts, figure lists) work out which of your
// sections they apply to by looking at the fields, so they keep working after
// you rename or add sections.

const has = (s: SectionSchema, ...ids: string[]) => ids.some((id) => s.fields.some((f) => f.id === id));
const labelled = (s: SectionSchema, re: RegExp, type?: FieldDef['type']) =>
  s.fields.find((f) => re.test(f.label.toLowerCase()) && (!type || f.type === type));

/** Sections that look like a reference library. */
export function referenceSections(v: Vault): SectionSchema[] {
  return v.schemas().filter((s) => has(s, 'authors', 'journal', 'doi') || (labelled(s, /author/) && labelled(s, /title/)));
}

/** Sections that look like an inventory, together with their expiry field. */
export function inventorySections(v: Vault): { schema: SectionSchema; expiry: FieldDef }[] {
  const out: { schema: SectionSchema; expiry: FieldDef }[] = [];
  for (const s of v.schemas()) {
    const expiry = s.fields.find((f) => f.id === 'expiry' && f.type === 'date') ?? labelled(s, /expir|use by|best before/, 'date');
    if (expiry) out.push({ schema: s, expiry });
  }
  return out;
}

/** Sections that look like thesis chapters, with their figure and table fields. */
export function writingSections(v: Vault): { schema: SectionSchema; figures?: FieldDef; tables?: FieldDef }[] {
  const out: { schema: SectionSchema; figures?: FieldDef; tables?: FieldDef }[] = [];
  for (const s of v.schemas()) {
    const figures = s.fields.find((f) => f.id === 'figures') ?? labelled(s, /figure/, 'longtext');
    const tables = s.fields.find((f) => f.id === 'tables') ?? labelled(s, /table/, 'longtext');
    if (figures || tables) out.push({ schema: s, figures, tables });
  }
  return out;
}

/** Days from today until a date (negative when it has passed). */
export function daysUntil(iso: string, now = new Date()): number {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(d.getTime())) return NaN;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

/** Sections that hold quality targets (a "criteria" field). */
export function criteriaSections(v: Vault): { schema: SectionSchema; field: FieldDef }[] {
  const out: { schema: SectionSchema; field: FieldDef }[] = [];
  for (const s of v.schemas()) {
    const field = s.fields.find((f) => f.type === 'criteria');
    if (field) out.push({ schema: s, field });
  }
  return out;
}

/** Sections that hold a scored risk assessment (a "risk" field). */
export function riskSections(v: Vault): { schema: SectionSchema; field: FieldDef }[] {
  const out: { schema: SectionSchema; field: FieldDef }[] = [];
  for (const s of v.schemas()) {
    const field = s.fields.find((f) => f.type === 'risk');
    if (field) out.push({ schema: s, field });
  }
  return out;
}

/**
 * Every screening table in the notebook: a section can hold more than one, so
 * each field is listed separately rather than only the first.
 */
export function screeningSections(v: Vault): { schema: SectionSchema; fields: FieldDef[] }[] {
  const out: { schema: SectionSchema; fields: FieldDef[] }[] = [];
  for (const s of v.schemas()) {
    const fields = s.fields.filter((f) => f.type === 'screening');
    if (fields.length) out.push({ schema: s, fields });
  }
  return out;
}

/** Sections that hold step-by-step procedures. */
export function procedureSections(v: Vault): { schema: SectionSchema; field: FieldDef }[] {
  const out: { schema: SectionSchema; field: FieldDef }[] = [];
  for (const s of v.schemas()) {
    const field = s.fields.find((f) => f.type === 'steps');
    if (field) out.push({ schema: s, field });
  }
  return out;
}

/** The conversation-with-supervisor section: its own id, or any section with a “Supervisor” choice. */
export function chatSectionId(v: Vault): string | undefined {
  const all = v.schemas();
  return (
    all.find((s) => s.id === 'supervisor') ??
    all.find((s) => s.fields.some((f) => f.type === 'select' && (f.options ?? []).includes('Supervisor')))
  )?.id;
}
