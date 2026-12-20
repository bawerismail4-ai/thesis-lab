// A batch composition: ingredients with amounts, turned into % w/w (or % w/v).

export interface CompositionRow {
  name: string;
  role?: string;
  amount: number | null;
}

export interface CompositionValue {
  unit: string; // the unit the amounts are written in (g, mL, mg…)
  total: number | null; // batch size; empty means "add up the rows"
  rows: CompositionRow[];
}

export function emptyComposition(unit = 'g'): CompositionValue {
  return { unit, total: null, rows: [{ name: '', role: '', amount: null }] };
}

export function isComposition(v: unknown): v is CompositionValue {
  if (!v || typeof v !== 'object') return false;
  // Steps, quality targets and the risk assessment also hold a `rows` array,
  // and each of those marks itself with a `type`. A composition never has one,
  // so anything tagged is somebody else's value.
  if ('type' in (v as object) && (v as { type?: unknown }).type !== 'composition') return false;
  return 'rows' in (v as object) && Array.isArray((v as CompositionValue).rows);
}

/** Rows that have a name or an amount. */
export function usedRows(c: CompositionValue | undefined): CompositionRow[] {
  return (c?.rows ?? []).filter((r) => r.name.trim() !== '' || (typeof r.amount === 'number' && Number.isFinite(r.amount)));
}

export function sumAmounts(c: CompositionValue | undefined): number {
  return usedRows(c).reduce((s, r) => s + (typeof r.amount === 'number' && Number.isFinite(r.amount) ? r.amount : 0), 0);
}

/** The batch size used for percentages: the stated total, or the sum of the rows. */
export function batchSize(c: CompositionValue | undefined): number {
  if (c && typeof c.total === 'number' && Number.isFinite(c.total) && c.total > 0) return c.total;
  return sumAmounts(c);
}

/** Percentage of each row against the batch size. */
export function percentOf(row: CompositionRow, c: CompositionValue | undefined): number | null {
  const total = batchSize(c);
  if (!total || typeof row.amount !== 'number' || !Number.isFinite(row.amount)) return null;
  return (row.amount / total) * 100;
}

/** How much is unaccounted for (e.g. "water, to 100 g"). */
export function remainder(c: CompositionValue | undefined): number | null {
  if (!c || typeof c.total !== 'number' || !Number.isFinite(c.total) || c.total <= 0) return null;
  return c.total - sumAmounts(c);
}

/** Scale a whole composition to a new batch size, keeping the proportions. */
export function scaleComposition(c: CompositionValue, newTotal: number): CompositionValue {
  const old = batchSize(c);
  if (!old || newTotal <= 0) return c;
  const f = newTotal / old;
  return {
    ...c,
    total: newTotal,
    rows: c.rows.map((r) => ({ ...r, amount: typeof r.amount === 'number' && Number.isFinite(r.amount) ? r.amount * f : r.amount })),
  };
}

export function compositionText(c: CompositionValue | undefined): string {
  return usedRows(c)
    .map((r) => {
      const p = percentOf(r, c);
      const amt = typeof r.amount === 'number' ? `${r.amount} ${c?.unit ?? ''}`.trim() : '';
      const pct = p === null ? '' : ` (${p.toFixed(2)} %)`;
      return [r.name, r.role ? `[${r.role}]` : '', amt + pct].filter(Boolean).join(' ');
    })
    .join('; ');
}
