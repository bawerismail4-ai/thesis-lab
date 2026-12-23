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
import {
  CAUSE_GROUPS,
  SCALE_MAX,
  bandLabel,
  byGroup,
  groupSummary,
  rankRisks,
  riskWarnings,
  suggestedFactors,
  summariseRisk,
  type RiskValue,
  type ScoredRisk,
} from '../calc/risk';
import { criteriaSections, riskSections } from '../core/detect';
import { numericValue, recordTitle, sortRecords } from '../core/records';
import type { FieldDef, Rec, SectionSchema } from '../core/types';
import type { Vault } from '../core/vault';
import { Empty, Progress } from '../ui/components';
import { href, useRoute } from '../ui/router';
import { useVault } from '../ui/store';
import { useRemembered } from '../core/remember';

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
  const { query } = useRoute();
  const askedTab = query.get('tab');
  const [tab, setTab] = useRemembered<'targets' | 'risk'>('qbd.tab', 'targets', {
    valid: (k) => k === 'targets' || k === 'risk',
    override: askedTab === 'risk' ? 'risk' : askedTab === 'targets' ? 'targets' : null,
  });
  return (
    <div>
      <h1>Quality by Design</h1>
      <p className="muted">
        Two halves of the same chapter: the targets your results are judged against, and the risk assessment that says
        which factors mattered enough to study. Everything is worked out on this device from what you typed in.
      </p>
      <div className="row tabs">
        <button className={tab === 'targets' ? 'primary' : ''} onClick={() => setTab('targets')}>
          🎯 Quality targets
        </button>
        <button className={tab === 'risk' ? 'primary' : ''} onClick={() => setTab('risk')}>
          ⚠ Risk tools
        </button>
      </div>
      {tab === 'targets' ? <QualityCheck /> : <RiskTools />}
    </div>
  );
}

function QualityCheck() {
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
      <p className="small muted">
        Your results are compared with the targets you set. The app only applies the limits you typed in – it does not
        decide what a good formulation is.
      </p>
      {sets.map(({ rec, schema, results }) => (
        <CriteriaSet key={rec.id} rec={rec} schema={schema} results={results} />
      ))}
    </div>
  );
}

// ---------------- risk tools ----------------

