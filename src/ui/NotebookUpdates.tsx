/**
 * "Your notebook is older than the app" - shown wherever it matters.
 *
 * A notebook's sections are written once, at first setup. Everything the app
 * learns afterwards - a clearer name, a field that turned out to duplicate
 * another section, a description that says which of two similar studies this
 * one is - lands in the templates and never reaches a notebook that already
 * exists. The person sees the old screen and concludes, reasonably, that
 * nothing was done.
 *
 * This is the one button that closes that gap. It lists what would change,
 * in words, before changing anything; it never touches a record; it never
 * removes a field that holds a value; and the whole thing is one step, so
 * Undo puts it back.
 */
import { useMemo, useState } from 'react';
import { applyUpdates, outdated, type Outdated } from '../core/refresh';
import { holdingWork, leftovers, removable, removeEmpty } from '../core/retired';
import { templateLibrary } from '../templates/library';
import type { Vault } from '../core/vault';

export function NotebookUpdates({
  v,
  only,
  title,
}: {
  v: Vault;
  /** Limit to one chapter's sections. Omit for the whole notebook. */
  only?: (id: string) => boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState('');
  const templates = useMemo(() => templateLibrary(), []);

  const all = useMemo(
    () => outdated(v, templates).filter((o) => !only || only(o.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v, v.getVersion(), templates, only],
  );
  const gone = useMemo(
    () => leftovers(v).filter((l) => !only || only(l.schema.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v, v.getVersion(), only],
  );
  const empties = removable(gone);
  const kept = holdingWork(gone);

  if (!all.length && !gone.length) return null;

  const update = async () => {
    const n = await applyUpdates(v, templates, all.map((o) => o.id));
    const m = empties.length ? await removeEmpty(v, empties.map((l) => l.schema.id)) : 0;
    setDone(
      `${n} section${n === 1 ? '' : 's'} brought up to date` +
        (m ? `, ${m} replaced section${m === 1 ? '' : 's'} removed` : '') +
        '. Press Undo if you want it back.',
    );
    setOpen(false);
  };

  const total = all.length + empties.length;

  return (
    <div className="banner warn no-print" role="status">
      <strong>
        {title ?? 'Your notebook is older than the app'}
      </strong>
      {done ? (
        <p className="small">{done}</p>
      ) : (
        <>
          <p className="small">
            This app writes your sections once, when the notebook is first set up, and never
            rewrites them on its own &mdash; that is what stops an update reaching into work you
            have already done. The cost is that improvements since then have not reached your
            screen. {all.length > 0 && (
              <>
                <strong>{all.length}</strong> of your section{all.length === 1 ? ' has' : 's have'}{' '}
                been improved since yours {all.length === 1 ? 'was' : 'were'} made
                {empties.length > 0 && ', and '}
              </>
            )}
            {empties.length > 0 && (
              <>
                <strong>{empties.length}</strong> empty one{empties.length === 1 ? '' : 's'}{' '}
                {empties.length === 1 ? 'was' : 'were'} replaced by{' '}
                {empties.length === 1 ? 'a better section' : 'better sections'}
              </>
            )}
            .
          </p>
          <p className="small">
            <strong>Nothing you have written is touched.</strong> No record is changed or deleted. A
            field is only removed when it is empty in every record of that section &mdash; a field
            holding so much as one measurement is kept, and said so below. Sections you made
            yourself, and fields you added yourself, are left exactly as they are. It is one step,
            so Undo reverses all of it.
          </p>

          <div className="row">
            <button className="primary" onClick={update}>
              Bring {total} section{total === 1 ? '' : 's'} up to date
            </button>
            <button className="ghost" onClick={() => setOpen(!open)}>
              {open ? 'Hide' : 'Show me exactly what changes'}
            </button>
          </div>

          {open && (
            <ul className="list">
              {all.map((o) => (
                <ChangeItem key={o.id} o={o} />
              ))}
              {empties.map((l) => (
                <li key={l.schema.id}>
                  <div className="item-title">
                    {l.schema.name} <span className="small muted">&middot; removed, it is empty</span>
                  </div>
                  <p className="small">
                    Now done by <strong>{l.nowDoneBy}</strong>. {l.why}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {kept.length > 0 && (
            <p className="small">
              <strong>
                {kept.length === 1 ? 'One replaced section has' : `${kept.length} replaced sections have`}{' '}
                work in {kept.length === 1 ? 'it' : 'them'}, so {kept.length === 1 ? 'it is' : 'they are'}{' '}
                left alone:
              </strong>{' '}
              {kept.map((l) => l.schema.name).join(', ')}. Copy what you need into the section named
              in Add / edit sections, then delete {kept.length === 1 ? 'it' : 'them'} yourself.
              Losing a measurement to tidy a menu would be far worse than a menu that needs tidying.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function ChangeItem({ o }: { o: Outdated }) {
  return (
    <li>
      <div className="item-title">
        {o.was !== o.now ? (
          <>
            {o.was} <span className="muted">&rarr;</span> {o.now}
          </>
        ) : (
          o.now
        )}
        <span className="small muted">
          {' '}
          &middot; {o.count === 0 ? 'empty' : `${o.count} record${o.count === 1 ? '' : 's'}, all kept`}
        </span>
      </div>
      <ul className="small">
        {o.changes.map((c, i) => (
          <li key={i}>{c.text}</li>
        ))}
      </ul>
      {o.keptBecauseUsed.length > 0 && (
        <p className="small">
          Kept because {o.keptBecauseUsed.length === 1 ? 'it has' : 'they have'} your measurements in{' '}
          {o.keptBecauseUsed.length === 1 ? 'it' : 'them'}: {o.keptBecauseUsed.join(', ')}.
        </p>
      )}
    </li>
  );
}
