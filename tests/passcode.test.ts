import { describe, expect, it } from 'vitest';
import {
  ATTACK_CARDS,
  GPU_SHA256_PER_SECOND,
  MIN_CHARS,
  MIN_WORDS,
  PROJECT_WORDS,
  alphabetSize,
  guessesPerSecond,
  humanDuration,
  knownWordsIn,
  longestSequence,
  passcodeRule,
  repeatedRun,
  strength,
  suggestPassphrase,
  wordsIn,
} from '../src/core/passcode';
import { BITS_PER_WORD, WORDS } from '../src/core/words';

const R = 2_000_000;
const bits = (p: string) => strength(p, R).bits;

// ---------------------------------------------------------------------------
// The word list the suggester draws from
// ---------------------------------------------------------------------------

describe('the word list', () => {
  it('is long enough for the strength it claims', () => {
    expect(WORDS.length).toBeGreaterThan(1500);
    expect(BITS_PER_WORD).toBeCloseTo(Math.log2(WORDS.length), 10);
    // Six words must be worth more than sixty bits, or the suggestion is not
    // worth suggesting.
    expect(BITS_PER_WORD * 6).toBeGreaterThan(60);
  });

  it('holds only short, plain, lower-case words, each one once', () => {
    expect(new Set(WORDS).size).toBe(WORDS.length);
    for (const w of WORDS) {
      expect(w).toMatch(/^[a-z]{3,7}$/);
    }
  });

  it('holds nothing to do with this project, so a suggestion never does', () => {
    for (const w of WORDS) expect(PROJECT_WORDS.has(w)).toBe(false);
  });

  it('has no word that is just the plural of another', () => {
    const set = new Set(WORDS);
    const plurals = WORDS.filter((w) => w.endsWith('s') && set.has(w.slice(0, -1)));
    expect(plurals).toEqual([]);
  });

  it('never has both halves of a pair that sound the same', () => {
    const set = new Set(WORDS);
    const pairs = [
      ['meet', 'meat'], ['peace', 'piece'], ['pair', 'pear'], ['tail', 'tale'],
      ['wait', 'weight'], ['hole', 'whole'], ['flower', 'flour'], ['bear', 'bare'],
      ['sail', 'sale'], ['steel', 'steal'], ['their', 'there'],
    ];
    for (const [a, b] of pairs) expect(set.has(a) && set.has(b)).toBe(false);
  });
});

describe('suggesting a passphrase', () => {
  it('gives six different words, with spaces, that pass the rule', () => {
    for (let i = 0; i < 40; i++) {
      const phrase = suggestPassphrase();
      const parts = phrase.split(' ');
      expect(parts).toHaveLength(6);
      expect(new Set(parts).size).toBe(6);
      for (const p of parts) expect(WORDS).toContain(p);
      expect(passcodeRule(phrase).ok).toBe(true);
      expect(strength(phrase, R).score).toBe(4);
      // A suggestion must never contain a word about this project: the meter
      // charges those less, because they are the first a guesser would try.
      for (const p of parts) expect(PROJECT_WORDS.has(p)).toBe(false);
    }
  });

  it('does not give the same phrase twice', () => {
    const seen = new Set(Array.from({ length: 50 }, () => suggestPassphrase()));
    expect(seen.size).toBe(50);
  });

  it('can be asked for a different number of words', () => {
    expect(suggestPassphrase(4).split(' ')).toHaveLength(4);
    expect(suggestPassphrase(8).split(' ')).toHaveLength(8);
  });
});

// ---------------------------------------------------------------------------
// The rule the app enforces
// ---------------------------------------------------------------------------

