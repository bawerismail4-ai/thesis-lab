import { useMemo, useState } from 'react';
import { buildReferenceList, formatReference, sortReferences, toRis, STYLE_NAMES, type CitationStyle, type Reference } from '../calc/citations';
import { referenceSections } from '../core/detect';
import { recordTitle } from '../core/records';
import { findSortOption, sortBy, sortOptions } from '../core/sorting';
import type { Rec, SectionSchema } from '../core/types';
import { Empty } from '../ui/components';
import { saveFile } from '../ui/files';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { useRemembered } from '../core/remember';

function toReference(rec: Rec, schema: SectionSchema): Reference {
  const get = (id: string) => {
    const f = schema.fields.find((x) => x.id === id);
    const v = f ? rec.data[f.id] : undefined;
    return v == null ? undefined : String(v);
  };
  return {
    authors: get('authors'),
    year: get('year'),
    title: get('title') ?? recordTitle(rec, schema),
    journal: get('journal'),
    volume: get('volume'),
    pages: get('pages'),
    doi: get('doi'),
    url: get('url'),
    kind: get('kind'),
  };
}

export function CitationsPage() {
  const v = useVault();
  const sections = referenceSections(v);
  const [style, setStyle] = useState<CitationStyle>('hmu');
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [onlyRead, setOnlyRead] = useRemembered('citations.onlyRead', false, {
    valid: (k) => typeof k === 'boolean',
  });
  const main = sections[0];
  const choices = useMemo(() => (main ? sortOptions(main) : []), [main]);
  const [sortId, setSortId] = useRemembered('citations.sort', 'f:authors', {
    valid: (k) => typeof k === 'string' && choices.some((o) => o.id === k),
  });
  const sort = main ? findSortOption(main, sortId) : null;
  const [desc, setDesc] = useRemembered('citations.sortDesc', false, {
    valid: (k) => typeof k === 'boolean',
  });

  const items = useMemo(() => {
    const out: { rec: Rec; schema: SectionSchema; ref: Reference }[] = [];
    for (const schema of sections) {
      const recs = sort && schema.id === main?.id ? sortBy(v.list(schema.id), schema, sort, desc, v) : v.list(schema.id);
      for (const rec of recs) {
        if (onlyRead && schema.fields.some((f) => f.id === 'read') && rec.data.read !== 'Read') continue;
        out.push({ rec, schema, ref: toReference(rec, schema) });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, v, onlyRead, sort, desc, main, v.getVersion()]);

  const pickSort = (id: string) => {
    if (!main) return;
    setSortId(id);
    setDesc(findSortOption(main, id).defaultDescending);
  };

  const selected = chosen.size ? items.filter((i) => chosen.has(i.rec.id)) : items;
  const text = buildReferenceList(selected.map((i) => i.ref), style);

  if (!sections.length || !items.length) {
    return (
      <Empty>
        No references yet.
        <br />
        <span className="small">
          Add them in <a href={href('s', 'library')}>Library</a>: author, year, title, journal, volume, pages and DOI.
          <br />
          Already have them in Zotero, Mendeley, EndNote or PubMed?{' '}
          <a href={href('import-references')}>Import references</a>.
        </span>
      </Empty>
    );
  }

  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChosen(next);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Reference list copied. Paste it into your thesis.');
    } catch {
      toast('Could not copy here – select the text and copy it by hand.', { kind: 'error' });
    }
  };

  return (
    <div>
      <p className="muted">
        Builds a reference list from the Library, on this device. Nothing is looked up online, so what you typed in is
        what comes out – check the details before handing in.
      </p>
      <p className="small">
        <a className="btn" href={href('import-references')}>
          📥 Import references
        </a>
      </p>
      <div className="card">
        <div className="grid two">
          <label className="field">
            <span className="lbl">Style</span>
            <select value={style} onChange={(e) => setStyle(e.target.value as CitationStyle)}>
              {(Object.keys(STYLE_NAMES) as CitationStyle[]).map((s) => (
                <option key={s} value={s}>
                  {STYLE_NAMES[s]}
                </option>
              ))}
            </select>
            <span className="help">
              {style === 'vancouver'
                ? 'Numbered in the order of the list below, so the sort you choose is the numbering you get.'
                : style === 'hmu'
                  ? 'What your own university asks for, which is not quite ordinary Harvard: surnames with initials and no full stops, a semicolon after the journal title, a colon after the volume, and no numbering. Sorted by the first author’s surname, whatever order you pick below.'
                  : 'The finished list is sorted by the first author’s surname, whatever order you pick below.'}
            </span>
          </label>
          <div>
            {sort && (
              <label className="field">
                <span className="lbl">Order the list below</span>
                <div className="row">
                  <select
                    className="grow"
                    aria-label="Sort references by"
                    value={sortId}
                    onChange={(e) => pickSort(e.target.value)}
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
                    {desc ? '↓' : '↑'}
                  </button>
                </div>
                <span className="help">{desc ? sort.descLabel : sort.ascLabel}</span>
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={onlyRead} onChange={(e) => setOnlyRead(e.target.checked)} />
              <span>Only references marked “Read”</span>
            </label>
            <p className="small muted">
              {chosen.size ? `${chosen.size} ticked` : `All ${items.length}`} included.
              {chosen.size > 0 && (
                <button className="ghost small" onClick={() => setChosen(new Set())}>
                  Clear ticks
                </button>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Choose references</h2>
        <ul className="list">
          {items.map((i) => (
            <li key={i.rec.id}>
              <div className="item row" style={{ alignItems: 'flex-start', gap: '0.6rem' }}>
                <input
                  type="checkbox"
                  aria-label={`Include ${recordTitle(i.rec, i.schema)}`}
                  checked={chosen.size === 0 || chosen.has(i.rec.id)}
                  onChange={() => toggle(i.rec.id)}
                />
                <span className="grow">
                  <span className="small">{formatReference(i.ref, style)}</span>
                  <br />
                  <a className="small muted" href={href('s', i.rec.col, 'r', i.rec.id)}>
                    Open entry
                  </a>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2>Reference list ({selected.length})</h2>
        <textarea readOnly value={text} rows={Math.min(20, selected.length * 3 + 2)} aria-label="Reference list" />
        <div className="row" style={{ marginTop: '0.5rem' }}>
          <button className="primary" onClick={copy}>
            Copy
          </button>
          <button onClick={() => saveFile(new TextEncoder().encode(text), `references-${style}.txt`, 'text/plain')}>
            Save as text
          </button>
          <button
            onClick={() =>
              saveFile(new TextEncoder().encode(toRis(sortReferences(selected.map((i) => i.ref), style))), 'references.ris', 'application/x-research-info-systems')
            }
          >
            Save as RIS
          </button>
        </div>
        <p className="small muted">
          RIS is the file that EndNote, Mendeley and Zotero import.
        </p>
      </div>
    </div>
  );
}
