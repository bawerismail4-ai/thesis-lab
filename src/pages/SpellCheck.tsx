import { useState } from 'react';
import type { Rec, SectionSchema } from '../core/types';
import { checkFields, replaceAt, type SpellProblem } from '../ui/autocorrect';
import { Modal } from '../ui/components';
import { addMyFix, addMyWord } from '../ui/spell';
import { toast, vault } from '../ui/store';

const textFields = (schema: SectionSchema, data: Rec['data']) =>
  schema.fields
    .filter((f) => f.type === 'text' || f.type === 'longtext')
    .map((f) => ({ id: f.id, label: f.label, text: String(data[f.id] ?? '') }))
    .filter((f) => f.text.trim().length > 0);

/** "Check spelling" for one entry: finds words the dictionary does not know. */
export function SpellCheckButton({
  schema,
  data,
  setData,
}: {
  schema: SectionSchema;
  data: Rec['data'];
  setData: (fn: (d: Rec['data']) => Rec['data']) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [problems, setProblems] = useState<SpellProblem[]>([]);

  const run = async (current = data) => {
    setBusy(true);
    try {
      const found = await checkFields(textFields(schema, current));
      setProblems(found);
      setOpen(true);
      if (!found.length) toast('Spelling checked – nothing to fix.');
    } catch {
      toast('Could not open the dictionary. Reload the app and try again.', { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const apply = async (p: SpellProblem, word: string) => {
    let next: Rec['data'] = data;
    setData((d) => {
      next = { ...d, [p.fieldId]: replaceAt(String(d[p.fieldId] ?? ''), p.start, p.word.length, word) };
      return next;
    });
    await addMyFix(vault, p.word, word).catch(() => undefined);
    setTimeout(() => run(next), 0);
  };

  const accept = async (p: SpellProblem) => {
    await addMyWord(vault, p.word).catch(() => undefined);
    setProblems((list) => list.filter((x) => !(x.fieldId === p.fieldId && x.word === p.word)));
    toast(`“${p.word}” added to your words.`);
  };

  return (
    <>
      <button type="button" onClick={() => run()} disabled={busy}>
        {busy ? 'Checking…' : '🔤 Check spelling'}
      </button>
      {open && (
        <Modal onClose={() => setOpen(false)}>
          <h2>Spelling</h2>
          {problems.length === 0 ? (
            <p>Nothing to fix. Every word is in the dictionary or in your own word list.</p>
          ) : (
            <>
              <p className="small muted">
                {problems.length} word{problems.length === 1 ? '' : 's'} the dictionary does not know. Numbers, batch
                codes and abbreviations such as HPMC are skipped.
              </p>
              <ul className="list">
                {problems.map((p, i) => (
                  <li key={`${p.fieldId}-${p.start}-${i}`}>
                    <div className="item">
                      <div>
                        <strong>{p.word}</strong> <span className="small muted">in {p.fieldLabel}</span>
                      </div>
                      <div className="row" style={{ flexWrap: 'wrap', marginTop: '0.35rem' }}>
                        {p.suggestions.length === 0 && <span className="small muted">No suggestion.</span>}
                        {p.suggestions.map((sug) => (
                          <button key={sug} type="button" className="primary small" onClick={() => apply(p, sug)}>
                            {sug}
                          </button>
                        ))}
                        <button type="button" className="ghost small" onClick={() => accept(p)}>
                          Keep “{p.word}”
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="row" style={{ marginTop: '0.75rem' }}>
            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
