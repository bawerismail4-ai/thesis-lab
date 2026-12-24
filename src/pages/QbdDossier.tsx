import { useState } from 'react';
import {
  CQAS,
  CPPS,
  CRITICALITY_NOTE,
  DESIGN_STARTER,
  MATERIALS,
  QTPP,
  RISKS,
  type Attribute,
  type Criticality,
  type Target,
} from '../templates/qbd-dossier';
import { EVIDENCE_LABEL, EVIDENCE_NOTE, SOURCES, source, type Evidence } from '../templates/qbd-sources';

const LEVEL_WORD: Record<Criticality, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

/** The little tag that says what kind of justification a source is. */
function Grade({ kind }: { kind: Evidence }) {
  return (
    <span className={`grade grade-${kind}`} title={EVIDENCE_NOTE[kind]}>
      {EVIDENCE_LABEL[kind]}
    </span>
  );
}

/** The sources behind one row, each openable. */
function Sources({ ids, open }: { ids: string[]; open?: boolean }) {
  const found = ids.map((id) => source(id)).filter((s): s is NonNullable<typeof s> => !!s);
  if (!found.length) return null;
  return (
    <div className="src-list">
      {found.map((s) => (
        // `open` is keyed so that pressing "Show every source" re-mounts the
        // element. Without the key the browser keeps whatever the reader had
        // already clicked, and the button appears to do nothing.
        <details key={`${s.id}-${open ? 'o' : 'c'}`} className="src" open={open}>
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

function Row({ t, level, open }: { t: Target; level?: Criticality; open?: boolean }) {
  return (
    <div className="qbd-row">
      <div className="spread">
        <h3>{t.item}</h3>
        {level && (
          <span className={`chip lv lv-${level}`} title={CRITICALITY_NOTE[level]}>
            {LEVEL_WORD[level]}
          </span>
        )}
      </div>
      <p className="qbd-target">{t.target}</p>
      <p className="small">{t.why}</p>
      {t.caution && (
        <p className="banner warn small">
          <strong>Watch out.</strong> {t.caution}
        </p>
      )}
      <Sources ids={t.sources} open={open} />
    </div>
  );
}

function AttrRow({ a, open }: { a: Attribute; open?: boolean }) {
  return (
    <div className="qbd-row">
      <div className="spread">
        <h3>{a.item}</h3>
        <span className={`chip lv lv-${a.level}`} title={CRITICALITY_NOTE[a.level]}>
          {LEVEL_WORD[a.level]}
        </span>
      </div>
      <p className="qbd-target">{a.target}</p>
      <p className="small">
        <strong>How it is measured.</strong> {a.measured}
      </p>
      <p className="small">{a.why}</p>
      {a.caution && (
        <p className="banner warn small">
          <strong>Watch out.</strong> {a.caution}
        </p>
      )}
      <Sources ids={a.sources} open={open} />
    </div>
  );
}

type Part = 'qtpp' | 'cqa' | 'cma' | 'cpp' | 'risk' | 'space' | 'refs';

const PARTS: { id: Part; label: string; title: string; blurb: string }[] = [
  {
    id: 'qtpp',
    label: '1 · Target profile',
    title: 'Quality target product profile',
    blurb:
      'What the product has to be, written before any experiment, so that everything below can be derived from it rather than from whatever turned out to be easy to measure.',
  },
  {
    id: 'cqa',
    label: '2 · Quality attributes',
    title: 'Critical quality attributes',
    blurb:
      'The measurable properties that have to stay within limits for the product to do what the profile above says. An attribute is critical because the product fails the patient if it drifts \u2014 not because it is interesting.',
  },
  {
    id: 'cma',
    label: '3 · Materials',
    title: 'Critical material attributes',
    blurb:
      'One entry per component, listing only the attributes that move a quality attribute. Not everything on the certificate of analysis.',
  },
  {
    id: 'cpp',
    label: '4 · Process',
    title: 'Critical process parameters',
    blurb:
      'Making a gellan solution is a short process with a few steps that decide everything, and most of them are thermal.',
  },
  {
    id: 'risk',
    label: '5 · Risk',
    title: 'Initial risk assessment',
    blurb:
      'What could move a quality attribute, how badly, and what is done about it. Assessed before the control strategy, so that the control strategy is an answer to something.',
  },
  {
    id: 'space',
    label: '6 · Design space',
    title: 'What is left for your design of experiments',
    blurb: 'Deliberately empty. This is the one part that has to be measured rather than read.',
  },
  {
    id: 'refs',
    label: 'Sources',
    title: 'Every source, in full',
    blurb: 'Ready to paste into a reference list. Check each one against the copy in your library before you cite it.',
  },
];

export function QbdDossier() {
  const [part, setPart] = useState<Part>('qtpp');
  // Sources are folded away so the chapter stays readable, but a reader who
  // is checking the citations - or printing the chapter - wants them all
  // open at once rather than forty clicks.
  const [showSources, setShowSources] = useState(false);
  const here = PARTS.find((p) => p.id === part)!;
  return (
    <div>
      <div className="banner small">
        This chapter is written out for you, for this formulation only: sumatriptan succinate in low-acyl gellan gum,
        with dodecyl maltoside and mannitol. Every line names the source behind it, and says whether that source is a
        guideline, an approved product, a published study, or an argument made here with no paper behind it.{' '}
        <strong>Read the last kind carefully.</strong> Those are yours to defend, and saying so is what makes them
        defensible.
      </div>
      <div className="row tabs subtabs">
        {PARTS.map((p) => (
          <button key={p.id} className={part === p.id ? 'primary' : ''} onClick={() => setPart(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="spread">
        <h2>{here.title}</h2>
        {part !== 'refs' && (
          <button className="ghost small no-print" onClick={() => setShowSources((x) => !x)}>
            {showSources ? 'Fold the sources away' : 'Show every source'}
          </button>
        )}
      </div>
      <p className="muted">{here.blurb}</p>

      {part === 'qtpp' && QTPP.map((t) => <Row key={t.id} t={t} open={showSources} />)}

      {part === 'cqa' && (
        <>
          {(['critical', 'high', 'medium', 'low'] as Criticality[]).map((lv) => {
            const rows = CQAS.filter((a) => a.level === lv);
            if (!rows.length) return null;
            return (
              <div key={lv}>
                <h3 className="qbd-band">
                  {LEVEL_WORD[lv]} &mdash; <span className="muted small">{CRITICALITY_NOTE[lv]}</span>
                </h3>
                {rows.map((a) => (
                  <AttrRow key={a.id} a={a} open={showSources} />
                ))}
              </div>
            );
          })}
        </>
      )}

      {part === 'cma' &&
        MATERIALS.map((m) => (
          <div key={m.id} className="card">
            <h3>{m.name}</h3>
            <p className="small muted">{m.role}</p>
            {m.attributes.map((t) => (
              <Row key={t.id} t={t} open={showSources} />
            ))}
          </div>
        ))}

      {part === 'cpp' && CPPS.map((t) => <Row key={t.id} t={t} open={showSources} />)}

      {part === 'risk' && (
        <>
          {(['high', 'medium', 'low'] as const).map((lv) => {
            const rows = RISKS.filter((r) => r.risk === lv);
            if (!rows.length) return null;
            return (
              <div key={lv}>
                <h3 className="qbd-band">{lv === 'high' ? 'High risk' : lv === 'medium' ? 'Medium risk' : 'Low risk'}</h3>
                {rows.map((r) => (
                  <div key={r.id} className="qbd-row">
                    <h4>{r.cause}</h4>
                    <p className="small">
                      <strong>Moves:</strong> {r.affects.join(' · ')}
                    </p>
                    <p className="small">{r.why}</p>
                    <p className="qbd-target small">
                      <strong>Control.</strong> {r.control}
                    </p>
                    <Sources ids={r.sources} open={showSources} />
                  </div>
                ))}
              </div>
            );
          })}
          <p className="small muted">
            The scores are words, not numbers, on purpose. A risk priority number worked out from three invented ratings
            carries an air of measurement it has not earned. If your department wants numbers, score your own in{' '}
            <strong>Risk tools</strong> &mdash; but the ranking above is the argument, and the argument is what gets
            examined.
          </p>
        </>
      )}

      {part === 'space' && (
        <div>
          <div className="card">
            <h3>Factors to put in the design</h3>
            <ul className="small">
              {DESIGN_STARTER.factors.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <h3>Responses to measure at every run</h3>
            <ul className="small">
              {DESIGN_STARTER.responses.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="banner warn small">
              <strong>The conflict is the point.</strong> {DESIGN_STARTER.note}
            </p>
            <Sources ids={DESIGN_STARTER.sources} open={showSources} />
          </div>
          <p className="small muted">
            Build the design in <a href="#/s/design">Experimental design</a>, and analyse it in{' '}
            <a href="#/modelling">Modelling</a>. Nothing here guesses the answer, because reading a design space out of
            somebody else&rsquo;s paper would be the one dishonest thing this chapter could do.
          </p>
        </div>
      )}

      {part === 'refs' && (
        <div>
          {(['guideline', 'label', 'literature', 'reasoned'] as Evidence[]).map((kind) => {
            const rows = SOURCES.filter((s) => s.kind === kind);
            if (!rows.length) return null;
            return (
              <div key={kind} className="card">
                <h3>
                  <Grade kind={kind} />
                </h3>
                <p className="small muted">{EVIDENCE_NOTE[kind]}</p>
                {rows.map((s) => (
                  <div key={s.id} className="qbd-row">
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
                          {s.url}
                        </a>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
