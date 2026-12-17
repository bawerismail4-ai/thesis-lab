import { describe, expect, it } from 'vitest';
import { pdfText } from '../src/export/pdf';

describe('PDF text', () => {
  it('keeps lab symbols the PDF font supports', () => {
    expect(pdfText('32 ± 0.5 °C, 10 µg/mL, 18 % w/v – F1')).toBe('32 ± 0.5 °C, 10 µg/mL, 18 % w/v – F1');
  });
  it('spells out symbols the PDF font lacks', () => {
    expect(pdfText('λmax ≥ 282 nm → OK, Greek μ')).toBe('lambdamax >= 282 nm -> OK, Greek µ');
    expect(pdfText('Done ✅ 🧪')).toBe('Done  ');
  });
});
