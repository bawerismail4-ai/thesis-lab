/**
 * Checking the numbers in a chapter against the numbers in the notebook.
 *
 * A thesis is written over months. A number gets typed into chapter 4 in
 * March. In May the batch is remade, the mean moves from 32.4 to 32.9, the
 * notebook is updated, and chapter 4 is not - because nothing anywhere
 * connects the sentence to the reading. The viva finds it.
 *
 * This takes every number in a chapter draft and looks for it in what has
 * actually been recorded. Three things can happen, and the difference between
 * them is the whole value of the exercise:
 *
 *   FOUND     the number in the text matches a recorded value. Nothing to do.
 *             Worth showing, because it is reassuring and because it tells
 *             you the app understood the sentence.
 *
 *   DRIFTED   the number is close to a recorded value but not equal to it.
 *             This is the dangerous one. 32.4 where the notebook says 32.9 is
 *             almost certainly the same measurement, written down before it
 *             changed - not a different measurement that happens to be near.
 *
 *   UNMATCHED the number is nowhere in the data. This is NOT an error. It is
 *             usually a value from the literature, a page number, a year, a
 *             concentration from a method. The app says it could not check
 *             it, and says no more than that.
 *
 * WHAT IT DELIBERATELY DOES NOT DO
 *
 * It does not guess which sentence belongs to which experiment, and it does
 * not rewrite anything. Both would need it to understand the prose, which it
 * cannot, and a tool that silently edited a thesis would be far worse than
 * one that missed a number. It reports; the student decides.
 *
 * It also will not flag a rounded number as drifted. "about 33" where the
 * value is 32.9 is correct English, and an app that argued about it would be
 * switched off within a day.
 */

import { derivationName, derivedFrom, derivedMessage, type DerivedMatch } from './derived';

/** A number as it appears in the prose, with enough around it to find again. */
export interface DraftNumber {
  /** The number itself. */
  value: number;
  /** Exactly as written, so "0.50" is not reported back as "0.5". */
  text: string;
  /** How many digits after the point were written. */
  decimals: number;
  /** Where in the draft, so the student can find the sentence. */
  index: number;
  /** The sentence it sits in, trimmed. */
  context: string;
  /** A unit written immediately after it, if any. */
  unit?: string;
}

/** One recorded value a draft number might be talking about. */
export interface RecordedValue {
  value: number;
  unit?: string;
  /** Where it came from, said the way a person would say it. */
  where: string;
  /** For the link back to the entry. */
  recordId: string;
  fieldId: string;
  /** 'reading' for a single value, 'mean' for a computed mean. */
  kind: 'reading' | 'mean';
}

export type CheckState = 'found' | 'drifted' | 'derived' | 'unmatched' | 'unchecked';

export interface NumberCheck {
  number: DraftNumber;
  state: CheckState;
  /** The recorded value it was matched against, when there is one. */
  match?: RecordedValue;
  /** The arithmetic behind it, when it was worked out rather than recorded. */
  derived?: DerivedMatch;
  /** Said in full, for the student. */
  message: string;
}

/**
 * Numbers that are never worth checking.
 *
 * Years, chapter and figure numbers, and the small integers that appear in
 * every sentence of English prose ("the three batches", "both groups"). A
 * check that flagged "2" in "two-sample t-test" would bury the real findings.
 */
function worthChecking(n: DraftNumber, text: string): boolean {
  const before = text.slice(Math.max(0, n.index - 24), n.index).toLowerCase();
  // Figure 3, Table 2, Chapter 5, Section 1.2, equation 4, reference [12]
  if (/\b(figure|fig\.?|table|tab\.?|chapter|section|sect\.?|equation|eq\.?|appendix|step|stage|ref\.?|reference|page|p\.?|pp\.?)\s*$/i.test(before)) {
    return false;
  }
  // A year on its own.
  if (n.decimals === 0 && n.value >= 1900 && n.value <= 2100) return false;
  // Whole numbers below 10 with no unit: almost always prose, not data.
  if (n.decimals === 0 && Math.abs(n.value) < 10 && !n.unit) return false;
  return true;
}

/**
 * Pull the numbers out of a chapter draft.
 *
 * Deliberately simple: a number is a run of digits with an optional sign,
 * decimal point and exponent. A unit is whatever word or symbol follows it
 * immediately, which is how units are written in prose.
 */
