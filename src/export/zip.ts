// A small ZIP writer, because a Word document is a ZIP of XML files.
//
// There is no library for this in the app and there does not need to be: the
// format is a header before each file, the file, and a directory at the end
// listing where each one started. Everything here is written by hand so that
// nothing has to be fetched and nothing can phone home.
//
// Compression is the browser's own CompressionStream('deflate-raw'), which is
// exactly what ZIP wants. Where that is missing the files are stored whole,
// which is still a valid ZIP — a little larger, and Word does not mind.

export interface ZipEntry {
  /** The path inside the archive, e.g. "word/document.xml". */
  path: string;
  bytes: Uint8Array;
  /** Leave the bytes alone (already small, or already compressed, like a JPEG). */
  store?: boolean;
}

const utf8 = (s: string) => new TextEncoder().encode(s);

/** The CRC-32 ZIP checks every file against. */
const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  const CS = (globalThis as { CompressionStream?: typeof CompressionStream }).CompressionStream;
  if (!CS) return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CS('deflate-raw'));
    const out = new Uint8Array(await new Response(stream).arrayBuffer());
    // Compression that makes the file bigger is not compression.
    return out.length < bytes.length ? out : null;
  } catch {
    return null;
  }
}

/**
 * MS-DOS date and time, which is what ZIP stores. Seconds have two-second
 * resolution; that is the format's own limit, not a mistake.
 */
export function dosTime(d: Date): { time: number; date: number } {
  const year = Math.max(1980, d.getFullYear());
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

class Writer {
  private parts: Uint8Array[] = [];
  length = 0;

  push(b: Uint8Array) {
    this.parts.push(b);
    this.length += b.length;
  }

  u16(n: number) {
    this.push(new Uint8Array([n & 0xff, (n >> 8) & 0xff]));
  }

  u32(n: number) {
    this.push(new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]));
  }

  done(): Uint8Array {
    const out = new Uint8Array(this.length);
    let at = 0;
    for (const p of this.parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  }
}

/** Builds the whole archive in memory. A thesis chapter is small; this is fine. */
export async function zip(entries: ZipEntry[], now = new Date()): Promise<Uint8Array> {
  const { time, date } = dosTime(now);
  const w = new Writer();
  const central: { path: Uint8Array; crc: number; packed: number; raw: number; method: number; at: number }[] = [];

  for (const e of entries) {
    const path = utf8(e.path);
    const raw = e.bytes;
    const crc = crc32(raw);
    const packed = e.store ? null : await deflate(raw);
    const body = packed ?? raw;
    const method = packed ? 8 : 0;
    const at = w.length;
    w.u32(0x04034b50); // local file header
    w.u16(20); // version needed
    w.u16(0x0800); // the file names are UTF-8
    w.u16(method);
    w.u16(time);
    w.u16(date);
    w.u32(crc);
    w.u32(body.length);
    w.u32(raw.length);
    w.u16(path.length);
    w.u16(0); // no extra field
    w.push(path);
    w.push(body);
    central.push({ path, crc, packed: body.length, raw: raw.length, method, at });
  }

  const dirAt = w.length;
  for (const c of central) {
    w.u32(0x02014b50); // central directory header
    w.u16(20); // version made by
    w.u16(20); // version needed
    w.u16(0x0800);
    w.u16(c.method);
    w.u16(time);
    w.u16(date);
    w.u32(c.crc);
    w.u32(c.packed);
    w.u32(c.raw);
    w.u16(c.path.length);
    w.u16(0); // extra
    w.u16(0); // comment
    w.u16(0); // disk
    w.u16(0); // internal attributes
    w.u32(0); // external attributes
    w.u32(c.at);
    w.push(c.path);
  }
  const dirSize = w.length - dirAt;

  w.u32(0x06054b50); // end of central directory
  w.u16(0);
  w.u16(0);
  w.u16(central.length);
  w.u16(central.length);
  w.u32(dirSize);
  w.u32(dirAt);
  w.u16(0); // no comment
  return w.done();
}

/** Escapes text for XML, which is most of what a .docx is made of. */
export function xml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML 1.0 has no way of carrying at all.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
}

export { utf8 };
