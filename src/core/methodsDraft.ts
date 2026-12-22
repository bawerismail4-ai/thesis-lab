// Writing the Methods section of a thesis out of what was actually done.
//
// The procedure in the app is written as instructions to yourself: "Disperse
// the gellan gum in water at 90 °C." A thesis says the same thing in the past
// tense, impersonally: "The gellan gum was dispersed in water at 90 °C." That
// turn of phrase is mechanical, so the app can do it — together with the
// amounts and settings, the equipment that was named, how many samples were
// measured, and anything that was done differently on the day.
//
// What comes out is a DRAFT. It is the student's own words rearranged, with
// nothing added and nothing invented: no sentence here says anything that was
// not written down at the bench. It still has to be read and edited.

import { isSteps, stepsFromText, usedSteps, type Step, type StepsValue } from '../calc/steps';
import { findings, isScreening, judgeAll, scaleById, scaleMax, type ScreeningValue } from '../calc/preform';
import { IMPACT_WORDS, type Deviation } from './deviations';
import { INSTRUMENTS } from './instruments';
import { recordTitle } from './records';
import type { Rec, SectionSchema } from './types';

// --------------------------------------------------------- past tense

/** Verbs that do not simply take -ed, and the lab words they appear as. */
const IRREGULAR: Record<string, string> = {
  be: 'been',
  begin: 'begun',
  bring: 'brought',
  build: 'built',
  buy: 'bought',
  cut: 'cut',
  draw: 'drawn',
  drive: 'driven',
  feed: 'fed',
  find: 'found',
  freeze: 'frozen',
  get: 'got',
  give: 'given',
  grind: 'ground',
  grow: 'grown',
  hold: 'held',
  keep: 'kept',
  lay: 'laid',
  leave: 'left',
  let: 'let',
  make: 'made',
  put: 'put',
  read: 'read',
  run: 'run',
  set: 'set',
  shake: 'shaken',
  show: 'shown',
  shut: 'shut',
  spin: 'spun',
  split: 'split',
  spread: 'spread',
  stand: 'stood',
  sweep: 'swept',
  take: 'taken',
  throw: 'thrown',
  withdraw: 'withdrawn',
  write: 'written',
};

const VOWEL = /[aeiou]/;

/**
 * Two-syllable verbs whose last syllable is stressed, so the consonant does
 * double: referred, transferred, equipped. Most two-syllable verbs do not
 * (filtered, entered, opened), which is why syllables are counted below.
 */
const DOUBLES = new Set([
  'refer', 'prefer', 'transfer', 'confer', 'infer', 'defer', 'occur', 'recur', 'incur',
  'permit', 'admit', 'commit', 'submit', 'omit', 'emit', 'remit', 'transmit',
  'control', 'patrol', 'propel', 'repel', 'expel', 'compel', 'equip', 'begin', 'forget', 'regret', 'prefer',
]);

/** Roughly how many syllables: one group of vowels, one syllable. */
function syllables(word: string): number {
  return (word.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) ?? []).length || 1;
}

