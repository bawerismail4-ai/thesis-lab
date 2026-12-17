import { describe, expect, it } from 'vitest';
import { criticalSteps, gates, isSteps, stepsFromText, stepsProgress, stepsRows, stepsText, usedSteps } from '../src/calc/steps';

const v = {
  type: 'steps' as const,
  rows: [
    { text: 'Disperse poloxamer 407 in cold water', detail: '4 °C, 500 rpm, 30 min', critical: true, done: true },
    { text: 'Keep overnight at 4 °C', gate: 'Solution must be clear; if hazy, repeat the dispersion', done: true },
    { text: '' },
    { text: 'Add HPMC K4M slowly', detail: '0.6 % w/w' },
  ],
};

describe('procedure steps', () => {
  it('counts only the steps that have text', () => {
    expect(usedSteps(v)).toHaveLength(3);
    expect(isSteps(v)).toBe(true);
  });
  it('tracks how far through the procedure you are', () => {
    expect(stepsProgress(v)).toEqual({ done: 2, total: 3, percent: (2 / 3) * 100 });
  });
  it('counts critical steps and lists decision gates', () => {
    expect(criticalSteps(v)).toBe(1);
    expect(gates(v)).toEqual([{ step: 2, gate: 'Solution must be clear; if hazy, repeat the dispersion' }]);
  });
  it('renumbers after an empty step is skipped', () => {
    expect(stepsText(v).split('\n')[2]).toBe('3. Add HPMC K4M slowly — 0.6 % w/w');
    expect(stepsRows(v)[0]).toEqual(['1', 'Disperse poloxamer 407 in cold water (critical)', '4 °C, 500 rpm, 30 min', '']);
  });
  it('turns pasted text into steps', () => {
    const s = stepsFromText('1. Weigh the drug\n2) Dissolve in buffer\n- Filter through 0.45 µm\n\n');
    expect(s.rows.map((r) => r.text)).toEqual(['Weigh the drug', 'Dissolve in buffer', 'Filter through 0.45 µm']);
  });
  it('keeps one empty row when there is nothing to import', () => {
    expect(stepsFromText('   ').rows).toEqual([{ text: '' }]);
  });
});
