// Where the same tubes were graded twice, how often the two people agreed.
//
// A grading scale that nobody else can apply is one person's impression. The
// app cannot make two people agree, but it can put the figure on the screen,
// and the worst single disagreement beside it, because an average of 90 %
// hides a tube that one person called a gel and the other called a liquid.

import {
  agreement,
  isScreening,
  scaleById,
  type Agreement,
  type ObsColumn,
  type ScreeningValue,
} from '../calc/preform';
import { recordTitle, sortRecords } from './records';
import { screeningSections } from './detect';
import type { Vault } from './vault';
import type { FieldDef, Rec, SectionSchema } from './types';

/** One screening table, with the entry and section it belongs to. */
export interface Screen {
  schema: SectionSchema;
  rec: Rec;
  field: FieldDef;
  value: ScreeningValue;
}

export interface Pairing {
  recId: string;
  title: string;
  sectionId: string;
  first: string;
  second: string;
  column: string;
  scaleName: string;
  result: Agreement;
}

export function pairingsFor(screens: Screen[]): Pairing[] {
  const out: Pairing[] = [];
  const byRecord = new Map<string, Screen[]>();
  for (const s of screens) {
    const list = byRecord.get(s.rec.id) ?? [];
    list.push(s);
    byRecord.set(s.rec.id, list);
  }
  for (const list of byRecord.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        // The pair has to be the same tubes judged on the same scale, or the
        // figure would be meaningless.
        const shared: ObsColumn | undefined = a.value.columns.find(
          (c) =>
            c.kind === 'grade' &&
            b.value.columns.some((d) => d.kind === 'grade' && d.id === c.id && d.scaleId === c.scaleId),
        );
        if (!shared) continue;
        const result = agreement(a.value.rows, b.value.rows, shared.id);
        if (result.compared === 0) continue;
        const scale = shared.scaleId ? scaleById(shared.scaleId, a.value.scales ?? []) : null;
        out.push({
          recId: a.rec.id,
          title: recordTitle(a.rec, a.schema),
          sectionId: a.schema.id,
          first: a.field.label,
          second: b.field.label,
          column: shared.label,
          scaleName: scale?.name ?? shared.scaleId ?? 'a grade',
          result,
        });
      }
    }
  }
  return out;
}



/**
 * Every screening table in the notebook that has anything in it, in the order
 * the sections and entries are shown. Kept here rather than in the page, so
 * that the design builder and the workbench read exactly the same list and
 * cannot disagree about what has been screened.
 */
export function screensIn(v: Vault): Screen[] {
  const out: Screen[] = [];
  for (const { schema, fields } of screeningSections(v)) {
    for (const rec of sortRecords(v.list(schema.id), schema)) {
      for (const field of fields) {
        const value = rec.data[field.id];
        if (isScreening(value) && value.rows.length > 0) out.push({ schema, rec, field, value });
      }
    }
  }
  return out;
}
