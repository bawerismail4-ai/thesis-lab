/**
 * What your n actually is.
 *
 * This is the most common statistical error in formulation work, and it is
 * the one an examiner looks for. You prepare one batch of gel. You take three
 * samples from it. You measure each. You now have three numbers, and it is
 * extremely tempting to call that n = 3 - the software will happily do it,
 * the p-value comes out small, and the thesis says the formulations differ.
 *
 * They are not three batches. They are one batch measured three times. The
 * three numbers tell you how repeatable your SAMPLING or your INSTRUMENT is.
 * They tell you nothing about how repeatable your FORMULATION is, which is
 * what a comparison between formulations needs. Treating them as independent
 * inflates the degrees of freedom, shrinks the p-value, and produces a
 * significant result out of a single preparation.
 *
 * The name for it is pseudo-replication, and the reason it survives into so
 * many theses is that nothing in the usual tools ever asks the question.
 *
 * THREE KINDS OF REPEAT
 *
 *   batches   independently prepared. Different weighings, different
 *             dissolutions, different days if possible. These are the only
 *             ones that are independent for a question about the formulation.
 *   samples   several aliquots taken from ONE preparation. Tells you about
 *             homogeneity.
 *   readings  the same sample measured several times, or injected several
 *             times. Tells you about the instrument.
 *
 * WHAT THE APP DOES ABOUT IT
 *
 * It asks, once, what the numbers are. Then:
 *
 *   - For a question about the formulation, only `batches` counts towards n.
 *     Samples and readings are collapsed to their mean, which is the correct
 *     thing to do with nested data and is what a statistician would tell you.
 *   - For a question about ONE batch - is it uniform, is it on target, is the
 *     method repeatable - samples and readings are exactly right, and the app
 *     says so rather than nagging.
 *
 * So the question being asked is part of the check. A guard that simply
 * refused to run a test on three samples would be wrong half the time and
 * would be switched off, which helps nobody.
 */

export type ReplicationKind = 'batches' | 'samples' | 'readings' | 'unstated';

/** What the numbers are being used to answer. */
export type StatQuestion =
  /** Do these formulations/batches differ? Needs independent preparations. */
  | 'betweenFormulations'
  /** Is this one batch uniform, on target, or the method repeatable? */
  | 'withinOneBatch';

export const REPLICATION_KINDS: { id: ReplicationKind; name: string; note: string }[] = [
  {
    id: 'batches',
    name: 'Separate preparations',
    note: 'Each number comes from its own batch, weighed and made up separately. These are independent.',
  },
  {
    id: 'samples',
    name: 'Samples from one batch',
    note: 'Several aliquots taken from a single preparation. These tell you how uniform that batch is.',
  },
  {
    id: 'readings',
    name: 'Repeat readings of one sample',
    note: 'The same sample measured or injected more than once. These tell you about the instrument.',
  },
  {
    id: 'unstated',
    name: 'Not said yet',
    note: 'The app will ask before it reports anything that depends on it.',
  },
];

export function kindName(k: ReplicationKind): string {
  return REPLICATION_KINDS.find((r) => r.id === k)?.name ?? k;
}

/**
 * How many independent units a set of numbers really holds, for a given
 * question.
 *
 * For a question about the formulation, a set of samples or readings is ONE
 * independent unit however many numbers it contains. For a question about a
 * single batch, each reading counts.
 */
export function independentN(kind: ReplicationKind, count: number, question: StatQuestion): number {
  if (count <= 0) return 0;
  if (question === 'withinOneBatch') return count;
  if (kind === 'batches') return count;
  if (kind === 'unstated') return count; // not yet known; the warning says so
  return 1;
}

export interface ReplicationVerdict {
  /** 'ok' | 'collapse' | 'ask' | 'tooFew' */
  state: 'ok' | 'collapse' | 'ask' | 'tooFew';
  /** Said in full, for the student. */
  message: string;
  /** What the app will report as n if it goes ahead. */
  reportedN: number[];
  /** What a reader should be told the numbers are, for the methods section. */
  sentence: string;
}

/**
 * Judge one or more groups of numbers before a test is reported.
 *
 * `groups` is what the student has in front of them: how many numbers in each
 * and what those numbers are.
 */