export function numbersInDraft(draft: string): DraftNumber[] {
  const out: DraftNumber[] = [];
  if (!draft) return out;
  // Skip the app's own markers, which carry numbers that are not data.
  const text = draft.replace(/\[\[(?:cite|fig|tab):[^\]]*\]\]/gi, (m) => ' '.repeat(m.length));

  const re = /(?<![\w.])([-+]?\d+(?:[.,]\d+)?(?:\s*[×x]\s*10\s*[-−]?\d+|[eE][-+]?\d+)?)(?!\w)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1];
    const normal = raw.replace(/,(?=\d{1,2}\b)/, '.').replace(/\s+/g, '');
    const value = Number(normal.replace(/[×x]10([-−]?\d+)/, (_, e) => `e${String(e).replace('−', '-')}`));
    if (!Number.isFinite(value)) continue;
    const dec = (normal.split(/[.]/)[1] ?? '').replace(/[eE].*$/, '').length;

    // A unit written right after the number, with at most one space.
    const after = text.slice(m.index + raw.length, m.index + raw.length + 24);
    const u = /^\s?([%‰]|°[CFK]|[A-Za-zµμΩ°][A-Za-zµμ0-9°/·.\u00b7\u2212-]{0,11})/.exec(after);
    let unit = u ? u[1].replace(/[.,;:)]+$/, '') : undefined;
    // An English word is not a unit.
    if (unit && /^(and|or|of|to|in|at|the|a|an|was|were|is|are|times|fold|batches|samples|per)$/i.test(unit)) {
      unit = undefined;
    }

    out.push({
      value,
      text: raw,
      decimals: dec,
      index: m.index,
      context: sentenceAround(text, m.index),
      unit,
    });
  }
  return out;
}

/**
 * A full stop between two digits is a decimal point, not the end of a
 * sentence. Without this the quoted context of "32.4 °C" reads "...was 32."
 * - which is worse than no context at all, because it looks like the app
 * misread the number.
 */
function endsSentence(text: string, i: number): boolean {
  const c = text[i];
  if (c === '\n' || c === '!' || c === '?') return true;
  if (c !== '.') return false;
  return !(/\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? ''));
}

function sentenceAround(text: string, at: number): string {
  let start = at;
  while (start > 0 && !endsSentence(text, start - 1)) start--;
  let end = at;
  while (end < text.length && !endsSentence(text, end)) end++;
  return text.slice(start, Math.min(end + 1, text.length)).trim();
}

/**
 * Was this number written as a rounded version of that one?
 *
 * "33" for 32.9 is rounding, and correct. "32.4" for 32.9 is not: it was
 * written to one decimal, so it is claiming that precision.
 */
export function isRoundingOf(written: DraftNumber, actual: number): boolean {
  const step = Math.pow(10, -written.decimals);
  return Math.abs(written.value - actual) <= step / 2 + Number.EPSILON * Math.abs(actual) * 8;
}

/** How close two numbers are, as a fraction of the bigger one. */
function closeness(a: number, b: number): number {
  const scale = Math.max(Math.abs(a), Math.abs(b));
  if (scale === 0) return 0;
  return Math.abs(a - b) / scale;
}

/**
 * Check one chapter's numbers against the recorded values.
 *
 * `tolerance` is how near a number has to be before the app will say it is
 * probably the same measurement. The default, 5 %, is wide enough to catch a
 * value that moved between drafts and narrow enough not to pair unrelated
 * numbers that happen to be in the same range.
 */
