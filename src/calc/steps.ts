// A step-by-step procedure: numbered steps, the settings that matter, and
// decision gates ("if the gel does not form at 32 °C, …"). Written by you
// from the literature; the app only keeps and numbers them.

export interface Step {
  /** What to do. */
  text: string;
  /** Settings, amounts, times – the detail that makes it repeatable. */
  detail?: string;
  /** A critical step: small changes here change the result. */
  critical?: boolean;
  /** What must be true before going on, and what to do if it is not. */
  gate?: string;
  /** Ticked while you work through the procedure. */
  done?: boolean;
}

export interface StepsValue {
  type: 'steps';
  rows: Step[];
}

export const emptySteps = (): StepsValue => ({ type: 'steps', rows: [{ text: '' }] });

export function isSteps(v: unknown): v is StepsValue {
  return !!v && typeof v === 'object' && (v as StepsValue).type === 'steps' && Array.isArray((v as StepsValue).rows);
}

/** Steps that have something written in them. */
export function usedSteps(v?: StepsValue | null): Step[] {
  return (v?.rows ?? []).filter((s) => (s.text ?? '').trim() !== '');
}

export function stepsProgress(v?: StepsValue | null): { done: number; total: number; percent: number } {
  const rows = usedSteps(v);
  const done = rows.filter((s) => s.done).length;
  return { done, total: rows.length, percent: rows.length ? (done / rows.length) * 100 : 0 };
}

export function criticalSteps(v?: StepsValue | null): number {
  return usedSteps(v).filter((s) => s.critical).length;
}

export function gates(v?: StepsValue | null): { step: number; gate: string }[] {
  return usedSteps(v)
    .map((s, i) => ({ step: i + 1, gate: (s.gate ?? '').trim() }))
    .filter((g) => g.gate !== '');
}

/** One line per step, e.g. "3. Add HPMC K4M — 0.6 % w/w, stirred 15 min". */
export function stepsText(v?: StepsValue | null): string {
  return usedSteps(v)
    .map((s, i) => {
      const bits = [`${i + 1}. ${s.text.trim()}`];
      if (s.detail?.trim()) bits.push(`— ${s.detail.trim()}`);
      if (s.critical) bits.push('[critical]');
      if (s.gate?.trim()) bits.push(`[gate: ${s.gate.trim()}]`);
      return bits.join(' ');
    })
    .join('\n');
}

/** Rows for a printed table. */
export function stepsRows(v?: StepsValue | null): string[][] {
  return usedSteps(v).map((s, i) => [
    String(i + 1),
    s.text.trim() + (s.critical ? ' (critical)' : ''),
    (s.detail ?? '').trim(),
    (s.gate ?? '').trim(),
  ]);
}

/** Turns pasted text (one step per line) into steps. */
export function stepsFromText(text: string): StepsValue {
  const rows = text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean)
    .map((text) => ({ text }));
  return { type: 'steps', rows: rows.length ? rows : [{ text: '' }] };
}
