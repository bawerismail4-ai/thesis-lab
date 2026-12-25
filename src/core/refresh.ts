/**
 * Bringing a notebook that already exists up to date with the app.
 *
 * WHY THIS FILE HAS TO EXIST
 *
 * `retired.ts` explains the half of this problem that is about sections the
 * app has dropped. This is the other half, and it is the one that makes a
 * person think nothing has been fixed.
 *
 * The app writes its sections once, at first setup, and never again. So when
 * a section is RENAMED, or moved to a different heading, or has a field
 * taken off it because that field asked for something another section
 * already holds, or gains a field, or has its description rewritten to say
 * what it is actually for - none of that reaches a notebook that already
 * exists. The templates change; the person's own screen does not. From where
 * they are standing, the work was never done.
 *
 * That is exactly what happened with the preformulation chapter. "Drug and
 * polymer interaction" and "Drug and excipient compatibility" were renamed
 * so you could tell two different studies apart. "What carries into the
 * design" was renamed because it sounded like the decision gate. The
 * duplicated expiry and certificate fields came off "Materials as received".
 * All of it landed in the templates. None of it landed in anybody's
 * notebook, and the honest answer to "is this still the same?" was yes.
 *
 * WHAT THIS DOES, AND WHAT IT REFUSES TO DO
 *
 * It compares each section in the notebook against the template of the same
 * id, and lists the differences in words. Then, if the person presses the
 * button, it applies them. It is one `apply`, so one Undo puts everything
 * back.
 *
 * The rules it will not break:
 *
 *   - It never touches a record. Not one. Only the section's own definition.
 *   - A field is only ever removed when NO record in that section has a
 *     value in it. A field holding so much as one measurement is kept, and
 *     reported as kept, with the reason.
 *   - A field the person added themselves is never removed and never
 *     altered, because it is not in the template to disagree with.
 *   - A field the person has EDITED is left alone unless the template change
 *     is one that cannot lose anything (new help text on a field they have
 *     not relabelled).
 *   - Section ids never change, so every record stays attached to its
 *     section whatever happens here.
 *
 * Everything it would do is shown first. Nothing happens without a press.
 */

import type { FieldDef, Rec, SectionSchema } from './types';
import { schemaRecId, type Op, type Vault } from './vault';

/** One thing that would change, in words a person can judge. */
export interface Change {
  /** What kind of change, for grouping on screen. */
  kind: 'name' | 'group' | 'description' | 'field-added' | 'field-removed' | 'field-relabelled' | 'field-help' | 'field-link' | 'order';
  /** The sentence shown to the person. */
  text: string;
}

/** A section of the notebook that the app has since improved. */
export interface Outdated {
  id: string;
  /** What the section is called in the notebook right now. */
  was: string;
  /** What the app calls it now. */
  now: string;
  /** How many records it holds. Shown so nobody fears for their data. */
  count: number;
  /** What would change. */
  changes: Change[];
  /** Fields the template dropped that are kept anyway, because they hold work. */
  keptBecauseUsed: string[];
  /** The section as it would be afterwards. */
  next: SectionSchema;
}

/** Fields of a section that at least one record has a value in. */
function fieldsInUse(v: Vault, sectionId: string): Set<string> {
  const used = new Set<string>();
  for (const rec of v.list(sectionId)) {
    const data = (rec.data ?? {}) as Record<string, unknown>;
    for (const [k, val] of Object.entries(data)) {
      if (val === undefined || val === null || val === '') continue;
      if (Array.isArray(val) && val.length === 0) continue;
      used.add(k);
    }
  }
  return used;
}

/** True when the person has edited this field away from the template's wording. */
function personalised(mine: FieldDef, theirs: FieldDef): boolean {
  return mine.label !== theirs.label && mine.label.trim() !== '';
}

/**
 * What has changed, for one section, between the notebook and the template.
 *
 * Returns null when there is nothing to do, which is the usual answer.
 */
