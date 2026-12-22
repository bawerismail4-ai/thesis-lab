// How hard is this passcode to guess? An honest answer, or none at all.
//
// The temptation with a strength meter is to reward typing: a green bar for
// "Sumatriptan2026!" because it has a capital, a digit and a symbol. That is a
// lie \u2014 a cracking program tries exactly that shape first. So this one does
// something closer to what an attacker does: it finds the cheapest description
// of the passcode it can, and reports the size of the search that description
// implies. If it can describe your passcode as "a word from a list, then a
// year", it says so, and the number is small no matter how many symbols are in
// it.
//
// It is still only an estimate, and it is deliberately generous to the
// attacker. It does not know your supervisor's name, your birthday or your
// cat, and a real cracking rig knows all three. That is why the wording it
// returns never promises safety: it says how long a well-funded guess would
// take, and leaves the judgement to you.
import { BITS_PER_WORD, WORDS } from './words';

export interface Strength {
  /** log2 of the estimated number of guesses. */
  bits: number;
  /** The estimated number of guesses, as a number that may be enormous. */
  guesses: number;
  /** 0 = hopeless, 4 = good. Drives the bar. */
  score: 0 | 1 | 2 | 3 | 4;
  /** One line: how long a serious attempt would take. */
  verdict: string;
  /** What is cheap about it, if anything. Empty when nothing stands out. */
  notes: string[];
  /** Words found in it, for the "4 or more words" rule. */
  words: string[];
}

const WORD_SET = new Set(WORDS);

/** Words a passcode is built from, as the person typed them. */
export function wordsIn(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z']+/)
    .filter((w) => w.length >= 3);
}

/** Words that are really words, not just letter runs. */
export function knownWordsIn(text: string): string[] {
  return wordsIn(text).filter((w) => WORD_SET.has(w));
}

// The 10 000 passcodes that between them open a large share of accounts, in
// the shape people actually type them. Kept short on purpose: a longer list
// would not change the verdict, because anything on it scores zero anyway.
const COMMON = new Set([
  'password', 'passcode', '123456', '12345678', '123456789', '1234567890', 'qwerty', 'qwertyuiop',
  'abc123', 'letmein', 'welcome', 'monkey', 'dragon', 'iloveyou', 'admin', 'login', 'master',
  'sunshine', 'princess', 'football', 'baseball', 'superman', 'batman', 'trustno1', 'starwars',
  'thesis', 'research', 'student', 'university', 'laboratory', 'chemistry', 'pharmacy',
  'sumatriptan', 'gellan', 'mannitol', 'nasal', 'gel', 'insitu',
]);

/**
 * Words anybody guessing at THIS notebook would try first: the drug, the
 * polymer, the route, the degree. A word from this handful is worth far less
 * than a word from the big list, so it is charged as one of about sixty.
 */
export const PROJECT_WORDS = new Set([
  'sumatriptan', 'succinate', 'gellan', 'acyl', 'mannitol', 'maltoside', 'dodecyl', 'ddm',
  'nasal', 'intranasal', 'nose', 'gel', 'insitu', 'situ', 'spray', 'migraine', 'serotonin',
  'triptan', 'thesis', 'master', 'masters', 'pharmacy', 'pharmaceutics', 'lab', 'laboratory',
  'supervisor', 'formulation', 'batch', 'viscosity', 'rheology', 'mucosa', 'gelation',
]);
const PROJECT_BITS = 6; // log2(64), generously more than the list above holds

const CLASSES: { re: RegExp; size: number }[] = [
  { re: /[a-z]/, size: 26 },
  { re: /[A-Z]/, size: 26 },
  { re: /[0-9]/, size: 10 },
  { re: /[ ]/, size: 1 },
  { re: /[^a-zA-Z0-9 ]/, size: 33 },
];

/** The size of the alphabet somebody would have to search, character by character. */
export function alphabetSize(text: string): number {
  let size = 0;
  for (const c of CLASSES) if (c.re.test(text)) size += c.size;
  return Math.max(size, 1);
}

/** Does the whole thing repeat one short run? "abcabcabc", "aaaaaaaa". */
export function repeatedRun(text: string): string | null {
  for (let len = 1; len <= text.length / 2; len++) {
    const unit = text.slice(0, len);
    if (text.length % len === 0 && unit.repeat(text.length / len) === text) return unit;
  }
  return null;
}

/** A run of keys next to each other, or of letters in order: "qwerty", "abcd", "4321". */
export function longestSequence(text: string): number {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'abcdefghijklmnopqrstuvwxyz', '0123456789'];
  const low = text.toLowerCase();
  let best = 0;
  for (const row of rows) {
    const back = [...row].reverse().join('');
    for (const line of [row, back]) {
      for (let i = 0; i < low.length; i++) {
        for (let len = low.length - i; len >= 3; len--) {
          if (line.includes(low.slice(i, i + len))) {
            best = Math.max(best, len);
            break;
          }
        }
      }
    }
  }
  return best;
}

