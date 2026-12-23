import { describe, expect, it } from 'vitest';
import { axisGaps, checkAxis, checkFigureAxes } from '../src/calc/axisCheck';

describe('an axis with a real unit', () => {
  it('passes, and names what it is in', () => {
    const v = checkAxis('The y-axis', 'mg/mL');
    expect(v.state).toBe('fine');
    expect(v.message).toMatch(/is in /);
  });

  it('accepts the awkward ones the app knows', () => {
    for (const u of ['\u00b0C', '%w/v', 'Pa\u00b7s', 'mPa\u00b7s', 'cm\u00b2/s', 'mOsm/kg']) {
      expect(checkAxis('The y-axis', u).state).toBe('fine');
    }
  });
});

describe('an axis with no unit', () => {
  it('is caught, because it is the first thing an examiner circles', () => {
    const v = checkAxis('The y-axis', undefined);
    expect(v.state).toBe('missing');
    expect(v.message).toMatch(/examiner circles/);
  });

  it('treats blank and whitespace alike', () => {
    expect(checkAxis('The y-axis', '   ').state).toBe('missing');
  });

  it('does not nag about a count or a ratio', () => {
    // A gelation score of 0 to 4 has no unit and never should have one.
    expect(checkAxis('The y-axis', undefined, true).state).toBe('fine');
  });
});

describe('an axis labelled with something that is not a unit', () => {
  it('catches a word typed before there was a unit picker', () => {
    const v = checkAxis('The y-axis', 'mg per ml');
    expect(v.state).toBe('unknown');
    expect(v.message).toMatch(/does not recognise as a unit/);
  });

  it('says what it will and will not do with it', () => {
    // It still prints: refusing to draw the figure would be worse than
    // drawing it with a label nothing can check.
    const v = checkAxis('The y-axis', 'degrees centigrade-ish');
    expect(v.message).toMatch(/will still be printed/);
    expect(v.message).toMatch(/nothing can convert it/);
  });

  it('catches a hedge, which is two units and therefore none', () => {
    expect(checkAxis('The y-axis', 'g or mL').state).toBe('unknown');
  });

  it('offers what it thinks was meant, when it can tell', () => {
    // Only where the catalogue has a near spelling. Where it has none, the
    // message stands on its own rather than inventing a guess.
    const v = checkAxis('The y-axis', 'ug/ml');
    expect(v.state).toBe('fine');
    const u = checkAxis('The y-axis', 'furlongs per fortnight');
    expect(u.state).toBe('unknown');
    expect(u.suggestions).toBeUndefined();
  });
});

describe('a whole figure', () => {
  it('checks both axes of a profile', () => {
    const gaps = axisGaps({ xLabel: 'Time', yLabel: 'Released', xUnit: 'min', yUnit: '%' });
    expect(gaps).toEqual([]);
  });

  it('does not ask a bar chart\u2019s category axis for a unit', () => {
    // The x-axis of a bar chart is F1, F2, F3. There is no unit for that.
    const gaps = axisGaps({ xLabel: '', yLabel: 'Viscosity', yUnit: 'mPa\u00b7s', xIsCategory: true });
    expect(gaps).toEqual([]);
  });

  it('reports the missing one before the merely unrecognised one', () => {
    const v = checkFigureAxes({ xLabel: 'T', yLabel: 'V', xUnit: 'furlongs', yUnit: undefined });
    expect(v[0].state).toBe('missing');
    expect(v[0].axis).toBe('The y-axis');
    expect(v[1].state).toBe('unknown');
  });

  it('finds both when both are wrong', () => {
    expect(axisGaps({ xLabel: 'T', yLabel: 'V' }).length).toBe(2);
  });
});
