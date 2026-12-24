// The calibration curve written out as plain sentences, for search, for the
// PDF and for the open-data export. One wording, used everywhere, so that a
// number on screen and the same number in the report cannot drift apart.

import { calibrationReport, isCalibration, type CalibrationValue } from './calibration';
import { fmt } from './stats';

export { isCalibration };

export function calibrationText(v: CalibrationValue): string {
  const parts: string[] = [];
  const where = [v.medium.trim(), v.lambda != null ? `${v.lambda} nm` : ''].filter(Boolean).join(' at ');
  if (where) parts.push(`Calibration in ${where}.`);
  const r = calibrationReport(v);
  if (r.blocked) {
    parts.push(r.blocked);
    return parts.join(' ');
  }
  const fit = r.fit!;
  parts.push(
    `${fit.equation}, r2 = ${fmt(fit.r2, 5)}, over ${fit.levels} levels from ${fmt(fit.range[0], 3)} to ${fmt(fit.range[1], 3)} ${v.unit} (${fit.n} readings).`,
  );
  parts.push(
    `Slope ${fmt(fit.slope, 5)} (95 % CI ${fmt(fit.ciSlope[0], 5)} to ${fmt(fit.ciSlope[1], 5)}); intercept ${fmt(fit.intercept, 5)} (95 % CI ${fmt(fit.ciIntercept[0], 5)} to ${fmt(fit.ciIntercept[1], 5)}); residual SD ${fmt(fit.residualSd, 5)}.`,
  );
  parts.push(
    `Estimated detection limit ${fmt(fit.lod, 3)} and quantitation limit ${fmt(fit.loq, 3)} ${v.unit}, both from the line and neither yet confirmed by measurement at that level.`,
  );
  for (const row of r.rows) parts.push(`${row.label}: ${row.line}`);
  if (v.notes?.trim()) parts.push(v.notes.trim());
  return parts.join(' ');
}
