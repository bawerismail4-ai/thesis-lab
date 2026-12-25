// A batch moving from one test to the next, and stopping where it fails.
//
// WHAT THIS IS FOR
// A formulation that fails an early test should not quietly reappear in a
// later one. If a gellan concentration does not gel on contact with simulated
// nasal fluid, there is nothing to spray, nothing to release and nothing to
// put on a mucosa - and a month later, when the results are being written up,
// it is genuinely hard to remember which batches were carried on with and
// which were dropped. This module answers that from the records themselves:
// for every batch, which stage it has reached, whether it passed, and if it
// stopped, exactly which criterion stopped it.
//
// THE RULE THAT MATTERS MOST
// A criterion with no source cannot stop a batch.
//
// Blocking a formulation out of the rest of a thesis is a serious act, and it
// must rest on something citable - a pharmacopoeial limit, a guideline, a
// published value, or an explicit decision recorded with a reason. A number
// somebody typed in because it felt about right is not grounds for discarding
// a formulation. So a criterion without a source is still judged and still
// shown, but it is ADVISORY: it is reported, it never blocks, and the stage
// says plainly how many of its criteria are not enforced and why.
//
// This is not a technicality. It is the difference between "F3 was dropped
// because its gelation did not meet the criterion of Gu et al." and "F3 was
// dropped", which is the sentence an examiner stops at.
//
// WHERE THE CRITERIA COME FROM
// They are the criteria the student has already written in a Criteria field -
// the Quality by Design targets - which carry a section, a field, a rule and a
// source. Nothing new had to be invented, and a criterion written once gates
// the flow everywhere.

import { judge, usedCriteria, isCriteria, ruleText, type Criterion, type Verdict } from '../calc/qbd';
import { linkTargets } from './records';
import { sortRecords } from './records';
import type { FieldDef, Rec, SectionSchema } from './types';
import type { Vault } from './vault';

export type StageState =
  /** Every enforced criterion passed. */
  | 'passed'
  /** At least one enforced criterion failed. Later stages are blocked. */
  | 'failed'
  /** The batch has an entry here, but something needed has not been measured. */
  | 'incomplete'
  /** No entry for this batch yet, and nothing is stopping one. */
  | 'ready'
  /** An earlier stage failed, so this one should not be attempted. */
  | 'blocked'
  /** There is an entry, but no criterion with a source to judge it by. */
  | 'unjudged';

export interface StageDef {
  /** The section the results are recorded in. */
  id: string;
  name: string;
  icon?: string;
  /** The field on that section that names the batch. */
  batchField: string;
  criteria: Criterion[];
}

export interface CriterionResult {
  criterion: Criterion;
  verdict: Verdict;
  /** False when the criterion has no source, so it may not block. */
  enforced: boolean;
  value: string;
  line: string;
}

export interface StageResult {
  stage: StageDef;
  state: StageState;
  recordId?: string;
  results: CriterionResult[];
  /** Plain sentences: why this stage reads as it does. */
  reasons: string[];
}

export interface BatchFlow {
  batchId: string;
  label: string;
  stages: StageResult[];
  /** The stage that stopped it, if one did. */
  stoppedAt?: StageDef;
  stoppedBy?: Criterion[];
  /** How far it has got: the number of stages passed. */
  passed: number;
}

