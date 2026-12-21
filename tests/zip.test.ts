import { describe, expect, it } from 'vitest';
import { crc32, dosTime, xml, zip } from '../src/export/zip';
import { readZip } from './unzip';

const utf8 = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe('the checksum', () => {
  it('matches the value every unzipper computes', () => {
    // The CRC-32 of "123456789" is a standard check value.
    expect(crc32(utf8('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array(0))).toBe(0);
  });
});

describe('the archive', () => {
  it('holds one file back, byte for byte', async () => {
    const files = await readZip(await zip([{ path: 'hello.txt', bytes: utf8('Hello, thesis.') }]));
    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('hello.txt');
    expect(text(files[0].body)).toBe('Hello, thesis.');
  });

  it('holds several, in the order they were given', async () => {
    const files = await readZip(
      await zip([
        { path: '[Content_Types].xml', bytes: utf8('<a/>') },
        { path: 'word/document.xml', bytes: utf8('<b/>') },
        { path: 'word/media/image1.png', bytes: new Uint8Array([1, 2, 3]), store: true },
      ]),
    );
    expect(files.map((f) => f.path)).toEqual(['[Content_Types].xml', 'word/document.xml', 'word/media/image1.png']);
    expect([...files[2].body]).toEqual([1, 2, 3]);
  });

  it('compresses what is worth compressing', async () => {
    const long = utf8('the same sentence over and over. '.repeat(200));
    const files = await readZip(await zip([{ path: 'long.txt', bytes: long }]));
    expect(text(files[0].body)).toBe(text(long));
    // Either it was deflated, or this runtime has no CompressionStream and
    // stored it whole; both have to read back the same.
    expect([0, 8]).toContain(files[0].method);
  });

  it('leaves a file alone when asked to, even a long one', async () => {
    const long = utf8('x'.repeat(5000));
    const files = await readZip(await zip([{ path: 'kept.bin', bytes: long, store: true }]));
    expect(files[0].method).toBe(0);
    expect(files[0].body.length).toBe(5000);
  });

  it('keeps a file that compression would only make bigger', async () => {
    const random = new Uint8Array(2048);
    for (let i = 0; i < random.length; i++) random[i] = (i * 7919) % 256;
    const files = await readZip(await zip([{ path: 'noise.bin', bytes: random }]));
    expect(files[0].body.length).toBe(2048);
  });

  it('writes an empty archive rather than nothing', async () => {
    const bytes = await zip([]);
    expect(bytes.length).toBe(22);
    expect(readZip(bytes)).toEqual([]);
  });

  it('carries a name with letters a thesis actually uses', async () => {
    const files = await readZip(await zip([{ path: 'word/Chapitre-3 — résumé.xml', bytes: utf8('<x/>') }]));
    expect(files[0].path).toBe('word/Chapitre-3 — résumé.xml');
  });
});

describe('the timestamp', () => {
  it('packs the date the way MS-DOS did', () => {
    const { time, date } = dosTime(new Date(2026, 5, 1, 14, 30, 44));
    expect(date).toBe(((2026 - 1980) << 9) | (6 << 5) | 1);
    expect(time).toBe((14 << 11) | (30 << 5) | 22);
  });

  it('does not go back before 1980, which the format cannot hold', () => {
    expect(dosTime(new Date(1970, 0, 1)).date >> 9).toBe(0);
  });
});

describe('escaping text for XML', () => {
  it('escapes what would break the document', () => {
    expect(xml('a & b < c > d "e" \'f\'')).toBe('a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;');
  });

  it('keeps the accents and symbols a thesis is full of', () => {
    expect(xml('34 °C, 0.5 % w/v, µg/mL, F1–F9')).toBe('34 °C, 0.5 % w/v, µg/mL, F1–F9');
  });

  it('drops control characters XML cannot carry', () => {
    expect(xml('before\u0007after')).toBe('beforeafter');
    expect(xml('keep\tthe\ttabs\nand newlines')).toBe('keep\tthe\ttabs\nand newlines');
  });
});
