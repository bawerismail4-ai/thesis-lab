import { describe, expect, it } from 'vitest';
import { decodeAsdf, isJcamp, readColumns, readSpectrum, SpectrumError } from '../src/calc/spectra';

// A small JCAMP-DX file in the plain (AFFN) form, as a UV instrument writes it.
const AFFN = `##TITLE=Sumatriptan succinate in pH 6.4 buffer
##JCAMP-DX=4.24
##DATA TYPE=UV/VIS SPECTRUM
##XUNITS=NANOMETERS
##YUNITS=ABSORBANCE
##FIRSTX=220
##LASTX=224
##NPOINTS=5
##XFACTOR=1
##YFACTOR=0.001
##XYDATA=(X++(Y..Y))
220 100 150 200
223 250 300
##END=`;

describe('recognising a JCAMP-DX file', () => {
  it('knows one by its first line, not by its name', () => {
    expect(isJcamp(AFFN)).toBe(true);
    expect(isJcamp('time,signal\n0,1\n')).toBe(false);
  });
});

describe('reading a plain JCAMP-DX spectrum', () => {
  const s = readSpectrum(AFFN, 'sample.jdx');

  it('keeps what the instrument said it was', () => {
    expect(s.format).toBe('jcamp');
    expect(s.title).toBe('Sumatriptan succinate in pH 6.4 buffer');
    expect(s.kind).toBe('UV/VIS SPECTRUM');
  });

  it('turns the instrument\u2019s unit words into units a person types', () => {
    expect(s.xUnit).toBe('nm');
    expect(s.yUnit).toBe('AU');
  });

  it('applies the y factor, which is where the decimal point lives', () => {
    // 100 with YFACTOR 0.001 is an absorbance of 0.1, not 100.
    expect(s.points[0].y).toBeCloseTo(0.1, 12);
    expect(s.points[1].y).toBeCloseTo(0.15, 12);
  });

  it('spaces the x axis evenly across the whole table', () => {
    // Only the first x of each line is written; the rest follow at 1 nm.
    expect(s.points.map((p) => p.x)).toEqual([220, 221, 222, 223, 224]);
  });

  it('reads every point', () => {
    expect(s.points).toHaveLength(5);
    expect(s.notes).toEqual([]);
  });
});

describe('the squeezed and difference shorthands', () => {
  it('reads SQZ, where the first digit carries the sign', () => {
    // The letter replaces the leading digit: @ is 0, A is 1, B is 2. So A23
    // is 123 and B23 is 223; the lower case letters are the same, negative.
    expect(decodeAsdf('A23').map((d) => d.value)).toEqual([123]);
    expect(decodeAsdf('B23').map((d) => d.value)).toEqual([223]);
    expect(decodeAsdf('a23').map((d) => d.value)).toEqual([-123]);
    expect(decodeAsdf('@').map((d) => d.value)).toEqual([0]);
  });

  it('reads DIF, and marks it as a difference rather than a value', () => {
    const d = decodeAsdf('J5');
    expect(d[0]).toEqual({ value: 15, kind: 'dif' });
    expect(decodeAsdf('j5')[0]).toEqual({ value: -15, kind: 'dif' });
  });

  it('reads DUP, which repeats the value before it', () => {
    // A20 then V (=4) means 20, 20, 20, 20.
    expect(decodeAsdf('A20V').map((d) => d.value)).toEqual([120, 120, 120, 120]);
  });

  it('reads ordinary numbers beside the shorthands', () => {
    expect(decodeAsdf('1700 A23').map((d) => d.value)).toEqual([1700, 123]);
  });

  it('turns a difference line into real values', () => {
    const file = `##TITLE=FTIR
##XUNITS=1/CM
##YUNITS=TRANSMITTANCE
##FIRSTX=4000
##LASTX=3996
##NPOINTS=5
##XFACTOR=1
##YFACTOR=1
##XYDATA=(X++(Y..Y))
4000A00JJJ
##END=`;
    // 100, then +1 three times: 100 101 102 103. The x spacing is -1.
    const s = readSpectrum(file);
    expect(s.points.map((p) => p.y)).toEqual([100, 101, 102, 103]);
    expect(s.points.map((p) => p.x)).toEqual([4000, 3999, 3998, 3997]);
  });
});

