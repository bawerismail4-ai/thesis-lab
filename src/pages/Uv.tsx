import { useState } from 'react';
import {
  MAX_STANDARDS,
  evenLevels,
  planAliquots,
  stockWeight,
  type AliquotPlan,
} from '../calc/calibration';
import { isCalibration, type CalibrationValue } from '../calc/calibration';
import { calibrationReport } from '../calc/calibration';
import { fmt } from '../calc/stats';
import { MEDIA, METHOD_NOTES, STOCK_PLAN } from '../templates/uv-method';
import { UV_SOURCES, uvSource } from '../templates/uv-sources';
import { EVIDENCE_LABEL, EVIDENCE_NOTE, type Evidence } from '../core/evidence';
import { UV_SECTION } from '../templates/library';
import { recordTitle, sortRecords } from '../core/records';
import { Empty } from '../ui/components';
import { useUvView } from './UvTabs';
import { toast, useVault } from '../ui/store';

function Grade({ kind }: { kind: Evidence }) {
  return (
    <span className={`grade grade-${kind}`} title={EVIDENCE_NOTE[kind]}>
      {EVIDENCE_LABEL[kind]}
    </span>
  );
}

function Sources({ ids }: { ids: string[] }) {
  const found = ids.map((id) => uvSource(id)).filter((s): s is NonNullable<typeof s> => !!s);
  if (!found.length) return null;
  return (
    <div className="src-list">
      {found.map((s) => (
        <details key={s.id} className="src">
          <summary>
            <Grade kind={s.kind} /> {s.short}
          </summary>
          <p className="small">{s.full}</p>
          {s.locator && (
            <p className="small muted">
              <strong>Where:</strong> {s.locator}
            </p>
          )}
          {s.doi && <p className="small muted">doi:{s.doi}</p>}
          {s.url && (
            <p className="small">
              <a href={s.url} target="_blank" rel="noreferrer">
                Open the source
              </a>{' '}
              <span className="muted">(needs the internet &mdash; nothing from your notebook is sent)</span>
            </p>
          )}
        </details>
      ))}
    </div>
  );
}

export function UvPage() {
  // No tab row of its own: the strip the layout puts above every UV screen
  // is the only control, so the two can never disagree. See UvTabs.
  const view = useUvView();
  return (
    <div>
      <h1>UV and calibration</h1>
      <p className="muted">
        The assay underneath every number in the thesis. What the literature can tell you, what only your own scan
        can, the standards worked out rather than guessed, and the curves you have built so far.
      </p>
      {view === 'method' && <Method />}
      {view === 'media' && <Media />}
      {view === 'plan' && <Planner />}
      {view === 'curves' && <Curves />}
    </div>
  );
}