/** The past participle of a verb: mix → mixed, stir → stirred, dry → dried. */
export function participle(verb: string): string {
  const v = verb.toLowerCase();
  if (IRREGULAR[v]) return IRREGULAR[v];
  if (v.endsWith('e')) return `${v}d`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ied`;
  // Double a final consonant after a single short vowel, but only when that
  // syllable carries the stress: stir → stirred, while filter → filtered.
  const shortVowel = v.length >= 3 && /[^aeiouwxy]$/.test(v) && VOWEL.test(v[v.length - 2]) && !VOWEL.test(v[v.length - 3]);
  if (shortVowel && (syllables(v) === 1 || DOUBLES.has(v))) {
    return `${v}${v[v.length - 1]}ed`;
  }
  return `${v}ed`;
}

/** Words that end in s but are one thing. */
const SINGULAR_S = /^(gas|glass|apparatus|series|analysis|mass|excess|loss|cross|press|flux|focus|lens|process)$/i;

const PREPOSITION = /\b(in|into|on|onto|at|to|with|for|under|over|through|using|by|from|until|after|before|against|between|across|per|while|during)\b/i;

/** A verb that already carries the tense, so the line is a clause of its own. */
const FINITE_VERB = /\b(is|are|was|were|has|have|had|can|could|will|would|shall|should|must|may|might|does|do|did)\b/i;

/** The same, plus "of", for finding the head word of a phrase. */
const HEAD_STOP = /\b(of|in|into|on|onto|at|to|with|for|under|over|through|using|by|from|until|after|before|against|between|across|per|while|during)\b/i;

/** Whether the thing being talked about takes "were" rather than "was". */
export function isPlural(phrase: string): boolean {
  const words = phrase.trim().split(/\s+/).filter(Boolean);
  // Look at the last word before any preposition: "three tubes of buffer".
  let head = '';
  for (const w of words) {
    if (HEAD_STOP.test(w)) break;
    head = w.replace(/[^\w\u00c0-\u024f]/g, '');
  }
  if (!head) return false;
  if (/^(they|both|all)$/i.test(head)) return true;
  if (SINGULAR_S.test(head)) return false;
  return /[^su]s$/i.test(head) || /ies$/i.test(head);
}

const ARTICLE = /^(the|a|an|each|every|all|both|any|some|its|their)\b/i;

/** Words that are already the thing itself and never take "the". */
const PRONOUN = /^(it|them|they|this|that|these|those|everything|anything|nothing|something|both|each|all)$/i;

/** A particle that belongs to the verb: "set the bench **up**". */
const PARTICLE = /^(up|down|out|off|over|in|on|through|away|back|aside|together|apart)$/i;

/** Words inside the object that show it is not a plain thing being acted on. */
const ADVERBIAL = /\b(times|now|again|first|next|then|immediately|beforehand|afterwards|throughout)\b/i;

/** "the gellan gum" from "gellan gum", left alone when it already has one. */
function withArticle(phrase: string): string {
  const trimmed = phrase.trim();
  if (!trimmed) return '';
  if (ARTICLE.test(trimmed) || PRONOUN.test(trimmed)) return trimmed;
  // Numbers ("40 mL of water") and anything already definite.
  if (/^\d/.test(trimmed)) return trimmed;
  return `the ${trimmed}`;
}

const upperFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * Rewrites one simple instruction, or gives nothing back when it is not sure.
 * Sure means: one verb, one thing acted on, no list, no second instruction,
 * no particle stuck to the verb ("set the bench **up**"), no adverbial inside
 * the object ("rinse the glassware **three times**").
 */
function convert(text: string): string | null {
  if (/[:;]/.test(text) || /,/.test(text)) return null;
  const m = /^([A-Za-z]+)\b\s*(.*)$/.exec(text);
  if (!m) return null;
  const verb = m[1];
  const rest = m[2];
  if (/^(was|were|the|a|an|this|these|all|each|after|before|once|if|when|using|no|do|does)$/i.test(verb)) return null;
  if (!rest) return null;
  // A clause of its own ("Decide 100 mL is the right size"), or two of them.
  if (FINITE_VERB.test(rest)) return null;
  if (/\b(and|then|or|but|while|before|after|until|so)\b/i.test(rest)) return null;

  const cut = rest.search(PREPOSITION);
  const object = cut > 0 ? rest.slice(0, cut).trim() : cut === 0 ? '' : rest.trim();
  const tail = cut >= 0 ? rest.slice(cut).trim() : '';
  if (!object) {
    // "Stir for 15 min" has no object: keep the doing word and say it plainly.
    return `${participle(verb)} ${tail}`.trim().replace(/\s+/g, ' ');
  }

  // The adverb belongs after the verb, not inside what the sentence is about.
  const objectWords = object.split(/\s+/);
  const adverbs: string[] = [];
  while (objectWords.length > 1 && /ly$/i.test(objectWords[objectWords.length - 1])) {
    adverbs.unshift(objectWords.pop() as string);
  }
  if (objectWords.length > 5) return null;
  if (PARTICLE.test(objectWords[objectWords.length - 1])) return null;
  if (ADVERBIAL.test(object)) return null;

  const subject = withArticle(objectWords.join(' '));
  const verbPhrase = `${isPlural(subject) ? 'were' : 'was'} ${participle(verb)}`;
  const after = [...adverbs, tail].filter(Boolean).join(' ');
  return `${subject} ${verbPhrase}${after ? ` ${after}` : ''}`;
}

/** "Cool the gel and add the drug" → both halves, each turned around. */
function convertBothHalves(text: string): string | null {
  const parts = text.split(/\s+(?:and then|and)\s+/i);
  if (parts.length !== 2) return null;
  const left = convert(parts[0].trim());
  const right = convert(parts[1].trim());
  return left && right ? `${left} and ${right}` : null;
}

/**
 * Turns one instruction into one sentence of a Methods section.
 * "Disperse the gellan gum in water at 90 °C"
 *   → "The gellan gum was dispersed in water at 90 °C."
 *
 * A line it is not sure of is left word for word as the student wrote it,
 * because a wrong rewrite is worse than an unchanged line. The draft says how
 * many were left that way.
 */
export function pastTense(instruction: string): string {
  const text = instruction.trim().replace(/\s+/g, ' ').replace(/[.;]+$/, '');
  if (!text) return '';
  const rewritten = convert(text) ?? convertBothHalves(text);
  return `${upperFirst(rewritten ?? text)}.`;
}

/** Whether this line could be turned around, or had to be left as written. */
export function wasRewritten(instruction: string): boolean {
  const text = instruction.trim().replace(/\s+/g, ' ').replace(/[.;]+$/, '');
  return !!text && (convert(text) ?? convertBothHalves(text)) !== null;
}

// ------------------------------------------------------- the draft itself

export interface DraftInput {
  /** What the procedure is called. */
  title: string;
  steps?: StepsValue | null;
  /** Version and date of the written procedure, when they were filled in. */
  version?: string;
  date?: string;
  /** What the procedure says it is for. */
  purpose?: string;
  /** The references the procedure was built on, already written out. */
  references?: string[];
  /** Materials and equipment typed in their own boxes, not under a step. */
  extraMaterials?: string[];
  includeDeviations?: boolean;
  includeMaterials?: boolean;
  /**
   * Screening tables held on the same entry. A ladder or a combination matrix
   * is a method in itself: it has a scale, a rule fixed on a date, and rows
   * that passed or failed. Left out of the draft, the methods chapter would
   * describe the steps and say nothing about how the result was judged.
   */
  screens?: { label: string; value: ScreeningValue }[];
}

export interface MethodsDraft {
  title: string;
  /** Each section of the draft, in order, with its heading. */
  parts: { heading: string; body: string }[];
  /** What the student should look at before using it. */
  notes: string[];
  /** The whole thing, ready to paste into a chapter. */
  text: string;
}

/** Keeps the first spelling of each thing, however often it is written. */
export function dedupe(items: string[]): string[] {
  const seen = new Map<string, string>();
  for (const item of items) {
    const clean = item.trim().replace(/^[-\u2022*]\s*/, '');
    if (clean && !seen.has(clean.toLowerCase())) seen.set(clean.toLowerCase(), clean);
  }
  return [...seen.values()];
}

/** The things named under "what you need", gathered and said once. */
export function materialsOf(steps: Step[]): string[] {
  const seen = new Map<string, string>();
  for (const step of steps) {
    for (const line of step.needs ?? []) {
      const clean = line.trim().replace(/^[-•*]\s*/, '');
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) seen.set(key, clean);
    }
  }
  return [...seen.values()];
}

/** Equipment named anywhere in the procedure, by the names the app knows. */
export function instrumentsIn(text: string): string[] {
  const found = new Set<string>();
  const hay = text.toLowerCase();
  const words: [RegExp, string][] = [
    [/\bhplc|uplc|chromatograph/, 'HPLC'],
    [/\brheomet|viscomet/, 'rheometer or viscometer'],
    [/\btexture analys/, 'texture analyser'],
    [/\bplate reader|microplate/, 'plate reader'],
    [/\bph meter|ph-meter/, 'pH meter'],
    [/\bosmomet/, 'osmometer'],
    [/\bcentrifug/, 'centrifuge'],
    [/\bwater bath|waterbath/, 'water bath'],
    [/\bmagnetic stirrer|hotplate|hot plate/, 'magnetic stirrer'],
    [/\bspectrophotomet|uv-?vis/, 'UV–visible spectrophotometer'],
    [/\bfranz cell|diffusion cell/, 'Franz diffusion cell'],
    [/\bnasal cast/, 'nasal cast'],
    [/\bincubator/, 'incubator'],
    [/\banalytical balance|four-figure balance/, 'analytical balance'],
  ];
  for (const [re, name] of words) if (re.test(hay)) found.add(name);
  for (const i of INSTRUMENTS) if (i.id !== 'other' && hay.includes(i.name.toLowerCase())) found.add(i.name);
  return [...found];
}

const deviationSentence = (d: Deviation, step: number): string => {
  const what = d.text.trim().replace(/[.;]+$/, '');
  const bits = [`At step ${step}, ${what.charAt(0).toLowerCase()}${what.slice(1)}`];
  if (d.why?.trim()) bits.push(`because ${d.why.trim().replace(/[.;]+$/, '')}`);
  const line = `${bits.join(', ')}.`;
  return d.impact && d.impact !== 'maybe' ? `${line} (${IMPACT_WORDS[d.impact]}.)` : line;
};

/** How many samples were written down under the steps. */
export function samplesMeasured(steps: Step[]): string[] {
  const seen = new Set<string>();
  for (const step of steps) for (const r of step.readings ?? []) if (r.sample?.trim()) seen.add(r.sample.trim());
  return [...seen].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Writes the Methods draft. Nothing is added that was not written down. */
export function draftMethods(input: DraftInput): MethodsDraft {
  const steps = usedSteps(input.steps);
  const parts: { heading: string; body: string }[] = [];
  const notes: string[] = [];

  if (input.purpose?.trim()) parts.push({ heading: '', body: input.purpose.trim() });

  const materials = dedupe([...(input.extraMaterials ?? []), ...materialsOf(steps)]);
  if (input.includeMaterials !== false && materials.length) {
    parts.push({ heading: 'Materials and equipment', body: materials.map((m) => `- ${m}`).join('\n') });
  }

  const everything = [
    input.title,
    ...(input.extraMaterials ?? []),
    ...steps.map((s) => [s.text, s.detail, (s.needs ?? []).join(' '), (s.how ?? []).join(' ')].join(' ')),
  ].join(' ');
  const instruments = instrumentsIn(everything);
  if (instruments.length) {
    parts.push({
      heading: 'Equipment used',
      body: `The work used ${listWords(instruments)}.`,
    });
  }

  // How the looking was judged. This is written before the steps, because a
  // reader needs to know what the grades mean before being told what was
  // graded, and because the date the rule was fixed is the whole evidence
  // that it was a criterion rather than a description of what survived.
  for (const screen of input.screens ?? []) {
    const v = screen.value;
    if (!isScreening(v)) continue;
    const said: string[] = [];
    const judged = judgeAll(v);
    const n = judged.length;
    said.push(
      `${n} ${n === 1 ? 'sample was' : 'samples were'} prepared, differing in ${v.varying || 'one factor'}` +
        `${v.unit ? ` (${v.unit})` : ''}, and the same observations were recorded for each.`,
    );
    for (const c of v.columns) {
      if (c.kind !== 'grade' || !c.scaleId) continue;
      const scale = scaleById(c.scaleId, v.scales ?? []);
      if (!scale) continue;
      said.push(
        `${c.label} was graded on ${scale.name}, from 0 to ${scaleMax(scale)}. ${scale.provenance}`,
      );
    }
    const surrogate = v.columns.filter((c) => c.surrogate);
    if (surrogate.length) {
      said.push(
        `${listWords(surrogate.map((c) => c.label))} ${surrogate.length === 1 ? 'is a visual' : 'are visual'} ` +
          `stand-in${surrogate.length === 1 ? '' : 's'} and not ${surrogate.length === 1 ? 'an instrument reading' : 'instrument readings'}` +
          `${surrogate.some((c) => c.surrogateNote) ? ` (${surrogate.filter((c) => c.surrogateNote).map((c) => `${c.label}: ${c.surrogateNote}`).join('; ')})` : ''}.`,
      );
    }
    if (v.rule?.wording) {
      const when = v.rule.setAt ? new Date(v.rule.setAt).toISOString().slice(0, 10) : null;
      said.push(
        `The criterion for going forward was fixed${when ? ` on ${when}` : ''}, before the observations were made: ${v.rule.wording.trim().replace(/\.$/, '')}.`,
      );
      const passed = judged.filter((r) => r.verdict === 'pass').length;
      const failed = judged.filter((r) => r.verdict === 'fail').length;
      said.push(
        `${passed} of ${n} met it and ${failed} did not. Samples that did not meet it are reported in the table rather than omitted.`,
      );
    } else {
      notes.push(
        `"${screen.label}" has no written criterion. A screen with no rule fixed in advance can only be described, not used to justify a choice \u2014 write the rule into the table before it goes in the thesis.`,
      );
    }
    const shot = v.rows.filter((r) => (r.photos?.length ?? 0) > 0).length;
    if (shot) said.push(`${shot} of ${v.rows.length} samples ${shot === 1 ? 'was' : 'were'} photographed.`);
    else if (v.columns.some((c) => c.kind === 'grade')) {
      notes.push(
        `"${screen.label}" has no photographs. A scale applied by eye is much easier to defend when the samples it was applied to can be seen.`,
      );
    }
    said.push(findings(v).line);
    parts.push({ heading: screen.label, body: said.join(' ') });
  }

  const sentences: string[] = [];
  let turned = 0;
  let asWritten = 0;
  const say = (line: string): string => {
    const sentence = pastTense(line);
    if (!sentence) return '';
    if (wasRewritten(line)) turned += 1;
    else asWritten += 1;
    return sentence;
  };
  steps.forEach((step) => {
    const lines: string[] = [];
    const first = say(step.text);
    if (first) lines.push(first);
    for (const how of step.how ?? []) {
      const sentence = say(how);
      if (sentence) lines.push(sentence);
    }
    if (step.detail?.trim()) {
      const detail = step.detail.trim().replace(/[.;]+$/, '');
      // A detail that is already a sentence stands on its own; a list of
      // settings is introduced, rather than bolted on to the step above.
      lines.push(/[a-z]\s+(was|were)\s/i.test(detail) ? `${upperFirst(detail)}.` : `Conditions: ${detail}.`);
    }
    sentences.push(lines.join(' '));
  });
  if (sentences.length) parts.push({ heading: 'Procedure', body: sentences.join(' ') });
  else notes.push('There are no steps written in this procedure yet, so there is nothing to draft from.');

  const samples = samplesMeasured(steps);
  if (samples.length) {
    parts.push({
      heading: 'Samples measured',
      body: `Readings were recorded for ${samples.length} sample${samples.length === 1 ? '' : 's'} (${samples.join(', ')}).`,
    });
  }

  const deviations: string[] = [];
  steps.forEach((step, i) => {
    for (const d of step.deviations ?? []) deviations.push(deviationSentence(d, i + 1));
  });
  if (input.includeDeviations !== false && deviations.length) {
    parts.push({
      heading: 'Departures from the written procedure',
      body: deviations.join(' '),
    });
  }

  if (input.references?.length) {
    parts.push({ heading: 'Based on', body: input.references.map((r) => `- ${r}`).join('\n') });
  }

  // What the student should check before this goes anywhere near a thesis.
  const noDetail = steps.filter((s) => !s.detail?.trim() && !(s.how ?? []).length).length;
  if (noDetail) {
    notes.push(
      `${noDetail} step${noDetail === 1 ? ' has' : 's have'} no amounts, times or settings written down, so the draft cannot say how ${noDetail === 1 ? 'it was' : 'they were'} done.`,
    );
  }
  const undone = steps.filter((s) => !s.done).length;
  if (undone && undone < steps.length) {
    notes.push(`${undone} of the ${steps.length} steps are not ticked off, so this may describe work that is not finished.`);
  }
  const mattering = steps.flatMap((s) => s.deviations ?? []).filter((d) => d.impact === 'yes').length;
  if (mattering) {
    notes.push(`${mattering} of the departures ${mattering === 1 ? 'is' : 'are'} marked as affecting the result — say so in the discussion as well.`);
  }
  if (asWritten) {
    notes.push(
      `${turned} line${turned === 1 ? ' was' : 's were'} turned into the past tense. ${asWritten} ${asWritten === 1 ? 'was' : 'were'} left exactly as you wrote ${asWritten === 1 ? 'it' : 'them'}, because ${asWritten === 1 ? 'it holds' : 'they hold'} more than one instruction, a list or a phrase the app would get wrong — those still read as instructions and need turning around by hand.`,
    );
  }
  notes.push('Every sentence here is your own writing rearranged into the past tense. Read it through before you use it.');

  const text = [
    `# ${input.title}${input.version ? ` (${input.version})` : ''}`,
    ...parts.map((p) => (p.heading ? `## ${p.heading}\n${p.body}` : p.body)),
  ].join('\n\n');

  return { title: input.title, parts, notes, text };
}

