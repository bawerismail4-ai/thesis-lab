/**
 * What belongs to the design of experiments.
 *
 * Preformulation answers which formulations are worth making. The DoE
 * chapter is everything that happens to them afterwards, and it falls into
 * three parts that the thesis itself keeps separate:
 *
 *   1. THE BATCHES       what was made, from what, how, and how it is kept.
 *   2. THE EVALUATION    every measurement made on those batches.
 *   3. THE ANALYSIS      what the measurements mean: the model, the surface,
 *                        the optimum, and the batch that confirms it.
 *
 * Each part is an ordinary menu heading, so a section moves between them by
 * typing one of the three names in Add / edit sections. No code. A section
 * given any OTHER heading leaves the DoE chapter entirely, which is the
 * escape hatch: nothing here is locked in.
 *
 * Membership follows the rule the other hubs use. A heading decides it; the
 * default id lists below are the fallback for a notebook made before these
 * headings existed, because this app writes defaults once at first setup and
 * has no schema migration.
 */

import { membership, sectionTabs, type Tab } from './hub';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

export type DoeStage = 'batches' | 'evaluation' | 'analysis';

/** The heading that puts a section in each part. */
export const DOE_GROUPS: Record<DoeStage, string> = {
  batches: 'Formulation batches',
  evaluation: 'Evaluation',
  analysis: 'Analysis',
};

export const DOE_STAGES: DoeStage[] = ['batches', 'evaluation', 'analysis'];

export const STAGE_ABOUT: Record<DoeStage, string> = {
  batches:
    'Every batch the design calls for: what went into it, how it was made, and how it is being kept. A batch that is not written down here cannot be a row in the design.',
  evaluation:
    'Every measurement made on those batches. Each one is a response the design can model, and each record says which reference its method came from.',
  analysis:
    'What the measurements mean. The design itself, the model behind each response, the surface, the optimum, and the batch that confirms the optimum was real.',
};

export const STAGE_ICON: Record<DoeStage, string> = {
  batches: '🧴',
  evaluation: '🔬',
  analysis: '📊',
};

/** Sections each part starts with, for notebooks older than these headings. */
export const DEFAULT_DOE_IDS: Record<DoeStage, readonly string[]> = {
  batches: ['batches'],
  evaluation: [
    'characterisation',
    'eval-feasibility',
    'eval-appearance',
    'eval-ph',
    'eval-sol-gel',
    'eval-viscosity',
    'eval-rheology',
    'eval-mucoadhesion',
    'eval-residence',
    'eval-content',
    'eval-release',
    'eval-permeation',
    'eval-spray',
    'eval-cast',
    'eval-invivo',
    'eval-stability',
  ],
  analysis: ['design'],
};

/** Does this section sit in this part of the chapter? */
export function inStage(stage: DoeStage) {
  return membership(DOE_GROUPS[stage], DEFAULT_DOE_IDS[stage]);
}

/** Does this section sit anywhere in the DoE chapter? */
export const inDoe = (s: SectionSchema): boolean => DOE_STAGES.some((k) => inStage(k)(s));

/** Which part a section sits in, or undefined if it is not in the chapter. */
export function stageOf(s: SectionSchema): DoeStage | undefined {
  return DOE_STAGES.find((k) => inStage(k)(s));
}

export function stageSections(v: Vault, stage: DoeStage): SectionSchema[] {
  return v.schemas().filter(inStage(stage));
}

/** The three parts, as the tabs along the top of the chapter. */
export const DOE_VIEWS: Tab[] = DOE_STAGES.map((k) => ({
  href: `#/doe?tab=${k}`,
  label: DOE_GROUPS[k],
  about: STAGE_ABOUT[k],
  icon: STAGE_ICON[k],
  match: (p: string[]) => p[0] === 'doe',
}));

/**
 * The tab strip. The three parts first, then the sections themselves, so a
 * section page keeps the chapter's tabs above it the way the other hubs do.
 */
export function doeTabs(v: Vault): Tab[] {
  return [...DOE_VIEWS, ...sectionTabs(v, inDoe)];
}

export function isDoeRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'doe') return true;
  return doeTabs(v).some((t) => t.match(path));
}
