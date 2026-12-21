import { describe, expect, it } from 'vitest';
import {
  clockToMinutes,
  columnNumeric,
  detectDelimiter,
  findHeader,
  parseTable,
  readTable,
  splitLine,
  toNumber,
  toTime,
} from '../src/calc/table';

describe('splitting a line', () => {
  it('splits on the delimiter', () => {
    expect(splitLine('a,b,c', ',')).toEqual(['a', 'b', 'c']);
  });
  it('keeps a quoted field together, commas and all', () => {
    expect(splitLine('"Smith, J.",2.5,"a ""quoted"" word"', ',')).toEqual(['Smith, J.', '2.5', 'a "quoted" word']);
  });
  it('keeps empty cells', () => {
    expect(splitLine('a,,c', ',')).toEqual(['a', '', 'c']);
  });
});

describe('finding the delimiter', () => {
  it('sees a tab, which is what Excel pastes', () => {
    expect(detectDelimiter('Time\tArea\n0\t123\n5\t456')).toBe('\t');
  });
  it('sees a semicolon, which European Excel writes', () => {
    expect(detectDelimiter('Zeit;Fläche\n0;123\n5;456')).toBe(';');
  });
  it('sees a comma', () => {
    expect(detectDelimiter('Time,Area\n0,123\n5,456')).toBe(',');
  });
});

describe('reading one cell as a number', () => {
  it('reads plain numbers', () => {
    expect(toNumber('32.4')).toBe(32.4);
    expect(toNumber('-0.5')).toBe(-0.5);
    expect(toNumber(' 7 ')).toBe(7);
  });
  it('reads a decimal comma', () => {
    expect(toNumber('32,4')).toBe(32.4);
    expect(toNumber('0,05')).toBe(0.05);
  });
  it('drops the unit written beside the number', () => {
    expect(toNumber('32.4 °C')).toBe(32.4);
    expect(toNumber('98.7 %')).toBe(98.7);
    expect(toNumber('1.25 mPa·s')).toBe(1.25);
    expect(toNumber('6.8 pH')).toBe(6.8);
  });
  it('reads Excel thousands separators', () => {
    expect(toNumber('1,234')).toBe(1234);
    expect(toNumber('1,234,567')).toBe(1234567);
    expect(toNumber('1,234.56')).toBe(1234.56);
    expect(toNumber('1.234,56')).toBe(1234.56);
  });
  it('reads scientific notation', () => {
    expect(toNumber('1.2e-3')).toBeCloseTo(0.0012, 10);
  });
  it('treats "no reading" words as empty, never as zero', () => {
    for (const s of ['', '  ', 'n.d.', 'ND', 'n/a', '<LOQ', '< LOD', 'BQL', '-', '—', 'NaN', '###']) {
      expect(toNumber(s)).toBeNull();
    }
  });
  it('gives nothing for plain text', () => {
    expect(toNumber('Sample name')).toBeNull();
    expect(toNumber('F3 batch')).toBeNull();
  });
});

describe('time columns', () => {
  it('reads a clock time as minutes', () => {
    expect(clockToMinutes('00:30')).toBe(30);
    expect(clockToMinutes('1:30')).toBe(90);
    expect(clockToMinutes('1:30:30')).toBeCloseTo(90.5, 6);
    expect(clockToMinutes('30')).toBeNull();
  });
  it('converts a clock time into the unit the field uses', () => {
    expect(toTime('00:30', 'min')).toBe(30);
    expect(toTime('00:30', 'h')).toBe(0.5);
    expect(toTime('00:30', 's')).toBe(1800);
    expect(toTime('0.5', 'h')).toBe(0.5);
  });
});

describe('reading a whole table', () => {
  it('reads a tidy CSV', () => {
    const t = readTable('Time,Area\n0,0\n5,1234\n10,2345');
    expect(t.header).toEqual(['Time', 'Area']);
    expect(t.body).toEqual([
      ['0', '0'],
      ['5', '1234'],
      ['10', '2345'],
    ]);
    expect(t.preamble).toEqual([]);
  });

  it('skips the instrument preamble and finds the real header', () => {
    const text = [
      'Instrument: Agilent 1260',
      'Method: SUMA_ISO_01.M',
      'Injection date,21/12/2026 09:14',
      '',
      'Sample Name,RT (min),Area (mAU*s),Height',
      'STD 10,3.42,"1,234,567",98765',
      'F3-1,3.41,"1,201,004",96120',
    ].join('\n');
    const t = readTable(text);
    expect(t.header).toEqual(['Sample Name', 'RT (min)', 'Area (mAU*s)', 'Height']);
    expect(t.body).toHaveLength(2);
    expect(t.preamble.length).toBeGreaterThan(0);
    expect(t.preamble.join(' ')).toMatch(/Agilent/);
  });

  it('reads a block pasted out of Excel', () => {
    const t = readTable('Time (h)\tVial 1\tVial 2\tVial 3\n0.5\t12,4\t11,9\t13,0\n1\t24,8\t23,7\t25,1');
    expect(t.header).toEqual(['Time (h)', 'Vial 1', 'Vial 2', 'Vial 3']);
    expect(t.body[0]).toEqual(['0.5', '12,4', '11,9', '13,0']);
  });

  it('drops blank lines and trailing empty columns', () => {
    const rows = parseTable('a,b,,\n\n1,2,,\n');
    expect(rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('copes with numbers only, naming the columns itself', () => {
    const t = readTable('0\t1.2\n5\t3.4');
    expect(t.headerAt).toBe(-1);
    expect(t.header).toEqual(['Column 1', 'Column 2']);
    expect(t.body).toHaveLength(2);
  });

  it('counts how many cells of a column are numbers', () => {
    const t = readTable('Name,Value\nA,1\nB,n.d.\nC,3');
    expect(columnNumeric(t.body, 0)).toBe(0);
    expect(columnNumeric(t.body, 1)).toBe(2);
  });

  it('does not mistake a numeric first row for a header', () => {
    const t = findHeader([
      ['1', '2'],
      ['3', '4'],
    ]);
    expect(t.headerAt).toBe(-1);
  });
});
