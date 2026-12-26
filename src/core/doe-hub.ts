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

import { membership, type Tab } from './hub';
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
  batches: ['batches', 'doe-gate'],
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
  analysis: ['design', 'opt-gate'],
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
 * The tab strip: THE THREE PARTS, AND NOTHING ELSE.
 *
 * The other hubs put every one of their sections in the strip as well. That
 * works for a hub with four sections. This chapter has about twenty, and the
 * strip became six lines of small text in which the three parts were lost -
 * worse, the part "Formulation batches" and the section of the same name
 * both appeared, one above the other, looking like a duplicate.
 *
 * So the strip holds the three parts. The sections live inside the part they
 * belong to, where the screen can give each one a line of its own saying
 * what it is for and how much is in it.
 */
export function doeTabs(v: Vault): Tab[] {
  void v;
  return DOE_VIEWS;
}

/** The section this path is showing, if it is showing one. */
function sectionOnPath(v: Vault, path: string[]): SectionSchema | undefined {
  if (path[0] !== 's' || !path[1]) return undefined;
  return v.schemas().find((s) => s.id === path[1]);
}

/**
 * Is the strip shown here? On the chapter itself, and on any of its
 * sections - a section page keeps the strip above it so there is always one
 * tap back to the chapter.
 */
export function isDoeRoute(v: Vault, path: string[]): boolean {
  if (path[0] === 'doe') return true;
  const s = sectionOnPath(v, path);
  return !!s && inDoe(s);
}

/**
 * Which part the strip should light up. On a section page that is the part
 * the section belongs to, so you can see where you are in the chapter.
 */
export function activeStage(v: Vault, path: string[], tab: DoeStage): DoeStage | undefined {
  if (path[0] === 'doe') return tab;
  const s = sectionOnPath(v, path);
  return s ? stageOf(s) : undefined;
}
