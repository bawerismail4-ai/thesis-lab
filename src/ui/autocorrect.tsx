import { useCallback, useEffect, useRef, useState } from 'react';
import { autocorrect, corrections, unknownWords, replaceAt } from '../calc/spelling';
import { loadDictionary, myFixes, myWords } from './spell';
import { usePrefs, vault } from './store';

/** Your own corrections, loaded once after unlocking. */
export function useMyFixes(): Record<string, string> {
  const [fixes, setFixes] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    myFixes(vault)
      .then((f) => alive && setFixes(f))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return fixes;
}

/** Corrects a piece of text, unless you switched correction off. */
export function useCorrector() {
  const { prefs } = usePrefs();
  const fixes = useMyFixes();
  return useCallback(
    (text: string) => {
      if (!prefs.autocorrect || !text) return { text, changed: [] as { from: string; to: string }[] };
      const changed = corrections(text, { custom: fixes });
      return { text: autocorrect(text, { custom: fixes }), changed };
    },
    [prefs.autocorrect, fixes],
  );
}

/** A text box that corrects itself when you leave it. */
export function CorrectingText({
  id,
  multiline,
  value,
  onChange,
  placeholder,
  rows,
  onEnter,
}: {
  id?: string;
  multiline?: boolean;
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  rows?: number;
  onEnter?: () => void;
}) {
  const correct = useCorrector();
  const [note, setNote] = useState<{ words: { from: string; to: string }[]; before: string; after: string } | null>(null);
  const seen = useRef(value);

  // The note belongs to the text it corrected: clear it when the box is
  // emptied or filled from somewhere else (for example after sending).
  useEffect(() => {
    if (note && value !== note.after) setNote(null);
    seen.current = value;
  }, [value, note]);

  const blur = () => {
    const { text, changed } = correct(value ?? '');
    if (text !== value) {
      onChange(text);
      setNote({ words: changed, before: value, after: text });
    }
  };
  const common = {
    id,
    value: value ?? '',
    placeholder,
    spellCheck: true,
    onBlur: blur,
    onChange: (e: { target: { value: string } }) => {
      if (note) setNote(null);
      onChange(e.target.value);
    },
  };

  return (
    <>
      {multiline ? (
        <textarea {...common} rows={rows} onKeyDown={undefined} />
      ) : (
        <input
          {...common}
          type="text"
          onKeyDown={(e) => {
            if (onEnter && e.key === 'Enter') {
              e.preventDefault();
              blur();
              onEnter();
            }
          }}
        />
      )}
      {note && (
        <span className="help corrected">
          ✓ Corrected
          {note.words.length ? `: ${note.words.map((w) => `${w.from} → ${w.to}`).join(', ')}` : ' spacing and capitals'}{' '}
          <button
            type="button"
            className="ghost small"
            onClick={() => {
              onChange(note.before);
              setNote(null);
            }}
          >
            Undo
          </button>
        </span>
      )}
    </>
  );
}

export interface SpellProblem {
  fieldId: string;
  fieldLabel: string;
  word: string;
  start: number;
  suggestions: string[];
}

/** Checks every text field of an entry against the built-in dictionary. */
export async function checkFields(
  fields: { id: string; label: string; text: string }[],
): Promise<SpellProblem[]> {
  const [speller, mine] = await Promise.all([loadDictionary(), myWords(vault)]);
  const lower = new Set(mine.map((w) => w.toLowerCase()));
  const known = (w: string) => lower.has(w.toLowerCase()) || speller.correct(w);
  const out: SpellProblem[] = [];
  for (const f of fields) {
    for (const u of unknownWords(f.text, known)) {
      out.push({
        fieldId: f.id,
        fieldLabel: f.label,
        word: u.word,
        start: u.start,
        suggestions: speller.suggest(u.word).slice(0, 4),
      });
    }
  }
  return out;
}

export { replaceAt };
