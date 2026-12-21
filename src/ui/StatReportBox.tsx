// The provenance line that sits under every statistical answer: the test, the
// number of readings, the assumptions that were checked and what the check
// found, and the version of this app that did the arithmetic.

import {
  statReport,
  verdictMark,
  verdictWord,
  type StatKind,
  type StatReport,
  type StatSample,
} from '../calc/reporting';

export function StatReportBox({
  test,
  kind,
  samples,
  residuals,
  extras,
}: {
  test: string;
  kind: StatKind;
  samples: StatSample[];
  residuals?: number[];
  extras?: string[];
}) {
  return <StatReportView report={statReport({ test, kind, samples, residuals, extras })} />;
}

export function StatReportView({ report }: { report: StatReport }) {
  const doubtful = report.assumptions.filter((a) => a.verdict === 'doubtful');
  return (
    <div className="stat-report">
      <p className="small">
        <strong>Test:</strong> {report.test} · <strong>{report.n}</strong>
      </p>
      {doubtful.length > 0 && (
        <p className="small warn-text">
          ⚠️ {doubtful.length === 1 ? 'One assumption of this test is doubtful' : `${doubtful.length} assumptions of this test are doubtful`}:{' '}
          {doubtful.map((a) => a.name.toLowerCase()).join('; ')}. Open the list below before quoting the p-value.
        </p>
      )}
      <details>
        <summary className="small">🧾 Assumptions checked, and what worked this out</summary>
        <ul className="small assumption-list">
          {report.assumptions.map((a) => (
            <li key={a.name}>
              {verdictMark(a.verdict)} <strong>{a.name}</strong> — {verdictWord(a.verdict)}. {a.detail}
            </li>
          ))}
        </ul>
        <p className="small muted">
          <strong>Worked out by:</strong> {report.software}. Everything is calculated on this device; nothing is sent
          anywhere. Quote the version in your methods section so the numbers can be reproduced.
        </p>
      </details>
    </div>
  );
}
