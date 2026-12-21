// A step-by-step procedure: numbered steps, the settings that matter, and
// decision gates ("if the gel does not form at 32 °C, …"). Written by you
// from the literature; the app only keeps and numbers them.
//
// A step can also carry its own result boxes (a "capture"), so the reading is
// written down at the bench, under the step that produced it, and copied into
// the evaluation section it belongs to.

import type { FieldDef, FieldValue } from '../core/types';

/** The result boxes that sit under a step. */
export interface StepCapture {
  /** A short name for the reading, e.g. "Gelation time". */
  label: string;
  /**
   * The section the reading also belongs in, e.g. "eval-gel-time". Anything
   * written here is copied into a record of that section, so it shows up in
   * the section, on the dashboard and in the analysis as well as here.
   */
  into?: string;
  /** What a good reading looks like, shown above the boxes. */
  expect?: string;
  /** The boxes themselves. Their ids match the fields of the section above. */
  fields: FieldDef[];
}

/** One filled-in set of result boxes: one sample, one occasion. */
export interface StepReading {
  /** Which sample this is about, e.g. "F3". */
  sample: string;
  /** What was written in the boxes, keyed by field id. */
  values: Record<string, FieldValue>;
  /** The record it was copied into, in the section named by the capture. */
  recordId?: string;
  /** When it was last copied there. */
  at?: number;
}

export interface Step {
  /** What to do, in one line. */
  text: string;
  /** Settings, amounts, times – the detail that makes it repeatable. */
  detail?: string;
  /**
   * Everything to have in front of you before you start this step: the
   * glassware with its size, the equipment with its setting, the materials
   * with their amounts. One thing per line, so nothing has to be looked up.
   */
  needs?: string[];
  /** What to actually do, in order, with the amounts and the vessels named. */
  how?: string[];
  /** The mistake that is usually made here, or the hazard, and what it costs. */
  watch?: string;
  /** The trick that is not written in the paper. */
  tip?: string;
  /** Roughly how long this step takes, so the day can be planned. */
  time?: string;
  /** A critical step: small changes here change the result. */
  critical?: boolean;
  /** What must be true before going on, and what to do if it is not. */
  gate?: string;
  /** Ticked while you work through it. */
  done?: boolean;
  /** Result boxes for this step. */
  capture?: StepCapture;
  /** Times this step was done differently from what is written, and why. */
  deviations?: import('../core/deviations').Deviation[];
  /** What has been written in them, one entry per sample. */
  readings?: StepReading[];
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
      if (s.needs?.length) bits.push(`[need: ${s.needs.join('; ')}]`);
      if (s.how?.length) bits.push(`— ${s.how.join(' ')}`);
      if (s.detail?.trim()) bits.push(`— ${s.detail.trim()}`);
      if (s.critical) bits.push('[critical]');
      if (s.watch?.trim()) bits.push(`[watch out: ${s.watch.trim()}]`);
      if (s.tip?.trim()) bits.push(`[tip: ${s.tip.trim()}]`);
      if (s.gate?.trim()) bits.push(`[gate: ${s.gate.trim()}]`);
      // Deviations are searchable: the reason a reading is odd is often here.
      for (const d of s.deviations ?? []) {
        const extra = [d.sample?.trim() && `on ${d.sample.trim()}`, d.why?.trim() && `because ${d.why.trim()}`]
          .filter(Boolean)
          .join(' ');
        bits.push(`[done differently: ${d.text.trim()}${extra ? ` ${extra}` : ''}]`);
      }
      return bits.join(' ');
    })
    .join('\n');
}

/** Rows for a printed table: everything you would need at the bench. */
export function stepsRows(v?: StepsValue | null): string[][] {
  return usedSteps(v).map((s, i) => {
    const doing = [
      ...(s.how ?? []).map((h, k) => `${k + 1}. ${h}`),
      (s.detail ?? '').trim(),
      s.watch ? `Watch out: ${s.watch.trim()}` : '',
      s.tip ? `Tip: ${s.tip.trim()}` : '',
    ].filter(Boolean);
    const head = [s.text.trim() + (s.critical ? ' (critical)' : ''), s.time ? `Takes ${s.time.trim()}` : ''].filter(
      Boolean,
    );
    return [
      String(i + 1),
      head.join('\n'),
      [(s.needs ?? []).map((n) => `\u2022 ${n}`).join('\n'), doing.join('\n')].filter(Boolean).join('\n\n'),
      (s.gate ?? '').trim(),
    ];
  });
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

// ---------- result boxes ----------

/** The steps that carry result boxes. */
export function captureSteps(v?: StepsValue | null): { step: number; capture: StepCapture; readings: StepReading[] }[] {
  return usedSteps(v)
    .map((s, i) => ({ step: i + 1, capture: s.capture, readings: readingsOf(s) }))
    .filter((x): x is { step: number; capture: StepCapture; readings: StepReading[] } => !!x.capture);
}

const filled = (x: FieldValue): boolean => {
  if (x === null || x === undefined || x === '' || x === false) return false;
  if (Array.isArray(x)) return x.length > 0;
  return true;
};

/** Readings with something written in them. */
export function readingsOf(step: Step): StepReading[] {
  return (step.readings ?? []).filter(
    (r) => (r.sample ?? '').trim() !== '' || Object.values(r.values ?? {}).some(filled),
  );
}

export const emptyReading = (): StepReading => ({ sample: '', values: {} });

/** How many results have been written down across the whole procedure. */
export function readingCount(v?: StepsValue | null): number {
  return captureSteps(v).reduce((n, c) => n + c.readings.length, 0);
}

/** Steps that ask for a result and have none yet. */
export function missingReadings(v?: StepsValue | null): number[] {
  return captureSteps(v)
    .filter((c) => c.readings.length === 0)
    .map((c) => c.step);
}

/** One line for a reading, e.g. "F3 — Gelation time 12, 13, 11 s". */
export function readingText(capture: StepCapture, r: StepReading, format: (f: FieldDef, v: FieldValue) => string): string {
  const bits = capture.fields
    .filter((f) => filled(r.values[f.id]))
    .map((f) => `${f.label} ${format(f, r.values[f.id])}`);
  const head = (r.sample ?? '').trim();
  return [head, bits.join('; ')].filter(Boolean).join(' \u2014 ');
}
