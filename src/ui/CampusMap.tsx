// The campus, as a picture you can actually move about in.
//
// There are two places the campus is shown: the moment you arrive, before
// you have typed anything, and the Outside page once you are in. They used
// to be different pieces of code, and only one of them moved. On an iPad
// that reads as a broken app: the first thing you ever see is a photograph
// that will not budge, and nothing on it says it should. So both now use
// this, and whatever is true of one is true of the other.
//
// WHAT IT HAS TO DO
//
//  - Pinch to zoom, drag to move, on a touch screen.
//  - Wheel to zoom, drag to move, with a mouse.
//  - Double tap to go in, double tap again to come back out.
//  - BUTTONS. The gesture worked before this file existed and the person
//    whose app it is still could not zoom, because nothing on the screen
//    said the picture was anything other than a picture. A plus, a minus
//    and a "Fit" are not decoration: they are the only part of this that
//    announces itself.
//  - Keep the pins and the wing names glued to their buildings at every
//    zoom, which they are because they are placed as a fraction of the
//    picture and ride the same transform.
//
// WHY THE PLATE IS MEASURED RATHER THAN STRETCHED
//
// The picture is 16:9. The Outside page gives it a 16:9 box, so stretching
// it to the box was exact and the pins landed right. A phone held upright
// is nothing like 16:9, and the arrival screen fills the whole of it - so
// the picture has to be cropped, and the moment it is cropped, "half way
// across the box" stops being "half way across the picture" and every pin
// walks off its building.
//
// So the plate is sized here, in pixels, as the smallest rectangle of the
// picture's own shape that covers the stage, and centred. Fractions are
// then fractions of the picture again, in both modes, and on a tall screen
// you can drag the campus sideways even before you have zoomed in.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CAMPUS_PINS } from '../lab/campusPins';
import { roomFor, WING_SHORT, WINGS, wingRooms, type Room } from '../core/campusRooms';
import { canStand } from '../lab/rooms';

export type Sky = 'day' | 'dusk' | 'night';

/** The shape the campus was rendered at, which the plate has to keep. */
const IW = 3840;
const IH = 2160;

/** Past this a 3840 px picture is being invented rather than shown. */
const MAXZ = 5;

const src = (sky: Sky) => `${import.meta.env.BASE_URL}campus/aerial-${sky}.webp`;
/*
  The same campus, rendered at twice the width.

  The picture everyone gets is 3840 across. That is sharp while the whole
  site is on the screen, but an iPad is 2048 device pixels wide, so past
  about 1.9 times in the browser is inventing pixels and the glass starts
  to smear. The detailed plate is 7680 across - four times the pixels,
  about two megabytes - so it is NOT part of the app's first download.
  Nobody who only ever looks at the campus pays for it.

  It is fetched the first time someone zooms past FINE, in the background,
  with the ordinary picture still on the screen; when it arrives it takes
  over, and the service worker keeps it from then on, offline included.
  If it never arrives - a flaky connection, an older install that has not
  got the file - nothing happens at all except that the picture stays as
  it was. That is why this is a second <img> on top rather than a change
  of src on the first: a src that fails leaves you with a broken image.
*/
const hiSrc = (sky: Sky) => `${import.meta.env.BASE_URL}campus/hi/aerial-${sky}.webp`;
const FINE = 1.3;

/**
 * Whether the wing names are on, remembered between visits.
 *
 * Not in the preferences file, because the arrival screen draws before the
 * notebook is unlocked and the preferences are not readable there. This is
 * one boolean about a picture, so it lives where it can always be read.
 */
const WINGS_KEY = 'thesis-lab-campus-wings';

