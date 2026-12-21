// "Draft" and "Verified".
//
// A reference typed from a reading list, or a procedure copied from a paper,
// is a draft until somebody has sat down with the paper itself and checked it.
// Most of what goes wrong in a thesis bibliography goes wrong here: a year
// off by one, a volume from the wrong issue, a method quoted at second hand
// from a review that quoted it wrong.
//
// So the app keeps, beside each reference and each procedure, whether it is
// still a draft or has been checked — and will not let it be called verified
// until the ticks have actually been ticked. If the entry is edited
// afterwards, the verification lapses, because it is no longer the thing that
// was checked.

import { procedureSections, referenceSections } from './detect';
import { recordTitle } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

/** Where the verification is kept inside a record. */
export const VERIFY_KEY = '_verified';

export type VerifyKind = 'reference' | 'procedure';

export interface Verification {
  state: 'draft' | 'verified';
  /** When it was verified. */
  at?: number;
  /** Which of the checks were ticked. */
  ticks?: string[];
  /** Anything worth saying: the page it was checked against, a doubt. */
  note?: string;
  /**
   * A fingerprint of the entry as it stood when it was verified. If the entry
   * is edited afterwards this no longer matches, and the verification lapses.
   */
  fingerprint?: string;
}

export interface Checkpoint {
  id: string;
  text: string;
}

/** What must be true before a reference may be called verified. */
export const REFERENCE_CHECKS: Checkpoint[] = [
  {
    id: 'opened',
    text: 'I have opened the paper itself (not an abstract, not a citation of it in another paper).',
  },
  {
    id: 'details',
    text: 'The authors, year, title, journal, volume, issue and pages match the paper exactly.',
  },
  {
    id: 'doi',
    text: 'The DOI or link opens this same paper.',
  },
  {
    id: 'claim',
    text: 'What I have written that this paper says is actually what it says, on the page I noted.',
  },
];

/** What must be true before a procedure may be called verified. */
export const PROCEDURE_CHECKS: Checkpoint[] = [
  {
    id: 'source',
    text: 'Every step that came from a paper names that paper, and I have read it.',
  },
  {
    id: 'numbers',
    text: 'The amounts, temperatures, speeds and times match the source, in the same units.',
  },
  {
    id: 'bench',
    text: 'I have worked through it at the bench at least once, and it is written as it was actually done.',
  },
  {
    id: 'gaps',
    text: 'Nothing is left as “see the paper”: someone else could follow it without the paper.',
  },
];

export function checksFor(kind: VerifyKind): Checkpoint[] {
  return kind === 'reference' ? REFERENCE_CHECKS : PROCEDURE_CHECKS;
}

/** Sections whose entries can be verified, and which kind of check they take. */
export function verifiableSections(v: Vault): { schema: SectionSchema; kind: VerifyKind }[] {
  const out: { schema: SectionSchema; kind: VerifyKind }[] = [];
  const seen = new Set<string>();
  for (const schema of referenceSections(v)) {
    out.push({ schema, kind: 'reference' });
    seen.add(schema.id);
  }
  for (const { schema } of procedureSections(v)) {
    if (seen.has(schema.id)) continue;
    out.push({ schema, kind: 'procedure' });
    seen.add(schema.id);
  }
  // The starter "Methods & protocols" section keeps its steps as plain text,
  // so the steps-field test above misses it. A method written there still
  // came out of a paper and still needs checking.
  for (const schema of v.schemas()) {
    if (seen.has(schema.id)) continue;
    if (schema.id !== 'methods' && schema.id !== 'procedures') continue;
    out.push({ schema, kind: 'procedure' });
    seen.add(schema.id);
  }
  return out;
}

export function kindOfSection(v: Vault, col: string): VerifyKind | null {
  return verifiableSections(v).find((s) => s.schema.id === col)?.kind ?? null;
}

/**
 * A cheap fingerprint of what the entry says, leaving the verification itself
 * out. It only has to notice an edit; the tamper-evident ledger is what
 * notices interference.
 */
export function contentFingerprint(rec: Rec): string {
  const { [VERIFY_KEY]: _ignored, ...rest } = rec.data;
  const text = JSON.stringify(
    Object.keys(rest)
      .sort()
      .map((k) => [k, rest[k]]),
  );
  // FNV-1a, 32-bit.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function verificationOf(rec: Rec): Verification {
  const v = rec.data[VERIFY_KEY] as unknown as Verification | undefined;
  return v && typeof v === 'object' && (v.state === 'verified' || v.state === 'draft') ? v : { state: 'draft' };
}

