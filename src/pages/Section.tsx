import { useEffect, useMemo, useState } from 'react';
import { formatDate, isEmpty, recordDate, recordTitle, searchText, valueText } from '../core/records';
import { useRemembered } from '../core/remember';
import { blankCount, findSortOption, sortBy, sortOptions } from '../core/sorting';
import type { FieldValue, Rec, SectionSchema } from '../core/types';
import { applyUpdate } from '../core/types';
import { Empty, explainError, Modal, timeAgo } from '../ui/components';
import { FieldDisplay, FieldInput } from '../ui/fields';
import { RecordIntegrity } from '../ui/LedgerCheck';
import { SignOffBadge, SignOffCard } from '../ui/SignOffCard';
import { VerifyBadge, VerifyCard } from '../ui/VerifyCard';
import { ReviewBadge, ReviewCard } from '../ui/ReviewBadge';
import { procedureSections, referenceSections, writingSections } from '../core/detect';
import { MethodsDraftCard } from '../ui/MethodsDraftCard';
import { go, href, useRoute } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { differs, draftKey, dropDraft, keepDraft, peekDraft } from '../ui/drafts';
import { useUnsavedMark } from '../ui/editing';
import { SOURCE_KEY } from '../core/importing';
import { SpellCheckButton } from './SpellCheck';
import { useChecker } from '../ui/checks';
import { Icon } from '../ui/Icon';

/** How many entries are drawn before a "show more" button appears. */
const PAGE_SIZE = 100;

function statusField(s: SectionSchema) {
  return s.fields.find((f) => f.type === 'select' && f.label.toLowerCase().includes('status'));
}

function statusChip(value: unknown) {
  if (!value) return null;
  const v = String(value);
  const cls = /done|read$|validated|in use/i.test(v) ? 'ok' : /progress|reading|drafting|revising/i.test(v) ? 'blue' : /reject|obsolete/i.test(v) ? 'danger' : '';
  return <span className={`chip ${cls}`}>{v}</span>;
}

export function SectionPage() {
  const v = useVault();
  const { path, query } = useRoute();
  const [, col, sub, id, action] = path;
  const schema = v.schema(col);
  if (!schema)
    return (
      <Empty>
        This section does not exist (it may have been deleted). <a href="#/">Go to dashboard</a>
      </Empty>
    );
  if (sub === 'new') return <RecordEditor key={'new' + col} schema={schema} preset={query} />;
  if (sub === 'r' && id) {
    const rec = v.get(id);
    if (!rec) return <Empty>This item was deleted. <a href={href('s', col)}>Back to {schema.name}</a></Empty>;
    if (action === 'edit') return <RecordEditor key={rec.id} schema={schema} rec={rec} />;
    return <RecordView schema={schema} rec={rec} />;
  }
  return <SectionList schema={schema} />;
}