/** A section counts as a stage when it records results against a batch. */
export function stagesIn(v: Vault): StageDef[] {
  // Every criterion anywhere in the notebook, grouped by the section it judges.
  const byStage = new Map<string, Criterion[]>();
  for (const schema of v.schemas()) {
    for (const rec of v.list(schema.id)) {
      for (const f of schema.fields) {
        const value = rec.data[f.id];
        if (!isCriteria(value)) continue;
        for (const c of usedCriteria(value)) {
          if (!c.section) continue;
          const list = byStage.get(c.section) ?? [];
          list.push(c);
          byStage.set(c.section, list);
        }
      }
    }
  }

  const batchCol = detectBatchSection(v);
  if (!batchCol) return [];

  const out: StageDef[] = [];
  for (const schema of v.schemas()) {
    if (schema.id === batchCol) continue;
    // A stage is a section that records a result AGAINST A BATCH - that is, it
    // has a link field pointing at the batch section. A section that merely
    // has some other link (a note pointing at a project, say) is not a step a
    // formulation passes through, and putting it on the board would bury the
    // tests that matter under columns nobody judges.
    const link = schema.fields.find((f: FieldDef) => f.type === 'link' && linkTargets(f).includes(batchCol));
    if (!link) continue;
    const criteria = byStage.get(schema.id) ?? [];
    // Only sections that are really steps in the run. A notebook holds dozens
    // of sections and several of them - the lab notebook, the supervisor
    // conversation - link to a batch without being a test it has to pass. A
    // board of thirty columns all reading "ready" tells the student nothing.
    //
    // A section counts when it is marked as an Evaluation (so a test the
    // batch has not reached yet still appears, which is the whole point of
    // carrying a batch forward), when criteria have been set against it, or
    // when work has already been recorded in it for some batch.
    const used =
      schema.group === 'Evaluation' ||
      criteria.length > 0 ||
      v.list(schema.id).some((r) => typeof r.data[link.id] === 'string' && r.data[link.id]);
    if (!used) continue;
    out.push({
      id: schema.id,
      name: schema.name,
      ...(schema.icon ? { icon: schema.icon } : {}),
      batchField: link.id,
      criteria,
    });
  }
  return out;
}

/**
 * Which section holds the batches.
 *
 * Worked out from the notebook rather than hard-coded, because the student can
 * rename and rebuild any section. The signal is how many OTHER sections point
 * at it: the batch section is the one the tests all link to. A field actually
 * called "batch" counts for more, since that is what the ready-made sections
 * use, but a renamed one is still found by the count alone.
 */
export function detectBatchSection(v: Vault): string | null {
  const score = new Map<string, number>();
  for (const schema of v.schemas()) {
    for (const f of schema.fields) {
      if (f.type !== 'link') continue;
      const weight = f.id === 'batch' ? 4 : 1;
      // A link that offers a choice of sections votes for each of them, so a
      // test that can be run on a ladder rung OR a batch still counts
      // towards finding the batch section.
      for (const target of linkTargets(f)) {
        if (target === schema.id) continue;
        score.set(target, (score.get(target) ?? 0) + weight);
      }
    }
  }
  let best: string | null = null;
  let bestScore = 0;
  for (const [id, n] of score) {
    // Ties go to whichever the notebook lists first, so the answer is stable
    // between runs rather than depending on map order.
    if (n > bestScore) {
      best = id;
      bestScore = n;
    }
  }
  return best;
}

/** The batches themselves: whatever the stages' link fields point at. */
export function batchSectionId(stages: StageDef[], v: Vault): string | null {
  for (const s of stages) {
    const schema = v.schemas().find((x: SectionSchema) => x.id === s.id);
    const link = schema?.fields.find((f) => f.id === s.batchField);
    // With a choice of sections, the first is the one the stage is defined
    // against; the rest are alternatives the person can pick at the bench.
    const [first] = link ? linkTargets(link) : [];
    if (first) return first;
  }
  return detectBatchSection(v);
}

function valueOf(rec: Rec, c: Criterion): unknown {
  if (!c.field) return undefined;
  return rec.data[c.field];
}

/** A value as a number or string, taking the mean of replicates. */
function comparable(raw: unknown): number | string | null {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number' || typeof raw === 'string') return raw;
  if (Array.isArray(raw)) {
    const nums = raw.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
    if (!nums.length) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  }
  return null;
}

const shown = (raw: unknown, v: number | string | null): string => {
  if (v == null) return 'not measured';
  if (Array.isArray(raw) && typeof v === 'number') return `${v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')} (mean of ${raw.length})`;
  return String(v);
};