/** A four-digit run that reads as a year somebody might pick. */
const YEAR = /(19[5-9][0-9]|20[0-4][0-9])/;

/**
 * Estimate the number of guesses, in bits, and say what it would cost.
 *
 * `rounds` is how many rounds of PBKDF2 stand between a guess and an answer,
 * which is what turns a number of guesses into a length of time.
 */
export function strength(text: string, rounds: number): Strength {
  const notes: string[] = [];
  const words = knownWordsIn(text);
  if (!text) {
    return { bits: 0, guesses: 0, score: 0, verdict: 'Nothing typed yet.', notes: [], words: [] };
  }

  // 1. Character-by-character: the honest ceiling, before anything cheaper.
  let bits = text.length * Math.log2(alphabetSize(text));

  // 2. Is it a list of words? Then the cheaper description is the list, not
  //    the letters: a cracking program feeds it word lists first.
  //
  //    Every run of three letters or more is charged as one word, whether or
  //    not it is on this app's own list — a guessing program's word list is
  //    far longer than this one, and the point is to be generous to the
  //    attacker, not to flatter the person typing.
  const runs = wordsIn(text);
  const lettersInRuns = runs.join('').length;
  const projectRuns = runs.filter((w) => PROJECT_WORDS.has(w));
  const wordCost = runs.reduce((sum, w) => sum + (PROJECT_WORDS.has(w) ? PROJECT_BITS : BITS_PER_WORD), 0);
  if (runs.length >= 2 && lettersInRuns >= text.replace(/[^a-zA-Z]/g, '').length * 0.8) {
    const leftover = text.replace(/[a-zA-Z]/g, '');
    const asPhrase =
      wordCost +
      leftover.length * Math.log2(alphabetSize(leftover || 'a')) +
      // Capitalising the first letter of each word is one of a handful of
      // habits, not 2^n independent choices — and costs nothing at all when
      // there are no capitals to place.
      (/[A-Z]/.test(text) ? Math.min(runs.length, 3) : 0);
    if (asPhrase < bits) {
      bits = asPhrase;
      if (runs.length < 4) {
        notes.push(`It reads as ${runs.length} word${runs.length === 1 ? '' : 's'}, and word lists are the first thing a guessing program tries.`);
      }
    }
  } else if (runs.length === 1 && lettersInRuns >= text.length - 4 && !repeatedRun(text)) {
    bits = Math.min(bits, wordCost + 4);
    notes.push('It is one word with a little decoration, which is the very first pattern tried.');
  }
  if (projectRuns.length > 0) {
    notes.push(
      projectRuns.length === runs.length
        ? 'Every word in it is about this very project, and that is where anyone guessing would start.'
        : `It contains "${projectRuns[0]}", which anyone who knows what you are working on would try.`,
    );
  }

  // 3. Known-bad passcodes: these are tried in the first second.
  const bare = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (COMMON.has(bare) || COMMON.has(text.toLowerCase())) {
    bits = Math.min(bits, 12);
    notes.push('This is on the list of passcodes that get tried first. Please use something else.');
  }
  for (const c of COMMON) {
    // Only when the known word is most of what was typed: "gellan gum nasal
    // gel" is not "gellan" with noise around it.
    if (c.length >= 5 && bare.includes(c) && c.length >= bare.length * 0.6) {
      bits = Math.min(bits, 14 + (bare.length - c.length) * 3);
      notes.push(`It is built around "${c}", which anyone guessing at this notebook would try early.`);
      break;
    }
  }

  // 4. Shapes that collapse the search.
  const unit = repeatedRun(text);
  if (unit) {
    bits = Math.min(bits, unit.length * Math.log2(alphabetSize(unit)) + 4);
    notes.push(`It is "${unit}" repeated, so it is no harder to guess than "${unit}" itself.`);
  }
  const seq = longestSequence(text);
  if (seq >= 4) {
    bits -= Math.min(bits * 0.5, (seq - 2) * 2.5);
    notes.push('It contains a run of keys that sit next to each other, which is guessed early.');
  }
  if (YEAR.test(text)) {
    bits -= 6;
    notes.push('A year is one of about a hundred choices, not one in ten thousand.');
  }
  if (new Set(text).size <= 3 && text.length > 4) {
    bits = Math.min(bits, 10);
    notes.push('It uses only a couple of different characters.');
  }

  bits = Math.max(0, bits);
  const guesses = Math.pow(2, bits);
  const score = bits < 28 ? 0 : bits < 40 ? 1 : bits < 50 ? 2 : bits < 60 ? 3 : 4;
  return { bits, guesses, score, verdict: verdictFor(bits, rounds), notes, words };
}