export type Status = 'draft' | 'verified' | 'lapsed';

/**
 * Draft, verified, or lapsed — verified once, then edited, so what was
 * checked is not what is there now.
 */
export function statusOf(rec: Rec): Status {
  const v = verificationOf(rec);
  if (v.state !== 'verified') return 'draft';
  if (v.fingerprint && v.fingerprint !== contentFingerprint(rec)) return 'lapsed';
  return 'verified';
}

export const STATUS_WORDS: Record<Status, string> = {
  draft: 'Draft',
  verified: 'Verified',
  lapsed: 'Changed since it was verified',
};

/** Builds the verification to store, refusing one whose ticks are not all ticked. */
export function makeVerification(
  kind: VerifyKind,
  rec: Rec,
  ticks: string[],
  note: string | undefined,
  now = Date.now(),
): Verification | null {
  const needed = checksFor(kind).map((c) => c.id);
  if (!needed.every((id) => ticks.includes(id))) return null;
  return { state: 'verified', at: now, ticks: [...needed], note: note?.trim() || undefined, fingerprint: contentFingerprint(rec) };
}

export const asDraft = (): Verification => ({ state: 'draft' });

/** One section's standing. */
export interface Standing {
  rec: Rec;
  title: string;
  status: Status;
}

export interface SectionStanding {
  schema: SectionSchema;
  kind: VerifyKind;
  total: number;
  verified: number;
  lapsed: number;
  draft: number;
  /** Every entry of the section, with where it stands. */
  rows: Standing[];
  /** The entries still needing attention, worst first. */
  outstanding: Standing[];
}

export function standing(v: Vault): SectionStanding[] {
  const out: SectionStanding[] = [];
  for (const { schema, kind } of verifiableSections(v)) {
    const recs = v.list(schema.id);
    const rows = recs.map((rec) => ({ rec, title: recordTitle(rec, schema), status: statusOf(rec) }));
    out.push({
      schema,
      kind,
      rows,
      total: rows.length,
      verified: rows.filter((r) => r.status === 'verified').length,
      lapsed: rows.filter((r) => r.status === 'lapsed').length,
      draft: rows.filter((r) => r.status === 'draft').length,
      // Lapsed first: something that was checked and then changed is the most
      // likely to be quietly wrong.
      outstanding: rows
        .filter((r) => r.status !== 'verified')
        .sort((a, b) => (a.status === b.status ? a.title.localeCompare(b.title) : a.status === 'lapsed' ? -1 : 1)),
    });
  }
  return out;
}

export interface Totals {
  total: number;
  verified: number;
  lapsed: number;
  draft: number;
  percent: number;
}

export function totals(list: SectionStanding[]): Totals {
  const t = list.reduce(
    (a, s) => ({
      total: a.total + s.total,
      verified: a.verified + s.verified,
      lapsed: a.lapsed + s.lapsed,
      draft: a.draft + s.draft,
    }),
    { total: 0, verified: 0, lapsed: 0, draft: 0 },
  );
  return { ...t, percent: t.total ? Math.round((t.verified / t.total) * 100) : 0 };
}

/** One plain sentence about where the checking stands. */
export function standingText(t: Totals): string {
  if (t.total === 0) return 'There are no references or procedures to check yet.';
  if (t.verified === t.total) {
    return t.total === 1
      ? 'The one reference or procedure here has been checked against its source.'
      : `All ${t.total} references and procedures have been checked against their sources.`;
  }
  const bits = [`${t.verified} of ${t.total} checked`];
  if (t.draft) bits.push(`${t.draft} still a draft`);
  if (t.lapsed) bits.push(`${t.lapsed} changed since being checked`);
  return bits.join(', ') + '.';
}

/** Rows for the printed checklist: what is still unverified. */
export function outstandingRows(list: SectionStanding[]): string[][] {
  const rows: string[][] = [];
  for (const s of list) {
    for (const o of s.outstanding) {
      rows.push([s.schema.name, o.title, STATUS_WORDS[o.status]]);
    }
  }
  return rows;
}

/** Rows for the printed table of what has been checked, and against what. */
export function verifiedRows(list: SectionStanding[], dateOf: (ms: number) => string): string[][] {
  const rows: string[][] = [];
  for (const s of list) {
    for (const r of s.rows) {
      if (r.status !== 'verified') continue;
      const v = verificationOf(r.rec);
      rows.push([s.schema.name, r.title, v.at ? dateOf(v.at) : '-', v.note ?? '']);
    }
  }
  return rows;
}
