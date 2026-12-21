import { useMemo, useState } from 'react';
import { draftFromRecord, draftMethods } from '../core/methodsDraft';
import { chapterSources } from '../core/thesisSource';
import type { Rec, SectionSchema } from '../core/types';
import { copyText } from './CrossCheck';
import { Modal } from './components';
import { href } from './router';
import { toast, useVault, vault } from './store';

/**
 * Writes the Methods section of the thesis out of this procedure: the steps in
 * the past tense, the materials and equipment that were named, how many
 * samples were measured, and anything that was done differently on the day.
 */
export function MethodsDraftCard({ rec, schema }: { rec: Rec; schema: SectionSchema }) {
  const v = useVault();
  const [open, setOpen] = useState(false);
  const [chapter, setChapter] = useState('');
  const draft = useMemo(() => draftMethods(draftFromRecord(rec, schema)), [rec, schema]);
  const chapters = useMemo(() => chapterSources(v), [v, v.getVersion()]);

  const addToChapter = async () => {
    const found = chapters.find((c) => c.rec.id === chapter);
    if (!found?.draftField) {
      toast('That chapter has no Draft box to put it in', { kind: 'error' });
      return;
    }
    const old = String(found.rec.data[found.draftField.id] ?? '');
    const next = old.trim() ? `${old.trim()}\n\n${draft.text}` : draft.text;
    await vault.update(found.rec, { ...found.rec.data, [found.draftField.id]: next }, 'Added a Methods draft');
    toast(`Added to ${found.title}. Edit it there.`);
    setOpen(false);
  };

  return (
    <>
      <div className="card">
        <h2>Methods section for the thesis</h2>
        <p className="small muted">
          Turns this procedure into the past tense, the way a Methods section is written, using what you wrote down —
          the steps, the amounts, the equipment, the samples measured and anything done differently. It is a draft to
          edit, not a finished text.
        </p>
        <button onClick={() => setOpen(true)}>✍️ Write the Methods draft</button>
      </div>
      {open && (
        <Modal onClose={() => setOpen(false)}>
          <h2>Methods draft</h2>
          {draft.notes.length > 0 && (
            <div className="banner warn">
              <div>
                <strong>Before you use it</strong>
                <ul className="small" style={{ margin: '0.3rem 0 0', paddingLeft: '1.1rem' }}>
                  {draft.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <pre className="small" style={{ whiteSpace: 'pre-wrap', maxHeight: '50vh', overflow: 'auto' }}>
            {draft.text}
          </pre>
          <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <button className="primary" onClick={() => void copyText(draft.text).then((ok) => ok ? toast('Copied') : toast('Could not copy', { kind: 'error' }))}>
              Copy it
            </button>
            {chapters.length > 0 && (
              <>
                <label className="field" style={{ marginBottom: 0 }}>
                  <span className="lbl">Put it at the end of a chapter</span>
                  <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
                    <option value="">Choose a chapter…</option>
                    {chapters.map((c) => (
                      <option key={c.rec.id} value={c.rec.id}>
                        {c.number != null ? `${c.number}. ` : ''}
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
                <button onClick={addToChapter} disabled={!chapter}>
                  Add it there
                </button>
              </>
            )}
            <button onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="small muted">
            Once it is in a chapter you can shape it there, and the{' '}
            <a href={href('thesis')}>thesis builder</a> will put it in the Word file with your figures and citations.
          </p>
        </Modal>
      )}
    </>
  );
}
