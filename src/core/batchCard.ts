// One batch on one page, the way a certificate of analysis is laid out.
//
// WHY THIS EXISTS
// The batch flow board answers "where is everything?" at a glance. It does
// not answer the question a supervisor, an examiner or a co-author actually
// asks, which is "tell me about F7": what went into it, what came out, what
// it was judged against, and who says so. That is one page, and this builds
// it from records that already exist.
//
// WHAT IT IS NOT
// It is not a certificate of analysis. A real CoA is issued by a laboratory
// taking responsibility for a released product. This is a student's record
// of a batch, laid out in the same order because that order is the clearest
// one anybody has found. The page says so in those words, because a document
// that looks official and is not is worse than one that looks plain.
//
// THE RULE, AGAIN
// Every line is a value somebody recorded or a criterion somebody wrote with
// a source. Nothing is averaged in from elsewhere, nothing is filled in by
// pattern, and a missing measurement is shown as missing.

import { ruleText } from '../calc/qbd';
import { batchSectionId, followBatches, stagesIn, type BatchFlow, type StageDef } from './flow';
import { isEmpty } from './records';
import type { FieldValue, Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export interface CardLine {
  label: string;
  value: string;
  unit?: string;
}

export interface CardResult {
  stage: string;
  attribute: string;
  mustBe: string;
  found: string;
  source: string;
  /** 'pass' | 'fail' | 'unknown', and whether the criterion may block. */
  verdict: string;
  enforced: boolean;
}

export interface BatchCard {
  batchId: string;
  label: string;
  /** The section the batch itself was written in. */
  madeIn?: string;
  /** When the batch record was first written and last touched. */
  made?: number;
  touched?: number;
  /** What went into it: every filled field of the batch record. */
  composition: CardLine[];
  /** What came out: every judged criterion, stage by stage. */
  results: CardResult[];
  /** Stages with an entry but nothing to judge it by. */
  unjudged: string[];
  /** Stages with no entry yet. */
  notYet: string[];
  /** One sentence: where this batch stands. */
  standing: string;
  stopped: boolean;
}

function show(v: FieldValue): string {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.length ? `${v.length} entries` : '';
  if (typeof v === 'object') return '';
  return String(v);
}

/** The card for one batch, or nothing if that batch is not in the notebook. */
export function batchCard(v: Vault, batchId: string): BatchCard | null {
  const { batches } = followBatches(v);
  const flow = batches.find((b) => b.batchId === batchId);
  if (!flow) return null;
  return cardFrom(v, flow);
}

/** Every batch, newest first, as cards. */
export function batchCards(v: Vault): BatchCard[] {
  const { batches } = followBatches(v);
  return batches.map((b) => cardFrom(v, b));
}

function cardFrom(v: Vault, flow: BatchFlow): BatchCard {
  const stages: StageDef[] = stagesIn(v);
  const col = batchSectionId(stages, v);
  const schema = col ? v.schemas().find((s: SectionSchema) => s.id === col) : undefined;
  const rec = col ? v.list(col).find((r: Rec) => r.id === flow.batchId) : undefined;

  const composition: CardLine[] = [];
  if (rec && schema) {
    for (const f of schema.fields) {
      // The title is the heading of the card, not a line inside it.
      if (f.id === schema.titleField) continue;
      const raw = rec.data[f.id];
      if (isEmpty(raw)) continue;
      const text = show(raw);
      if (!text) continue;
      composition.push({ label: f.label, value: text, ...(f.unit ? { unit: f.unit } : {}) });
    }
  }

  const results: CardResult[] = [];
  const unjudged: string[] = [];
  const notYet: string[] = [];
  for (const r of flow.stages) {
    if (r.state === 'ready' || r.state === 'blocked') {
      notYet.push(r.stage.name);
      continue;
    }
    if (!r.results.length) {
      unjudged.push(r.stage.name);
      continue;
    }
    for (const x of r.results) {
      results.push({
        stage: r.stage.name,
        attribute: x.criterion.attribute,
        mustBe: ruleText(x.criterion),
        found: x.value || '—',
        source: x.enforced ? (x.criterion.source ?? '') : 'no source, so it does not block',
        verdict: x.verdict,
        enforced: x.enforced,
      });
    }
  }

  const standing = flow.stoppedAt
    ? `Stopped at ${flow.stoppedAt.name}.`
    : flow.passed === flow.stages.length && flow.stages.length > 0
      ? 'Every test it has been through, it passed.'
      : `Passed ${flow.passed} of ${flow.stages.length} tests so far.`;

  return {
    batchId: flow.batchId,
    label: flow.label,
    ...(schema ? { madeIn: schema.name } : {}),
    ...(rec ? { made: rec.createdAt, touched: rec.updatedAt } : {}),
    composition,
    results,
    unjudged,
    notYet,
    standing,
    stopped: !!flow.stoppedAt,
  };
}
