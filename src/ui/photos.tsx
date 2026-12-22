// Photographs: the small copy in the list, the picture itself only when it is
// opened. Kept in its own module so that a screening table can hold a
// photograph per row without importing the whole field dispatcher, which
// imports the screening table back.

import { useEffect, useState } from 'react';
import type { FileRef } from '../core/types';
import { explainError } from './components';
import { nameForMime, pickFile, shrinkImage, thumbnailOf } from './files';
import { loadPrefs } from '../core/prefs';
import { toast, vault } from './store';

export function useFileUrl(ref: FileRef | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const id = ref?.fileId;
    setUrl(null);
    if (ref) vault.fileUrl(ref, true).then((u) => (alive ? setUrl(u) : vault.releaseFileUrl(ref.fileId)));
    return () => {
      alive = false;
      if (id) vault.releaseFileUrl(id);
    };
  }, [ref?.fileId]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}

/** The small copy of a photograph, where there is one, and the picture itself otherwise. */
export function thumbRef(f: FileRef): FileRef {
  return f.thumbId
    ? { fileId: f.thumbId, name: f.name, mime: 'image/jpeg', size: f.thumbSize ?? 0 }
    : f;
}

/**
 * One photograph in a list. It shows the small copy; the picture itself is
 * only decrypted when it is opened, which is what keeps a notebook of five
 * hundred photographs light enough for a phone.
 */
function Thumb({ fileRef, onRemove }: { fileRef: FileRef; onRemove?: () => void }) {
  const small = thumbRef(fileRef);
  const url = useFileUrl(small);
  const [opening, setOpening] = useState(false);
  const open = async () => {
    setOpening(true);
    try {
      const full = await vault.fileUrl(fileRef);
      if (full) window.open(full, '_blank', 'noreferrer');
    } catch (err) {
      toast(explainError(err, 'open the photo'), { kind: 'error' });
    } finally {
      setOpening(false);
    }
  };
  return (
    <div className="ph">
      {url ? (
        <button
          type="button"
          className="ph-open"
          onClick={open}
          title={opening ? 'Opening…' : 'Open the full-size photo'}
          aria-label={`Open the full-size photo: ${fileRef.name}`}
        >
          <img src={url} alt={fileRef.name} loading="lazy" decoding="async" />
        </button>
      ) : null}
      {onRemove && (
        <button type="button" aria-label={`Remove ${fileRef.name}`} onClick={onRemove}>
          ✕
        </button>
      )}
    </div>
  );
}

export function Photos({ value, onChange, editable }: { value: FileRef[]; onChange?: (v: FileRef[]) => void; editable?: boolean }) {
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const files = await pickFile('image/*', true);
    if (!files.length) return;
    setBusy(true);
    try {
      const keepOriginals = loadPrefs().keepOriginals;
      const refs: FileRef[] = [];
      for (const f of files) {
        const { bytes, mime } = await shrinkImage(f);
        const ref = await vault.putFile(bytes, nameForMime(f.name, mime), mime);
        // A small copy for lists, so a hundred photographs on one screen do
        // not mean a hundred whole pictures in memory.
        const small = await thumbnailOf(new Blob([bytes], { type: mime }));
        if (small) {
          const t = await vault.putFile(small.bytes, `thumb-${ref.name}`, small.mime);
          ref.thumbId = t.fileId;
          ref.thumbSize = t.size;
        }
        // The untouched picture, only when the user asked for it.
        if (keepOriginals && bytes.byteLength < f.size) {
          const o = await vault.putFile(await f.arrayBuffer(), `original-${f.name}`, f.type || 'image/jpeg');
          ref.originalId = o.fileId;
          ref.originalSize = o.size;
        }
        refs.push(ref);
      }
      onChange?.([...value, ...refs]);
    } catch (e) {
      toast(explainError(e, 'add the photo'), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      {value.length > 0 && (
        <div className="photos" style={{ marginBottom: '0.5rem' }}>
          {value.map((f, i) => (
            <Thumb key={f.fileId} fileRef={f} onRemove={editable ? () => onChange?.(value.filter((_, j) => j !== i)) : undefined} />
          ))}
        </div>
      )}
      {editable && (
        <button type="button" onClick={add} disabled={busy}>
          📷 {busy ? 'Adding…' : 'Add photos'}
        </button>
      )}
    </div>
  );
}

