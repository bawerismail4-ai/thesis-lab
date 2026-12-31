// "Numerals 1 to 9 in the text are written fully i.e. one, two..." - HMU
// clause 2.14.
//
// Applied to COUNTS ONLY. A measurement keeps its numeral, because "five mL"
// and "three point two" are not how any scientific writing sets out a
// quantity, and the same guideline asks elsewhere for results as absolute
// numbers with their units. So: three batches, but 5 mL; nine levels, but
// 0.4 % w/v; and nothing inside a table is touched at all.

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/**
 * A numeral is left alone when it is:
 *   - followed by a unit or a symbol (5 mL, 3 °C, 40 %, 2.5 h)
 *   - part of a decimal or a range (0.4, 1-9, 3.2)
 *   - part of a name or a number the reader will look up (Table 3.1, n = 3,
 *     pH 6.4, Figure 2.1, grade 3)
 *   - inside a marked hole waiting for an answer
 */
const KEEP_AFTER = /^(?:\s*(?:%|°|±|×|\/|\.\d|,\d|\d|\s*=))/;
/**
 * A digit that follows a full stop or another digit is part of a number -
 * the 4 in 0.4, the 1 in Table 3.1 - and spelling it produced "0.four",
 * which is the sort of thing that would be found by an examiner and not by
 * a spell checker.
 */
const PART_OF_NUMBER = /[\d.]$/;
const UNIT_AFTER =
  /^\s+(?:[mµnkcdh]?(?:[LlgmMsNJVWAKΩ]|Pa|Hz|mol|rpm|min|h|s|day|days|week|weeks|month|months|year|years|°C|%|cm|mm|nm|µm|mL|mg|kg|g|L)\b)/;
/**
 * A numeral that names something keeps its numeral: Table 3.1, pH 6, grade 3,
 * "a gelation grade of at least 3". The naming word may be a few words back -
 * "grade of at least 3" - so this looks within a short window and stops at a
 * sentence boundary, which keeps it from reaching into the sentence before.
 */
const NAMED_BEFORE =
  /\b(?:table|figure|fig\.|chapter|section|grade|ph|level|step|stage|point|n|p|r)\b[^.!?]{0,22}$/i;

export function spellSmallNumbers(text: string, upTo = 9): string {
  return text.replace(/\b(\d)\b/g, (match, digit: string, offset: number) => {
    const n = Number(digit);
    if (n > upTo) return match;
    const before = text.slice(Math.max(0, offset - 48), offset);
    const after = text.slice(offset + match.length);
    if (PART_OF_NUMBER.test(before)) return match;
    if (NAMED_BEFORE.test(before)) return match;
    if (KEEP_AFTER.test(after)) return match;
    if (UNIT_AFTER.test(after)) return match;
    // Inside a hole the app has marked for an answer, leave everything as is.
    const openHole = before.lastIndexOf('[?');
    if (openHole !== -1 && !before.slice(openHole).includes(']')) return match;
    const word = WORDS[n]!;
    // Keep the capital where the sentence started with the numeral.
    const startsSentence = /(?:^|[.!?]\s+|^\s*)$/.test(before);
    return startsSentence ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  });
}