/** A list a person would read aloud: "a, b and c", not "a and b and c". */
export function listOf(xs: string[]): string {
  if (xs.length === 0) return '';
  if (xs.length === 1) return xs[0];
  if (xs.length === 2) return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

export function judgeReplication(
  groups: { name: string; count: number; kind: ReplicationKind }[],
  question: StatQuestion,
): ReplicationVerdict {
  const live = groups.filter((g) => g.count > 0);
  if (live.length === 0) {
    return { state: 'tooFew', message: 'There are no numbers yet.', reportedN: [], sentence: '' };
  }

  const ns = live.map((g) => independentN(g.kind, g.count, question));

  if (question === 'withinOneBatch') {
    const kinds = [...new Set(live.map((g) => g.kind))];
    const within = kinds.every((k) => k === 'samples' || k === 'readings');
    return {
      state: 'ok',
      message: within
        ? 'These are repeats within one batch, and the question is about that batch, so every reading counts. This is the right way round.'
        : 'The question is about a single batch, so every reading counts towards n.',
      reportedN: ns,
      sentence: sentenceFor(live, question),
    };
  }

  const unstated = live.filter((g) => g.kind === 'unstated');
  if (unstated.length) {
    return {
      state: 'ask',
      message: `Before this can be reported, say what ${unstated.length === 1 ? `the numbers in ${unstated[0].name} are` : 'these numbers are'}: separate preparations, samples from one batch, or repeat readings of one sample. It changes what n is, and it changes the p-value.`,
      reportedN: ns,
      sentence: '',
    };
  }

  const nested = live.filter((g) => g.kind !== 'batches');
  if (nested.length) {
    const one = nested.length === 1;
    const sameKind = new Set(nested.map((g) => g.kind)).size === 1;
    const sameCount = new Set(nested.map((g) => g.count)).size === 1;
    const what = (k: ReplicationKind) =>
      k === 'samples' ? 'samples from one batch' : 'readings of one sample';

    // With one or two groups it is worth naming each in full. With five it is
    // not: "A and B and C and D and E" is a wall, and the reader stops at the
    // second "and". So the message collapses as the list grows.
    const subject = one
      ? `${nested[0].name} (${nested[0].count} ${what(nested[0].kind)})`
      : sameKind && sameCount
        ? `${listOf(nested.map((g) => g.name))} are each ${nested[0].count} ${what(nested[0].kind)}, so they`
        : listOf(nested.map((g) => `${g.name} (${g.count} ${what(g.kind)})`));

    const counts = sameCount
      ? `n = ${nested[0].count}`
      : listOf(nested.map((g) => `n = ${g.count}`));

    return {
      state: 'collapse',
      message:
        `${subject} ${one ? 'is' : 'are'} not ${one ? 'an independent preparation' : 'independent preparations'}. ` +
        `For a question about the formulation ${one ? 'it counts' : 'each counts'} as one measurement. ` +
        `Reporting ${counts} here would claim a reproducibility you have not measured \u2014 it is the error examiners look for. ` +
        `Prepare ${one ? 'the formulation' : 'each formulation'} again, on its own weighing, to get a second independent value.`,
      reportedN: ns,
      sentence: sentenceFor(live, question),
    };
  }

  const tooFew = live.filter((_, i) => ns[i] < 2);
  if (tooFew.length) {
    return {
      state: 'tooFew',
      message: `${listOf(tooFew.map((g) => g.name))} ${tooFew.length === 1 ? 'has' : 'have'} only one independent preparation, which is not enough to say anything about spread.`,
      reportedN: ns,
      sentence: sentenceFor(live, question),
    };
  }

  return {
    state: 'ok',
    message: `Every group is a set of separate preparations, so n is ${listOf(ns.map(String))} as reported.`,
    reportedN: ns,
    sentence: sentenceFor(live, question),
  };
}

/**
 * The sentence to put in the methods section.
 *
 * Journals and examiners both want this said explicitly, and almost nobody
 * writes it, because by the time the thesis is being written nobody can
 * remember. The app knows, so it writes it.
 */
export function sentenceFor(
  groups: { name: string; count: number; kind: ReplicationKind }[],
  question: StatQuestion,
): string {
  const live = groups.filter((g) => g.count > 0);
  if (!live.length) return '';
  const parts = live.map((g) => {
    switch (g.kind) {
      case 'batches':
        return `${g.name}: n = ${g.count} independently prepared batches`;
      case 'samples':
        return `${g.name}: ${g.count} samples taken from a single batch (n = 1 preparation)`;
      case 'readings':
        return `${g.name}: ${g.count} repeat readings of one sample (n = 1 preparation)`;
      default:
        return `${g.name}: ${g.count} values, kind of replicate not recorded`;
    }
  });
  const tail =
    question === 'withinOneBatch'
      ? ' Values describe variation within a single batch and are not a measure of batch-to-batch reproducibility.'
      : '';
  return `${parts.join('; ')}.${tail}`;
}

/**
 * Two groups pulled from the SAME record are the same batch.
 *
 * A different shape of the same error: not "three samples called n = 3" but
 * "this batch compared with itself", which can happen by accident when two
 * columns of the same entry are chosen from a list of saved numbers.
 */
export function sameSourceWarning(aId: string | undefined, bId: string | undefined): string | undefined {
  if (!aId || !bId) return undefined;
  const recA = aId.split('|')[0];
  const recB = bId.split('|')[0];
  if (recA && recA === recB) {
    return 'Both sets of numbers come from the same entry, so this compares a batch with itself. Any difference found is between two measurements of one preparation, not between formulations.';
  }
  return undefined;
}