/**
 * How many guesses a serious attacker gets through in a second.
 *
 * A high-end graphics card manages roughly a billion SHA-256 compressions a
 * second. PBKDF2-HMAC-SHA256 costs two compressions per round, so one guess at
 * `rounds` rounds costs about 2 \u00d7 rounds of them. A hundred such cards is a
 * realistic rented rig, and that is the figure used here \u2014 generous to the
 * attacker on purpose, so the answer is never rosier than the truth.
 */
export const GPU_SHA256_PER_SECOND = 1e9;
export const ATTACK_CARDS = 100;

export function guessesPerSecond(rounds: number): number {
  return (GPU_SHA256_PER_SECOND * ATTACK_CARDS) / (2 * Math.max(rounds, 1));
}

export function humanDuration(seconds: number): string {
  if (!isFinite(seconds)) return 'longer than anyone will wait';
  const minute = 60, hour = 3600, day = 86_400, year = 31_557_600;
  if (seconds < 1) return 'less than a second';
  if (seconds < minute) return `${Math.round(seconds)} seconds`;
  if (seconds < hour) return `${Math.round(seconds / minute)} minutes`;
  if (seconds < day) return `${Math.round(seconds / hour)} hours`;
  if (seconds < 60 * day) return `${Math.round(seconds / day)} days`;
  if (seconds < year) return `${Math.round(seconds / (day * 30))} months`;
  if (seconds < 1e3 * year) return `${Math.round(seconds / year).toLocaleString('en-GB')} years`;
  if (seconds < 1e6 * year) return `${Math.round(seconds / (1e3 * year)).toLocaleString('en-GB')} thousand years`;
  if (seconds < 1e9 * year) return `${Math.round(seconds / (1e6 * year)).toLocaleString('en-GB')} million years`;
  if (seconds < 1e12 * year) return `${Math.round(seconds / (1e9 * year)).toLocaleString('en-GB')} billion years`;
  return 'longer than the universe has existed';
}

export function verdictFor(bits: number, rounds: number): string {
  // Half the search, on average, is what it takes to find one passcode.
  const seconds = Math.pow(2, bits - 1) / guessesPerSecond(rounds);
  return `About ${humanDuration(seconds)} for someone with a hundred graphics cards and your backup file.`;
}

// ---------------------------------------------------------------------------
// The rule the app enforces
// ---------------------------------------------------------------------------

export const MIN_CHARS = 10;
export const MIN_WORDS = 4;

export interface PasscodeRule {
  ok: boolean;
  /** Why not, in plain words. Empty when it passes. */
  reason: string;
}

/**
 * Ten characters, or four words. Four short words beat ten random characters
 * on both counts \u2014 harder to guess and easier to remember \u2014 so either is let
 * through, and the meter beside it says which is which.
 */
export function passcodeRule(text: string): PasscodeRule {
  const words = wordsIn(text).length;
  if (text.length >= MIN_CHARS) return { ok: true, reason: '' };
  if (words >= MIN_WORDS) return { ok: true, reason: '' };
  if (words >= 2) {
    return {
      ok: false,
      reason: `A passphrase needs ${MIN_WORDS} words or more \u2014 you have ${words}. Or make it ${MIN_CHARS} characters long.`,
    };
  }
  return {
    ok: false,
    reason: `Use at least ${MIN_CHARS} characters, or ${MIN_WORDS} words with spaces between them.`,
  };
}

// ---------------------------------------------------------------------------
// Suggesting one
// ---------------------------------------------------------------------------

/** A number from 0 to max-1, drawn evenly, with no bias from the modulo. */
function randomBelow(max: number): number {
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

/** Words drawn at random from the list, with no word twice. */
/**
 * Six words drawn at random: the strongest thing most people will ever
 * willingly type, and easy to remember because it is nonsense you can picture.
 *
 * Words to do with this project are left out of the draw. The meter itself
 * charges them less, because anyone guessing at a thesis notebook would try
 * "gellan" and "mannitol" early, and it would be absurd for the app to suggest
 * a phrase its own meter then marks down.
 */
export function suggestPassphrase(count = 6): string {
  // Two kinds of word are left out of the draw, both because the meter itself
  // marks them down and it would be absurd for the app to suggest a phrase
  // and then tell the person it is only "good":
  //   - words about this project (gellan, mannitol, thesis), which anyone
  //     guessing at a thesis notebook would try early;
  //   - words hiding a run of neighbouring keys, such as the "erty" inside
  //     "liberty", which guessing programs try early too.
  const pool = WORDS.filter((w) => !PROJECT_WORDS.has(w) && longestSequence(w) < 4);
  const out: string[] = [];
  while (out.length < count) {
    const w = pool[randomBelow(pool.length)];
    if (!out.includes(w)) out.push(w);
  }
  return out.join(' ');
}
