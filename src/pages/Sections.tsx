import { useMemo, useState } from 'react';
import { newId } from '../core/id';
import { templateLibrary } from '../templates/library';
import type { FieldDef, FieldType, SectionSchema } from '../core/types';
import { Empty, Modal } from '../ui/components';
import { go, href, useRoute } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { Icon } from '../ui/Icon';
import { UnitPicker } from '../ui/UnitPicker';
import { mergeMethods, planMerge } from '../core/merge-methods';
import { holdingWork, leftovers, removable, removeEmpty } from '../core/retired';
import { NotebookUpdates } from '../ui/NotebookUpdates';
import { tidied, tidyable } from '../core/menu-tidy';

export const FIELD_TYPES: { type: FieldType; label: string; hint: string }[] = [
  { type: 'text', label: 'Short text', hint: 'A name, code or short answer' },
  { type: 'longtext', label: 'Long text', hint: 'Notes, procedures, paragraphs' },
  { type: 'number', label: 'Number', hint: 'One value, with optional unit' },
  { type: 'replicates', label: 'Replicate measurements', hint: 'Several values → automatic mean ± SD' },
  { type: 'series', label: 'Measurement table (profile)', hint: 'Time vs value, e.g. drug release: mean ± SD and a chart' },
  { type: 'composition', label: 'Composition table', hint: 'Ingredients with amounts and automatic % w/w' },
  { type: 'design', label: 'Experimental design', hint: 'Factors, levels and a generated run table (Box-Behnken, central composite)' },
  { type: 'steps', label: 'Step-by-step procedure', hint: 'Numbered steps with settings, critical steps and decision gates' },
  { type: 'schedule', label: 'Plan of time points', hint: 'When each sample is due \u2014 stability pulls, release sampling, overnight checks' },
  {
    type: 'gate',
    label: 'Decision gate (the app decides)',
    hint: 'Critical quality attributes loaded from your QbD work, a limit and a measurement for each, and a go / no-go worked out by the app. A failed critical attribute rejects on its own; one with no limit leaves it undecided rather than passing',
  },
  { type: 'criteria', label: 'Quality targets (pass / fail)', hint: 'Limits your results are checked against, e.g. gelation 28–34 °C' },
  { type: 'risk', label: 'Risk assessment (fishbone and FMEA)', hint: 'Causes of variation, scored and ranked, with the control that lowered each one' },
  { type: 'screening', label: 'Screening table (ladder or combination matrix)', hint: 'A row per concentration or per combination, the same observations for each, and a go/no-go rule fixed before the data' },
  { type: 'characterisation', label: 'Characterisation (UV, HPLC, FTIR, DSC, XRD, laser)', hint: 'Your measurement against the published values, each with its source, its conditions and an honest note of where the sources disagree' },
  { type: 'scu', label: 'Spray content uniformity (the app decides)', hint: 'Ten containers sampled at both ends, judged against the tiered FDA rule, with the second tier offered when it applies' },
  { type: 'micro', label: 'Microbiology (preservative efficacy and limits)', hint: 'Log reductions through the challenge test, judged against criteria you copy from your own pharmacopoeia, plus microbial limits' },
  { type: 'validation', label: 'Method validation (ICH Q2)', hint: 'Accuracy, precision, specificity, system suitability and the quantitation limit, judged against limits you set and kept with the entry' },
  { type: 'calibration', label: 'Calibration curve (UV)', hint: 'Concentration and absorbance with replicates: the line, its equation and r squared, the graph, the residual plot, a lack-of-fit test and the placebo check, all worked out as you type' },
  { type: 'date', label: 'Date', hint: 'Pick a day' },
  { type: 'select', label: 'Choice list', hint: 'Pick one option from a list' },
  { type: 'tags', label: 'Tags', hint: 'Keywords separated by commas' },
  { type: 'checkbox', label: 'Yes / no', hint: 'A tick box' },
  { type: 'url', label: 'Web link', hint: 'An address (https://…)' },
  { type: 'link', label: 'Link to another item', hint: 'e.g. the batch this entry is about' },
  { type: 'photos', label: 'Photos', hint: 'Camera or gallery pictures' },
  { type: 'files', label: 'Files', hint: 'PDFs, spectra, spreadsheets…' },
];
export const typeLabel = (t: FieldType) => FIELD_TYPES.find((x) => x.type === t)?.label ?? t;