function RiskTools() {
  const v = useVault();
  const sections = riskSections(v);
  const sets = useMemo(() => {
    const out: { rec: Rec; schema: SectionSchema; rows: ScoredRisk[] }[] = [];
    for (const { schema, field } of sections) {
      for (const rec of sortRecords(v.list(schema.id), schema)) {
        const rows = rankRisks(rec.data[field.id] as RiskValue);
        if (rows.length) out.push({ rec, schema, rows });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, v, v.getVersion()]);

  const all = useMemo(() => sets.flatMap((s) => s.rows).sort((a, b) => b.rpn - a.rpn), [sets]);

  if (!sections.length) {
    return (
      <Empty>
        No risk assessment yet.
        <br />
        <span className="small">
          Open <a href={href('sections')}>Sections &amp; fields</a> and add the{' '}
          <strong>Risk assessment (fishbone and FMEA)</strong> field to your{' '}
          <a href={href('s', 'qbd')}>Quality by Design</a> section. If the section is not there yet, add it from the
          ready-made list first.
        </span>
      </Empty>
    );
  }
  if (!sets.length) {
    return (
      <Empty>
        The field is there, but nothing is listed in it yet.
        <br />
        <span className="small">
          Open <a href={href('s', 'qbd')}>Quality by Design</a>, make an entry and start the fishbone: every cause of
          variation you can think of, under materials, method, equipment, measurement, environment and people. Score
          them afterwards, not while you are listing them.
        </span>
      </Empty>
    );
  }

  const s = summariseRisk(all);
  const warnings = riskWarnings(all);
  const groups = groupSummary(all);
  const bones = byGroup(all);
  const factors = suggestedFactors(all);
  const worst = all.slice(0, 10);

  return (
    <div>
      <div className="card">
        <div className="spread">
          <h2>Where the risk is</h2>
          <span className={`chip ${s.high ? 'danger' : s.medium ? 'warn' : 'ok'}`}>
            {s.high} high · {s.medium} medium · {s.low} low
          </span>
        </div>
        <p className="small">{s.reading}</p>
        {s.reduction !== null && (
          <p className="small">
            Across the causes you have re-scored, the controls took the total risk priority number from{' '}
            <span className="result">{all.filter((r) => r.afterRpn !== null).reduce((a, b) => a + b.rpn, 0)}</span> down
            to <span className="result">{s.totalAfter}</span>, a reduction of{' '}
            <span className="result">{s.reduction.toFixed(0)} %</span>. That before-and-after pair, with the control
            named beside each row, is the table to put in the thesis.
          </p>
        )}
        {warnings.map((w) => (
          <div key={w} className="banner warn">
            <div className="small">{w}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>The ten worst, in order</h2>
        <p className="small muted">
          Risk priority number = severity × occurrence × detectability, each scored 1 to {SCALE_MAX}, so it runs from 1
          to {SCALE_MAX ** 3}. The ranking is what decides which factors the design of experiments studies and which are
          simply fixed by a written instruction.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>What could go wrong</th>
                <th>Group</th>
                <th>Threatens</th>
                <th>RPN</th>
                <th>After control</th>
              </tr>
            </thead>
            <tbody>
              {worst.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td>
                    {r.cause}
                    {r.justification && <div className="small muted">{r.justification}</div>}
                    {r.reference && <div className="small muted">{r.reference}</div>}
                  </td>
                  <td className="small">{r.group}</td>
                  <td className="small">{r.affects || '—'}</td>
                  <td>
                    <span className={`chip ${r.band === 'high' ? 'danger' : r.band === 'medium' ? 'warn' : 'ok'}`}>
                      {r.rpn} · {bandLabel(r.band)}
                    </span>
                  </td>
                  <td>
                    {r.afterRpn === null ? (
                      <span className="muted small">no control yet</span>
                    ) : (
                      <span className={`chip ${r.afterBand === 'high' ? 'danger' : r.afterBand === 'medium' ? 'warn' : 'ok'}`}>
                        {r.afterRpn}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {factors.length > 0 && (
        <div className="card">
          <h2>What the design of experiments should study</h2>
          <p className="small muted">
            The highest-ranked causes you can actually set a level for — the material and method ones. The rest are
            fixed by a written instruction instead. This is the sentence your design-of-experiments chapter opens with.
          </p>
          <ol className="list">
            {factors.map((r) => (
              <li key={r.id}>
                <strong>{r.cause}</strong> <span className="small muted">({r.group}, RPN {r.rpn})</span>
                {r.affects && <div className="small muted">Threatens {r.affects}</div>}
              </li>
            ))}
          </ol>
          <a className="btn" href={href('s', 'design')}>
            Open the experimental design section
          </a>
        </div>
      )}

      <div className="card">
        <h2>The fishbone</h2>
        <p className="small muted">
          The same causes gathered under the six bones, so you can see which part of the work carries the risk. The six
          groups are always shown in the same order, and one with nothing under it is left out.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Group</th>
                <th>Causes</th>
                <th>Total RPN</th>
                <th>Worst</th>
                <th>Mean</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.group}>
                  <td>{g.group}</td>
                  <td className="result">{g.count}</td>
                  <td className="result">{g.total}</td>
                  <td className="result">{g.highest}</td>
                  <td className="result">{g.mean.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {CAUSE_GROUPS.filter((g) => !groups.some((x) => x.group === g)).length > 0 && (
          <p className="small muted">
            Nothing listed under: {CAUSE_GROUPS.filter((g) => !groups.some((x) => x.group === g)).join(', ')}. An empty
            bone usually means the group has not been thought about yet rather than that it carries no risk.
          </p>
        )}
        {bones.map(({ group, items }) => (
          <div key={group} style={{ marginTop: '0.8rem' }}>
            <h3 style={{ margin: '0 0 0.2rem' }}>{group}</h3>
            <ul className="list small">
              {items.map((r) => (
                <li key={r.id}>
                  <span className={`chip ${r.band === 'high' ? 'danger' : r.band === 'medium' ? 'warn' : 'ok'}`}>{r.rpn}</span>{' '}
                  {r.cause}
                  {r.control ? <span className="muted"> — control: {r.control}</span> : ''}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Which attributes are most at risk</h2>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Quality attribute</th>
                <th>Causes</th>
                <th>Total RPN</th>
              </tr>
            </thead>
            <tbody>
              {s.worstAttributes.map((a) => (
                <tr key={a.attribute}>
                  <td>{a.attribute}</td>
                  <td className="result">{a.count}</td>
                  <td className="result">{a.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          Each of these should have a target in the quality targets tab. An attribute at the top of this table with no
          target set is the gap to close first.
        </p>
      </div>

      <div className="card">
        <h2>Where these came from</h2>
        <ul className="list small">
          {sets.map(({ rec, schema, rows }) => (
            <li key={rec.id}>
              <a href={href('s', rec.col, 'r', rec.id)}>{recordTitle(rec, schema)}</a> — {rows.length} cause
              {rows.length === 1 ? '' : 's'}
            </li>
          ))}
        </ul>
      </div>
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