export function checkDraft(
  draft: string,
  recorded: RecordedValue[],
  tolerance = 0.05,
): NumberCheck[] {
  const numbers = numbersInDraft(draft).filter((n) => worthChecking(n, draft));

  return numbers.map((n) => {
    if (recorded.length === 0) {
      return {
        number: n,
        state: 'unchecked',
        message: 'Nothing has been recorded yet to check this against.',
      };
    }

    // Prefer a value whose unit agrees, where both are known.
    const candidates = recorded.filter(
      (r) => !n.unit || !r.unit || sameish(n.unit, r.unit) || closeness(n.value, r.value) === 0,
    );
    const pool = candidates.length ? candidates : recorded;

    // A chapter quotes a mean far more often than it quotes one reading out
    // of a set, so a mean wins a tie - and wins outright when both are within
    // tolerance. Otherwise "32.4" would be reported against whichever single
    // reading happened to be nearest, which is a confusing thing to be shown.
    let best: RecordedValue | undefined;
    let bestGap = Infinity;
    for (const r of pool) {
      const gap = closeness(n.value, r.value);
      const better =
        gap < bestGap
          ? !(best?.kind === 'mean' && r.kind === 'reading' && bestGap <= tolerance)
          : gap === bestGap
            ? r.kind === 'mean' && best?.kind !== 'mean'
            : r.kind === 'mean' && best?.kind === 'reading' && gap <= tolerance;
      if (better) {
        bestGap = Math.min(gap, bestGap);
        best = r;
      }
    }
    if (best) bestGap = closeness(n.value, best.value);

    // Could it have been worked out from the notebook?
    //
    // Tried alongside the recorded match rather than only when there is
    // none, because the two compete. "The mean across the three batches was
    // 31.2" sits within tolerance of batch B2's 31.5 and would be reported
    // as drifted from it - while being exactly the mean of 30.1, 31.5 and
    // 32.0.
    //
    // A derivation has to come out EXACTLY, not merely to the precision the
    // number was written at. "Within rounding" sounds strict and is not: a
    // number written as a whole number accepts anything within half a unit,
    // which on a notebook of a few hundred values some combination always
    // hits. Run against this project's own test data, that wording reported
    // seventy-four numbers in one chapter as "worked out from your data",
    // and explained away a melting point that had genuinely drifted.
    //
    // So the rule is: the student typed what the calculator gave. If they
    // rounded it, the app says it could not check the number, which is
    // honest and leaves them looking. A claim that a number is fine is far
    // more expensive to get wrong than a shrug.
    const worked = derivedFrom(n.value, recorded, tolerance);
    const exact = !!worked && closeness(n.value, worked.value) < 1e-9;

    // A RECORDED VALUE ALWAYS WINS. Where the number sits near something
    // actually measured, that is what the student needs to see, even when
    // some combination of other numbers happens to give it exactly. A
    // chapter saying 32.4 beside a recorded 32.9 is the single most useful
    // thing this screen finds, and burying it under "worked out from your
    // data" would hide the one error worth catching. Run against this
    // project's own test data, 32.4 was exactly the mean of two recorded
    // means - a coincidence, and it was displacing the real finding.
    //
    // The derivation is not thrown away: where it is exact it is added to
    // the drift message, so the student is told both things and decides.
    if (!best || bestGap > tolerance) {
      if (worked && exact) {
        return {
          number: n,
          state: 'derived',
          derived: worked,
          message: derivedMessage(worked),
        };
      }
      return {
        number: n,
        state: 'unmatched',
        message:
          'This number is not in your recorded data. That is often fine \u2014 it may come from a paper, a method or a specification. The app simply cannot check it.',
      };
    }

    if (bestGap === 0 || isRoundingOf(n, best.value)) {
      return {
        number: n,
        state: 'found',
        match: best,
        message:
          bestGap === 0
            ? `Matches ${best.where}.`
            : `Matches ${best.where} (${trim(best.value)}${best.unit ? ' ' + best.unit : ''}), rounded as written.`,
      };
    }

    return {
      number: n,
      state: 'drifted',
      match: best,
      derived: exact ? worked : undefined,
      message:
        `Your chapter says ${n.text}${n.unit ? ' ' + n.unit : ''}, but ${best.where} is ` +
        `${trim(best.value)}${best.unit ? ' ' + best.unit : ''}. These are close enough to be the ` +
        `same measurement, so the chapter was probably written before the data changed. Check which is right.` +
        (exact && worked
          ? ` It is also exactly ${derivationName(worked.kind)} (${worked.working}), which may be a coincidence or may be where it came from.`
          : ''),
    };
  });
}

function sameish(a: string, b: string): boolean {
  const n = (s: string) => s.replace(/[\s.]/g, '').toLowerCase();
  return n(a) === n(b);
}

function trim(n: number): string {
  return String(Number(n.toPrecision(10)));
}

/** A one-line summary for the top of the screen. */
export function draftSummary(checks: NumberCheck[]): string {
  if (checks.length === 0) return 'No numbers in this chapter to check.';
  const drifted = checks.filter((c) => c.state === 'drifted').length;
  const found = checks.filter((c) => c.state === 'found').length;
  const unmatched = checks.filter((c) => c.state === 'unmatched').length;
  const derived = checks.filter((c) => c.state === 'derived').length;
  const parts: string[] = [];
  if (drifted) parts.push(`${drifted} ${drifted === 1 ? 'number does' : 'numbers do'} not match the data`);
  if (found) parts.push(`${found} match`);
  if (derived) parts.push(`${derived} worked out from it`);
  if (unmatched) parts.push(`${unmatched} could not be checked`);
  return parts.join(', ') + '.';
}