function Method() {
  return (
    <div>
      <div className="banner small">
        <strong>Before anything else.</strong> The published UV methods for sumatriptan disagree about the
        wavelength &mdash; 282&nbsp;nm, 226&nbsp;nm, 228&nbsp;nm, 220&nbsp;nm, 230&nbsp;nm. Nobody is wrong. Read the
        first note below; it explains the whole thing and decides which band your formulation can actually use.
      </div>
      {METHOD_NOTES.map((n) => (
        <div key={n.id} className="card">
          <h3>{n.heading}</h3>
          <p>{n.body}</p>
          {n.caution && (
            <p className="banner warn small">
              <strong>Watch out.</strong> {n.caution}
            </p>
          )}
          <Sources ids={n.sources} />
        </div>
      ))}
      <div className="card">
        <h3>Every source, in full</h3>
        {UV_SOURCES.map((s) => (
          <div key={s.id} className="qbd-row">
            <p className="small">
              <Grade kind={s.kind} /> {s.full}
            </p>
            {s.locator && (
              <p className="small muted">
                <strong>Where:</strong> {s.locator}
              </p>
            )}
            {s.doi && <p className="small muted">doi:{s.doi}</p>}
            {s.url && (
              <p className="small">
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.url}
                </a>
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Media() {
  const v = useVault();
  void v.getVersion();
  const schema = v.schema('uv');
  // What the student has actually scanned, matched to the media by name.
  const found = new Map<string, { lambda: number | null; title: string; id: string }>();
  if (schema) {
    for (const rec of v.list('uv')) {
      const curve = rec.data['curve'];
      if (isCalibration(curve) && curve.medium.trim()) {
        found.set(curve.medium.trim().toLowerCase(), {
          lambda: curve.lambda,
          title: recordTitle(rec, schema),
          id: rec.id,
        });
      }
    }
  }

  return (
    <div>
      <p className="muted">
        The middle column is what the literature reports. The right-hand column is what <strong>you</strong> found.
        They are kept apart on purpose: a value you measured is data, a value you copied is a citation, and a methods
        chapter must not blur the two.
      </p>
      {MEDIA.map((m) => {
        const mine = found.get(m.name.trim().toLowerCase());
        return (
          <div key={m.id} className="card">
            <div className="spread">
              <h3>{m.name}</h3>
              {mine ? (
                <span className="chip lv lv-low">
                  you found {mine.lambda != null ? `${mine.lambda} nm` : 'no wavelength yet'}
                </span>
              ) : (
                <span className="chip">not scanned yet</span>
              )}
            </div>
            <p className="small">{m.use}</p>
            <p className="small">
              <strong>Literature:</strong> {m.reported ?? 'nothing found for this medium \u2014 this one is yours to establish'}
            </p>
            <p className="small">
              <strong>Prepare:</strong> {m.prepare}
            </p>
            {m.caution && (
              <p className="banner warn small">
                <strong>Watch out.</strong> {m.caution}
              </p>
            )}
            {mine && (
              <p className="small">
                <a href={`#/s/uv/${mine.id}`}>Open {mine.title}</a>
              </p>
            )}
            <Sources ids={m.sources} />
          </div>
        );
      })}
    </div>
  );
}

function Planner() {
  const d = STOCK_PLAN.defaults;
  const [stockConc, setStockConc] = useState(d.stockConc);
  const [low, setLow] = useState(d.low);
  const [high, setHigh] = useState(d.high);
  const [levels, setLevels] = useState(d.levels);
  const [finalVolume, setFinalVolume] = useState(d.finalVolume);
  const [smallest, setSmallest] = useState(d.smallestPipette);
  const [absorptivity, setAbsorptivity] = useState<number | ''>('');
  const [stockVolume, setStockVolume] = useState(100);
  const [salt, setSalt] = useState(1);

  const wanted = evenLevels(low, high, levels);
  const plan: AliquotPlan[] = planAliquots({
    stockConc,
    wanted,
    finalVolume,
    smallestPipette: smallest,
    ...(absorptivity !== '' ? { absorptivity: Number(absorptivity) } : {}),
  });
  const weigh = stockWeight(stockConc / 1000, stockVolume, salt);
  const problems = plan.filter((p) => p.warnings.length).length;

  const n = (s: string, fallback: number) => {
    const x = Number(s);
    return Number.isFinite(x) ? x : fallback;
  };

  return (
    <div>
      <div className="card">
        <h3>{STOCK_PLAN.heading}</h3>
        <ol className="small">
          {STOCK_PLAN.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <Sources ids={STOCK_PLAN.sources} />
      </div>

      <div className="card">
        <h3>Work it out</h3>
        <div className="grid three">
          <label>
            Stock concentration (µg/mL)
            <input type="number" value={stockConc} onChange={(e) => setStockConc(n(e.target.value, 1000))} />
          </label>
          <label>
            Stock volume to make (mL)
            <input type="number" value={stockVolume} onChange={(e) => setStockVolume(n(e.target.value, 100))} />
          </label>
          <label>
            Salt factor (1 = weigh as the salt)
            <input type="number" step="0.001" value={salt} onChange={(e) => setSalt(n(e.target.value, 1))} />
          </label>
          <label>
            Lowest standard (µg/mL)
            <input type="number" value={low} onChange={(e) => setLow(n(e.target.value, 5))} />
          </label>
          <label>
            Highest standard (µg/mL)
            <input type="number" value={high} onChange={(e) => setHigh(n(e.target.value, 40))} />
          </label>
          <label>
            How many standards (up to {MAX_STANDARDS})
            <input
              type="number"
              min={2}
              max={MAX_STANDARDS}
              value={levels}
              onChange={(e) => setLevels(Math.max(2, Math.min(MAX_STANDARDS, n(e.target.value, 8))))}
            />
          </label>
          <label>
            Make each up to (mL)
            <input type="number" value={finalVolume} onChange={(e) => setFinalVolume(n(e.target.value, 10))} />
          </label>
          <label>
            Smallest volume you can pipette accurately (mL)
            <input type="number" step="0.01" value={smallest} onChange={(e) => setSmallest(n(e.target.value, 0.1))} />
          </label>
          <label>
            Absorptivity, if you know it (A per µg/mL)
            <input
              type="number"
              step="0.0001"
              value={absorptivity}
              onChange={(e) => setAbsorptivity(e.target.value === '' ? '' : n(e.target.value, 0))}
              placeholder="optional"
            />
          </label>
        </div>

        <p className="qbd-target">
          Weigh <strong>{Number.isFinite(weigh) ? fmt(weigh, 2) : '–'} mg</strong> and make up to{' '}
          {fmt(stockVolume, 1)} mL to give a {fmt(stockConc, 1)} µg/mL stock
          {salt !== 1 && <> (including a salt factor of {fmt(salt, 3)})</>}.
        </p>
        {salt === 1 && (
          <p className="small muted">
            Salt factor 1 means you are weighing, and reporting, the <strong>succinate salt</strong>. If the thesis
            reports sumatriptan base, set the factor to the ratio of the molecular weights, take it from your own
            pharmacopoeia, and say so in the method. Getting this wrong shifts every result by the same factor, and
            because it is constant it will never look like an error.
          </p>
        )}
      </div>

      <div className="card">
        <div className="spread">
          <h3>The standards</h3>
          {problems > 0 ? (
            <span className="chip lv lv-high">{problems} need attention</span>
          ) : (
            <span className="chip lv lv-low">all workable</span>
          )}
        </div>
        <table className="data">
          <thead>
            <tr>
              <th>#</th>
              <th>Take (mL of stock)</th>
              <th>Make up to (mL)</th>
              <th>Gives (µg/mL)</th>
              {absorptivity !== '' && <th>Expected A</th>}
            </tr>
          </thead>
          <tbody>
            {plan.map((p) => (
              <tr key={p.n} className={p.warnings.length ? 'warn-row' : ''}>
                <td>{p.n}</td>
                <td>{fmt(p.aliquot, 3)}</td>
                <td>{fmt(p.madeUpTo, 2)}</td>
                <td>{fmt(p.conc, 3)}</td>
                {absorptivity !== '' && <td>{p.expectedAbs != null ? fmt(p.expectedAbs, 3) : '–'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {plan.some((p) => p.warnings.length > 0) && (
          <ul className="list">
            {plan.flatMap((p) =>
              p.warnings.map((w) => (
                <li key={`${p.n}-${w}`} className="small">
                  <strong>Standard {p.n}:</strong> {w}
                </li>
              )),
            )}
          </ul>
        )}
        <p className="small muted">
          Prepare each standard <strong>separately from the stock</strong>, not as a serial dilution. A serial
          dilution carries every error forward into every point below it, which makes the replicates look better than
          the method is and hides a bad step entirely.
        </p>
      </div>
    </div>
  );
}

function Curves() {
  const v = useVault();
  void v.getVersion();
  const schema = v.schema('uv');

  if (!schema) {
    return (
      <div className="card">
        <h3>The UV section is not in your notebook yet</h3>
        <p className="small">
          Everything on the other tabs works without it. To record your own scans and curves, add the section &mdash;
          it is a ready-made one, and nothing else changes.
        </p>
        <button
          className="btn primary"
          onClick={async () => {
            await v.saveSchema(structuredClone(UV_SECTION), 'Section “UV and calibration” added');
            toast('“UV and calibration” added', { undo: true });
          }}
        >
          📈 Add the UV and calibration section
        </button>
      </div>
    );
  }

  const recs = sortRecords(v.list('uv'), schema);
  if (!recs.length) {
    return (
      <Empty>
        <p>
          No curves yet. Add one entry per medium: scan first, record the wavelength you found, then type the
          standards in.
        </p>
        <a className="btn primary" href="#/s/uv/new">
          + New curve
        </a>
      </Empty>
    );
  }

  return (
    <div>
      <div className="spread">
        <p className="muted small">{recs.length} recorded.</p>
        <a className="btn primary" href="#/s/uv/new">
          + New curve
        </a>
      </div>
      {recs.map((rec) => {
        const curve = rec.data['curve'];
        if (!isCalibration(curve)) return null;
        const r = calibrationReport(curve as CalibrationValue);
        const failed = r.rows.filter((x) => x.outcome === 'fail').length;
        const unjudged = r.rows.filter((x) => x.outcome === 'unjudged').length;
        return (
          <div key={rec.id} className="card">
            <div className="spread">
              <h3>
                <a href={`#/s/uv/${rec.id}`}>{recordTitle(rec, schema)}</a>
              </h3>
              {r.blocked ? (
                <span className="chip">not enough data</span>
              ) : failed ? (
                <span className="chip lv lv-critical">{failed} failed</span>
              ) : unjudged ? (
                <span className="chip lv lv-high">{unjudged} not judged</span>
              ) : (
                <span className="chip lv lv-low">all checks passed</span>
              )}
            </div>
            {r.fit ? (
              <p className="cal-eq">
                {r.fit.equation} &nbsp;&nbsp; r&sup2; = {fmt(r.fit.r2, 5)}
              </p>
            ) : (
              <p className="small muted">{r.blocked}</p>
            )}
            <p className="small muted">
              {curve.medium || 'medium not named'}
              {curve.lambda != null && <> &middot; {curve.lambda} nm</>}
              {r.fit && (
                <>
                  {' '}
                  &middot; {r.fit.levels} levels, {fmt(r.fit.range[0], 2)} to {fmt(r.fit.range[1], 2)} {curve.unit}
                </>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}
