/**
 * Carrying the survivors of the decision gate into the formulation batches.
 *
 * The gate decides which candidate formulations are worth taking into the
 * design of experiments. Until now that decision stopped there: you read it
 * off the screen and then typed the batch out again by hand, which is how a
 * composition quietly changes between one chapter and the next.
 *
 * Two rules govern this file, and they are the same two the gate itself
 * obeys:
 *
 *  - NO VERDICT IS READ FROM STORAGE. The gate stores none. Every decision
 *    here is recomputed from the limits and the measurements at the moment
 *    you look, so a candidate that stops passing stops being offered.
 *
 *  - NOTHING IS CREATED BEHIND YOUR BACK. This file only ever reports what
 *    could be carried and, when asked, carries exactly what was ticked. A
 *    candidate already in the batches is reported as already there rather
 *    than added twice.
 */

import { gateOutcome, isGate, type Decision } from '../calc/gate';
import { newId } from './id';
import { recordTitle } from './records';
import type { Rec } from './types';
import type { Vault } from './vault';

/** The section the gate records live in. */
export const GATE_SECTION_ID = 'pre-gate';
/** The section the batches live in. */
export const BATCH_SECTION_ID = 'batches';

/** Decisions that are worth making a batch of. */
const CARRYING: Decision[] = ['carry', 'conditional'];

export interface Candidate {
  /** The gate record it came from. */
  recordId: string;
  /** What the formulation is called, as the gate record titles it. */
  name: string;
  /** Recomputed now, never read from storage. */
  decision: Decision;
  /** The composition as the gate record holds it, if it holds one. */
  composition?: unknown;
  /** Why it is conditional, where the gate record says so. */
  condition?: string;
  /** How many of its attributes were judged, for the line on screen. */
  judged: number;
  failed: number;
  /** Is a batch with this name already in the notebook? */
  alreadyThere: boolean;
}

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;

/** Batch codes already in the notebook, lower-cased for comparison. */
function existingCodes(v: Vault): Set<string> {
  const schema = v.schema(BATCH_SECTION_ID);
  const out = new Set<string>();
  if (!schema) return out;
  for (const r of v.list(BATCH_SECTION_ID)) {
    const code = text(r.data[schema.titleField ?? 'code']);
    if (code) out.add(code.toLowerCase());
    const from = text(r.data.fromGate);
    if (from) out.add(from.toLowerCase());
  }
  return out;
}

/**
 * Every candidate the gate has judged, with its decision worked out again
 * now. Candidates that did not carry are returned too, with their decision,
 * so the screen can say what happened to them rather than silently hiding
 * work that was done.
 */
export function candidates(v: Vault): Candidate[] {
  const schema = v.schema(GATE_SECTION_ID);
  if (!schema) return [];
  const gateField = schema.fields.find((f) => f.type === 'gate');
  if (!gateField) return [];
  const compField = schema.fields.find((f) => f.type === 'composition');
  const codes = existingCodes(v);

  const out: Candidate[] = [];
  for (const r of v.list(GATE_SECTION_ID)) {
    const gv = r.data[gateField.id];
    if (!isGate(gv)) continue;
    const o = gateOutcome(gv);
    const name = recordTitle(r, schema) || 'Unnamed formulation';
    out.push({
      recordId: r.id,
      name,
      decision: o.decision,
      composition: compField ? r.data[compField.id] : undefined,
      condition: text(r.data.conditionReason),
      judged: o.checks.filter((c) => c.verdict !== 'unknown').length,
      failed: o.checks.filter((c) => c.verdict === 'fail').length,
      alreadyThere: codes.has(name.toLowerCase()),
    });
  }
  return out;
}

/** Just the ones worth making, and not yet made. */
export function readyToCarry(v: Vault): Candidate[] {
  return candidates(v).filter((c) => CARRYING.includes(c.decision) && !c.alreadyThere);
}

export const carriesForward = (d: Decision): boolean => CARRYING.includes(d);

/**
 * Make a batch record for each candidate given.
 *
 * The composition comes across as it stands, because retyping a composition
 * is exactly where a formulation drifts. `fromGate` records which gate
 * record it came from, so the batch can always be traced back, and so that
 * carrying twice does not make a second copy.
 */
export async function carry(v: Vault, picks: Candidate[]): Promise<number> {
  const schema = v.schema(BATCH_SECTION_ID);
  if (!schema || !picks.length) return 0;
  const titleField = schema.titleField ?? 'code';
  const comp = schema.fields.find((f) => f.type === 'composition');
  const ops = picks.map((c) => {
    const data: Rec['data'] = {
      [titleField]: c.name,
      fromGate: c.name,
      status: 'Planned',
      purpose:
        c.decision === 'conditional'
          ? `Carried from the decision gate on condition. ${c.condition ?? 'The condition is on the gate record.'}`
          : 'Carried from the decision gate.',
    };
    if (comp && c.composition !== undefined) data[comp.id] = c.composition as never;
    return { put: { id: newId(), col: BATCH_SECTION_ID, createdAt: Date.now(), updatedAt: Date.now(), data } };
  });
  await v.apply(ops, `${picks.length} formulation${picks.length === 1 ? '' : 's'} carried from the decision gate`);
  return picks.length;
}