/** "a, b and c" */
export function listWords(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

// ------------------------------------------------- reading one record

const fieldText = (rec: Rec, schema: SectionSchema, ...ids: string[]): string => {
  for (const id of ids) {
    const field = schema.fields.find((f) => f.id === id);
    const value = field ? rec.data[field.id] : undefined;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
};

const lines = (text: string): string[] =>
  text
    .split('\n')
    .map((l) => l.trim().replace(/^[-\u2022*]\s*/, ''))
    .filter(Boolean);

/**
 * Everything the draft needs out of one procedure, whether its steps are the
 * app’s step-by-step kind or just a list typed one per line.
 */
export function draftFromRecord(rec: Rec, schema: SectionSchema): DraftInput {
  const stepField = schema.fields.find((f) => f.type === 'steps');
  const raw = stepField ? rec.data[stepField.id] : undefined;
  let steps: StepsValue | null = isSteps(raw) ? raw : null;
  if (!steps) {
    const text = fieldText(rec, schema, 'steps', 'procedure', 'method');
    if (text) steps = stepsFromText(text);
  }
  // Materials written in their own box belong with the ones under the steps.
  const extra = [fieldText(rec, schema, 'materials'), fieldText(rec, schema, 'equipment')].filter(Boolean).join('\n');
  const screens = schema.fields
    .filter((f) => f.type === 'screening')
    .map((f) => ({ label: f.label, value: rec.data[f.id] as ScreeningValue }))
    .filter((x) => isScreening(x.value));
  return {
    screens,
    extraMaterials: lines(extra),
    title: recordTitle(rec, schema),
    version: fieldText(rec, schema, 'version'),
    date: fieldText(rec, schema, 'date'),
    purpose: fieldText(rec, schema, 'purpose', 'aim'),
    steps,
    references: lines(fieldText(rec, schema, 'basedOn', 'references', 'sources')),
  };
}