describe('catching a damaged file instead of reading it short', () => {
  it('complains when a line\u2019s check value does not match', () => {
    const file = `##TITLE=FTIR
##XUNITS=1/CM
##YUNITS=TRANSMITTANCE
##FIRSTX=4000
##LASTX=3994
##NPOINTS=7
##XFACTOR=1
##YFACTOR=1
##XYDATA=(X++(Y..Y))
4000A00JJJ
3996A99JJJ
##END=`;
    // The second line should restate 103 and says 199 instead.
    const s = readSpectrum(file);
    expect(s.notes.join(' ')).toMatch(/failed the check value/);
    expect(s.notes.join(' ')).toMatch(/Export it from the instrument again/);
  });

  it('says so when the file holds fewer points than it claims', () => {
    const short = AFFN.replace('##NPOINTS=5', '##NPOINTS=900');
    expect(readSpectrum(short).notes.join(' ')).toMatch(/900 points but 5 were read/);
  });

  it('refuses a JCAMP file with a header and no data', () => {
    expect(() => readSpectrum('##TITLE=Nothing\n##END=')).toThrow(SpectrumError);
  });
});

describe('reading two columns out of whatever the instrument wrote above them', () => {
  const dsc = `Netzsch Proteus
Sample: F3 gel
Method: 10 K/min, 25 to 200 C

Temperature (C), Heat flow (mW)
25.0, 0.12
26.0, 0.14
27.0, 0.19
28.0, 0.31

End of data`;

  it('finds the numbers under the settings block', () => {
    const s = readColumns(dsc);
    expect(s.points).toHaveLength(4);
    expect(s.points[0]).toEqual({ x: 25, y: 0.12 });
  });

  it('takes the column headings from the line just above', () => {
    const s = readColumns(dsc);
    expect(s.xLabel).toBe('Temperature (C)');
    expect(s.yLabel).toBe('Heat flow (mW)');
    expect(s.xUnit).toBe('C');
    expect(s.yUnit).toBe('mW');
  });

  it('says plainly what it did not read, rather than dropping it silently', () => {
    const s = readColumns(dsc);
    expect(s.notes.join(' ')).toMatch(/5 lines above the numbers were not read/);
    expect(s.notes.join(' ')).toMatch(/1 line below the numbers was not read/);
  });

  it('reads tabs and runs of spaces as well as commas', () => {
    expect(readColumns('1\t2\n3\t4\n5\t6').points).toHaveLength(3);
    expect(readColumns('1  2\n3  4\n5  6').points).toHaveLength(3);
  });

  it('ignores comment lines', () => {
    expect(readColumns('# a note\n1,2\n2,3\n3,4').points).toHaveLength(3);
  });

  it('refuses a file with no column of numbers, and says what it looks for', () => {
    expect(() => readColumns('no numbers here\nnor here')).toThrow(/two numbers/);
  });
});

describe('formats it will not guess at', () => {
  it('turns away a binary vendor file and says what to do instead', () => {
    const binary = 'OPUS\u0000\u0000\u0000binary rubbish';
    expect(() => readSpectrum(binary, 'spectrum.spa')).toThrow(/Export/);
    expect(() => readSpectrum(binary, 'spectrum.spa')).toThrow(/ASCII, CSV or JCAMP-DX/);
  });

  it('says when a file named .jdx is not a JCAMP file', () => {
    expect(() => readSpectrum('1,2\n3,4\n5,6', 'spectrum.jdx')).toThrow(/does not begin with/);
  });
});

/**
 * Two checks the suite above did not have, added after a second decoder was
 * written from the JCAMP-DX character tables and compared against this one.
 * The two agreed exactly on an 880-point spectrum and on DIF/DUP lines, so
 * the second was thrown away rather than shipped - but these two cases were
 * worth keeping, because both fail silently rather than loudly.
 */
describe('two ways the shorthand can be misread without any error', () => {
  it('applies the sign to the whole number, not only the leading digit', () => {
    // b5 is minus twenty-five, not minus two followed by a five. Getting this
    // wrong shifts a spectrum instead of failing.
    expect(decodeAsdf('b5').map((d) => d.value)).toEqual([-25]);
    expect(decodeAsdf('j5').map((d) => d.value)).toEqual([-15]);
  });

  it('knows a bare E is a digit and a signed one is an exponent', () => {
    // E is +5 in the SQZ table, so 1.5E3 is not fifteen hundred - but an
    // explicit sign makes it an ordinary exponent again.
    expect(decodeAsdf('E').map((d) => d.value)).toEqual([5]);
    expect(decodeAsdf('1.5E+03').map((d) => d.value)).toEqual([1500]);
  });
});