export function SectionsPage() {
  const { path } = useRoute();
  return path[1] ? <SchemaEditor key={path[1]} id={path[1]} /> : <SectionsList />;
}

function SectionsList() {
  const v = useVault();
  const [showLibrary, setShowLibrary] = useState(false);
  const schemas = v.schemas();
  const move = async (i: number, d: -1 | 1) => {
    const list = [...schemas];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await v.apply(
      list.map((s, k) => ({ put: { ...v.get(`schema:${s.id}`)!, data: { ...s, order: (k + 1) * 10 } as never, updatedAt: Date.now() } })),
      'Sections reordered',
    );
  };
  // Seven sections never had a menu heading, so they piled up under
  // "Sections" at the bottom of the menu. A schema lives in the notebook, not
  // in the template, so an existing notebook needs this done to it rather
  // than done for it. Only ever fills in a BLANK heading.
  const loose = tidyable(schemas);
  const dup = planMerge(v);
  // Sections this app replaced months ago but that stay in an existing
  // notebook for ever, because defaults are written once and never again.
  // They sit in the menu beside the sections that replaced them and read as
  // duplicates, which is exactly what they are from where you are standing.
  const old = useMemo(() => leftovers(v), [v, v.getVersion()]);
  const empties = removable(old);
  const kept = holdingWork(old);
  const dropEmpty = async () => {
    const n = await removeEmpty(v, empties.map((l) => l.schema.id));
    toast(`${n} replaced section${n === 1 ? '' : 's'} removed`);
  };
  const merge = async () => {
    const n = await mergeMethods(v);
    toast(`${n} method${n === 1 ? '' : 's'} moved into Experimental steps`);
  };
  const tidy = async () => {
    for (const s of loose) await v.saveSchema(tidied(s), `“${s.name}” filed under ${tidied(s).group}`);
    toast(`${loose.length} section${loose.length === 1 ? '' : 's'} filed in the menu`);
  };

  const add = async () => {
    const name = window.prompt('Name of the new section (e.g. “HPLC runs”, “Animal ethics”):');
    if (!name?.trim()) return;
    const id = 'sec-' + newId().slice(0, 8);
    const s: SectionSchema = {
      id,
      name: name.trim(),
      icon: '📁',
      titleField: 'title',
      dateField: 'date',
      order: (schemas.length + 1) * 10,
      fields: [
        { id: 'title', label: 'Title', type: 'text' },
        { id: 'date', label: 'Date', type: 'date' },
        { id: 'notes', label: 'Notes', type: 'longtext' },
      ],
    };
    await v.saveSchema(s, `Section “${s.name}” added`);
    go(href('sections', id));
    toast('Section added. Now add its fields.', { undo: true });
  };
  return (
    <div>
      <h1>Sections &amp; fields</h1>
      <p className="muted">
        Every section is a template you control: rename it, change its fields, add new sections or remove ones you don’t
        need. Every change can be undone.
      </p>
      <NewFields />
      <div className="card">
        <ul className="list">
          {schemas.map((s, i) => (
            <li key={s.id}>
              <div className="item spread">
                <a href={href('sections', s.id)} style={{ flex: 1, color: 'inherit', textDecoration: 'none' }}>
                  <span className="item-title">
                    <Icon glyph={s.icon} label={s.name} /> {s.name}
                  </span>
                  <br />
                  <span className="small muted">
                    {s.fields.length} fields · {v.list(s.id).length} items
                  </span>
                </a>
                <span className="row">
                  <button className="ghost icon-btn" aria-label={`Move ${s.name} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                    ↑
                  </button>
                  <button className="ghost icon-btn" aria-label={`Move ${s.name} down`} onClick={() => move(i, 1)} disabled={i === schemas.length - 1}>
                    ↓
                  </button>
                  <a className="btn icon-btn" href={href('sections', s.id)}>
                    Edit
                  </a>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {loose.length > 0 && (
        <div className="banner warn no-print" role="status">
          <strong>
            {loose.length} section{loose.length === 1 ? '' : 's'} sit outside every heading
          </strong>
          <p className="small">
            {loose.map((s) => s.name).join(', ')} —{' '}
            {loose.length === 1 ? 'it has' : 'they have'} no menu heading, so{' '}
            {loose.length === 1 ? 'it collects' : 'they collect'} at the bottom of the menu under
            “Sections” while everything else is filed. Filing{' '}
            {loose.length === 1 ? 'it' : 'them'} only moves where{' '}
            {loose.length === 1 ? 'it appears' : 'they appear'} in the menu: nothing you have
            written down is touched, and you can change any heading afterwards from Edit.
          </p>
          <button className="primary" onClick={tidy}>
            File {loose.length} section{loose.length === 1 ? '' : 's'} under a heading
          </button>
        </div>
      )}
      {/* The whole notebook, not one chapter: this is the screen a person
          comes to when a section looks wrong. */}
      <NotebookUpdates v={v} />
      {old.length > 0 && (
        <div className="banner warn no-print" role="status">
          <strong>
            {old.length} section{old.length === 1 ? '' : 's'} in your notebook{' '}
            {old.length === 1 ? 'has' : 'have'} been replaced
          </strong>
          <p className="small">
            This app writes its sections once, when a notebook is first set up, and never rewrites
            them afterwards &mdash; that is what stops an update from reaching into work you have
            already done. The cost is that when a section is replaced by a better one, the old one
            never leaves on its own. These are those. They sit in the menu beside the sections that
            replaced them, which is why they look like duplicates.
          </p>
          <ul className="list">
            {old.map((l) => (
              <li key={l.schema.id}>
                <div className="item-title">
                  {l.schema.name}
                  {l.count > 0 && (
                    <span className="small muted">
                      {' '}
                      &middot; {l.count} record{l.count === 1 ? '' : 's'} in it
                    </span>
                  )}
                  {l.count === 0 && <span className="small muted"> &middot; empty</span>}
                </div>
                <p className="small">
                  Now done by <strong>{l.nowDoneBy}</strong>
                  {l.replacedBy && !l.replacementPresent && (
                    <span className="warn-text">
                      {' '}
                      &mdash; which is not in your notebook yet. Add it from &ldquo;+ Add a
                      ready-made section&rdquo; before you remove this one.
                    </span>
                  )}
                  . {l.why}
                </p>
              </li>
            ))}
          </ul>
          {empties.length > 0 && (
            <button className="primary" onClick={dropEmpty}>
              Remove {empties.length} empty section{empties.length === 1 ? '' : 's'}
            </button>
          )}
          {kept.length > 0 && (
            <p className="small">
              <strong>
                {kept.length === 1 ? 'One of them has' : `${kept.length} of them have`} work in{' '}
                {kept.length === 1 ? 'it' : 'them'}, so this app will not touch{' '}
                {kept.length === 1 ? 'it' : 'them'}.
              </strong>{' '}
              Open {kept.length === 1 ? 'it' : 'each one'}, copy what you need into the section named
              above, and delete it yourself from Edit when you are satisfied nothing is left. Losing
              a measurement to tidy a menu would be far worse than a menu that needs tidying.
            </p>
          )}
        </div>
      )}
      {dup.possible && (
        <div className="banner warn no-print" role="status">
          <strong>Two sections do the same job</strong>
          <p className="small">
            &ldquo;Methods &amp; protocols&rdquo; came with the app at the start. &ldquo;Experimental
            steps&rdquo; was built later and does everything it does and more: numbered steps you can
            tick off at the bench, result boxes that write straight into a section, the reference the
            method is based on, acceptance criteria, calculations, safety and troubleshooting. Every
            one of the older section&rsquo;s ten fields has a home in the newer one.
          </p>
          <p className="small">
            Moving {dup.records.length === 1 ? 'it' : 'them'} takes nothing away. The old steps are a
            paragraph of text rather than real steps, and guessing where one step ends would be worse
            than leaving it alone, so that paragraph is carried across labelled as what it is, for you
            to rewrite properly when you want to. It is one change in the history, so a single undo
            puts it all back.
          </p>
          <button className="primary" onClick={merge}>
            Move {dup.records.length} method{dup.records.length === 1 ? '' : 's'} into Experimental
            steps
          </button>
        </div>
      )}
      <div className="row">
        <button className="primary" onClick={() => setShowLibrary(true)}>
          + Add a ready-made section
        </button>
        <button onClick={add}>+ Add an empty section</button>
      </div>
      {showLibrary && <LibraryDialog onClose={() => setShowLibrary(false)} />}
    </div>
  );
}

/**
 * Sections you already have, whose ready-made template has gained fields
 * since you added it. Adding them only appends: nothing you have typed is
 * touched, and nothing is renamed or removed.
 */
function NewFields() {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  const pending = v
    .schemas()
    .map((mine) => {
      const template = templateLibrary().find((t) => t.id === mine.id);
      if (!template) return null;
      const have = new Set(mine.fields.map((f) => f.id));
      const missing = template.fields.filter((f) => !have.has(f.id));
      return missing.length ? { mine, missing } : null;
    })
    .filter((x): x is { mine: SectionSchema; missing: FieldDef[] } => x !== null);

  if (!pending.length) return null;

  const addAll = async () => {
    setBusy(true);
    try {
      const total = pending.reduce((a, b) => a + b.missing.length, 0);
      await v.apply(
        pending.map(({ mine, missing }) => {
          const rec = v.get(`schema:${mine.id}`)!;
          return {
            put: {
              ...rec,
              updatedAt: Date.now(),
              data: { ...mine, fields: [...mine.fields, ...structuredClone(missing)] } as never,
            },
          };
        }),
        `${total} new field${total === 1 ? '' : 's'} added`,
      );
      toast(`${total} new field${total === 1 ? '' : 's'} added. Nothing you had was changed.`, { undo: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="banner info">
      <div>
        <strong>New fields are ready for sections you already use.</strong>
        <ul className="list small" style={{ margin: '0.4rem 0' }}>
          {pending.map(({ mine, missing }) => (
            <li key={mine.id}>
              {mine.icon} <strong>{mine.name}</strong>: {missing.map((f) => f.label).join(', ')}
            </li>
          ))}
        </ul>
        <p className="small" style={{ margin: '0 0 0.5rem' }}>
          Adding them puts the new fields at the end of each section. Everything you have already typed stays exactly as
          it is, and the change can be undone.
        </p>
        <button className="primary small" disabled={busy} onClick={addAll}>
          {busy ? 'Adding…' : 'Add the new fields'}
        </button>
      </div>
    </div>
  );
}

/** Ready-made templates (evaluation tests and the other starting sections). */
function LibraryDialog({ onClose }: { onClose: () => void }) {
  const v = useVault();
  const have = new Set(v.schemas().map((s) => s.id));
  const available = templateLibrary().filter((t) => !have.has(t.id));
  const groups = [...new Set(available.map((t) => t.group ?? 'Other sections'))];
  const addOne = async (id: string) => {
    const t = templateLibrary().find((x) => x.id === id);
    if (!t) return;
    await v.saveSchema(structuredClone(t), `Section “${t.name}” added`);
    toast(`“${t.name}” added`, { undo: true });
  };
  const addGroup = async (group: string) => {
    const list = available.filter((t) => (t.group ?? 'Other sections') === group);
    await v.apply(
      list.map((t) => {
        const now = Date.now();
        return { put: { id: `schema:${t.id}`, col: '_schema', createdAt: now, updatedAt: now, data: structuredClone(t) as never } };
      }),
      `${list.length} sections added`,
    );
    toast(`${list.length} sections added`, { undo: true });
  };
  return (
    <Modal onClose={onClose}>
      <h2>Ready-made sections</h2>
      <p className="small muted">
        Each one comes with sensible fields that you can rename, add to or remove afterwards. Nothing you already have is
        changed.
      </p>
      {available.length === 0 ? (
        <p className="muted">You already have every ready-made section.</p>
      ) : (
        groups.map((g) => {
          const list = available.filter((t) => (t.group ?? 'Other sections') === g);
          return (
            <div key={g} style={{ marginBottom: '1rem' }}>
              <div className="spread">
                <h3 style={{ margin: '0.5rem 0' }}>{g}</h3>
                {list.length > 1 && (
                  <button className="small" onClick={() => addGroup(g)}>
                    Add all {list.length}
                  </button>
                )}
              </div>
              {list.map((t) => (
                <div key={t.id} className="field-row">
                  <div className="grow">
                    <strong>
                      {t.icon} {t.name}
                    </strong>
                    <br />
                    <span className="small muted">{t.description}</span>
                  </div>
                  <button className="icon-btn" onClick={() => addOne(t.id)}>
                    Add
                  </button>
                </div>
              ))}
            </div>
          );
        })
      )}
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
        <button onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function SchemaEditor({ id }: { id: string }) {
  const v = useVault();
  const original = v.schema(id);
  const [s, setS] = useState<SectionSchema | null>(() => (original ? structuredClone(original) : null));
  const [editField, setEditField] = useState<{ index: number; field: FieldDef } | null>(null);
  if (!original || !s) return <Empty>Section not found. <a href="#/sections">Back</a></Empty>;
  const count = v.list(id).length;
  // Fields the ready-made version of this section has but this one is missing.
  const libraryVersion = templateLibrary().find((t) => t.id === id);
  const missing = (libraryVersion?.fields ?? []).filter((lf) => !s.fields.some((f) => f.id === lf.id));
  const dirty = JSON.stringify(s) !== JSON.stringify(original);

  const set = (patch: Partial<SectionSchema>) => setS({ ...s, ...patch });
  const moveField = (i: number, d: -1 | 1) => {
    const f = [...s.fields];
    const j = i + d;
    if (j < 0 || j >= f.length) return;
    [f[i], f[j]] = [f[j], f[i]];
    set({ fields: f });
  };
  const removeField = (i: number) => {
    const f = s.fields[i];
    if (f.id === s.titleField) return window.alert('This field is used as the item title. Choose another title field first.');
    if (!window.confirm(`Remove the field “${f.label}”? Values already entered are hidden, and come back if you undo.`)) return;
    set({ fields: s.fields.filter((_, j) => j !== i), dateField: s.dateField === f.id ? undefined : s.dateField });
  };
  const save = async () => {
    if (!s.name.trim()) return window.alert('The section needs a name.');
    await v.saveSchema(s, `Section “${s.name}” changed`);
    toast('Section saved', { undo: true });
  };
  const del = async () => {
    const typed = window.prompt(
      `Delete the section “${original.name}” and its ${count} item(s)?\nYou can undo this from “Changes & undo”.\n\nType DELETE to confirm.`,
    );
    if (typed?.trim().toUpperCase() !== 'DELETE') return;
    await v.removeSection(id);
    go('#/sections', true);
    toast('Section deleted', { undo: true });
  };

  return (
    <div>
      <p className="small">
        <a href="#/sections">← All sections</a> · <a href={href('s', id)}>Open {original.name}</a>
      </p>
      <h1>Edit section</h1>
      <div className="card">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label className="field" style={{ width: '5rem' }}>
            <span className="lbl">Icon</span>
            <input value={s.icon} onChange={(e) => set({ icon: e.target.value })} maxLength={4} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span className="lbl">Section name</span>
            <input value={s.name} onChange={(e) => set({ name: e.target.value })} />
          </label>
        </div>
        <label className="field">
          <span className="lbl">Menu heading (optional)</span>
          <input value={s.group ?? ''} onChange={(e) => set({ group: e.target.value || undefined })} placeholder="e.g. Evaluation" />
          <span className="help">Sections with the same heading are grouped together in the menu.</span>
        </label>
        <label className="field">
          <span className="lbl">Description</span>
          <input value={s.description ?? ''} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <div className="grid two">
          <label className="field">
            <span className="lbl">Field used as the item title</span>
            <select value={s.titleField} onChange={(e) => set({ titleField: e.target.value })}>
              {s.fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="lbl">Sort items by</span>
            <select value={s.dateField ?? ''} onChange={(e) => set({ dateField: e.target.value || undefined })}>
              <option value="">Last edited</option>
              {s.fields
                .filter((f) => f.type === 'date' || f.type === 'number')
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={!!s.showInProgress} onChange={(e) => set({ showInProgress: e.target.checked })} />
          <span>Show items with status “In progress” on the dashboard</span>
        </label>
      </div>

      <h2>Fields</h2>
      <div className="card">
        {s.fields.map((f, i) => (
          <div key={f.id} className="field-row">
            <div className="grow">
              <strong>{f.label}</strong>
              {f.unit ? <span className="muted"> ({f.unit})</span> : null}
              <br />
              <span className="small muted">
                {typeLabel(f.type)}
                {f.type === 'select' && f.options ? ` · ${f.options.length} options` : ''}
                {f.dashboard ? ' · on dashboard' : ''}
                {f.id === s.titleField ? ' · title' : ''}
              </span>
            </div>
            <button className="ghost icon-btn" aria-label={`Move ${f.label} up`} onClick={() => moveField(i, -1)} disabled={i === 0}>
              ↑
            </button>
            <button className="ghost icon-btn" aria-label={`Move ${f.label} down`} onClick={() => moveField(i, 1)} disabled={i === s.fields.length - 1}>
              ↓
            </button>
            <button className="icon-btn" onClick={() => setEditField({ index: i, field: structuredClone(f) })}>
              Edit
            </button>
            <button className="ghost icon-btn" aria-label={`Remove ${f.label}`} onClick={() => removeField(i)}>
              🗑
            </button>
          </div>
        ))}
        <div className="row" style={{ marginTop: '0.75rem' }}>
          <button onClick={() => setEditField({ index: -1, field: { id: 'f-' + newId().slice(0, 8), label: '', type: 'text' } })}>
            + Add field
          </button>
          {missing.length > 0 && (
            <button
              onClick={() => {
                set({ fields: [...s.fields, ...structuredClone(missing)] });
                toast(`${missing.length} ready-made field(s) added – remember to save`);
              }}
              title={missing.map((f) => f.label).join(', ')}
            >
              + Add {missing.length} ready-made field{missing.length > 1 ? 's' : ''}
            </button>
          )}
        </div>
        {missing.length > 0 && (
          <p className="small muted">
            Newer version of this ready-made section: {missing.map((f) => f.label).join(', ')}.
          </p>
        )}
      </div>

      <div className="row" style={{ position: 'sticky', bottom: 'calc(0.75rem + env(safe-area-inset-bottom))', marginBottom: '2rem' }}>
        <button className="primary" disabled={!dirty} onClick={save}>
          {dirty ? 'Save changes' : 'Saved'}
        </button>
        {dirty && <button onClick={() => setS(structuredClone(original))}>Discard changes</button>}
      </div>

      <div className="card">
        <h3>Danger zone</h3>
        <p className="small muted">Deleting a section also deletes its {count} item(s). You can undo it afterwards.</p>
        <button className="danger" onClick={del}>
          Delete this section…
        </button>
      </div>

      {editField && (
        <FieldDialog
          field={editField.field}
          isNew={editField.index < 0}
          sections={v.schemas()}
          onClose={() => setEditField(null)}
          onDone={(f) => {
            const fields = [...s.fields];
            if (editField.index < 0) fields.push(f);
            else fields[editField.index] = f;
            set({ fields });
            setEditField(null);
          }}
        />
      )}
    </div>
  );
}

function FieldDialog({
  field,
  isNew,
  sections,
  onClose,
  onDone,
}: {
  field: FieldDef;
  isNew: boolean;
  sections: SectionSchema[];
  onClose: () => void;
  onDone: (f: FieldDef) => void;
}) {
  const [f, setF] = useState<FieldDef>(field);
  const [opts, setOpts] = useState((field.options ?? []).join('\n'));
  const set = (p: Partial<FieldDef>) => setF({ ...f, ...p });
  const done = () => {
    if (!f.label.trim()) return window.alert('Give the field a name.');
    const out: FieldDef = { ...f, label: f.label.trim() };
    if (f.type === 'select') out.options = opts.split('\n').map((o) => o.trim()).filter(Boolean);
    else delete out.options;
    if (f.type !== 'number' && f.type !== 'replicates' && f.type !== 'series') {
      delete out.unit;
      delete out.dashboard;
    }
    if (f.type !== 'series') {
      delete out.xLabel;
      delete out.xUnit;
      delete out.replicates;
    }
    if (f.type !== 'link') delete out.linkTo;
    else if (!out.linkTo) out.linkTo = sections[0]?.id;
    onDone(out);
  };
  return (
    <Modal onClose={onClose}>
      <h2>{isNew ? 'Add field' : 'Edit field'}</h2>
      <label className="field">
        <span className="lbl">Field name</span>
        <input autoFocus value={f.label} onChange={(e) => set({ label: e.target.value })} placeholder="e.g. Gelation temperature" />
      </label>
      <label className="field">
        <span className="lbl">Kind of field</span>
        <select value={f.type} onChange={(e) => set({ type: e.target.value as FieldType })}>
          {FIELD_TYPES.map((t) => (
            <option key={t.type} value={t.type}>
              {t.label}
            </option>
          ))}
        </select>
        <span className="help">{FIELD_TYPES.find((t) => t.type === f.type)?.hint}</span>
        {!isNew && f.type !== field.type && (
          <span className="help" style={{ color: 'var(--warn)' }}>
            Changing the kind may hide values already entered (they come back if you change it back).
          </span>
        )}
      </label>
      {f.type === 'series' && (
        <div className="grid two">
          <label className="field">
            <span className="lbl">First column is</span>
            <input value={f.xLabel ?? ''} onChange={(e) => set({ xLabel: e.target.value || undefined })} placeholder="Time" />
          </label>
          <UnitPicker
            value={f.xUnit}
            onChange={(u) => set({ xUnit: u })}
            label="Its unit"
            help="The unit of the first column."
          />
        </div>
      )}
      {(f.type === 'number' || f.type === 'replicates' || f.type === 'series') && (
        <>
          <UnitPicker
            value={f.unit}
            onChange={(u) => set({ unit: u })}
            help={f.type === 'series' ? 'The unit of the measured value (the columns).' : undefined}
          />
          <label className="check">
            <input type="checkbox" checked={!!f.dashboard} onChange={(e) => set({ dashboard: e.target.checked })} />
            <span>Show on dashboard as a key result (with mini chart)</span>
          </label>
        </>
      )}
      {f.type === 'select' && (
        <label className="field">
          <span className="lbl">Options (one per line)</span>
          <textarea value={opts} onChange={(e) => setOpts(e.target.value)} />
        </label>
      )}
      {f.type === 'link' && (
        <label className="field">
          <span className="lbl">Links to items in</span>
          <select value={f.linkTo ?? ''} onChange={(e) => set({ linkTo: e.target.value })}>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="field">
        <span className="lbl">Help text (optional)</span>
        <input value={f.help ?? ''} onChange={(e) => set({ help: e.target.value || undefined })} />
      </label>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button onClick={onClose}>Cancel</button>
        <button className="primary" onClick={done}>
          {isNew ? 'Add' : 'OK'}
        </button>
      </div>
      <p className="small muted" style={{ marginTop: '0.75rem' }}>
        Remember to press “Save changes” on the section page afterwards.
      </p>
    </Modal>
  );
}
