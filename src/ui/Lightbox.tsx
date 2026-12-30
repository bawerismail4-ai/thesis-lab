// Looking at a photograph properly, without leaving the notebook.
//
// WHAT WAS WRONG WITH THE OLD WAY
// Opening a photograph handed it to the browser in a new tab. On a phone
// that means the app disappears, the picture arrives with no scale, and
// coming back is a guess. For a gelation photograph the scale is the whole
// point: a gel that looks twice the size may only have been held closer to
// the lens.
//
// WHAT THIS DOES
// The picture fills the screen over the app, and you can get close to it:
//   pinch, or the wheel, or double-tap   to zoom, up to eight times
//   drag                                 to move around, once zoomed
//   swipe down, Escape, or the X         to close
//   left and right                       the other photographs on the entry
//
// THE SCALE BAR IS THE PART THAT MATTERS
// If the photograph has been calibrated against something of a known size,
// the bar underneath is drawn from that calibration and RECOMPUTED AS YOU
// ZOOM, so it is true at every magnification. Zooming in on a gel and
// reading its diameter off the bar is then a real measurement rather than an
// impression. An uncalibrated photograph says so, rather than showing a bar
// that would be a lie.
//
// WHAT IT DOES NOT DO
// It does not touch the picture. There is no sharpening, no contrast, no
// correction of any kind - what you see is the file as it was saved, because
// a photograph in a thesis is evidence and evidence is not retouched.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FileRef } from '../core/types';
import type { Scale } from '../core/photos';
import { barForView } from '../core/photos';
import { useFileUrl } from './photos';
import { stillness } from './reveal';

const MAX = 8;
const MIN = 1;
/** How wide the scale bar aims to be on screen, before it is rounded to a nice length. */
const BAR_TARGET = 130;

interface View {
  s: number;
  x: number;
  y: number;
}

const HOME: View = { s: 1, x: 0, y: 0 };

/** Keep the picture from being dragged off the screen entirely. */
function clamp(v: View, box: { w: number; h: number }): View {
  const s = Math.min(MAX, Math.max(MIN, v.s));
  const limX = (box.w * (s - 1)) / 2;
  const limY = (box.h * (s - 1)) / 2;
  return {
    s,
    x: Math.min(limX, Math.max(-limX, v.x)),
    y: Math.min(limY, Math.max(-limY, v.y)),
  };
}

/**
 * How large the picture is drawn before any zoom: the largest it can be
 * inside the stage without being cut or stretched. Worked out from the two
 * shapes rather than measured off the element, because a measurement taken
 * straight after loading can precede the browser settling the layout, and a
 * measurement taken later includes the zoom.
 */
function fitted_(box: { w: number; h: number }, nat: { w: number; h: number }): { w: number; h: number } {
  if (!box.w || !box.h || !nat.w || !nat.h) return { w: 0, h: 0 };
  const k = Math.min(box.w / nat.w, box.h / nat.h);
  return { w: nat.w * k, h: nat.h * k };
}