/** Does this criterion have something citable behind it? */
export function isSourced(c: Criterion): boolean {
  return (c.source ?? '').trim().length > 0;
}

function judgeStage(
  stage: StageDef,
  rec: Rec | undefined,
  blocked: boolean,
  unfinished: string[],
): StageResult {
  const reasons: string[] = [];
  if (blocked) {
    return { stage, state: 'blocked', results: [], reasons: [] };
  }
  if (!rec) {
    return {
      stage,
      state: 'ready',
      results: [],
      // An UNFINISHED earlier test does not stop this one. Tests run side by
      // side in a real laboratory, and a measurement that has not been taken
      // yet is not a failure - blocking on it would hold up batches that are
      // perfectly good. But the student should not be told the way is clear
      // when an earlier test is still open, because if that one later fails,
      // the work done here was wasted.
      reasons: unfinished.length
        ? [
            `Nothing is stopping this batch, but ${unfinished.join(' and ')} ${unfinished.length === 1 ? 'is' : 'are'} not finished. You may go ahead, and the app will not stop you; just know that if that test fails later, this work will have been spent on a batch that was already out.`,
          ]
        : ['Nothing is stopping this batch from going on to this test.'],
    };
  }

  const results: CriterionResult[] = stage.criteria.map((c) => {
    const raw = valueOf(rec, c);
    const value = comparable(raw);
    const verdict = judge(c, value);
    const enforced = isSourced(c);
    const where = `${c.attribute} (${ruleText(c)})`;
    const line =
      verdict === 'unknown'
        ? `${where}: not measured yet.`
        : verdict === 'pass'
          ? `${where}: ${shown(raw, value)} — meets it.`
          : enforced
            ? `${where}: ${shown(raw, value)} — DOES NOT meet it. ${c.source}`
            : `${where}: ${shown(raw, value)} — does not meet it, but this criterion has no source, so it does not stop the batch.`;
    return { criterion: c, verdict, enforced, value: shown(raw, value), line };
  });

  const enforced = results.filter((r) => r.enforced);
  const unsourced = results.filter((r) => !r.enforced);
  if (unsourced.length) {
    reasons.push(
      `${unsourced.length} of the ${results.length} criteria here have no source, so they are reported but do not stop anything. Blocking a formulation out of the rest of the work has to rest on something citable; add the reference, the guideline or the recorded decision and it will take effect.`,
    );
  }

  if (!enforced.length) {
    return {
      stage,
      state: 'unjudged',
      recordId: rec.id,
      results,
      reasons: [
        results.length
          ? 'There is no criterion with a source here, so this stage cannot pass or fail a batch.'
          : 'No criteria have been set for this test, so nothing is judged. Set them in a Criteria field, with where each one comes from.',
        ...reasons,
      ],
    };
  }

  const failed = enforced.filter((r) => r.verdict === 'fail');
  const unknown = enforced.filter((r) => r.verdict === 'unknown');
  if (failed.length) {
    return {
      stage,
      state: 'failed',
      recordId: rec.id,
      results,
      reasons: [...failed.map((r) => r.line), ...reasons],
    };
  }
  if (unknown.length) {
    return {
      stage,
      state: 'incomplete',
      recordId: rec.id,
      results,
      reasons: [
        `${unknown.length} of the criteria here have not been measured yet, so this batch has not passed. A missing measurement is not a pass.`,
        ...reasons,
      ],
    };
  }
  return {
    stage,
    state: 'passed',
    recordId: rec.id,
    results,
    reasons: [`All ${enforced.length} criteria with a source are met.`, ...reasons],
  };
}

/**
 * Follow every batch through the stages.
 *
 * `order` is the order the tests are done in, by section id. Anything not
 * named keeps the order the sections are in.
 */