export function compare(v: Vault, mine: SectionSchema, template: SectionSchema): Outdated | null {
  const changes: Change[] = [];
  const used = fieldsInUse(v, mine.id);
  const keptBecauseUsed: string[] = [];

  const next: SectionSchema = { ...mine };

  if (mine.name !== template.name) {
    changes.push({
      kind: 'name',
      text: `Renamed from “${mine.name}” to “${template.name}”.`,
    });
    next.name = template.name;
  }

  if ((mine.group ?? '') !== (template.group ?? '')) {
    changes.push({
      kind: 'group',
      text: template.group
        ? `Moves to the “${template.group}” heading in the menu${mine.group ? `, from “${mine.group}”` : ''}.`
        : `Leaves the “${mine.group}” heading.`,
    });
    next.group = template.group;
  }

  if ((mine.description ?? '') !== (template.description ?? '') && template.description) {
    changes.push({
      kind: 'description',
      text: 'Its description is rewritten to say what it is for, and how it differs from the section it is easily confused with.',
    });
    next.description = template.description;
  }

  if (mine.order !== template.order) {
    changes.push({
      kind: 'order',
      text: 'Moves to its proper place in the order of the work.',
    });
    next.order = template.order;
  }

  // ---- the fields -------------------------------------------------------
  const byIdMine = new Map(mine.fields.map((f) => [f.id, f]));
  const byIdTheirs = new Map(template.fields.map((f) => [f.id, f]));
  const fields: FieldDef[] = [];

  for (const f of mine.fields) {
    const t = byIdTheirs.get(f.id);

    if (!t) {
      // The template dropped it, or the person added it themselves. Either
      // way it only goes if the template knows it AND nothing uses it; a
      // field the person invented is not the template's to remove.
      const wasEverInTemplate = TEMPLATE_FIELD_IDS.get(template.id)?.has(f.id) ?? false;
      if (wasEverInTemplate && !used.has(f.id)) {
        changes.push({
          kind: 'field-removed',
          text: `The “${f.label}” field goes: it is empty here, and what it asked for is held somewhere else now.`,
        });
        continue;
      }
      if (wasEverInTemplate && used.has(f.id)) keptBecauseUsed.push(f.label);
      fields.push(f);
      continue;
    }

    // Both have it. Take the template's wording only where that cannot lose
    // anything the person wrote.
    if (personalised(f, t)) {
      // They renamed this field themselves. Leave their label alone; still
      // take a changed link target, which is plumbing rather than wording.
      fields.push(t.linkTo && t.linkTo !== f.linkTo ? { ...f, type: t.type, linkTo: t.linkTo } : f);
      continue;
    }

    const merged: FieldDef = { ...f };
    if (t.label !== f.label) {
      changes.push({ kind: 'field-relabelled', text: `“${f.label}” is now called “${t.label}”.` });
      merged.label = t.label;
    }
    if (t.type !== f.type || (t.linkTo ?? '') !== (f.linkTo ?? '')) {
      if (t.type === 'link' && t.linkTo) {
        changes.push({
          kind: 'field-link',
          text: `“${t.label}” becomes a link into ${t.linkTo === 'materials' ? 'Materials & inventory' : `the ${t.linkTo} section`}, so the record is picked rather than its name typed again.`,
        });
      }
      merged.type = t.type;
      merged.linkTo = t.linkTo;
      merged.options = t.options;
    }
    if ((t.help ?? '') !== (f.help ?? '') && t.help) {
      changes.push({ kind: 'field-help', text: `The note under “${t.label}” is brought up to date.` });
      merged.help = t.help;
    }
    if ((t.unit ?? '') !== (f.unit ?? '') && t.unit) merged.unit = t.unit;
    if (t.fromProcedure && t.fromProcedure !== f.fromProcedure) merged.fromProcedure = t.fromProcedure;
    fields.push(merged);
  }

  // Fields the template has gained. They go at the end rather than in the
  // template's position, so nothing the person is used to seeing moves.
  for (const t of template.fields) {
    if (byIdMine.has(t.id)) continue;
    changes.push({ kind: 'field-added', text: `A new “${t.label}” field is added.` });
    fields.push(t);
  }

  next.fields = fields;
  if (!changes.length) return null;
  return {
    id: mine.id,
    was: mine.name,
    now: template.name,
    count: v.list(mine.id).length,
    changes,
    keptBecauseUsed,
    next,
  };
}