function SectionList({ schema }: { schema: SectionSchema }) {
  const v = useVault();
  // Procedures carry their draft badge in the list too, so a draft is visible
  // without opening it.
  const listIsProcedure = procedureSections(v).some((p) => p.schema.id === schema.id);
  // A reference section is filled by importing, not by typing.
  const isReferences = referenceSections(v).some((x) => x.id === schema.id);
  const { query } = useRoute();
  const [q, setQ] = useState('');
  // A remembered status filter is only safe because the list says out loud
  // when it is hiding entries - see the banner below.
  const [status, setStatus] = useRemembered(`status:${schema.id}`, '', {
    valid: (k) => typeof k === 'string',
  });
  const choices = useMemo(() => sortOptions(schema), [schema]);
  const asked = query.get('sort');
  const fallback = findSortOption(schema, asked);
  // Each section keeps its own arrangement: sorting batches by code says
  // nothing about how you want to read the lab notebook. A link that names a
  // sort still wins for that visit.
  const [sortId, setSortId] = useRemembered(`sort:${schema.id}`, fallback.id, {
    valid: (k) => typeof k === 'string' && choices.some((o) => o.id === k),
    override: asked ? fallback.id : null,
  });
  const [desc, setDesc] = useRemembered(`sortDesc:${schema.id}`, fallback.defaultDescending, {
    valid: (k) => typeof k === 'boolean',
    override: asked ? fallback.defaultDescending : null,
  });
  const sort = findSortOption(schema, sortId);
  const sf = statusField(schema);
  const all = v.list(schema.id);
  const items = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = all.filter(
      (r) => (!ql || searchText(r, schema, v).includes(ql)) && (!status || !sf || r.data[sf.id] === status),
    );
    return sortBy(filtered, schema, sort, desc, v);
  }, [all, schema, q, status, sf, v, sort, desc]);
  const missing = useMemo(() => blankCount(items, schema, sort, v), [items, schema, sort, v]);
  const tagField = schema.fields.find((f) => f.type === 'tags');
  // A long study can hold thousands of entries. Drawing them all at once makes
  // the screen crawl on a phone, so the newest PAGE_SIZE are shown and the
  // rest come a page at a time. Filtering or re-sorting starts again at the top.
  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => setShown(PAGE_SIZE), [q, status, sortId, desc, schema.id]);
  const onScreen = shown >= items.length ? items : items.slice(0, shown);
  // How much work a filter is keeping off the screen. Zero when nothing is
  // filtered, which is the usual case and shows nothing.
  const hiding = all.length - items.length;
  const showEverything = () => {
    setStatus('');
    setQ('');
  };

  const pickSort = (id: string) => {
    setSortId(id);
    setDesc(findSortOption(schema, id).defaultDescending);
  };

  return (
    <div>
      <div className="spread" style={{ marginBottom: '0.5rem' }}>
        <h1>
          <Icon glyph={schema.icon} label={schema.name} /> {schema.name}
        </h1>
        <div className="row">
          {isReferences && (
            <a className="btn" href="#/citations" title="Build a reference list from these entries">
              📚 Citations
            </a>
          )}
          {writingSections(v).some((x) => x.schema.id === schema.id) && (
            <a className="btn" href="#/figures" title="Numbered list of figures and tables">
              🖼️ Figures
            </a>
          )}
          {/* Measurements come in as a block of cells from an instrument.
              That is no use at all for a reference list, and sitting next to
              "Import references" it is two buttons a hair apart that do
              entirely different things. */}
          {!isReferences && (
            <a
              className="btn"
              href={`#/import-data?section=${encodeURIComponent(schema.id)}`}
              title="Paste a block of cells, or open a CSV an instrument wrote"
            >
              📊 Import
            </a>
          )}
          <a className="btn" href={href('sections', schema.id)} title="Change the fields of this section">
            Fields
          </a>
          {/* References arrive by importing a file from the publisher or the
              reference manager, where the authors, the year, the journal and
              the DOI are already correct. Typing all that again by hand is
              slow and gets details wrong, and a reference list with a wrong
              DOI in it is worse than one entry short. */}
          {isReferences ? (
            <a className="btn primary" href="#/import-references">
              📥 Import references
            </a>
          ) : (
            <a className="btn primary" href={href('s', schema.id, 'new')}>
              + New
            </a>
          )}
        </div>
      </div>
      {schema.description && <p className="muted">{schema.description}</p>}
      {all.length > 0 && (
        <div className="row" style={{ marginBottom: '0.75rem' }}>
          <input style={{ flex: 1, minWidth: '12rem' }} type="search" aria-label={`Filter ${schema.name.toLowerCase()}`} placeholder={`Filter ${schema.name.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          {sf && (
            <select style={{ width: 'auto' }} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {sf.options?.map((o) => <option key={o}>{o}</option>)}
            </select>
          )}
          <select
            style={{ width: 'auto' }}
            aria-label="Sort by"
            value={sortId}
            onChange={(e) => pickSort(e.target.value)}
            title="What to sort by"
          >
            {choices.map((o) => (
              <option key={o.id} value={o.id}>
                Sort by {o.label.toLowerCase()}
              </option>
            ))}
          </select>
          <button
            className="ghost"
            aria-label={`Sort direction: ${desc ? sort.descLabel : sort.ascLabel}`}
            title={desc ? sort.descLabel : sort.ascLabel}
            onClick={() => setDesc(!desc)}
          >
            {desc ? '↓' : '↑'} <span className="small">{desc ? sort.descLabel : sort.ascLabel}</span>
          </button>
        </div>
      )}
      <div className="card">
        {all.length === 0 ? (
          <Empty>
            {isReferences ? (
              <>
                No references yet.
                <br />
                <span className="small muted">
                  Export them from the journal page or your reference manager as RIS, BibTeX,
                  EndNote or CSV, then bring the file in here. The authors, the year and the DOI
                  come across already correct.
                </span>
                <br />
                <a className="btn primary" style={{ marginTop: '0.75rem' }} href="#/import-references">
                  📥 Import references
                </a>
              </>
            ) : (
              <>
                Nothing here yet.
                <br />
                <a
                  className="btn primary"
                  style={{ marginTop: '0.75rem' }}
                  href={href('s', schema.id, 'new')}
                >
                  + Add the first one
                </a>
              </>
            )}
          </Empty>
        ) : items.length === 0 ? (
          <Empty>
            {status || q ? (
              <>
                None of your {all.length} entries match what this screen is filtered to.
                <br />
                <button className="btn" style={{ marginTop: '0.75rem' }} onClick={showEverything}>
                  Show all {all.length}
                </button>
              </>
            ) : (
              'No matches.'
            )}
          </Empty>
        ) : (
          <ul className="list">
            {onScreen.map((r) => {
              const d = recordDate(r, schema);
              const df = schema.fields.find((f) => f.id === schema.dateField);
              return (
                <li key={r.id}>
                  <a href={href('s', schema.id, 'r', r.id)}>
                    <div className="spread">
                      <span className="item-title">{recordTitle(r, schema)}</span>
                      <span className="row" style={{ gap: '0.3rem' }}>
                        {listIsProcedure && <ReviewBadge rec={r} />}
                        <VerifyBadge rec={r} />
                        <SignOffBadge rec={r} />
                        {sf && statusChip(r.data[sf.id])}
                      </span>
                    </div>
                    <div className="small muted row" style={{ gap: '0.4rem' }}>
                      {d && df ? <span>{df.type === 'date' ? formatDate(d) : d}</span> : <span>Edited {timeAgo(r.updatedAt)}</span>}
                      {tagField &&
                        ((r.data[tagField.id] as string[]) ?? []).slice(0, 4).map((t) => (
                          <span key={t} className="chip">
                            {t}
                          </span>
                        ))}
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        {hiding > 0 && (
          /* A filter is kept from last time, so it can be hiding work you have
             forgotten you filtered. Saying how many are hidden, and offering
             one tap to show them, is what makes remembering the filter safe
             rather than dangerous. */
          <div className="banner info" role="status">
            <span>
              <strong>
                {hiding} {hiding === 1 ? 'entry is' : 'entries are'} hidden
              </strong>{' '}
              by what this screen is filtered to
              {status && sf ? ` (${sf.label}: ${status})` : ''}
              {q ? ` (searching for “${q}”)` : ''}.
            </span>
            <button className="ghost" onClick={showEverything}>
              Show all {all.length}
            </button>
          </div>
        )}
        {onScreen.length < items.length && (
          <div className="row" style={{ justifyContent: 'center', marginTop: '0.75rem' }}>
            <button onClick={() => setShown(shown + PAGE_SIZE)}>
              Show {Math.min(PAGE_SIZE, items.length - onScreen.length)} more
            </button>
            <button className="ghost" onClick={() => setShown(items.length)}>
              Show all {items.length}
            </button>
          </div>
        )}
      </div>
      {all.length > 0 && (
        <p className="small muted">
          {onScreen.length === items.length ? `${items.length} of ${all.length} shown` : `${onScreen.length} of ${items.length} drawn, ${all.length} in all`} · sorted by {sort.label.toLowerCase()}, {desc ? sort.descLabel : sort.ascLabel}
          {missing > 0 && ` · ${missing} with no ${sort.label.toLowerCase()} shown last`}
        </p>
      )}
    </div>
  );
}

function RecordView({ schema, rec }: { schema: SectionSchema; rec: Rec }) {
  const v = useVault();
  const [showHistory, setShowHistory] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);
  const sf = statusField(schema);
  const emptyCount = schema.fields.filter((f) => f.id !== schema.titleField && isEmpty(rec.data[f.id])).length;
  // A procedure is anything with written steps in it, and every one of those
  // carries a badge saying whether a supervisor has been through it.
  const isProcedure = procedureSections(v).some((p) => p.schema.id === schema.id);

  const del = async () => {
    if (!window.confirm(`Delete “${recordTitle(rec, schema)}”? (You can undo this.)`)) return;
    await v.remove(rec.id, `Deleted “${recordTitle(rec, schema)}”`);
    go(href('s', schema.id), true);
    toast('Deleted', { undo: true });
  };
  const duplicate = async () => {
    const copy = await v.create(schema.id, { ...structuredClone(rec.data), [schema.titleField]: `${recordTitle(rec, schema)} (copy)` }, 'Duplicated');
    go(href('s', schema.id, 'r', copy.id, 'edit'));
  };

  return (
    <div>
      <p className="small">
        <a href={href('s', schema.id)}>
          ← <Icon glyph={schema.icon} label={schema.name} /> {schema.name}
        </a>
      </p>
      <div className="spread">
        <h1>{recordTitle(rec, schema)}</h1>
        {sf && statusChip(rec.data[sf.id])}
      </div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <a className="btn primary" href={href('s', schema.id, 'r', rec.id, 'edit')}>
          Edit
        </a>
        <a className="btn" href={'#/export?record=' + rec.id}>
          📄 PDF
        </a>
        <button onClick={duplicate}>⧉ Duplicate</button>
        <button onClick={() => setShowHistory(true)}>🕘 Versions</button>
        <button className="danger" onClick={del}>
          Delete
        </button>
      </div>
      {isProcedure && <ReviewCard rec={rec} schema={schema} />}
      <VerifyCard rec={rec} />
      <SignOffCard rec={rec} />
      {isProcedure && <MethodsDraftCard rec={rec} schema={schema} />}
      <div className="card">
        <RecordIntegrity recordId={rec.id} />
        <dl className="kv">
          {schema.fields
            .filter((f) => f.id !== schema.titleField && (showEmpty || !isEmpty(rec.data[f.id])))
            .map((f) => (
              <Pair key={f.id} label={f.label} unit={f.type === 'number' ? f.unit : undefined}>
                <FieldDisplay
                  field={f}
                  value={rec.data[f.id]}
                  recordName={recordTitle(rec, schema)}
                  where={{ col: rec.col, recId: rec.id }}
                  onChange={
                    f.type === 'steps'
                      ? (val) => {
                          void v.update(rec, { ...rec.data, [f.id]: val }, `Step updated in “${recordTitle(rec, schema)}”`);
                        }
                      : undefined
                  }
                />
              </Pair>
            ))}
        </dl>
        {emptyCount > 0 && (
          <button className="ghost small" style={{ marginTop: '0.5rem' }} onClick={() => setShowEmpty(!showEmpty)}>
            {showEmpty ? 'Hide empty fields' : `Show ${emptyCount} empty field${emptyCount > 1 ? 's' : ''}`}
          </button>
        )}
      </div>
      {typeof rec.data[SOURCE_KEY] === 'string' && (
        <p className="small muted">📊 {String(rec.data[SOURCE_KEY])}</p>
      )}
      <p className="small muted">
        Created {new Date(rec.createdAt).toLocaleString()} · Last edited {new Date(rec.updatedAt).toLocaleString()}
      </p>
      {showHistory && <Versions schema={schema} rec={rec} onClose={() => setShowHistory(false)} />}
    </div>
  );
}

function Pair({ label, unit, children }: { label: string; unit?: string; children: React.ReactNode }) {
  return (
    <>
      <dt>
        {label}
        {unit ? ` (${unit})` : ''}
      </dt>
      <dd>{children}</dd>
    </>
  );
}

function Versions({ schema, rec, onClose }: { schema: SectionSchema; rec: Rec; onClose: () => void }) {
  const v = useVault();
  const versions = v.historyFor(rec.id).filter((c) => c.before);
  const [open, setOpen] = useState<number | null>(null);
  const restore = async (old: Rec) => {
    await v.update(rec, structuredClone(old.data), 'Restored an earlier version');
    toast('Earlier version restored', { undo: true });
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <h2>Earlier versions</h2>
      {versions.length === 0 ? (
        <p className="muted">No earlier versions yet. Each time you save, the previous version is kept here.</p>
      ) : (
        <ul className="list">
          {versions.map((c, i) => (
            <li key={i}>
              <div className="item">
                <div className="spread">
                  <span>
                    <strong>{new Date(c.at).toLocaleString()}</strong>
                    <br />
                    <span className="small muted">Before: {c.label.toLowerCase()}</span>
                  </span>
                  <span className="row">
                    <button onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Hide' : 'View'}</button>
                    <button className="primary" onClick={() => restore(c.before!)}>
                      Restore
                    </button>
                  </span>
                </div>
                {open === i && (
                  <dl className="kv small" style={{ marginTop: '0.5rem' }}>
                    {schema.fields.map((f) => (
                      <Pair key={f.id} label={f.label}>
                        {valueText(f, c.before!.data[f.id] as FieldValue, v) || '—'}
                      </Pair>
                    ))}
                  </dl>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
        <button onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function presetData(schema: SectionSchema, preset?: URLSearchParams): Rec['data'] {
  const data: Rec['data'] = {};
  if (!preset) return data;
  for (const f of schema.fields) {
    const p = preset.get(f.id);
    if (p == null) continue;
    if (f.type === 'number') data[f.id] = Number(p);
    else if (f.type === 'select' && f.options && !f.options.includes(p)) continue;
    else data[f.id] = p;
  }
  return data;
}

function RecordEditor({ schema, rec, preset }: { schema: SectionSchema; rec?: Rec; preset?: URLSearchParams }) {
  const v = useVault();
  const key = draftKey(schema.id, rec?.id);
  const saved = useMemo(() => (rec ? structuredClone(rec.data) : presetData(schema, preset)), [rec, schema, preset]);
  const [restored] = useState(() => {
    const draft = peekDraft(key);
    return draft && differs(draft, saved) ? draft : null;
  });
  const [data, setData] = useState<Rec['data']>(() => restored ?? saved);
  const [saving, setSaving] = useState(false);
  const check = useChecker(v, schema, rec?.id);
  const dirty = differs(data, saved);

  // Hold on to anything unsaved: the app may lock itself while you write.
  useEffect(() => {
    if (dirty) keepDraft(key, data);
    else dropDraft(key);
  }, [data, dirty, key]);

  // Is there anything here the student would be sorry to lose?
  //
  // A new entry arrives with its date already filled in, so it counts as
  // changed the instant it opens. That must not be enough to put a
  // "leave anyway?" question in their way every time they open a form and
  // close it again - so for a NEW entry, look for something actually entered,
  // ignoring the fields the app filled in itself. For an entry that already
  // exists, any change at all is their work.
  const worthKeeping = useMemo(() => {
    if (rec) return dirty;
    return schema.fields.some((f) => {
      if (f.id === schema.dateField) return false;
      if (isEmpty(data[f.id])) return false;
      // A field the app pre-filled is not something they typed.
      return differs({ [f.id]: data[f.id] }, { [f.id]: saved[f.id] });
    });
  }, [rec, dirty, schema, data, saved]);

  // And let the rest of the app know, so that an update does not restart the
  // page out from under a half-written entry.
  useUnsavedMark(key, dirty, worthKeeping);

  // The browser's own "leave this page?" question, for a reload or a closed tab.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const leave = (to: string) => (e: React.MouseEvent) => {
    if (dirty && !window.confirm('Leave without saving? What you typed will be kept until you close the app.')) {
      e.preventDefault();
      return;
    }
    go(to, true);
    e.preventDefault();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (rec) {
        await v.update(rec, data, `Edited “${recordTitle({ ...rec, data }, schema)}”`);
        dropDraft(key);
        go(href('s', schema.id, 'r', rec.id), true);
        toast('Saved', { undo: true });
      } else {
        const r = await v.create(schema.id, data, `Added “${recordTitle({ id: '', col: '', createdAt: 0, updatedAt: 0, data }, schema)}”`);
        dropDraft(key);
        go(href('s', schema.id, 'r', r.id), true);
        toast('Saved', { undo: true });
      }
    } catch (x) {
      toast(explainError(x, 'save this entry'), { kind: 'error' });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save}>
      <p className="small">
        <a
          href={rec ? href('s', schema.id, 'r', rec.id) : href('s', schema.id)}
          onClick={leave(rec ? href('s', schema.id, 'r', rec.id) : href('s', schema.id))}
        >
          ← Back without saving
        </a>
      </p>
      {restored && (
        <div className="banner info small">
          <div>Unsaved changes from earlier were put back. Press <strong>Save</strong> to keep them.</div>
        </div>
      )}
      <h1>
        {rec ? 'Edit' : 'New'} · {schema.name}
      </h1>
      <div className="card">
        {schema.fields.map((f) => (
          <FieldInput
            key={f.id}
            field={f}
            value={data[f.id]}
            check={check}
            onChange={(val) => setData((d) => ({ ...d, [f.id]: applyUpdate(val, d[f.id]) }))}
          />
        ))}
        <p className="small muted">
          Need another field? <a href={href('sections', schema.id)}>Change the fields of {schema.name}</a> (save first).
        </p>
      </div>
      <div className="row" style={{ position: 'sticky', bottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <button className="primary" type="submit" disabled={saving} style={{ minWidth: '8rem' }}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <SpellCheckButton schema={schema} data={data} setData={setData} />
        <button
          type="button"
          onClick={() => {
            if (dirty && !window.confirm('Throw away what you typed?')) return;
            dropDraft(key);
            go(rec ? href('s', schema.id, 'r', rec.id) : href('s', schema.id), true);
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