export function followBatches(v: Vault, order?: string[]): { stages: StageDef[]; batches: BatchFlow[] } {
  const found = stagesIn(v);
  const stages = order
    ? [...found].sort((a, b) => {
        const ia = order.indexOf(a.id);
        const ib = order.indexOf(b.id);
        return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
      })
    : found;

  const batchCol = batchSectionId(stages, v);
  if (!batchCol) return { stages, batches: [] };
  const batchSchema = v.schemas().find((s: SectionSchema) => s.id === batchCol);
  const batchRecs = sortRecords(v.list(batchCol), batchSchema).reverse();

  // One pass over the records, so a long notebook is not walked once per batch.
  const byStageAndBatch = new Map<string, Rec>();
  for (const stage of stages) {
    for (const rec of v.list(stage.id)) {
      const b = rec.data[stage.batchField];
      if (typeof b === 'string' && b) {
        const key = `${stage.id}|${b}`;
        const was = byStageAndBatch.get(key);
        // The newest entry for a batch in a stage is the one that counts: a
        // repeat of a test replaces the one before it.
        if (!was || rec.updatedAt > was.updatedAt) byStageAndBatch.set(key, rec);
      }
    }
  }

  const batches: BatchFlow[] = batchRecs.map((b) => {
    const label =
      (batchSchema?.titleField ? String(b.data[batchSchema.titleField] ?? '') : '').trim() || 'Untitled batch';
    const out: StageResult[] = [];
    let stoppedAt: StageDef | undefined;
    let stoppedBy: Criterion[] | undefined;
    let passed = 0;
    const unfinished: string[] = [];
    for (const stage of stages) {
      const rec = byStageAndBatch.get(`${stage.id}|${b.id}`);
      const result = judgeStage(stage, rec, !!stoppedAt, unfinished);
      if (result.state === 'incomplete') unfinished.push(stage.name);
      if (result.state === 'passed') passed++;
      if (result.state === 'failed' && !stoppedAt) {
        stoppedAt = stage;
        stoppedBy = result.results.filter((r) => r.enforced && r.verdict === 'fail').map((r) => r.criterion);
      }
      out.push(result);
    }
    return {
      batchId: b.id,
      label,
      stages: out,
      ...(stoppedAt ? { stoppedAt } : {}),
      ...(stoppedBy ? { stoppedBy } : {}),
      passed,
    };
  });

  return { stages, batches };
}

/** One sentence about where a batch stands, for the list and for the report. */
export function flowText(f: BatchFlow): string {
  if (f.stoppedAt) {
    const why = (f.stoppedBy ?? []).map((c) => c.attribute).join(', ');
    return `${f.label} stopped at ${f.stoppedAt.name}${why ? `, on ${why}` : ''}. It should not be carried into the tests after it, and the thesis should say so rather than leave it unexplained.`;
  }
  const next = f.stages.find((s) => s.state === 'ready');
  if (next) return `${f.label} has passed ${f.passed} ${f.passed === 1 ? 'test' : 'tests'} and is ready for ${next.stage.name}.`;
  const incomplete = f.stages.find((s) => s.state === 'incomplete');
  if (incomplete) return `${f.label} is part way through ${incomplete.stage.name}.`;
  if (f.passed) return `${f.label} has passed every test it has been through (${f.passed}).`;
  return `${f.label} has not been through anything judged yet.`;
}

/** The batches a given stage may legitimately take next. */
export function readyFor(flows: BatchFlow[], stageId: string): BatchFlow[] {
  return flows.filter((f) => f.stages.some((s) => s.stage.id === stageId && s.state === 'ready'));
}

/** The batches a stage must NOT take, with the reason for each. */
export function blockedFrom(flows: BatchFlow[], stageId: string): { flow: BatchFlow; why: string }[] {
  return flows
    .filter((f) => f.stages.some((s) => s.stage.id === stageId && s.state === 'blocked'))
    .map((f) => ({
      flow: f,
      why: `${f.label} failed at ${f.stoppedAt?.name}${(f.stoppedBy ?? []).length ? `, on ${(f.stoppedBy ?? []).map((c) => c.attribute).join(', ')}` : ''}.`,
    }));
}