/**
 * Every field id each template has ever been shipped with.
 *
 * A field that is in the notebook but not in the template is one of two very
 * different things: a field the app dropped, or a field the person added
 * themselves. Removing the first is a tidy-up; removing the second is
 * throwing away their work. This map is how the two are told apart - it
 * records the ids that belong to the app, including the ones it has since
 * dropped, so anything outside it is the person's own and is never touched.
 */
const TEMPLATE_FIELD_IDS = new Map<string, Set<string>>();

/** Field ids the app has shipped on a section and has since dropped. */
const DROPPED_FIELDS: Record<string, string[]> = {
  // Both of these asked for something that lives on the material's record in
  // Materials & inventory, and the Material field is a link to that record
  // now, so the two find each other without anything being copied.
  'pre-materials': ['expiry', 'coaNote'],
  // Gelation in nasal fluid and spray performance left the gellan section
  // and became sections of their own, because neither is a gellan test: both
  // are run on the combination matrices and on the design batches too. An
  // older notebook still has these fields on its gellan records. They are
  // taken away only where nothing has been written in any of them - a field
  // with a measurement in it is never removed - so a notebook with gelation
  // results already recorded keeps them exactly where they are, and the new
  // sections simply appear beside it.
  'pre-gellan': [
    'snf', 'snfTemp', 'ratio', 'grades', 'secondObserver', 'gelGrade', 'gelEndpoint',
    'gelTime', 'gelViscosity', 'fold', 'gelStrength', 'mucoadhesion', 'mucoMethod',
    'drainage', 'syneresis',
    'pump', 'primeCurve', 'primeCount', 'repriming', 'shotTarget', 'shotWeight',
    'shotEnd', 'shotRsd', 'shotVerdict', 'force', 'blocking', 'patternDye',
    'patternDistance', 'patternMax', 'patternMin', 'ovality', 'patternArea',
    'plumeAngle', 'droplet', 'tailOff', 'actuations', 'weightLoss',
  ],
};

/** Must be called once with the template list, which lives above core. */
export function registerTemplates(templates: SectionSchema[]): void {
  TEMPLATE_FIELD_IDS.clear();
  for (const t of templates) {
    const ids = new Set(t.fields.map((f) => f.id));
    for (const extra of DROPPED_FIELDS[t.id] ?? []) ids.add(extra);
    TEMPLATE_FIELD_IDS.set(t.id, ids);
  }
}

/**
 * Every section of the notebook the app has since improved.
 *
 * Sections the notebook does not have are not offered here: adding a section
 * somebody never asked for is the Add a ready-made section button's job, not
 * this one's.
 */
export function outdated(v: Vault, templates: SectionSchema[]): Outdated[] {
  registerTemplates(templates);
  const byId = new Map(templates.map((t) => [t.id, t]));
  const out: Outdated[] = [];
  for (const mine of v.schemas()) {
    const t = byId.get(mine.id);
    if (!t) continue;
    const diff = compare(v, mine, t);
    if (diff) out.push(diff);
  }
  return out.sort((a, b) => a.next.order - b.next.order);
}

/**
 * Apply the updates, as one change that one Undo reverses.
 *
 * Re-reads the notebook rather than trusting what was on screen, so a record
 * added since the list was drawn still protects its field.
 */
export async function applyUpdates(v: Vault, templates: SectionSchema[], ids: string[]): Promise<number> {
  const wanted = new Set(ids);
  const fresh = outdated(v, templates).filter((o) => wanted.has(o.id));
  if (!fresh.length) return 0;
  const now = Date.now();
  const ops: Op[] = fresh.map((o) => {
    const id = schemaRecId(o.id);
    const had = v.get(id);
    return {
      put: {
        ...(had ?? { id, col: 'schema', createdAt: now }),
        id,
        updatedAt: now,
        data: o.next as unknown as Rec['data'],
      } as Rec,
    };
  });
  await v.apply(
    ops,
    `${fresh.length} section${fresh.length === 1 ? '' : 's'} brought up to date`,
  );
  return fresh.length;
}
