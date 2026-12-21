// The worked example that sits under a calculator: the same sum done by hand,
// with the units followed through and the source named.

import { workedExample, type WorkedExample } from '../calc/workedExamples';

export function WorkedExampleBox({ id }: { id: string }) {
  const e = workedExample(id);
  if (!e) return null;
  return <WorkedExampleBody example={e} />;
}

export function WorkedExampleBody({ example: e }: { example: WorkedExample }) {
  return (
    <details className="worked">
      <summary>📐 Worked example: {e.title}</summary>
      <p className="small muted">{e.purpose}</p>
      <h4>What goes in</h4>
      <ul className="small">
        {e.inputs.map((i) => (
          <li key={i.label}>
            <strong>{i.label}:</strong> {i.value}
          </li>
        ))}
      </ul>
      <h4>The working, line by line</h4>
      <ol className="small worked-steps">
        {e.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
      <p className="worked-answer">
        <strong>Answer:</strong> {e.answer}
      </p>
      <p className="small">
        <strong>Unit check:</strong> {e.unitCheck}
      </p>
      <p className="small muted">
        <strong>Source:</strong> {e.source}
      </p>
      {e.caution ? (
        <p className="small warn-text">
          <strong>Watch out:</strong> {e.caution}
        </p>
      ) : null}
      <p className="small muted">
        An automated test puts these same numbers through the calculator above every time the app is built, so if the
        code ever stopped agreeing with this example, the build would fail.
      </p>
    </details>
  );
}
