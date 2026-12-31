// Turning a notebook into a set of things to write.
//
// The student was explicit: not stages. Every section, every step, each
// written the moment that piece of work is finished, whatever else is still
// running. So this walks EVERY section in the notebook - the ones that ship
// with the app, the ready-made ones added from the library, and any the
// student invents later - and gives each one a writing unit.
//
// Which writer a unit gets is decided by the SHAPE OF ITS DATA, never by its
// name. A section holding a screening grid gets the grid writer whether it
// is a gellan ladder, a mannitol ladder or something nobody has thought of
// yet. That is what stops this feature from being a list of special cases
// that stops working the first time the student does something new.

import { isGate, type GateValue } from '../calc/gate';
import { isCalibration, type CalibrationValue } from '../calc/calibration';
import { allProcedures } from '../templates/procedures';
import { writeCalibration } from './calibration';
import { writeGate } from './gate';
import { isScreening, type ScreeningValue } from '../calc/preform';
import { detect } from './detect';
import { writeGeneric, procedureOf } from './generic';
import { writeScreening } from './screening';
import { recordTitle } from '../core/records';
import type { Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import type { Readiness, WriteContext, WritingUnit } from './types';

/**
 * The sources a section's method rests on.
 *
 * Taken from the ready-made procedure the section's steps field points at.
 * The student's own copy of a procedure can be edited at the bench, but the
 * references it was built on belong to the master, which is where they are
 * read from - and where the app already keeps a reference beside every
 * method.
 */
export function basedOnFor(schema: SectionSchema): string | undefined {
  const id = procedureOf(schema);
  if (!id) return undefined;
  return allProcedures().find((p) => p.id === id)?.basedOn;
}

/** The first screening value in a section's entries, with the record it sits on. */
function firstScreening(
  v: Vault,
  schema: SectionSchema,
): { value: ScreeningValue; rec: Rec; label: string } | null {
  for (const f of schema.fields) {
    if (f.type !== 'screening') continue;
    for (const rec of v.list(schema.id)) {
      const val = rec.data[f.id];
      if (isScreening(val) && (val as ScreeningValue).rows.length) {
        return { value: val as ScreeningValue, rec, label: f.label };
      }
    }
  }
  return null;
}

/** Every gate recorded in a section, labelled by the entry it belongs to. */
function gatesIn(v: Vault, schema: SectionSchema): { label: string; value: GateValue }[] {
  const f = schema.fields.find((x) => x.type === 'gate');
  if (!f) return [];
  const out: { label: string; value: GateValue }[] = [];
  for (const rec of v.list(schema.id)) {
    const val = rec.data[f.id];
    if (isGate(val) && usedChecksLength(val)) {
      out.push({ label: val.candidate || recordTitle(rec, schema), value: val });
    }
  }
  return out;
}

const usedChecksLength = (g: GateValue) => g.rows.filter((r) => r.attribute?.trim()).length;

/** The first calibration curve in a section, with its field. */
function firstCalibration(v: Vault, schema: SectionSchema): CalibrationValue | null {
  for (const f of schema.fields) {
    if (f.type !== 'calibration') continue;
    for (const rec of v.list(schema.id)) {
      const val = rec.data[f.id];
      if (isCalibration(val) && (val as CalibrationValue).points.length) return val as CalibrationValue;
    }
  }
  return null;
}

/**
 * What a section is varying down the rows of its grid, in words.
 *
 * The grid carries this itself, in `varying` - the student wrote it when
 * they set the grid up, so it will be right and it will be in their words.
 * Nothing is guessed from a list of experiments the app happens to know.
 */
function variedIn(value: ScreeningValue, schema: SectionSchema, fieldLabel: string): string {
  const t = (value.varying ?? '').trim();
  if (t) return t.toLowerCase();
  if (fieldLabel && !/grid|screen|table/i.test(fieldLabel)) return fieldLabel.toLowerCase();
  return schema.name.toLowerCase();
}

/** The unit for one section, with the richest writer its data allows. */
export function unitFor(schema: SectionSchema, order: number): WritingUnit {
  const sources = [schema.id];
  const basedOn = basedOnFor(schema);

  /**
   * The richest writer this section's data allows.
   *
   * Decided by SHAPE, in order of how much structure there is to work with,
   * and never by the section's name - so a grid written next year gets the
   * grid writer without anybody adding it to a list.
   */
  const build = (ctx: WriteContext) => {
    const cal = firstCalibration(ctx.v, schema);
    if (cal) {
      return writeCalibration({ unitId: schema.id, name: schema.name, value: cal, ctx, order, basedOn });
    }

    const gates = gatesIn(ctx.v, schema);
    if (gates.length) {
      return writeGate({ unitId: schema.id, name: schema.name, gates, ctx, order, basedOn });
    }

    const grid = firstScreening(ctx.v, schema);
    if (grid) {
      // A ladder or a matrix: rows, columns and a go/no-go rule.
      return writeScreening({
        unitId: schema.id,
        name: schema.name,
        value: grid.value,
        ctx,
        order,
        varied: variedIn(grid.value, schema, grid.label),
        // The grid's own unit for the thing being varied, which is not the
        // unit of any column: a gellan ladder varies % w/v and measures
        // viscosity in mPa.s.
        variedUnit: grid.value.unit,
        basedOn,
      });
    }
    return writeGeneric({ schema, ctx, order, basedOn });
  };

  return {
    id: schema.id,
    name: schema.name,
    sources,
    order,
    ready(ctx): Readiness {
      const gaps = build(ctx).pen.gaps;
      const allAnswered = gaps.every((g) => (ctx.answers[g.id] ?? '').trim().length > 0);
      const written = ctx.answers[`__written__:${schema.id}`];
      return detect({
        v: ctx.v,
        sections: sources,
        writtenFrom: written,
        allAnswered,
        needs: 1,
      });
    },
    write(ctx) {
      return build(ctx).passages;
    },
    gaps(ctx) {
      return build(ctx).pen.gaps;
    },
  };
}

/**
 * Every section in the notebook, in the order the work is done.
 *
 * Order comes from the section's own `order`, which is what the student
 * arranged on screen, so the Methods chapter comes out in the order they
 * actually work rather than in the order a program happened to read them.
 */
export function allUnits(v: Vault): WritingUnit[] {
  const schemas = [...v.schemas()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return schemas.filter((s) => v.list(s.id).length > 0).map((s, i) => unitFor(s, i));
}

/** Including the empty ones, for a desk that shows what is still to come. */
export function everySection(v: Vault): WritingUnit[] {
  const schemas = [...v.schemas()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return schemas.map((s, i) => unitFor(s, i));
}
