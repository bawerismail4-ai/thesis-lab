/**
 * A small ZIP reader, so a Word document someone sends you can be opened.
 *
 * The mirror of zip.ts, and for the same reason: no library, nothing fetched,
 * nothing that can phone home. A supervision form arrives as a .docx, and the
 * student should be able to open it in the app without it going anywhere.
 *
 * ZIP is read from the end: the central directory at the back says where each
 * file starts. Reading it that way rather than walking the local headers
 * forward is what lets a file written by Word - which does not always fill in
 * the sizes in the local header - be read at all.
 *
 * Decompression is the browser's own DecompressionStream('deflate-raw'). A
 * browser without it can still read a ZIP whose entries are stored whole.
 */

export interface ZipFile {
  path: string;
  bytes: Uint8Array;
}

export class ZipError extends Error {}

const EOCD = 0x06054b50;
const CEN = 0x02014b50;

function u16(b: Uint8Array, at: number) {
  return b[at] | (b[at + 1] << 8);
}
function u32(b: Uint8Array, at: number) {
  return (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0;
}

/** Read every file in a ZIP. */
export async function unzip(bytes: Uint8Array): Promise<ZipFile[]> {
  const eocd = findEocd(bytes);
  if (eocd < 0) {
    throw new ZipError(
      'This file is not a ZIP archive, so it is not a Word document either. A .docx that will not open here is usually a .doc from an older Word, or a file that was renamed rather than saved.',
    );
  }

  const count = u16(bytes, eocd + 10);
  let at = u32(bytes, eocd + 16);
  const out: ZipFile[] = [];

  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || u32(bytes, at) !== CEN) {
      throw new ZipError('This archive\u2019s index is damaged, so the file cannot be read.');
    }
    const method = u16(bytes, at + 10);
    const compressed = u32(bytes, at + 20);
    const nameLen = u16(bytes, at + 28);
    const extraLen = u16(bytes, at + 30);
    const commentLen = u16(bytes, at + 32);
    const localAt = u32(bytes, at + 42);
    const path = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));

    // The local header repeats the name and extra fields; the data follows it.
    const localNameLen = u16(bytes, localAt + 26);
    const localExtraLen = u16(bytes, localAt + 28);
    const start = localAt + 30 + localNameLen + localExtraLen;
    const raw = bytes.subarray(start, start + compressed);

    if (!path.endsWith('/')) {
      out.push({
        path,
        bytes: method === 0 ? raw.slice() : await inflate(raw, path),
      });
    }
    at += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** The end-of-directory record, searched for from the back as ZIP requires. */
function findEocd(b: Uint8Array): number {
  const earliest = Math.max(0, b.length - 0xffff - 22);
  for (let i = b.length - 22; i >= earliest; i--) {
    if (u32(b, i) === EOCD) return i;
  }
  return -1;
}

async function inflate(raw: Uint8Array, path: string): Promise<Uint8Array> {
  const DS = (globalThis as { DecompressionStream?: typeof DecompressionStream })
    .DecompressionStream;
  if (!DS) {
    throw new ZipError(
      'This browser cannot un-compress a ZIP archive, so Word files cannot be opened here. Safari from version 16.4, and any recent Chrome or Firefox, can.',
    );
  }
  try {
    const stream = new Blob([raw as BlobPart]).stream().pipeThrough(new DS('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new ZipError(`The part of the file called ${path} is damaged and could not be read.`);
  }
}

/** One named file out of an archive, as text. */
export function textOf(files: ZipFile[], path: string): string | undefined {
  const f = files.find((x) => x.path === path);
  return f ? new TextDecoder().decode(f.bytes) : undefined;
}
