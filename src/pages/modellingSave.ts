// Keeping a modelling run.
//
// The benches themselves work out loud and save nothing. Pressing "Keep this
// run" writes it into its own section of the notebook, which means it is
// encrypted like everything else, appears in the search, keeps a version
// history, and goes into the PDF report with the rest of the thesis.

import type { SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import { href } from '../ui/router';

export const MODELLING_SECTION = 'modelling-runs';

const SCHEMA: SectionSchema = {
  id: MODELLING_SECTION,
  name: 'In-silico runs',
  icon: '🫀',
  group: 'Analysis',
  description:
    'Predictions kept from the modelling page, with the numbers that were put in. Every one of these is a calculation, not a measurement.',
  titleField: 'title',
  dateField: 'date',
  order: 820,
  fields: [
    { id: 'title', label: 'What this run was', type: 'text' },
    { id: 'date', label: 'Date', type: 'date' },
    { id: 'method', label: 'Method', type: 'text', help: 'Which bench produced it' },
    { id: 'parameters', label: 'What went in', type: 'longtext' },
    { id: 'findings', label: 'What came out', type: 'longtext' },
    {
      id: 'curve',
      label: 'Predicted curve',
      type: 'series',
      unit: 'concentration',
      xLabel: 'Time',
      xUnit: 'h',
      replicates: 1,
    },
    { id: 'notes', label: 'Notes for the thesis', type: 'longtext' },
  ],
};

/** Makes the section the first time a run is kept, then adds the record. */
export async function keepRun(
  v: Vault,
  run: { title: string; method: string; parameters: string; findings: string; curve?: { t: number; value: number }[] },
): Promise<string> {
  if (!v.schema(MODELLING_SECTION)) await v.saveSchema(SCHEMA, 'Section added for in-silico runs');
  const curve = (run.curve ?? []).map((p) => ({ t: Number(p.t.toPrecision(10)), v: [Number(p.value.toPrecision(8))] }));
  const rec = await v.create(
    MODELLING_SECTION,
    {
      title: run.title,
      date: new Date().toISOString().slice(0, 10),
      method: run.method,
      parameters: run.parameters,
      findings: run.findings,
      curve,
      notes: '',
    } as never,
    `Kept the run “${run.title}”`,
  );
  return href('s', MODELLING_SECTION, 'r', rec.id);
}

/** Lays a list of label/value pairs out as plain lines for a long-text field. */
export function asLines(rows: { label: string; value: string }[]): string {
  return rows.filter((r) => r.value.trim().length > 0).map((r) => `${r.label}: ${r.value}`).join('\n');
}
