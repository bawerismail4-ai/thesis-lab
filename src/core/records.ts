import { DECISION_LABEL as SCU_LABEL, isScu, judgeScu, readings } from '../calc/scu';
import { fmt, meanSdText } from '../calc/stats';
import { seriesLast, seriesStats, type SeriesValue } from '../calc/series';
import { compositionText, isComposition, usedRows, type CompositionValue } from '../calc/composition';
import { designText, isDesign, type DesignValue } from '../calc/doe';
import type { FieldDef, FieldValue, FileRef, Rec, SectionSchema } from './types';
import type { Vault } from './vault';
import { isSteps, stepsText, usedSteps, type StepsValue } from '../calc/steps';
import { isSchedule, scheduleText, usedPulls, type ScheduleValue } from '../calc/schedule';
import { isCriteria, ruleText, usedCriteria, type CriteriaValue } from '../calc/qbd';
import { DECISION_LABEL, gateOutcome, type GateValue } from '../calc/gate';
import { isRisk, rankRisks, usedRisk, type RiskValue } from '../calc/risk';
import { isValidation, reportFor, reportText, validationIsEmpty } from '../calc/validation';
import { isMicro, microIsEmpty, microValueText } from '../calc/micro';
import { characterisationIsEmpty, characterisationText, isCharacterisation } from '../calc/characterisation';
import { calibration } from '../calc/tests';
import { calibrationText, isCalibration } from '../calc/calibrationText';
import { isScreening, screeningText, type ScreeningValue } from '../calc/preform';

/**
 * What a record is called.
 *
 * Usually the value of the section's title field. When that field is a LINK,
 * the value is another record's id, which is no use to anybody: a section
 * whose records are titled by the sample they are about - gelation in nasal
 * fluid, spray performance - would list as a column of identifiers. So a
 * link title is followed to the record it points at, and that record's own
 * title is used.
 *
 * Following it needs a way to look a record up, which the caller passes in.
 * Without one the id is shown, which is wrong but harmless; every caller
 * that can look records up does.
 */
/**
 * How to find another record, for the link case above.
 *
 * The app sets this once, from its single vault, so that the many places
 * that call recordTitle with just a record and a schema still show a sample's
 * name rather than its identifier. Callers that have their own lookup - a
 * test with two vaults in play, say - pass it explicitly and are unaffected.
 */
/** The shape newId() makes: sixteen characters of digits and lowercase letters. */
function looksLikeId(s: string): boolean {
  return /^[0-9a-z]{16}$/.test(s);
}

let resolver: { rec: (id: string) => Rec | undefined; schema: (col: string) => SectionSchema | undefined } | undefined;

export function setRecordResolver(r: typeof resolver): void {
  resolver = r;
}

export function recordTitle(
  rec: Rec,
  schema?: SectionSchema,
  lookup?: (id: string) => Rec | undefined,
  schemaOf?: (id: string) => SectionSchema | undefined,
): string {
  lookup = lookup ?? resolver?.rec;
  schemaOf = schemaOf ?? resolver?.schema;
  const raw = schema ? rec.data[schema.titleField] : undefined;
  const t = raw == null ? '' : String(raw).trim();
  if (!t) return 'Untitled';

  const field = schema?.fields.find((f) => f.id === schema.titleField);
  if (field?.type === 'link' && lookup) {
    const target = lookup(t);
    if (target) {
      // Guard against a link that points back at this record, which would
      // otherwise recurse for ever.
      if (target.id === rec.id) return t;
      return recordTitle(target, schemaOf?.(target.col), lookup, schemaOf);
    }
    // Nothing found. Either the sample was deleted, or the value was never
    // an id in the first place: a result box at the bench lets you TYPE a
    // sample name, which is the right thing to allow when the sample has no
    // record yet. Identifiers have a fixed shape, so the two are told apart
    // by looking at the value rather than by guessing.
    return looksLikeId(t) ? 'Sample no longer in the notebook' : t;
  }
  return t;
}