export function readWingLabels(): boolean {
  try {
    return localStorage.getItem(WINGS_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeWingLabels(on: boolean) {
  try {
    localStorage.setItem(WINGS_KEY, on ? '1' : '0');
  } catch {
    // A browser with storage off still gets the labels, just not next time.
  }
}

/**
 * Where each wing's name goes: the middle of the buildings that belong to
 * it, and how many of its rooms you can now walk into.
 *
 * Naming all twenty-eight buildings at once is unreadable - the labels
 * cover the campus and each other. Five names is a map legend.
 */
export const WING_TAGS = (() => {
  const by = new Map<Room['wing'], { x: number; y: number; n: number }>();
  for (const p of CAMPUS_PINS) {
    const r = roomFor(p.key);
    if (!r) continue;
    const at = by.get(r.wing) ?? { x: 0, y: 0, n: 0 };
    by.set(r.wing, { x: at.x + p.x, y: at.y + p.y, n: at.n + 1 });
  }
  return [...by.entries()]
    .filter(([wing]) => wing !== 'grounds')
    .map(([wing, a]) => {
      const rooms = wingRooms(wing).filter((r) => r.stand);
      return {
        wing,
        name: WINGS[wing],
        // The long name is the one in the plan; on the picture there is
        // room for four or five words and no more.
        short: WING_SHORT[wing],
        built: rooms.filter((r) => canStand(r.stand)).length,
        rooms: rooms.length,
        buildings: wingRooms(wing).length,
        x: a.x / a.n,
        y: a.y / a.n,
      };
    });
})();

export interface CampusMapProps {
  sky: Sky;
  /** Fill the parent instead of taking a 16:9 box of its own. */
  fill?: boolean;
  /** Show the dot on every building. Off before you are let in. */
  pins?: boolean;
  /** Name the five wings on the picture. */
  wings?: boolean;
  /** Touching a building. Without it the pins are not drawn at all. */
  onPick?: (room: Room) => void;
  /** Touching a wing name. */
  onWing?: (wing: Room['wing']) => void;
  /** The picture has arrived and is being shown. */
  onReady?: () => void;
  /** Anything that sits over the picture: the way in, a title. */
  children?: ReactNode;
  label?: string;
}

export function CampusMap({
  sky,
  fill = false,
  pins = false,
  wings = false,
  onPick,
  onWing,
  onReady,
  children,
  label,
}: CampusMapProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [box, setBox] = useState({ sw: 0, sh: 0, pw: 0, ph: 0, ox: 0, oy: 0 });
  /*
    How far out you are allowed to go.

    The plate is the smallest rectangle of the picture that COVERS the
    stage, so zoom 1 always fills the screen and never shows a border. On
    a phone held upright that hides most of the campus: the screen is far
    taller than 16:9, so the sides are off the edge. You can drag to them,
    but at rest you cannot see the whole plan at once.

    So on the arrival screen you may also go below 1, as far as the scale
    that fits the whole picture on the screen - which is what "Fit" now
    does. The app still OPENS filling the screen, because a campus in a
    letterbox was the thing that looked cheap; seeing all of it is a
    button, not the default.
  */
  const minZ = fill && box.pw ? Math.min(1, Math.min(box.sw / box.pw, box.sh / box.ph)) : 1;
  const minRef = useRef(1);
  minRef.current = minZ;

  /*
    Ask for the detailed plate once, and only once someone has gone in
    far enough to want it. It is loaded into an Image() of its own first:
    only when that has finished does the second <img> go on the page, so
    the swap is instant and a failed fetch is invisible.
  */
  const [fine, setFine] = useState(false);
  const want = useRef(false);
  /*
    Whether a finger is on the glass right now.

    The detailed plate is 7680 by 4320. That is a sharp picture and about
    130 MB once a browser has decoded it, and the browser redraws it at
    every new scale - so on an iPad a pinch that has to carry it stutters,
    while the same pinch on a laptop does not. The sharpness is only wanted
    when you have STOPPED and are looking; during the gesture itself the
    ordinary plate underneath is what you are watching move.

    So the detailed layer steps out of the way while fingers are down and
    comes back when they lift. Nothing is re-fetched: it is still in the
    page, just not being drawn.
  */
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setFine(false);
    want.current = false;
  }, [sky]);
  useEffect(() => {
    if (fine || want.current || zoom < FINE) return;
    want.current = true;
    const img = new Image();
    img.decoding = 'async';
    img.src = hiSrc(sky);
    // decode() does the expensive part off the main thread, so putting the
    // picture on the page does not freeze the app for the length of a
    // 33-megapixel decode. Browsers without it fall back to the load event.
    const show = () => setFine(true);
    if (img.decode) img.decode().then(show, () => undefined);
    else img.onload = show;
  }, [zoom, sky, fine]);
  // Shown until the first time the picture is moved, and then never again
  // in this visit. It is there for the person who does not know the
  // picture moves; once they know, it is in the way.
  const [hint, setHint] = useState(true);

  // The listeners below are added once and cannot close over the state.
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const boxRef = useRef(box);
  boxRef.current = box;

  /** Measure the stage, and size the plate to cover it. */
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const k = Math.max(r.width / IW, r.height / IH);
      const pw = IW * k;
      const ph = IH * k;
      setBox({ sw: r.width, sh: r.height, pw, ph, ox: (r.width - pw) / 2, oy: (r.height - ph) / 2 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);

  /**
   * Keep the picture over the stage.
   *
   * The plate sits at (ox, oy) and is scaled from its own top left, so
   * after a pan of p its left edge is at ox + p and its right edge at
   * ox + p + pw*z. Covering the stage means the left edge is not past 0
   * and the right edge is not short of the width. Where the plate is
   * smaller than the stage there is nothing to choose and it stays put.
   */
  const clamp = useCallback((z: number, x: number, y: number) => {
    const { sw, sh, pw, ph, ox, oy } = boxRef.current;
    const fit = (v: number, s: number, p: number, o: number) => {
      const lo = s - p * z - o;
      const hi = -o;
      return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
    };
    return { x: fit(x, sw, pw, ox), y: fit(y, sh, ph, oy) };
  }, []);

  /** Zoom about a point, so what is under the finger stays under it. */
  const zoomAt = useCallback(
    (next: number, cx: number, cy: number) => {
      setHint(false);
      setZoom((z) => {
        const n = Math.min(MAXZ, Math.max(minRef.current, next));
        setPan((p) => clamp(n, cx - ((cx - p.x) * n) / z, cy - ((cy - p.y) * n) / z));
        return n;
      });
    },
    [clamp],
  );

  const middle = useCallback(() => {
    const { sw, sh } = boxRef.current;
    return [sw / 2, sh / 2] as const;
  }, []);

  const nudge = useCallback(
    (by: number) => {
      const [cx, cy] = middle();
      zoomAt(zoomRef.current * by, cx, cy);
    },
    [middle, zoomAt],
  );

  const fit = useCallback(() => {
    const n = minRef.current;
    setZoom(n);
    setPan(clamp(n, 0, 0));
    setHint(false);
  }, [clamp]);

  // Re-clamp when the stage changes shape, so turning a phone on its side
  // does not leave the picture hanging off the edge.
  useEffect(() => {
    setPan((p) => clamp(zoomRef.current, p.x, p.y));
  }, [box, clamp]);

  // The wheel zooms the picture and does not scroll the page. React adds
  // onWheel once, at the root, and marks it passive, so a handler there
  // cannot stop the page scrolling underneath - which is what made the
  // wheel look broken as soon as the page grew past one screen.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(zoomRef.current * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const touch = useRef(new Map<number, { x: number; y: number }>());

  const onKey = (e: React.KeyboardEvent) => {
    const step = 60;
    const k = e.key;
    if (k === '+' || k === '=') nudge(1.3);
    else if (k === '-' || k === '_') nudge(1 / 1.3);
    else if (k === '0') fit();
    else if (k === 'ArrowLeft') setPan((p) => clamp(zoomRef.current, p.x + step, p.y));
    else if (k === 'ArrowRight') setPan((p) => clamp(zoomRef.current, p.x - step, p.y));
    else if (k === 'ArrowUp') setPan((p) => clamp(zoomRef.current, p.x, p.y + step));
    else if (k === 'ArrowDown') setPan((p) => clamp(zoomRef.current, p.x, p.y - step));
    else return;
    e.preventDefault();
    setHint(false);
  };

  return (
    <div
      className={`campus-stage${fill ? ' fill' : ''}`}
      ref={stageRef}
      tabIndex={0}
      role="application"
      aria-label={label ?? 'The campus from the air. Drag to move, pinch or use the buttons to zoom.'}
      onKeyDown={onKey}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const r = e.currentTarget.getBoundingClientRect();
        // In close, out again: the second tap of a person who has zoomed
        // in means "take me back", not "further still".
        // In close, out again: the second tap of a person who has zoomed
        // in means "take me back", not "further still". Back is the view
        // that fills the screen, not the letterboxed one.
        if (zoomRef.current > 1.05) zoomAt(1, e.clientX - r.left, e.clientY - r.top);
        else zoomAt(2.6, e.clientX - r.left, e.clientY - r.top);
      }}
      onPointerDown={(e) => {
        // A press that starts on a button belongs to that button. Capturing
        // the pointer for a pan here would swallow its click entirely: the
        // first build of this did, and no building could be opened once you
        // had zoomed in.
        if ((e.target as HTMLElement).closest('button')) return;
        setBusy(true);
        const r = e.currentTarget.getBoundingClientRect();
        touch.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
        if (touch.current.size === 1) {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        }
      }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const here = { x: e.clientX - r.left, y: e.clientY - r.top };
        const was = touch.current.get(e.pointerId);
        if (touch.current.size === 2 && was) {
          const other = [...touch.current].find(([id]) => id !== e.pointerId)?.[1];
          if (other) {
            const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
            const after = Math.hypot(here.x - other.x, here.y - other.y) || 1;
            zoomAt(zoomRef.current * (after / before), (here.x + other.x) / 2, (here.y + other.y) / 2);
          }
        } else if (drag.current && touch.current.size === 1) {
          const d = drag.current;
          setPan(clamp(zoomRef.current, d.px + (e.clientX - d.x), d.py + (e.clientY - d.y)));
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) setHint(false);
        }
        if (was) touch.current.set(e.pointerId, here);
      }}
      onPointerUp={(e) => {
        touch.current.delete(e.pointerId);
        drag.current = null;
        if (touch.current.size === 0) setBusy(false);
      }}
      onPointerCancel={(e) => {
        touch.current.delete(e.pointerId);
        drag.current = null;
        if (touch.current.size === 0) setBusy(false);
      }}
    >
      <div
        className="campus-plate"
        style={{
          left: box.ox,
          top: box.oy,
          width: box.pw || undefined,
          height: box.ph || undefined,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          // Every pin and every wing name has to be scaled back DOWN by the
          // same amount, or they grow with the picture. Writing it once
          // here, as a custom property the stylesheet reads, means a pinch
          // changes one inline style rather than one for each of thirty-odd
          // labels - which is what the browser has to recompute per frame.
          ['--z' as string]: zoom,
        }}
      >
        <img
          className="campus-shot"
          src={src(sky)}
          alt={`The campus from the air at ${sky}: the buildings are laid out as the structural formula of sumatriptan succinate.`}
          draggable={false}
          onLoad={onReady}
        />
        {fine && (
          <img
            className="campus-shot fine"
            src={hiSrc(sky)}
            alt=""
            draggable={false}
            decoding="async"
            style={busy ? { visibility: 'hidden' } : undefined}
          />
        )}
        {wings &&
          WING_TAGS.map((t) => (
            <button
              key={t.wing}
              type="button"
              className="campus-wing"
              style={{
                left: `${t.x * 100}%`,
                top: `${t.y * 100}%`,
                transform: 'translate(-50%, -50%) scale(calc(1 / var(--z)))',
              }}
              onClick={() => onWing?.(t.wing)}
              disabled={!onWing}
            >
              <b>{t.short}</b>
              <small>
                {t.rooms > 0
                  ? `${t.built} of ${t.rooms} ${t.rooms === 1 ? 'room' : 'rooms'} built`
                  : `${t.buildings} ${t.buildings === 1 ? 'building' : 'buildings'}`}
              </small>
            </button>
          ))}
        {pins &&
          onPick &&
          CAMPUS_PINS.map((p) => {
            const r = roomFor(p.key);
            if (!r) return null;
            return (
              <button
                key={p.key}
                type="button"
                className={`campus-pin${canStand(r.stand) ? ' in' : ''}`}
                style={{
                  left: `${p.x * 100}%`,
                  top: `${p.y * 100}%`,
                  transform: 'translate(-50%, -50%) scale(calc(1 / var(--z)))',
                }}
                title={r.name}
                aria-label={r.name}
                onClick={() => onPick(r)}
              >
                <i aria-hidden="true" />
                <span>{r.name}</span>
              </button>
            );
          })}
      </div>

      {children}

      {/* The part that says the picture moves. */}
      <div className="campus-controls">
        <button
          type="button"
          className="btn small"
          onClick={() => nudge(1 / 1.4)}
          disabled={zoom <= minZ + 0.001}
          aria-label="Zoom out"
          title="Zoom out"
        >
          &minus;
        </button>
        <span className="campus-z" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          className="btn small"
          onClick={() => nudge(1.4)}
          disabled={zoom >= MAXZ - 0.001}
          aria-label="Zoom in"
          title="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="btn small"
          onClick={fit}
          disabled={Math.abs(zoom - minZ) < 0.001}
          title="Show the whole campus"
        >
          Fit
        </button>
      </div>

      {hint && <p className="campus-hint">Drag to move &middot; pinch or &plus; to zoom</p>}
    </div>
  );
}