describe('ten characters, or four words', () => {
  it('lets ten characters through', () => {
    expect(passcodeRule('x'.repeat(MIN_CHARS)).ok).toBe(true);
    expect(passcodeRule('abcdefghij').ok).toBe(true);
  });

  it('lets four words through even when they are short', () => {
    expect('cat dog bat owl'.length).toBeLessThan(MIN_CHARS + 6);
    expect(passcodeRule('cat dog bat owl').ok).toBe(true);
    expect(MIN_WORDS).toBe(4);
  });

  it('turns away anything shorter, and says what would fix it', () => {
    expect(passcodeRule('short').ok).toBe(false);
    expect(passcodeRule('short').reason).toMatch(/at least 10 characters, or 4 words/);
    expect(passcodeRule('abc123').ok).toBe(false);
  });

  it('counts the words someone has already typed when it asks for more', () => {
    const r = passcodeRule('cat dog');
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/needs 4 words or more — you have 2/);
  });

  it('does not count two-letter fragments as words', () => {
    expect(passcodeRule('a b c d').ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The estimate itself
// ---------------------------------------------------------------------------

describe('reading the passcode the way a guessing program would', () => {
  it('finds the words in it, whatever the punctuation', () => {
    expect(wordsIn('river candle maple')).toEqual(['river', 'candle', 'maple']);
    expect(wordsIn('River-Candle_Maple')).toEqual(['river', 'candle', 'maple']);
    expect(knownWordsIn('river zzqqxx maple')).toEqual(['river', 'maple']);
  });

  it('sizes the alphabet by what is actually in it, not by what might be', () => {
    expect(alphabetSize('abc')).toBe(26);
    expect(alphabetSize('abcABC')).toBe(52);
    expect(alphabetSize('abc123')).toBe(36);
    expect(alphabetSize('abc!')).toBe(59);
  });

  it('sees a repeated run for what it is', () => {
    expect(repeatedRun('aaaa')).toBe('a');
    expect(repeatedRun('abcabcabc')).toBe('abc');
    expect(repeatedRun('abcabd')).toBe(null);
  });

  it('sees a run of neighbouring keys', () => {
    expect(longestSequence('qwerty')).toBe(6);
    expect(longestSequence('abcdef')).toBe(6);
    expect(longestSequence('4321')).toBe(4);
    expect(longestSequence('xq7m')).toBe(0);
  });
});

describe('what the meter says', () => {
  it('gives nothing a score for being empty', () => {
    const s = strength('', R);
    expect(s.score).toBe(0);
    expect(s.verdict).toBe('Nothing typed yet.');
  });

  it('calls out the passcodes that get tried first', () => {
    for (const p of ['password', '12345678', 'qwerty', 'letmein']) {
      const s = strength(p, R);
      expect(s.score).toBe(0);
      expect(s.notes.join(' ')).toMatch(/tried/);
      expect(bits(p)).toBeLessThan(20);
    }
  });

  it('is not fooled by a capital, a digit and an exclamation mark', () => {
    // The classic "strong-looking" passcode. A word plus a year plus a symbol
    // must score worse than four plain words, not better.
    expect(bits('Sumatriptan2026!')).toBeLessThan(bits('river candle maple otter'));
    expect(strength('Sumatriptan2026!', R).score).toBe(0);
    expect(strength('Thesis2026!', R).score).toBe(0);
  });

  it('charges a word as a word, whether or not it is on this app\u2019s list', () => {
    // "correct horse battery staple" has three words this app has never heard
    // of, and must still be priced as four words, not as 28 random letters.
    const famous = strength('correct horse battery staple', R);
    expect(famous.bits).toBeLessThan(50);
    expect(famous.bits).toBeGreaterThan(38);
  });

  it('prices a suggested passphrase at exactly what it is worth', () => {
    const phrase = suggestPassphrase(6);
    // Six words, all lower case, nothing else: the estimate should be the
    // honest six times the per-word figure, give or take a fraction.
    expect(strength(phrase, R).bits).toBeCloseTo(BITS_PER_WORD * 6, 5);
  });

  it('knows that words about this very project are the first ones tried', () => {
    const about = strength('gellan gum nasal gel', R);
    const plain = strength('river candle maple otter', R);
    expect(about.bits).toBeLessThan(plain.bits);
    expect(about.notes.join(' ')).toMatch(/this project|what you are working on/);
    expect(PROJECT_WORDS.has('sumatriptan')).toBe(true);
  });

  it('does not reward repetition or a run of keys', () => {
    expect(strength('aaaaaaaaaaaa', R).score).toBe(0);
    expect(strength('abcabcabcabc', R).score).toBe(0);
    expect(strength('qwertyuiop12', R).score).toBe(0);
  });

  it('rewards real length and real randomness', () => {
    expect(strength('T7#qL2vXz9!bW', R).score).toBe(4);
    expect(strength('river candle maple otter spoon kettle', R).score).toBe(4);
  });

  it('never claims more than the attacker-friendly arithmetic allows', () => {
    // A hundred cards, two compressions a round: the figure the verdict rests
    // on, spelled out here so a change to it has to be deliberate.
    expect(GPU_SHA256_PER_SECOND).toBe(1e9);
    expect(ATTACK_CARDS).toBe(100);
    expect(guessesPerSecond(R)).toBeCloseTo(25_000, 0);
    // Ten times the rounds, a tenth of the guesses.
    expect(guessesPerSecond(200_000)).toBeCloseTo(250_000, 0);
  });

  it('turns a length of time into something a person can picture', () => {
    expect(humanDuration(0.5)).toBe('less than a second');
    expect(humanDuration(90)).toBe('2 minutes');
    expect(humanDuration(7200)).toBe('2 hours');
    expect(humanDuration(86_400 * 3)).toBe('3 days');
    expect(humanDuration(31_557_600 * 5)).toBe('5 years');
    expect(humanDuration(31_557_600 * 5e3)).toBe('5 thousand years');
    expect(humanDuration(31_557_600 * 5e9)).toBe('5 billion years');
    expect(humanDuration(Infinity)).toBe('longer than anyone will wait');
  });

  it('says how long, not whether it is "strong"', () => {
    const s = strength('river candle maple otter spoon kettle', R);
    expect(s.verdict).toMatch(/^About .* for someone with a hundred graphics cards/);
    expect(s.verdict).not.toMatch(/\bsafe\b|\bsecure\b|unbreakable/);
  });

  it('gets harder to crack as the rounds go up, by the same factor', () => {
    const phrase = 'river candle maple otter';
    const slow = Math.pow(2, strength(phrase, 2_000_000).bits - 1) / guessesPerSecond(2_000_000);
    const fast = Math.pow(2, strength(phrase, 600_000).bits - 1) / guessesPerSecond(600_000);
    expect(slow / fast).toBeCloseTo(2_000_000 / 600_000, 6);
  });
});

describe('the suggestion never offers a word its own meter marks down', () => {
  it('scores four out of four, every time, over many draws', () => {
    for (let i = 0; i < 150; i++) {
      const phrase = suggestPassphrase();
      const s = strength(phrase, R);
      expect(s.score, `${phrase} scored ${s.score}: ${s.notes.join(' ')}`).toBe(4);
    }
  });

  it('never slips in a word that hides a run of neighbouring keys', () => {
    for (let i = 0; i < 100; i++) {
      for (const w of suggestPassphrase().split(' ')) {
        expect(longestSequence(w), `"${w}" hides a keyboard run`).toBeLessThan(4);
      }
    }
  });

  it('still gives exactly the number of words it was asked for', () => {
    expect(suggestPassphrase(4).split(' ')).toHaveLength(4);
    expect(suggestPassphrase(8).split(' ')).toHaveLength(8);
  });
});