export function Lightbox({
  photos,
  start,
  scales,
  onClose,
}: {
  photos: FileRef[];
  start: number;
  /** Calibration per file id, where the entry has one. */
  scales?: Record<string, Scale>;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [view, setView] = useState<View>(HOME);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [drawn, setDrawn] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const shut = useRef<HTMLButtonElement>(null);
  const still = stillness();

  const photo = photos[i];
  const url = useFileUrl(photo);

  // Each photograph starts fitted to the screen, however the last one was left.
  useEffect(() => {
    setView(HOME);
    setNat(null);
    setDrawn(null);
    setFailed(false);
    setSlide(0);
    setShove(0);
  }, [photo?.fileId]);

  // The close button takes the focus, so Escape and Tab behave and a screen
  // reader announces what has opened.
  useEffect(() => {
    shut.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Turning a phone on its side changes how large the picture is drawn, and
  // with it what the scale bar means.
  useEffect(() => {
    const onResize = () => {
      const el = img.current;
      if (el?.naturalWidth) {
        const r = stage.current?.getBoundingClientRect();
        setDrawn(fitted_({ w: r?.width ?? 0, h: r?.height ?? 0 }, { w: el.naturalWidth, h: el.naturalHeight }));
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const step = useCallback(
    (by: number) => setI((n) => (photos.length ? (n + by + photos.length) % photos.length : n)),
    [photos.length],
  );

  const box = useCallback(() => {
    const r = stage.current?.getBoundingClientRect();
    return { w: r?.width ?? 0, h: r?.height ?? 0 };
  }, []);

  const zoomTo = useCallback(
    (s: number) => setView((v) => clamp({ ...v, s }, box())),
    [box],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === '+' || e.key === '=') zoomTo(view.s * 1.5);
      else if (e.key === '-') zoomTo(view.s / 1.5);
      else if (e.key === '0') setView(HOME);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, step, zoomTo, view.s]);

  // ------------------------------------------------------------- gestures
  // One pointer map serves pinch, drag and swipe-to-close, so a finger lifted
  // mid-gesture can never leave the picture stuck mid-movement.
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const from = useRef<{ gap: number; view: View; mid: { x: number; y: number } } | null>(null);
  const tap = useRef<{ t: number; x: number; y: number } | null>(null);
  const [shove, setShove] = useState(0);
  // Sideways, for moving between the photographs on an entry.
  const [slide, setSlide] = useState(0);

  const gap = () => {
    const [a, b] = [...pts.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const mid = () => {
    const all = [...pts.current.values()];
    const n = all.length || 1;
    return {
      x: all.reduce((t, p) => t + p.x, 0) / n,
      y: all.reduce((t, p) => t + p.y, 0) / n,
    };
  };

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    from.current = { gap: gap(), view, mid: mid() };
  };

  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const f = from.current;
    if (!f) return;
    const now = mid();
    if (pts.current.size >= 2 && f.gap > 0) {
      // Pinch: the distance between the fingers sets the magnification, and
      // the picture follows the point between them, so it zooms where you
      // are looking instead of at the middle of the screen.
      const ratio = gap() / f.gap;
      setView(clamp({ s: f.view.s * ratio, x: f.view.x + (now.x - f.mid.x), y: f.view.y + (now.y - f.mid.y) }, box()));
    } else if (view.s > 1.01) {
      setView(clamp({ ...f.view, x: f.view.x + (now.x - f.mid.x), y: f.view.y + (now.y - f.mid.y) }, box()));
    } else {
      // Not zoomed, one finger: down closes, sideways moves to the next
      // photograph. Whichever way the finger has gone furthest wins, decided
      // once per drag rather than per frame, so a slightly diagonal swipe
      // does not flicker between the two.
      const dx = now.x - f.mid.x;
      const dy = now.y - f.mid.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        setSlide(dx);
        setShove(0);
      } else {
        setShove(Math.max(0, dy));
        setSlide(0);
      }
    }
  };

  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size === 0) {
      if (shove > 110) {
        onClose();
        return;
      }
      if (Math.abs(slide) > 70 && photos.length > 1) {
        // Swiped left: the next photograph comes in from the right, which is
        // the way a pile of prints is gone through.
        step(slide < 0 ? 1 : -1);
        setSlide(0);
        setShove(0);
        from.current = null;
        tap.current = null;
        return;
      }
      setSlide(0);
      setShove(0);
      // Double-tap zooms in and out again, which is faster than pinching on
      // a phone held in one hand.
      const t = Date.now();
      const last = tap.current;
      if (last && t - last.t < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 32) {
        setView((v) => (v.s > 1.01 ? HOME : clamp({ s: 2.5, x: 0, y: 0 }, box())));
        tap.current = null;
      } else {
        tap.current = { t, x: e.clientX, y: e.clientY };
      }
    }
    from.current = pts.current.size ? { gap: gap(), view, mid: mid() } : null;
  };

  const wheel = (e: React.WheelEvent) => {
    if (!stage.current) return;
    setView((v) => clamp({ ...v, s: v.s * (e.deltaY < 0 ? 1.12 : 1 / 1.12) }, box()));
  };

  // --------------------------------------------------------- the scale bar
  const scale = photo ? scales?.[photo.fileId] : undefined;
  // The sum itself lives with the rest of the calibration, in core/photos,
  // where it is tested. A bar that lies about a size is worse than no bar.
  const bar = scale && nat && drawn ? barForView(scale, nat.w, drawn.w, view.s, BAR_TARGET) : null;

  if (!photo) return null;
  const fitted = view.s <= 1.01;

  return (
    <div
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label={`Photograph: ${photo.name}`}
      style={{ opacity: shove ? Math.max(0.3, 1 - shove / 320) : 1 }}
    >
      <div className="lb-bar">
        <span className="lb-name" title={photo.name}>
          {photo.name}
        </span>
        {photos.length > 1 && (
          <span className="lb-count small">
            {i + 1} of {photos.length}
          </span>
        )}
        <span className="lb-tools">
          <button type="button" onClick={() => zoomTo(view.s / 1.5)} disabled={fitted} aria-label="Zoom out">
            &minus;
          </button>
          <button type="button" onClick={() => zoomTo(view.s * 1.5)} disabled={view.s >= MAX} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => setView(HOME)} disabled={fitted}>
            Fit
          </button>
          <button type="button" ref={shut} onClick={onClose} className="lb-shut" aria-label="Close the photograph">
            ✕
          </button>
        </span>
      </div>

      <div
        className="lb-stage"
        ref={stage}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={wheel}
        style={{ cursor: fitted ? 'zoom-in' : 'grab', touchAction: 'none' }}
      >
        {failed ? (
          <p className="lb-note">This photograph could not be opened. It is still saved on the entry.</p>
        ) : url ? (
          <img
            ref={img}
            src={url}
            alt={photo.name}
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNat({ w: el.naturalWidth, h: el.naturalHeight });
              setDrawn(fitted_(box(), { w: el.naturalWidth, h: el.naturalHeight }));
            }}
            onError={() => setFailed(true)}
            style={{
              transform: `translate(${view.x + slide}px, ${view.y + shove}px) scale(${view.s})`,
              transition: still || pts.current.size ? 'none' : 'transform 140ms ease-out',
            }}
          />
        ) : (
          <div className="lb-note shimmer-block" aria-label="Opening the photograph" />
        )}
      </div>

      {photos.length > 1 && (
        <>
          <button type="button" className="lb-step lb-prev" onClick={() => step(-1)} aria-label="Previous photograph">
            ‹
          </button>
          <button type="button" className="lb-step lb-next" onClick={() => step(1)} aria-label="Next photograph">
            ›
          </button>
        </>
      )}

      <div className="lb-foot">
        {bar ? (
          <span className="lb-scale">
            <span className="lb-rule" style={{ width: `${Math.round(bar.px)}px` }} aria-hidden="true" />
            <span>{bar.text}</span>
          </span>
        ) : (
          <span className="small lb-uncal">
            Not calibrated &mdash; sizes in this photograph cannot be compared. Set a scale on the Compare screen.
          </span>
        )}
        {view.s > 1.01 && <span className="small lb-mag">{view.s.toFixed(1)}&times;</span>}
      </div>
    </div>
  );
}
