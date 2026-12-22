// Saving files out of the app and shrinking photos before storing them.

/** Save a file: on phones opens the Share sheet (Save to Files, email…), else downloads. */
export async function saveFile(bytes: Uint8Array | Blob, name: string, mime: string, preferShare = true): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type: mime });
  const file = new File([blob], name, { type: mime });
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  if (preferShare && mobile && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}

export function pickFile(accept = '', multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    if (accept) input.accept = accept;
    input.multiple = multiple;
    let done = false;
    const finish = (files: File[]) => {
      if (done) return;
      done = true;
      resolve(files);
    };
    input.onchange = () => finish(Array.from(input.files ?? []));
    // Closing the picker without choosing anything: let the caller carry on.
    input.oncancel = () => finish([]);
    input.click();
  });
}

/** Only links the browser can safely open. Anything else is shown as plain text. */
export function safeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^(https?:|mailto:)/i.test(text)) {
    try {
      return new URL(text).href;
    } catch {
      return null;
    }
  }
  if (/^10\.\d{4,9}\//.test(text)) return `https://doi.org/${text}`; // a bare DOI
  if (/^www\./i.test(text)) return `https://${text}`;
  return null;
}

/** Resize a photo to at most `max` pixels on the long side (saves a lot of space). */
export async function shrinkImage(file: File, max = 1600, quality = 0.85): Promise<{ bytes: ArrayBuffer; mime: string }> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (blob && blob.size < file.size) return { bytes: await blob.arrayBuffer(), mime: 'image/jpeg' };
  } catch {
    /* unsupported format: keep the original */
  }
  return { bytes: await file.arrayBuffer(), mime: file.type || 'application/octet-stream' };
}

/**
 * The small copy of a photograph that lists and entries show.
 *
 * 400 pixels on the long side at quality 0.7 is about 20 KB: small enough that
 * a hundred of them cost less than one photograph, and sharp enough on a
 * phone screen at the size they are drawn.
 */
export async function thumbnailOf(
  source: File | Blob,
  max = 400,
  quality = 0.7,
): Promise<{ bytes: ArrayBuffer; mime: string } | null> {
  try {
    const bmp = await createImageBitmap(source);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (!blob) return null;
    return { bytes: await blob.arrayBuffer(), mime: 'image/jpeg' };
  } catch {
    return null; // a format the browser cannot decode: no small copy, no harm
  }
}

/** A file name that matches what was actually stored. */
export function nameForMime(original: string, mime: string): string {
  if (mime === 'image/jpeg') return original.replace(/\.(heic|heif|png|webp|tiff?|bmp)$/i, '.jpg');
  return original;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