export function recordDate(rec: Rec, schema?: SectionSchema): string | undefined {
  const v = schema?.dateField ? rec.data[schema.dateField] : undefined;
  return v == null || v === '' ? undefined : String(v);
}

export function isEmpty(v: FieldValue): boolean {
  if (v == null || v === '') return true;
  if (isSteps(v)) return usedSteps(v).length === 0;
  if (isSchedule(v)) return usedPulls(v).length === 0;
  if (isCriteria(v)) return usedCriteria(v).length === 0;
  if (isRisk(v)) return usedRisk(v).length === 0;
  // A screening table is empty until something has actually been observed:
  // laying out ten rows of tubes is not yet a result.
  if (isScreening(v))
    return v.rows.every(
      (r) => Object.keys(r.obs).length === 0 && !(r.note ?? '').trim() && (r.photos?.length ?? 0) === 0,
    );
  if (isValidation(v)) return validationIsEmpty(v);
  if (isMicro(v)) return microIsEmpty(v);
  if (isCharacterisation(v)) return characterisationIsEmpty(v);
  if (isComposition(v)) return usedRows(v).length === 0;
  if (isDesign(v)) return v.factors.length === 0 && v.runs.length === 0;
  if (Array.isArray(v)) {
    if (v.length === 0) return true;
    // a profile counts as empty until at least one measurement is typed
    const first = v[0] as unknown;
    if (first && typeof first === 'object' && 'v' in (first as object)) {
      return seriesStats(v as SeriesValue).length === 0;
    }
  }
  return false;
}

