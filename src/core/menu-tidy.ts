import type { SectionSchema } from './types';

/**
 * Where the sections that never had a menu heading belong.
 *
 * Seven sections sat outside every heading, so they piled up at the bottom of
 * the menu under "Sections" while everything else was filed. These are the
 * headings they should have had.
 *
 * This is a lookup, not a migration. A section's schema lives in the
 * notebook, so changing the template reaches new notebooks only; an existing
 * notebook is tidied when the person presses the button, and only ever by
 * FILLING IN A BLANK. A heading somebody chose themselves is never
 * overwritten, which is why `tidyable` tests for an empty group.
 */
export const MENU_HOMES: Record<string, string> = {
  // The people side of the project, in one place.
  supervisor: 'Supervision',
  supervision: 'Supervision',
  meetings: 'Supervision',
  // How the work is done, as opposed to what came out of it.
  methods: 'Methods',
  procedures: 'Methods',
  // The design of experiments, in the three parts the thesis keeps apart:
  // what was made, what was measured on it, and what the measurements mean.
  batches: 'Formulation batches',
  design: 'Analysis',
  characterisation: 'Evaluation',
};

/** Sections that would move, i.e. known ones with no heading of their own. */
export function tidyable(schemas: SectionSchema[]): SectionSchema[] {
  return schemas.filter((s) => !s.group?.trim() && MENU_HOMES[s.id]);
}

/** The same section with its heading filled in. */
export function tidied(s: SectionSchema): SectionSchema {
  const group = MENU_HOMES[s.id];
  return group && !s.group?.trim() ? { ...s, group } : s;
}
