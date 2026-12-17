import { useMemo, useState } from 'react';
import {
  checkCriterion,
  perSample,
  ruleText,
  summarise,
  usedCriteria,
  type CriteriaValue,
  type CriterionResult,
  type Sample,
  type Verdict,
} from '../calc/qbd';
import { criteriaSections } from '../core/detect';
import { numericValue, recordTitle, sortRecords } from '../core/records';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import { Empty, Progress } from '../ui/components';
import { href } from '../ui/router';
import { useVault } from '../ui/store';

const MARK: Record<Verdict, string> = { pass: '✓ pass', fail: '✗ fail', unknown: '– no result' };

/** The measured value of one field of one entry. */
function sampleValue(field: FieldDef, rec: Rec): number | string | null {
  const raw = rec.data[field.id];
  const n = numericValue(field, raw);
  if (n != null) return n;
  if (field.type === 'text' || field.type === 'longtext' || field.type === 'select') {
    const t = String(raw ?? '').trim();
    return t === '' ? null : t;
  }
  return null;
}

function samplesFor(v: Vault, sectionId?: string, fieldId?: string): Sample[] {
  const schema = sectionId ? v.schema(sectionId) : undefined;
  const field = schema?.fields.find((f) => f.id === fieldId);
  if (!schema || !field) return [];
  return sortRecords(v.list(schema.id), schema).map((rec) => ({
    id: rec.id,
    label: recordTitle(rec, schema),
    value: sampleValue(field, rec),
  }));
}

export function QbdPage() {
  const v = useVault();
  const sections = criteriaSections(v);
  const sets = useMemo(() => {
    const out: { rec: Rec; schema: SectionSchema; results: CriterionResult[] }[] = [];
    for (const { schema, field } of sections) {
      for (const rec of sortRecords(v.list(schema.id), schema)) {
        const criteria = usedCriteria(rec.data[field.id] as CriteriaValue);
        if (!criteria.length) continue;
        out.push({
          rec,
          schema,
          results: criteria.map((c) => checkCriterion(c, samplesFor(v, c.section, c.field))),
        });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, v, v.getVersion()]);

  if (!sections.length || !sets.length) {
    return (
      <Empty>
        No quality targets yet.
        <br />
        <span className="small">
          Open <a href={href('s', 'qbd')}>Quality by Design</a> (add it from <a href="#/sections">Add / edit sections</a>{' '}
          if it is not there yet), make an entry and fill in the <strong>Quality targets</strong> table: each attribute,
          its limits from the literature, and which field holds your result.
        </span>
      </Empty>
    );
  }

  return (
    <div>
      <h1>Quality check</h1>
      <p className="muted">
        Your results are compared with the targets you set. The app only applies the limits you typed in – it does not
        decide what a good formulation is.
      </p>
      {sets.map(({ rec, schema, results }) => (
        <CriteriaSet key={rec.id} rec={rec} schema={schema} results={results} />
      ))}
    </div>
  );
}

function CriteriaSet({ rec, schema, results }: { rec: Rec; schema: SectionSchema; results: CriterionResult[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const s = summarise(results);
  const batches = perSample(results);

  return (
    <div className="card">
      <div className="spread">
        <h2>
          {recordTitle(rec, schema)}{' '}
          <a className="small" href={href('s', rec.col, 'r', rec.id)}>
            open
          </a>
        </h2>
        <span className={`chip ${s.fail ? 'danger' : s.pass === s.total ? 'ok' : ''}`}>
          {s.pass} of {s.total} met
        </span>
      </div>
      <Progress value={s.total ? (s.pass / s.total) * 100 : 0} />
      <p className="small muted">
        {s.fail > 0
          ? `${s.fail} target${s.fail === 1 ? '' : 's'} not met${s.criticalFail ? `, ${s.criticalFail} of them critical` : ''}.`
          : s.unknown > 0
            ? `${s.unknown} target${s.unknown === 1 ? '' : 's'} still waiting for results.`
            : 'Every target is met.'}
      </p>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Quality attribute</th>
              <th>Target</th>
              <th>Results</th>
              <th>Verdict</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.criterion.id} onClick={() => setOpen(open === r.criterion.id ? null : r.criterion.id)} style={{ cursor: 'pointer' }}>
                <td>
                  {r.criterion.attribute}
                  {r.criterion.critical !== false ? ' *' : ''}
                  {r.criterion.source && <div className="small muted">{r.criterion.source}</div>}
                  {open === r.criterion.id && (
                    <ul className="list small">
                      {r.samples.length === 0 && <li className="muted">No entries in the chosen section yet.</li>}
                      {r.samples.map(({ sample, verdict }) => (
                        <li key={sample.id}>
                          <span className={`verdict-${verdict}`}>{MARK[verdict]}</span> {sample.label}:{' '}
                          {sample.value == null ? '—' : String(sample.value)}
                          {r.criterion.unit && typeof sample.value === 'number' ? ` ${r.criterion.unit}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td>{ruleText(r.criterion)}</td>
                <td className="small">
                  {r.pass + r.fail === 0 ? 'none yet' : `${r.pass} pass, ${r.fail} fail`}
                  {r.unknown ? `, ${r.unknown} missing` : ''}
                </td>
                <td className={`verdict-${r.verdict}`}>{MARK[r.verdict]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">* must pass · tap a row to see every entry</p>
      </div>

      {batches.length > 0 && (
        <>
          <h3>How each entry does</h3>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Entry</th>
                  <th>Met</th>
                  <th>Not met</th>
                  <th>No result</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td>{b.label}</td>
                    <td className="verdict-pass">{b.pass}</td>
                    <td className={b.fail ? 'verdict-fail' : ''}>{b.fail}</td>
                    <td className="verdict-unknown">{b.unknown}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
