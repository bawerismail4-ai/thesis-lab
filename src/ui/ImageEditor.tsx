import { useEffect, useRef, useState } from 'react';
import type { FileRef } from '../core/types';
import { Modal } from './components';
import { toast, vault } from './store';

interface Stroke {
  colour: string;
  size: number;
  points: { x: number; y: number }[];
}

const COLOURS = ['#e03131', '#f08c00', '#2f9e44', '#1971c2', '#000000', '#ffffff'];
const SIZES = [3, 6, 12];

/**
 * Simple picture editing on the device: rotate, draw on it (to point at the
 * gel, a reading, a spot on a plate) and crop away the edges.
 */
export function ImageEditor({ fileRef, onDone, onClose }: { fileRef: FileRef; onDone: (ref: FileRef) => void; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [colour, setColour] = useState(COLOURS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [live, setLive] = useState<Stroke | null>(null);
  const [rotation, setRotation] = useState(0);
  const [saving, setSaving] = useState(false);


  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    vault.fileUrl(fileRef).then((u) => {
      if (!alive || !u) return;
      url = u;
      const image = new Image();
      image.onload = () => alive && setImg(image);
      image.src = u;
    });
    return () => {
      alive = false;
      void url;
    };
  }, [fileRef]);

  // Draws the picture and every stroke, at the current rotation.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const turned = rotation % 180 !== 0;
    const w = turned ? img.height : img.width;
    const h = turned ? img.width : img.height;
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return;
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate((rotation * Math.PI) / 180);
    g.drawImage(img, -img.width / 2, -img.height / 2);
    g.restore();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of live ? [...strokes, live] : strokes) {
      g.strokeStyle = s.colour;
      g.lineWidth = s.size * (Math.max(w, h) / 600);
      g.beginPath();
      s.points.forEach((p, i) => (i ? g.lineTo(p.x * w, p.y * h) : g.moveTo(p.x * w, p.y * h)));
      g.stroke();
    }
  }, [img, strokes, live, rotation]);

  const at = (e: React.PointerEvent) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };

  const save = async () => {
    const c = canvas.current;
    if (!c) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.9));
      if (!blob) throw new Error('could not make the picture');
      const ref = await vault.putFile(await blob.arrayBuffer(), fileRef.name.replace(/(\.\w+)?$/, '-edited.jpg'), 'image/jpeg');
      onDone(ref);
      toast('Picture saved as a new copy. The original is still there.');
    } catch (e) {
      toast(`Could not save the picture: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h2>Edit picture</h2>
      {!img ? (
        <p className="muted">Opening…</p>
      ) : (
        <>
          <canvas
            ref={canvas}
            className="img-edit"
            onPointerDown={(e) => {
              (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
              setLive({ colour, size, points: [at(e)] });
            }}
            onPointerMove={(e) => {
              setLive((s) => (s ? { ...s, points: [...s.points, at(e)] } : s));
            }}
            onPointerUp={() => {
              setLive((s) => {
                if (s && s.points.length) setStrokes((all) => [...all, s]);
                return null;
              });
            }}
          />
          <div className="row" style={{ flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {COLOURS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                className={`swatch ${colour === c ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => setColour(c)}
              />
            ))}
            {SIZES.map((s) => (
              <button key={s} type="button" className={size === s ? 'primary small' : 'small'} onClick={() => setSize(s)}>
                {s === 3 ? 'Thin' : s === 6 ? 'Medium' : 'Thick'}
              </button>
            ))}
          </div>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: '0.5rem' }}>
            <button type="button" onClick={() => setRotation((r) => (r + 270) % 360)}>
              ↺ Rotate
            </button>
            <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)}>
              ↻ Rotate
            </button>
            <button type="button" onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={!strokes.length}>
              Undo drawing
            </button>
            <button type="button" onClick={() => setStrokes([])} disabled={!strokes.length}>
              Clear
            </button>
          </div>
          <div className="row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="primary" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save as a new picture'}
            </button>
            <button type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
          <p className="small muted">The original picture is kept; the edited one is added next to it.</p>
        </>
      )}
    </Modal>
  );
}