export function formatDate(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** A value as plain text (for lists, search and PDF). */
export function valueText(field: FieldDef, v: FieldValue, vault?: Vault): string {
  if (isEmpty(v)) return '';
  switch (field.type) {
    case 'number':
      return `${v}${field.unit ? ' ' + field.unit : ''}`;
    case 'replicates': {
      const nums = v as number[];
      return `${nums.join('; ')}  →  ${meanSdText(nums, field.unit)}`;
    }
    case 'series': {
      const s = seriesStats(v as SeriesValue);
      if (!s.length) return '';
      const x = field.xUnit ? ` ${field.xUnit}` : '';
      const y = field.unit ? ` ${field.unit}` : '';
      return s.map((p) => `${fmt(p.t, 3)}${x}: ${fmt(p.mean)}${y}`).join('; ');
    }
    case 'composition':
      return compositionText(v as CompositionValue);
    case 'design':
      return designText(v as DesignValue);
    case 'steps':
      return stepsText(v as StepsValue);
    case 'schedule':
      return scheduleText(v as ScheduleValue);
    case 'risk':
      return rankRisks(v as RiskValue)
        .map(
          (r) =>
            `${r.cause} [${r.group}] threatens ${r.affects || 'an unstated attribute'}: S${r.severity} O${r.occurrence} D${r.detection} = RPN ${r.rpn}${r.afterRpn !== null ? ` (${r.afterRpn} after control)` : ''}${r.control ? `; control: ${r.control}` : ''}`,
        )
        .join('; ');
    case 'screening':
      return screeningText(v as ScreeningValue);
    case 'validation':
      return isValidation(v) ? reportText(reportFor(v, calibration), v.procedure || 'Validation of the analytical procedure') : '';
    case 'calibration':
      return isCalibration(v) ? calibrationText(v) : '';
    case 'scu': {
      // Recomputed here too, like the gate: a report cannot carry a verdict
      // that the numbers beside it no longer support.
      if (!isScu(v)) return '';
      const o = judgeScu(v);
      const rs = readings(v).filter((r) => r.percent !== undefined);
      return [
        `${SCU_LABEL[o.decision]} (tier ${o.tier})`,
        `${o.counted} of ${o.expected} determinations`,
        `${o.outsideInner} outside 80-120 %, ${o.outsideOuter} outside 75-125 %`,
        o.beginningMean === undefined ? '' : `beginning mean ${o.beginningMean.toFixed(1)} %`,
        o.endMean === undefined ? '' : `end mean ${o.endMean.toFixed(1)} %`,
        rs.map((r) => `${r.container ?? ''} ${r.position}: ${r.percent!.toFixed(1)} %`).join('; '),
      ].filter(Boolean).join(' - ');
    }
    case 'micro':
      return isMicro(v) ? microValueText(v) : '';
    case 'characterisation':
      return isCharacterisation(v) ? characterisationText(v) : '';
    case 'gate': {
      // The decision is recomputed here too, never read from storage.
      const out = gateOutcome(v as GateValue);
      if (!out.checks.length) return '';
      const head = `${DECISION_LABEL[out.decision]} \u2014 ${out.why}`;
      const rows = out.checks.map((c) => {
        const limit = ruleText(c.check) || 'no limit set';
        const got = c.check.value == null || c.check.value === '' ? 'not measured' : String(c.check.value);
        const said =
          c.gap === 'none'
            ? c.verdict === 'pass'
              ? 'meets it'
              : 'FAILS'
            : c.gap === 'skipped'
              ? 'out of scope'
              : c.gap;
        return `${c.check.attribute} (${c.check.level}): target ${limit}, measured ${got} \u2014 ${said}`;
      });
      return [head, ...rows].join('; ');
    }
    case 'criteria':
      return usedCriteria(v as CriteriaValue)
        .map((c) => `${c.attribute}: ${ruleText(c)}${c.source ? ` (${c.source})` : ''}`)
        .join('; ');
    case 'date':
      return formatDate(String(v));
    case 'checkbox':
      return v ? 'Yes' : 'No';
    case 'tags':
      return (v as string[]).join(', ');
    case 'photos':
    case 'files':
      return (v as FileRef[]).map((f) => f.name).join(', ');
    case 'link': {
      const r = vault?.get(String(v));
      return r ? recordTitle(r, vault?.schema(r.col)) : '(deleted)';
    }
    default:
      return String(v);
  }
}

/**
 * Every text in a record, lower-cased, for searching: worked out once and then
 * remembered.
 *
 * Typing in a filter box asks for this again for every entry on every key
 * press, so with a few thousand entries the work has to be done only when the
 * entry, its section or the notebook around it has actually changed.
 */
const searched = new WeakMap<Rec, { at: number; schema: SectionSchema | undefined; v: number; text: string }>();

export function searchText(rec: Rec, schema: SectionSchema | undefined, vault: Vault): string {
  const had = searched.get(rec);
  if (had && had.at === rec.updatedAt && had.schema === schema && had.v === vault.version) return had.text;
  const parts: string[] = [];
  for (const f of schema?.fields ?? []) parts.push(valueText(f, rec.data[f.id], vault));
  const text = parts.join(' \n ').toLowerCase();
  searched.set(rec, { at: rec.updatedAt, schema, v: vault.version, text });
  return text;
}

/** The numeric value of a field for charts (replicates → mean). */
export function numericValue(field: FieldDef, v: FieldValue): number | null {
  if (field.type === 'series') {
    const last = seriesLast(v as SeriesValue);
    return last ? last.mean : null;
  }
  if (field.type === 'number' && typeof v === 'number') return v;
  if (field.type === 'replicates' && Array.isArray(v) && v.length) {
    const nums = (v as number[]).filter(Number.isFinite);
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  }
  return null;
}

export function sortRecords(recs: Rec[], schema?: SectionSchema): Rec[] {
  const df = schema?.dateField;
  return [...recs].sort((a, b) => {
    if (df) {
      const da = String(a.data[df] ?? '');
      const db = String(b.data[df] ?? '');
      if (da !== db) return db.localeCompare(da, undefined, { numeric: true });
    }
    return b.updatedAt - a.updatedAt;
  });
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * The sections a `link` field can point at, always as a list.
 *
 * `linkTo` is one id or several; everything that reads it goes through here
 * so that neither form has to be handled twice.
 */
export function linkTargets(field: { linkTo?: string | string[] }): string[] {
  if (!field.linkTo) return [];
  return Array.isArray(field.linkTo) ? field.linkTo : [field.linkTo];
}
