// Sorting a list of entries: the choices are worked out from the section's own
// fields, so a section you invented yourself gets the same sorting as the
// ready-made ones, with no code.
//
// Reference lists get a little extra: "Authors" sorts on the first author's
// family name rather than on whatever happens to be typed first, so
// "Alshraim, A." and "van der Berg, H." land where a bibliography puts them.

import { parseAuthors } from '../calc/citations';
import { numericValue, recordTitle, valueText } from './records';
import type { FieldDef, Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export type SortKind = 'title' | 'text' | 'number' | 'date' | 'select' | 'authors' | 'edited' | 'added' | 'attachments';

export interface SortOption {
  /** Stable id, saved in the address bar so a sorted list can be shared or reloaded. */
  id: string;
  label: string;
  kind: SortKind;
  /** The field it reads, where it reads one. */
  fieldId?: string;
  /** Which way round "A → Z" and "Z → A" read for this kind. */
  ascLabel: string;
  descLabel: string;
  /** Lists of this kind normally start at the far end: newest first, for example. */
  defaultDescending: boolean;
}

const AUTHOR_RE = /author|by\b/i;

/** Does this field hold a list of authors? */
export function isAuthorField(f: FieldDef): boolean {
  return (f.type === 'text' || f.type === 'longtext') && (f.id === 'authors' || AUTHOR_RE.test(f.label));
}

/**
 * The ways this section can be sorted, in the order they are offered.
 * The first one is the default.
 */
export function sortOptions(schema: SectionSchema): SortOption[] {
  const out: SortOption[] = [];
  const seen = new Set<string>();
  const push = (o: SortOption) => {
    if (seen.has(o.id)) return;
    seen.add(o.id);
    out.push(o);
  };

  // Newest first, which is what every list did before there was a choice.
  const dateField = schema.fields.find((f) => f.id === schema.dateField);
  if (dateField) {
    push({
      id: `f:${dateField.id}`,
      label: dateField.label,
      kind: dateField.type === 'number' ? 'number' : 'date',
      fieldId: dateField.id,
      ascLabel: dateField.type === 'number' ? 'lowest first' : 'oldest first',
      descLabel: dateField.type === 'number' ? 'highest first' : 'newest first',
      defaultDescending: true,
    });
  }

  const titleField = schema.fields.find((f) => f.id === schema.titleField);
  push({
    id: 'title',
    label: titleField?.label ?? 'Title',
    kind: 'title',
    fieldId: schema.titleField,
    ascLabel: 'A → Z',
    descLabel: 'Z → A',
    defaultDescending: false,
  });

  for (const f of schema.fields) {
    if (f.id === schema.titleField || f.id === schema.dateField) continue;
    if (isAuthorField(f)) {
      push({
        id: `f:${f.id}`,
        label: f.label,
        kind: 'authors',
        fieldId: f.id,
        ascLabel: 'A → Z by family name',
        descLabel: 'Z → A by family name',
        defaultDescending: false,
      });
      continue;
    }
    if (f.type === 'date') {
      push({
        id: `f:${f.id}`,
        label: f.label,
        kind: 'date',
        fieldId: f.id,
        ascLabel: 'oldest first',
        descLabel: 'newest first',
        defaultDescending: true,
      });
      continue;
    }
    if (f.type === 'number' || f.type === 'replicates') {
      push({
        id: `f:${f.id}`,
        label: f.unit ? `${f.label} (${f.unit})` : f.label,
        kind: 'number',
        fieldId: f.id,
        ascLabel: 'lowest first',
        descLabel: 'highest first',
        defaultDescending: false,
      });
      continue;
    }
    if (f.type === 'select') {
      push({
        id: `f:${f.id}`,
        label: f.label,
        kind: 'select',
        fieldId: f.id,
        ascLabel: 'in the order of the list',
        descLabel: 'reversed',
        defaultDescending: false,
      });
      continue;
    }
    if (f.type === 'text' || f.type === 'url') {
      push({
        id: `f:${f.id}`,
        label: f.label,
        kind: 'text',
        fieldId: f.id,
        ascLabel: 'A → Z',
        descLabel: 'Z → A',
        defaultDescending: false,
      });
      continue;
    }
    if (f.type === 'files' || f.type === 'photos') {
      push({
        id: `f:${f.id}`,
        label: f.label,
        kind: 'attachments',
        fieldId: f.id,
        ascLabel: 'fewest first',
        descLabel: 'most first',
        defaultDescending: true,
      });
    }
  }

  push({
    id: 'edited',
    label: 'Last edited',
    kind: 'edited',
    ascLabel: 'oldest first',
    descLabel: 'most recent first',
    defaultDescending: true,
  });
  push({
    id: 'added',
    label: 'When it was added',
    kind: 'added',
    ascLabel: 'oldest first',
    descLabel: 'newest first',
    defaultDescending: true,
  });

  return out;
}

export function findSortOption(schema: SectionSchema, id?: string | null): SortOption {
  const all = sortOptions(schema);
  return all.find((o) => o.id === id) ?? all[0];
}

/** The family name of the first author, lower-cased, for sorting. */
export function firstAuthorKey(raw: unknown): string {
  const authors = parseAuthors(typeof raw === 'string' ? raw : undefined);
  if (!authors.length) return '';
  const first = authors[0];
  // "van der Berg" sorts under V in most styles, so keep the particle.
  return `${first.surname} ${first.initials}`.trim().toLowerCase();
}

/**
 * A value to sort by. Numbers sort as numbers, text as text; entries with
 * nothing in that field always go last, whichever direction is chosen, so a
 * blank never pretends to be the smallest value.
 */
function sortKey(rec: Rec, option: SortOption, schema: SectionSchema, v?: Vault): { blank: boolean; n?: number; s?: string } {
  switch (option.kind) {
    case 'title': {
      const t = recordTitle(rec, schema);
      return { blank: t === 'Untitled', s: t.toLowerCase() };
    }
    case 'edited':
      return { blank: false, n: rec.updatedAt };
    case 'added':
      return { blank: false, n: rec.createdAt };
    default:
      break;
  }
  const field = schema.fields.find((f) => f.id === option.fieldId);
  if (!field) return { blank: true };
  const raw = rec.data[field.id];
  if (option.kind === 'authors') {
    const key = firstAuthorKey(raw);
    return { blank: key === '', s: key };
  }
  if (option.kind === 'attachments') {
    const n = Array.isArray(raw) ? raw.length : 0;
    return { blank: n === 0, n };
  }
  if (option.kind === 'number') {
    const n = numericValue(field, raw);
    return n == null ? { blank: true } : { blank: false, n };
  }
  if (option.kind === 'select') {
    const t = String(raw ?? '').trim();
    if (!t) return { blank: true };
    const i = (field.options ?? []).indexOf(t);
    // Keep the order the list is written in; anything unknown goes after it.
    return { blank: false, n: i === -1 ? (field.options?.length ?? 0) : i, s: t.toLowerCase() };
  }
  if (option.kind === 'date') {
    const t = String(raw ?? '').trim();
    return t ? { blank: false, s: t } : { blank: true };
  }
  const t = valueText(field, raw, v).trim();
  return t ? { blank: false, s: t.toLowerCase() } : { blank: true };
}

/**
 * Sort a list. `descending` reverses it; entries with nothing in the chosen
 * field stay at the bottom either way, and anything still tied falls back to
 * the title so the order never jumps about between redraws.
 */
export function sortBy(
  recs: readonly Rec[],
  schema: SectionSchema,
  option: SortOption,
  descending: boolean,
  v?: Vault,
): Rec[] {
  const keyed = recs.map((rec) => ({ rec, key: sortKey(rec, option, schema, v), title: recordTitle(rec, schema).toLowerCase() }));
  const dir = descending ? -1 : 1;
  keyed.sort((a, b) => {
    if (a.key.blank !== b.key.blank) return a.key.blank ? 1 : -1;
    if (!a.key.blank) {
      if (a.key.n !== undefined && b.key.n !== undefined && a.key.n !== b.key.n) return (a.key.n - b.key.n) * dir;
      if (a.key.s !== undefined && b.key.s !== undefined) {
        const c = a.key.s.localeCompare(b.key.s, undefined, { numeric: true, sensitivity: 'base' });
        if (c !== 0) return c * dir;
      }
    }
    return a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' }) || a.rec.createdAt - b.rec.createdAt;
  });
  return keyed.map((k) => k.rec);
}

/** How many entries have nothing in the field being sorted on. */
export function blankCount(recs: readonly Rec[], schema: SectionSchema, option: SortOption, v?: Vault): number {
  return recs.filter((r) => sortKey(r, option, schema, v).blank).length;
}
